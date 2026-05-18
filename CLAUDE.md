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
- `public/scenes/world/main.json` — world 1280×720, bg #0d1b2a, camera unbounded
- `public/scenes/hud/game-hud.json` — empty HUD entity list (HUD drawn in GameScene code)
- `GameScene.create()` calls `await loadWorldScene(this, this.sceneId)` — wires data plumbing

## Editable Entities
### `snake` (id: "snake", role: "snake") — in world/main.json
- **kind**: code-rendered — render script: `src/visuals/snake.ts`
- **transform**: (625, 375) — head centre in canvas pixels (grid cell 18,10)
- **visual.params**: headColor, bodyColorStart, bodyColorEnd — drive the render script preview
- **properties**: headColor, bodyColorStart, bodyColorEnd — read by GameScene at startup
- The render script draws a 3-segment preview visible on the start screen.
  When gameplay begins, `redrawSnake()` takes over the same Graphics object (clears + redraws each tick).
- **Editable knobs**: head colour, body gradient start colour, body gradient end colour

## Key Implementation Details
- **GameScene.ts**: Full snake logic
  - `getEntityRegistry(this).byRole('snake')[0]` → `this.snakeGfx` + color props
  - `this.headColor`, `this.bodyStart`, `this.bodyEnd` instance vars (from entity properties)
  - `redrawSnake()` uses **entity-relative coords**: `GRID_X + seg.x*CELL - this.snakeGfx.x`
    (snakeGfx.x=625, snakeGfx.y=375 when entity present; 0,0 in fallback — no-op)
- **src/visuals/snake.ts**: Render script uses same entity-relative formula (subtract ENTITY_X/Y)
- **main.ts**: Exports `unboxyReady` promise for platform save API
- **Grid**: COLS=38, ROWS=20, CELL=30, GRID_X=70, GRID_Y=60
- **States**: 'start' | 'playing' | 'gameover'
- **Graphics layers**: bgGfx (depth 0), snakeGfx/entity (depth 2), foodGfx (depth 3), particles (depth 4), popText (depth 5), overlays (depth 100)
- `tsconfig.json` includes `"types": ["vite/client"]`

## Controls
- **Arrow keys** or **WASD** to steer
- **SPACE** to restart after Game Over

## This Turn
- Fixed editor click hit-test: moved entity transform from (0,0) to (625,375) = head centre
- Rewrote render script to use entity-relative coords (subtract ENTITY_X/Y)
- Changed redrawSnake() to subtract this.snakeGfx.x/y from absolute grid coords
  (fallback path at 0,0 is a no-op so game still works if entity is missing)
