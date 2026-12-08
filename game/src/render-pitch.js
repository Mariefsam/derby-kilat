// Derby Kilat — pitch renderer. One job: stripes, marked areas, goals, crowd strips.
import { GOAL, PITCH, TEAMS } from './config.js';
import { crowdLevel } from './crowd-reaction.js';

export function drawPitch(ctx, world) {
  const { x, y, w, h } = PITCH;
  // Surround: dark green apron.
  ctx.fillStyle = '#0b3d1e';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1d7a3d' : '#27964e';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes, h);
  }
  // Crowd strips: two rows of dots above and below the pitch that bounce with the noise.
  drawCrowdStrip(ctx, world, y - 34);
  drawCrowdStrip(ctx, world, y + h + 12);
  // Pitch border.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), y + 130, 150, h - 260);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), y + 210, 62, h - 420);
    ctx.beginPath();
    ctx.arc(bx, y + h / 2, 92, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [x, y, 0, Math.PI / 2], [x + w, y, Math.PI / 2, Math.PI],
    [x, y + h, -Math.PI / 2, 0], [x + w, y + h, Math.PI, Math.PI * 1.5],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a1);
    ctx.stroke();
  }
  // Goals: white frames with nets, mouths marked.
  drawGoal(ctx, x - GOAL.depth, GOAL.y0, GOAL.depth, GOAL.y1 - GOAL.y0, TEAMS.BADAI.color);
  drawGoal(ctx, x + w, GOAL.y0, GOAL.depth, GOAL.y1 - GOAL.y0, TEAMS.KILAT.color);
}

function drawGoal(ctx, gx, gy, gw, gh, tint) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(gx, gy + (gh / 5) * i);
    ctx.lineTo(gx + gw, gy + (gh / 5) * i);
    ctx.stroke();
  }
  ctx.fillStyle = tint;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', gx + gw / 2, gy - 6);
}

function drawCrowdStrip(ctx, world, top) {
  const level = crowdLevel(world);
  const bounce = level / 100;
  const t = performance.now() / 240;
  for (let i = 0; i < 64; i++) {
    const cx = 40 + i * 19;
    const hue = (i * 47) % 360;
    const jump = Math.abs(Math.sin(t + i * 0.9)) * 7 * bounce;
    ctx.fillStyle = `hsl(${hue}, 70%, ${52 + Math.sin(i * 2.3) * 12}%)`;
    ctx.beginPath();
    ctx.arc(cx, top + 10 - jump, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
