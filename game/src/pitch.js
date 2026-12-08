// Kickoff Valley — pitch geometry. One job: where the lines, boxes and goals are.
import { PITCH } from './config.js';

/** The goal a team attacks: its mouth centre and the line the ball must cross. */
export function attackGoal(team) {
  const x = team.attack === 1 ? PITCH.x1 : PITCH.x0;
  return { x, y0: PITCH.cy - PITCH.goalHalf, y1: PITCH.cy + PITCH.goalHalf };
}

/** The goal a team defends. */
export function defendGoal(team) {
  const x = team.attack === 1 ? PITCH.x0 : PITCH.x1;
  return { x, y0: PITCH.cy - PITCH.goalHalf, y1: PITCH.cy + PITCH.goalHalf };
}

export function clampToPitch(p, margin = 0) {
  p.x = Math.max(PITCH.x0 - margin, Math.min(PITCH.x1 + margin, p.x));
  p.y = Math.max(PITCH.y0 - margin, Math.min(PITCH.y1 + margin, p.y));
}

export function insideGoalMouth(y) {
  return y > PITCH.cy - PITCH.goalHalf && y < PITCH.cy + PITCH.goalHalf;
}

/** Formation spot for a player, shifted toward the ball so the shape stays compact. */
export function formationSpot(player, ballX, ballY) {
  const team = player.team;
  const fx = player.anchor.x;
  const fy = player.anchor.y;
  // x measured from the team's own goal line toward the goal it attacks.
  const baseX = team.attack === 1
    ? PITCH.x0 + fx * PITCH.width
    : PITCH.x1 - fx * PITCH.width;
  const baseY = PITCH.y0 + fy * PITCH.height;
  const pull = player.anchor.role === 'GK' ? 0.10 : 0.22;
  const x = baseX + (ballX - baseX) * pull;
  const y = baseY + (ballY - baseY) * (player.anchor.role === 'GK' ? 0.35 : pull);
  return { x, y };
}

/** Kickoff spots for a team: its own half, goalkeeper on the line. */
export function kickoffSpot(player, kickingOff) {
  const team = player.team;
  const fx = player.anchor.x;
  const fy = player.anchor.y;
  let x;
  if (kickingOff) {
    // The kicking-off side crowds its own half; the forward starts on the ball.
    x = team.attack === 1
      ? PITCH.cx - 30 - fx * 260
      : PITCH.cx + 30 + fx * 260;
  } else {
    x = team.attack === 1
      ? PITCH.x0 + fx * PITCH.width
      : PITCH.x1 - fx * PITCH.width;
    // The other side must stay outside the centre circle.
    const dx = x - PITCH.cx;
    const dy = (PITCH.y0 + fy * PITCH.height) - PITCH.cy;
    const d = Math.hypot(dx, dy);
    if (d < 130) {
      if (d < 1) {
        x = PITCH.cx - team.attack * 130;
      } else {
        x = PITCH.cx + (dx / d) * 130;
      }
    }
  }
  if (player.anchor.role === 'FW' && kickingOff) x = PITCH.cx - 26 * team.attack;
  const y = PITCH.y0 + fy * PITCH.height;
  return { x, y };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Small seeded random generator, so screenshot scenes replay exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
