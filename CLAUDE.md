# Game: Top-Down Explorer
**Genre:** Top-down 2D / RPG-style
**Core mechanic:** Player walks around a tile-based world using arrow keys

## Features Implemented
- Tile map world with grass and stone ground tiles (two layers)
- Player character using `basic_character_spritesheet.png` (48×48, pixel art, scale ×2)
  - Walk animations: walk-down, walk-up, walk-left, walk-right (8 fps, looping)
  - Idle: stops on current direction frame when no key is pressed
  - Diagonal movement normalised to consistent speed
- Arrow key controls (↑ ↓ ← →)

## Key Implementation Details
- **Architecture:** Scene-as-data (manifest.json + scenes/world/main.json)
- **Player entity:** `player-main` in `public/scenes/world/main.json`, role `"player"`, depth 15
- **Asset:** `basic_character_spritesheet` in `manifest.json` with `spriteSheetConfig`, `fps`, and `animations`
- **GameScene.ts:** Retrieves player via `getEntityRegistry(this)?.byRole('player')[0]`; arrow key movement + animation in `update()` with delta-time and diagonal normalisation
- **Speed:** 160 px/s (constant `PLAYER_SPEED`)

## Changed This Turn
- Imported `basic_character_spritesheet.png` into the workspace (`uploaded/`)
- Added asset entry (with animations) to `manifest.json`
- Added `player-main` sprite entity to `world/main.json` at (640, 360), scale ×2, depth 15
- Updated `GameScene.ts` with cursor keys, player lookup, movement logic, and directional walk animations
