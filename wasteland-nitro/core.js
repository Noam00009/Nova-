// Wasteland Nitro core logic (pure, testable). wasteland-nitro-v1.0.0
export const VERSION = 'wasteland-nitro-v1.0.0';
export const TRACK_LENGTH = 2400; // metres per lap
export const LAPS = 3;
export const ROAD_HALF = 7; // half road width, metres
export const TECHNIQUES = [
  ['noise', 'Procedural noise', 'Flat orange becomes sand'],
  ['normal', 'Normal mapping', 'Cracks cut into the rocks'],
  ['roughness', 'Roughness map', 'Chrome shines, rust does not'],
  ['ao', 'Ambient occlusion', 'Every gap goes dark'],
  ['shadows', 'Soft shadows', 'Cars sit on the ground'],
  ['subsurface', 'Subsurface scattering', 'Sun lights the flag from behind'],
  ['reflection', 'Planar reflection', 'The water shows the race twice'],
  ['caustics', 'Water caustics', 'Light ripples over sunken rocks'],
  ['fresnel', 'Fresnel rim light', 'Light traces every spike'],
  ['fog', 'Volumetric fog', 'Dust buries the cliffs'],
  ['bloom', 'Emissive bloom', 'Exhaust fire actually burns'],
  ['aces', 'ACES tone mapping', 'Filmic colour, nothing blown out'],
];
// Winding desert track centreline: lateral x for a given distance z.
export function centerX(z) {
  return Math.sin(z * 0.004) * 26 + Math.sin(z * 0.011 + 1.7) * 10;
}
export function centerSlope(z) {
  return (centerX(z + 2) - centerX(z - 2)) / 4;
}
export function makeRacer(name, color, skill) {
  return { name, color, skill, dist: 0, lat: 0, speed: 0, finished: false, finishTime: 0 };
}
export function makeRace() {
  const player = makeRacer('You', 0xd84315, 1);
  const ai = [
    makeRacer('Rusty', 0x6d4c41, 0.92), makeRacer('Vex', 0x37474f, 0.97),
    makeRacer('Sable', 0x4a148c, 1.0), makeRacer('Grinder', 0x33691e, 0.9),
    makeRacer('Chrome', 0x90a4ae, 1.03),
  ];
  ai.forEach((r, i) => { r.lat = (i - 2) * 2.6; r.dist = -6 - i * 5; });
  player.lat = 0; player.dist = 0;
  return { player, ai, time: 0, nitro: 1, checkpoint: 0, started: false, finished: false };
}
export const CHECKPOINT_EVERY = 600;
export function lapOf(dist) { return Math.min(LAPS, Math.floor(Math.max(0, dist) / TRACK_LENGTH) + 1); }
export function positionOf(race) {
  const ahead = race.ai.filter(r => r.dist > race.player.dist).length;
  return ahead + 1;
}
// input: {gas:0..1, brake:0..1, steer:-1..1, nitro:bool}
export function stepRace(race, input, dt) {
  if (race.finished) return race;
  race.time += dt;
  const p = race.player;
  const boosting = input.nitro && race.nitro > 0 && input.gas > 0;
  if (boosting) race.nitro = Math.max(0, race.nitro - dt * 0.35);
  else race.nitro = Math.min(1, race.nitro + dt * 0.05);
  const top = boosting ? 62 : 46; // m/s
  if (input.gas > 0) p.speed += (boosting ? 26 : 15) * input.gas * dt * (1 - p.speed / (top * 1.15));
  else p.speed -= 6 * dt;
  if (input.brake > 0) p.speed -= 30 * input.brake * dt;
  p.speed = Math.max(0, Math.min(top, p.speed));
  const offRoad = Math.abs(p.lat) > ROAD_HALF;
  if (offRoad) p.speed = Math.max(0, p.speed - 14 * dt); // sand drag
  p.lat += input.steer * dt * (4 + p.speed * 0.28);
  p.lat = Math.max(-16, Math.min(16, p.lat));
  p.dist += p.speed * dt;
  // AI: rubber-banded around player, wander laterally, avoid each other crudely
  for (const r of race.ai) {
    const gap = r.dist - p.dist;
    const target = 40 * r.skill * (gap > 120 ? 0.9 : gap < -120 ? 1.08 : 1);
    r.speed += Math.max(-18 * dt, Math.min(12 * dt, (target - r.speed) * dt * 0.6));
    r.dist += r.speed * dt;
    r.lat += Math.sin(race.time * 0.5 + r.skill * 20) * dt * 1.6;
    r.lat = Math.max(-5.5, Math.min(5.5, r.lat));
    // simple collision with player
    if (Math.abs(r.dist - p.dist) < 4.4 && Math.abs(r.lat - p.lat) < 2.1) {
      p.speed = Math.min(p.speed, r.speed * 0.82);
      p.lat += (p.lat >= r.lat ? 1 : -1) * dt * 6;
    }
    if (!r.finished && r.dist >= TRACK_LENGTH * LAPS) { r.finished = true; r.finishTime = race.time; }
  }
  const cp = Math.floor(p.dist / CHECKPOINT_EVERY);
  if (cp > race.checkpoint) { race.checkpoint = cp; race.nitro = Math.min(1, race.nitro + 0.35); }
  if (p.dist >= TRACK_LENGTH * LAPS) { race.finished = true; p.finished = true; p.finishTime = race.time; }
  return race;
}
export function formatTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}
