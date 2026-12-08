// Derby Kilat — game loop. One job: wire input, physics, AI, clock, render, and phases.
import { BASE_SPEED, GOAL, MATCH_LEN, PITCH, SPRINT_SPEED } from './config.js';
import { createWorld, addLog, matchMinute, resetKickoff } from './world.js';
import { attachInput, createInput, moveVector } from './input.js';
import { updateStamina } from './stamina-system.js';
import { doPass, findPassTarget, resolveBallContact } from './passing-shape.js';
import { chargeStep, releaseShot, resolveGoalLine } from './shooting.js';
import { updateAI } from './opponent-ai.js';
import { updateCrowd } from './crowd-reaction.js';
import { onGoal, updateClock } from './match-clock.js';
import { drawPitch } from './render-pitch.js';
import { drawPlayers } from './render-players.js';
import { drawHUD } from './render-hud.js';
import { playCheer, playKick, playPass, playWhistle, unlockAudio } from './sound.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
attachInput(input, canvas);
const url = new URLSearchParams(window.location.search);
const seed = Number(url.get('seed') || '1');
const world = createWorld(seed);
world.phase = url.get('shot') ? 'play' : 'title';
if (url.get('shot')) world.clock = MATCH_LEN;
window.__world = world;
window.__input = input;

let last = performance.now();
let shotFired = false;

function controlled() {
  return world.players.find((p) => p.id === world.controlledId);
}

function step(dt) {
  if (world.staged) return; // staged shot: the frame is frozen exactly as shots.js built it
  if (world.phase === 'title') {
    if (input.startFresh) {
      input.startFresh = false;
      world.phase = 'play';
      world.clock = MATCH_LEN;
      resetKickoff(world, 'BADAI');
      addLog(world, "Kick off! KILAT vs BADAI — 120 seconds.");
      playWhistle(false);
      unlockAudio();
    }
    return;
  }
  if (world.phase === 'end') {
    if (input.restartFresh) {
      input.restartFresh = false;
      restartMatch();
    }
    return;
  }
  updateClock(world, dt);
  if (world.phase !== 'play') {
    updateCrowd(world, dt);
    return;
  }
  updateStamina(world, dt);
  chargeStep(world, dt);
  updatePlayer(world, dt);
  updateAI(world, dt);
  updateBall(world, dt);
  updateCrowd(world, dt);
  // Goal line check: save, goal, or bounce back in.
  const line = resolveGoalLine(world);
  if (line === 'goal') {
    const scorer = world.ball.x < PITCH.x ? 'BADAI' : 'KILAT';
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.shot = false;
    onGoal(world, scorer);
    playCheer();
    playWhistle(false);
  } else if (line === 'save') {
    playKick();
  }
}

function updatePlayer(world, dt) {
  const p = controlled();
  if (!p) return;
  const mv = moveVector(input);
  const wantSprint = (input.override?.sprint ?? input.sprint) && (mv.x !== 0 || mv.y !== 0) && p.stamina > 0;
  p.sprinting = wantSprint;
  const speed = wantSprint ? SPRINT_SPEED : BASE_SPEED;
  p.x = clamp(p.x + mv.x * speed * dt, PITCH.x + 16, PITCH.x + PITCH.w - 16);
  p.y = clamp(p.y + mv.y * speed * dt, PITCH.y + 16, PITCH.y + PITCH.h - 16);
  if (mv.x !== 0 || mv.y !== 0) p.face = Math.atan2(mv.y, mv.x);
  p.vx = mv.x * speed;
  p.vy = mv.y * speed;
  // Pass: X, or a mouse click toward a point.
  const passPressed = input.passFresh || input.clickFresh;
  if (passPressed && p.hasBall) {
    const target = input.clickFresh && input.clickX !== null
      ? findPassTarget(world, p, input.clickX, input.clickY)
      : findPassTarget(world, p, p.x + Math.cos(p.face) * 200, p.y + Math.sin(p.face) * 200);
    if (target && doPass(world, p, target)) playPass();
  }
  input.passFresh = false;
  input.clickFresh = false;
  // Shoot: hold Z to charge, release to shoot.
  if (!p.hasBall && p.charging) {
    // Lost the ball mid-charge: the charge dies with the possession, not the shot.
    p.charging = false;
    p.charge = 0;
  }
  if (input.shoot && p.hasBall && !p.charging) {
    p.charging = true;
    p.charge = 0;
  }
  if (input.shootReleased && p.charging && p.hasBall) {
    if (releaseShot(world, p)) playKick();
  }
  input.shootReleased = false;
  // Switch player: SPACE picks the KILAT outfielder nearest the ball.
  if (input.switchFresh) {
    input.switchFresh = false;
    const mates = world.players.filter((q) => q.team === 'KILAT' && q.role !== 'GK');
    mates.sort((a, b) => dist(a.x, a.y, world.ball.x, world.ball.y) - dist(b.x, b.y, world.ball.x, world.ball.y));
    if (mates[0] && mates[0].id !== world.controlledId) world.controlledId = mates[0].id;
  }
  // Carry the ball with the owner.
  if (p.hasBall) {
    world.ball.x = p.x + Math.cos(p.face) * 20;
    world.ball.y = p.y + Math.sin(p.face) * 20;
    world.ball.vx = 0;
    world.ball.vy = 0;
  }
}

function updateBall(world, dt) {
  const b = world.ball;
  if (b.owner) {
    const owner = b.owner;
    b.x = owner.x + Math.cos(owner.face) * 20;
    b.y = owner.y + Math.sin(owner.face) * 20;
    b.vx = 0;
    b.vy = 0;
    return;
  }
  // Loose ball: friction, walls, goal-line handled by the caller.
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(0.35, dt);
  b.vy *= Math.pow(0.35, dt);
  if (Math.hypot(b.vx, b.vy) < 12) {
    b.vx = 0;
    b.vy = 0;
  }
  // Ball rise: gravity pulls the shot back down.
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 900 * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
    }
  }
  // Top and bottom walls bounce; goals handled at the lines.
  if (b.y < PITCH.y + 6) {
    b.y = PITCH.y + 6;
    b.vy = Math.abs(b.vy) * 0.5;
  }
  if (b.y > PITCH.y + PITCH.h - 6) {
    b.y = PITCH.y + PITCH.h - 6;
    b.vy = -Math.abs(b.vy) * 0.5;
  }
  // Trail for the ball at speed.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 240) {
    world.trail.push({ x: b.x, y: b.y });
    if (world.trail.length > 14) world.trail.shift();
  } else if (world.trail.length > 0) {
    world.trail.shift();
  }
  resolveBallContact(world);
}

function restartMatch() {
  const fresh = createWorld(seed);
  world.phase = 'play';
  world.phaseTimer = 0;
  world.clock = MATCH_LEN;
  world.score = { KILAT: 0, BADAI: 0 };
  world.flow = 0;
  world.crowd = 35;
  world.banner = '';
  world.bannerTimer = 0;
  for (const p of world.players) {
    p.charge = 0;
    p.charging = false;
  }
  world.log = [...fresh.log];
  world.particles = [];
  world.trail = [];
  world.shotCount = { KILAT: 0, BADAI: 0 };
  world.passCount = { KILAT: 0, BADAI: 0 };
  world.players = fresh.players;
  world.ball = fresh.ball;
  world.controlledId = 'KILAT-3';
  resetKickoff(world, 'BADAI');
  addLog(world, "Kick off! KILAT vs BADAI — 120 seconds.");
  playWhistle(false);
}

function render() {
  drawPitch(ctx, world);
  drawPlayers(ctx, world);
  drawHUD(ctx, world);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render();
  if (window.__shotReadyPending) {
    window.__shotReadyPending -= 1;
    if (window.__shotReadyPending <= 0) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Staging hook: shots.js drives a fixed-seed autopilot, then marks the frame ready.
import('./shots.js').then((shots) => {
  if (url.get('shot')) {
    shots.stageShot(world, input, url.get('shot'));
    window.__shotReadyPending = 2;
    shotFired = true;
  }
  void shotFired;
  requestAnimationFrame(frame);
}).catch(() => {
  requestAnimationFrame(frame);
});

export { world, input };
