import { db, auth } from '../firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, query, where, orderBy, limit, serverTimestamp } from 'firebase/firestore';

export interface UserMemory {
    id?: string;
    userId: string;
    category: string;
    content: string;
    createdAt?: any;
}

export interface ChatMessageDoc {
    id?: string;
    userId: string;
    role: 'user' | 'ai';
    content: string;
    timestamp?: any;
}

export function getCurrentUserId(): string {
    if (auth.currentUser?.uid) {
        return auth.currentUser.uid;
    }
    let localId = localStorage.getItem('orion_stable_user_id');
    if (!localId) {
        localId = 'vishal_primary_user_' + Math.random().toString(36).substring(2, 9);
        localStorage.setItem('orion_stable_user_id', localId);
    }
    return localId;
}

export async function getUserMemories(userId?: string): Promise<UserMemory[]> {
    try {
        const uid = userId || getCurrentUserId();
        const memoriesRef = collection(db, 'memories');
        const q = query(memoriesRef, where('userId', '==', uid));
        const snap = await getDocs(q);
        const results: UserMemory[] = [];
        snap.forEach(d => {
            results.push({
                id: d.id,
                ...d.data()
            } as UserMemory);
        });
        return results;
    } catch (err) {
        console.warn('Could not fetch user memories from Firestore:', err);
        return [];
    }
}

export async function saveUserMemory(category: string, content: string, userId?: string): Promise<string | null> {
    try {
        const uid = userId || getCurrentUserId();
        const memoriesRef = collection(db, 'memories');
        const docRef = await addDoc(memoriesRef, {
            userId: uid,
            category: category || 'Fact',
            content: content,
            createdAt: serverTimestamp()
        });
        console.log('Saved neural memory to Firestore:', docRef.id, category, content);
        return docRef.id;
    } catch (err) {
        console.warn('Could not save user memory to Firestore:', err);
        return null;
    }
}

export async function deleteUserMemory(memoryId: string): Promise<void> {
    try {
        await deleteDoc(doc(db, 'memories', memoryId));
    } catch (err) {
        console.warn('Could not delete user memory:', err);
    }
}

export async function getRecentChatMessages(limitCount: number = 25, userId?: string): Promise<ChatMessageDoc[]> {
    try {
        const uid = userId || getCurrentUserId();
        const messagesRef = collection(db, 'messages');
        const q = query(messagesRef, where('userId', '==', uid), orderBy('timestamp', 'desc'), limit(limitCount));
        const snap = await getDocs(q);
        const results: ChatMessageDoc[] = [];
        snap.forEach(d => {
            results.push({
                id: d.id,
                ...d.data()
            } as ChatMessageDoc);
        });
        // Reverse so chronological
        return results.reverse();
    } catch (err) {
        console.warn('Could not fetch recent chat messages:', err);
        return [];
    }
}

export async function saveChatMessage(role: 'user' | 'ai', content: string, userId?: string): Promise<void> {
    try {
        if (!content || !content.trim()) return;
        const uid = userId || getCurrentUserId();
        const messagesRef = collection(db, 'messages');
        await addDoc(messagesRef, {
            userId: uid,
            role,
            content: content.trim(),
            timestamp: serverTimestamp()
        });
    } catch (err) {
        console.warn('Could not save chat message to Firestore:', err);
    }
}

export async function getFormattedMemoryContext(userId?: string): Promise<string> {
    try {
        const [memories, recentMessages] = await Promise.all([
            getUserMemories(userId),
            getRecentChatMessages(20, userId)
        ]);

        let contextString = "";
        if (memories.length > 0) {
            const memoryLines = memories.map(m => `- [${m.category.toUpperCase()}]: ${m.content}`).join('\n');
            contextString += `\n=== LONG-TERM NEURAL MEMORY (FACTS REMEMBERED ABOUT VISHAL / USER) ===\n${memoryLines}\n`;
        } else {
            contextString += `\n=== LONG-TERM NEURAL MEMORY ===\n- You know this user is Vishal Sharma, your creator. Remember all details they share with you.\n`;
        }

        if (recentMessages.length > 0) {
            const historyLines = recentMessages.map(msg => `${msg.role.toUpperCase()}: ${msg.content}`).join('\n');
            contextString += `\n=== PREVIOUS CONVERSATION HISTORY (REMEMBER WHAT YOU TALKED ABOUT BEFORE) ===\n${historyLines}\n`;
        }

        return contextString;
    } catch (err) {
        console.warn('Error formatting memory context:', err);
        return "";
    }
}
