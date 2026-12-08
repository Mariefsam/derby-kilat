// Derby Kilat — crowd reaction. One job: the crowd meter, the roar, the confetti.
import { PITCH } from './config.js';
import { clamp } from './random.js';

export function updateCrowd(world, dt) {
  // The crowd cools down slowly, and never drops below a murmur.
  world.crowd = Math.max(28, world.crowd - 5 * dt);
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
    pt.rot += pt.vr * dt;
    if (pt.life <= 0 || pt.y > PITCH.y + PITCH.h + 40) world.particles.splice(i, 1);
  }
}

export function goalBurst(world, scoringTeam) {
  world.crowd = 100;
  world.banner = scoringTeam === 'KILAT' ? 'GOOOL! KILAT!' : 'GOOOL! BADAI!';
  world.bannerTimer = 2.5;
  const colors = ['#ffd60a', '#e5383b', '#2b6cff', '#37d67a', '#ff8fab', '#ffffff'];
  const cx = PITCH.x + PITCH.w / 2;
  for (let i = 0; i < 90; i++) {
    world.particles.push({
      x: cx + (world.rng() * 2 - 1) * 260,
      y: PITCH.y + 120 + world.rng() * 80,
      vx: (world.rng() * 2 - 1) * 160,
      vy: -120 - world.rng() * 220,
      rot: world.rng() * Math.PI * 2,
      vr: (world.rng() * 2 - 1) * 9,
      color: colors[i % colors.length],
      life: 1.6 + world.rng() * 1.2,
      size: 5 + world.rng() * 6,
    });
  }
}

export function crowdLevel(world) {
  return clamp(Math.round(world.crowd), 0, 100);
}
