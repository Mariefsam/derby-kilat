# Derby Kilat — 5v5 soccer where stamina is the currency

![competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Mariefsam/derby-kilat/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Mariefsam/derby-kilat/reward.svg)

[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) — a complete,
original 5v5 soccer game that plays offline in a desktop browser from static files.

## The game

KILAT (red, you) vs BADAI (blue). 120 seconds, top-down 2D canvas, keyboard + mouse.

**The one decision, every few seconds:** spend stamina to sprint and press, or conserve it
to pass and shoot precisely — every sprint burns the stamina you need for the next shot.

- **Stamina:** sprinting (SHIFT) drains 22/s. Below 30%, shots lose 40% power and passes 25%
  speed. Jogging restores 8/s, resting off the ball 14/s.
- **Passing / FLOW:** pass (X, or CLICK a point) to the teammate best aligned with your aim.
  Each completed pass builds FLOW (max 5 pips); every pip adds +10% shot accuracy. An
  interception resets FLOW to zero — so shape the move instead of chasing the ball.
- **Shooting:** hold Z to charge, release to shoot. The shot rises (the ball climbs off its
  shadow), the keeper dives, and the crowd meter bursts on every goal, with confetti.
- **Match:** scoreboard (KILAT — BADAI) and clock up top, match log bottom-left, full-time
  screen with shots/passes, R to play again.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| SHIFT | Sprint (burns stamina) |
| X | Pass to the best-aligned teammate |
| CLICK | Pass toward that point |
| Hold Z, release | Charge and shoot |
| SPACE | Switch to the teammate nearest the ball |
| ENTER | Kick off |
| R | Restart after full time |

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun
library. Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Files

- `game/src/config.js` — pitch, teams, tuning
- `game/src/world.js` — game state and kickoff resets
- `game/src/stamina-system.js` — sprint drain, regen, low-stamina punishment
- `game/src/passing-shape.js` — pass targeting, traps, interceptions, FLOW
- `game/src/shooting.js` — charged shots, rising ball, keeper dives and saves
- `game/src/opponent-ai.js` — pressing, support runs, dribbling, tackles
- `game/src/crowd-reaction.js` — crowd meter, goal bursts, confetti
- `game/src/match-clock.js` — 120-second clock, goal freeze, full time
- `game/src/render-pitch.js`, `render-players.js`, `render-hud.js` — canvas drawing
- `game/src/sound.js` — WebAudio synth (kick, whistle, cheer), no audio files
- `game/src/shots.js` — staging hook: fixed-seed midgame scenes for the screenshots
- `game/src/input.js`, `random.js`, `main.js` — input, seeded RNG, game loop

Original work: own idea, art, sounds and names. No commercial game copied.
