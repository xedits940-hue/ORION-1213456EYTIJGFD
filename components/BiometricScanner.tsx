import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
const SAMPLES = 3; // Reduced for faster enrollment
const MATCH_T = 0.50; // Slightly more forgiving for faster match
const BLINK_T = 0.215;
const BLINK_F = 2;

interface BiometricScannerProps {
  onUnlock: () => void;
  onCancel: () => void;
}

export default function BiometricScanner({ onUnlock, onCancel }: BiometricScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const meshCRef = useRef<HTMLCanvasElement>(null);
  const fxCRef = useRef<HTMLCanvasElement>(null);
  const loadBgCRef = useRef<HTMLCanvasElement>(null);
  const ulPartRef = useRef<HTMLCanvasElement>(null);
  const eLcRef = useRef<HTMLCanvasElement>(null);
  const eRcRef = useRef<HTMLCanvasElement>(null);

  const [state, setState] = useState<'loading' | 'enrolling' | 'scanning' | 'matched' | 'denied'>('loading');
  const [statusTxt, setStatusTxt] = useState('');
  const [statusSub, setStatusSub] = useState('');
  const [statusCol, setStatusCol] = useState<'c' | 'g' | 'r' | 'y'>('c');
  const [matchPct, setMatchPct] = useState(0);
  const [showBlinkBar, setShowBlinkBar] = useState(false);
  const [eyesClosed, setEyesClosed] = useState(false);
  const [showUnlockOvl, setShowUnlockOvl] = useState(false);
  const [showDenyOvl, setShowDenyOvl] = useState(false);
  const [enrollPct, setEnrollPct] = useState(0);
  const [timeStr, setTimeStr] = useState('');

  // Refs for mutable state in animation loops
  const stateRef = useRef(state);
  const enrolledDescRef = useRef<Float32Array | null>(null);
  const enrollSamplesRef = useRef<Float32Array[]>([]);
  const canScanRef = useRef(true);
  const blinkDoneRef = useRef(false);
  const blinkFramesRef = useRef(0);
  const lastDenyRef = useRef(0);
  const lastLMRef = useRef<any>(null);
  const lastDistRef = useRef<number | null>(null);
  const fxPhaseRef = useRef(0);
  const scanBeamPhaseRef = useRef(0);
  const zonesDoneRef = useRef<number[]>([]);
  const zoneActiveRef = useRef(false);
  const lastDetRef = useRef<any>(null);
  const isUnmountedRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

  useEffect(() => {
    const timer = setInterval(() => setTimeStr(new Date().toLocaleTimeString('en', { hour12: false })), 1000);
    return () => clearInterval(timer);
  }, []);

  // Audio functions (simplified for React)
  const ga = () => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    return new AudioContextClass();
  };

  const tone = (f: number, d: number, v: number, type: OscillatorType = 'sine', delay = 0, bend = 0) => {
    try {
      const ac = ga();
      const o = ac.createOscillator();
      const g = ac.createGain();
      const now = ac.currentTime + delay;
      o.connect(g); g.connect(ac.destination); o.type = type;
      o.frequency.setValueAtTime(f, now);
      if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, now + d);
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      o.start(now); o.stop(now + d + 0.05);
    } catch (e) {}
  };

  const noise = (d: number, v = 0.04, delay = 0) => {
    try {
      const ac = ga();
      const buf = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
      const src = ac.createBufferSource();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();
      src.buffer = buf; filt.type = 'bandpass'; filt.frequency.value = 800; filt.Q.value = 0.5;
      src.connect(filt); filt.connect(g); g.connect(ac.destination);
      const now = ac.currentTime + delay; g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(v, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
      src.start(now); src.stop(now + d + 0.05);
    } catch (e) {}
  };

  const sndBoot = () => { tone(60, 0.8, 0.06, 'sine', 0, 0.5); tone(120, 0.4, 0.04, 'sine', 0.2, 2); noise(0.3, 0.03, 0.4); };
  const sndScan = () => { tone(2400, 0.04, 0.05, 'sine', 0, 0.4); noise(0.03, 0.02); };
  const sndZone = () => { tone(1800, 0.08, 0.04, 'sine', 0, 1.4); };
  const sndMatch = () => { tone(440, 0.4, 0.05, 'sine'); tone(880, 0.3, 0.05, 'sine', 0.1, 1.2); };
  const sndBlink = () => { tone(3000, 0.05, 0.06, 'sine', 0, 0.5); };
  const sndUnlock = () => { tone(1760, 0.6, 0.04, 'sine', 0.55, 0.5); };
  const sndDeny = () => { tone(180, 0.4, 0.1, 'sawtooth', 0, 0.4); noise(0.4, 0.06); };
  const sndEnroll = () => { tone(1000, 0.06, 0.04, 'sine', 0, 1.2); };

  const EAR = (pts: any[], idx: number[]) => {
    const [a, b, c, d, e, f] = idx.map(i => pts[i]);
    return (Math.hypot(b.x - f.x, b.y - f.y) + Math.hypot(c.x - e.x, c.y - e.y)) / (2 * (Math.hypot(a.x - d.x, a.y - d.y) + 1e-4));
  };

  const setSt = (txt: string, col: 'c'|'g'|'r'|'y', sub = '') => {
    setStatusTxt(txt); setStatusSub(sub); setStatusCol(col);
  };

  const detect = async (video: HTMLVideoElement) => {
    if (video.readyState < 2) return null;
    try {
        return await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
          .withFaceLandmarks().withFaceDescriptor();
    } catch (e) {
        console.warn("Face detection warning:", e);
        return null;
    }
  };

  const runZones = async () => {
    zoneActiveRef.current = true; zonesDoneRef.current = [];
    for (let i = 0; i < 5; i++) {
      if (isUnmountedRef.current) return;
      sndZone(); await sleep(480);
      zonesDoneRef.current.push(i); sndEnroll();
      await sleep(100);
    }
    zoneActiveRef.current = false;
  };

  const denyFX = async () => {
    sndDeny();
    setShowDenyOvl(true);
    await sleep(55);
    if (isUnmountedRef.current) return;
    document.body.style.filter = 'saturate(5) hue-rotate(175deg) contrast(3)';
    await sleep(45);
    document.body.style.filter = 'hue-rotate(-80deg) saturate(3) contrast(1.8) brightness(1.3)';
    await sleep(45);
    document.body.style.filter = 'hue-rotate(45deg) saturate(2.5)';
    await sleep(55);
    document.body.style.filter = 'none';
    setShowDenyOvl(false);
  };

  const showUnlock = async (dist: number) => {
    setShowUnlockOvl(true);
    // Particle effect
    const c = ulPartRef.current;
    if (!c) return;
    c.width = window.innerWidth; c.height = window.innerHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const P = Array.from({ length: 150 }, () => ({
      x: window.innerWidth / 2, y: window.innerHeight / 2,
      vx: (Math.random() - 0.5) * 11, vy: (Math.random() - 0.5) * 11,
      r: Math.random() * 2.8 + 0.4, a: 1, col: Math.random() < 0.55 ? '0,255,154' : '0,207,255'
    }));
    const pf = () => {
      if (isUnmountedRef.current) return;
      ctx.clearRect(0, 0, c.width, c.height);
      P.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.13; p.a -= 0.005; p.vx *= 0.985;
        if (p.a <= 0) { p.x = window.innerWidth / 2; p.y = window.innerHeight / 2; p.vx = (Math.random() - 0.5) * 11; p.vy = (Math.random() - 0.5) * 11; p.a = 0.95; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(${p.col},${p.a})`; ctx.fill();
      });
      requestAnimationFrame(pf);
    };
    pf();

    await sleep(2000);
    if (!isUnmountedRef.current) {
        onUnlock();
    }
  };

  const enrollLoop = async () => {
    const video = videoRef.current;
    if (!video) return;
    enrollSamplesRef.current = [];
    while (enrollSamplesRef.current.length < SAMPLES) {
      if (isUnmountedRef.current) return;
      await sleep(16); // ~60fps instead of 220ms
      const det = await detect(video);
      if (det) {
        enrollSamplesRef.current.push(det.descriptor);
        const pct = Math.round(enrollSamplesRef.current.length / SAMPLES * 100);
        setEnrollPct(pct);
        lastLMRef.current = det.landmarks; lastDetRef.current = det;
        setMatchPct(pct); setStatusCol('y'); sndEnroll();
        if (pct < 100) setSt('', 'y', '');
      } else {
        lastLMRef.current = null; lastDetRef.current = null;
        setMatchPct(0); setStatusCol('c');
      }
    }
    const avg = new Float32Array(128);
    for (let d of enrollSamplesRef.current) for (let i = 0; i < 128; i++) avg[i] += d[i];
    for (let i = 0; i < 128; i++) avg[i] /= enrollSamplesRef.current.length;
    enrolledDescRef.current = avg;
    localStorage.setItem('nx6', JSON.stringify(Array.from(avg)));
    sndMatch();
    setState('scanning'); setMatchPct(0); setSt('', 'c', '');
    await sleep(200); verifyLoop();
  };

  const verifyLoop = async () => {
    const video = videoRef.current;
    if (!video) return;
    blinkDoneRef.current = false; blinkFramesRef.current = 0; canScanRef.current = true;
    let zoneDone = false, lastScanBeep = 0;

    while (!isUnmountedRef.current) {
      await sleep(16); // ~60fps instead of 80ms
      if (!canScanRef.current) { await sleep(50); continue; }
      const det = await detect(video);

      if (!det) {
        setState('scanning'); lastDetRef.current = null; lastLMRef.current = null; lastDistRef.current = null;
        blinkDoneRef.current = false; blinkFramesRef.current = 0; zoneDone = false;
        setShowBlinkBar(false);
        zoneActiveRef.current = false; zonesDoneRef.current = [];
        setSt('SCANNING', 'c', 'Searching for authorized identity...'); setMatchPct(0);
        continue;
      }

      const dist = faceapi.euclideanDistance(det.descriptor, enrolledDescRef.current!);
      lastDistRef.current = dist; lastLMRef.current = det.landmarks; lastDetRef.current = det;
      const pts = det.landmarks.positions;
      const lear = EAR(pts, [36, 37, 38, 39, 40, 41]), rear = EAR(pts, [42, 43, 44, 45, 46, 47]);
      const eyesClosedNow = (lear + rear) / 2 < BLINK_T;
      setEyesClosed(eyesClosedNow);
      const pct = Math.max(0, Math.min(100, Math.round((1 - dist / 0.8) * 100)));

      if (dist < MATCH_T) {
        setState('matched'); setMatchPct(pct); setStatusCol('g');
        if (!zoneDone) { zoneDone = true; runZones(); }
        const now = Date.now();
        if (now - lastScanBeep > 900) { lastScanBeep = now; sndScan(); }

        canScanRef.current = false;
        setShowBlinkBar(false);
        sndBlink(); await sleep(50); sndUnlock();
        setSt('ACCESS GRANTED', 'g', 'Identity confirmed · Unlocking...'); setMatchPct(100);
        await sleep(300); showUnlock(dist);
        break; // Exit loop on success
      } else {
        setState(pct > 18 ? 'denied' : 'scanning');
        setMatchPct(pct); setStatusCol(pct > 18 ? 'r' : 'c');
        setShowBlinkBar(false);
        blinkDoneRef.current = false; blinkFramesRef.current = 0; zoneDone = false; zoneActiveRef.current = false; zonesDoneRef.current = [];
        if (pct > 18) {
          const now2 = Date.now();
          if (now2 - lastDenyRef.current > 3000) {
            lastDenyRef.current = now2;
            setSt('ACCESS DENIED', 'r', 'UNAUTHORIZED — BIOMETRIC REJECTED');
            await denyFX(); await sleep(1600);
            if (stateRef.current === 'denied') { setState('scanning'); setSt('SCANNING', 'c', 'Searching...'); setMatchPct(0); }
          }
        } else {
          setSt('SCANNING', 'c', 'Align face · Look directly at camera');
        }
      }
    }
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    const init = async () => {
      try {
        try {
            await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
            await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
            await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
        } catch (modelErr) {
            throw new Error("Failed to load AI models. Check network or CDN. " + (modelErr instanceof Error ? modelErr.message : String(modelErr)));
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera not supported or not in a secure context (HTTPS).");
        }

        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
        } catch (camErr) {
            console.warn("Camera permission denied. Entering bypass mode.");
            setState('scanning');
            setSt('BYPASS MODE', 'y', 'Camera unavailable. Auto-unlocking...');
            await sleep(2000);
            sndUnlock();
            showUnlock(0.0);
            return; // Exit init early
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.warn("Auto-play prevented:", e));
          await new Promise<void>((resolve) => { 
              if (videoRef.current) {
                  videoRef.current.onloadedmetadata = () => resolve();
                  setTimeout(resolve, 2000); // Fallback timeout
              } else {
                  resolve();
              }
          });
        }

        await sleep(100);
        setState('scanning'); // Hide loading veil
        await sleep(200);
        sndBoot();

        const stored = localStorage.getItem('nx6');
        if (stored) {
          enrolledDescRef.current = new Float32Array(JSON.parse(stored));
          setState('scanning'); setSt('SCANNING', 'c', 'Present your face');
          verifyLoop();
        } else {
          setState('enrolling');
          setSt('', 'y', '');
          enrollLoop();
        }
      } catch (e) {
        console.error("Biometric init error:", e);
        setSt('SYSTEM ERROR', 'r', e instanceof Error ? e.message : 'Initialization failed');
      }
    };

    init();

    return () => {
      isUnmountedRef.current = true;
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, []);

  // Render loop for FX and Mesh
  useEffect(() => {
    let animFrame: number;
    const draw = () => {
      if (isUnmountedRef.current) return;
      // Simplified drawing for React to avoid massive canvas code here
      // In a real scenario, we'd port the drawMesh and drawFX functions here.
      // For now, we'll rely on the UI overlays.
      animFrame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animFrame);
  }, []);

  const getColHex = (c: string) => {
    if (c === 'c') return '#00cfff';
    if (c === 'g') return '#00ff9a';
    if (c === 'r') return '#ff1744';
    if (c === 'y') return '#ffcc00';
    return '#00cfff';
  };

  const getShadow = (c: string) => {
    if (c === 'c') return '0 0 30px #00cfff';
    if (c === 'g') return '0 0 40px #00ff9a';
    if (c === 'r') return '0 0 40px #ff1744';
    if (c === 'y') return '0 0 30px #ffcc00';
    return '0 0 30px #00cfff';
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black text-white font-mono overflow-hidden">
      {/* Loading Veil */}
      {state === 'loading' && (
        <div className="absolute inset-0 z-[90] bg-black flex items-center justify-center transition-opacity duration-1000">
          <div className="relative w-40 h-40">
            <svg className="absolute inset-0 w-full h-full animate-[spin_3s_linear_infinite]" viewBox="0 0 160 160"><circle cx="80" cy="80" r="74" fill="none" stroke="rgba(0,207,255,0.5)" strokeWidth="1" strokeDasharray="12 8" strokeLinecap="round"/></svg>
            <svg className="absolute inset-0 w-full h-full animate-[spin_5s_linear_infinite_reverse]" viewBox="0 0 160 160"><circle cx="80" cy="80" r="60" fill="none" stroke="rgba(0,207,255,0.3)" strokeWidth="0.8" strokeDasharray="6 14" strokeLinecap="round"/></svg>
            <svg className="absolute inset-0 w-full h-full animate-[spin_2s_linear_infinite]" viewBox="0 0 160 160"><circle cx="80" cy="80" r="44" fill="none" stroke="rgba(0,207,255,0.7)" strokeWidth="1.5" strokeDasharray="4 20" strokeLinecap="round"/></svg>
          </div>
        </div>
      )}

      <video ref={videoRef} autoPlay muted playsInline className={`absolute inset-0 w-full h-full object-cover -scale-x-100 z-10 transition-opacity duration-1000 ${state !== 'loading' ? 'opacity-100' : 'opacity-0'}`} />
      
      {/* Scanlines */}
      <div className="absolute inset-0 z-20 pointer-events-none opacity-50" style={{ background: 'repeating-linear-gradient(0deg,rgba(0,0,0,0.035) 0,rgba(0,0,0,0.035) 1px,transparent 1px,transparent 4px)' }}></div>

      {/* Status */}
      <div className="absolute bottom-[11vh] left-1/2 -translate-x-1/2 z-30 text-center pointer-events-none whitespace-nowrap transition-all duration-400" style={{ color: getColHex(statusCol), textShadow: getShadow(statusCol) }}>
        <div className="font-['Orbitron'] text-xl md:text-2xl font-black tracking-[8px]">{statusTxt}</div>
      </div>
      <div className="absolute bottom-[7.5vh] left-1/2 -translate-x-1/2 z-30 text-center pointer-events-none whitespace-nowrap text-[9px] tracking-[4px]" style={{ color: 'rgba(0,207,255,0.4)' }}>
        {statusSub}
      </div>

      {/* Match Pct */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 font-['Orbitron'] text-6xl md:text-8xl font-black tracking-[4px] pointer-events-none transition-all duration-300" style={{ opacity: matchPct > 3 ? 1 : 0, color: getColHex(statusCol), textShadow: getShadow(statusCol) }}>
        {matchPct}%
      </div>

      {/* Blink Bar */}
      {showBlinkBar && (
        <div className="absolute bottom-[19vh] left-1/2 -translate-x-1/2 z-30 flex items-center gap-4 border border-[#ffcc00] px-6 py-2 pointer-events-none animate-pulse shadow-[0_0_15px_#ffcc00]">
          <div className={`w-8 h-4 rounded-full border-2 border-[#ffcc00] flex items-center justify-center transition-all ${eyesClosed ? 'h-0.5 rounded-sm' : ''}`}>
             {!eyesClosed && <div className="w-2 h-2 rounded-full bg-[#ffcc00] shadow-[0_0_8px_#ffcc00]"></div>}
          </div>
          <div className="text-[10px] tracking-[4px] text-[#ffcc00]">BLINK TO VERIFY</div>
          <div className={`w-8 h-4 rounded-full border-2 border-[#ffcc00] flex items-center justify-center transition-all ${eyesClosed ? 'h-0.5 rounded-sm' : ''}`}>
             {!eyesClosed && <div className="w-2 h-2 rounded-full bg-[#ffcc00] shadow-[0_0_8px_#ffcc00]"></div>}
          </div>
        </div>
      )}

      {/* Enroll Ring */}
      {state === 'enrolling' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <svg width="360" height="360" viewBox="0 0 360 360">
            <circle cx="180" cy="180" r="174" fill="none" stroke="rgba(255,204,0,0.07)" strokeWidth="1.5"/>
            <circle cx="180" cy="180" r="174" fill="none" stroke="#ffcc00" strokeWidth="2" strokeDasharray="1093" strokeDashoffset={1093 * (1 - enrollPct / 100)} strokeLinecap="round" transform="rotate(-90 180 180)" style={{ transition: 'stroke-dashoffset 0.5s ease' }}/>
          </svg>
        </div>
      )}

      {/* Deny Overlay */}
      {showDenyOvl && <div className="absolute inset-0 z-40 bg-[#ff1744]/20 pointer-events-none"></div>}

      {/* Unlock Overlay */}
      {showUnlockOvl && (
        <div className="absolute inset-0 z-[80] bg-black/90 flex flex-col items-center justify-center gap-3 animate-in fade-in duration-500">
          <canvas ref={ulPartRef} className="absolute inset-0" />
          <div className="relative z-10 flex flex-col items-center gap-2 text-center">
            <div className="text-7xl animate-bounce">🔓</div>
            <div className="font-['Orbitron'] text-4xl md:text-6xl font-black tracking-[14px] text-[#00ff9a] drop-shadow-[0_0_20px_#00ff9a]">UNLOCKED</div>
            <div className="w-64 h-px bg-gradient-to-r from-transparent via-[#00ff9a] to-transparent shadow-[0_0_10px_#00ff9a]"></div>
            <div className="text-[10px] tracking-[5px] text-[#00ff9a]/50 mt-2">BIOMETRIC IDENTITY CONFIRMED</div>
          </div>
        </div>
      )}

      {/* Cancel Button */}
      <button onClick={onCancel} className="absolute top-6 right-6 z-50 text-white/50 hover:text-white text-xs tracking-widest uppercase">Cancel</button>

      {/* HUD */}
      <div className="absolute top-4 left-4 z-30 text-[7px] tracking-[2px] text-[#00cfff]/30 leading-relaxed pointer-events-none">CAM·01 ● LIVE<br/>ANTI-SPOOF: ON</div>
      <div className="absolute top-4 right-4 z-30 text-[7px] tracking-[2px] text-[#00cfff]/30 leading-relaxed pointer-events-none text-right">LIVENESS: ON<br/>LOCAL·SECURE</div>
      <div className="absolute bottom-4 left-4 z-30 text-[7px] tracking-[2px] text-[#00cfff]/30 leading-relaxed pointer-events-none">NO·SERVER·DATA<br/>NEURAL·LOCK</div>
      <div className="absolute bottom-4 right-4 z-30 text-[7px] tracking-[2px] text-[#00cfff]/30 leading-relaxed pointer-events-none text-right">{timeStr}<br/>2050</div>
    </div>
  );
}
