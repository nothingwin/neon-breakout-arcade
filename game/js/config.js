'use strict';
/**
 * NEON BREAKOUT — central tuning & content tables.
 * Everything the other modules need to agree on lives here: playfield size,
 * brick geometry, the six level identities, drop kinds and score values.
 */

// Logical playfield. Landscape 16:10 — the size the screenshots are taken at.
export const W = 1024;
export const H = 640;

// HUD band across the top of the canvas (drawn in-canvas so it appears in
// screenshots): score left, level centre, lives + best right.
export const HUD_H = 56;

// Brick grid geometry.
export const COLS = 12;
export const BRICK_W = 74;
export const BRICK_H = 24;
export const BRICK_GAP = 8;
export const BRICK_OX = (W - (COLS * BRICK_W + (COLS - 1) * BRICK_GAP)) / 2;
export const BRICK_OY = 88;

// Paddle & ball.
export const PADDLE_W = 112;
export const PADDLE_H = 14;
export const PADDLE_Y = H - 42;
export const BALL_R = 8;
export const BALL_BASE_SPEED = 5.4;

// One colour per brick row, cycled.
export const ROW_COLORS = ['#ff5d7a', '#ff9f43', '#f7e353', '#3ddc84', '#39c2ff', '#b388ff', '#ff6ee7', '#4dffdb'];

// The six levels. `rows` is the brick depth; level 6 swaps the top rows for
// the boss CORE brick (see engine.buildLevel).
export const LEVELS = [
  { name: 'FIRST CONTACT', rows: 5 },
  { name: 'DOUBLE SHELL', rows: 6 },
  { name: 'CROSSFIRE', rows: 7 },
  { name: 'BOMB GARDEN', rows: 8 },
  { name: 'THE GAUNTLET', rows: 8 },
  { name: 'BREAK THE CORE', rows: 5, boss: true },
];
export const MAX_LEVEL = LEVELS.length;

// Boss CORE brick on the final level.
export const BOSS = { w: 320, h: 58, hp: 26 };

// Power-up drops. `label` is what the falling capsule shows.
export const DROP_KINDS = [
  { k: 'wide', label: 'W', color: '#3ddc84', callout: 'WIDE PADDLE!' },
  { k: 'multi', label: '×3', color: '#39c2ff', callout: 'MULTI-BALL!' },
  { k: 'slow', label: 'S', color: '#b388ff', callout: 'SLOW-MO!' },
  { k: 'life', label: '♥', color: '#ff5d7a', callout: 'EXTRA LIFE!' },
];
export const DROP_CHANCE = 0.16;
export const MAX_BALLS = 6;

// Scoring.
export const SCORE_HIT = 25;
export const SCORE_BREAK = 50;
export const SCORE_LEVEL_CLEAR = 250;
export const COMBO_PER_MULT = 10; // combo hits per +1 multiplier step
export const MAX_MULT = 8;

// localStorage key for the persistent best score.
export const BEST_KEY = 'neonBreakoutBestV2';
