import Phaser from 'phaser';
import { loadWorldScene, getEntityRegistry } from '@unboxy/phaser-sdk';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { unboxyReady } from '../main';

// ── Grid constants ───────────────────────────────────────────────────────────
const CELL = 30;
const COLS = 38;
const ROWS = 20;
const GRID_X = Math.floor((GAME_WIDTH - COLS * CELL) / 2);  // 70
const GRID_Y = Math.floor((GAME_HEIGHT - ROWS * CELL) / 2); // 60

// ── Types ────────────────────────────────────────────────────────────────────
type Dir = 'up' | 'down' | 'left' | 'right';
interface Pt { x: number; y: number }

const DELTA: Record<Dir, Pt> = {
  right: { x: 1, y: 0 },
  left:  { x: -1, y: 0 },
  up:    { x: 0, y: -1 },
  down:  { x: 0, y: 1 },
};
const OPPOSITE: Record<Dir, Dir> = {
  right: 'left', left: 'right', up: 'down', down: 'up',
};

function ptEq(a: Pt, b: Pt): boolean { return a.x === b.x && a.y === b.y; }

// ── Snake color defaults (also the fallback when entity properties are absent) ─
const HEAD_COLOR  = 0x00ff88;
const BODY_START  = { r: 0,   g: 220, b: 100 };
const BODY_END    = { r: 0,   g: 90,  b: 45  };

// ── Entity property types & helpers ──────────────────────────────────────────
interface SnakeColorProps {
  headColor?:      string;
  bodyColorStart?: string;
  bodyColorEnd?:   string;
}

function hexToNum(hex: string | undefined, fallback: number): number {
  if (!hex) return fallback;
  const n = parseInt(hex.replace(/^#/, ''), 16);
  return isNaN(n) ? fallback : n;
}

function hexToRGB(hex: string | undefined, fb: { r: number; g: number; b: number }) {
  if (!hex) return { ...fb };
  const n = parseInt(hex.replace(/^#/, ''), 16);
  if (isNaN(n)) return { ...fb };
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}
const BORDER_COLOR = 0x00cc66;
const GRID_LINE_COLOR = 0x1a3a4a;
const BG_COLOR_TL = 0x0d1b2a;
const BG_COLOR_BR = 0x112240;

export class GameScene extends Phaser.Scene {
  private sceneId!: string;

  // ── Snake state ─────────────────────────────────────────────────────────
  private snake: Pt[] = [];
  private dir: Dir = 'right';
  private pendingDirs: Dir[] = [];

  // ── Food ─────────────────────────────────────────────────────────────────
  private food: Pt = { x: 0, y: 0 };

  // ── Graphics layers ──────────────────────────────────────────────────────
  private bgGfx!: Phaser.GameObjects.Graphics;
  private snakeGfx!: Phaser.GameObjects.Graphics;
  private foodGfx!: Phaser.GameObjects.Graphics;

  // ── Snake visual params (read from entity properties; fallback to defaults) ─
  private headColor: number = HEAD_COLOR;
  private bodyStart: { r: number; g: number; b: number } = { ...BODY_START };
  private bodyEnd:   { r: number; g: number; b: number } = { ...BODY_END };

  // ── Food visual params (read from apple entity properties; fallback below) ─
  private foodColor: number = 0xff3355;

  // ── Timing ───────────────────────────────────────────────────────────────
  private moveTimer = 0;
  private moveInterval = 150;
  private readonly BASE_INTERVAL = 150;

  // ── Score ─────────────────────────────────────────────────────────────────
  private score = 0;
  private highScore = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private hiScoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;

  // ── Game state ────────────────────────────────────────────────────────────
  private state: 'start' | 'playing' | 'gameover' = 'start';
  private overlayContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { sceneId: string }): void {
    this.sceneId = data.sceneId ?? 'main';
    // Reset per-run state
    this.score = 0;
    this.moveTimer = 0;
    this.moveInterval = this.BASE_INTERVAL;
    this.pendingDirs = [];
    this.state = 'start';
  }

  async create(): Promise<void> {
    // Load world config + spawn the "snake" scene entity (render script draws
    // the 3-segment start-screen preview; we take its Graphics over for the
    // live simulation after the player starts).
    await loadWorldScene(this, this.sceneId);

    // ── Consume the snake entity from the registry ────────────────────────
    // The render script already drew the preview onto this Graphics object.
    // We inherit it as snakeGfx so both the preview (start screen) and the
    // simulation (playing state) share one Graphics layer.
    // Entity is at (0,0) so redrawSnake()'s absolute canvas coords work as-is.
    const registry = getEntityRegistry(this);
    const snakeEnt = registry?.byRole('snake')[0] as Phaser.GameObjects.Graphics | undefined;
    if (snakeEnt) {
      this.snakeGfx = snakeEnt;
      this.snakeGfx.setDepth(2);
      const props = (snakeEnt.getData('entityProperties') as SnakeColorProps | null) ?? {};
      this.headColor = hexToNum(props.headColor, HEAD_COLOR);
      this.bodyStart = hexToRGB(props.bodyColorStart, BODY_START);
      this.bodyEnd   = hexToRGB(props.bodyColorEnd,   BODY_END);
    } else {
      // Fallback: entity missing (older manifest), create Graphics manually.
      this.snakeGfx = this.add.graphics().setDepth(2);
    }

    // ── Consume the apple entity from the registry ────────────────────────
    const appleEnt = registry?.byRole('apple')[0] as Phaser.GameObjects.Graphics | undefined;
    if (appleEnt) {
      this.foodGfx = appleEnt;
      this.foodGfx.setDepth(3);
      const appleProps = (appleEnt.getData('entityProperties') as { foodColor?: string } | null) ?? {};
      this.foodColor = hexToNum(appleProps.foodColor, 0xff3355);
    } else {
      // Fallback: entity missing, create Graphics manually
      this.foodGfx = this.add.graphics().setDepth(3);
    }

    // Background + grid (static layer)
    this.bgGfx = this.add.graphics().setDepth(0);
    this.drawStaticBackground();

    // HUD
    this.createHUD();

    // Keyboard
    this.input.keyboard!.on('keydown', this.handleKey, this);

    // Load saved high score
    this.loadHighScore();

    // Show start screen
    this.showStartScreen();
  }

  // ── Static background ────────────────────────────────────────────────────
  private drawStaticBackground(): void {
    const g = this.bgGfx;

    // Full-canvas gradient
    g.fillGradientStyle(BG_COLOR_TL, BG_COLOR_TL, BG_COLOR_BR, BG_COLOR_BR, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle grid lines inside play area
    g.lineStyle(1, GRID_LINE_COLOR, 0.5);
    for (let c = 0; c <= COLS; c++) {
      const x = GRID_X + c * CELL;
      g.lineBetween(x, GRID_Y, x, GRID_Y + ROWS * CELL);
    }
    for (let r = 0; r <= ROWS; r++) {
      const y = GRID_Y + r * CELL;
      g.lineBetween(GRID_X, y, GRID_X + COLS * CELL, y);
    }

    // Glow border (multi-layer)
    const bx = GRID_X - 3;
    const by = GRID_Y - 3;
    const bw = COLS * CELL + 6;
    const bh = ROWS * CELL + 6;
    for (let i = 4; i >= 1; i--) {
      g.lineStyle(i * 3, BORDER_COLOR, 0.06 * i);
      g.strokeRoundedRect(bx - i * 2, by - i * 2, bw + i * 4, bh + i * 4, 6);
    }
    g.lineStyle(2, BORDER_COLOR, 0.9);
    g.strokeRoundedRect(bx, by, bw, bh, 4);

    // Corner accents
    const cornerLen = 18;
    g.lineStyle(3, 0x00ffaa, 1);
    const corners = [
      [bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh],
    ] as [number, number][];
    corners.forEach(([cx, cy]) => {
      const sx = cx === bx ? 1 : -1;
      const sy = cy === by ? 1 : -1;
      g.lineBetween(cx, cy, cx + sx * cornerLen, cy);
      g.lineBetween(cx, cy, cx, cy + sy * cornerLen);
    });
  }

  // ── HUD ──────────────────────────────────────────────────────────────────
  private createHUD(): void {
    const style = {
      fontFamily: '"Courier New", monospace',
      fontSize: '20px',
      color: '#44ffaa',
    };
    const hy = GRID_Y - 36;
    this.scoreText  = this.add.text(GRID_X, hy, 'SCORE  0', style).setDepth(10);
    this.hiScoreText = this.add.text(GRID_X + COLS * CELL, hy, 'BEST  0', style)
      .setOrigin(1, 0).setDepth(10);
    this.levelText  = this.add.text(GAME_WIDTH / 2, hy, 'LV 1', style)
      .setOrigin(0.5, 0).setDepth(10);
  }

  private updateHUD(): void {
    const level = Math.floor(this.score / 50) + 1;
    this.scoreText.setText(`SCORE  ${this.score}`);
    this.levelText.setText(`LV ${level}`);
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.hiScoreText.setText(`BEST  ${this.highScore}`);
      this.hiScoreText.setColor('#ffd700');
    }
    // One-shot scale pop on score text
    this.tweens.add({
      targets: this.scoreText,
      scaleX: 1.25, scaleY: 1.25,
      duration: 70,
      yoyo: true,
      ease: 'Sine.InOut',
    });
  }

  // ── Snake init ───────────────────────────────────────────────────────────
  private initSnake(): void {
    const cx = Math.floor(COLS / 2) - 1;
    const cy = Math.floor(ROWS / 2);
    this.snake = [
      { x: cx,     y: cy },
      { x: cx - 1, y: cy },
      { x: cx - 2, y: cy },
    ];
    this.dir = 'right';
    this.pendingDirs = [];
    this.score = 0;
    this.moveTimer = 0;
    this.moveInterval = this.BASE_INTERVAL;
    this.updateHUD();
    this.hiScoreText.setColor('#44ffaa');
    this.spawnFood();
  }

  // ── Food ─────────────────────────────────────────────────────────────────
  private spawnFood(): void {
    let p: Pt;
    do {
      p = {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS),
      };
    } while (this.snake.some(s => ptEq(s, p)));
    this.food = p;
    this.redrawFood();
  }

  private redrawFood(): void {
    const g = this.foodGfx;
    g.clear();
    // Entity-relative coords: foodGfx sits at the apple entity's canvas position.
    // Subtracting its x/y converts absolute grid coords to the local Graphics space.
    // When foodGfx is at (0,0) (fallback path) the subtraction is a no-op.
    const px = GRID_X + this.food.x * CELL + CELL / 2 - this.foodGfx.x;
    const py = GRID_Y + this.food.y * CELL + CELL / 2 - this.foodGfx.y;
    const r  = CELL / 2 - 4;

    // Outer glow rings
    g.fillStyle(this.foodColor, 0.15);
    g.fillCircle(px, py, r + 8);
    g.fillStyle(this.foodColor, 0.30);
    g.fillCircle(px, py, r + 4);

    // Main body
    g.fillStyle(this.foodColor, 1);
    g.fillCircle(px, py, r);

    // Shiny highlight
    g.fillStyle(0xffffff, 0.55);
    g.fillCircle(px - r * 0.32, py - r * 0.32, r * 0.28);

    // Tiny stem
    g.lineStyle(2, 0x33bb55, 1);
    g.lineBetween(px + 1, py - r, px + 4, py - r - 6);

    // Small leaf
    g.fillStyle(0x33bb55, 1);
    g.fillEllipse(px + 5, py - r - 5, 6, 4);
  }

  // ── Snake drawing ────────────────────────────────────────────────────────
  private redrawSnake(): void {
    const g = this.snakeGfx;
    g.clear();
    const len = this.snake.length;

    for (let i = len - 1; i >= 0; i--) {
      const seg = this.snake[i];
      // Entity-relative coords: snakeGfx sits at the head's starting canvas
      // position (625, 375). Subtracting its x/y converts absolute grid coords
      // to the local space the Graphics object draws in.
      // When snakeGfx is at (0,0) (fallback path) the subtraction is a no-op.
      const px  = GRID_X + seg.x * CELL - this.snakeGfx.x;
      const py  = GRID_Y + seg.y * CELL - this.snakeGfx.y;

      if (i === 0) {
        // ── Head ─────────────────────────────────────────────────────────
        g.fillStyle(this.headColor, 1);
        g.fillRoundedRect(px + 2, py + 2, CELL - 4, CELL - 4, 7);

        // Shine on head
        g.fillStyle(0xaaffdd, 0.35);
        g.fillRoundedRect(px + 4, py + 4, CELL - 12, 6, 3);

        // Eyes (positioned by direction)
        const hcx = px + CELL / 2;
        const hcy = py + CELL / 2;
        let e1x: number, e1y: number, e2x: number, e2y: number;
        const eo = 5; // eye offset from center
        if (this.dir === 'right') {
          e1x = hcx + 5; e1y = hcy - eo;
          e2x = hcx + 5; e2y = hcy + eo;
        } else if (this.dir === 'left') {
          e1x = hcx - 5; e1y = hcy - eo;
          e2x = hcx - 5; e2y = hcy + eo;
        } else if (this.dir === 'up') {
          e1x = hcx - eo; e1y = hcy - 5;
          e2x = hcx + eo; e2y = hcy - 5;
        } else {
          e1x = hcx - eo; e1y = hcy + 5;
          e2x = hcx + eo; e2y = hcy + 5;
        }
        g.fillStyle(0x0a1520, 1);
        g.fillCircle(e1x, e1y, 3);
        g.fillCircle(e2x, e2y, 3);
        g.fillStyle(0xffffff, 1);
        g.fillCircle(e1x + 1, e1y - 1, 1.2);
        g.fillCircle(e2x + 1, e2y - 1, 1.2);

      } else {
        // ── Body / Tail ───────────────────────────────────────────────────
        const t = i / Math.max(len - 1, 1);
        const r = Math.round(this.bodyStart.r + (this.bodyEnd.r - this.bodyStart.r) * t);
        const gg = Math.round(this.bodyStart.g + (this.bodyEnd.g - this.bodyStart.g) * t);
        const b  = Math.round(this.bodyStart.b + (this.bodyEnd.b - this.bodyStart.b) * t);
        const col = Phaser.Display.Color.GetColor(r, gg, b);

        const isTail = i === len - 1;
        const pad = isTail ? 5 : 3;
        const radius = isTail ? 9 : 4;

        g.fillStyle(col, 1);
        g.fillRoundedRect(px + pad, py + pad, CELL - pad * 2, CELL - pad * 2, radius);

        // Scale pattern on body
        if (!isTail && i % 2 === 0) {
          const scaleCol = Phaser.Display.Color.GetColor(
            Math.min(255, r + 20), Math.min(255, gg + 30), Math.min(255, b + 20)
          );
          g.fillStyle(scaleCol, 0.4);
          g.fillEllipse(px + CELL / 2, py + CELL / 2, CELL - 10, CELL - 12);
        }
      }
    }
  }

  // ── Game step ────────────────────────────────────────────────────────────
  private step(): void {
    // Dequeue next direction
    while (this.pendingDirs.length > 0) {
      const nd = this.pendingDirs.shift()!;
      if (nd !== OPPOSITE[this.dir]) {
        this.dir = nd;
        break;
      }
    }

    const head = this.snake[0];
    const d    = DELTA[this.dir];
    const next = { x: head.x + d.x, y: head.y + d.y };

    // Wall collision
    if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS) {
      this.triggerGameOver();
      return;
    }

    // Self collision (ignore tail — it moves away this tick)
    if (this.snake.slice(0, -1).some(s => ptEq(s, next))) {
      this.triggerGameOver();
      return;
    }

    const ateFood = ptEq(next, this.food);
    this.snake.unshift(next);
    if (!ateFood) {
      this.snake.pop();
    } else {
      this.score += 10;
      this.updateHUD();
      this.eatEffect();
      this.spawnFood();

      // Speed up every 50 pts
      const level = Math.floor(this.score / 50) + 1;
      this.moveInterval = Math.max(60, this.BASE_INTERVAL - (level - 1) * 12);
    }
  }

  // ── Eat particles ─────────────────────────────────────────────────────────
  private eatEffect(): void {
    const px = GRID_X + this.food.x * CELL + CELL / 2;
    const py = GRID_Y + this.food.y * CELL + CELL / 2;
    const colors = [this.foodColor, 0xff6633, 0xffcc00, 0xff88aa];

    for (let i = 0; i < 10; i++) {
      const dot = this.add.graphics().setDepth(4);
      const col = colors[i % colors.length];
      const sz  = Phaser.Math.Between(3, 6);
      dot.fillStyle(col);
      dot.fillCircle(0, 0, sz);
      dot.x = px;
      dot.y = py;
      const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.5;
      const dist  = Phaser.Math.Between(30, 90);
      this.tweens.add({
        targets: dot,
        x: px + Math.cos(angle) * dist,
        y: py + Math.sin(angle) * dist,
        alpha: 0,
        scaleX: 0.1, scaleY: 0.1,
        duration: Phaser.Math.Between(300, 500),
        ease: 'Quadratic.Out',
        onComplete: () => dot.destroy(),
      });
    }

    // Floating score pop
    const pop = this.add.text(px, py - 10, '+10', {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      color: '#ffee44',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(5);

    this.tweens.add({
      targets: pop,
      y: py - 55,
      alpha: 0,
      duration: 650,
      ease: 'Quadratic.Out',
      onComplete: () => pop.destroy(),
    });
  }

  // ── Game over ────────────────────────────────────────────────────────────
  private triggerGameOver(): void {
    this.state = 'gameover';
    this.saveHighScore();

    // Red camera flash
    this.cameras.main.flash(250, 200, 30, 30);

    this.time.delayedCall(350, () => this.showGameOverScreen());
  }

  // ── Overlays ─────────────────────────────────────────────────────────────
  private makeOverlayBG(
    g: Phaser.GameObjects.Graphics,
    w: number,
    h: number,
    borderCol: number
  ): void {
    g.fillStyle(0x060e18, 0.85);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(2, borderCol, 0.9);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  }

  private showStartScreen(): void {
    this.state = 'start';
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const c = this.add.container(cx, cy).setDepth(100);
    this.overlayContainer = c;

    const bg = this.add.graphics();
    this.makeOverlayBG(bg, 540, 300, BORDER_COLOR);
    c.add(bg);

    c.add(this.add.text(0, -100, 'SNAKE', {
      fontFamily: '"Courier New", monospace',
      fontSize: '72px',
      color: '#00ff88',
      stroke: '#003322',
      strokeThickness: 6,
    }).setOrigin(0.5));

    c.add(this.add.text(0, 5, 'Arrow Keys  or  W A S D', {
      fontFamily: '"Courier New", monospace',
      fontSize: '18px',
      color: '#667788',
    }).setOrigin(0.5));

    const startTxt = this.add.text(0, 58, 'Press any direction to start', {
      fontFamily: '"Courier New", monospace',
      fontSize: '22px',
      color: '#ffffff',
    }).setOrigin(0.5);
    c.add(startTxt);
    // One-shot fade-in only; blinking removed (static default is correct)
    this.tweens.add({ targets: c, alpha: 1, duration: 450, from: 0 });
  }

  private showGameOverScreen(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const c = this.add.container(cx, cy).setDepth(100);
    this.overlayContainer = c;

    const bg = this.add.graphics();
    this.makeOverlayBG(bg, 540, 320, 0xff3355);
    c.add(bg);

    c.add(this.add.text(0, -118, 'GAME OVER', {
      fontFamily: '"Courier New", monospace',
      fontSize: '52px',
      color: '#ff3355',
      stroke: '#330010',
      strokeThickness: 5,
    }).setOrigin(0.5));

    c.add(this.add.text(0, -30, `Score: ${this.score}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '32px',
      color: '#ffffff',
    }).setOrigin(0.5));

    c.add(this.add.text(0, 25, `Best: ${this.highScore}`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '24px',
      color: '#ffd700',
    }).setOrigin(0.5));

    const restart = this.add.text(0, 90, 'Press  SPACE  to restart', {
      fontFamily: '"Courier New", monospace',
      fontSize: '22px',
      color: '#aaffcc',
    }).setOrigin(0.5);
    c.add(restart);

    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 400 });
  }

  // ── Input ─────────────────────────────────────────────────────────────────
  private handleKey(event: KeyboardEvent): void {
    const dirMap: Record<string, Dir> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyW: 'up',    KeyS: 'down',      KeyA: 'left',      KeyD: 'right',
    };

    if (this.state === 'gameover' && event.code === 'Space') {
      this.restart();
      return;
    }

    const nd = dirMap[event.code];
    if (!nd) return;

    if (this.state === 'start') {
      this.overlayContainer?.destroy();
      this.overlayContainer = null;
      this.initSnake();
      this.state = 'playing';
    }

    if (this.state === 'playing') {
      const last = this.pendingDirs.length > 0
        ? this.pendingDirs[this.pendingDirs.length - 1]
        : this.dir;
      if (nd !== OPPOSITE[last] && nd !== last && this.pendingDirs.length < 2) {
        this.pendingDirs.push(nd);
      }
    }
  }

  private restart(): void {
    this.overlayContainer?.destroy();
    this.overlayContainer = null;
    this.hiScoreText.setColor('#44ffaa');
    this.initSnake();
    this.state = 'playing';
  }

  // ── Persistence ───────────────────────────────────────────────────────────
  private async loadHighScore(): Promise<void> {
    try {
      const unboxy = await unboxyReady;
      if (!unboxy) return;
      const val = await unboxy.saves.get<number>('highScore');
      if (typeof val === 'number' && val > 0) {
        this.highScore = val;
        this.hiScoreText?.setText(`BEST  ${this.highScore}`);
      }
    } catch {
      // Save failures never block gameplay
    }
  }

  private async saveHighScore(): Promise<void> {
    try {
      const unboxy = await unboxyReady;
      if (!unboxy) return;
      const best = Math.max(this.score, this.highScore);
      await unboxy.saves.set('highScore', best);
    } catch {
      // Save failures never block gameplay
    }
  }

  // ── Update loop ───────────────────────────────────────────────────────────
  update(_time: number, delta: number): void {
    if (this.state !== 'playing') return;

    this.moveTimer += delta;
    if (this.moveTimer >= this.moveInterval) {
      this.moveTimer -= this.moveInterval;
      this.step();
    }

    if (this.state === 'playing') {
      this.redrawSnake();
    }
  }
}
