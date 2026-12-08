// Derby Kilat — HUD renderer. One job: scoreboard, clock, FLOW, stamina, log, banners, screens.
import { FLOW_MAX, TEAMS } from './config.js';
import { crowdLevel } from './crowd-reaction.js';
import { describeStamina, staminaBarColor } from './stamina-system.js';
import { clamp } from './random.js';

export function drawHUD(ctx, world) {
  drawScoreboard(ctx, world);
  drawFlowMeter(ctx, world);
  drawLog(ctx, world);
  drawHints(ctx, world);
  if (world.banner && world.bannerTimer > 0) drawBanner(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'end') drawFullTime(ctx, world);
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const cx = ctx.canvas.width / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  roundRect(ctx, cx - 235, 8, 470, 44, 8);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = TEAMS.KILAT.color;
  ctx.fillText('KILAT', cx - 165, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${world.score.KILAT}  —  ${world.score.BADAI}`, cx - 15, 30);
  ctx.fillStyle = TEAMS.BADAI.color;
  ctx.fillText('BADAI', cx + 110, 30);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(fmtClock(world.clock), cx + 200, 30);
  // Crowd meter under the scoreboard.
  const level = crowdLevel(world);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, cx - 90, 56, 180, 10, 5);
  ctx.fill();
  ctx.fillStyle = level > 75 ? '#ff453a' : level > 50 ? '#ffb020' : '#37d67a';
  roundRect(ctx, cx - 90, 56, 180 * (level / 100), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`CROWD ${level}%`, cx, 82);
}

function drawFlowMeter(ctx, world) {
  const x = 24;
  const y = 96;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 8, y - 8, 208, 58, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('FLOW — pass chain', x, y + 6);
  for (let i = 0; i < FLOW_MAX; i++) {
    ctx.fillStyle = i < world.flow ? '#ffd60a' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(x + 14 + i * 34, y + 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < world.flow ? '#111111' : 'rgba(255,255,255,0.5)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 14 + i * 34, y + 30);
  }
  ctx.fillStyle = '#ffd60a';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`+${world.flow * 10}% shot accuracy`, x, y + 48);
}

function drawLog(ctx, world) {
  const x = 24;
  const y = ctx.canvas.height - 118;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 8, y - 8, 430, 108, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MATCH LOG', x, y + 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  world.log.slice(-4).forEach((line, i) => {
    ctx.fillText(line, x, y + 26 + i * 20);
  });
}

function drawHints(ctx, world) {
  const controlled = world.players.find((p) => p.id === world.controlledId);
  const x = ctx.canvas.width - 24;
  const y = 96;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 252, y - 8, 252, 118, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('YOU: ' + (controlled ? `No.${controlled.num} ${controlled.role}` : '—'), x - 240, y + 6);
  const frac = controlled ? clamp(controlled.stamina / 100, 0, 1) : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x - 240, y + 22, 228, 10);
  ctx.fillStyle = controlled ? staminaBarColor(controlled.stamina) : '#888888';
  ctx.fillRect(x - 240, y + 22, 228 * frac, 10);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  ctx.fillText(`STAMINA ${controlled ? describeStamina(controlled) : '—'}`, x - 240, y + 46);
  if (controlled.charging) {
    ctx.fillStyle = '#ff453a';
    ctx.fillRect(x - 240, y + 58, 228 * controlled.charge, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SHOT POWER ${Math.round(controlled.charge * 100)}%`, x - 240, y + 76);
  } else {
    ctx.fillStyle = '#cfcfcf';
    ctx.fillText('WASD move · SHIFT sprint · X pass', x - 240, y + 66);
    ctx.fillText('Hold Z shoot · SPACE switch · CLICK pass', x - 240, y + 84);
  }
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('PASS • PRESS • SHOOT — stamina decides.', x - 240, y + 102);
}

function drawBanner(ctx, world) {
  const cx = ctx.canvas.width / 2;
  const cy = 300;
  const alpha = clamp(world.bannerTimer, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.66)';
  roundRect(ctx, cx - 300, cy - 42, 600, 84, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(world.banner, cx, cy);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const cx = ctx.canvas.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('DERBY KILAT', cx, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('5 v 5  ·  120 seconds  ·  stamina is the currency', cx, 305);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfcfcf';
  ctx.fillText('KILAT (red, you) vs BADAI (blue) — pass to build FLOW, sprint to press,', cx, 360);
  ctx.fillText('shoot when FLOW is high. Tired legs miss. The crowd remembers goals.', cx, 388);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press ENTER to kick off', cx, 450);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / arrows move · SHIFT sprint · X pass · hold Z shoot · SPACE switch player · CLICK pass to a point · R restart', cx, 500);
  void world;
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const cx = ctx.canvas.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('FULL TIME', cx, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(`KILAT ${world.score.KILAT} — ${world.score.BADAI} BADAI`, cx, 350);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#cfcfcf';
  const winner = world.score.KILAT === world.score.BADAI ? 'A draw — the derby demands a rematch.' : (world.score.KILAT > world.score.BADAI ? 'KILAT take the derby!' : 'BADAI steal the derby.');
  ctx.fillText(winner, cx, 400);
  ctx.fillText(`Shots KILAT ${world.shotCount.KILAT} — ${world.shotCount.BADAI} BADAI · Passes KILAT ${world.passCount.KILAT} — ${world.passCount.BADAI} BADAI`, cx, 436);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press R to play again', cx, 490);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
