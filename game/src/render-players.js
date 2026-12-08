// Derby Kilat — players and ball renderer. One job: readable kits, stamina rings, a ball that reads at speed.
import { BALL_R, PLAYER_R, TEAMS } from './config.js';
import { staminaBarColor } from './stamina-system.js';
import { clamp } from './random.js';

export function drawPlayers(ctx, world) {
  // Ball trail first (under everything), then players, then the ball on top.
  drawBallTrail(ctx, world);
  for (const p of world.players) drawPlayer(ctx, world, p);
  drawBall(ctx, world);
  drawParticles(ctx, world);
}

function drawPlayer(ctx, world, p) {
  const team = TEAMS[p.team];
  const controlled = p.id === world.controlledId;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R * 0.8, PLAYER_R, PLAYER_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Kit circle with trim ring and number.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 4), p.y + Math.sin(p.face) * (PLAYER_R + 4));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Stamina arc over the controlled player, small bar over everyone else with the ball.
  if (controlled || p.hasBall) {
    const w = 34;
    const frac = clamp(p.stamina / 100, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y - PLAYER_R - 13, w, 6);
    ctx.fillStyle = staminaBarColor(p.stamina);
    ctx.fillRect(p.x - w / 2, p.y - PLAYER_R - 13, w * frac, 6);
  }
  // Role tag under the keeper.
  if (p.role === 'GK') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('GK', p.x, p.y + PLAYER_R + 11);
  }
}

function drawBallTrail(ctx, world) {
  const trail = world.trail;
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const alpha = (i / trail.length) * 0.35;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_R * (0.4 + 0.6 * (i / trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  const rise = b.z || 0;
  // Shadow stays on the grass; the ball climbs with its rise.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 4, BALL_R * (1 - Math.min(0.4, rise / 160)), BALL_R * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - rise * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon dot so the ball reads at speed.
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(b.x - 2, by - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5383b';
  ctx.beginPath();
  ctx.arc(b.x + 3, by + 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = clamp(pt.life, 0, 1);
    ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
