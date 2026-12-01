// particles.js — sparks, debris, thruster trails and floating score text.
// Pure visual juice: nothing here changes the score or the rules.
export class Particles {
  constructor() {
    this.sparks = [];
    this.texts = [];
    this.trails = [];
  }

  burst(x, y, color, count, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.5,
        age: 0,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  // A short-lived ring shockwave, drawn as an expanding stroked circle.
  ring(x, y, color) {
    this.sparks.push({ x, y, vx: 0, vy: 0, life: 0.45, age: 0, size: 4, color, ring: true });
  }

  trail(x, y, color) {
    this.trails.push({ x, y, life: 0.35, age: 0, color });
    if (this.trails.length > 90) this.trails.shift();
  }

  popup(x, y, text, color) {
    this.texts.push({ x, y, text, color, life: 1.1, age: 0 });
  }

  update(dt) {
    for (const s of this.sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const t of this.trails) t.age += dt;
    this.trails = this.trails.filter((t) => t.age < t.life);
    for (const t of this.texts) {
      t.age += dt;
      t.y -= 42 * dt;
    }
    this.texts = this.texts.filter((t) => t.age < t.life);
  }

  draw(ctx) {
    for (const t of this.trails) {
      const a = 1 - t.age / t.life;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 3.5 * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of this.sparks) {
      const a = 1 - s.age / s.life;
      ctx.globalAlpha = a;
      if (s.ring) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 8 + (s.age / s.life) * 70, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    for (const t of this.texts) {
      const a = 1 - t.age / t.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
