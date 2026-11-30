import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  OAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from 'firebase/auth';
import { X, Mail, Phone, ArrowRight, Smartphone, Apple } from 'lucide-react';
import { playClickSound, playActivateSound, playAccessGrantedSound, playAccessDeniedSound } from '../services/soundEffects';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  onClose: () => void;
  onSkip?: () => void;
}

export default function LoginScreen({ onLoginSuccess, onClose, onSkip }: LoginScreenProps) {
  const [method, setMethod] = useState<'select' | 'email' | 'phone'>('select');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (method === 'phone' && !(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
  }, [method]);

    const getFriendlyErrorMessage = (err: any) => {
      const code = err.code || '';
      if (code === 'auth/operation-not-allowed') return 'This authentication provider is not enabled. To use it, please enable it in your Firebase Console authentication settings.';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') return 'Invalid credentials provided.';
      if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
      if (code === 'auth/popup-closed-by-user') return 'Sign-in was cancelled.';
      if (code === 'auth/too-many-requests') return 'Too many attempts. Please try again later.';
      if (code === 'auth/invalid-phone-number') return 'Please enter a valid phone number with country code (e.g., +919876543210).';
      return 'Authentication failed. Please try again.';
    };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError('');
      playClickSound();
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      playAccessGrantedSound();
      onLoginSuccess();
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
      playAccessDeniedSound();
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    try {
      setLoading(true);
      setError('');
      playClickSound();
      const provider = new OAuthProvider('apple.com');
      await signInWithPopup(auth, provider);
      playAccessGrantedSound();
      onLoginSuccess();
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
      playAccessDeniedSound();
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      playClickSound();
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (err: any) {
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          await createUserWithEmailAndPassword(auth, email, password);
        } else {
          throw err;
        }
      }
      playAccessGrantedSound();
      onLoginSuccess();
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
      playAccessDeniedSound();
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      playClickSound();
      const appVerifier = (window as any).recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(result);
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
      playAccessDeniedSound();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    try {
      setLoading(true);
      setError('');
      playClickSound();
      await confirmationResult.confirm(otp);
      playAccessGrantedSound();
      onLoginSuccess();
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
      playAccessDeniedSound();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-500 p-4">
      <div className="w-full max-w-sm p-6 glass-panel rounded-3xl border border-white/10 shadow-[0_0_100px_rgba(255,255,255,0.05)] relative overflow-hidden max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-50 pointer-events-none"></div>
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10">
          <button 
            onClick={onClose}
            className="absolute -top-2 -right-2 p-2 text-white/40 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extralight tracking-[0.3em] text-white mb-2">ORION</h2>
            <p className="text-[10px] font-mono tracking-widest text-white/40 uppercase">Secure Access Required</p>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center animate-in slide-in-from-top-2">
              {error}
            </div>
          )}

          {method === 'select' && (
            <div className="flex flex-col gap-4">
              <button onClick={handleGoogleLogin} disabled={loading} className="flex items-center justify-center gap-3 w-full p-4 rounded-xl bg-white text-black hover:bg-white/90 transition-all font-medium text-sm group">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </button>
              
              <button onClick={handleAppleLogin} disabled={loading} className="flex items-center justify-center gap-3 w-full p-4 rounded-xl bg-black border border-white/20 text-white hover:bg-white/5 transition-all font-medium text-sm group">
                <svg className="w-5 h-5" viewBox="0 0 384 512" fill="currentColor">
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
                </svg>
                Continue with Apple
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-widest"><span className="bg-black px-4 text-white/40">Or</span></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => { setMethod('phone'); playClickSound(); }} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-white/10 hover:bg-white/5 transition-all text-white/80 hover:text-white group">
                  <Smartphone className="w-5 h-5 text-white/40 group-hover:text-white transition-colors" />
                  <span className="text-xs">Phone</span>
                </button>
                <button onClick={() => { setMethod('email'); playClickSound(); }} className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border border-white/10 hover:bg-white/5 transition-all text-white/80 hover:text-white group">
                  <Mail className="w-5 h-5 text-white/40 group-hover:text-white transition-colors" />
                  <span className="text-xs">Email</span>
                </button>
              </div>

              <div className="mt-4">
                <button 
                  onClick={() => {
                    playClickSound();
                    if (onSkip) onSkip();
                  }} 
                  className="w-full p-3 rounded-xl border border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition-all font-medium text-xs tracking-widest uppercase"
                >
                  Skip Login
                </button>
              </div>
            </div>
          )}

          {method === 'email' && (
            <form onSubmit={handleEmailAuth} className="flex flex-col gap-4 animate-in slide-in-from-right-4">
              <div className="flex items-center gap-3 mb-2">
                <button type="button" onClick={() => setMethod('select')} className="text-white/40 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
                <span className="text-xs font-mono uppercase tracking-widest text-white/60">Email Access</span>
              </div>
              <input 
                type="email" 
                placeholder="Email Address" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-white/30 transition-colors"
                required 
              />
              <input 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-white/30 transition-colors"
                required 
              />
              <button type="submit" disabled={loading} className="mt-2 w-full p-4 rounded-xl bg-white text-black hover:bg-white/90 transition-all font-medium text-sm flex items-center justify-center gap-2">
                {loading ? 'Authenticating...' : 'Authenticate'} <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {method === 'phone' && (
            <div className="flex flex-col gap-4 animate-in slide-in-from-right-4">
              <div className="flex items-center gap-3 mb-2">
                <button type="button" onClick={() => { setMethod('select'); setConfirmationResult(null); }} className="text-white/40 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
                <span className="text-xs font-mono uppercase tracking-widest text-white/60">Phone Access</span>
              </div>
              
              {!confirmationResult ? (
                <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
                  <input 
                    type="tel" 
                    placeholder="+91 98765 43210" 
                    value={phoneNumber} 
                    onChange={e => setPhoneNumber(e.target.value)} 
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white placeholder-white/30 focus:outline-none focus:border-white/30 transition-colors tracking-widest font-mono"
                    required 
                  />
                  <div id="recaptcha-container"></div>
                  <button type="submit" disabled={loading} className="mt-2 w-full p-4 rounded-xl bg-white text-black hover:bg-white/90 transition-all font-medium text-sm flex items-center justify-center gap-2">
                    {loading ? 'Sending Code...' : 'Send Code'} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
                  <p className="text-xs text-white/60 text-center mb-2">Enter the verification code sent to your phone.</p>
                  <input 
                    type="text" 
                    placeholder="000000" 
                    value={otp} 
                    onChange={e => setOtp(e.target.value)} 
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-center tracking-[0.5em] text-lg text-white placeholder-white/30 focus:outline-none focus:border-white/30 transition-colors font-mono"
                    required 
                    maxLength={6}
                  />
                  <button type="submit" disabled={loading} className="mt-2 w-full p-4 rounded-xl bg-white text-black hover:bg-white/90 transition-all font-medium text-sm flex items-center justify-center gap-2">
                    {loading ? 'Verifying...' : 'Verify'} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
