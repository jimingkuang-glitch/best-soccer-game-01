# best-soccer-game-01

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jimingkuang-glitch/best-soccer-game-01/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jimingkuang-glitch/best-soccer-game-01/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 2D soccer game. **Kickoff Valley** pits the Ember Foxes against the Azure
Herons in a 90-minute arcade match: build a move with passes, wear the defence down,
and finish it — or chase the ball and run your legs off. First to 3 goals wins, or the
team ahead at 90:00 takes the valley.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

---

## How to play

- **WASD / arrow keys** move your player (the one ringed in gold) · **Shift** sprints —
  sprinting drains stamina, standing still recovers it fastest
- **Space** passes to the teammate best placed in the direction you aim; the ball
  travels with a lift, so a good pass beats a chase
- **J** shoots at goal · **click the pitch** to pass there · **click inside the box**
  to shoot at that spot — pick a corner, the keeper reads a straight shot
- **K** lunges in for a tackle when defending · **Q** switches player
- **Enter** kicks off, and starts a rematch at full time
- Teammates spread into space off the ball and make runs in behind; the nearest
  defender presses your carrier while the second cuts the lane to goal. Keepers
  track the ball along their line and rush a close shot — a parried shot stays live.
- A goal sets the crowd jumping, fires confetti, and flashes the scoreboard; the
  side that conceded kicks off again.

## Files

- `game/index.html` — the page; opens in desktop Chrome, plays offline, no network requests.
- `game/src/config.js` — teams, pitch, tuning (speed, stamina, ball flight).
- `game/src/pitch.js` — pitch geometry: goals, boxes, formation spots, seeded random.
- `game/src/players.js` — players: movement, stamina, tackling, team AI, goalkeepers.
- `game/src/ball.js` — the ball: flight, bounce, trap, pass, shoot, keeper saves.
- `game/src/match.js` — the match: clock, score, kick-offs, goals, full time.
- `game/src/crowd.js` — the stands: fans, bounce, confetti.
- `game/src/render.js` — all canvas drawing: pitch, players, ball, HUD, banners.
- `game/src/sounds.js` — synthesised whistle, kick and cheer (WebAudio, no files).
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=kickoff|attack|shot|goal|fulltime`).
- `game/src/input.js` — keyboard and mouse input.
- `game/src/main.js` — boot and game loop.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — 4 renders of the game's own code in a browser (cover first).

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
