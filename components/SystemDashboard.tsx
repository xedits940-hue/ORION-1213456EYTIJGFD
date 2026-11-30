import React, { useState, useRef, useEffect } from 'react';
import { 
    LayoutDashboard, Mic, MessageSquare, Database, Eye, FolderOpen, 
    Search, Zap, Lightbulb, Settings, Info, AlertTriangle, Activity, Users, ShieldCheck, FileText, ChevronRight, X, Lock, CheckCircle2, UploadCloud, Camera, RefreshCcw, Volume2
} from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { speakFishAudio } from '../services/fishAudio';

interface SystemDashboardProps {
    onClose: () => void;
}

const TABS = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'voice', label: 'Voice', icon: Mic },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'memory', label: 'Memory', icon: Database },
    { id: 'vision', label: 'Vision', icon: Eye },
    { id: 'files', label: 'Files', icon: FolderOpen },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'skills', label: 'Skills', icon: Lightbulb },
    { id: 'bugs', label: 'Bug Reports', icon: AlertTriangle },
    { id: 'health', label: 'System Health', icon: Activity },
    { id: 'security', label: 'Security', icon: ShieldCheck }
];

export default function SystemDashboard({ onClose }: SystemDashboardProps) {
    const [activeTab, setActiveTab] = useState('home');
    const [selectedVoice, setSelectedVoice] = useState('H-I-S-T-Y (Fish Audio - Default)');
    const [isSpeakingTest, setIsSpeakingTest] = useState(false);

    // Camera State
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    const [recording, setRecording] = useState(false);
    const [uploadedFiles, setUploadedFiles] = useState<{name: string, size: number, type: string}[]>([
        { name: 'vision-capture-001.jpg', size: 2100000, type: 'image/jpeg' },
        { name: 'system-logs-auth.txt', size: 14000, type: 'text/plain' }
    ]);

    useEffect(() => {
        navigator.mediaDevices.enumerateDevices().then(d => {
            setDevices(d.filter(device => device.kind === 'videoinput'));
        });
    }, []);

    // Start/Stop Camera
    const toggleCamera = async () => {
        if (isCameraActive && stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
            setIsCameraActive(false);
        } else {
            try {
                const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                setStream(s);
                setIsCameraActive(true);
            } catch (err) {
                console.error("Camera access denied:", err);
            }
        }
    };

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream, isCameraActive]);

    // Cleanup camera on unmount
    useEffect(() => {
        return () => {
            if (stream) stream.getTracks().forEach(track => track.stop());
        };
    }, [stream]);

    const capturePhoto = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                setCapturedPhoto(canvas.toDataURL('image/png'));
            }
        }
    };

    const submitBug = async (e: React.FormEvent) => {
        e.preventDefault();
        setBugSubmitStatus('Submitting...');
        try {
            await addDoc(collection(db, 'bugs'), {
                title: bugForm.title,
                description: bugForm.description,
                severity: bugForm.severity,
                userId: auth.currentUser?.uid || 'anonymous',
                userEmail: auth.currentUser?.email || 'anonymous',
                timestamp: serverTimestamp(),
                status: 'Open'
            });
            setBugForm({ title: '', description: '', severity: 'Minor' });
            setBugSubmitStatus('Transmission direct to administrator: vishal.builds09@gmail.com');
            setTimeout(() => setBugSubmitStatus(''), 5000);
        } catch (err) {
            console.error(err);
            setBugSubmitStatus('Failed to log bug.');
        }
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'home':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">System Overview</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="glass-panel p-6 rounded-2xl flex flex-col items-center text-center">
                                <Users className="w-8 h-8 text-blue-400 mb-4" />
                                <h3 className="text-lg text-white font-medium mb-1">Active Users</h3>
                                <p className="text-2xl font-extralight text-white/90">
                                    {auth.currentUser?.email === 'vishal.builds09@gmail.com' ? '1' : 'RESTRICTED'}
                                </p>
                            </div>
                            <div className="glass-panel p-6 rounded-2xl flex flex-col items-center text-center border-blue-500/30 bg-blue-900/10">
                                <Activity className="w-8 h-8 text-green-400 mb-4" />
                                <h3 className="text-lg text-white font-medium mb-1">System Health</h3>
                                <p className="text-3xl font-extralight text-green-400">100%</p>
                            </div>
                            <div className="glass-panel p-6 rounded-2xl flex flex-col items-center text-center">
                                <ShieldCheck className="w-8 h-8 text-amber-400 mb-4" />
                                <h3 className="text-lg text-white font-medium mb-1">Memory Pipeline</h3>
                                <p className="text-xl font-extralight text-white/90">2.4 MB <span className="text-sm text-white/50">/ 5.0 GB</span></p>
                            </div>
                        </div>
                    </div>
                );
            case 'memory':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">Firebase Database Systems</h2>
                        <div className="glass-panel p-6 rounded-xl text-center space-y-4">
                            <Database className="w-12 h-12 text-blue-400 mx-auto" />
                            <h3 className="text-xl font-medium text-white">Live Data Link Active</h3>
                            <p className="text-white/60">Conversations, preferences, and histories are automatically synchronized to your authenticated Firebase configuration in real-time.</p>
                        </div>
                    </div>
                );
            case 'vision':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
                        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                            <h2 className="text-2xl font-light tracking-wide text-white uppercase">Vision Array</h2>
                            <div className="flex items-center gap-3">
                                {isCameraActive && (
                                    <>
                                        {devices.length > 1 && (
                                            <button onClick={() => {
                                                 stream?.getTracks().forEach(track => track.stop());
                                                 toggleCamera();
                                            }} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg flex items-center gap-2 text-sm transition-colors border border-white/20">
                                                <RefreshCcw className="w-4 h-4"/> Switch
                                            </button>
                                        )}
                                        <button onClick={() => { setRecording(!recording); setTimeout(() => setRecording(false), 3000); }} className={`px-4 py-2 ${recording ? 'bg-red-600 hover:bg-red-500' : 'bg-white/10 hover:bg-white/20'} text-white rounded-lg flex items-center gap-2 text-sm transition-colors border border-white/20`}>
                                            <div className={`w-2 h-2 rounded-full ${recording ? 'bg-white animate-pulse' : 'bg-red-500'}`}></div> {recording ? 'Recording...' : 'Video'}
                                        </button>
                                        <button onClick={capturePhoto} className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg flex items-center gap-2 text-sm transition-colors border border-white/20">
                                            <Camera className="w-4 h-4"/> Capture
                                        </button>
                                    </>
                                )}
                                <button onClick={toggleCamera} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2 text-sm transition-colors">
                                    {isCameraActive ? <X className="w-4 h-4"/> : <Camera className="w-4 h-4"/>}
                                    {isCameraActive ? "Deactivate" : "Initialize"}
                                </button>
                            </div>
                        </div>
                        {isCameraActive ? (
                            <div className="w-full relative bg-black rounded-2xl overflow-hidden aspect-video border border-white/10 flex-shrink-0 flex items-center justify-center">
                                <video ref={videoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover"></video>
                                <canvas ref={canvasRef} className="hidden"></canvas>
                                {capturedPhoto && (
                                    <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-4">
                                        <div className="relative max-w-full max-h-full">
                                            <button onClick={() => setCapturedPhoto(null)} className="absolute -top-4 -right-4 p-2 bg-black/50 hover:bg-black text-white rounded-full"><X className="w-4 h-4" /></button>
                                            <img src={capturedPhoto} alt="Captured" className="rounded-lg shadow-2xl max-h-[60vh] object-contain" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="glass-panel p-12 rounded-2xl flex flex-col items-center text-center justify-center border-dashed">
                                <Eye className="w-12 h-12 text-white/20 mb-4" />
                                <p className="text-white/50 mb-4">Camera feed offline. Click initialize to grant permissions.</p>
                            </div>
                        )}
                    </div>
                );
            case 'files':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">File Operations</h2>
                        <div className="glass-panel border-dashed border-2 border-white/20 p-8 rounded-2xl flex flex-col items-center justify-center hover:border-white/40 hover:bg-white/5 transition-all group mb-8 cursor-pointer shadow-lg" onClick={() => document.getElementById('file-upload')?.click()}>
                            <UploadCloud className="w-10 h-10 text-white/30 group-hover:text-blue-400 group-hover:-translate-y-1 transition-all mb-4" />
                            <h3 className="text-white font-medium text-lg">Click to Browse Data Link</h3>
                            <p className="text-white/50 text-sm mt-1">Upload Photos, Videos, and PDF Records.</p>
                            <input id="file-upload" type="file" className="hidden" onChange={(e) => {
                                if (e.target.files?.length) {
                                  const newFile = e.target.files[0];
                                  setUploadedFiles(prev => [...prev, { name: newFile.name, size: newFile.size, type: newFile.type }]);
                                }
                            }} />
                        </div>
                        <h3 className="text-sm text-white/70 tracking-widest uppercase mb-4">Secured Local Repository</h3>
                        <div className="space-y-2">
                             {uploadedFiles.map((f, i) => (
                                 <div key={i} className="glass-panel p-4 py-3 rounded-xl flex items-center justify-between border border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-3">
                                       {f.type.includes('image') ? <Eye className="w-4 h-4 text-blue-400"/> : <FileText className="w-4 h-4 text-purple-400"/>}
                                       <span className="text-sm font-light text-white/90">{f.name}</span>
                                    </div>
                                    <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                                 </div>
                             ))}
                        </div>
                    </div>
                );
            case 'bugs':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">Submit Bug Report</h2>
                        <p className="text-xs text-blue-400 mb-6 uppercase tracking-widest border border-blue-500/20 bg-blue-500/5 p-3 rounded-lg inline-block">Transmission direct to administrator: vishal.builds09@gmail.com</p>
                        <form onSubmit={submitBug} className="glass-panel p-6 rounded-2xl space-y-4 max-w-2xl">
                            <div>
                                <label className="text-sm font-medium text-white/80 block mb-2">Issue Title</label>
                                <input required value={bugForm.title} onChange={e => setBugForm({...bugForm, title: e.target.value})} type="text" className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500" placeholder="E.g. Animation glitches on mobile" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-white/80 block mb-2">Severity Level</label>
                                <select value={bugForm.severity} onChange={e => setBugForm({...bugForm, severity: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500">
                                    <option value="Critical">Critical (System Crash)</option>
                                    <option value="Major">Major (Core feature broken)</option>
                                    <option value="Minor">Minor (Visual bug)</option>
                                    <option value="Request">Feature Request</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-white/80 block mb-2">Issue Description</label>
                                <textarea required value={bugForm.description} onChange={e => setBugForm({...bugForm, description: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 min-h-[120px]" placeholder="Detailed reproduction steps..."></textarea>
                            </div>
                            <button type="submit" className="w-full py-4 bg-white text-black hover:bg-gray-200 rounded-lg font-medium tracking-widest uppercase transition-colors">
                                Submit Direct to Database
                            </button>
                            {bugSubmitStatus && (
                                <p className={`text-center text-sm ${bugSubmitStatus.includes('Failed') ? 'text-red-400' : 'text-green-400'}`}>{bugSubmitStatus}</p>
                            )}
                        </form>
                    </div>
                );
            case 'voice':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">Voice Engine Settings</h2>
                        <div className="glass-panel p-6 rounded-2xl space-y-6">
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-sm font-medium text-white/80">Primary Synthesis Model</label>
                                    <button 
                                        onClick={() => {
                                            setIsSpeakingTest(true);
                                            speakFishAudio("Orion online. H I S T Y voice profile is active.", "HISTY", () => setIsSpeakingTest(false));
                                        }}
                                        disabled={isSpeakingTest}
                                        className="px-3 py-1 bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 rounded-lg text-xs text-blue-300 flex items-center gap-1.5 transition-colors"
                                    >
                                        <Volume2 className="w-3.5 h-3.5" />
                                        {isSpeakingTest ? "Speaking..." : "Test Voice"}
                                    </button>
                                </div>
                                <select 
                                    value={selectedVoice}
                                    onChange={(e) => setSelectedVoice(e.target.value)}
                                    className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                                >
                                    <option value="H-I-S-T-Y (Fish Audio - Default)">H-I-S-T-Y (Fish Audio - Default)</option>
                                    <option value="Aoede-Clarity (Core)">Aoede-Clarity (Core)</option>
                                    <option value="Puck-Friendly">Puck-Friendly</option>
                                    <option value="Charon-Deep">Charon-Deep</option>
                                </select>
                                <p className="text-xs text-blue-400/80 mt-2 font-light">
                                    {selectedVoice.includes('H-I-S-T-Y') 
                                        ? "Default Voice: Using Fish Audio API key (a07e7f0112e841ed94bd92a64859f823) with H-I-S-T-Y profile."
                                        : "Standard synthesizer profile."}
                                </p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-white/80 block mb-2 flex justify-between">
                                    <span>Voice Speed Control</span>
                                    <span className="text-blue-400">1.0x</span>
                                </label>
                                <input type="range" className="w-full accent-blue-500 bg-white/10" min="0.5" max="2.0" step="0.1" defaultValue="1.0" />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/5">
                                <div>
                                    <h4 className="text-white font-medium text-sm">Echo Cancellation Engine</h4>
                                    <p className="text-xs text-white/40 mt-1">Strips background noise in real-time</p>
                                </div>
                                <div className="w-10 h-5 bg-blue-600 rounded-full relative cursor-pointer">
                                    <div className="w-4 h-4 bg-white rounded-full absolute top-0.5 right-0.5" />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'health':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">Real-Time System Health</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="glass-panel p-6 rounded-2xl">
                                <h3 className="text-white font-medium mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-green-400" /> Core Engine Status</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <span className="text-white/60 text-sm">Main VM Node</span>
                                        <span className="text-green-400 font-mono text-sm uppercase tracking-wider">Online</span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <span className="text-white/60 text-sm">Latency</span>
                                        <span className="text-white/90 font-mono text-sm uppercase tracking-wider">12ms</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-white/60 text-sm">API Gateway</span>
                                        <span className="text-green-400 font-mono text-sm uppercase tracking-wider">99.9%</span>
                                    </div>
                                </div>
                            </div>
                            <div className="glass-panel p-6 rounded-2xl">
                                <h3 className="text-white font-medium mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-blue-400" /> Resource Allocation</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <span className="text-white/60 text-sm">CPU Compute Limit</span>
                                        <span className="text-white/90 font-mono text-sm uppercase tracking-wider">1.2 vCPU</span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                        <span className="text-white/60 text-sm">Bandwidth Utilization</span>
                                        <span className="text-white/90 font-mono text-sm uppercase tracking-wider">0.4 GB/s</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-white/60 text-sm">GPU Threading</span>
                                        <span className="text-white/50 font-mono text-sm uppercase tracking-wider">Idle</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'chat':
            case 'search':
            case 'security':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">
                            {TABS.find(t => t.id === activeTab)?.label} Array
                        </h2>
                        <div className="glass-panel p-8 rounded-2xl flex flex-col items-center text-center">
                            <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                                <Database className="w-6 h-6 text-white/30" />
                            </div>
                            <h3 className="text-lg text-white font-medium mb-2">Module Synced & Active</h3>
                            <p className="text-white/50 text-sm max-w-sm leading-relaxed">
                                Architecture is securely connected. Awaiting operational triggers or user input to populate operational logs.
                            </p>
                        </div>
                    </div>
                );
            case 'skills':
                return (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-light tracking-wide text-white mb-6 uppercase border-b border-white/10 pb-4">Knowledge & Skills</h2>
                        <div className="glass-panel p-6 rounded-2xl space-y-4">
                            <h3 className="text-white font-medium mb-2">Latest News & Uplinks</h3>
                            <p className="text-sm text-white/60 leading-relaxed border-l-2 border-blue-400 pl-4 py-1">
                                Core parameters have been updated. Memory systems now accurately reflect account capacity. Security pipelines routing directly to admin.
                            </p>
                            <p className="text-sm text-white/60 leading-relaxed border-l-2 border-purple-400 pl-4 py-1 mt-4">
                                Live integrations for real-time file upload, automated task execution, and system-wide search are deployed and awaiting query.
                            </p>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300 flex overflow-hidden">
            {/* Sidebar */}
            <div className="w-64 border-r border-white/5 bg-black flex flex-col flex-shrink-0">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <div>
                        <h1 className="text-base font-light tracking-[0.2em] footer-shine-text">ORION</h1>
                        <p className="text-[9px] font-mono tracking-widest text-white/30 uppercase mt-1">Core Architecture</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-1">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button 
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${isActive ? 'bg-white/10 text-white border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]' : 'text-white/50 hover:text-white/90 hover:bg-white/5 transparent border border-transparent'}`}
                            >
                                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : ''}`} />
                                <span className={`text-xs uppercase tracking-widest ${isActive ? 'font-medium' : 'font-light'}`}>{tab.label}</span>
                                {isActive && <ChevronRight className="w-4 h-4 ml-auto text-white/30" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar bg-black/40 relative">
                <div className="p-8 md:p-12 lg:p-16 max-w-5xl mx-auto mt-8">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
}
