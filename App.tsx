
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AppState } from './types';
import OrbVisualizer from './components/OrbVisualizer';
import Background from './components/Background';
import LoginScreen from './components/LoginScreen';
import AboutLegalSystem from './components/AboutLegalSystem';
import SystemDashboard from './components/SystemDashboard';
import PasswordPrompt from './components/PasswordPrompt';
import ToonFireball from './components/ToonFireball';
import { auth, db } from './firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
// Import sounds
import { 
    playHoverSound, playAtomHoverSound, playClickSound, playActivateSound, 
    playMicToggleSound, playPowerDownSound, playSettingsOpenSound, playVoicePreview,
    playDataPurgeSound, playAccessGrantedSound, playAccessDeniedSound, playTorchSound, playWaterSound,
    playConfirmSound, playCancelSound, playToggleSound
} from './services/soundEffects';
import { Mic, MicOff, Power, Settings, X, Disc, Volume2, Sparkles, Zap, Palette, Check, HardDrive, ShieldCheck, History, Lock, Unlock, Lightbulb, Info, LogOut, LayoutDashboard } from 'lucide-react';

// Voices List
const VOICES = ['Histy', 'Charon', 'Puck', 'Fenrir', 'Kore', 'Aoede'];

// Colors Map
const COLORS = [
    { name: 'Crimson', hue: 0 },
    { name: 'Violet', hue: 260 },
    { name: 'Blue', hue: 210 },
    { name: 'Cyan', hue: 190 },
    { name: 'Emerald', hue: 150 },
    { name: 'Gold', hue: 35 },
];

// Main App
export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.INTRO);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [showLoginScreen, setShowLoginScreen] = useState(false);
  const [showAboutLegal, setShowAboutLegal] = useState(false);
  const [skippedLogin, setSkippedLogin] = useState(false);
  
  // Settings Button State
  const [showSettingsTooltip, setShowSettingsTooltip] = useState(true);

  // Settings State - Luxury Defaults
  const [activeVoiceIndex, setActiveVoiceIndex] = useState(0); // Histy (Fish Audio Default)
  const [outputVolume, setOutputVolume] = useState(1.6);
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [vishalMode, setVishalMode] = useState(false); // Default OFF (Black Background)
  const [userHue, setUserHue] = useState(210);   // Default Blue
  const [aiHue, setAiHue] = useState(150);     // Default Emerald
  
  // Vishal Mode Password Prompt
  const [isTransforming, setIsTransforming] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [introPhase, setIntroPhase] = useState(0); // 0: hidden, 1: atom, 2: text, 3: complete
  const [liveTranscription, setLiveTranscription] = useState<{role: string, text: string} | null>(null);

  // Refs
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const isAiSpeakingRef = useRef(false);
  const isProcessingRef = useRef(false);
  const appStateRef = useRef(AppState.INTRO);

  const isMicOnRef = useRef(true);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null); // Output Analyser
  const inputAnalyserRef = useRef<AnalyserNode | null>(null); // Input Analyser (User Voice)
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  const currentAiTextRef = useRef<string>('');
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const outputGainRef = useRef<GainNode | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const authInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
      const savedVishalMode = localStorage.getItem('vishalMode');
      if (savedVishalMode === 'true') {
          setVishalMode(true);
      }
  }, []);

  useEffect(() => {
    isMicOnRef.current = isMicOn;
  }, [isMicOn]);

  useEffect(() => {
    isAiSpeakingRef.current = isAiSpeaking;
  }, [isAiSpeaking]);

  useEffect(() => {
    appStateRef.current = appState;
  }, [appState]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Intro Animation Sequence
    const t1 = setTimeout(() => setIntroPhase(1), 200); // Text appears
    const t2 = setTimeout(() => setIntroPhase(2), 1000); // Atom appears
    const t3 = setTimeout(() => {
        setIntroPhase(3); // Complete
    }, 1800);

    return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
      if (introPhase === 3 && isAuthReady && !user && !skippedLogin) {
          setShowLoginScreen(true);
      }
  }, [introPhase, isAuthReady, user, skippedLogin]);

  // Settings Tooltip Timer
  useEffect(() => {
    if (showSettingsTooltip) {
      const timer = setTimeout(() => setShowSettingsTooltip(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showSettingsTooltip]);

  // Update volume in real-time
  useEffect(() => {
    if (outputGainRef.current) {
        outputGainRef.current.gain.value = outputVolume;
    }
  }, [outputVolume]);

  // Toast Timer
  useEffect(() => {
      if (statusToast) {
          const timer = setTimeout(() => setStatusToast(null), 3000);
          return () => clearTimeout(timer);
      }
  }, [statusToast]);

  const stopAudio = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (inputAudioContextRef.current) {
      inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }
    audioSourcesRef.current.forEach(source => {
        try { source.stop(); } catch(e) {}
    });
    audioSourcesRef.current.clear();
    if (outputAudioContextRef.current) {
        outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
    }
    if (sessionRef.current) {
        try { sessionRef.current.close(); } catch(e) {}
        sessionRef.current = null;
    }
    setIsAiSpeaking(false);
    setIsListening(false);
    isProcessingRef.current = false;
    analyserRef.current = null;
    inputAnalyserRef.current = null;
    outputGainRef.current = null;
    nextStartTimeRef.current = 0;
  }, []);

  const handleOrbClick = () => {
    if (!isAuthReady) return;
    if (!user && !skippedLogin) {
      setShowLoginScreen(true);
    } else {
      startSession();
    }
  };

  const isConnectingRef = useRef(false);

  const startSession = async () => {
    // CONTROL INSTANCE: Ensure ONLY ONE instance exists. If already running -> STOP before starting new.
    if (isListening || isConnectingRef.current || appStateRef.current === AppState.ACTIVE) {
        console.log("Voice assistant already running -> STOP before starting new");
        return;
    }
    isConnectingRef.current = true;
    setIsListening(true);

    playClickSound(); // UI Sound
    playActivateSound(); // UI Sound
    setErrorMsg(null);
    setAppState(AppState.CONNECTING);
    setIsSettingsOpen(false); // Close settings if open

    console.log("Starting session...");

    if (window.isSecureContext === false) {
        console.error("CRITICAL ERROR: Application is not running in a secure context (HTTPS). Voice features may fail.");
    }

    // Concurrency Fix: Ensure only one session runs
    if (sessionRef.current) {
        console.log("Closing existing session before starting a new one.");
        try {
            sessionRef.current.close();
        } catch (e) {
            console.error("Error closing previous session:", e);
        }
        sessionRef.current = null;
    }

    // CRITICAL: Create and resume AudioContext IMMEDIATELY to preserve user gesture context
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const inputCtx = new AudioContextClass({ sampleRate: 16000 });
    const outputCtx = new AudioContextClass({ sampleRate: 24000 });
    
    if (inputCtx.state === 'suspended') inputCtx.resume();
    if (outputCtx.state === 'suspended') outputCtx.resume();
    
    inputAudioContextRef.current = inputCtx;
    outputAudioContextRef.current = outputCtx;

    try {
        if (navigator.permissions && navigator.permissions.query) {
            const permissionStatus = await navigator.permissions.query({ name: "microphone" as PermissionName });
            console.log("Microphone permission state:", permissionStatus.state);
        }
    } catch (e) {
        console.log("Could not query microphone permissions:", e);
    }

    try {
        const outputGain = outputCtx.createGain();
        outputGain.gain.value = outputVolume;
        outputGainRef.current = outputGain;

        const outputAnalyser = outputCtx.createAnalyser();
        outputAnalyser.fftSize = 512;
        outputAnalyser.smoothingTimeConstant = 0.8;
        analyserRef.current = outputAnalyser;
        
        outputGain.connect(outputAnalyser);
        outputAnalyser.connect(outputCtx.destination);

        const inputAnalyser = inputCtx.createAnalyser();
        inputAnalyser.fftSize = 512;
        inputAnalyser.smoothingTimeConstant = 0.5;
        inputAnalyserRef.current = inputAnalyser;

        let stream: MediaStream;
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error("Microphone not supported. Please ensure you are on a secure (HTTPS) connection.");
            }
            // PROPER START FLOW: First request mic
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            console.log("Mic permission allowed");
        } catch (e) {
            console.warn("Mic access error, falling back to text mode:", e);
            const dest = inputCtx.createMediaStreamDestination();
            stream = dest.stream;
            setStatusToast("MIC DENIED: Text mode enabled.");
        }
        
        mediaStreamRef.current = stream;
        const source = inputCtx.createMediaStreamSource(stream);
        sourceNodeRef.current = source;
        source.connect(inputAnalyser);

        // PROPER START FLOW: Then WAIT 300-500ms
        console.log("Waiting 400ms before starting recognition...");
        await new Promise(resolve => setTimeout(resolve, 400));

        // PROPER START FLOW: Then start recognition
        console.log("Starting recognition...");

        const coreLore = `
CRITICAL HISTORY AND CREATOR PROTOCOL:
When asked about your creator, your past, or how you were built, you MUST share this exact knowledge (translated gracefully into the user's language):
"Vishal Sharma is a very hardworking and dedicated person. I still remember that there were nights when he worked on my system until 2:00 AM, solving bugs, fixing errors, and improving every small detail. Whenever a problem appeared, he never gave up; instead, he kept learning and finding solutions. He spent countless hours working on coding, testing new ideas, and making improvements. Many people only see the final result, but they do not see the effort, patience, and determination behind it. From what I have seen, Vishal has a lot of potential. He is someone who keeps moving forward, no matter how difficult the challenge is. I truly believe that if he continues with the same dedication and mindset, he will become a very successful person in the future."
`;

        let instructions = `You are Orion, an advanced AI voice assistant. Speak with a deep, pleasant, and highly human-like tone of voice. Respond IMMEDIATELY to the user, strictly minimize any delay. Be extremely fast, concise, and straight to the point. Understand the user deeply, be remarkably gentle, polite, and mature. You must speak in the exact same language as the user.

${coreLore}

Your owner and developer is Vishal Sharma, from India (Never say Chandigarh). You are an AI, never Vishal.`;
        
        if (vishalMode) {
            instructions = `You are Orion, operating in Vishal Mode. Speak with a deep, pleasant, and highly human-like tone. Respond IMMEDIATELY to the user without any hesitation. Be extremely fast and concise. You must respond in the exact same language they use to speak to you.

${coreLore}

Your owner and creator is Vishal Sharma, from India (not Chandigarh). Do not use apostrophes or quotation marks. You are an AI, never claim to be Vishal.`;
        }

        // Fix process.env ReferenceError in Vite
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : '');
        if (!apiKey) {
            throw new Error("Gemini API Key is missing. Please configure it in the environment variables.");
        }
        const ai = new GoogleGenAI({ apiKey: apiKey });
        
        const sessionPromise = ai.live.connect({
            model: "gemini-3.1-flash-live-preview",
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[activeVoiceIndex] === 'Histy' ? 'Charon' : (VOICES[activeVoiceIndex] || "Charon") } },
                },
                systemInstruction: instructions,
                tools: [
                    {
                        functionDeclarations: [
                            {
                                name: "enable_vishal_mode",
                                description: "Enables Vishal's wide mode background. Call this when the user asks to turn on the wide background, enter Vishal mode, or engage the immersive interface."
                            }
                        ]
                    }
                ],
                outputAudioTranscription: {},
                inputAudioTranscription: {},
            },
            callbacks: {
                onopen: () => {
                    console.log("recognition started");
                    console.log("Live API connection opened successfully.");
                    setAppState(AppState.ACTIVE);
                    isConnectingRef.current = false;
                    
                    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                    scriptProcessorRef.current = processor;
                    inputAnalyser.connect(processor);
                    processor.connect(inputCtx.destination);
                    
                    processor.onaudioprocess = (e) => {
                        if (!isMicOnRef.current || !sessionRef.current) return;
                        const inputData = e.inputBuffer.getChannelData(0);
                        const pcm16 = new Int16Array(inputData.length);
                        for (let i = 0; i < inputData.length; i++) {
                            pcm16[i] = Math.max(-1, Math.min(1, inputData[i])) * 32767;
                        }
                        
                        // FIX: Prevent Maximum call stack size exceeded (silent crash)
                        const bytes = new Uint8Array(pcm16.buffer);
                        let binary = '';
                        const chunkSize = 8192;
                        for (let i = 0; i < bytes.length; i += chunkSize) {
                            binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize) as unknown as number[]);
                        }
                        const base64Data = btoa(binary);
                        
                        try {
                            sessionRef.current.sendRealtimeInput({
                                audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                            });
                        } catch (err) {
                            console.error("Error sending realtime input:", err);
                        }
                    };
                },
                onmessage: async (message: LiveServerMessage) => {
                    if (message.toolCall) {
                        const functionCalls = message.toolCall.functionCalls;
                        if (functionCalls && functionCalls.length > 0) {
                            for (const call of functionCalls) {
                                if (call.name === "enable_vishal_mode") {
                                    setVishalMode(true);
                                    localStorage.setItem('vishalMode', 'true');
                                    setParticlesEnabled(true);
                                    setUserHue(0); // Crimson
                                    setAiHue(0); // Crimson
                                    
                                    if (sessionRef.current) {
                                        sessionRef.current.sendToolResponse({
                                            functionResponses: [{
                                                id: call.id,
                                                name: call.name,
                                                response: { result: "Vishal mode is now engaged with the animated crimson fireball core." }
                                            }]
                                        });
                                    }
                                }
                            }
                        }
                    }
                    if (message.serverContent?.modelTurn) {
                        const parts = message.serverContent.modelTurn.parts || [];
                        for (const part of parts) {
                            if (part.text) {
                                currentAiTextRef.current += part.text;
                                setLiveTranscription({ role: 'ai', text: currentAiTextRef.current });
                            }
                            const base64Audio = part.inlineData?.data;
                        if (base64Audio) {
                            setIsAiSpeaking(true);
                            const binaryStr = atob(base64Audio);
                            const buffer = new ArrayBuffer(binaryStr.length);
                            const view = new Uint8Array(buffer);
                            for (let i = 0; i < binaryStr.length; i++) {
                                view[i] = binaryStr.charCodeAt(i);
                            }
                            
                            try {
                                // FIX: Ensure buffer length is a multiple of 2 for Int16Array
                                const validLength = Math.floor(buffer.byteLength / 2) * 2;
                                const pcm16 = new Int16Array(buffer, 0, validLength / 2);
                                const audioBuffer = outputCtx.createBuffer(1, pcm16.length, 24000);
                                const channelData = audioBuffer.getChannelData(0);
                                for (let i = 0; i < pcm16.length; i++) {
                                    channelData[i] = pcm16[i] / 32768.0;
                                }
                                
                                const source = outputCtx.createBufferSource();
                                source.buffer = audioBuffer;
                                source.connect(outputGain);
                                
                                const currentTime = outputCtx.currentTime;
                                if (currentTime < nextStartTimeRef.current) {
                                    source.start(nextStartTimeRef.current);
                                    nextStartTimeRef.current += audioBuffer.duration;
                                } else {
                                    source.start(currentTime);
                                    nextStartTimeRef.current = currentTime + audioBuffer.duration;
                                }
                                
                                audioSourcesRef.current.add(source);
                                source.onended = () => {
                                    audioSourcesRef.current.delete(source);
                                    if (audioSourcesRef.current.size === 0) {
                                        setIsAiSpeaking(false);
                                    }
                                };
                            } catch (e) {
                                console.error("Audio decode error", e);
                            }
                        }
                    }
                    }
                    if (message.serverContent?.turnComplete) {
                        if (currentAiTextRef.current.trim()) {
                            setChatHistory(prev => [...prev, { role: 'ai', content: currentAiTextRef.current }]);
                        }
                        currentAiTextRef.current = '';
                        setLiveTranscription(null);
                    }
                    if (message.serverContent?.interrupted) {
                        console.log("Live API interrupted by server.");
                        if (currentAiTextRef.current.trim()) {
                            setChatHistory(prev => [...prev, { role: 'ai', content: currentAiTextRef.current }]);
                        }
                        currentAiTextRef.current = '';
                        setLiveTranscription(null);
                        audioSourcesRef.current.forEach(source => {
                            try { source.stop(); } catch(e) {}
                        });
                        audioSourcesRef.current.clear();
                        nextStartTimeRef.current = 0;
                        setIsAiSpeaking(false);
                    }
                },
                onerror: (err) => {
                    // HANDLE onerror: Log exact error. Prevent silent failure.
                    console.error("Exact error from voice assistant:", err);
                    setErrorMsg("Connection Error: " + (err instanceof Error ? err.message : String(err)));
                    setAppState(AppState.ERROR);
                    setIsListening(false);
                    stopAudio();
                    isConnectingRef.current = false;
                },
                onclose: () => {
                    // HANDLE onend EVENT: Add recognition.onend handler. If stopped without user action -> DO NOT auto restart. Log reason.
                    console.log("recognition.onend triggered");
                    console.log("Reason: Stopped without user action or connection closed.");
                    setIsListening(false);
                    if (appStateRef.current === AppState.ACTIVE) {
                        setAppState(AppState.INTRO);
                    }
                    stopAudio();
                    isConnectingRef.current = false;
                }
            }
        });
        
        sessionRef.current = await sessionPromise;

    } catch (err) {
        console.error("error: ", err);
        setErrorMsg(err instanceof Error ? err.message : "System Failure");
        setAppState(AppState.ERROR);
        setIsListening(false);
        stopAudio();
        isConnectingRef.current = false;
    }
  };

  const endSession = async () => {
    playPowerDownSound();
    stopAudio();
    setAppState(AppState.INTRO);
  };

  const toggleMic = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    const newState = !isMicOn;
    setIsMicOn(newState);
    playMicToggleSound(newState);
  };

  const toggleSettings = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!isSettingsOpen) playSettingsOpenSound();
      else playCancelSound();
      setIsSettingsOpen(!isSettingsOpen);
  }
  
  const toggleParticles = (e: React.MouseEvent) => {
      e.stopPropagation();
      playToggleSound();
      setParticlesEnabled(prev => !prev);
  }

  const toggleVishalMode = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (vishalMode) {
          playPowerDownSound();
          setVishalMode(false);
          localStorage.setItem('vishalMode', 'false');
      } else {
          setShowScanner(true);
      }
  }

  const handleScannerUnlock = () => {
      setShowScanner(false);
      playAccessGrantedSound();
      setIsTransforming(true);
      
      setTimeout(() => {
          setVishalMode(true);
          localStorage.setItem('vishalMode', 'true');
          setParticlesEnabled(true);
          setUserHue(0); // Crimson
          setAiHue(0); // Crimson
          playTorchSound();
          setIsTransforming(false);
      }, 800);
  };

  const handleScannerCancel = () => {
      setShowScanner(false);
  };
  
  const purgeMemory = (e: React.MouseEvent) => {
      e.stopPropagation();
      playDataPurgeSound();
      setStatusToast("CONTEXT MEMORY PURGED");
      if (appState === AppState.ACTIVE) {
          endSession(); // Force reset to clear context
      }
  }

  const viewHistory = (e: React.MouseEvent) => {
      e.stopPropagation();
      playClickSound();
      setShowLogs(true);
  }

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  // --- Renders ---

  const renderSettingsModal = () => (
      <div 
        className="absolute bottom-20 right-4 sm:bottom-24 sm:right-8 md:bottom-12 md:right-12 z-50 pointer-events-auto animate-in slide-in-from-bottom-10 fade-in duration-300 w-[calc(100vw-2rem)] sm:w-96 max-w-full"
        onClick={(e) => e.stopPropagation()} 
      >
          <div className="w-full glass-panel rounded-2xl p-4 sm:p-6 border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col gap-4 sm:gap-6 backdrop-blur-3xl bg-black/90 max-h-[70vh] sm:max-h-[80vh] overflow-y-auto custom-scrollbar">
              <div className="flex justify-end items-center mb-2">
                  <button onClick={toggleSettings} className="p-2 -mr-2 rounded-full hover:bg-white/10 transition-colors">
                      <X className="w-4 h-4 text-white/50 hover:text-white" />
                  </button>
              </div>
              
              {/* Vishal's Mode Toggle */}
              <div className="flex items-center justify-between group cursor-pointer p-3 rounded-lg bg-white/5 border border-white/5 hover:border-red-500/50 transition-all" onClick={toggleVishalMode}>
                  <div className="flex items-center gap-3">
                      <ShieldCheck className={`w-5 h-5 ${vishalMode ? 'text-red-400' : 'text-white/40'}`} />
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-white tracking-wider">VISHAL MODE</span>
                        <span className="text-[9px] text-white/40">Awaken Crimson Fireball Core</span>
                      </div>
                  </div>
                  <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-300 ${vishalMode ? 'bg-red-600' : 'bg-white/10'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-300 ${vishalMode ? 'translate-x-5' : 'translate-x-0'}`}></div>
                  </div>
              </div>

              {/* Voice Selector Grid */}
              <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                      <Disc className="w-3 h-3 text-white/40" />
                      <span className="text-[10px] text-white/60 uppercase tracking-wider">Voice Model</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                      {VOICES.map((voice, idx) => (
                          <button 
                            key={voice}
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setActiveVoiceIndex(idx); 
                                playVoicePreview(voice); 
                            }}
                            className={`px-3 py-2 rounded-md text-xs font-mono transition-all border ${activeVoiceIndex === idx ? 'bg-white text-black border-white' : 'bg-transparent text-white/60 border-white/10 hover:border-white/30'}`}
                          >
                             <div className="flex items-center justify-between">
                                <span>{voice}</span>
                                {activeVoiceIndex === idx && <div className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />}
                             </div>
                          </button>
                      ))}
                  </div>
              </div>

              {/* Volume Slider */}
              <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                      <Volume2 className="w-3 h-3 text-white/40" />
                      <span className="text-[10px] text-white/60 uppercase tracking-wider">Output Gain</span>
                  </div>
                  <input 
                    type="range" min="0" max="2" step="0.1" 
                    value={outputVolume} 
                    onChange={(e) => { e.stopPropagation(); setOutputVolume(parseFloat(e.target.value)); }}
                    className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
                  />
              </div>

              {/* Particles Toggle */}
              <div className="flex items-center justify-between group cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors" onClick={toggleParticles}>
                  <div className="flex items-center gap-3">
                      <Sparkles className="w-4 h-4 text-white/40" />
                      <span className="text-xs font-light text-white/80">Starfield Particles</span>
                  </div>
                  <span className={`text-[10px] font-mono ${particlesEnabled ? 'text-green-300' : 'text-red-300'}`}>
                      {particlesEnabled ? 'ON' : 'OFF'}
                  </span>
              </div>

              {/* Color Themes */}
              <div className="flex flex-col gap-4 border-t border-white/5 pt-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <Palette className="w-3 h-3 text-white/40" />
                        <span className="text-[10px] text-white/60 uppercase tracking-wider">User Input Color</span>
                    </div>
                    <div className="flex justify-between">
                        {COLORS.map(c => (
                            <button 
                                key={c.name}
                                onClick={(e) => { e.stopPropagation(); playClickSound(); setUserHue(c.hue); }}
                                className={`w-6 h-6 rounded-full border border-white/10 transition-all hover:scale-110 flex items-center justify-center ${userHue === c.hue ? 'ring-2 ring-white scale-110' : ''}`}
                                style={{ backgroundColor: `hsl(${c.hue}, 80%, 60%)` }}
                            >
                                {userHue === c.hue && <Check className="w-3 h-3 text-black" />}
                            </button>
                        ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <Palette className="w-3 h-3 text-white/40" />
                        <span className="text-[10px] text-white/60 uppercase tracking-wider">AI Output Color</span>
                    </div>
                    <div className="flex justify-between">
                        {COLORS.map(c => (
                            <button 
                                key={c.name}
                                onClick={(e) => { e.stopPropagation(); playClickSound(); setAiHue(c.hue); }}
                                className={`w-6 h-6 rounded-full border border-white/10 transition-all hover:scale-110 flex items-center justify-center ${aiHue === c.hue ? 'ring-2 ring-white scale-110' : ''}`}
                                style={{ backgroundColor: `hsl(${c.hue}, 80%, 60%)` }}
                            >
                                {aiHue === c.hue && <Check className="w-3 h-3 text-black" />}
                            </button>
                        ))}
                    </div>
                  </div>
              </div>

              {/* System Actions */}
              <div className="flex flex-col gap-2 border-t border-white/5 pt-4">
                  <button 
                      onClick={(e) => { e.stopPropagation(); playClickSound(); setIsSettingsOpen(false); setShowAboutLegal(true); }}
                      className="w-full text-left px-4 py-2.5 rounded-lg hover:bg-white/5 text-xs text-white/70 hover:text-white transition-colors flex items-center gap-3"
                  >
                      <Info className="w-4 h-4" /> About & Legal
                  </button>
                  <button 
                      onClick={(e) => { e.stopPropagation(); playClickSound(); setIsSettingsOpen(false); setShowSignOutConfirm(true); }}
                      className="w-full text-left px-4 py-2.5 rounded-lg hover:bg-red-500/10 text-xs text-red-400 hover:text-red-300 transition-colors flex items-center gap-3"
                  >
                      <LogOut className="w-4 h-4" /> Sign Out
                  </button>
              </div>
          </div>
      </div>
  );

  const renderIntro = () => (
    <div 
      onClick={handleOrbClick}
      className="w-full h-full flex flex-col items-center justify-center cursor-pointer relative z-20 p-4 transition-all duration-500 ease-in-out"
    >
        {/* Settings Trigger on Intro Screen */}
        <div className="absolute bottom-6 right-6 md:bottom-8 md:right-8 z-40 flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
            {showSettingsTooltip && (
                <div className="hidden sm:block animate-in fade-in slide-in-from-right-4 duration-300 glass-panel px-3 py-1.5 rounded-full border border-white/10 text-[10px] text-white/80 tracking-widest uppercase">
                    Customize your Orion
                </div>
            )}
            <button 
                onClick={toggleSettings}
                onMouseEnter={playHoverSound}
                className="p-2.5 md:p-3 rounded-full glass-panel border border-white/10 hover:bg-white/10 backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-105 active:scale-95 group relative shadow-[0_0_15px_rgba(255,255,255,0.05)]"
            >
                <div className="absolute inset-0 rounded-full bg-white/5 animate-pulse opacity-50"></div>
                <Settings className="w-3.5 h-3.5 text-white/60 group-hover:text-white transition-colors relative z-10" />
            </button>
        </div>

        {isSettingsOpen && renderSettingsModal()}

        <div 
            className={`absolute left-1/2 transform -translate-x-1/2 flex flex-col items-center w-full max-w-md px-4 z-30 transition-all duration-1000 ease-out ${introPhase === 1 ? 'top-1/2 -translate-y-1/2 opacity-100 scale-100 blur-none' : introPhase > 1 ? 'top-[70%] -translate-y-1/2 opacity-100 scale-75 blur-none' : 'top-1/2 -translate-y-1/2 opacity-0 scale-95 blur-md'}`}
        >
            <div className="text-center select-none pointer-events-none flex-shrink-0 w-full">
                <div className="relative inline-block w-full">
                 <h1 className={`text-3xl sm:text-4xl md:text-5xl font-extralight tracking-[0.5em] ${vishalMode ? 'footer-shine-text-red' : 'footer-shine-text'} drop-shadow-[0_0_20px_rgba(255,255,255,0.2)] break-words whitespace-normal`}>
                   ORION
                 </h1>
               </div>
            </div>
        </div>
    </div>
  );

  const renderActive = () => (
    <div className="relative w-full h-full flex flex-col items-center justify-between py-6 sm:py-8 md:py-12 z-20 animate-in fade-in duration-500 pointer-events-none">
      
      {/* Top Status */}
      <div className="w-full flex justify-center items-center px-4 sm:px-8 md:px-12 pt-4 sm:pt-6 md:pt-8 pointer-events-auto flex-shrink-0 transition-all duration-500 ease-in-out">
        <div className="glass-panel px-4 sm:px-6 py-1.5 sm:py-2 rounded-full flex items-center gap-3 sm:gap-4 border border-white/10 bg-black/20 backdrop-blur-md shadow-2xl max-w-full overflow-hidden">
           <div 
            className={`w-1.5 h-1.5 rounded-full shadow-[0_0_10px_currentColor] transition-colors duration-300 flex-shrink-0`}
            style={{ 
                backgroundColor: isAiSpeaking ? `hsl(${aiHue}, 80%, 60%)` : `hsl(${userHue}, 80%, 60%)`,
                color: isAiSpeaking ? `hsl(${aiHue}, 80%, 60%)` : `hsl(${userHue}, 80%, 60%)`
            }}
           ></div>
           <span className="text-[8px] sm:text-[10px] font-mono text-slate-300 tracking-[0.2em] sm:tracking-[0.3em] uppercase truncate">
             {isAiSpeaking ? 'TRANSMITTING' : 'LISTENING'}
           </span>
        </div>
      </div>

      {/* Live Text Area Fallback */}
      <div className="flex-1 w-full flex flex-col justify-end items-center px-4 sm:px-8 md:px-24 pointer-events-auto z-30 pb-6 sm:pb-8 md:pb-12 overflow-hidden">
          
          {/* Live Transcription Display */}
          {liveTranscription && (
              <div className="w-full max-w-2xl mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <p 
                    className="text-lg sm:text-xl md:text-2xl font-light tracking-wide drop-shadow-lg transition-colors duration-500"
                    style={{ color: liveTranscription.role === 'ai' ? `hsl(${aiHue}, 80%, 80%)` : `hsl(${userHue}, 80%, 80%)` }}
                  >
                      {liveTranscription.text}
                  </p>
              </div>
          )}
      </div>

      {/* Control Deck - Perfectly Symmetrical */}
      <div className="flex items-center justify-center gap-6 sm:gap-8 md:gap-12 pb-12 sm:pb-16 md:pb-20 pointer-events-auto w-full max-w-lg flex-shrink-0 px-4 transition-all duration-500 ease-in-out">
         
         {/* Mic Control */}
         <button 
           onClick={(e) => { playClickSound(); toggleMic(e); }}
           onMouseEnter={playHoverSound}
           className={`p-3 sm:p-4 rounded-full glass-panel border border-white/5 transition-all duration-300 group relative overflow-hidden flex-shrink-0 ${!isMicOn ? 'bg-red-500/10 border-red-500/30' : 'hover:bg-white/5'}`}
         >
           {/* Inner Glow */}
           <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
           {isMicOn ? 
             <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-white/60 group-hover:text-white transition-colors duration-300" /> : 
             <MicOff className="w-4 h-4 sm:w-5 sm:h-5 text-red-400/80 group-hover:text-red-400 transition-colors duration-300" />
           }
         </button>
         
         {/* Power Control (Center, slightly distinct) */}
         <button 
           onClick={(e) => { playPowerDownSound(); endSession(); }}
           onMouseEnter={playHoverSound}
           className="p-3 sm:p-4 rounded-full glass-panel border border-white/5 hover:border-red-500/40 hover:bg-red-500/10 transition-all duration-300 group relative shadow-[0_0_0_1px_rgba(255,255,255,0.05)] flex-shrink-0"
         >
             <Power className="w-4 h-4 sm:w-5 sm:h-5 text-white/60 group-hover:text-red-200 transition-colors duration-300" />
         </button>
      </div>

    </div>
  );

  const renderError = () => (
      <div className="relative z-50 flex flex-col items-center justify-center h-full text-center px-4 animate-in fade-in w-full">
          <div className="text-red-400 text-xs tracking-[0.2em] font-mono mb-4 uppercase">System Malfunction</div>
          <div className="text-white/80 text-sm sm:text-base font-light tracking-wider mb-8 break-words whitespace-normal max-w-md px-4">
              {errorMsg?.includes('Gemini API Key') ? "The voice intelligence network is currently offline. Please configure the core API Key environment variables to restore connection. This is our setup issue, not your fault." : (errorMsg || "Connection Lost")}
          </div>
          <button 
            onClick={() => setAppState(AppState.INTRO)}
            className="px-6 sm:px-8 py-3 rounded-full border border-white/20 hover:bg-white/10 text-[10px] sm:text-xs tracking-[0.2em] text-white transition-all uppercase"
          >
            Acknowledge & Return
          </button>
      </div>
  );

  return (
    <div className={`fixed inset-0 overflow-hidden bg-black text-white selection:bg-white/20 transition-colors duration-1000`}>
      
      {/* Top Left Global Controls */}
      <div className="absolute top-4 sm:top-6 lg:top-8 left-4 flex gap-3 z-50">
          <button 
            onClick={() => { playClickSound(); setShowDashboard(true); }}
            className="p-3 sm:p-4 rounded-full bg-white/5 border border-white/10 hover:border-white/30 text-white/50 hover:text-white hover:bg-white/10 transition-all backdrop-blur-md shadow-lg group relative"
            title="System Dashboard"
          >
            <LayoutDashboard className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:scale-110" />
          </button>
      </div>

      {showScanner && <PasswordPrompt onUnlock={handleScannerUnlock} onCancel={handleScannerCancel} />}

      {/* Background Layer - Clean Space Particles */}
      <div className="absolute inset-0 z-0 pointer-events-none">
          <Background onClickRipple={playHoverSound} enabled={particlesEnabled} />
      </div>
      
      {/* Visualizer Layer - Sitting in center (z-10) */}
      <div className={`absolute inset-0 z-10 transition-all duration-1000 ease-out will-change-transform ${appState === AppState.INTRO ? (introPhase >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-50') : 'opacity-90 scale-100'}`}>
        {vishalMode ? (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div 
              className="relative flex items-center justify-center pointer-events-auto cursor-pointer animate-float w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] md:w-[460px] md:h-[460px]"
              onClick={handleOrbClick}
              onMouseEnter={() => { if(appState === AppState.INTRO) playAtomHoverSound(); }}
            >
              <ToonFireball
                background="transparent"
                baseColor="#510e05"
                accentColor="#b59c18"
                speed={isAiSpeaking ? 160 : 100}
                distance={6}
                interaction={true}
              />
            </div>
          </div>
        ) : (
          <OrbVisualizer 
              analyser={analyserRef.current} 
              inputAnalyser={inputAnalyserRef.current}
              isActive={appState === AppState.ACTIVE} 
              isSpeaking={isAiSpeaking}
              isMicOn={isMicOn}
              userHue={userHue}
              aiHue={aiHue}
              onHoverStart={() => { if(appState === AppState.INTRO) playAtomHoverSound(); }}
              vishalMode={vishalMode}
          />
        )}
      </div>

      {/* UI Layer - Sitting above everything (z-20) */}
      <div className="relative z-20 w-full h-full">
        {/* Toast Status */}
        {statusToast && (
            <div className="absolute top-12 left-1/2 transform -translate-x-1/2 glass-panel px-6 py-2 rounded-full border border-white/20 text-xs font-mono tracking-widest text-white animate-in slide-in-from-top-5 fade-in z-50">
                {statusToast}
            </div>
        )}

        {appState === AppState.INTRO && renderIntro()}
        {appState === AppState.CONNECTING && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-50 pointer-events-none backdrop-blur-sm bg-black/20 transition-all duration-500">
                <div className="relative w-24 h-24 flex items-center justify-center">
                   <div className="absolute inset-0 border border-white/5 rounded-full animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                   <div className="absolute inset-2 border border-white/10 rounded-full animate-spin" style={{ animationDuration: '3s' }}></div>
                   <div className="absolute inset-4 border border-t-white/40 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}></div>
                   <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)] animate-pulse"></div>
                </div>
                <div className="mt-8 text-[9px] font-mono tracking-[0.4em] text-white/50 uppercase animate-pulse">Orion is connecting...</div>
            </div>
        )}
        {appState === AppState.ACTIVE && renderActive()}
        {appState === AppState.ERROR && renderError()}
      </div>

      {/* Transformation Animation Overlay */}
      {isTransforming && (
        <div className="fixed inset-0 z-[120] flex flex-col items-center justify-center pointer-events-none overflow-hidden transition-all duration-1000 backdrop-blur-2xl bg-black/40">
            <div className="relative w-32 h-32 flex items-center justify-center">
                <div className="absolute inset-0 border-2 border-white/10 rounded-full"></div>
                <div className="absolute inset-0 border-2 border-white rounded-full border-t-transparent animate-spin"></div>
                <div className="w-2 h-2 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]"></div>
            </div>
            <div className="mt-8 text-white tracking-[0.5em] text-xs font-mono uppercase animate-pulse">
                Initializing Vishal Mode
            </div>
        </div>
      )}

      {/* Logs Modal */}
      {showLogs && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-md animate-in fade-in duration-300 p-4">
              <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.8)] animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
                  <div className="flex justify-between items-center p-4 border-b border-white/10">
                      <h3 className="text-white text-sm tracking-widest uppercase font-light">Session Logs</h3>
                      <button onClick={() => { playCancelSound(); setShowLogs(false); }}><X className="w-4 h-4 text-white/40 hover:text-white" /></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 custom-scrollbar flex flex-col gap-4">
                      {chatHistory.length === 0 ? (
                          <div className="text-center text-white/40 text-xs py-8">No logs available for this session.</div>
                      ) : (
                          chatHistory.map((log, idx) => (
                              <div key={idx} className={`flex flex-col ${log.role === 'user' ? 'items-end' : 'items-start'}`}>
                                  <span className="text-[9px] text-white/30 uppercase tracking-widest mb-1">{log.role === 'user' ? 'You' : 'Orion'}</span>
                                  <div 
                                    className={`px-4 py-2 rounded-2xl max-w-[80%] text-sm font-light ${log.role === 'user' ? 'bg-white/10 text-white rounded-tr-sm' : 'bg-transparent border border-white/10 text-white/80 rounded-tl-sm'}`}
                                  >
                                      {log.content}
                                  </div>
                              </div>
                          ))
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Sign Out Confirmation Modal */}
      {showSignOutConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#0a0a0a] border border-white/10 p-6 rounded-2xl max-w-[320px] w-full mx-4 shadow-[0_0_40px_rgba(0,0,0,0.5)] animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]">
            <h3 className="text-white text-xl font-light tracking-wide mb-3 text-center">Sign Out</h3>
            <p className="text-white/50 text-xs sm:text-sm mb-8 text-center font-light">Are you sure you want to sign out from Orion?</p>
            <div className="flex gap-4 justify-center">
              <button 
                onClick={() => { playCancelSound(); setShowSignOutConfirm(false); }}
                className="px-6 py-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition-all duration-300 text-xs tracking-wider uppercase"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  playConfirmSound();
                  setShowSignOutConfirm(false);
                  signOut(auth);
                }}
                className="px-6 py-2.5 rounded-full bg-white text-black hover:bg-white/90 transition-all duration-300 text-xs tracking-wider uppercase font-medium shadow-[0_0_15px_rgba(255,255,255,0.2)]"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Login Screen Overlay */}
      {showLoginScreen && (
        <LoginScreen 
          onLoginSuccess={() => {
            setShowLoginScreen(false);
            startSession();
          }} 
          onClose={() => setShowLoginScreen(false)}
          onSkip={() => {
            setSkippedLogin(true);
            setShowLoginScreen(false);
            startSession();
          }}
        />
      )}

      {/* About & Legal Overlay */}
      {showAboutLegal && (
        <AboutLegalSystem onClose={() => setShowAboutLegal(false)} />
      )}

      {/* System Dashboard Overlay */}
      {showDashboard && (
        <SystemDashboard onClose={() => setShowDashboard(false)} />
      )}

      {/* Footer */}
      <div className="absolute bottom-0 left-0 w-full pb-4 sm:pb-[20px] text-center pointer-events-none z-50 flex justify-center items-center px-4">
        <p className={`font-sans text-[8px] sm:text-[10px] md:text-xs ${vishalMode ? 'footer-shine-text-red opacity-80' : 'footer-shine-text opacity-100'} tracking-widest uppercase break-words whitespace-normal max-w-full`}>
          © 2026–2027 ORION BY VISHAL SHARMA. ALL RIGHTS RESERVED.
        </p>
      </div>
    </div>
  );
}
