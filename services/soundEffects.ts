// A lightweight procedural sound synthesizer for UI feedback
// Creates "glassy", "metallic", and "hollow" sounds typical of luxury interfaces
import { speakFishAudio } from './fishAudio';

let audioCtx: AudioContext | null = null;

const getCtx = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
};

// --- Sound Generators ---

export const playHoverSound = () => {
  // Subtle "Airy" hover with slower, smoother spatial panning
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // Dolby Effect: Stereo Panner
    const panner = ctx.createStereoPanner();
    
    // SLOW PANNING: 600ms
    const startPan = Math.random() * 2 - 1; // -1 to 1
    const endPan = startPan * -1; // Opposite side
    
    panner.pan.setValueAtTime(startPan, t);
    panner.pan.linearRampToValueAtTime(endPan, t + 0.6); 

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(550, t + 0.4);

    // ENVELOPE SHAPING (Smooth Fade In/Out)
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.008, t + 0.1); // Attack
    gain.gain.linearRampToValueAtTime(0, t + 0.5); // Release

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination); 

    osc.start();
    osc.stop(t + 0.6);
  } catch (e) {}
};

export const playAtomHoverSound = () => {
    // Energetic "Engine Charge" sound for the main Atom
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
    
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner(); 
        panner.pan.value = 0; 
    
        // Primary tone rising
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(350, t + 0.6);
        
        // Secondary harmonic
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(50, t);
        osc2.frequency.exponentialRampToValueAtTime(175, t + 0.6);
    
        // ENVELOPE
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.02, t + 0.2); // Slow Attack
        gain.gain.linearRampToValueAtTime(0, t + 0.8); // Slow Release
    
        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
    
        osc.start();
        osc2.start();
        osc.stop(t + 0.9);
        osc2.stop(t + 0.9);
      } catch (e) {}
}

export const playClickSound = () => {
  // Soft tap sound
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.1);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.02, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(t + 0.1);
  } catch(e) {}
};

export const playConfirmSound = () => {
  // Subtle success tone
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc1.type = 'sine';
    osc2.type = 'sine';
    
    osc1.frequency.setValueAtTime(600, t);
    osc1.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
    
    osc2.frequency.setValueAtTime(800, t);
    osc2.frequency.exponentialRampToValueAtTime(1600, t + 0.1);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.02, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(t + 0.3);
    osc2.stop(t + 0.3);
  } catch(e) {}
};

export const playCancelSound = () => {
  // Light fade sound
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.2);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.02, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(t + 0.2);
  } catch(e) {}
};

export const playToggleSound = () => {
  // Switch sound
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1000, t);
    osc.frequency.exponentialRampToValueAtTime(500, t + 0.1);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.015, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(t + 0.1);
  } catch(e) {}
};

export const playMicToggleSound = (isOn: boolean) => {
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        panner.pan.value = 0; // Center
        
        if (isOn) {
            // Crisp "Ping" for ON
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1000, t);
            osc.frequency.exponentialRampToValueAtTime(1800, t + 0.15);
            
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.04, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        } else {
            // Muted "Thud" for OFF
            osc.type = 'sine';
            osc.frequency.setValueAtTime(250, t);
            osc.frequency.linearRampToValueAtTime(80, t + 0.15);
            
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.05, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        }

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.3);
    } catch(e) {}
}

export const playPowerDownSound = () => {
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;

        // Deep Bass Drop
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(0.01, t + 2.0);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.5); // Slow build
        gain.gain.linearRampToValueAtTime(0, t + 2.0);

        // White noise "hiss" release
        const bufferSize = ctx.sampleRate * 2.0;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const noiseGain = ctx.createGain();
        
        noiseGain.gain.setValueAtTime(0, t);
        noiseGain.gain.linearRampToValueAtTime(0.04, t + 0.5);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 2.0);

        osc.connect(gain);
        gain.connect(panner);
        noise.connect(noiseGain);
        noiseGain.connect(panner);
        panner.connect(ctx.destination);

        osc.start();
        noise.start();
        osc.stop(t + 2.5);
    } catch(e) {}
}

export const playSettingsOpenSound = () => {
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;

        // "Whoosh"
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        
        // Smooth Pan from left to right for "opening" (600ms)
        panner.pan.setValueAtTime(-0.8, t);
        panner.pan.linearRampToValueAtTime(0.8, t + 0.6);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.linearRampToValueAtTime(400, t + 0.6);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.02, t + 0.3); // Midpoint peak
        gain.gain.linearRampToValueAtTime(0, t + 0.6); // Release

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.65);
    } catch(e) {}
}

export const playActivateSound = () => {
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;

    // A swelling chord
    const freqs = [220, 330, 440, 554, 660]; // A major 7ish
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      panner.pan.value = (i / (freqs.length - 1)) * 2 - 1; 

      osc.type = 'sine';
      osc.frequency.value = f;
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.02, t + 0.5 + (i*0.1)); // Slow swell
      gain.gain.linearRampToValueAtTime(0, t + 2.5);

      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
      osc.start();
      osc.stop(t + 3.0);
    });
  } catch (e) {}
};

export const playVoicePreview = (voiceName: string) => {
    if (voiceName === 'Histy') {
      speakFishAudio("Orion H I S T Y voice profile is now active.", "HISTY");
      return;
    }
    try {
      const ctx = getCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      panner.pan.value = 0;
  
      // Smooth Envelope
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  
      let filter = null;

      switch(voiceName) {
          case 'Charon': 
              osc.type = 'sawtooth';
              filter = ctx.createBiquadFilter();
              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(250, t);
              osc.frequency.setValueAtTime(110, t);
              osc.frequency.linearRampToValueAtTime(90, t + 0.5); 
              break;
          case 'Puck': 
              osc.type = 'sine';
              osc.frequency.setValueAtTime(500, t);
              osc.frequency.linearRampToValueAtTime(700, t + 0.2); 
              osc.frequency.linearRampToValueAtTime(500, t + 0.4); 
              break;
          case 'Fenrir': 
              osc.type = 'square';
              filter = ctx.createBiquadFilter();
              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(400, t);
              osc.frequency.setValueAtTime(130, t);
              osc.frequency.linearRampToValueAtTime(140, t + 0.5);
              break;
          case 'Kore': 
              osc.type = 'triangle';
              filter = ctx.createBiquadFilter();
              filter.type = 'lowpass';
              filter.frequency.setValueAtTime(800, t);
              osc.frequency.setValueAtTime(220, t); 
              break;
          case 'Aoede': 
              osc.type = 'sine';
              osc.frequency.setValueAtTime(330, t);
              osc.frequency.setValueAtTime(440, t + 0.2);
              break;
          default:
              osc.type = 'sine';
              osc.frequency.setValueAtTime(440, t);
      }
  
      if (filter) {
          osc.connect(filter);
          filter.connect(gain);
      } else {
          osc.connect(gain);
      }
      
      gain.connect(panner);
      panner.connect(ctx.destination);
      osc.start();
      osc.stop(t + 0.7);
    } catch(e) {}
  }

export const playDataPurgeSound = () => {
    // Sci-fi "Wipe" sound
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        panner.pan.value = 0;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.4);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.1);
        gain.gain.linearRampToValueAtTime(0, t + 0.4);

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.5);
    } catch(e) {}
}

export const playAccessGrantedSound = () => {
    // Positive Chime
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t); // A5
        osc.frequency.setValueAtTime(1108, t + 0.1); // C#6
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
        gain.gain.linearRampToValueAtTime(0, t + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.5);
    } catch(e) {}
}

export const playAccessDeniedSound = () => {
    // Negative Buzzer/Error Tone
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        // Discordant square wave
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, t); 
        osc.frequency.linearRampToValueAtTime(100, t + 0.3);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
        gain.gain.linearRampToValueAtTime(0, t + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.4);
    } catch(e) {}
}

export const playWaterSound = () => {
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        // Create a buffer for white noise
        const bufferSize = ctx.sampleRate * 2.0; // 2 seconds of noise
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = buffer;
        
        // Lowpass filter to muffle the noise, making it sound like water
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, t);
        filter.frequency.linearRampToValueAtTime(800, t + 1);
        filter.frequency.linearRampToValueAtTime(300, t + 2);
        
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.05, t + 0.5);
        gain.gain.linearRampToValueAtTime(0, t + 2.0);
        
        noiseSource.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        noiseSource.start();
        noiseSource.stop(t + 2.0);
    } catch(e) {}
}

export const playTorchSound = (isOn: boolean) => {
    // High voltage switch sound
    try {
        const ctx = getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        panner.pan.value = -0.8; // Left side
        
        osc.type = isOn ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(isOn ? 800 : 300, t);
        osc.frequency.exponentialRampToValueAtTime(isOn ? 1200 : 100, t + 0.1);
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
        osc.start();
        osc.stop(t + 0.25);
    } catch(e) {}
}