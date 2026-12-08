// Kickoff Valley — tiny synthesised sounds. One job: whistle, kick and cheer via WebAudio.
// No audio files: every sound is an oscillator built at run time, so the game stays offline.
let audio = null;

function context() {
  if (audio) return audio;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio = new Ctx();
  } catch {
    return null;
  }
  return audio;
}

function tone(freq, seconds, type, gain, when = 0) {
  const ctx = context();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime + when);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + seconds);
  } catch {
    // Sound is garnish; a blocked AudioContext must never break the game.
  }
}

/** Short thump when a foot meets the ball. */
export function playKick() {
  tone(150, 0.09, 'sine', 0.18);
  tone(90, 0.12, 'triangle', 0.12, 0.01);
}

/** Rising cheer when the ball crosses the line. */
export function playGoalCheer() {
  tone(523, 0.5, 'triangle', 0.10);
  tone(659, 0.5, 'triangle', 0.10, 0.08);
  tone(784, 0.7, 'triangle', 0.12, 0.16);
}

/** Two blasts for full time, one for kick-off. */
export function playWhistle(long) {
  tone(2200, long ? 0.45 : 0.18, 'square', 0.06);
  if (long) tone(2200, 0.5, 'square', 0.06, 0.55);
}
