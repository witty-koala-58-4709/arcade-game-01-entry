// levels.js — wave composition and pacing. One rule: each wave spawns more
// drones, faster, with new types mixed in. Nothing here draws or moves anything.
export const ARENA = { w: 1280, h: 720 };

// Drone kinds, in the order they are introduced across waves.
export const DRONE_TYPES = ['chaser', 'weaver', 'shooter', 'splitter'];

// How many drones a wave holds, and how fast they arrive.
export function wavePlan(wave) {
  const count = 5 + wave * 2; // wave 1: 7 drones, wave 5: 15, wave 10: 25
  const interval = Math.max(0.45, 1.5 - wave * 0.09); // seconds between spawns
  const speed = 1 + (wave - 1) * 0.09; // speed multiplier
  return { count, interval, speed };
}

// Which kinds may appear in this wave, with weights for the random pick.
export function waveMix(wave) {
  const mix = [{ type: 'chaser', weight: 5 }];
  if (wave >= 2) mix.push({ type: 'weaver', weight: 4 });
  if (wave >= 3) mix.push({ type: 'shooter', weight: 3 });
  if (wave >= 5) mix.push({ type: 'splitter', weight: 2 });
  return mix;
}

export function pickDroneType(wave) {
  const mix = waveMix(wave);
  const total = mix.reduce((n, m) => n + m.weight, 0);
  let roll = Math.random() * total;
  for (const m of mix) {
    roll -= m.weight;
    if (roll <= 0) return m.type;
  }
  return 'chaser';
}

// A spawn point on a random arena edge, just outside the visible area.
export function edgeSpawn(margin = 40) {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * ARENA.w, y: -margin };
  if (side === 1) return { x: ARENA.w + margin, y: Math.random() * ARENA.h };
  if (side === 2) return { x: Math.random() * ARENA.w, y: ARENA.h + margin };
  return { x: -margin, y: Math.random() * ARENA.h };
}

// Points a drone is worth, and the salvage it drops when destroyed.
export const DRONE_VALUE = { chaser: 100, weaver: 150, shooter: 200, splitter: 250 };
