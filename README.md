# neon-breakout-arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nothingwin/neon-breakout-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nothingwin/neon-breakout-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**NEON BREAKOUT** — a neon brick-breaker built as a small modular engine, not a single file: **6 levels, 4 power-up drops (wide paddle, multi-ball, slow-mo, extra life), a combo → ×8 score-multiplier system with on-canvas event callouts, multi-hit and bomb bricks, a boss CORE brick with an HP bar on the final level, ball trails, particles, a synthesized soundtrack + SFX (no audio assets), and a persistent best score.**

## What's inside

| System | Detail |
|---|---|
| Levels | 6 named stages (First Contact → Break the Core), carved layouts, rising ball speed |
| Combo | Every broken brick extends the chain; every 10 chain = +1 multiplier, up to ×8, announced by a full-screen callout |
| Power-ups | Wide paddle (11 s), Multi-ball (up to 6 balls), Slow-mo, Extra life — dropped by broken bricks, caught on the paddle |
| Bricks | 1–3 HP shells with crack rendering, bomb bricks that wound their neighbours, and the level-6 CORE (26 HP, pulsing, HP bar) |
| Screens | Title with the full systems list, pause, game over with final score + run stats, victory card |
| Audio | Procedural Web Audio: per-event SFX (brick pitch climbs with your combo) and a 64-step bass/arp music sequencer. `M` mutes |
| Meta | Best score in `localStorage`, NEW BEST celebration on the game-over card |

## Layout

```
game/
  index.html      page shell + styles (landscape 1024×640 canvas)
  js/
    config.js     tuning, level table, drop kinds, scoring
    engine.js     state, physics, levels, combo, drops, boss
    render.js     world drawing: bricks, trails, particles
    ui.js         in-canvas HUD, callouts, title / pause / game-over / win
    audio.js      synth SFX + music sequencer
    scenes.js     staged screenshot scenes (?shot=1..4, seeded, deterministic)
    main.js       bootstrap, input, frame loop, screenshot mode
```

The four submission screenshots are real frames of the game, rendered from the staged scenes in `scenes.js` — peak multi-ball action, the multi-ball catch, the boss fight, and the game-over card. Open `game/index.html?shot=1` (…`2`, `3`, `4`) in a browser to see each one live.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Controls: ← → / mouse / touch to move · click or Space to launch · P pauses · M mutes · Enter starts/restarts.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pn530k17&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
