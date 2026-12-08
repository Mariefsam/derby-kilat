// Derby Kilat — shooting. One job: charged shots that rise, and goalkeepers who dive.
import { FLOW_MAX, GOAL, PITCH, SHOT_BASE, SHOT_CHARGE } from './config.js';
import { clamp, dist } from './random.js';
import { addLog, matchMinute } from './world.js';
import { staminaFactor, isExhausted } from './stamina-system.js';

export function chargeStep(world, dt) {
  for (const p of world.players) {
    if (!p.charging) continue;
    p.charge = Math.min(1, p.charge + dt / 0.8);
  }
}

export function shotAccuracy(world, shooter) {
  // FLOW pips add 10% each; exhausted legs cost 25%.
  let acc = 1 + 0.1 * world.flow;
  if (isExhausted(shooter)) acc *= 0.75;
  return acc;
}

export function releaseShot(world, shooter) {
  if (!shooter.hasBall) return false;
  const goalX = shooter.team === 'KILAT' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = (GOAL.y0 + GOAL.y1) / 2;
  // Aim: toward the goal mouth with a spread that accuracy narrows.
  const spread = (1 - clamp(shotAccuracy(world, shooter) - 1, 0, 0.5)) * 46;
  const aimY = clamp(goalY + (world.rng() * 2 - 1) * spread, GOAL.y0 + 8, GOAL.y1 - 8);
  const power = shooter.charge;
  const speed = (SHOT_BASE + SHOT_CHARGE * power) * staminaFactor(shooter) * (isExhausted(shooter) ? 0.6 : 1);
  const d = dist(shooter.x, shooter.y, goalX, aimY);
  const t = d / speed;
  shooter.hasBall = false;
  world.ball.owner = null;
  world.ball.vx = (goalX - shooter.x) / t;
  world.ball.vy = (aimY - shooter.y) / t;
  world.ball.vz = 260 * power + 60; // the shot rises: shadow stays, ball climbs
  world.ball.z = 0;
  world.ball.shot = true;
  world.ball.shooter = shooter.id;
  world.shotCount[shooter.team] += 1;
  shooter.charge = 0;
  shooter.charging = false;
  addLog(world, `${matchMinute(world)}' SHOT! No.${shooter.num} — power ${Math.round(power * 100)}%${isExhausted(shooter) ? ' (tired legs!)' : ''}`);
  return true;
}

// A goalkeeper dives when a fast ball heads for his goal.
export function keeperDive(world, keeper, ball) {
  if (!ball.shot || ball.owner) return;
  const goalX = keeper.team === 'KILAT' ? PITCH.x : PITCH.x + PITCH.w;
  const headingToGoal = keeper.team === 'KILAT' ? ball.vx < -80 : ball.vx > 80;
  if (!headingToGoal) return;
  const timeToLine = Math.abs((goalX - ball.x) / (ball.vx || 1));
  if (timeToLine > 0.9) return;
  const interceptY = ball.y + ball.vy * timeToLine;
  if (Math.abs(interceptY - keeper.y) > 130) return;
  keeper.dive = true;
  keeper.targetX = goalX + (keeper.team === 'KILAT' ? 14 : -14);
  keeper.targetY = clamp(interceptY, GOAL.y0 + 10, GOAL.y1 - 10);
  keeper.diveTimer = 0.5;
}

// Ball reaches the goal line: save, goal, or wide (bounce back in).
export function resolveGoalLine(world) {
  const b = world.ball;
  const inMouth = b.y > GOAL.y0 && b.y < GOAL.y1;
  if (b.x <= PITCH.x - 2 && b.vx < 0) {
    if (inMouth && b.shot) return trySaveOrGoal(world, 'BADAI', 'KILAT');
    b.x = PITCH.x - 2;
    b.vx = Math.abs(b.vx) * 0.55;
    b.shot = false;
  }
  if (b.x >= PITCH.x + PITCH.w + 2 && b.vx > 0) {
    if (inMouth && b.shot) return trySaveOrGoal(world, 'KILAT', 'BADAI');
    b.x = PITCH.x + PITCH.w + 2;
    b.vx = -Math.abs(b.vx) * 0.55;
    b.shot = false;
  }
  return null;
}

function trySaveOrGoal(world, attackingTeam, defendingTeam) {
  const b = world.ball;
  const keeper = world.players.find((p) => p.team === defendingTeam && p.role === 'GK');
  const keeperReach = keeper && keeper.dive ? 52 : 34;
  if (keeper && Math.abs(keeper.y - b.y) < keeperReach && Math.abs(keeper.x - b.x) < 60) {
    // SAVED: deflect the ball back into play.
    b.vx = -b.vx * 0.45 + (world.rng() * 160 - 80);
    b.vy = (world.rng() * 2 - 1) * 260;
    b.vz = 120;
    b.shot = false;
    b.lastTouch = keeper;
    world.crowd = Math.min(100, world.crowd + 6);
    addLog(world, `${matchMinute(world)}' SAVED! ${defendingTeam} keeper denies No.${world.players.find((p) => p.id === b.shooter)?.num ?? '?'}!`);
    return 'save';
  }
  return 'goal';
}
