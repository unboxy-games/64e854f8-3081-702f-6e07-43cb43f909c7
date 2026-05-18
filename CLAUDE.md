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

## Key Implementation Details
- **GameScene.ts**: Full snake logic (no scene-as-data, all code-driven)
- **main.ts**: Exports `unboxyReady` promise for platform save API
- **Grid**: COLS=38, ROWS=20, CELL=30, GRID_X=70, GRID_Y=60
- **States**: 'start' | 'playing' | 'gameover'
- **Graphics layers**: bgGfx (depth 0), snakeGfx (depth 2), foodGfx (depth 3), particles (depth 4), popText (depth 5), overlays (depth 100)
- `tsconfig.json` updated to include `"types": ["vite/client"]` (fixes import.meta.glob typing)

## Controls
- **Arrow keys** or **WASD** to steer
- **SPACE** to restart after Game Over

## This Turn
- Built the complete Snake game from scratch (GameScene.ts, main.ts)
- Added all visuals, input handling, scoring, persistence, and overlays
