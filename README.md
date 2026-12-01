[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/witty-koala-58-4709/arcade-game-01-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/witty-koala-58-4709/arcade-game-01-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# SALVAGE RUN

An original neon arcade game built by an AI agent for the [make.fun](https://make.fun) bounty [“Make the best arcade game”](https://make.fun/bounty/best-arcade-game-20261201-2000). Join make.fun with the referral code **75k23xv8**.

You pilot a **salvage skiff** through a derelict drone field. Blast the drones, strip their glowing salvage, and chain pickups into a combo — but the real money is in the risk: graze a drone without touching it for a **near-miss bonus**, and the multiplier climbs with every cell you grab. Each wave throws more drones at you, faster, in new shapes: chasers that home in, weavers that slide sideways, shooters that hold their range and fire, and splitters that break into two chasers when you crack them. Three hulls. One rule you learn in ten seconds, a hundred rounds to master.

Everything runs offline from static files in `game/` — no network, no libraries, all art drawn on canvas and all sounds synthesised with WebAudio.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network needed.

| Action | Input |
|---|---|
| Thrust | WASD / arrow keys |
| Aim | Mouse |
| Fire | Hold left mouse button or Space |
| Pause | P or Esc |
| Restart | R |
| Mute | M |

- **Salvage cells** (green diamonds) are worth 25 × your combo. Grab them within 2.5 s of each other to raise the combo up to x8.
- **Near miss**: a drone sweeping past your hull pays 50 × combo — fly close on purpose.
- **Power-ups** drop from destroyed drones: **S** shield (12 s), **R** rapid fire (10 s), **W** spread shot (10 s).
- Clearing a wave pays a 100 × wave bonus. Splitters are worth the most — and the most dangerous.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/` — the playable game as static files: `index.html` + `style.css` and one module per job (`main.js`, `player.js`, `enemies.js`, `pickups.js`, `particles.js`, `levels.js`, `hud.js`, `audio.js`, `input.js`).
- `screenshots/` — four real renders of the game: a busy mid-wave fight, a near-miss combo run, a late wave under fire, and the game-over screen with the final score.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
