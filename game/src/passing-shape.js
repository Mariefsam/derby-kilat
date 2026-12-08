// Derby Kilat — passing and shape. One job: passes build FLOW, interceptions kill it.
import { FLOW_MAX, PASS_SPEED } from './config.js';
import { angleTo, clamp, dist } from './random.js';
import { addLog, matchMinute } from './world.js';
import { staminaFactor } from './stamina-system.js';

export function teammatesOf(world, player) {
  return world.players.filter((p) => p.team === player.team && p.id !== player.id);
}

export function opponentsOf(world, player) {
  return world.players.filter((p) => p.team !== player.team);
}

// Pick the teammate best aligned with the passer's facing (or a clicked point).
export function findPassTarget(world, passer, aimX, aimY) {
  const mates = teammatesOf(world, passer);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const d = dist(passer.x, passer.y, m.x, m.y);
    if (d < 30 || d > 620) continue;
    let score = 0;
    if (aimX !== null && aimY !== null) {
      score = -dist(m.x, m.y, aimX, aimY); // closest to the clicked point wins
    } else {
      const want = Math.atan2(aimY - passer.y, aimX - passer.x);
      const toMate = angleTo(passer.x, passer.y, m.x, m.y);
      let diff = Math.abs(want - toMate);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      score = Math.cos(diff) * 220 - d * 0.35; // alignment matters more than distance
      if (m.role === 'FW') score += 25; // forwards are the brave pass
    }
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function doPass(world, passer, target) {
  if (!target || !passer.hasBall) return false;
  const speed = PASS_SPEED * staminaFactor(passer);
  const d = dist(passer.x, passer.y, target.x, target.y);
  const t = clamp(d / speed, 0.12, 1.4);
  const vx = (target.x - passer.x) / t;
  const vy = (target.y - passer.y) / t;
  passer.hasBall = false;
  world.ball.owner = null;
  world.ball.vx = vx;
  world.ball.vy = vy;
  world.ball.intended = target.id;
  world.ball.passFrom = passer.id;
  world.passCount[passer.team] += 1;
  addLog(world, `${matchMinute(world)}' ${passer.team} No.${passer.num} passes to No.${target.num}`);
  return true;
}

// Ball meets a player: trap it (teammate), intercept it (opponent), or let it roll.
export function resolveBallContact(world) {
  const b = world.ball;
  if (b.owner) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of world.players) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d > 24) continue;
    if (b.intended === p.id) {
      takePossession(world, p, 'traps the pass');
      return;
    }
    if (b.passFrom && world.players.find((q) => q.id === b.passFrom).team === p.team) {
      takePossession(world, p, 'collects it');
      return;
    }
    if (speed < 300 && b.lastTouch && b.lastTouch.team !== p.team) {
      // Loose ball: first player close enough wins it.
      takePossession(world, p, 'wins the loose ball');
      return;
    }
    if (b.passFrom && world.players.find((q) => q.id === b.passFrom).team !== p.team) {
      // Interception: an opponent steps into the passing lane.
      if (world.rng() < 0.55) {
        takePossession(world, p, 'INTERCEPTS the pass!');
        world.flow = 0;
        addLog(world, `${matchMinute(world)}' FLOW reset — interception!`);
        return;
      }
    }
  }
}

function takePossession(world, player, verb) {
  const b = world.ball;
  const wasPass = b.intended === player.id && b.passFrom;
  b.owner = player;
  b.lastTouch = player;
  b.vx = 0;
  b.vy = 0;
  b.intended = null;
  b.passFrom = null;
  for (const p of world.players) p.hasBall = false;
  player.hasBall = true;
  if (wasPass) {
    world.flow = Math.min(FLOW_MAX, world.flow + 1);
    addLog(world, `${matchMinute(world)}' No.${player.num} ${verb} — FLOW ${world.flow}/${FLOW_MAX}`);
  }
  if (player.team === 'KILAT') world.controlledId = player.id;
}
