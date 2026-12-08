// Derby Kilat — stamina system. One job: sprint burns it, rest restores it, low stamina punishes.
import { LOW_STAMINA, REGEN_FAR, REGEN_NEAR, SPRINT_DRAIN } from './config.js';
import { clamp, dist } from './random.js';

export function staminaFactor(player) {
  // 1.0 at full stamina, 0.6 when empty: shots and passes scale with it.
  return 0.6 + 0.4 * (player.stamina / 100);
}

export function isExhausted(player) {
  return player.stamina < LOW_STAMINA;
}

export function updateStamina(world, dt) {
  for (const p of world.players) {
    if (p.sprinting && p.stamina > 0) {
      p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
      if (p.stamina <= 0) p.sprinting = false;
    } else {
      const nearBall = dist(p.x, p.y, world.ball.x, world.ball.y) < 260;
      const rate = nearBall ? REGEN_NEAR : REGEN_FAR;
      p.stamina = Math.min(100, p.stamina + rate * dt);
    }
  }
}

export function staminaBarColor(stamina) {
  if (stamina >= 55) return '#37d67a';
  if (stamina >= LOW_STAMINA) return '#ffb020';
  return '#ff453a';
}

export function describeStamina(player) {
  return `${Math.round(clamp(player.stamina, 0, 100))}%`;
}
