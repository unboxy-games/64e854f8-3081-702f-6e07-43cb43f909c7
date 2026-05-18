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
### `apple` (id: "apple", role: "apple") — in world/main.json
- **kind**: code-rendered — render script: `src/visuals/apple.ts`
- **transform**: (835, 225) — preview position on grid cell (25, 5)
- **visual.params**: foodColor — drives render script preview
- **properties**: foodColor — read by GameScene at startup into `this.foodColor`
- The render script draws the apple centered at (0,0) for the editor preview.
  During gameplay `redrawFood()` inherits the same Graphics object and uses
  entity-relative coords (`GRID_X + food.x*CELL + CELL/2 - foodGfx.x`).
- **Editable knobs**: food colour (also affects eat-effect particle burst)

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
  - `getEntityRegistry(this).byRole('apple')[0]` → `this.foodGfx` + `this.foodColor`
  - `this.headColor`, `this.bodyStart`, `this.bodyEnd` instance vars (from snake entity properties)
  - `this.foodColor` instance var (from apple entity properties; fallback 0xff3355)
  - `redrawSnake()` uses **entity-relative coords**: `GRID_X + seg.x*CELL - this.snakeGfx.x`
  - `redrawFood()` uses **entity-relative coords**: `GRID_X + food.x*CELL + CELL/2 - this.foodGfx.x`
    (fallback path at 0,0 is a no-op so game still works if entities are missing)
  - `eatEffect()` uses `this.foodColor` as the primary particle colour
- **src/visuals/snake.ts**: Render script uses same entity-relative formula (subtract ENTITY_X/Y)
- **src/visuals/apple.ts**: Render script draws apple centered at (0,0); params: foodColor
- **main.ts**: Exports `unboxyReady` promise for platform save API
- **Grid**: COLS=38, ROWS=20, CELL=30, GRID_X=70, GRID_Y=60
- **States**: 'start' | 'playing' | 'gameover'
- **Graphics layers**: bgGfx (depth 0), snakeGfx/entity (depth 2), foodGfx (depth 3), particles (depth 4), popText (depth 5), overlays (depth 100)
- `tsconfig.json` includes `"types": ["vite/client"]`

## Controls
- **Arrow keys** or **WASD** to steer
- **SPACE** to restart after Game Over

## This Turn
- Made the apple/food editable: added "apple" scene entity to world/main.json
- Created src/visuals/apple.ts render script (draws glow + body + highlight + stem + leaf at origin)
- Wired GameScene to read foodColor from the apple entity's properties
- redrawFood() now uses entity-relative coords (subtracts foodGfx.x/y), same pattern as redrawSnake()
- eatEffect() uses this.foodColor as the primary particle colour
- Removed FOOD_COLOR module-level constant (single source of truth is now the entity)
