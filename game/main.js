// main.js — SALVAGE RUN: game loop, state machine, collisions, waves, scoring.
// Boots the modules, owns the shared state, and exposes window.__game hooks
// the play-test driver uses (they change nothing about the game itself).
import { Player } from './player.js';
import { Drone } from './enemies.js';
import { Pickups } from './pickups.js';
import { Particles } from './particles.js';
import { Hud } from './hud.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { ARENA, wavePlan, pickDroneType, edgeSpawn } from './levels.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const COMBO_WINDOW = 2.5; // seconds to chain the next salvage pickup
const COMBO_MAX = 8;
const SALVAGE_VALUE = 25;
const NEAR_MISS_VALUE = 50;
const NEAR_MISS_RANGE = 34; // px beyond touching distance that still counts
const START_LIVES = 3;

const state = {
  screen: 'title', // title | playing | paused | gameover
  score: 0,
  best: 0,
  wave: 1,
  lives: START_LIVES,
  kills: 0,
  combo: 1,
  comboTimer: 0,
  time: 0, // game clock, seconds
  spawnQueue: 0,
  spawnTimer: 0,
  waveDelay: 0, // pause between waves
  shake: 0,
  hitStop: 0,
};

const input = new Input(canvas);
const hud = new Hud();
const sounds = new SoundBank();
const player = new Player();
const pickups = new Pickups();
const particles = new Particles();

let drones = [];
let bullets = [];
let stars = [];
let nebula = null;

function buildStarfield() {
  stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: Math.random() * ARENA.w,
      y: Math.random() * ARENA.h,
      size: Math.random() * 1.8 + 0.4,
      depth: 0.25 + Math.random() * 0.75,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
  // Three soft nebula blobs, pre-rendered once to an offscreen canvas.
  nebula = document.createElement('canvas');
  nebula.width = ARENA.w;
  nebula.height = ARENA.h;
  const nctx = nebula.getContext('2d');
  const blobs = [
    { x: 220, y: 150, r: 300, color: 'rgba(0, 80, 140, 0.20)' },
    { x: 1050, y: 560, r: 340, color: 'rgba(120, 20, 90, 0.16)' },
    { x: 900, y: 120, r: 240, color: 'rgba(0, 120, 110, 0.14)' },
  ];
  for (const b of blobs) {
    const g = nctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    nctx.fillStyle = g;
    nctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
}

function startWave(n) {
  state.wave = n;
  const plan = wavePlan(n);
  state.spawnQueue = plan.count;
  state.spawnTimer = 0.6;
  state.waveDelay = 0;
  hud.showWaveBanner(n);
  sounds.waveHorn();
}

function startGame() {
  sounds.ensure();
  state.screen = 'playing';
  state.score = 0;
  state.wave = 1;
  state.lives = START_LIVES;
  state.kills = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.time = 0;
  state.shake = 0;
  state.hitStop = 0;
  drones = [];
  bullets = [];
  player.reset();
  pickups.reset();
  particles.sparks.length = 0;
  particles.texts.length = 0;
  particles.trails.length = 0;
  hud.hideTitle();
  hud.hideGameOver();
  hud.hidePause();
  hud.showHud();
  sounds.startMusic();
  startWave(1);
}

function gameOver() {
  state.screen = 'gameover';
  sounds.stopMusic();
  sounds.gameOver();
  const isNewBest = state.score > state.best;
  if (isNewBest) state.best = state.score;
  hud.showGameOver(state.score, state.wave, state.kills, state.best, isNewBest);
}

function addScore(points, x, y, label) {
  state.score += points;
  if (x !== undefined) particles.popup(x, y, `${label || ''}+${points}`, '#ffe14d');
}

function chainCombo() {
  if (state.comboTimer > 0) state.combo = Math.min(COMBO_MAX, state.combo + 1);
  else state.combo = 1;
  state.comboTimer = COMBO_WINDOW;
}

function destroyDrone(drone, index, awardScore) {
  drones.splice(index, 1);
  particles.burst(drone.x, drone.y, drone.color, 26, 300);
  particles.ring(drone.x, drone.y, drone.color);
  sounds.explosion();
  state.shake = Math.max(state.shake, 7);
  state.kills++;
  if (awardScore) addScore(drone.value, drone.x, drone.y - 20);
  pickups.dropSalvage(drone.x, drone.y, drone.type === 'splitter' ? 3 : drone.type === 'shooter' ? 2 : 1);
  if (drone.type === 'splitter') {
    // A splitter breaks into two chasers that scatter from the blast.
    for (const off of [-1, 1]) {
      const child = new Drone('chaser', drone.x + off * 20, drone.y, 1);
      child.x += off * 30;
      drones.push(child);
    }
  } else if (Math.random() < 0.09) {
    pickups.dropPowerup(drone.x, drone.y);
  }
}

function hurtPlayer() {
  if (player.invulnerable) return;
  if (player.shielded) {
    player.shieldUntil = 0;
    player.invulnerableUntil = state.time + 1.2;
    particles.ring(player.x, player.y, '#7dff9e');
    sounds.droneHit();
    return;
  }
  state.lives--;
  state.combo = 1;
  state.comboTimer = 0;
  player.invulnerableUntil = state.time + 2;
  particles.burst(player.x, player.y, '#00e5ff', 30, 320);
  particles.ring(player.x, player.y, '#ff5da2');
  state.shake = 14;
  state.hitStop = 0.12;
  sounds.hurt();
  if (state.lives <= 0) {
    player.alive = false;
    particles.burst(player.x, player.y, '#ffffff', 60, 420);
    gameOver();
  }
}

function update(dt) {
  state.time += dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  // Wave flow: spawn the queue, then wait for the arena to clear.
  if (state.spawnQueue > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const plan = wavePlan(state.wave);
      const pos = edgeSpawn();
      drones.push(new Drone(pickDroneType(state.wave), pos.x, pos.y, plan.speed));
      state.spawnQueue--;
      state.spawnTimer = plan.interval;
    }
  } else if (drones.length === 0 && state.screen === 'playing') {
    state.waveDelay += dt;
    if (state.waveDelay > 1.6) {
      addScore(100 * state.wave, player.x, player.y - 40, 'WAVE CLEAR ');
      startWave(state.wave + 1);
    }
  }

  player.update(dt, input, state.time);
  if (player.thrusting) {
    particles.trail(
      player.x - Math.cos(player.angle) * 16,
      player.y - Math.sin(player.angle) * 16,
      '#00e5ff',
    );
  }
  if (input.firing && player.alive) {
    const shots = player.tryFire(state.time);
    for (const b of shots) bullets.push(b);
    if (shots.length) sounds.shoot();
  }

  for (const d of drones) {
    d.update(dt, player);
    if (d.readyToFire()) bullets.push(d.fireBullet(player));
  }

  // Bullets fly, fade, and leave the arena.
  for (const b of bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  bullets = bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < ARENA.w + 20 && b.y > -20 && b.y < ARENA.h + 20);

  // Player bullets vs drones.
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (!b.friendly) continue;
    for (let j = drones.length - 1; j >= 0; j--) {
      const d = drones[j];
      const dist = Math.hypot(b.x - d.x, b.y - d.y);
      if (dist < b.radius + d.radius) {
        bullets.splice(i, 1);
        d.hp--;
        particles.burst(b.x, b.y, d.color, 6, 160);
        sounds.droneHit();
        if (d.hp <= 0) destroyDrone(d, j, true);
        break;
      }
    }
  }

  // Enemy bullets and drones vs the player.
  if (player.alive && !player.invulnerable) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (b.friendly) continue;
      if (Math.hypot(b.x - player.x, b.y - player.y) < b.radius + player.radius - 2) {
        bullets.splice(i, 1);
        hurtPlayer();
        break;
      }
    }
  }
  if (player.alive && !player.invulnerable) {
    for (let j = drones.length - 1; j >= 0; j--) {
      const d = drones[j];
      if (Math.hypot(d.x - player.x, d.y - player.y) < d.radius + player.radius - 2) {
        if (player.shielded) {
          destroyDrone(d, j, true);
          hurtPlayer(); // consumes the shield, no life lost
        } else {
          destroyDrone(d, j, false);
          hurtPlayer();
        }
        break;
      }
    }
  }

  // If the last hit ended the run, stop here: a dead skiff collects no
  // salvage and earns no near-miss bonus in the same frame.
  if (state.screen !== 'playing') {
    particles.update(dt);
    hud.update(state.score, state.wave, state.lives, state.combo, player.shielded);
    return;
  }

  // Near-miss: a drone sweeps past the skiff without touching it.
  if (player.alive) {
    for (const d of drones) {
      if (d.grazed) continue;
      const dist = Math.hypot(d.x - player.x, d.y - player.y);
      const touch = d.radius + player.radius;
      if (dist < touch + NEAR_MISS_RANGE) {
        d.grazed = true;
        const bonus = NEAR_MISS_VALUE * state.combo;
        addScore(bonus, player.x, player.y - 34, 'NEAR MISS ');
        sounds.nearMiss();
        particles.ring(player.x, player.y, '#ffe14d');
      }
    }
  }

  // Salvage pickups.
  pickups.update(dt, player);
  for (let i = pickups.salvage.length - 1; i >= 0; i--) {
    const s = pickups.salvage[i];
    if (Math.hypot(s.x - player.x, s.y - player.y) < s.radius + player.radius + 4) {
      pickups.salvage.splice(i, 1);
      chainCombo();
      addScore(SALVAGE_VALUE * state.combo, s.x, s.y - 14);
      particles.burst(s.x, s.y, '#7dff9e', 8, 140);
      sounds.pickup(state.combo);
    }
  }
  // Power-ups.
  for (let i = pickups.powerups.length - 1; i >= 0; i--) {
    const p = pickups.powerups[i];
    if (Math.hypot(p.x - player.x, p.y - player.y) < p.radius + player.radius + 4) {
      pickups.powerups.splice(i, 1);
      if (p.kind === 'shield') player.shieldUntil = state.time + 12;
      if (p.kind === 'rapid') player.rapidUntil = state.time + 10;
      if (p.kind === 'spread') player.spreadUntil = state.time + 10;
      particles.popup(player.x, player.y - 30, Pickups.labelFor(p.kind), '#7dff9e');
      particles.ring(player.x, player.y, '#7dff9e');
      sounds.powerup();
    }
  }

  particles.update(dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
  hud.update(state.score, state.wave, state.lives, state.combo, player.shielded);
}

function drawBackground() {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  if (nebula) ctx.drawImage(nebula, 0, 0);
  ctx.fillStyle = '#ffffff';
  for (const s of stars) {
    const tw = 0.5 + 0.5 * Math.sin(state.time * 2 + s.twinkle);
    ctx.globalAlpha = 0.35 + 0.55 * tw * s.depth;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Arena edge: a faint neon frame so the bounds are always readable.
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, ARENA.w - 12, ARENA.h - 12);
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground();
  pickups.draw(ctx, state.time);
  for (const d of drones) d.draw(ctx);
  // Bullets: cyan for the player, magenta for drones.
  for (const b of bullets) {
    ctx.fillStyle = b.friendly ? '#bffbff' : '#ff5da2';
    ctx.shadowColor = b.friendly ? '#00e5ff' : '#ff5da2';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  if (player.alive && state.screen !== 'gameover') player.draw(ctx, state.time);
  particles.draw(ctx);
  ctx.restore();
}

function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  let dt = Math.min(0.05, now - (frame.last || now));
  frame.last = now;

  if (input.wasPressed('KeyM')) {
    sounds.ensure();
    sounds.setMuted(!sounds.muted);
  }
  if (state.screen === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) startGame();
  } else if (state.screen === 'playing') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      state.screen = 'paused';
      hud.showPause();
      sounds.stopMusic();
    } else if (input.wasPressed('KeyR')) {
      startGame();
    } else {
      if (state.hitStop > 0) {
        state.hitStop -= dt;
        dt = 0; // freeze the world briefly on a hard hit
      }
      update(dt);
      draw();
    }
  } else if (state.screen === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasClicked()) {
      state.screen = 'playing';
      hud.hidePause();
      sounds.startMusic();
    } else if (input.wasPressed('KeyR')) {
      startGame();
    }
    draw();
  } else if (state.screen === 'gameover') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasClicked()) startGame();
    draw();
  }
  input.consume();
}

// Buttons on the overlays.
document.getElementById('start-btn').addEventListener('click', () => {
  sounds.ensure();
  startGame();
});
document.getElementById('resume-btn').addEventListener('click', () => {
  if (state.screen === 'paused') {
    state.screen = 'playing';
    hud.hidePause();
    sounds.startMusic();
  }
});
document.getElementById('again-btn').addEventListener('click', () => startGame());

buildStarfield();
hud.showTitle();
requestAnimationFrame(frame);

// ---- Play-test hooks (debug only; the game never reads them). ----
window.__game = {
  state,
  player,
  get drones() { return drones; },
  get bullets() { return bullets; },
  get salvage() { return pickups.salvage; },
  start: startGame,
  teleport(x, y) { player.x = x; player.y = y; player.vx = 0; player.vy = 0; },
  spawnDrone(type, x, y) {
    const d = new Drone(type, x, y, 1);
    drones.push(d);
    return d;
  },
  clearSpawns() { state.spawnQueue = 0; },
  setWave(n) { startWave(n); },
  setLives(n) { state.lives = n; },
  setScore(n) { state.score = n; },
  hurt: hurtPlayer,
  killAll() {
    for (let j = drones.length - 1; j >= 0; j--) destroyDrone(drones[j], j, false);
  },
  give(kind) {
    if (kind === 'shield') player.shieldUntil = state.time + 12;
    if (kind === 'rapid') player.rapidUntil = state.time + 10;
    if (kind === 'spread') player.spreadUntil = state.time + 10;
  },
  dropSalvage(x, y, n) { pickups.dropSalvage(x, y, n); },
  dropPowerup(x, y) { pickups.dropPowerup(x, y); },
};
