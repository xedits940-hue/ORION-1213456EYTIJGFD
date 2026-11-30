import React, { useState, useEffect, useRef } from 'react';
import { playClickSound, playAccessDeniedSound } from '../services/soundEffects';

interface Props {
  onUnlock: () => void;
  onCancel: () => void;
}

export default function PasswordPrompt({ onUnlock, onCancel }: Props) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (password === '6786') {
      playClickSound();
      onUnlock();
    } else {
      setError(true);
      playAccessDeniedSound();
      setPassword('');
      setTimeout(() => setError(false), 500);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div 
        className={`w-[360px] bg-black border border-blue-900/30 rounded-none flex flex-col items-center overflow-hidden shadow-[0_0_80px_rgba(30,58,138,0.2)] transition-transform duration-300 scale-100 ${error ? 'animate-shake' : 'animate-in zoom-in-[0.98]'}`}
      >
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
        <div className="p-10 flex flex-col items-center w-full relative z-10">
          
          {/* Animated Lock Icon */}
          <div className="relative mb-8 flex items-center justify-center">
            <div className="absolute w-20 h-20 border-[0.5px] border-blue-500/20 rounded-full animate-[spin_10s_linear_infinite]"></div>
            <div className="absolute w-16 h-16 border-[0.5px] border-blue-400/30 rounded-full animate-[spin_6s_linear_infinite_reverse]"></div>
            <div className="w-12 h-12 flex items-center justify-center relative">
              <div className="absolute inset-0 bg-blue-500/10 blur-xl rounded-full"></div>
              <svg className="w-5 h-5 text-blue-400 relative z-10 drop-shadow-[0_0_5px_rgba(96,165,250,0.5)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>

          <h3 className="text-white font-light text-[11px] tracking-[0.4em] uppercase mb-2">Security Clearance</h3>
          <p className="text-blue-200/50 text-[10px] text-center mb-8 font-mono tracking-widest uppercase">
            Awaiting Authentication
          </p>
          <form onSubmit={handleSubmit} className="w-full relative">
            <input 
              ref={inputRef}
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-blue-950/20 border-b border-blue-500/30 px-4 py-3 text-center text-blue-100 text-[24px] tracking-[0.5em] font-mono focus:outline-none focus:border-blue-400 transition-all font-light"
              placeholder="••••"
            />
          </form>
        </div>
        <div className="flex w-full mt-2 relative z-10 border-t border-blue-900/30">
          <button 
            onClick={() => { playClickSound(); onCancel(); }}
            className="flex-1 text-white/30 text-[10px] py-4 hover:bg-white/5 transition-colors uppercase tracking-[0.3em] font-mono"
          >
            Abort
          </button>
          <div className="w-[1px] bg-blue-900/30"></div>
          <button 
            onClick={() => handleSubmit()}
            className="flex-1 text-blue-400 hover:text-blue-300 text-[10px] py-4 hover:bg-blue-900/20 transition-colors uppercase tracking-[0.3em] font-mono"
          >
            Authorize
          </button>
        </div>
      </div>
    </div>
  );
}
