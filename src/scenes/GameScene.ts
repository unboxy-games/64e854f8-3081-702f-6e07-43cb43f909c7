import Phaser from 'phaser';
import { loadWorldScene, getEntityRegistry, addTilemapCollider } from '@unboxy/phaser-sdk';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

/**
 * GameScene — generic loader for world scene files (`scenes/world/*.json`).
 *
 * Takes a `sceneId` via init data and asks the SDK to spawn its entities,
 * configure the camera, and register them. Behavior code lives in
 * `update()` and per-role helpers; it looks entities up via the entity
 * registry rather than holding direct references to objects created here.
 *
 * Example (the agent writes this kind of thing in update or pointer
 * handlers, NOT in create — entities come from the scene file now):
 *
 * ```ts
 * const player = getEntityRegistry(this)?.byRole('player')[0];
 * if (player && this.input.keyboard?.checkDown(this.cursors.up)) {
 *   (player as Phaser.GameObjects.Sprite).y -= 4;
 * }
 * ```
 */
const PLAYER_SPEED = 300;

export class GameScene extends Phaser.Scene {
  private sceneId!: string;
  private player!: Phaser.GameObjects.GameObject;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { sceneId: string }): void {
    this.sceneId = data.sceneId;
  }

  async create(): Promise<void> {
    const { sceneFile } = await loadWorldScene(this, this.sceneId);

    if (sceneFile.entities.length === 0) {
      this.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Describe your game\nin the chat!', {
          fontSize: '28px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5);
    }

    // Wire up player
    const registry = getEntityRegistry(this);
    const playerObj = registry?.byRole('player')[0];
    if (playerObj) {
      this.player = playerObj;
      // Wire tilemap collision
      addTilemapCollider(this, 'tilemap-mpdd2xgb-8e5h', this.player);
    }

    // Set up cursor keys
    this.cursors = this.input.keyboard!.createCursorKeys();

    // DEBUG: visualize all physics bodies (Phase C sub-tile collision diag)
    this.physics.world.createDebugGraphic();
  }

  update(_time: number, _delta: number): void {
    if (!this.player || !this.cursors) return;

    const body = (this.player as Phaser.GameObjects.GameObject & { body: Phaser.Physics.Arcade.Body }).body;
    if (!body) return;

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown) vx = -PLAYER_SPEED;
    else if (this.cursors.right.isDown) vx = PLAYER_SPEED;

    if (this.cursors.up.isDown) vy = -PLAYER_SPEED;
    else if (this.cursors.down.isDown) vy = PLAYER_SPEED;

    body.setVelocity(vx, vy);
  }
}
