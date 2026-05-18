# Snake Game

## Game Overview
- **Title**: Snake (贪食蛇)
- **Genre**: Classic arcade
- **Core mechanic**: Guide a growing snake around a grid to eat food; avoid walls and your own body

## Features Implemented
- Classic snake movement on a 38×20 tile grid (CELL_SIZE = 30px)
- Arrow keys + WASD controls
- Direction queue (up to 2 buffered inputs) for smooth 180° protection
- Food spawning (never on snake body)
- Snake grows by 1 segment per food eaten (+10 score)
- Speed increases every 50 points (max speed: ~60ms/step)
- Start screen overlay with control hints
- Game Over screen with score + best score + SPACE-to-restart
- High score persistence via `unboxy.saves` (key: `highScore`)
- Visual: dark gradient background, neon green grid border + corner accents
- Snake: gradient-colored body (lime → dark green), rounded segments, scale pattern, eyes on head
- Food: glowing red circle with highlight + stem + leaf
- Particle burst + floating "+10" text on food pickup
- One-shot camera flash red on death
- HUD: SCORE / BEST / LEVEL texts

## Scene-as-data Foundation
- `public/scenes/manifest.json` — id: "snake-game", title: "Snake", initialScene: "main"
- `public/scenes/world/main.json` — world 1280×720, bg #0d1b2a, camera unbounded, entities: []
- `public/scenes/hud/game-hud.json` — empty HUD entity list (HUD drawn in GameScene code)
- `GameScene.create()` calls `await loadWorldScene(this, this.sceneId)` — wires data plumbing
- **Why entities: []**: All game visuals (snake, food, background) are procedurally rendered via
  the Graphics API. The snake is a simulation (positions computed each tick); food spawns randomly;
  the background is a multi-step programmatic drawing. No fixed-position sprites to author.
  Adding a static decoration (e.g. a corner logo sprite) would go in world/main.json immediately.

## Key Implementation Details
- **GameScene.ts**: Full snake logic (no scene-as-data entities, all code-driven visuals)
- **main.ts**: Exports `unboxyReady` promise for platform save API
- **Grid**: COLS=38, ROWS=20, CELL=30, GRID_X=70, GRID_Y=60
- **States**: 'start' | 'playing' | 'gameover'
- **Graphics layers**: bgGfx (depth 0), snakeGfx (depth 2), foodGfx (depth 3), particles (depth 4), popText (depth 5), overlays (depth 100)
- `tsconfig.json` updated to include `"types": ["vite/client"]` (fixes import.meta.glob typing)

## Controls
- **Arrow keys** or **WASD** to steer
- **SPACE** to restart after Game Over

## This Turn
- Wired `loadWorldScene(this, this.sceneId)` into GameScene.create() — data foundation active
- Updated manifest.json: id → "snake-game", title → "Snake"
- Updated world/main.json: background colour matches game's dark navy base (#0d1b2a)
- entities: [] kept honest — no authored sprite positions exist in this procedural game
