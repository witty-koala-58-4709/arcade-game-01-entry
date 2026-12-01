// enemies.js — the drones. Four kinds, each with its own movement and look:
// chaser (homes in), weaver (sine drift), shooter (keeps range, fires),
// splitter (breaks into two chasers when destroyed).
import { ARENA, DRONE_VALUE } from './levels.js';

const KIND_STYLE = {
  chaser: { color: '#ff5da2', radius: 17, hp: 1, speed: 150 },
  weaver: { color: '#ff9d2e', radius: 15, hp: 1, speed: 190 },
  shooter: { color: '#c26bff', radius: 19, hp: 2, speed: 105 },
  splitter: { color: '#ffe14d', radius: 24, hp: 3, speed: 95 },
};

export class Drone {
  constructor(type, x, y, speedMul) {
    const style = KIND_STYLE[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.color = style.color;
    this.radius = style.radius;
    this.hp = style.hp;
    this.maxHp = style.hp;
    this.baseSpeed = style.speed * speedMul;
    this.angle = 0;
    this.t = Math.random() * Math.PI * 2; // phase for weaving
    this.fireTimer = 1.2 + Math.random() * 1.4;
    this.grazed = false; // near-miss already paid for this drone
    this.spin = (Math.random() - 0.5) * 2.4;
  }

  get value() { return DRONE_VALUE[this.type]; }

  update(dt, player) {
    this.t += dt;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (this.type === 'chaser') {
      this.x += nx * this.baseSpeed * dt;
      this.y += ny * this.baseSpeed * dt;
      this.angle = Math.atan2(dy, dx);
    } else if (this.type === 'weaver') {
      // Homes in while weaving sideways, so its path is hard to read.
      const px = -ny;
      const py = nx;
      const sway = Math.sin(this.t * 4.2) * 0.85;
      this.x += (nx + px * sway) * this.baseSpeed * dt;
      this.y += (ny + py * sway) * this.baseSpeed * dt;
      this.angle = Math.atan2(dy, dx);
    } else if (this.type === 'shooter') {
      // Holds a ring around the player and fires from it.
      const want = 260;
      const radial = dist > want + 30 ? 1 : dist < want - 30 ? -0.8 : 0;
      const orbit = 0.55;
      this.x += (nx * radial + -ny * orbit) * this.baseSpeed * dt;
      this.y += (ny * radial + nx * orbit) * this.baseSpeed * dt;
      this.angle = Math.atan2(dy, dx);
      this.fireTimer -= dt;
    } else {
      // Splitter: slow, steady, and spins.
      this.x += nx * this.baseSpeed * dt;
      this.y += ny * this.baseSpeed * dt;
      this.angle += this.spin * dt;
    }
    // Stay inside the arena once arrived.
    this.x = Math.max(-60, Math.min(ARENA.w + 60, this.x));
    this.y = Math.max(-60, Math.min(ARENA.h + 60, this.y));
  }

  // Shooters ask for a bullet when their timer runs out.
  readyToFire() {
    if (this.type !== 'shooter') return false;
    if (this.fireTimer > 0) return false;
    this.fireTimer = 1.6 + Math.random() * 0.9;
    return true;
  }

  fireBullet(player) {
    const a = Math.atan2(player.y - this.y, player.x - this.x);
    return {
      x: this.x + Math.cos(a) * (this.radius + 6),
      y: this.y + Math.sin(a) * (this.radius + 6),
      vx: Math.cos(a) * 300,
      vy: Math.sin(a) * 300,
      radius: 5,
      life: 3.2,
      friendly: false,
    };
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    if (this.type === 'chaser') {
      // Arrowhead with a hot core.
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -12);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
    } else if (this.type === 'weaver') {
      // Double-diamond, quick and light.
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(0, -11);
      ctx.lineTo(-16, 0);
      ctx.lineTo(0, 11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(0, -5);
      ctx.lineTo(-7, 0);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fillStyle = '#fff3d6';
      ctx.fill();
    } else if (this.type === 'shooter') {
      // Hex ring with a gun barrel.
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 17;
        const py = Math.sin(a) * 17;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b0a4a';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.color;
      ctx.fillRect(14, -2.5, 12, 5);
    } else {
      // Splitter: a big gear-like octagon.
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 23 : 15;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a3800';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Damage pips above tough drones.
    if (this.maxHp > 1) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < this.maxHp; i++) {
        ctx.globalAlpha = i < this.hp ? 0.95 : 0.25;
        ctx.fillRect(this.x - 12 + i * 9, this.y - this.radius - 12, 7, 3);
      }
      ctx.restore();
    }
  }
}
