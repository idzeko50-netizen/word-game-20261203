// Tiny sounds, made not fetched: a WebAudio oscillator, no audio files.
// Silent until the first tap (browsers demand a gesture before sound), and
// off entirely when the player prefers reduced motion or has muted.
let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function tone(freq, when, length, type = 'sine', gain = 0.06) {
  if (muted || !context) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, context.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + when + length);
  osc.connect(amp);
  amp.connect(context.destination);
  osc.start(context.currentTime + when);
  osc.stop(context.currentTime + when + length + 0.02);
}

/** Call from a user gesture so the browser lets sound start. */
export function unlockAudio() {
  if (!context) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC) context = new AC();
    } catch {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume().catch(() => {});
}

export const sfx = {
  tick() { tone(520, 0, 0.06, 'triangle', 0.04); },
  hit() { tone(392, 0, 0.09, 'sine'); tone(523, 0.07, 0.09, 'sine'); tone(659, 0.14, 0.14, 'sine'); },
  miss() { tone(160, 0, 0.16, 'sawtooth', 0.03); },
  over() { tone(330, 0, 0.12, 'sine'); tone(262, 0.12, 0.12, 'sine'); tone(196, 0.24, 0.22, 'sine'); },
};
