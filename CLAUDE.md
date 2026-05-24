# Game: Unnamed Top-Down World
**Genre:** Top-down exploration  
**Core Mechanic:** Player character moves around a tiled grass world using arrow keys

## Features Implemented
- Tiled grass-and-soil map loaded from scene data (world/main.json)
- Player character using `basic_character_spritesheet.png` (48×48 pixel art, scale ×2)
  - 4-directional walk animations: walk-down, walk-up, walk-left, walk-right
  - Arrow keys move the character at 160 px/s (velocity-based, Arcade physics)
  - Sprite freezes on last frame when idle (no looping idle animation)
- Camera follows the player
- **Grass boundary collision**: player is blocked by the grass edges and cannot leave the grass area
  - All 46 boundary tile indices (all Wang tiles except interior tile 12) marked `solid: true`
  - Player physics body uses vision-authored hitbox metadata (foot-area rect via `applyAssetHitbox`)
  - `addTilemapCollider` wires player ↔ tilemap layer collision automatically

## Key Implementation Details
- **Architecture:** Scene-as-data (manifest.json + world/main.json)
- **GameScene.ts:** Holds `cursors` (CursorKeys) and `playerSprite` reference; physics body + tilemap collider wired in `create()`; velocity-based movement + animation switching in `update()`
- **Player entity id:** `"player"` (role: `"player"`) in world/main.json
- **Asset entry:** `basic_character_spritesheet` in manifest.json with `spriteSheetConfig: {frameWidth:48, frameHeight:48}`, fps:8, 4 animations, `hitbox` and `depthAnchor` metadata
- **Tilemap entity id:** `"tilemap-mpj3p14j-309w"` — boundary tiles have `solid:true` in `tileset.tiles`

## Changed This Turn
- Added `solid: true` to all 46 boundary tile indices in `grass_tiles_v2.tileset.tiles`
- Switched player movement from direct x/y mutation to velocity-based (`body.setVelocity`)
- Added Arcade physics body to player using `applyAssetHitbox` (vision-authored foot rect)
- Called `addTilemapCollider` to wire player vs grass tilemap collision
