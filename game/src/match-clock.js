// Derby Kilat — match clock. One job: 120 seconds, goal freezes, full-time whistle.
import { addLog, matchMinute, resetKickoff } from './world.js';
import { goalBurst } from './crowd-reaction.js';

export function updateClock(world, dt) {
  if (world.phase === 'play') {
    world.clock -= dt;
    if (world.clock <= 0) {
      world.clock = 0;
      world.phase = 'end';
      world.phaseTimer = 0;
      world.banner = world.score.KILAT === world.score.BADAI ? 'FULL TIME — DRAW!' : 'FULL TIME!';
      world.bannerTimer = 4;
      addLog(world, `FULL TIME — KILAT ${world.score.KILAT} - ${world.score.BADAI} BADAI. Press R to play again.`);
    }
  } else if (world.phase === 'goal') {
    world.phaseTimer += dt;
    if (world.phaseTimer >= 2.5) {
      resetKickoff(world, world.goalScorer === 'KILAT' ? 'BADAI' : 'KILAT');
    }
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
}

export function onGoal(world, scoringTeam) {
  world.score[scoringTeam] += 1;
  world.goalScorer = scoringTeam;
  world.phase = 'goal';
  world.phaseTimer = 0;
  goalBurst(world, scoringTeam);
  addLog(world, `${matchMinute(world)}' GOOOL! ${scoringTeam} scores! KILAT ${world.score.KILAT} - ${world.score.BADAI} BADAI`);
}
