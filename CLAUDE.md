# Game: Unnamed Top-Down World
**Genre:** Top-down exploration  
**Core Mechanic:** Player character moves around a tiled grass world using arrow keys

## Features Implemented
- Tiled grass-and-soil map loaded from scene data (world/main.json)
- Player character using `basic_character_spritesheet.png` (48×48 pixel art, scale ×2)
  - 4-directional walk animations: walk-down, walk-up, walk-left, walk-right
  - Arrow keys move the character at 160 px/s
  - Sprite freezes on last frame when idle (no looping idle animation)
- Camera follows the player

## Key Implementation Details
- **Architecture:** Scene-as-data (manifest.json + world/main.json)
- **GameScene.ts:** Holds `cursors` (CursorKeys) and `playerSprite` reference; movement + animation switching in `update()`
- **Player entity id:** `"player"` (role: `"player"`) in world/main.json
- **Asset entry:** `basic_character_spritesheet` in manifest.json with `spriteSheetConfig: {frameWidth:48, frameHeight:48}`, fps:8, and 4 animations

## Changed This Turn
- Added `basic_character_spritesheet` asset to manifest.json (spritesheet, 4 walk anims)
- Added player sprite entity to world/main.json (scale ×2, depth 20, starts at 500,360)
- Set camera follow to `"player"` in world/main.json
- Wired arrow key movement and directional animation playback in GameScene.ts
