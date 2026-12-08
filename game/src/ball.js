// Kickoff Valley — the ball. One job: flight, bounce, trap, pass, shoot and save.
import { BALL, PITCH, PLAYER } from './config.js';
import { distance, insideGoalMouth } from './pitch.js';

export function createBall() {
  return { x: PITCH.cx, y: PITCH.cy, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null };
}

/** Put the ball at a carrier's feet, a step ahead of where they face. */
export function attachToCarrier(ball, carrier) {
  ball.x = carrier.x + carrier.faceX * BALL.dribbleGap;
  ball.y = carrier.y + carrier.faceY * BALL.dribbleGap;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
}

/** Kick the ball toward a point, with lift so it arcs instead of sliding. */
export function kickBall(ball, tx, ty, speed, lift) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.owner = null;
}

/** Best pass target: the teammate most in line with the carrier's intent. */
export function choosePassTarget(match, carrier, aimX, aimY) {
  const mates = match.players.filter((p) => p.team.key === carrier.team.key && p !== carrier && p.role !== 'GK');
  if (!mates.length) return null;
  const ax = aimX - carrier.x;
  const ay = aimY - carrier.y;
  const alen = Math.hypot(ax, ay) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const mx = m.x - carrier.x;
    const my = m.y - carrier.y;
    const mlen = Math.hypot(mx, my) || 1;
    const align = (ax * mx + ay * my) / (alen * mlen);
    // Reward alignment and forward progress, penalise distance and nearby markers.
    const forward = carrier.team.attack * (m.x - carrier.x);
    let pressure = 0;
    for (const opp of match.players) {
      if (opp.team.key !== carrier.team.key && distance(opp.x, opp.y, m.x, m.y) < 60) pressure += 1;
    }
    const score = align * 2 + forward / 300 - mlen / 900 - pressure * 0.4;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

/** A pass leads its receiver: aim where they will be, not where they stand. */
export function passBall(match, carrier, target) {
  const lead = 0.35;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const d = distance(carrier.x, carrier.y, tx, ty);
  const speed = Math.min(BALL.passSpeed, 380 + d * 0.55);
  kickBall(match.ball, tx, ty, speed, BALL.passLift);
  match.ball.lastTouch = carrier;
}

/** A shot at the goal: pick a corner, add lift so the ball rises toward the net. */
export function shootBall(match, carrier, aimY) {
  const goalX = carrier.team.attack === 1 ? PITCH.x1 : PITCH.x0;
  const d = distance(carrier.x, carrier.y, goalX, PITCH.cy);
  const speed = Math.min(BALL.shotSpeed, 560 + d * 0.45);
  const y = aimY !== undefined ? aimY : PITCH.cy + (carrier.team.attack * carrier.y > 0 ? -1 : 1) * PITCH.goalHalf * 0.55;
  kickBall(match.ball, goalX, y, speed, BALL.shotLift);
  match.ball.lastTouch = carrier;
}

/**
 * Advance the ball one step. Returns 'goal-home' | 'goal-away' | null.
 * The ball bounces off the touchlines (arcade rules: no throw-ins) and off the
 * woodwork, but a low ball inside the mouth crosses the line for a goal.
 */
export function stepBall(match, dt) {
  const ball = match.ball;
  if (ball.owner) {
    attachToCarrier(ball, ball.owner);
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Gravity pulls a lifted ball down; the ground stops it at z = 0.
  ball.vz -= BALL.gravity * dt;
  ball.z += ball.vz * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const damp = Math.exp(-(ball.z > 0 ? BALL.airFriction : BALL.friction) * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Goal or wall on the left and right ends.
  for (const side of [-1, 1]) {
    const lineX = side === -1 ? PITCH.x0 : PITCH.x1;
    const past = side === -1 ? ball.x < lineX : ball.x > lineX;
    if (!past) continue;
    if (insideGoalMouth(ball.y) && ball.z < PITCH.crossbarZ) {
      // The ball crossed the line inside the mouth, under the bar: a goal.
      return side === -1 ? 'goal-away' : 'goal-home';
    }
    // Off the post, the bar or the wall behind the goal: bounce back in.
    ball.x = lineX + (side === -1 ? BALL.radius : -BALL.radius);
    ball.vx = -ball.vx * 0.55;
    if (ball.z >= PITCH.crossbarZ) ball.vz = -Math.abs(ball.vz) * 0.4;
  }
  // Top and bottom touchlines: bounce.
  if (ball.y < PITCH.y0 + BALL.radius) {
    ball.y = PITCH.y0 + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y1 - BALL.radius) {
    ball.y = PITCH.y1 - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  return null;
}

/** A loose ball is trapped by the first player close enough, if it is slow enough. */
export function trapBall(match) {
  const ball = match.ball;
  if (ball.owner) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxTrapSpeed) return;
  for (const p of match.players) {
    if (distance(p.x, p.y, ball.x, ball.y) < PLAYER.trapRadius) {
      ball.owner = p;
      p.hasBall = true;
      attachToCarrier(ball, p);
      return;
    }
  }
}

/** A lunging defender who reaches the carrier pokes the ball loose. */
export function tackleCheck(match) {
  const ball = match.ball;
  if (!ball.owner) return;
  const carrier = ball.owner;
  for (const p of match.players) {
    if (p.team.key === carrier.team.key || p === carrier) continue;
    if (p.lungeTimer > 0 && distance(p.x, p.y, carrier.x, carrier.y) < PLAYER.tackleRadius + 6) {
      const away = carrier.team.attack;
      ball.owner = null;
      ball.vx = away * 260;
      ball.vy = (carrier.y - p.y) * 2;
      ball.vz = 60;
      ball.lastTouch = p;
      p.lungeTimer = 0;
      return;
    }
  }
}

/**
 * The goalkeeper parries a fast ball on target: the ball is pushed wide and loose.
 * Returns true when a save happened.
 */
export function goalkeeperSave(match, rng) {
  const ball = match.ball;
  if (ball.owner) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 320) return false;
  for (const p of match.players) {
    if (p.role !== 'GK') continue;
    if (distance(p.x, p.y, ball.x, ball.y) > 26) continue;
    // Only save balls heading at this keeper's goal.
    const headingAtGoal = Math.sign(ball.vx) === -p.team.attack;
    if (!headingAtGoal) continue;
    const dir = rng() > 0.5 ? 1 : -1;
    ball.vx = -ball.vx * 0.25;
    ball.vy = dir * (220 + rng() * 160);
    ball.vz = 140 + rng() * 120;
    ball.lastTouch = p;
    return true;
  }
  return false;
}
