// Kickoff Valley — the match. One job: clock, score, kick-offs, goals and full time.
import { GOAL_CELEBRATION, KICKOFF_PAUSE, MATCH_SECONDS, PITCH, WIN_GOALS } from './config.js';
import { createBall, goalkeeperSave, passBall, shootBall, stepBall, tackleCheck, trapBall, choosePassTarget } from './ball.js';
import { createTeams, pickControlled, stepPlayers, teamHasBall } from './players.js';
import { kickoffSpot, mulberry32 } from './pitch.js';
import { burstConfetti, createCrowd, stepCrowd } from './crowd.js';
import { playGoalCheer, playKick, playWhistle } from './sounds.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FULLTIME = 'fulltime';

export function createMatch(seed = 7) {
  const match = {
    seed,
    rng: mulberry32(seed),
    screen: SCREEN_TITLE,
    phase: 'title',        // title | play | goal | kickoff | fulltime
    phaseTimer: 0,
    time: 0,               // real seconds played; shown as match minutes
    scoreHome: 0,
    scoreAway: 0,
    players: createTeams(),
    ball: createBall(),
    crowd: createCrowd(seed),
    controlledId: null,
    crowdExcitement: 0.25,
    banner: null,          // { text, sub, timer }
    lastGoal: null,        // 'home' | 'away'
    winner: null,
    log: [],
    switchCooldown: 0,
  };
  resetPositions(match, 'home');
  match.controlledId = match.players.find((p) => p.team.key === 'home' && p.role === 'FW').id;
  return match;
}

function resetPositions(match, kickingOff) {
  for (const p of match.players) {
    const spot = kickoffSpot(p, p.team.key === kickingOff);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.lungeTimer = 0;
    p.lungeCooldown = 0;
    p.hasBall = false;
    p.faceX = p.team.attack;
    p.faceY = 0;
  }
  match.ball = createBall();
  match.crowd.confetti = [];
  const kicker = match.players.find((p) => p.team.key === kickingOff && p.role === 'FW');
  match.ball.owner = kicker;
  if (kicker) kicker.hasBall = true;
  // Control stays with the human's side, whoever kicks off.
  pickControlled(match);
}

export function startMatch(match) {
  match.screen = SCREEN_PLAY;
  match.phase = 'play';
  match.phaseTimer = 0;
  match.time = 0;
  match.scoreHome = 0;
  match.scoreAway = 0;
  match.winner = null;
  match.lastGoal = null;
  match.banner = { text: 'KICK OFF!', sub: 'Ember Foxes vs Azure Herons — first to 3 or 90 minutes', timer: 1.6 };
  match.log = ['Kick-off: Ember Foxes start with the ball.'];
  playWhistle(false);
}

export function restartMatch(match) {
  const fresh = createMatch(match.seed);
  Object.keys(match).forEach((k) => delete match[k]);
  Object.assign(match, fresh);
}

function onGoal(match, side) {
  const scorer = side === 'goal-home' ? 'home' : 'away';
  if (scorer === 'home') match.scoreHome += 1;
  else match.scoreAway += 1;
  match.lastGoal = scorer;
  match.phase = 'goal';
  match.phaseTimer = GOAL_CELEBRATION;
  match.crowdExcitement = 1;
  burstConfetti(match.crowd, match.seed + match.scoreHome + match.scoreAway);
  const name = scorer === 'home' ? 'Ember Foxes' : 'Azure Herons';
  match.banner = {
    text: 'GOAL!',
    sub: `${name} score — ${match.scoreHome} : ${match.scoreAway}`,
    timer: GOAL_CELEBRATION,
  };
  match.log.push(`GOAL — ${name} make it ${match.scoreHome}:${match.scoreAway}.`);
  playGoalCheer();
}

function endMatch(match) {
  match.phase = 'fulltime';
  match.screen = SCREEN_FULLTIME;
  match.phaseTimer = 0;
  match.winner = match.scoreHome === match.scoreAway
    ? null
    : (match.scoreHome > match.scoreAway ? 'home' : 'away');
  const name = match.winner === 'home' ? 'Ember Foxes'
    : match.winner === 'away' ? 'Azure Herons' : 'Nobody';
  match.banner = {
    text: match.winner ? `${name.toUpperCase()} WIN!` : 'DRAW!',
    sub: `Full time — Ember Foxes ${match.scoreHome} : ${match.scoreAway} Azure Herons · press Enter for a rematch`,
    timer: Infinity,
  };
  match.log.push(`Full time: ${match.scoreHome}:${match.scoreAway}.`);
  playWhistle(true);
}

/** The clock as the crowd sees it: 90 real seconds shown as 90 match minutes. */
export function clockText(match) {
  const shown = Math.min(MATCH_SECONDS, match.time);
  const minutes = Math.floor(shown);
  const seconds = Math.floor((shown - minutes) * 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function handleHumanActions(match, input) {
  const controlled = match.players.find((p) => p.id === match.controlledId);
  if (!controlled) return;
  const ball = match.ball;

  if (input.switchPlayer) {
    const home = match.players.filter((p) => p.team.key === 'home' && p.role !== 'GK' && p.id !== match.controlledId);
    home.sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    if (home.length) match.controlledId = home[0].id;
    return;
  }

  if (ball.owner === controlled) {
    const mouse = input.mouse;
    if (input.click) {
      // Click near the goal in the attacking third: shoot at the clicked spot.
      // Anywhere else: pass toward the clicked point.
      const attacking = controlled.team.attack === 1
        ? input.click.x > PITCH.x1 - 320
        : input.click.x < PITCH.x0 + 320;
      const nearGoal = Math.abs(input.click.y - PITCH.cy) < PITCH.goalHalf + 40;
      if (attacking && nearGoal) {
        shootBall(match, controlled, input.click.y);
        playKick();
      } else {
        const target = choosePassTarget(match, controlled, input.click.x, input.click.y);
        if (target) {
          passBall(match, controlled, target);
          playKick();
        }
      }
      return;
    }
    if (input.shoot) {
      shootBall(match, controlled);
      playKick();
      return;
    }
    if (input.pass) {
      const aimX = controlled.x + (input.moveX !== 0 ? input.moveX * 200 : controlled.faceX * 200);
      const aimY = controlled.y + (input.moveY !== 0 ? input.moveY * 200 : controlled.faceY * 200);
      const target = choosePassTarget(match, controlled, mouse.moved ? mouse.x : aimX, mouse.moved ? mouse.y : aimY);
      if (target) {
        passBall(match, controlled, target);
        playKick();
      }
    }
  }
}

/** Advance the match one fixed step. */
export function stepMatch(match, input, dt) {
  if (match.banner && match.banner.timer !== Infinity) {
    match.banner.timer -= dt;
    if (match.banner.timer <= 0) match.banner = null;
  }
  match.crowdExcitement = Math.max(0.12, match.crowdExcitement - dt * 0.12);
  stepCrowd(match.crowd, dt, match.crowdExcitement);

  if (match.phase === 'goal' || match.phase === 'kickoff') {
    match.phaseTimer -= dt;
    // Players drift back to their spots while the crowd celebrates.
    for (const p of match.players) {
      p.vx *= Math.max(0, 1 - 4 * dt);
      p.vy *= Math.max(0, 1 - 4 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (match.phaseTimer <= 0) {
      if (match.phase === 'goal') {
        // A third goal, or a goal on the whistle, ends the match here.
        if (match.scoreHome >= WIN_GOALS || match.scoreAway >= WIN_GOALS || match.time >= MATCH_SECONDS) {
          endMatch(match);
          return;
        }
        // The side that conceded kicks off.
        resetPositions(match, match.lastGoal === 'home' ? 'away' : 'home');
        match.phase = 'kickoff';
        match.phaseTimer = KICKOFF_PAUSE;
        match.banner = { text: 'KICK OFF', sub: '', timer: KICKOFF_PAUSE };
      } else {
        match.phase = 'play';
      }
    }
    return;
  }
  if (match.phase !== 'play') return;

  match.time += dt;
  handleHumanActions(match, input);
  stepPlayers(match, input, dt);
  const result = stepBall(match, dt);
  trapBall(match);
  tackleCheck(match);
  if (goalkeeperSave(match, match.rng)) {
    match.log.push('Saved! The keeper parries it away.');
    match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.35);
  }
  for (const p of match.players) p.hasBall = match.ball.owner === p;

  // Control follows the ball: the receiver of a pass, or the nearest defender.
  match.switchCooldown -= dt;
  if (match.switchCooldown <= 0) {
    const before = match.controlledId;
    pickControlled(match);
    if (match.controlledId !== before) match.switchCooldown = 0.4;
  }

  if (result) {
    onGoal(match, result);
  } else if (match.time >= MATCH_SECONDS || match.scoreHome >= WIN_GOALS || match.scoreAway >= WIN_GOALS) {
    endMatch(match);
  }
}

export function possessionText(match) {
  if (!match.ball.owner) return 'Loose ball';
  return teamHasBall(match, 'home') ? 'Ember Foxes in possession' : 'Azure Herons in possession';
}
