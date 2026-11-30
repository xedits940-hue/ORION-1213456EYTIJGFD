import React, { useState, useEffect } from 'react';
import { Brain, Database, Trash2, Plus, RefreshCw, X, History, User, MessageSquare, Sparkles, CheckCircle2 } from 'lucide-react';
import { 
    getUserMemories, 
    saveUserMemory, 
    deleteUserMemory, 
    getRecentChatMessages, 
    UserMemory, 
    ChatMessageDoc 
} from '../services/memoryService';

interface NeuralMemoryModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function NeuralMemoryModal({ isOpen, onClose }: NeuralMemoryModalProps) {
    const [activeTab, setActiveTab] = useState<'memories' | 'history'>('memories');
    const [memories, setMemories] = useState<UserMemory[]>([]);
    const [messages, setMessages] = useState<ChatMessageDoc[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    
    // New memory input
    const [newCategory, setNewCategory] = useState<string>('IDENTITY');
    const [newContent, setNewContent] = useState<string>('');
    const [isSaving, setIsSaving] = useState<boolean>(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const [memData, msgData] = await Promise.all([
                getUserMemories(),
                getRecentChatMessages(50)
            ]);
            setMemories(memData);
            setMessages(msgData);
        } catch (err) {
            console.error('Error loading neural memory data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            loadData();
        }
    }, [isOpen]);

    const handleAddMemory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newContent.trim()) return;
        setIsSaving(true);
        try {
            await saveUserMemory(newCategory, newContent.trim());
            setNewContent('');
            await loadData();
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteMemory = async (id?: string) => {
        if (!id) return;
        await deleteUserMemory(id);
        setMemories(prev => prev.filter(m => m.id !== id));
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
            <div className="relative w-full max-w-4xl bg-gradient-to-b from-gray-900/95 to-black/95 border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-cyan-950/20">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
                            <Brain className="w-6 h-6 animate-pulse" />
                        </div>
                        <div>
                            <h2 className="text-xl font-medium tracking-wide text-white">Neural Memory Chart</h2>
                            <p className="text-xs text-cyan-400/80 font-light">
                                Persistent Firebase Firestore Storage • Long-Term Identity & Conversation Recall
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={loadData}
                            className="p-2 text-cyan-400/70 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-lg transition-colors"
                            title="Refresh Memory"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/10 bg-black/40 px-6">
                    <button
                        onClick={() => setActiveTab('memories')}
                        className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
                            activeTab === 'memories'
                                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                                : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                    >
                        <Sparkles className="w-4 h-4" />
                        Remembered Facts ({memories.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all ${
                            activeTab === 'history'
                                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                                : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                    >
                        <History className="w-4 h-4" />
                        Conversation History ({messages.length})
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {activeTab === 'memories' ? (
                        <div className="space-y-6">
                            {/* Add Fact Form */}
                            <form onSubmit={handleAddMemory} className="bg-cyan-950/30 border border-cyan-500/20 rounded-xl p-4 flex flex-col md:flex-row gap-3">
                                <select
                                    value={newCategory}
                                    onChange={(e) => setNewCategory(e.target.value)}
                                    className="bg-black/60 border border-cyan-500/30 rounded-lg px-3 py-2 text-sm text-cyan-300 focus:outline-none focus:border-cyan-400"
                                >
                                    <option value="IDENTITY">IDENTITY</option>
                                    <option value="PREFERENCE">PREFERENCE</option>
                                    <option value="PROJECT">PROJECT</option>
                                    <option value="HISTORY">HISTORY</option>
                                    <option value="GENERAL">GENERAL</option>
                                </select>
                                <input
                                    type="text"
                                    value={newContent}
                                    onChange={(e) => setNewContent(e.target.value)}
                                    placeholder="Add a fact to remember forever (e.g. 'My name is Vishal Sharma and I am building Orion')..."
                                    className="flex-1 bg-black/60 border border-white/10 rounded-lg px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                                />
                                <button
                                    type="submit"
                                    disabled={isSaving || !newContent.trim()}
                                    className="px-5 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4" />
                                    {isSaving ? 'Saving...' : 'Remember'}
                                </button>
                            </form>

                            {/* Memory List */}
                            {loading ? (
                                <div className="text-center py-12 text-gray-400">Loading neural memory...</div>
                            ) : memories.length === 0 ? (
                                <div className="text-center py-12 bg-black/30 rounded-xl border border-white/5">
                                    <Brain className="w-12 h-12 text-cyan-500/40 mx-auto mb-3" />
                                    <p className="text-gray-300 font-medium">No custom memories recorded yet</p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        When you talk to Orion or add facts above, they will be saved here persistently.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3">
                                    {memories.map((m) => (
                                        <div
                                            key={m.id}
                                            className="group flex items-start justify-between p-4 bg-black/50 hover:bg-black/80 border border-white/10 hover:border-cyan-500/40 rounded-xl transition-all"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                                                        {m.category}
                                                    </span>
                                                    <span className="text-xs text-gray-500">Persistent Memory</span>
                                                </div>
                                                <p className="text-sm text-white font-light">{m.content}</p>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteMemory(m.id)}
                                                className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                                title="Delete Memory"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {loading ? (
                                <div className="text-center py-12 text-gray-400">Loading conversation history...</div>
                            ) : messages.length === 0 ? (
                                <div className="text-center py-12 bg-black/30 rounded-xl border border-white/5">
                                    <MessageSquare className="w-12 h-12 text-cyan-500/40 mx-auto mb-3" />
                                    <p className="text-gray-300 font-medium">No previous conversation logs</p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Every time you talk with Orion, your messages will be saved to Firestore.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {messages.map((msg, index) => (
                                        <div
                                            key={msg.id || index}
                                            className={`p-4 rounded-xl border ${
                                                msg.role === 'user'
                                                    ? 'bg-blue-950/20 border-blue-500/20 ml-8'
                                                    : 'bg-cyan-950/20 border-cyan-500/20 mr-8'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-xs font-semibold ${msg.role === 'user' ? 'text-blue-400' : 'text-cyan-400'}`}>
                                                    {msg.role === 'user' ? 'YOU' : 'ORION'}
                                                </span>
                                            </div>
                                            <p className="text-sm text-white/90 font-light whitespace-pre-wrap">{msg.content}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 border-t border-white/10 bg-black/60 flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                        Firestore Long-Term Memory Synced
                    </span>
                    <span>All memories are loaded into Orion's neural prompt at boot</span>
                </div>
            </div>
        </div>
    );
}
