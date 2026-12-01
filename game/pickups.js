// pickups.js — salvage cells (score + combo) and power-ups (shield, rapid
// fire, spread shot). Salvage drifts, then magnetises toward the skiff.
import { ARENA } from './levels.js';

const SALVAGE_COLOR = '#7dff9e';
const POWERUP_STYLE = {
  shield: { color: '#7dff9e', letter: 'S', label: 'SHIELD UP' },
  rapid: { color: '#ffe14d', letter: 'R', label: 'RAPID FIRE' },
  spread: { color: '#ff5da2', letter: 'W', label: 'SPREAD SHOT' },
};

export class Pickups {
  constructor() {
    this.salvage = [];
    this.powerups = [];
  }

  reset() {
    this.salvage = [];
    this.powerups = [];
  }

  dropSalvage(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      this.salvage.push({
        x: x + Math.cos(a) * 12,
        y: y + Math.sin(a) * 12,
        vx: Math.cos(a) * (30 + Math.random() * 50),
        vy: Math.sin(a) * (30 + Math.random() * 50),
        radius: 9,
        age: 0,
        life: 14, // salvage fades after 14 s so the arena never clogs
        bob: Math.random() * Math.PI * 2,
      });
    }
  }

  dropPowerup(x, y) {
    const kinds = Object.keys(POWERUP_STYLE);
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.powerups.push({ x, y, vx: 0, vy: 20, radius: 14, kind, age: 0, life: 12 });
  }

  update(dt, player) {
    for (const s of this.salvage) {
      s.age += dt;
      s.bob += dt * 3;
      const dx = player.x - s.x;
      const dy = player.y - s.y;
      const dist = Math.hypot(dx, dy);
      // Magnet: inside 130 px the cell flies to the skiff.
      if (dist < 130 && dist > 1) {
        const pull = 620 * (1 - dist / 130) + 180;
        s.vx += (dx / dist) * pull * dt * 4;
        s.vy += (dy / dist) * pull * dt * 4;
      }
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = Math.max(12, Math.min(ARENA.w - 12, s.x));
      s.y = Math.max(12, Math.min(ARENA.h - 12, s.y));
    }
    this.salvage = this.salvage.filter((s) => s.age < s.life);
    for (const p of this.powerups) {
      p.age += dt;
      p.y += p.vy * dt;
      if (p.y > ARENA.h - 20) p.vy = -Math.abs(p.vy);
      if (p.y < 20) p.vy = Math.abs(p.vy);
    }
    this.powerups = this.powerups.filter((p) => p.age < p.life);
  }

  draw(ctx, now) {
    for (const s of this.salvage) {
      const blink = s.age > s.life - 3 ? (Math.floor(now * 6) % 2 === 0 ? 0.35 : 1) : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.translate(s.x, s.y + Math.sin(s.bob) * 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = SALVAGE_COLOR;
      ctx.shadowColor = SALVAGE_COLOR;
      ctx.shadowBlur = 10;
      const r = 7;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = '#eafff0';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
    for (const p of this.powerups) {
      const style = POWERUP_STYLE[p.kind];
      const pulse = 1 + Math.sin(now * 5 + p.x) * 0.12;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#04060f';
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = style.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = style.color;
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.letter, 0, 1);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  static labelFor(kind) { return POWERUP_STYLE[kind].label; }
}
