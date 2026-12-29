// src/utils/notificationSound.js
const MUTE_STORAGE_KEY = 'vendora_notification_sound_muted';
let sharedAudioCtx = null;
let unlockBound = false;

export const isNotificationSoundMuted = () => {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const setNotificationSoundMuted = (muted) => {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {}
};

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
};

export const initNotificationAudioUnlock = () => {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('click', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
};

// Generate a tiny PCM WAV Data URI as fallback if AudioContext is unavailable/suspended
let cachedWavUri = null;
const getFallbackWavUri = () => {
  if (cachedWavUri) return cachedWavUri;
  try {
    const sampleRate = 22050;
    const duration = 0.28;
    const numSamples = Math.floor(sampleRate * duration);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const freq = t < 0.11 ? 880 : 1174.66;
      const localT = t < 0.11 ? t : t - 0.11;
      const env = Math.exp(-localT * 14);
      const sample = Math.sin(2 * Math.PI * freq * t) * env * 0.45;
      view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
    }

    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    cachedWavUri = `data:audio/wav;base64,${btoa(binary)}`;
    return cachedWavUri;
  } catch {
    return null;
  }
};

/**
 * Plays a clear, pleasant two-tone notification chime when a new notification arrives.
 */
export const playNotificationSound = async ({ force = false } = {}) => {
  if (!force && isNotificationSoundMuted()) return;

  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      if (ctx.state === 'running') {
        const now = ctx.currentTime;
        const notes = [
          { freq: 880, start: 0, duration: 0.15 },      // A5
          { freq: 1174.66, start: 0.09, duration: 0.24 }, // D6
        ];

        notes.forEach(({ freq, start, duration }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + start);

          gain.gain.setValueAtTime(0.0001, now + start);
          gain.gain.exponentialRampToValueAtTime(0.28, now + start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + start);
          osc.stop(now + start + duration + 0.02);
        });
        return;
      }
    }

    // Fallback to HTMLAudioElement if AudioContext is still suspended
    const wavUri = getFallbackWavUri();
    if (wavUri) {
      const audio = new Audio(wavUri);
      audio.volume = 0.65;
      await audio.play().catch(() => {});
    }
  } catch {
    // Ignore autoplay / audio restrictions
  }
};
