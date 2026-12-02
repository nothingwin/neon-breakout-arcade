'use strict';
/**
 * NEON BREAKOUT — game engine: state, physics, levels, combo system.
 *
 * Preserves the original game's core (6 levels, 4 power-up drops, particles,
 * screen shake, synth SFX) and adds what the winner-pattern demands:
 *   - a combo → score-multiplier system with on-canvas callouts,
 *   - multi-hit and bomb bricks on later levels,
 *   - a boss CORE brick with its own HP bar on level 6,
 *   - ball trails, persistent best score (localStorage).
 *
 * Rendering lives in render.js / ui.js; this module never touches the canvas.
 */
import {
  W, H, COLS, BRICK_W, BRICK_H, BRICK_GAP, BRICK_OX, BRICK_OY,
  PADDLE_W, PADDLE_H, PADDLE_Y, BALL_R, BALL_BASE_SPEED, ROW_COLORS,
  LEVELS, MAX_LEVEL, BOSS, DROP_KINDS, DROP_CHANCE, MAX_BALLS,
  SCORE_HIT, SCORE_BREAK, SCORE_LEVEL_CLEAR, COMBO_PER_MULT, MAX_MULT, BEST_KEY,
} from './config.js';

export class Game {
  constructor(audio) {
    this.audio = audio;
    this.state = 'title'; // title | playing | paused | over | win
    this.time = 0;
    this.best = this.loadBest();
    this.newBest = false;
    this.paddle = { x: W / 2, w: PADDLE_W, curW: PADDLE_W, wideUntil: -1, speed: 11 };
    this.pointerX = null;
    this.keys = {};
    this.resetRun();
    this.buildLevel(1); // backdrop for the title screen
    this.state = 'title';
  }

  // ---- persistence ------------------------------------------------------
  loadBest() {
    try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  saveBest() {
    try { localStorage.setItem(BEST_KEY, String(this.best)); } catch (e) {}
  }

  // ---- run / level setup --------------------------------------------------
  resetRun() {
    this.score = 0; this.lives = 3; this.level = 1;
    this.combo = 0; this.mult = 1; this.maxCombo = 0; this.bricksBroken = 0;
    this.newBest = false;
    this.balls = []; this.drops = []; this.particles = []; this.floaters = [];
    this.callout = null; this.shake = 0; this.flash = 0; this.core = null;
  }

  resetGame() {
    this.resetRun();
    this.buildLevel(1);
  }

  makeBall(x, y, ang, spd) {
    return { x, y, r: BALL_R, dx: Math.cos(ang) * spd, dy: Math.sin(ang) * spd, stuck: false, trail: [] };
  }

  ballSpeed() { return BALL_BASE_SPEED + (this.level - 1) * 0.35; }

  resetBall(stuck) {
    this.balls = [this.makeBall(this.paddle.x, PADDLE_Y - 26, -Math.PI / 3, this.ballSpeed())];
    this.balls[0].stuck = !!stuck;
  }

  buildLevel(n) {
    this.level = n;
    this.bricks = [];
    this.core = null;
    const meta = LEVELS[n - 1];
    let oy = BRICK_OY;
    if (meta.boss) {
      // The CORE: one giant multi-hit brick, centred, with an HP bar (ui.js).
      const core = {
        x: (W - BOSS.w) / 2, y: oy, w: BOSS.w, h: BOSS.h,
        hp: BOSS.hp, max: BOSS.hp, color: '#ff2e63', type: 'core', row: -1,
      };
      this.bricks.push(core);
      this.core = core;
      oy += BOSS.h + 26;
    }
    for (let r = 0; r < meta.rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if ((r * 7 + c * 3 + n) % 11 === 5) continue; // carved gaps, same family of layouts as the original
        let hp = 1;
        if (n >= 2 && r === 0) hp = 2;
        if (n >= 4 && r <= 1) hp = 2;
        if (n >= 5 && (r + c) % 7 === 0) hp = 3;
        const type = (n >= 4 && (r * 5 + c * 11 + n) % 13 === 4) ? 'bomb' : 'norm';
        this.bricks.push({
          x: BRICK_OX + c * (BRICK_W + BRICK_GAP), y: oy + r * (BRICK_H + BRICK_GAP),
          w: BRICK_W, h: BRICK_H, hp, max: hp,
          color: ROW_COLORS[r % ROW_COLORS.length], type, row: r,
        });
      }
    }
    this.resetBall(true);
  }

  // ---- effects ------------------------------------------------------------
  burst(x, y, color, n = 14, rng = Math.random) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, s = 1 + rng() * 3.6;
      this.particles.push({
        x, y, dx: Math.cos(a) * s, dy: Math.sin(a) * s,
        life: 26 + rng() * 20, maxLife: 46, color, r: 1.6 + rng() * 2.4,
      });
    }
    if (this.particles.length > 520) this.particles.splice(0, this.particles.length - 520);
  }

  floater(x, y, text, color = '#fff') {
    this.floaters.push({ x, y, text, color, life: 46 });
  }

  /** Big centre-screen event callout ("MULTI-BALL!", "COMBO ×8", …). */
  setCallout(text, sub = '', color = '#f7e353', silent = false) {
    this.callout = { text, sub, color, t: 0, life: 1.15 };
    if (!silent) this.audio.callout();
  }

  // ---- flow -----------------------------------------------------------------
  launch() {
    if (this.state === 'title' || this.state === 'over' || this.state === 'win') {
      this.resetGame();
      this.state = 'playing';
      return;
    }
    let freed = false;
    for (const b of this.balls) if (b.stuck) { b.stuck = false; freed = true; }
    if (freed) this.audio.launch();
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  addScore(base, x, y) {
    const pts = base * this.mult;
    this.score += pts;
    if (x !== undefined) this.floater(x, y, '+' + pts, '#cfe9ff');
    if (this.score > this.best) { this.best = this.score; this.newBest = true; this.saveBest(); }
  }

  // ---- power-ups --------------------------------------------------------------
  maybeDrop(x, y) {
    if (Math.random() > DROP_CHANCE) return;
    const d = DROP_KINDS[Math.floor(Math.random() * DROP_KINDS.length)];
    this.drops.push({ x, y, ...d, r: 12, dy: 2.2 });
  }

  applyDrop(d) {
    this.audio.powerUp();
    this.setCallout(d.callout, d.k === 'multi' ? 'balls in play: ' + Math.min(MAX_BALLS, this.balls.length + 2) : '', d.color);
    if (d.k === 'wide') this.paddle.wideUntil = this.time + 11;
    if (d.k === 'life') this.lives = Math.min(5, this.lives + 1);
    if (d.k === 'slow') {
      for (const b of this.balls) {
        const s = Math.hypot(b.dx, b.dy), ns = Math.max(3.4, s * 0.72), f = ns / s;
        b.dx *= f; b.dy *= f;
      }
    }
    if (d.k === 'multi') {
      const src = this.balls.filter(b => !b.stuck).slice(0, 2);
      for (const b of src) {
        const a = Math.atan2(b.dy, b.dx), s = Math.hypot(b.dx, b.dy);
        this.balls.push(this.makeBall(b.x, b.y, a + 0.5, s), this.makeBall(b.x, b.y, a - 0.5, s));
      }
      this.balls = this.balls.slice(0, MAX_BALLS);
    }
  }

  // ---- bricks -------------------------------------------------------------------
  damageBrick(br, b) {
    br.hp--;
    if (br.hp > 0) {
      this.addScore(SCORE_HIT);
      this.burst(b.x, b.y, br.color, 6);
      this.audio.brickHit();
      return;
    }
    // Broken.
    this.bricksBroken++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const newMult = Math.min(MAX_MULT, 1 + Math.floor(this.combo / COMBO_PER_MULT));
    this.addScore(SCORE_BREAK, br.x + br.w / 2, br.y + br.h / 2);
    this.burst(br.x + br.w / 2, br.y + br.h / 2, br.color, br.type === 'core' ? 90 : 16);
    if (newMult > this.mult) {
      this.mult = newMult;
      this.setCallout('COMBO ×' + this.mult, this.combo + ' brick chain', '#f7e353');
    }
    if (br.type === 'bomb') this.explode(br);
    if (br.type === 'core') {
      this.setCallout('CORE DESTROYED!', 'the vault is open', '#ff2e63');
      this.shake = 16; this.flash = 10;
      this.audio.bomb();
    } else {
      this.audio.brickBreak(this.combo);
      this.maybeDrop(br.x + br.w / 2, br.y + br.h / 2);
    }
  }

  /** Bomb bricks wound their neighbours (no chain reactions). */
  explode(br) {
    this.audio.bomb();
    this.shake = Math.max(this.shake, 8);
    for (const o of this.bricks) {
      if (o === br || o.hp <= 0 || o.type === 'core') continue;
      const dx = (o.x + o.w / 2) - (br.x + br.w / 2), dy = (o.y + o.h / 2) - (br.y + br.h / 2);
      if (Math.abs(dx) <= BRICK_W + BRICK_GAP + 4 && Math.abs(dy) <= BRICK_H + BRICK_GAP + 4) {
        o.hp--;
        this.burst(o.x + o.w / 2, o.y + o.h / 2, o.color, 8);
        if (o.hp <= 0) { this.bricksBroken++; this.addScore(SCORE_BREAK); }
      }
    }
  }

  // ---- per-frame update ---------------------------------------------------------
  step(dt) {
    const f = Math.min(dt * 60, 3); // frame units (1 = one 60 fps frame)
    this.time += dt;
    const p = this.paddle;
    const wide = this.time < p.wideUntil;
    p.curW = wide ? p.w * 1.55 : p.w;
    if (this.keys['ArrowLeft'] || this.keys['a']) p.x -= p.speed * f;
    if (this.keys['ArrowRight'] || this.keys['d']) p.x += p.speed * f;
    if (this.pointerX !== null) p.x += (this.pointerX - p.x) * Math.min(1, 0.35 * f);
    p.x = Math.max(p.curW / 2 + 4, Math.min(W - p.curW / 2 - 4, p.x));

    for (const b of this.balls) {
      if (b.stuck) { b.x = p.x; b.y = PADDLE_Y - 26; b.trail.length = 0; continue; }
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 12) b.trail.shift();
      // Sub-step so fast balls cannot tunnel through bricks.
      const steps = Math.max(1, Math.ceil((Math.hypot(b.dx, b.dy) * f) / (BALL_R * 1.4)));
      for (let s = 0; s < steps; s++) {
        b.x += (b.dx * f) / steps; b.y += (b.dy * f) / steps;
        this.collide(b);
      }
    }
    this.balls = this.balls.filter(b => b.y - b.r <= H + 12);
    if (this.balls.length === 0 && this.state === 'playing') {
      this.lives--;
      this.combo = 0; this.mult = 1;
      this.shake = 10; this.flash = 8;
      this.audio.lose();
      if (this.lives <= 0) { this.state = 'over'; this.audio.gameOver(); }
      else this.resetBall(true);
    }
    if (this.state === 'playing' && this.bricks.length > 0 && this.bricks.every(br => br.hp <= 0)) {
      this.addScore(SCORE_LEVEL_CLEAR);
      if (this.level >= MAX_LEVEL) {
        this.state = 'win';
        this.audio.win();
      } else {
        const next = this.level + 1;
        this.audio.levelClear();
        this.buildLevel(next);
        this.setCallout('LEVEL ' + next, LEVELS[next - 1].name, '#f7e353');
      }
    }

    for (const d of this.drops) d.y += d.dy * f;
    this.drops = this.drops.filter(d => {
      if (d.y + d.r >= PADDLE_Y && Math.abs(d.x - p.x) <= p.curW / 2 + d.r) { this.applyDrop(d); return false; }
      return d.y < H + 16;
    });

    for (const pt of this.particles) { pt.x += pt.dx * f; pt.y += pt.dy * f; pt.dy += 0.05 * f; pt.life -= f; }
    this.particles = this.particles.filter(pt => pt.life > 0);
    for (const fl of this.floaters) { fl.y -= 0.7 * f; fl.life -= f; }
    this.floaters = this.floaters.filter(fl => fl.life > 0);
    if (this.callout) { this.callout.t += dt; if (this.callout.t > this.callout.life) this.callout = null; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - f);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - f);
  }

  collide(b) {
    if (b.x < b.r + 2) { b.x = b.r + 2; b.dx = Math.abs(b.dx); this.audio.wall(); }
    if (b.x > W - b.r - 2) { b.x = W - b.r - 2; b.dx = -Math.abs(b.dx); this.audio.wall(); }
    if (b.y < b.r + 58) { b.y = b.r + 58; b.dy = Math.abs(b.dy); this.audio.wall(); } // HUD band floor
    const p = this.paddle;
    if (b.dy > 0 && b.y + b.r >= PADDLE_Y && b.y - b.r <= PADDLE_Y + PADDLE_H && Math.abs(b.x - p.x) <= p.curW / 2 + b.r) {
      const rel = Math.max(-1, Math.min(1, (b.x - p.x) / (p.curW / 2)));
      const ang = -Math.PI / 2 + rel * 1.05, s = Math.hypot(b.dx, b.dy);
      b.dx = Math.cos(ang) * s; b.dy = Math.sin(ang) * s;
      b.y = PADDLE_Y - b.r - 1;
      this.audio.paddle();
    }
    for (const br of this.bricks) {
      if (br.hp <= 0) continue;
      if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
        const ox = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
        const oy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
        if (ox < oy) b.dx = (b.x < br.x + br.w / 2) ? -Math.abs(b.dx) : Math.abs(b.dx);
        else b.dy = (b.y < br.y + br.h / 2) ? -Math.abs(b.dy) : Math.abs(b.dy);
        this.damageBrick(br, b);
        break;
      }
    }
  }
}
