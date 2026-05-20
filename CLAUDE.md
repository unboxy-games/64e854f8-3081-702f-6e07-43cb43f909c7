# Game Overview

**Title**: Unboxy Game  
**Genre**: Top-down / tilemap exploration (WIP / test)  
**Core mechanic**: Player moves around a tile-based world with arrow keys; arcade physics collides against solid tilemap tiles.

---

## Features Implemented

- **Tilemap scene**: `tilemap-mpdd2xgb-8e5h` in `world/main.json`, using `grass_tile_layers` (Ground layer) and `soil_ground_tiles` (Stone layer). Tile index 14 in `soil_ground_tiles` is marked `solid: true`.
- **Red player rectangle**: 32×32 primitive entity (`player-entity`) at scene centre (640, 360), role = `"player"`, with a `physics` block so `loadWorldScene` gives it an Arcade body automatically.
- **Tilemap collider**: `addTilemapCollider(this, 'tilemap-mpdd2xgb-8e5h', this.player)` wires collision between the player body and every solid tile in the tilemap.
- **Arrow-key movement**: `update()` reads `CursorKeys` and calls `body.setVelocity(±300, ±300)`.

---

## Key Implementation Details

| File | Role |
|---|---|
| `public/scenes/world/main.json` | Scene data: player entity + tilemap entity |
| `src/scenes/GameScene.ts` | `create()` loads scene, looks up player by role, wires collider + cursor keys; `update()` drives velocity |

### Entity IDs
- Player: `player-entity`
- Tilemap: `tilemap-mpdd2xgb-8e5h`

### Controls
- Arrow keys → move player at 300 px/s

---

## This Turn

- Added 32×32 red primitive rectangle entity (`player-entity`, role `player`, physics body) to `world/main.json`.
- Imported `addTilemapCollider` in `GameScene.ts`.
- Wired `addTilemapCollider(this, 'tilemap-mpdd2xgb-8e5h', this.player)` after scene load.
- Added `CursorKeys` input and velocity-based movement in `update()`.
