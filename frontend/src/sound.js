// Səslər Web Audio API ilə birbaşa brauzerdə yaradılır — heç bir səs faylı yüklənmir.

const MUTE_KEY = 'quiz-muted';

// Hər səs: tonların siyahısı. t = başlama (san), d = müddət, f = tezlik (Hz),
// to = tezliyin sonu (sürüşmə üçün), g = səs gücü
const THEMES = {
  // Yumşaq, zəng kimi — sakit və rahat
  soft: {
    select: [{ f: 660, d: 0.07, type: 'sine', g: 0.12 }],
    correct: [
      { t: 0, f: 659, d: 0.18, type: 'sine', g: 0.2 },
      { t: 0.09, f: 880, d: 0.18, type: 'sine', g: 0.2 },
      { t: 0.18, f: 1319, d: 0.35, type: 'sine', g: 0.2 },
    ],
    wrong: [
      { t: 0, f: 294, to: 220, d: 0.28, type: 'triangle', g: 0.22 },
      { t: 0.14, f: 220, to: 165, d: 0.4, type: 'triangle', g: 0.22 },
    ],
    timeout: [
      { t: 0, f: 392, d: 0.15, type: 'triangle', g: 0.2 },
      { t: 0.16, f: 262, d: 0.35, type: 'triangle', g: 0.2 },
    ],
    tick: [{ f: 880, d: 0.05, type: 'sine', g: 0.1 }],
    win: [
      { t: 0, f: 523, d: 0.2, type: 'sine', g: 0.2 },
      { t: 0.15, f: 659, d: 0.2, type: 'sine', g: 0.2 },
      { t: 0.3, f: 784, d: 0.2, type: 'sine', g: 0.2 },
      { t: 0.45, f: 1047, d: 0.6, type: 'sine', g: 0.22 },
    ],
    lose: [
      { t: 0, f: 392, d: 0.25, type: 'triangle', g: 0.2 },
      { t: 0.22, f: 330, d: 0.25, type: 'triangle', g: 0.2 },
      { t: 0.44, f: 262, d: 0.55, type: 'triangle', g: 0.2 },
    ],
  },

  // Oyun / 8-bit stili — daha canlı və enerjili
  arcade: {
    select: [{ f: 520, d: 0.05, type: 'square', g: 0.07 }],
    correct: [
      { t: 0, f: 784, d: 0.08, type: 'square', g: 0.09 },
      { t: 0.08, f: 1047, d: 0.2, type: 'square', g: 0.09 },
    ],
    wrong: [
      { t: 0, f: 220, to: 110, d: 0.35, type: 'sawtooth', g: 0.1 },
    ],
    timeout: [
      { t: 0, f: 330, d: 0.1, type: 'square', g: 0.08 },
      { t: 0.12, f: 247, d: 0.1, type: 'square', g: 0.08 },
      { t: 0.24, f: 196, d: 0.25, type: 'square', g: 0.08 },
    ],
    tick: [{ f: 1200, d: 0.03, type: 'square', g: 0.05 }],
    win: [
      { t: 0, f: 523, d: 0.09, type: 'square', g: 0.08 },
      { t: 0.1, f: 659, d: 0.09, type: 'square', g: 0.08 },
      { t: 0.2, f: 784, d: 0.09, type: 'square', g: 0.08 },
      { t: 0.3, f: 1047, d: 0.09, type: 'square', g: 0.08 },
      { t: 0.4, f: 784, d: 0.09, type: 'square', g: 0.08 },
      { t: 0.5, f: 1047, d: 0.4, type: 'square', g: 0.09 },
    ],
    lose: [
      { t: 0, f: 392, d: 0.15, type: 'square', g: 0.08 },
      { t: 0.17, f: 349, d: 0.15, type: 'square', g: 0.08 },
      { t: 0.34, f: 294, d: 0.15, type: 'square', g: 0.08 },
      { t: 0.51, f: 196, d: 0.45, type: 'sawtooth', g: 0.09 },
    ],
  },
};

export const SOUND_THEMES = Object.keys(THEMES);

let ctx = null;
let theme = 'soft';

function getContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx ??= new AudioCtx();
  return ctx;
}

/** Brauzerlər səsi yalnız istifadəçi klikindən sonra icazə verir — ilk kliklə çağır. */
export function unlockAudio() {
  const c = getContext();
  if (c?.state === 'suspended') c.resume();
}

export function setSoundTheme(name) {
  if (THEMES[name]) theme = name;
}

export function isMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setMuted(value) {
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    /* private mode və s. — vacib deyil */
  }
}

function playTone(c, { t = 0, f, to, d, type = 'sine', g = 0.15 }) {
  const start = c.currentTime + t;
  const end = start + d;

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);

  // Qısa başlanğıc və yumşaq söndürmə — "tıq" səsi olmasın
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(g, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(end + 0.02);
}

/** name: select | correct | wrong | timeout | tick | win | lose */
export function playSound(name) {
  if (isMuted()) return;
  const c = getContext();
  const tones = THEMES[theme][name];
  if (!c || !tones) return;
  if (c.state === 'suspended') c.resume();
  tones.forEach((tone) => playTone(c, tone));
}
