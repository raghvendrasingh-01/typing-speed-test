export type SoundProfile = "thock" | "tactile" | "clicky" | "off";

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

const getCtx = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

const getNoise = (ctx: AudioContext): AudioBuffer => {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
  }
  noiseBuffer = buf;
  return buf;
};

export const playKey = (profile: SoundProfile = "thock", key = "") => {
  if (profile === "off") return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const isWide = key === " " || key === "Enter" || key === "Backspace";
  const jitter = 0.94 + Math.random() * 0.12;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  const nGain = ctx.createGain();

  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();

  if (profile === "thock") {
    filter.type = "lowpass";
    filter.frequency.setValueAtTime((isWide ? 720 : 1050) * jitter, now);
    nGain.gain.setValueAtTime(isWide ? 0.22 : 0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.type = "triangle";
    osc.frequency.setValueAtTime((isWide ? 115 : 165) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.042);
    oGain.gain.setValueAtTime(isWide ? 0.24 : 0.16, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  } else if (profile === "tactile") {
    filter.type = "bandpass";
    filter.frequency.setValueAtTime((isWide ? 1200 : 1850) * jitter, now);
    filter.Q.setValueAtTime(1.4, now);
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.type = "sine";
    osc.frequency.setValueAtTime((isWide ? 180 : 260) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.032);
    oGain.gain.setValueAtTime(0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.034);
  } else {
    filter.type = "highpass";
    filter.frequency.setValueAtTime((isWide ? 1900 : 2800) * jitter, now);
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.type = "square";
    osc.frequency.setValueAtTime((isWide ? 360 : 520) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.02);
    oGain.gain.setValueAtTime(0.07, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
  }

  noise.connect(filter).connect(nGain).connect(ctx.destination);
  osc.connect(oGain).connect(ctx.destination);
  noise.start(now);
  osc.start(now);
  osc.stop(now + 0.05);
};

export const playError = (profile: SoundProfile = "thock") => {
  if (profile === "off") return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.085);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.095);
};

export const playUnlock = (profile: SoundProfile = "thock") => {
  if (profile === "off") return;
  const ctx = getCtx();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const now = ctx.currentTime + i * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  });
};
