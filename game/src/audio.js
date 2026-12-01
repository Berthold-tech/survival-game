// Synthesised sound effects (WebAudio, no audio files): every sound in the game is
// built from oscillators here, so the game loads nothing over the network.
export function createAudio() {
  return { ctx: null, muted: false, enabled: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensure(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(audio, { freq = 440, freqEnd = null, dur = 0.12, type = 'sine', gain = 0.12, delay = 0 }) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  chop(audio) { tone(audio, { freq: 180, freqEnd: 90, dur: 0.08, type: 'triangle', gain: 0.16 }); },
  pickup(audio) { tone(audio, { freq: 620, freqEnd: 880, dur: 0.09, gain: 0.1 }); },
  craft(audio) { tone(audio, { freq: 523, dur: 0.1, gain: 0.1 }); tone(audio, { freq: 784, dur: 0.14, gain: 0.1, delay: 0.08 }); },
  eat(audio) { tone(audio, { freq: 300, freqEnd: 520, dur: 0.12, type: 'triangle', gain: 0.1 }); },
  hurt(audio) { tone(audio, { freq: 140, freqEnd: 60, dur: 0.25, type: 'sawtooth', gain: 0.16 }); },
  swing(audio) { tone(audio, { freq: 900, freqEnd: 300, dur: 0.07, type: 'sine', gain: 0.05 }); },
  wolfDie(audio) { tone(audio, { freq: 220, freqEnd: 50, dur: 0.4, type: 'sawtooth', gain: 0.12 }); },
  growl(audio) { tone(audio, { freq: 70, freqEnd: 55, dur: 0.5, type: 'sawtooth', gain: 0.07 }); },
  dawn(audio) { tone(audio, { freq: 392, dur: 0.18, gain: 0.09 }); tone(audio, { freq: 523, dur: 0.22, gain: 0.09, delay: 0.14 }); tone(audio, { freq: 659, dur: 0.3, gain: 0.09, delay: 0.28 }); },
  night(audio) { tone(audio, { freq: 196, freqEnd: 130, dur: 0.5, type: 'triangle', gain: 0.1 }); },
  fire(audio) { tone(audio, { freq: 1200, freqEnd: 2400, dur: 0.15, type: 'sine', gain: 0.05 }); },
};
