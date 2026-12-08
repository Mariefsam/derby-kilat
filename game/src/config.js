// Derby Kilat — tuning and layout constants. One job: every number the game balances on.
export const W = 1280;
export const H = 720;
export const PITCH = { x: 70, y: 60, w: 1140, h: 600 };
export const GOAL = { y0: 300, y1: 420, depth: 26 };
export const MATCH_LEN = 120; // seconds of play
export const PLAYER_R = 14;
export const BALL_R = 7;
export const BASE_SPEED = 165; // px per second, jogging
export const SPRINT_SPEED = 268; // px per second, sprinting
export const SPRINT_DRAIN = 22; // stamina per second while sprinting
export const REGEN_NEAR = 8; // stamina per second, jogging near the ball
export const REGEN_FAR = 14; // stamina per second, far from the ball
export const LOW_STAMINA = 30; // below this, shots lose 40% power and passes 25% speed
export const PASS_SPEED = 460; // px per second, scaled by stamina
export const SHOT_BASE = 520; // px per second, before charge and stamina
export const SHOT_CHARGE = 380; // extra px per second at full charge
export const FLOW_MAX = 5; // pass-chain pips; each pip +10% shot accuracy
export const TEAMS = {
  KILAT: { name: 'KILAT', short: 'KIL', color: '#e5383b', dark: '#8f1d1f', kit: '#e5383b', trim: '#ffffff' },
  BADAI: { name: 'BADAI', short: 'BAD', color: '#2b6cff', dark: '#173a8f', kit: '#2b6cff', trim: '#ffffff' },
};
export const FORMATION = {
  // kickoff slots, x/y inside the pitch (red attacks right, blue attacks left)
  KILAT: [
    { role: 'GK', x: 130, y: 360 },
    { role: 'DF', x: 380, y: 230 },
    { role: 'DF', x: 380, y: 490 },
    { role: 'FW', x: 600, y: 300 },
    { role: 'FW', x: 600, y: 420 },
  ],
  BADAI: [
    { role: 'GK', x: 1150, y: 360 },
    { role: 'DF', x: 900, y: 230 },
    { role: 'DF', x: 900, y: 490 },
    { role: 'FW', x: 680, y: 300 },
    { role: 'FW', x: 680, y: 420 },
  ],
};
