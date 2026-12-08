// Derby Kilat — opponent and teammate AI. One job: press, support, dribble, shoot, dive.
import { BASE_SPEED, FORMATION, GOAL, PITCH, SPRINT_SPEED } from './config.js';
import { angleTo, clamp, dist } from './random.js';
import { doPass, findPassTarget, opponentsOf, teammatesOf } from './passing-shape.js';
import { keeperDive, releaseShot } from './shooting.js';
import { addLog, matchMinute } from './world.js';

function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 4) return;
  const vx = ((tx - p.x) / d) * speed;
  const vy = ((ty - p.y) / d) * speed;
  p.x = clamp(p.x + vx * dt, PITCH.x + 16, PITCH.x + PITCH.w - 16);
  p.y = clamp(p.y + vy * dt, PITCH.y + 16, PITCH.y + PITCH.h - 16);
  p.face = Math.atan2(vy, vx);
  p.vx = vx;
  p.vy = vy;
}

function homeSlot(player) {
  const slots = FORMATION[player.team];
  const idx = Number(player.id.split('-')[1]);
  return slots[idx];
}

export function updateAI(world, dt) {
  const ball = world.ball;
  for (const p of world.players) {
    if (p.id === world.controlledId) continue; // the human drives this one
    p.aiTimer -= dt;
    if (p.role === 'GK') {
      updateKeeper(world, p, dt);
      continue;
    }
    const carrier = ball.owner;
    if (carrier && carrier.id === p.id) {
      updateCarrierAI(world, p, dt);
    } else if (carrier && carrier.team === p.team) {
      updateSupportAI(world, p, dt);
    } else if (carrier) {
      updatePressAI(world, p, dt);
    } else {
      // Loose ball: nearest two chase it, the rest hold shape.
      const d = dist(p.x, p.y, ball.x, ball.y);
      const mates = world.players.filter((q) => q.team === p.team && q.role !== 'GK');
      const sorted = [...mates].sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (sorted[0] === p || sorted[1] === p) moveToward(p, ball.x, ball.y, BASE_SPEED * 1.05, dt);
      else {
        const s = homeSlot(p);
        moveToward(p, s.x + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.12, s.y, BASE_SPEED * 0.7, dt);
      }
      void d;
    }
  }
}

function updateKeeper(world, keeper, dt) {
  const ball = world.ball;
  const goalX = keeper.team === 'KILAT' ? PITCH.x + 10 : PITCH.x + PITCH.w - 10;
  keeperDive(world, keeper, ball);
  if (keeper.dive) {
    keeper.diveTimer -= dt;
    moveToward(keeper, keeper.targetX, keeper.targetY, SPRINT_SPEED, dt);
    if (keeper.diveTimer <= 0) keeper.dive = false;
    return;
  }
  // Track the ball along the goal line, never straying far from the mouth.
  const ty = clamp(ball.y, GOAL.y0 + 14, GOAL.y1 - 14);
  const pull = clamp((ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.w / 2), -1, 1) * 14;
  moveToward(keeper, goalX + (keeper.team === 'KILAT' ? pull : -pull), ty, BASE_SPEED * 0.9, dt);
}

function updateCarrierAI(world, p, dt) {
  // AI with the ball: dribble toward goal, pass under pressure, shoot in range.
  const goalX = p.team === 'KILAT' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = (GOAL.y0 + GOAL.y1) / 2;
  const dGoal = dist(p.x, p.y, goalX, goalY);
  const pressers = opponentsOf(world, p).filter((o) => dist(o.x, o.y, p.x, p.y) < 70);
  if (dGoal < 250 && p.aiTimer <= 0) {
    p.charge = 0.55 + world.rng() * 0.35;
    p.charging = true;
    releaseShot(world, p);
    p.aiTimer = 1.6;
    return;
  }
  if (pressers.length >= 2 && p.aiTimer <= 0) {
    const target = findPassTarget(world, p, goalX, goalY);
    if (target) {
      doPass(world, p, target);
      p.aiTimer = 1.2;
      return;
    }
  }
  // Dribble: toward goal, steering away from the nearest presser.
  let tx = goalX;
  let ty = goalY + (p.y - goalY) * 0.4;
  const near = opponentsOf(world, p).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
  if (near && dist(near.x, near.y, p.x, p.y) < 60) {
    ty = p.y + (p.y > near.y ? 90 : -90);
  }
  moveToward(p, tx, ty, BASE_SPEED * 0.95, dt);
  if (world.ball.owner === p) {
    world.ball.x = p.x + Math.cos(p.face) * 20;
    world.ball.y = p.y + Math.sin(p.face) * 20;
  }
}

function updateSupportAI(world, p, dt) {
  // Teammates make runs: push up when we attack, drop when we defend.
  const ball = world.ball;
  const s = homeSlot(p);
  const attacking = (ball.owner.team === 'KILAT' && p.team === 'KILAT') || (ball.owner.team === 'BADAI' && p.team === 'BADAI');
  const shift = attacking ? (p.team === 'KILAT' ? 130 : -130) : (p.team === 'KILAT' ? -60 : 60);
  let tx = clamp(s.x + shift + (ball.x - (PITCH.x + PITCH.w / 2)) * 0.1, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  let ty = clamp(s.y + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.25, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  if (p.role === 'FW' && attacking) {
    // The furthest forward makes a run in behind.
    tx = clamp(tx + (p.team === 'KILAT' ? 90 : -90), PITCH.x + 30, PITCH.x + PITCH.w - 30);
  }
  moveToward(p, tx, ty, BASE_SPEED * 0.85, dt);
}

function updatePressAI(world, p, dt) {
  // Defenders press the carrier; the nearest sprints, the rest hold the shape.
  const carrier = world.ball.owner;
  const mates = world.players.filter((q) => q.team === p.team && q.role !== 'GK');
  const sorted = [...mates].sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  const isClosest = sorted[0] === p;
  if (isClosest) {
    p.sprinting = p.stamina > 15;
    moveToward(p, carrier.x, carrier.y, p.sprinting ? SPRINT_SPEED : BASE_SPEED, dt);
    // Tackle: stand on the carrier long enough and the ball is yours — but a
    // lunge can miss, and the tackled player is staggered so the ball is not
    // instantly won back. The carrier's escape is a pass, not a dribble.
    if (dist(p.x, p.y, carrier.x, carrier.y) < 24) {
      p.tackleTimer += dt;
      if (p.tackleTimer > 0.8) {
        p.tackleTimer = 0;
        if (world.rng() < 0.75) {
          carrier.hasBall = false;
          if (carrier.charging) { carrier.charging = false; carrier.charge = 0; }
          carrier.tackleTimer = -0.8; // staggered: no instant re-tackle
          world.ball.owner = p;
          world.ball.lastTouch = p;
          p.hasBall = true;
          world.flow = 0;
          addLog(world, `${matchMinute(world)}' TACKLE! ${p.team} No.${p.num} wins it back!`);
          if (p.team === 'KILAT') world.controlledId = p.id;
        } else {
          p.tackleTimer = -0.6; // whiffed the lunge: a beat to recover
        }
      }
    } else {
      p.tackleTimer = 0;
    }
  } else {
    p.sprinting = false;
    const s = homeSlot(p);
    moveToward(p, s.x + (carrier.x - (PITCH.x + PITCH.w / 2)) * 0.15, s.y, BASE_SPEED * 0.75, dt);
    p.tackleTimer = 0;
  }
  void angleTo;
}
