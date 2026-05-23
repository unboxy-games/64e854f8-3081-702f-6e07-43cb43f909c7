import Phaser from 'phaser';
import { loadWorldScene, getEntityRegistry } from '@unboxy/phaser-sdk';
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
const PLAYER_SPEED = 160; // pixels per second

export class GameScene extends Phaser.Scene {
  private sceneId!: string;
  private player?: Phaser.GameObjects.Sprite;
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

    // Set up keyboard cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Grab the player sprite from the entity registry
    const registry = getEntityRegistry(this);
    this.player = registry?.byRole('player')[0] as Phaser.GameObjects.Sprite | undefined;

    // Start facing down (idle frame 0)
    if (this.player) {
      this.player.setFrame(0);
    }
  }

  update(_time: number, delta: number): void {
    if (!this.player || !this.cursors) return;

    const dt = delta / 1000;
    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown)  { vx = -PLAYER_SPEED; }
    else if (this.cursors.right.isDown) { vx = PLAYER_SPEED; }
    if (this.cursors.up.isDown)    { vy = -PLAYER_SPEED; }
    else if (this.cursors.down.isDown)  { vy = PLAYER_SPEED; }

    // Diagonal normalisation
    if (vx !== 0 && vy !== 0) {
      const norm = 1 / Math.SQRT2;
      vx *= norm;
      vy *= norm;
    }

    this.player.x += vx * dt;
    this.player.y += vy * dt;

    // Play walk animation matching movement direction; stop when idle
    if (vx < 0) {
      this.player.play('walk-left', true);
    } else if (vx > 0) {
      this.player.play('walk-right', true);
    } else if (vy < 0) {
      this.player.play('walk-up', true);
    } else if (vy > 0) {
      this.player.play('walk-down', true);
    } else {
      // Idle — stop on current direction's first frame
      this.player.anims.stop();
    }
  }
}
