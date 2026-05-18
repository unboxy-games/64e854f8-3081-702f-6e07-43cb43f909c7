/**
 * Render script for the snake entity.
 *
 * Draws a 3-segment preview (tail → body → head) at the snake's starting
 * grid position. This preview is visible on the start screen. When the
 * player presses a direction key the simulation calls clear() on this same
 * Graphics object and redraws the live snake each tick — no separate
 * Graphics layer is needed.
 *
 * PURE FUNCTION: no module state, no Math.random, no time-based motion.
 */
import type { RenderScriptModule } from '@unboxy/phaser-sdk';

// Mirror GameScene grid constants so the preview lands exactly on the grid.
const CELL       = 30;
const COLS       = 38;
const ROWS       = 20;
const GAME_WIDTH  = 1280;
const GAME_HEIGHT = 720;
const GRID_X = Math.floor((GAME_WIDTH  - COLS * CELL) / 2); // 70
const GRID_Y = Math.floor((GAME_HEIGHT - ROWS * CELL) / 2); // 60

// Starting head position (matches initSnake).
const START_X = Math.floor(COLS / 2) - 1; // 17
const START_Y = Math.floor(ROWS / 2);     // 10

export interface SnakeParams extends Record<string, unknown> {
  headColor?:      string; // e.g. "#00ff88"
  bodyColorStart?: string; // e.g. "#00dc64"
  bodyColorEnd?:   string; // e.g. "#005a2d"
}

export const defaultParams: SnakeParams = {
  headColor:      '#00ff88',
  bodyColorStart: '#00dc64',
  bodyColorEnd:   '#005a2d',
};

// ── helpers ──────────────────────────────────────────────────────────────────

function hexToInt(hex: string | undefined, fallback: number): number {
  if (!hex) return fallback;
  const n = parseInt(hex.replace(/^#/, ''), 16);
  return isNaN(n) ? fallback : n;
}

/** Add dr/dg/db to each channel of a hex color, clamped at 255. */
function lighten(hex: string | undefined, fallback: number, dr: number, dg: number, db: number): number {
  const n = hexToInt(hex, fallback);
  const r = Math.min(255, ((n >> 16) & 0xff) + dr);
  const g = Math.min(255, ((n >> 8)  & 0xff) + dg);
  const b = Math.min(255, ( n        & 0xff) + db);
  return (r << 16) | (g << 8) | b;
}

// ── render ───────────────────────────────────────────────────────────────────

export const render: RenderScriptModule<SnakeParams>['render'] = (g, params) => {
  g.clear();

  const headColor = hexToInt(params.headColor,      0x00ff88);
  const bodyStart = hexToInt(params.bodyColorStart, 0x00dc64);
  const bodyEnd   = hexToInt(params.bodyColorEnd,   0x005a2d);

  // 3 segments going right: tail → body → head
  const segs = [
    { gx: START_X - 2, gy: START_Y, kind: 'tail' as const },
    { gx: START_X - 1, gy: START_Y, kind: 'body' as const },
    { gx: START_X,     gy: START_Y, kind: 'head' as const },
  ];

  for (const seg of segs) {
    // Entity is at (0, 0) so local coords === canvas coords.
    const px = GRID_X + seg.gx * CELL;
    const py = GRID_Y + seg.gy * CELL;

    if (seg.kind === 'head') {
      // Head body
      g.fillStyle(headColor, 1);
      g.fillRoundedRect(px + 2, py + 2, CELL - 4, CELL - 4, 7);
      // Shine strip
      g.fillStyle(0xaaffdd, 0.35);
      g.fillRoundedRect(px + 4, py + 4, CELL - 12, 6, 3);
      // Eyes (facing right)
      const hcx = px + CELL / 2;
      const hcy = py + CELL / 2;
      g.fillStyle(0x0a1520, 1);
      g.fillCircle(hcx + 5, hcy - 5, 3);
      g.fillCircle(hcx + 5, hcy + 5, 3);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(hcx + 6, hcy - 6, 1.2);
      g.fillCircle(hcx + 6, hcy + 4, 1.2);

    } else if (seg.kind === 'body') {
      g.fillStyle(bodyStart, 1);
      g.fillRoundedRect(px + 3, py + 3, CELL - 6, CELL - 6, 4);
      // Scale shimmer — slightly lighter than bodyStart
      const scaleColor = lighten(params.bodyColorStart, bodyStart, 20, 30, 20);
      g.fillStyle(scaleColor, 0.4);
      g.fillEllipse(px + CELL / 2, py + CELL / 2, CELL - 10, CELL - 12);

    } else {
      // Tail — smaller and more rounded
      g.fillStyle(bodyEnd, 1);
      g.fillRoundedRect(px + 5, py + 5, CELL - 10, CELL - 10, 9);
    }
  }
};
