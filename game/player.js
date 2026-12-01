// player.js — the salvage skiff: thrust movement with inertia, mouse aim,
// firing, shield and weapon timers, and the damage/hit-stop bookkeeping.
import { ARENA } from './levels.js';

const THRUST = 900; // px/s^2
const MAX_SPEED = 380;
const DRAG = 0.92; // per-second velocity retention while thrusting is off
const RADIUS = 16;

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = ARENA.w / 2;
    this.y = ARENA.h / 2 + 120;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // aims at the mouse
    this.radius = RADIUS;
    this.fireCooldown = 0;
    this.fireRate = 0.16; // seconds between shots
    this.spreadUntil = 0; // spread-shot power-up expiry (game time)
    this.rapidUntil = 0; // rapid-fire power-up expiry (game time)
    this.shieldUntil = 0; // shield power-up expiry (game time)
    this.invulnerableUntil = 0; // brief mercy window after taking a hit
    this.alive = true;
    this.thrusting = false;
  }

  get shielded() { return this.shieldUntil > 0; }
  get spread() { return this.spreadUntil > 0; }
  get rapid() { return this.rapidUntil > 0; }
  get invulnerable() { return this.invulnerableUntil > 0; }

  update(dt, input, now) {
    let ax = 0;
    let ay = 0;
    if (input.held('KeyW', 'ArrowUp')) ay -= 1;
    if (input.held('KeyS', 'ArrowDown')) ay += 1;
    if (input.held('KeyA', 'ArrowLeft')) ax -= 1;
    if (input.held('KeyD', 'ArrowRight')) ax += 1;
    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      this.vx += (ax / len) * THRUST * dt;
      this.vy += (ay / len) * THRUST * dt;
      this.thrusting = true;
    } else {
      this.thrusting = false;
    }
    // Clamp speed, then apply drag so the skiff glides to a stop.
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > MAX_SPEED) {
      this.vx = (this.vx / speed) * MAX_SPEED;
      this.vy = (this.vy / speed) * MAX_SPEED;
    }
    const drag = Math.pow(DRAG, dt * 60);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft walls: the skiff bounces gently off the arena edge.
    if (this.x < this.radius) { this.x = this.radius; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > ARENA.w - this.radius) { this.x = ARENA.w - this.radius; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < this.radius) { this.y = this.radius; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > ARENA.h - this.radius) { this.y = ARENA.h - this.radius; this.vy = -Math.abs(this.vy) * 0.5; }

    this.angle = Math.atan2(input.mouseY - this.y, input.mouseX - this.x);
    this.fireCooldown -= dt;
    void now;
  }

  // Fires when the cooldown allows; returns the bullets it created.
  tryFire(now) {
    const rate = this.rapid ? this.fireRate * 0.55 : this.fireRate;
    if (this.fireCooldown > 0) return [];
    this.fireCooldown = rate;
    const bullets = [];
    const angles = this.spread ? [-0.16, 0, 0.16] : [0];
    for (const off of angles) {
      const a = this.angle + off;
      bullets.push({
        x: this.x + Math.cos(a) * 22,
        y: this.y + Math.sin(a) * 22,
        vx: Math.cos(a) * 640 + this.vx * 0.4,
        vy: Math.sin(a) * 640 + this.vy * 0.4,
        radius: 4,
        life: 0.9,
        friendly: true,
      });
    }
    void now;
    return bullets;
  }

  draw(ctx, now) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    // Blink while invulnerable so the mercy window is readable.
    if (this.invulnerable && Math.floor(now * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    // Engine flame when thrusting.
    if (this.thrusting) {
      const flick = 10 + Math.random() * 10;
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-14 - flick, 0);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a swept dart in cyan with a white core.
    ctx.fillStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8fdff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Shield ring.
    if (this.shielded) {
      ctx.save();
      ctx.strokeStyle = '#7dff9e';
      ctx.globalAlpha = 0.7 + Math.sin(now * 6) * 0.2;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
