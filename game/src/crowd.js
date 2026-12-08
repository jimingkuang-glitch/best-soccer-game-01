// Kickoff Valley — the crowd and the confetti. One job: stands full of fans who react.
import { PITCH, VIEW } from './config.js';
import { mulberry32 } from './pitch.js';

/**
 * Build the stands: rows of fans around the pitch, each with a fixed seat,
 * a shirt colour and a personal bounce phase. Seeded, so every run agrees.
 */
export function createCrowd(seed = 7) {
  const rng = mulberry32(seed * 31 + 5);
  const fans = [];
  const palette = ['#f87171', '#fbbf24', '#60a5fa', '#a78bfa', '#f472b6', '#34d399', '#f8fafc', '#fb923c'];
  const rows = 3;
  const gapX = 26;
  const gapY = 24;
  // Top and bottom stands.
  for (let r = 0; r < rows; r += 1) {
    for (let x = PITCH.x0 - 30; x <= PITCH.x1 + 30; x += gapX) {
      fans.push({ x: x + (rng() - 0.5) * 8, y: PITCH.y0 - 18 - r * gapY, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, jump: 0.6 + rng() * 0.8 });
      fans.push({ x: x + (rng() - 0.5) * 8, y: PITCH.y1 + 18 + r * gapY, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, jump: 0.6 + rng() * 0.8 });
    }
  }
  // Left and right stands.
  for (let r = 0; r < rows; r += 1) {
    for (let y = PITCH.y0 + 10; y <= PITCH.y1 - 10; y += gapX) {
      fans.push({ x: PITCH.x0 - 26 - r * gapY, y, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, jump: 0.6 + rng() * 0.8 });
      fans.push({ x: PITCH.x1 + 26 + r * gapY, y, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, jump: 0.6 + rng() * 0.8 });
    }
  }
  return { fans, confetti: [], time: 0 };
}

/** Spawn a burst of confetti over the pitch (called once, on a goal). */
export function burstConfetti(crowd, seed) {
  const rng = mulberry32(seed);
  const colors = ['#ffd166', '#e5484d', '#3b82f6', '#f8fafc', '#34d399'];
  for (let i = 0; i < 160; i += 1) {
    crowd.confetti.push({
      x: PITCH.cx + (rng() - 0.5) * 700,
      y: PITCH.y0 + rng() * 120,
      vx: (rng() - 0.5) * 60,
      vy: 40 + rng() * 90,
      size: 3 + rng() * 5,
      color: colors[Math.floor(rng() * colors.length)],
      spin: rng() * Math.PI * 2,
      spinSpeed: (rng() - 0.5) * 8,
    });
  }
}

export function stepCrowd(crowd, dt, excitement) {
  crowd.time += dt;
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.spin += c.spinSpeed * dt;
    c.vy += 12 * dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.y < VIEW.height + 10);
  // A goal's roar fades; the stands settle back to a murmur.
  crowd.excitement = excitement;
}

/** How high a fan bounces: a murmur most of the time, a leap after a goal. */
export function fanBounce(fan, crowd) {
  const excitement = crowd.excitement ?? 0.25;
  const wave = Math.sin(crowd.time * 2 + fan.phase) * 0.5 + 0.5;
  return wave * (1 + excitement * 6) * fan.jump;
}
