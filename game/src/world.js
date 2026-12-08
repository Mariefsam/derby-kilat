// Derby Kilat — game state. One job: the whole world in one object, plus kickoff resets.
import { FORMATION, GOAL, MATCH_LEN, PITCH } from './config.js';
import { mulberry32 } from './random.js';

export function makePlayer(team, index, slot) {
  return {
    id: `${team}-${index}`,
    team,
    num: index + 1,
    role: slot.role,
    x: slot.x,
    y: slot.y,
    vx: 0,
    vy: 0,
    face: team === 'KILAT' ? 0 : Math.PI, // red faces right, blue faces left
    stamina: 100,
    sprinting: false,
    hasBall: false,
    charge: 0,
    charging: false,
    tackleTimer: 0,
    aiTimer: 0,
    targetX: slot.x,
    targetY: slot.y,
  };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const players = [];
  FORMATION.KILAT.forEach((slot, i) => players.push(makePlayer('KILAT', i, slot)));
  FORMATION.BADAI.forEach((slot, i) => players.push(makePlayer('BADAI', i, slot)));
  const world = {
    rng,
    seed,
    phase: 'title', // title | play | goal | end
    phaseTimer: 0,
    clock: MATCH_LEN,
    score: { KILAT: 0, BADAI: 0 },
    players,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null },
    controlledId: 'KILAT-3',
    flow: 0,
    crowd: 35,
    banner: '',
    bannerTimer: 0,
    log: [],
    particles: [],
    trail: [],
    goalScorer: null,
    kickoffTeam: 'KILAT',
    shotCount: { KILAT: 0, BADAI: 0 },
    passCount: { KILAT: 0, BADAI: 0 },
  };
  addLog(world, 'Welcome to DERBY KILAT — 5v5, 120 seconds.');
  addLog(world, 'PASS (X) builds FLOW. FLOW makes shots true.');
  addLog(world, 'STAMINA IS YOUR CURRENCY — sprint now, miss later.');
  return world;
}

export function addLog(world, text) {
  world.log.push(text);
  if (world.log.length > 5) world.log.shift();
}

export function matchMinute(world) {
  const elapsed = MATCH_LEN - world.clock;
  return Math.min(90, Math.floor((elapsed / MATCH_LEN) * 90) + 1);
}

export function resetKickoff(world, concedingTeam) {
  // After a goal: everyone back to formation, the conceding team kicks off.
  FORMATION.KILAT.forEach((slot, i) => {
    const p = world.players[i];
    p.x = slot.x; p.y = slot.y; p.vx = 0; p.vy = 0; p.stamina = Math.min(100, p.stamina + 25);
  });
  FORMATION.BADAI.forEach((slot, i) => {
    const p = world.players[5 + i];
    p.x = slot.x; p.y = slot.y; p.vx = 0; p.vy = 0; p.stamina = Math.min(100, p.stamina + 25);
  });
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.z = 0; world.ball.vz = 0;
  world.ball.owner = null;
  world.flow = 0;
  for (const p of world.players) {
    p.charge = 0;
    p.charging = false;
  }
  world.kickoffTeam = concedingTeam;
  const taker = world.players.find((p) => p.team === concedingTeam && p.role === 'FW');
  world.ball.owner = taker;
  taker.hasBall = true;
  world.ball.lastTouch = taker;
  world.controlledId = concedingTeam === 'KILAT' ? taker.id : 'KILAT-3';
  world.phase = 'play';
  world.phaseTimer = 0;
}

export function goalMouthY() {
  return { y0: GOAL.y0, y1: GOAL.y1 };
}
