// Render script for the food apple.
// Draws centered at (0, 0) — the entity transform positions it in the scene.
// Only `foodColor` is editable; stem/leaf colours are fixed decoration.
import type { RenderScriptModule } from '@unboxy/phaser-sdk';

export interface AppleParams extends Record<string, unknown> {
  foodColor?: string;
}

export const defaultParams: AppleParams = {
  foodColor: '#ff3355',
};

function hex(s: string): number {
  return parseInt(s.replace(/^#/, ''), 16);
}

export const render: RenderScriptModule<AppleParams>['render'] = (g, params) => {
  g.clear();
  const color = hex(params.foodColor ?? '#ff3355');
  const r = 11; // CELL / 2 - 4 where CELL = 30

  // Outer glow rings
  g.fillStyle(color, 0.15);
  g.fillCircle(0, 0, r + 8);
  g.fillStyle(color, 0.30);
  g.fillCircle(0, 0, r + 4);

  // Main body
  g.fillStyle(color, 1);
  g.fillCircle(0, 0, r);

  // Shiny highlight
  g.fillStyle(0xffffff, 0.55);
  g.fillCircle(-Math.round(r * 0.32), -Math.round(r * 0.32), Math.round(r * 0.28));

  // Tiny stem
  g.lineStyle(2, 0x33bb55, 1);
  g.lineBetween(1, -r, 4, -r - 6);

  // Small leaf
  g.fillStyle(0x33bb55, 1);
  g.fillEllipse(5, -r - 5, 6, 4);
};
