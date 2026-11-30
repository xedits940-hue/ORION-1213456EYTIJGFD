// Fish Audio API Integration Service
// Default sound profile: H-I-S-T-Y
// API Key: a07e7f0112e841ed94bd92a64859f823

export const FISH_AUDIO_API_KEY = import.meta.env.VITE_FISH_AUDIO_API_KEY || "a07e7f0112e841ed94bd92a64859f823";
export const DEFAULT_VOICE_PROFILE = "HISTY";

export async function speakFishAudio(
  text: string, 
  voice: string = DEFAULT_VOICE_PROFILE,
  onEnd?: () => void
): Promise<void> {
  try {
    const response = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${FISH_AUDIO_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: text,
        reference_id: voice.toLowerCase(),
        format: "mp3"
      })
    });

    if (response.ok) {
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        if (onEnd) onEnd();
      };
      audio.play().catch(e => {
        console.warn("Audio play blocked:", e);
        fallbackSpeak(text, onEnd);
      });
      return;
    }
    console.warn("Fish Audio API non-200 response, using fallback synthesis.", response.status);
    fallbackSpeak(text, onEnd);
  } catch (error) {
    console.warn("Fish Audio API network/CORS error, using fallback synthesis.", error);
    fallbackSpeak(text, onEnd);
  }
}

function fallbackSpeak(text: string, onEnd?: () => void) {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // Try to pick an English voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes("en") && (v.name.includes("Google") || v.name.includes("Natural")));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    utterance.rate = 1.0;
    utterance.pitch = 0.95; // Sleek deep tone for HISTY profile
    utterance.onend = () => {
      if (onEnd) onEnd();
    };
    window.speechSynthesis.speak(utterance);
  } else if (onEnd) {
    onEnd();
  }
}
