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
export class GameScene extends Phaser.Scene {
  private sceneId!: string;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private playerSprite: Phaser.GameObjects.Sprite | null = null;

  private readonly PLAYER_SPEED = 160; // pixels per second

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

    // Set up keyboard input
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Grab the player sprite from the entity registry
    const playerObj = getEntityRegistry(this)?.byRole('player')[0];
    if (playerObj && playerObj instanceof Phaser.GameObjects.Sprite) {
      this.playerSprite = playerObj;
      // Start with idle facing-down frame
      this.playerSprite.setFrame(0);
    }
  }

  update(_time: number, delta: number): void {
    const player = this.playerSprite;
    if (!player || !this.cursors) return;

    const dt = delta / 1000;
    const speed = this.PLAYER_SPEED;

    let dx = 0;
    let dy = 0;

    if (this.cursors.left.isDown)       dx = -1;
    else if (this.cursors.right.isDown) dx =  1;

    if (this.cursors.up.isDown)         dy = -1;
    else if (this.cursors.down.isDown)  dy =  1;

    // Move
    player.x += dx * speed * dt;
    player.y += dy * speed * dt;

    // Play the correct directional animation, or stop when idle
    if (dx < 0) {
      player.play('walk-left', true);
    } else if (dx > 0) {
      player.play('walk-right', true);
    } else if (dy < 0) {
      player.play('walk-up', true);
    } else if (dy > 0) {
      player.play('walk-down', true);
    } else {
      player.stop();
    }
  }
}
