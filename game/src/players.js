// Kickoff Valley — players. One job: who they are, how they move, and how the AI plays them.
import { BALL, FORMATION, PITCH, PLAYER, TEAMS } from './config.js';
import { clampToPitch, distance, formationSpot } from './pitch.js';
import { passBall } from './ball.js';

let nextId = 1;

export function createPlayer(team, slot) {
  const anchor = FORMATION[slot];
  return {
    id: nextId++,
    team, anchor,
    role: anchor.role, number: anchor.number,
    x: 0, y: 0, vx: 0, vy: 0,
    faceX: team.attack, faceY: 0,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    lungeTimer: 0, lungeCooldown: 0,
    distributeTimer: 0.9, // goalkeeper: how long he holds the ball before clearing it
    hasBall: false,
  };
}

export function createTeams() {
  nextId = 1;
  const home = FORMATION.map((_, i) => createPlayer(TEAMS.home, i));
  const away = FORMATION.map((_, i) => createPlayer(TEAMS.away, i));
  return [...home, ...away];
}

export function teamOf(match, key) {
  return match.players.filter((p) => p.team.key === key);
}

export function teamHasBall(match, key) {
  return match.ball.owner && match.ball.owner.team.key === key;
}

/** Move a player toward a target at up to `speed`, with acceleration and stamina. */
export function steerPlayer(p, tx, ty, dt, wantSprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= Math.max(0, 1 - 8 * dt);
    p.vy *= Math.max(0, 1 - 8 * dt);
    p.sprinting = false;
    return;
  }
  const tired = p.stamina < 25;
  let speed = PLAYER.maxSpeed * (tired ? PLAYER.tiredSpeed : 1);
  p.sprinting = false;
  if (wantSprint && p.stamina > PLAYER.sprintFloor) {
    speed *= PLAYER.sprintMultiplier;
    p.sprinting = true;
    p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  } else {
    const regen = d < 4 ? PLAYER.staminaRegenIdle : PLAYER.staminaRegen;
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + regen * dt);
  }
  const ax = (dx / d) * PLAYER.accel;
  const ay = (dy / d) * PLAYER.accel;
  p.vx += ax * dt;
  p.vy += ay * dt;
  const v = Math.hypot(p.vx, p.vy);
  if (v > speed) {
    p.vx = (p.vx / v) * speed;
    p.vy = (p.vy / v) * speed;
  }
  if (v > 20) {
    p.faceX = p.vx / v;
    p.faceY = p.vy / v;
  }
}

function integratePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p, -6);
  if (p.lungeTimer > 0) p.lungeTimer -= dt;
  if (p.lungeCooldown > 0) p.lungeCooldown -= dt;
}

/** Keep players from standing on top of each other. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = distance(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/**
 * One AI step for a single outfield player. The shape rewards building a move:
 * the nearest presser hunts the carrier, the second cuts the lane to goal, and
 * teammates without the ball spread into space instead of chasing it.
 */
export function stepPlayerAI(match, p, dt) {
  const ball = match.ball;
  const mine = teamOf(match, p.team.key);
  const theirs = teamOf(match, p.team.key === 'home' ? 'away' : 'home');
  const carrier = ball.owner;
  const myTeamHasIt = carrier && carrier.team.key === p.team.key;
  const spot = formationSpot(p, ball.x, ball.y);

  if (p.role === 'GK') {
    stepGoalkeeper(match, p, dt);
    return;
  }

  // Loose ball: the closest player of each side goes for it.
  if (!carrier) {
    const closestMine = nearestTo(mine.filter((q) => q.role !== 'GK'), ball.x, ball.y);
    if (closestMine === p) {
      steerPlayer(p, ball.x, ball.y, dt, distance(p.x, p.y, ball.x, ball.y) > 120);
    } else {
      steerPlayer(p, spot.x, spot.y, dt, false);
    }
    return;
  }

  if (myTeamHasIt) {
    // Off the ball: push up into space, ahead of the carrier, for a passing lane.
    const goal = { x: p.team.attack === 1 ? PITCH.x1 : PITCH.x0, y: PITCH.cy };
    const ahead = {
      x: spot.x + p.team.attack * 70 + (goal.x - spot.x) * 0.12,
      y: spot.y + (carrier.y - spot.y) * 0.25,
    };
    // The most advanced teammate makes a run in behind.
    const runners = mine.filter((q) => q.role !== 'GK' && q !== carrier);
    const furthest = runners.reduce((a, b) => (
      (p.team.attack * b.x > p.team.attack * a.x ? b : a)), runners[0]);
    if (furthest === p) {
      steerPlayer(p, goal.x - p.team.attack * 130, carrier.y * 0.3 + PITCH.cy * 0.7, dt, true);
    } else {
      steerPlayer(p, ahead.x, ahead.y, dt, false);
    }
    return;
  }

  // Defending: nearest presses the carrier, second-nearest cuts the lane to goal.
  const pressers = mine.filter((q) => q.role !== 'GK')
    .sort((a, b) => distance(a.x, a.y, carrier.x, carrier.y) - distance(b.x, b.y, carrier.x, carrier.y));
  if (pressers[0] === p) {
    steerPlayer(p, carrier.x, carrier.y, dt, distance(p.x, p.y, carrier.x, carrier.y) > 60);
    // A presser close behind the carrier lunges in for the tackle.
    if (distance(p.x, p.y, carrier.x, carrier.y) < PLAYER.tackleRadius + 6 && p.lungeCooldown <= 0) {
      lungeAt(p, carrier);
    }
  } else if (pressers[1] === p) {
    const goalX = p.team.attack === 1 ? PITCH.x0 : PITCH.x1;
    const midX = (carrier.x + goalX) / 2;
    const midY = (carrier.y + PITCH.cy) / 2;
    steerPlayer(p, midX, midY, dt, false);
  } else {
    // Mark the nearest opponent.
    const mark = theirs.filter((q) => q.role !== 'GK')
      .reduce((a, b) => (distance(p.x, p.y, b.x, b.y) < distance(p.x, p.y, a.x, a.y) ? b : a));
    if (mark) steerPlayer(p, (mark.x + spot.x) / 2, (mark.y + spot.y) / 2, dt, false);
    else steerPlayer(p, spot.x, spot.y, dt, false);
  }
}

/** A short burst toward the carrier; contact on a lunge pokes the ball loose. */
export function lungeAt(p, target) {
  const d = distance(p.x, p.y, target.x, target.y) || 1;
  p.vx = ((target.x - p.x) / d) * PLAYER.lungeSpeed;
  p.vy = ((target.y - p.y) / d) * PLAYER.lungeSpeed;
  p.lungeTimer = 0.22;
  p.lungeCooldown = PLAYER.lungeCooldown;
}

/** Goalkeeper: hold the line between ball and goal, and rush a close shot. */
function stepGoalkeeper(match, p, dt) {
  const ball = match.ball;
  // With the ball in his hands, the keeper holds it a beat, then distributes.
  if (ball.owner === p) {
    p.distributeTimer -= dt;
    if (p.distributeTimer <= 0) {
      const mates = match.players.filter((q) => q.team.key === p.team.key && q.role !== 'GK');
      const target = mates.reduce((a, b) => (p.team.attack * b.x > p.team.attack * a.x ? b : a), mates[0]);
      if (target) passBall(match, p, target);
      p.distributeTimer = 0.9;
    }
    return;
  }
  p.distributeTimer = 0.9;
  const goal = { x: p.team.attack === 1 ? PITCH.x0 : PITCH.x1, y: PITCH.cy };
  const danger = ball.owner && ball.owner.team.key !== p.team.key;
  const ballClose = distance(ball.x, ball.y, goal.x, goal.y) < 300;
  const shotComing = !ball.owner && Math.hypot(ball.vx, ball.vy) > 300
    && Math.sign(ball.vx) === -p.team.attack
    && distance(ball.x, ball.y, goal.x, goal.y) < 260;
  if ((danger && ballClose) || shotComing) {
    // Rush a step toward the ball's line to cut the angle, but stay near it.
    const t = 0.18;
    steerPlayer(p, ball.x * t + goal.x * (1 - t), ball.y * t + goal.y * (1 - t), dt, true);
  } else {
    // Shuffle along the line, tracking the ball.
    const tx = goal.x + p.team.attack * 26;
    const ty = PITCH.cy + (ball.y - PITCH.cy) * 0.32;
    steerPlayer(p, tx, ty, dt, false);
  }
}

/** Advance every player one step: AI, the controlled player, then integration. */
export function stepPlayers(match, input, dt) {
  const controlled = match.players.find((p) => p.id === match.controlledId);
  for (const p of match.players) {
    if (p === controlled) continue;
    stepPlayerAI(match, p, dt);
  }
  if (controlled) stepControlledPlayer(match, controlled, input, dt);
  for (const p of match.players) integratePlayer(p, dt);
  separatePlayers(match.players);
}

/** The human's player: direct movement, sprint, and a lunge when defending. */
function stepControlledPlayer(match, p, input, dt) {
  const ball = match.ball;
  const hasIt = ball.owner === p;
  let tx = p.x + input.moveX * 100;
  let ty = p.y + input.moveY * 100;
  if (input.moveX === 0 && input.moveY === 0) {
    // No direction: ease to a stop instead of drifting.
    p.vx *= Math.max(0, 1 - 8 * dt);
    p.vy *= Math.max(0, 1 - 8 * dt);
    p.sprinting = false;
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegenIdle * dt);
    return;
  }
  if (!hasIt && input.tackle && p.lungeCooldown <= 0 && ball.owner) {
    lungeAt(p, ball.owner);
    return;
  }
  if (hasIt) {
    // Dribbling with the ball is a touch slower; sprinting opens space.
    tx = p.x + input.moveX * 100;
    ty = p.y + input.moveY * 100;
  }
  steerPlayer(p, tx, ty, dt, input.sprint);
}

/** Pick the home player the human controls: nearest to the ball, preferring the carrier. */
export function pickControlled(match) {
  const home = teamOf(match, 'home').filter((p) => p.role !== 'GK');
  if (match.ball.owner && match.ball.owner.team.key === 'home') {
    match.controlledId = match.ball.owner.id;
    return;
  }
  const best = nearestTo(home, match.ball.x, match.ball.y);
  if (best) match.controlledId = best.id;
}
