// Kickoff Valley — tuning and team data. One job: every number the game balances on.
export const VIEW = { width: 1280, height: 720 };

// The pitch, in canvas pixels. Goals sit on the left and right touchlines.
export const PITCH = {
  x0: 90, y0: 110, x1: 1190, y1: 610,
  goalHalf: 70,          // half the height of a goal mouth
  goalDepth: 26,         // how far the net sticks out past the line
  crossbarZ: 30,         // a shot above this height sails over the bar
};
PITCH.cx = (PITCH.x0 + PITCH.x1) / 2;
PITCH.cy = (PITCH.y0 + PITCH.y1) / 2;
PITCH.width = PITCH.x1 - PITCH.x0;
PITCH.height = PITCH.y1 - PITCH.y0;

// A match lasts 90 real seconds; the clock shows it as 90 match minutes.
export const MATCH_SECONDS = 90;
export const WIN_GOALS = 3;        // first to 3 ends the match early
export const GOAL_CELEBRATION = 2.6;
export const KICKOFF_PAUSE = 0.9;

export const TEAMS = {
  home: {
    key: 'home', name: 'Ember Foxes', short: 'EMB',
    shirt: '#e5484d', trim: '#ffd166', socks: '#7f1d1d',
    attack: 1,           // attacks the right-hand goal
  },
  away: {
    key: 'away', name: 'Azure Herons', short: 'AZU',
    shirt: '#3b82f6', trim: '#ffffff', socks: '#1e3a8a',
    attack: -1,          // attacks the left-hand goal
  },
};

// Formation anchors, as fractions of the pitch (x measured toward the team's own goal).
// Order: goalkeeper, defender, defender, midfielder, forward.
export const FORMATION = [
  { role: 'GK', number: 1, x: 0.04, y: 0.50 },
  { role: 'DF', number: 4, x: 0.27, y: 0.24 },
  { role: 'DF', number: 5, x: 0.27, y: 0.76 },
  { role: 'MF', number: 8, x: 0.50, y: 0.50 },
  { role: 'FW', number: 9, x: 0.70, y: 0.50 },
];

export const PLAYER = {
  radius: 13,
  accel: 1500,           // px/s^2
  maxSpeed: 250,
  sprintMultiplier: 1.45,
  staminaMax: 100,
  sprintDrain: 30,       // stamina per second while sprinting
  staminaRegen: 16,      // per second while not sprinting
  staminaRegenIdle: 24,  // per second while standing still
  sprintFloor: 15,       // below this, sprint is refused
  tiredSpeed: 0.85,      // speed factor while stamina is low
  trapRadius: 24,        // how close a loose ball must be to trap it
  tackleRadius: 22,
  lungeSpeed: 430,
  lungeCooldown: 0.9,
};

export const BALL = {
  radius: 9,
  friction: 1.55,        // exponential damping per second on the ground
  airFriction: 0.35,
  gravity: 520,          // px/s^2 pulling a lifted ball back down
  passSpeed: 520,
  passLift: 130,         // upward speed of a pass, for a visible arc
  shotSpeed: 780,
  shotLift: 150,
  dribbleGap: 20,        // ball sits this far ahead of its carrier
  maxTrapSpeed: 540,     // a ball faster than this cannot be trapped
  minShotDistance: 60,
};

export const CROWD_ROWS = 3;
