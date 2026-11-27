// audio.js — every sound is synthesised with WebAudio oscillators, so the
// game ships no audio files and makes no network request. The context is
// created lazily on the first user gesture (browsers block audio before
// that) and every effect is a short envelope over one or two tones.
let context = null;
let muted = false;

function audioContext() {
  if (context === null) {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Prime the audio context from a user gesture; safe to call any time. */
export function unlockAudio() {
  audioContext();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
  if (muted) return;
  const ctx = audioContext();
  if (ctx === null) return;
  const startAt = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freqStart, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startAt + duration);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.05);
}

/** A quick upward chirp as the turkey leaves the ground. */
export function playJump() {
  tone(320, 640, 0.16, 'sine', 0.16);
}

/** Two sharp notes: the farmer has spotted the turkey. */
export function playSpotted() {
  tone(880, 880, 0.09, 'square', 0.10);
  tone(1174, 1174, 0.12, 'square', 0.10, 0.10);
}

/** A low thud-buzz for taking a hit. */
export function playHit() {
  tone(160, 60, 0.28, 'sawtooth', 0.20);
}

/** A bright ding for grabbing a corn cob. */
export function playCorn() {
  tone(988, 988, 0.07, 'sine', 0.14);
  tone(1319, 1319, 0.10, 'sine', 0.14, 0.07);
}

/** A soft rustle when the turkey slips behind a hay bale. */
export function playHide() {
  tone(500, 240, 0.22, 'triangle', 0.10);
}

/** Descending notes: caught, dinner is served. */
export function playCaught() {
  tone(392, 392, 0.18, 'triangle', 0.18);
  tone(311, 311, 0.18, 'triangle', 0.18, 0.18);
  tone(233, 155, 0.42, 'triangle', 0.18, 0.36);
}

/** A rising little fanfare: the turkey got away. */
export function playEscaped() {
  tone(523, 523, 0.14, 'sine', 0.16);
  tone(659, 659, 0.14, 'sine', 0.16, 0.13);
  tone(784, 784, 0.14, 'sine', 0.16, 0.26);
  tone(1047, 1047, 0.34, 'sine', 0.18, 0.39);
}
