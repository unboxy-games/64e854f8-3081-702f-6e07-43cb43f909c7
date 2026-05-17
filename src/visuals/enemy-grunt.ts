import type { RenderScriptModule } from '@unboxy/phaser-sdk';

export interface EnemyGruntParams extends Record<string, unknown> {
  color?: string;
  eyeColor?: string;
}

export const defaultParams: EnemyGruntParams = {
  color: '#44ee55',
  eyeColor: '#ffff44',
};

function hex(s: string): number {
  return parseInt(s.replace(/^#/, ''), 16);
}

export const render: RenderScriptModule<EnemyGruntParams>['render'] = (g, params) => {
  g.clear();
  const body = hex(params.color    ?? '#44ee55');
  const eye  = hex(params.eyeColor ?? '#ffff44');
  const dark = hex('#1a4422');
  const mid  = hex('#33cc44');

  // ── Leg claws (bottom) ───────────────────────────────────────
  g.fillStyle(body, 0.9);
  g.fillTriangle(-29, 10, -18, 10, -26, 25);
  g.fillTriangle(-17, 13, -8,  13, -13, 25);
  g.fillTriangle(8,   13,  17, 13,  13, 25);
  g.fillTriangle(18,  10,  29, 10,  26, 25);

  // ── Body blob ────────────────────────────────────────────────
  g.fillStyle(dark, 1);
  g.fillEllipse(0, 5, 52, 36);
  g.fillStyle(body, 1);
  g.fillEllipse(0, 4, 47, 31);

  // ── Top dome ─────────────────────────────────────────────────
  g.fillStyle(mid, 1);
  g.fillEllipse(0, -10, 36, 26);
  g.fillStyle(hex('#66ff77'), 0.6);
  g.fillEllipse(-5, -14, 18, 12);

  // ── Antennae ─────────────────────────────────────────────────
  g.lineStyle(2.5, body, 1);
  g.lineBetween(-9, -21, -13, -31);
  g.lineBetween(9,  -21,  13, -31);
  g.fillStyle(hex('#ffff00'), 1);
  g.fillCircle(-13, -33, 4);
  g.fillCircle(13,  -33, 4);

  // ── Eye sockets ──────────────────────────────────────────────
  g.fillStyle(dark, 1);
  g.fillEllipse(-12, -7, 17, 13);
  g.fillEllipse(12,  -7, 17, 13);
  g.fillStyle(eye, 1);
  g.fillCircle(-12, -7, 7);
  g.fillCircle(12,  -7, 7);
  g.fillStyle(0x000000, 1);
  g.fillCircle(-10, -7, 3);
  g.fillCircle(13,  -7, 3);
  // highlight
  g.fillStyle(0xffffff, 0.7);
  g.fillCircle(-13, -9, 2);
  g.fillCircle(10,  -9, 2);

  // ── Mouth ────────────────────────────────────────────────────
  g.lineStyle(2.5, dark, 0.9);
  g.lineBetween(-9, 7, 9, 7);
  g.fillStyle(dark, 0.5);
  g.fillEllipse(0, 7, 16, 5);

  // ── Outline ──────────────────────────────────────────────────
  g.lineStyle(2, hex('#00cc22'), 0.6);
  g.strokeEllipse(0, 4, 47, 31);
};
