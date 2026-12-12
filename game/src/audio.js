// WebAudio oscillator sounds only — no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g); g.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}

export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'step': tone(220, 0.07, 'triangle', 0.08, 180); break;
    case 'shard': tone(880, 0.16, 'sine', 0.14, 1320); break;
    case 'unlock': tone(523, 0.12, 'sine', 0.14); setTimeout(() => tone(784, 0.16, 'sine', 0.14), 110); setTimeout(() => tone(1046, 0.22, 'sine', 0.14), 230); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'sine', 0.15), i * 130)); break;
    case 'blocked': tone(140, 0.12, 'square', 0.07, 90); break;
    case 'locked': tone(180, 0.1, 'square', 0.08); setTimeout(() => tone(150, 0.14, 'square', 0.08), 110); break;
    case 'splash': tone(900, 0.25, 'sine', 0.12, 220); break;
    case 'push': tone(160, 0.12, 'triangle', 0.10, 120); break;
    case 'scorch': tone(320, 0.3, 'sawtooth', 0.12, 70); break;
    case 'lava': tone(90, 0.4, 'sawtooth', 0.06, 60); break;
    default: break;
  }
}
