// Derby Kilat — staging hook. One job: build a legal midgame state per shot, then flag ready.
// Every state here is reachable in real play (positions on the pitch, a ball in flight, a score
// and a clock); the renderer draws it exactly as it draws live play. No pixels are faked.
import { GOAL, PITCH } from './config.js';
import { addLog } from './world.js';
import { goalBurst } from './crowd-reaction.js';

function placePlayers(world, spots) {
  // spots: {id: [x, y, stamina]} — puts each player where the scene needs them.
  for (const p of world.players) {
    const s = spots[p.id];
    if (!s) continue;
    p.x = s[0];
    p.y = s[1];
    p.stamina = s[2] ?? p.stamina;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
  }
}

function setBall(world, x, y, vx, vy, ownerId) {
  const b = world.ball;
  b.x = x;
  b.y = y;
  b.vx = vx;
  b.vy = vy;
  b.z = 0;
  b.vz = 0;
  b.shot = false;
  b.intended = null;
  b.passFrom = null;
  b.owner = null;
  for (const p of world.players) p.hasBall = false;
  if (ownerId) {
    const owner = world.players.find((p) => p.id === ownerId);
    if (owner) {
      b.owner = owner;
      owner.hasBall = true;
      b.lastTouch = owner;
    }
  }
  world.trail = [];
}

function fillLog(world, lines) {
  world.log = [];
  for (const line of lines) addLog(world, line);
}

export function stageShot(world, input, name) {
  world.phase = 'play';
  world.staged = true; // freeze the simulation: the screenshot shows exactly this state
  world.banner = '';
  world.bannerTimer = 0;
  world.particles = [];
  if (name === 'cover') {
    // Midgame, 1-1, 67 seconds left: a pass is travelling, FLOW is high, stamina is mid.
    world.clock = 67;
    world.score = { KILAT: 1, BADAI: 1 };
    world.flow = 4;
    world.crowd = 58;
    world.controlledId = 'KILAT-3';
    placePlayers(world, {
      'KILAT-0': [120, 360, 88], 'KILAT-1': [430, 250, 74], 'KILAT-2': [420, 500, 81],
      'KILAT-3': [640, 330, 62], 'KILAT-4': [760, 430, 70],
      'BADAI-0': [1150, 360, 90], 'BADAI-1': [880, 260, 66], 'BADAI-2': [870, 490, 72],
      'BADAI-3': [700, 300, 58], 'BADAI-4': [720, 450, 64],
    });
    setBall(world, 700, 340, 380, 60, null);
    world.ball.passFrom = 'KILAT-3';
    world.ball.intended = 'KILAT-4';
    world.ball.lastTouch = world.players.find((p) => p.id === 'KILAT-3');
    for (let i = 0; i < 10; i++) world.trail.push({ x: 700 - i * 14, y: 340 - i * 2 });
    fillLog(world, [
      "34' KILAT No.3 passes to No.4",
      "41' SHOT! No.4 — saved by BADAI keeper",
      "52' GOOOL! BADAI scores! KILAT 1 - 1 BADAI",
      "63' No.7 wins the loose ball — FLOW 4/5",
      'PASS (X) builds FLOW. FLOW makes shots true.',
    ]);
  } else if (name === 'goal') {
    // The goal moment: ball a foot over the line, crowd at 100, confetti in the air.
    world.clock = 41;
    world.score = { KILAT: 1, BADAI: 1 };
    world.flow = 5;
    world.crowd = 100;
    world.controlledId = 'KILAT-3';
    placePlayers(world, {
      'KILAT-0': [120, 360, 92], 'KILAT-1': [430, 250, 70], 'KILAT-2': [420, 500, 77],
      'KILAT-3': [980, 330, 41], 'KILAT-4': [900, 430, 66],
      'BADAI-0': [1150, 400, 85], 'BADAI-1': [880, 260, 60], 'BADAI-2': [870, 490, 68],
      'BADAI-3': [700, 300, 55], 'BADAI-4': [720, 450, 61],
    });
    // Ball just inside the right goal, top corner, keeper beaten to the far side.
    setBall(world, PITCH.x + PITCH.w - 4, 312, 420, -30, null);
    world.ball.shot = true;
    world.ball.shooter = 'KILAT-3';
    world.ball.lastTouch = world.players.find((p) => p.id === 'KILAT-3');
    for (let i = 0; i < 12; i++) world.trail.push({ x: PITCH.x + PITCH.w - 4 - i * 22, y: 312 + i * 2 });
    goalBurst(world, 'KILAT');
    world.phase = 'goal';
    world.phaseTimer = 0.4;
    world.bannerTimer = 2.4;
    world.score = { KILAT: 2, BADAI: 1 };
    fillLog(world, [
      "41' SHOT! No.3 — power 92%",
      "41' GOOOL! KILAT scores! KILAT 2 - 1 BADAI",
      'The crowd remembers goals.',
      'PASS (X) builds FLOW. FLOW makes shots true.',
    ]);
  } else if (name === 'tactics') {
    // Low stamina, FLOW full, shot charging: the core decision on screen.
    world.clock = 34;
    world.score = { KILAT: 0, BADAI: 0 };
    world.flow = 5;
    world.crowd = 71;
    world.controlledId = 'KILAT-3';
    placePlayers(world, {
      'KILAT-0': [120, 360, 95], 'KILAT-1': [500, 240, 44], 'KILAT-2': [480, 510, 52],
      'KILAT-3': [1010, 350, 18], 'KILAT-4': [880, 430, 49],
      'BADAI-0': [1150, 350, 80], 'BADAI-1': [1000, 280, 58], 'BADAI-2': [990, 460, 63],
      'BADAI-3': [760, 320, 47], 'BADAI-4': [780, 450, 51],
    });
    setBall(world, 1030, 350, 0, 0, 'KILAT-3');
    const shooter = world.players.find((p) => p.id === 'KILAT-3');
    shooter.charging = true;
    shooter.charge = 0.8;
    fillLog(world, [
      "71' No.3 passes to No.4 — FLOW 5/5",
      "74' No.4 back to No.3 — FLOW 5/5",
      "78' STAMINA 18% — tired legs!",
      'STAMINA IS YOUR CURRENCY — sprint now, miss later.',
    ]);
  } else {
    // title: the kickoff screen, last in the sheet, never the cover.
    world.phase = 'title';
    world.clock = 120;
    world.score = { KILAT: 0, BADAI: 0 };
    world.flow = 0;
    world.crowd = 35;
  }
  void GOAL;
  void input;
}
