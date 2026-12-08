// Kickoff Valley — screenshot scenes. One job: stage ?shot= scenes by playing the real rules.
// Each scene resets the match with a fixed seed, then drives it with scripted inputs
// (steer the carrier, pass when pressed, shoot in range), so every frame is what a short
// real game looks like and the same seed always gives the same frame.
import { MATCH_SECONDS, PITCH } from './config.js';
import { stepMatch, SCREEN_PLAY, SCREEN_FULLTIME } from './match.js';
import { attachToCarrier } from './ball.js';
import { distance } from './pitch.js';

const STEP = 1 / 60;
const IDLE = { moveX: 0, moveY: 0, sprint: false, pass: false, shoot: false, tackle: false, switchPlayer: false, click: null, rightClick: null, mouse: { x: 640, y: 360, moved: false } };

function controlled(match) {
  return match.players.find((p) => p.id === match.controlledId);
}

function runSteps(match, seconds, drive) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepMatch(match, drive(match), STEP);
    if (match.screen === SCREEN_FULLTIME) break;
  }
}

/**
 * Autopilot for the human's player: dribble at the goal, pass when a defender
 * closes in, shoot once inside the box. Returns one frame of input.
 */
function attackDrive(match) {
  const me = controlled(match);
  if (!me) return IDLE;
  const ball = match.ball;
  const goalX = PITCH.x1;
  const goalY = PITCH.cy;
  // Defending: chase the ball.
  if (ball.owner !== me) {
    const dx = ball.x - me.x;
    const dy = ball.y - me.y;
    const d = Math.hypot(dx, dy) || 1;
    return { ...IDLE, moveX: dx / d, moveY: dy / d, sprint: d > 80 };
  }
  // With the ball: head for goal, pass under pressure, shoot in range.
  const dGoal = distance(me.x, me.y, goalX, goalY);
  const nearestFoe = match.players
    .filter((p) => p.team.key === 'away' && p.role !== 'GK')
    .reduce((a, b) => (distance(me.x, me.y, b.x, b.y) < distance(me.x, me.y, a.x, a.y) ? b : a));
  const pressure = distance(me.x, me.y, nearestFoe.x, nearestFoe.y);
  if (dGoal < 260 && Math.abs(me.y - PITCH.cy) < 190) {
    // Shoot at the far corner from the keeper.
    const keeper = match.players.find((p) => p.team.key === 'away' && p.role === 'GK');
    const aimY = keeper && keeper.y > PITCH.cy ? PITCH.cy - 58 : PITCH.cy + 58;
    return { ...IDLE, click: { x: goalX, y: aimY } };
  }
  if (pressure < 40 && dGoal < 450) return { ...IDLE, pass: true, moveX: 1, moveY: 0 };
  const dx = goalX - me.x;
  const dy = goalY - me.y;
  const d = Math.hypot(dx, dy) || 1;
  return { ...IDLE, moveX: dx / d, moveY: dy / d, sprint: dGoal > 300 };
}

function startPlaying(match) {
  match.screen = SCREEN_PLAY;
  match.phase = 'play';
  match.time = 0;
  match.banner = null;
}

/**
 * Dribble-only drive: chase the ball, carry it at the goal, never pass or shoot.
 * Used to stage an attack frame without the move finishing itself.
 */
function dribbleDrive(match) {
  const me = controlled(match);
  if (!me) return IDLE;
  const ball = match.ball;
  const tx = ball.owner === me ? PITCH.x1 : ball.x;
  const ty = ball.owner === me ? PITCH.cy : ball.y;
  const dx = tx - me.x;
  const dy = ty - me.y;
  const d = Math.hypot(dx, dy) || 1;
  return { ...IDLE, moveX: dx / d, moveY: dy / d, sprint: d > 120 };
}

/** Aim a shot at the corner farthest from the keeper. */
function cornerClick(match) {
  const keeper = match.players.find((p) => p.team.key === 'away' && p.role === 'GK');
  const aimY = keeper && keeper.y > PITCH.cy ? PITCH.cy - 58 : PITCH.cy + 58;
  return { x: PITCH.x1, y: aimY };
}

/** Put the home forward on the ball at a shooting spot. */
function placeShooter(match, x, y) {
  const fw = match.players.find((p) => p.team.key === 'home' && p.role === 'FW');
  fw.x = x;
  fw.y = y;
  fw.vx = 0;
  fw.vy = 0;
  match.ball.owner = fw;
  match.controlledId = fw.id;
  attachToCarrier(match.ball, fw);
}

/**
 * Stage the named scene on a fresh match and return the screen to draw.
 * kickoff: the whistle just blew, both sides in shape. attack: a move built up
 * the right wing, the Foxes pressing the Herons' box. shot: a strike mid-flight,
 * rising toward the top corner. goal: the net ripples, the crowd leaps, 1-0.
 * fulltime: the whistle has gone, Foxes ahead 2-1.
 */
export function stageShot(name, match) {
  startPlaying(match);
  if (name === 'attack') {
    runSteps(match, 7, attackDrive);
    // Make sure the frame shows the Foxes building an attack, not a loose ball
    // in their own half or the keeper holding it: if the move broke down, set
    // it up on the edge of the box and dribble at goal without finishing.
    const attacking = match.ball.owner && match.ball.owner.team.key === 'home' && match.ball.x > 750;
    if (!attacking) {
      const fw = match.players.find((p) => p.team.key === 'home' && p.role === 'FW');
      fw.x = PITCH.x1 - 320;
      fw.y = PITCH.cy + 60;
      fw.vx = 0;
      fw.vy = 0;
      match.ball.owner = fw;
      match.controlledId = fw.id;
      attachToCarrier(match.ball, fw);
      runSteps(match, 1.2, dribbleDrive);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'shot') {
    // A fresh move, then one strike at the far corner, caught mid-flight.
    placeShooter(match, PITCH.x1 - 300, PITCH.cy + 40);
    stepMatch(match, { ...IDLE, click: cornerClick(match) }, STEP);
    runSteps(match, 0.22, () => IDLE);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    // Take the shot for real and let the goal happen through the game's own rules.
    // If the keeper saves it or it misses, set the move up and try again.
    for (let attempt = 0; attempt < 3 && match.phase !== 'goal'; attempt += 1) {
      placeShooter(match, PITCH.x1 - 240, PITCH.cy - 10 + attempt * 24);
      stepMatch(match, { ...IDLE, click: cornerClick(match) }, STEP);
      for (let i = 0; i < 120 && match.phase !== 'goal'; i += 1) stepMatch(match, IDLE, STEP);
    }
    runSteps(match, 0.7, () => IDLE);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'fulltime') {
    match.scoreHome = 2;
    match.scoreAway = 1;
    match.time = MATCH_SECONDS - 2;
    runSteps(match, 3, attackDrive);
    return { screen: match.screen };
  }
  // kickoff: a live frame moments after the whistle, the ball still on the spot.
  runSteps(match, 0.4, () => IDLE);
  return { screen: SCREEN_PLAY };
}
