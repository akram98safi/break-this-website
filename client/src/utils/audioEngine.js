// Pure Web Audio API synthesizer — zero external audio hosting required.

let audioCtx = null;

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
};

export const unlockAudio = () => {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
};

const triggerSingleQuack = (ctx, startTime, pitchMultiplier = 1) => {
  // Dual-oscillator nasal quack source
  const saw = ctx.createOscillator();
  const tri = ctx.createOscillator();
  saw.type = 'sawtooth';
  tri.type = 'triangle';

  const baseFreq = (430 + Math.random() * 55) * pitchMultiplier;
  saw.frequency.setValueAtTime(baseFreq * 1.18, startTime);
  saw.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, startTime + 0.08);
  saw.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, startTime + 0.14);
  saw.frequency.exponentialRampToValueAtTime(baseFreq * 0.56, startTime + 0.24);

  tri.frequency.setValueAtTime(baseFreq * 2.15, startTime);
  tri.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, startTime + 0.22);

  // Formant bandpass filters emulate a duck's resonant bill cavity
  const formant1 = ctx.createBiquadFilter();
  formant1.type = 'bandpass';
  formant1.frequency.setValueAtTime(1250 * pitchMultiplier, startTime);
  formant1.frequency.exponentialRampToValueAtTime(760 * pitchMultiplier, startTime + 0.22);
  formant1.Q.value = 5.5;

  const formant2 = ctx.createBiquadFilter();
  formant2.type = 'bandpass';
  formant2.frequency.setValueAtTime(2400 * pitchMultiplier, startTime);
  formant2.frequency.exponentialRampToValueAtTime(1480 * pitchMultiplier, startTime + 0.22);
  formant2.Q.value = 4.2;

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, startTime);
  amp.gain.linearRampToValueAtTime(0.22, startTime + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.11, startTime + 0.09);
  amp.gain.linearRampToValueAtTime(0.16, startTime + 0.13);
  amp.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.26);

  saw.connect(formant1);
  saw.connect(formant2);
  tri.connect(formant1);
  formant1.connect(amp);
  formant2.connect(amp);
  amp.connect(ctx.destination);

  saw.start(startTime);
  tri.start(startTime);
  saw.stop(startTime + 0.28);
  tri.stop(startTime + 0.28);
};

export const playDuckQuack = (stackLevel = 1, muted = false) => {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  const quackCount = Math.min(3, Math.max(1, stackLevel));
  for (let i = 0; i < quackCount; i += 1) {
    const offset = i * 0.11;
    const pitch = 1 + (i === 0 ? 0 : (Math.random() - 0.5) * 0.22);
    triggerSingleQuack(ctx, now + offset, pitch);
  }
};

export const playSabotageSting = (muted = false) => {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(310, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.frequency.exponentialRampToValueAtTime(380, now + 0.2);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.24);
};

export const playNukeSequence = (muted = false) => {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'suspended') return;

  const now = ctx.currentTime;

  // Phase 1: Rising warning tone (0.0s -> 0.6s)
  const siren = ctx.createOscillator();
  const sirenGain = ctx.createGain();
  siren.type = 'triangle';
  siren.frequency.setValueAtTime(180, now);
  siren.frequency.exponentialRampToValueAtTime(880, now + 0.58);
  sirenGain.gain.setValueAtTime(0.0001, now);
  sirenGain.gain.linearRampToValueAtTime(0.09, now + 0.45);
  sirenGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);
  siren.connect(sirenGain);
  sirenGain.connect(ctx.destination);
  siren.start(now);
  siren.stop(now + 0.65);

  // Phase 2: Filtered noise shockwave boom (0.58s -> 1.7s)
  const bufferSize = Math.floor(ctx.sampleRate * 1.15);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(1400, now + 0.58);
  lowpass.frequency.exponentialRampToValueAtTime(110, now + 1.7);

  const boomGain = ctx.createGain();
  boomGain.gain.setValueAtTime(0.0001, now + 0.58);
  boomGain.gain.linearRampToValueAtTime(0.24, now + 0.64);
  boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.72);

  noise.connect(lowpass);
  lowpass.connect(boomGain);
  boomGain.connect(ctx.destination);
  noise.start(now + 0.58);
  noise.stop(now + 1.74);

  // Phase 3: Peaceful museum restoration chord — Cmaj9 (1.65s -> 3.0s)
  const chordFreqs = [261.63, 329.63, 392.0, 493.88, 587.33];
  chordFreqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + 1.6 + idx * 0.05);
    g.gain.setValueAtTime(0.0001, now + 1.6 + idx * 0.05);
    g.gain.linearRampToValueAtTime(0.045, now + 1.78 + idx * 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.95);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 1.6 + idx * 0.05);
    osc.stop(now + 3.0);
  });
};
