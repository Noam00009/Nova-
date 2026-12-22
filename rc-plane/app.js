import { VERSION, PLANE, BATTERIES, PARTS, SHOPPING, CUTTING, BUILD_STEPS, CHECKLIST, forces, takeoffSpeedKmh } from './core.js';

const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d'), labelsEl = $('labels');
const state = {
  yaw: -0.65, pitch: 0.32, zoom: 1, spin: false,
  wind: 35, throttle: 0.4, exploded: 0, xray: false,
  battery: '3s1800', selected: null, showForces: true, tunnel: true,
  target: [0, 0, 0],
};
const q = new URLSearchParams(location.search);
if (q.get('view') === 'side') { state.yaw = 0; state.pitch = 0.08; }
if (q.get('exploded')) state.exploded = Math.min(1, +q.get('exploded') / 100 || 0);
if (q.get('xray')) state.xray = true;
if (q.get('wind')) state.wind = +q.get('wind');
if (q.get('throttle')) state.throttle = +q.get('throttle') / 100;

// ---------- 3D helpers ----------
function rot(p) {
  let [x, y, z] = [p[0] - state.target[0], p[1] - state.target[1], p[2] - state.target[2]];
  const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
  let x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
  let y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
  return [x1, y1, z2];
}
let W = 0, H = 0, DPR = 1;
function resize() {
  const r = canvas.getBoundingClientRect();
  DPR = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height;
  canvas.width = W * DPR; canvas.height = H * DPR;
}
addEventListener('resize', resize);
function project(p) {
  const [x, y, z] = rot(p);
  const s = (Math.min(W, H) / 9.2) * state.zoom * (14 / (14 + z));
  return { x: W / 2 + x * s, y: H / 2 - y * s, z, s };
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
// box centred c, size s, returns polys
function box(c, s, color, part, alpha = 1) {
  const [x, y, z] = c, [a, b, d] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const v = [[-a,-b,-d],[a,-b,-d],[a,b,-d],[-a,b,-d],[-a,-b,d],[a,-b,d],[a,b,d],[-a,b,d]]
    .map(p => [p[0] + x, p[1] + y, p[2] + z]);
  const faces = [[0,1,2,3,.72],[4,5,6,7,1],[0,1,5,4,.55],[2,3,7,6,1.12],[1,2,6,5,.85],[0,3,7,4,.62]];
  return faces.map(f => ({ pts: f.slice(0, 4).map(i => v[i]), color: shade(color, f[4]), part, alpha }));
}
function prism(pts2d, z0, z1, color, part, alpha = 1) {
  // pts2d: [x,y] polygon extruded along z
  const a = pts2d.map(p => [p[0], p[1], z0]), b = pts2d.map(p => [p[0], p[1], z1]);
  const out = [
    { pts: a, color: shade(color, .8), part, alpha },
    { pts: b, color: shade(color, 1.05), part, alpha },
  ];
  for (let i = 0; i < pts2d.length; i++) {
    const j = (i + 1) % pts2d.length;
    out.push({ pts: [a[i], a[j], b[j], b[i]], color: shade(color, .92), part, alpha });
  }
  return out;
}
function disc(c, r, color, part, axis = 'x', alpha = 1) {
  const pts = [];
  for (let i = 0; i < 20; i++) {
    const t = i / 20 * Math.PI * 2, co = Math.cos(t) * r, si = Math.sin(t) * r;
    pts.push(axis === 'x' ? [c[0], c[1] + co, c[2] + si] : [c[0] + co, c[1] + si, c[2]]);
  }
  return [{ pts, color, part, alpha }];
}
const EXPLODE = {
  wing: [0, 1.3, 0], hatch: [-0.2, 2.1, 0], motor: [-1.1, 0, 0], prop: [-1.9, 0, 0],
  battery: [0, -1.25, 0], esc: [-0.9, -1.0, 0.7], receiver: [0.5, -1.15, -0.8],
  servos: [0.3, 0.9, 1.2], tail: [1.3, 0.4, 0], mainwheels: [0, -1.4, 1.0],
  nosewheel: [-1.0, -1.3, 0], fuselage: [0, 0, 0], cg: [0, 0, 0],
};
const ANCHOR = {
  wing: [0, 0.85, 3.4], fuselage: [1.6, 0.2, 0], hatch: [-0.1, 0.75, 0],
  motor: [-3.85, 0.25, 0], prop: [-4.25, 1.1, 0], battery: [-0.1, -0.6, 0],
  esc: [-2.7, 0.4, 0], receiver: [-1.75, 0.62, 0], servos: [0.1, 0.75, 2.2],
  tail: [3.35, 0.75, 0], mainwheels: [0.15, -1.25, 0.85], nosewheel: [-3.0, -1.2, 0],
  cg: [-0.45, 0.7, 0],
};
function off(part) {
  const e = EXPLODE[part] || [0, 0, 0], k = state.exploded;
  return [e[0] * k, e[1] * k, e[2] * k];
}
function move(polys, part) {
  const o = off(part);
  if (!o[0] && !o[1] && !o[2]) return polys;
  return polys.map(p => ({ ...p, pts: p.pts.map(v => [v[0] + o[0], v[1] + o[1], v[2] + o[2]]) }));
}

let propAngle = 0, fanAngle = 0;
function buildScene(t) {
  const polys = [], lines = [];
  const add = (arr, part) => polys.push(...move(arr, part));
  const fusAlpha = state.xray ? 0.16 : 1;
  // fuselage: tapered prism sections
  add(prism([[-3.75,-.45],[-3.75,.5],[-1,.58],[1.2,.5],[3.55,.18],[3.55,-.12],[1.2,-.5],[-1,-.55]], -.45, .45, '#2b6cb0', 'fuselage', fusAlpha), 'fuselage');
  // canopy stripe
  add(box([-1.9, .52, 0], [1.5, .16, .7], '#9fd8ff', 'fuselage', fusAlpha), 'fuselage');
  // hatch
  add(box([-0.1, .62, 0], [2.0, .1, .8], '#ff7a1a', 'hatch', state.xray ? .35 : 1), 'hatch');
  // wing with dihedral: two halves
  for (const sgn of [-1, 1]) {
    const z0 = sgn < 0 ? -5 : 0, z1 = sgn < 0 ? 0 : 5;
    const lift = .45;
    const w = prism([[-1, .62], [1, .62], [1, .74], [-1, .78]], z0, z1, '#38c8ff', 'wing');
    // apply dihedral by raising outer edge
    w.forEach(p => p.pts = p.pts.map(v => [v[0], v[1] + Math.abs(v[2]) / 5 * lift, v[2]]));
    add(w, 'wing');
    // aileron line
    lines.push({ pts: [[0.55, .78 + lift * .4, sgn * 2], [0.55, .78 + lift, sgn * 4.9]], color: '#0a2a40', part: 'wing' });
  }
  // tail
  add(prism([[2.75, .28], [3.95, .28], [3.95, .38], [2.75, .38]], -1.7, 1.7, '#38c8ff', 'tail'), 'tail');
  add(prism([[2.8, .3], [3.95, .3], [3.95, 1.55], [3.25, 1.55]], -.06, .06, '#ff7a1a', 'tail'), 'tail');
  // motor + prop
  add(box([-3.9, .05, 0], [.35, .55, .55], '#39465c', 'motor'), 'motor');
  propAngle += state.throttle * 0.9 + 0.02;
  const pa = propAngle;
  for (const sgn of [0, Math.PI]) {
    const dy = Math.cos(pa + sgn) * 1.15, dz = Math.sin(pa + sgn) * 1.15;
    add(prism([[-4.18, .05], [-4.1, .05]], -.09, .09, '#222', 'prop'), 'prop');
    lines.push({ pts: [[-4.15, .05, 0], [-4.15, .05 + dy, dz]], color: '#e8f2ff', width: 5, part: 'prop', move: true });
  }
  if (state.throttle > 0.05) add(disc([-4.16, .05, 0], 1.18, '#bfe6ff', 'prop', 'x', 0.10 + state.throttle * 0.12), 'prop');
  add(disc([-4.22, .05, 0], .17, '#ff7a1a', 'prop', 'x'), 'prop');
  // internals (visible in xray/exploded, faint otherwise hidden)
  const showIn = state.xray || state.exploded > 0.15 || ['battery','esc','receiver','servos'].includes(state.selected);
  if (showIn) {
    add(box([-0.1, -.08, 0], [2.0, .42, .62], '#ffd23f', 'battery'), 'battery'); // battery bay pack
    add(box([-0.1, .2, 0], [2.2, .08, .7], '#111', 'battery'), 'battery'); // strap
    add(box([-2.7, -.12, 0], [.8, .22, .5], '#37e08b', 'esc'), 'esc');
    add(box([-1.75, .18, 0], [.65, .18, .45], '#c792ff', 'receiver'), 'receiver');
    // fuselage servos + pushrods
    add(box([0.95, .05, .22], [.35, .3, .25], '#ff4d8d', 'servos'), 'servos');
    add(box([0.95, .05, -.22], [.35, .3, .25], '#ff4d8d', 'servos'), 'servos');
    lines.push({ pts: [[1.1, .15, .22], [3.6, .35, .1]], color: '#ffd9e8', width: 2, part: 'servos' });
    lines.push({ pts: [[1.1, .15, -.22], [3.7, .9, 0]], color: '#ffd9e8', width: 2, part: 'servos' });
    // wing servos
    for (const sgn of [-1, 1]) add(box([0.15, .68, sgn * 2.2], [.4, .16, .3], '#ff4d8d', 'servos'), 'servos');
  }
  // landing gear
  for (const sgn of [-1, 1]) {
    lines.push({ pts: [[-0.1, -.5, sgn * .3], [0.15, -1.2, sgn * .85]], color: '#c9d6ea', width: 4, part: 'mainwheels' });
    add(disc([0.15, -1.28, sgn * .88], .34, '#151a24', 'mainwheels', 'z'), 'mainwheels');
    add(disc([0.15, -1.28, sgn * .9], .15, '#9db2d0', 'mainwheels', 'z'), 'mainwheels');
  }
  lines.push({ pts: [[-3.0, -.45, 0], [-3.0, -1.25, 0]], color: '#c9d6ea', width: 4, part: 'nosewheel' });
  add(disc([-3.0, -1.35, 0], .27, '#151a24', 'nosewheel', 'z'), 'nosewheel');
  add(disc([-3.0, -1.35, .03], .12, '#9db2d0', 'nosewheel', 'z'), 'nosewheel');
  // CG marker
  add(disc([-0.45, .82, 0], .14, '#ffd23f', 'cg', 'z'), 'cg');
  return { polys, lines };
}

// airflow particles
const P = [];
for (let i = 0; i < 260; i++) P.push({ x: -9 + Math.random() * 18, y: -2.4 + Math.random() * 5.2, z: -4.6 + Math.random() * 9.2, s: .6 + Math.random() * .8 });
function airflow(dt) {
  const v = state.wind / 60;
  const segs = [];
  for (const p of P) {
    const speed = (1.2 + v * 7) * p.s;
    const ox = p.x, oy = p.y;
    p.x += speed * dt;
    // bend over wing
    if (Math.abs(p.z) < 5 && p.x > -2.2 && p.x < 1.6 && p.y > 0.2 && p.y < 2.2) {
      p.y += Math.sin((p.x + 2.2) / 3.8 * Math.PI) * dt * 1.1;
    }
    if (p.x > 1 && p.x < 8 && Math.abs(p.y - .7) < .8) p.y -= dt * .55; // downwash
    if (p.x > 9) { p.x = -9; p.y = -2.4 + Math.random() * 5.2; p.z = -4.6 + Math.random() * 9.2; }
    if (state.wind > 1) segs.push({ pts: [[ox, oy, p.z], [p.x, p.y, p.z]], color: p.x > 1.2 && Math.abs(p.y - .5) < 1 ? 'rgba(255,150,60,.55)' : 'rgba(120,210,255,.5)', width: 1.6 });
  }
  return segs;
}
function tunnelLines() {
  if (!state.tunnel) return [];
  const L = [], x0 = -7.4, x1 = 7.4, y0 = -2.5, y1 = 2.9, z0 = -4.9, z1 = 4.9;
  const c = 'rgba(90,160,220,.35)';
  for (const [y, z] of [[y0,z0],[y0,z1],[y1,z0],[y1,z1]]) L.push({ pts: [[x0,y,z],[x1,y,z]], color: c, width: 2 });
  for (const x of [x0, -4.5, 0, 4.5, x1]) {
    L.push({ pts: [[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1],[x,y0,z0]], color: c, width: 1.5 });
  }
  // honeycomb inlet
  for (let i = -4; i <= 4; i++) {
    L.push({ pts: [[x0, y0, i * 1.2], [x0, y1, i * 1.2]], color: 'rgba(120,200,255,.22)', width: 1 });
    L.push({ pts: [[x0, i * .65, z0], [x0, i * .65, z1]], color: 'rgba(120,200,255,.22)', width: 1 });
  }
  // floor grid
  for (let x = -8; x <= 8; x += 2) L.push({ pts: [[x, y0, z0], [x, y0, z1]], color: 'rgba(70,110,160,.25)', width: 1 });
  // fan at back
  fanAngle += state.wind / 60 * .5;
  for (let i = 0; i < 6; i++) {
    const a = fanAngle + i * Math.PI / 3;
    L.push({ pts: [[x1, .2, 0], [x1, .2 + Math.cos(a) * 2.4, Math.sin(a) * 2.4]], color: 'rgba(160,200,240,.4)', width: 3 });
  }
  return L;
}
function arrow(from, dir, len, color, label) {
  const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len];
  const head = .32;
  const side = Math.abs(dir[1]) > .5 ? [1, 0, 0] : [0, 1, 0];
  const b1 = [to[0] - dir[0] * head + side[0] * head * .45, to[1] - dir[1] * head + side[1] * head * .45, to[2]];
  const b2 = [to[0] - dir[0] * head - side[0] * head * .45, to[1] - dir[1] * head - side[1] * head * .45, to[2]];
  return { lines: [
    { pts: [from, to], color, width: 6 },
    { pts: [b1, to, b2], color, width: 6 },
  ], tip: to, label, color };
}
function forceArrows(f) {
  if (!state.showForces) return { lines: [], tips: [] };
  const cg = [-0.45, 0.1, 0];
  const sc = g => Math.min(3.4, .35 + Math.sqrt(Math.max(0, g)) / 18);
  const arr = [
    arrow(cg, [0, 1, 0], sc(f.liftG), '#37e08b', `Lift ${f.liftG}g`),
    arrow(cg, [0, -1, 0], sc(f.weightG), '#ffd23f', `Weight ${f.weightG}g`),
    arrow([-3.6, .05, 0], [-1, 0, 0], sc(f.thrustG), '#38c8ff', `Thrust ${f.thrustG}g`),
    arrow([1.2, .35, 0], [1, 0, 0], Math.max(.5, sc(f.dragG * 4)), '#ff4d4d', `Drag ${f.dragG}g`),
  ];
  return { lines: arr.flatMap(a => a.lines), tips: arr };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state.spin) state.yaw += dt * .5;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const f = forces({ windKmh: state.wind, throttle: state.throttle, batteryId: state.battery });
  const { polys, lines } = buildScene(now);
  const allLines = [...tunnelLines(), ...airflow(dt), ...lines.map(l => {
    if (!l.part) return l;
    const o = off(l.part);
    return { ...l, pts: l.pts.map(v => [v[0] + o[0], v[1] + o[1], v[2] + o[2]]) };
  })];
  const fa = forceArrows(f);
  allLines.push(...fa.lines);
  // draw polys painter
  const drawn = polys.map(p => {
    const pr = p.pts.map(project);
    return { ...p, pr, z: pr.reduce((s, v) => s + v.z, 0) / pr.length };
  }).sort((a, b) => b.z - a.z);
  for (const p of drawn) {
    ctx.beginPath();
    p.pr.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y));
    ctx.closePath();
    ctx.globalAlpha = p.alpha ?? 1;
    ctx.fillStyle = p.color; ctx.fill();
    ctx.globalAlpha = Math.min(1, (p.alpha ?? 1) + .25);
    ctx.strokeStyle = state.selected === p.part ? '#ff7a1a' : 'rgba(4,12,24,.55)';
    ctx.lineWidth = state.selected === p.part ? 2.4 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const l of allLines) {
    ctx.beginPath();
    l.pts.map(project).forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y));
    ctx.strokeStyle = l.color; ctx.lineWidth = l.width || 1.5; ctx.lineCap = 'round'; ctx.stroke();
  }
  updateLabels(fa);
  requestAnimationFrame(frame);
}
function updateLabels(fa) {
  const items = [];
  const showParts = state.exploded > .2 || state.xray || state.selected;
  if (showParts) {
    for (const part of PARTS) {
      if (state.xray && state.exploded <= .2 && !['battery','esc','receiver','servos','hatch','cg'].includes(part.id) && state.selected !== part.id) continue;
      if (state.selected && part.id !== state.selected && state.exploded <= .2 && !state.xray) continue;
      const a = ANCHOR[part.id]; if (!a) continue;
      const o = off(part.id);
      const pr = project([a[0] + o[0], a[1] + o[1], a[2] + o[2]]);
      if (pr.x < 0 || pr.x > W || pr.y < 0 || pr.y > H) continue;
      items.push({ x: pr.x, y: pr.y, text: part.name, hot: state.selected === part.id });
    }
  }
  for (const t of (state.exploded > .2 || state.xray) ? [] : (fa.tips || [])) {
    const pr = project(t.tip);
    items.push({ x: pr.x, y: pr.y, text: t.label, hot: t.label.startsWith('Drag') });
  }
  for (const i of items) { i.x = Math.max(58, Math.min(W - 58, i.x)); i.y = Math.max(16, Math.min(H - 14, i.y)); }
  items.sort((a, b) => a.y - b.y);
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < items.length; i++) {
    if (Math.abs(items[i].y - items[i - 1].y) < 21 && Math.abs(items[i].x - items[i - 1].x) < 118) items[i].y = items[i - 1].y + 21;
  }
  labelsEl.innerHTML = items.map(i =>
    `<span class="lbl${i.hot ? ' hot' : ''}" style="left:${i.x.toFixed(0)}px;top:${i.y.toFixed(0)}px">${i.text}</span>`).join('');
}

// ---------- UI ----------
function refreshForces() {
  const f = forces({ windKmh: state.wind, throttle: state.throttle, batteryId: state.battery });
  $('fLift').textContent = f.liftG + ' g';
  $('fWeight').textContent = f.weightG + ' g';
  $('fThrust').textContent = f.thrustG + ' g';
  $('fDrag').textContent = f.dragG + ' g';
  $('verdict').textContent = f.verdict + (f.accelerating ? ' · Thrust beats drag' : ' · Drag beats thrust');
  const bat = BATTERIES.find(b => b.id === state.battery);
  $('takeoffLine').textContent = `Takeoff speed about ${takeoffSpeedKmh(state.battery)} km/h · ${bat.label} · about ${bat.flightMin} min flight`;
  $('windVal').textContent = state.wind + ' km/h';
  $('thrVal').textContent = Math.round(state.throttle * 100) + '%';
  $('expVal').textContent = Math.round(state.exploded * 100) + '%';
}
$('wind').addEventListener('input', e => { state.wind = +e.target.value; refreshForces(); });
$('throttle').addEventListener('input', e => { state.throttle = +e.target.value / 100; refreshForces(); });
$('exploded').addEventListener('input', e => { state.exploded = +e.target.value / 100; refreshForces(); });
function setSlider(id, val) { $(id).value = val; }
function setView(v) {
  document.querySelectorAll('.views button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  if (v === 'side') { state.yaw = 0; state.pitch = .08; }
  if (v === 'top') { state.yaw = 0; state.pitch = 1.35; }
  if (v === 'front') { state.yaw = Math.PI / 2; state.pitch = .15; }
  if (v === 'iso') { state.yaw = -.65; state.pitch = .32; }
  state.target = [0, 0, 0]; state.zoom = 1;
}
document.querySelectorAll('.views button').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
$('btnDrag').addEventListener('click', () => {
  setView('side'); state.wind = 45; state.throttle = .4; state.exploded = 0; state.xray = false;
  setSlider('wind', 45); setSlider('throttle', 40); setSlider('exploded', 0);
  $('btnXray').classList.remove('on'); refreshForces();
  $('stageWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('btnPieces').addEventListener('click', () => {
  setView('iso'); state.exploded = 1; setSlider('exploded', 100); refreshForces();
  $('stageWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('btnXray').addEventListener('click', e => {
  state.xray = !state.xray; e.currentTarget.classList.toggle('on', state.xray);
  if (state.xray) { state.zoom = 1.25; state.target = [-0.6, 0, 0]; } else { state.zoom = 1; state.target = [0, 0, 0]; }
});
$('btnSpin').addEventListener('click', e => {
  state.spin = !state.spin; e.currentTarget.classList.toggle('on', state.spin);
});
$('btnInside').addEventListener('click', () => {
  state.xray = true; $('btnXray').classList.add('on'); setView('iso');
  state.zoom = 1.35; state.target = [-0.6, 0, 0];
  $('stageWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
// battery buttons
$('batRow').innerHTML = BATTERIES.map(b =>
  `<button type="button" data-bat="${b.id}" class="${b.id === state.battery ? 'on' : ''}">${b.label}</button>`).join('');
$('batRow').addEventListener('click', e => {
  const b = e.target.closest('[data-bat]'); if (!b) return;
  state.battery = b.dataset.bat;
  document.querySelectorAll('#batRow button').forEach(x => x.classList.toggle('on', x === b));
  refreshForces();
});
// parts list
$('partsList').innerHTML = PARTS.map(p => `<button type="button" data-part="${p.id}">${p.name}</button>`).join('');
function selectPart(id) {
  state.selected = id;
  document.querySelectorAll('#partsList button').forEach(x => x.classList.toggle('on', x.dataset.part === id));
  const p = PARTS.find(x => x.id === id);
  $('partInfo').innerHTML = `<b>${p.name}</b> · ${p.size}<br><span class="muted">${p.spec}</span>`;
  if (['battery', 'esc', 'receiver', 'servos'].includes(id)) { state.xray = true; $('btnXray').classList.add('on'); }
  const a = ANCHOR[id]; if (a) { state.target = [...a]; state.zoom = 1.5; }
  $('stageWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
$('partsList').addEventListener('click', e => {
  const b = e.target.closest('[data-part]'); if (b) selectPart(b.dataset.part);
});
// info sections
$('keyNums').innerHTML = [
  ['Wingspan', PLANE.wingspanCm + ' cm'], ['Length', PLANE.lengthCm + ' cm'],
  ['CG point', PLANE.cgFromLeadingEdgeCm + ' cm'], ['Takeoff', takeoffSpeedKmh() + ' km/h'],
  ['Motor', '2212 1400KV'], ['Battery', '3S LiPo'],
].map(([k, v]) => `<div class="num"><span>${k}</span><b>${v}</b></div>`).join('');
const rows = arr => arr.map(([a, b]) => `<div class="row"><b>${a}</b><span>${b}</span></div>`).join('');
$('shopping').innerHTML = rows(SHOPPING);
$('cutting').innerHTML = rows(CUTTING);
$('buildSteps').innerHTML = BUILD_STEPS.map(s => `<li>${s}</li>`).join('');
$('checklist').innerHTML = CHECKLIST.map(s => `<li>${s}</li>`).join('');
$('verBadge').textContent = VERSION.replace('rcplane-', '');
$('partInfo').innerHTML = '<span class="muted">Tap a piece above. Battery, ESC, receiver and servos turn on X-ray so you can see them inside.</span>';

// drag / pinch
const pointers = new Map(); let pinchD = 0;
canvas.addEventListener('pointerdown', e => { pointers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) {
    state.yaw += (e.clientX - prev[0]) * .008;
    state.pitch = Math.max(-1.2, Math.min(1.45, state.pitch + (e.clientY - prev[1]) * .006));
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinchD) state.zoom = Math.max(.55, Math.min(2.6, state.zoom * d / pinchD));
    pinchD = d;
  }
});
const endP = e => { pointers.delete(e.pointerId); pinchD = 0; };
canvas.addEventListener('pointerup', endP);
canvas.addEventListener('pointercancel', endP);
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  state.zoom = Math.max(.55, Math.min(2.6, state.zoom * (e.deltaY < 0 ? 1.08 : .93)));
}, { passive: false });

if (q.get('view')) setView(q.get('view'));
if (state.exploded) setSlider('exploded', state.exploded * 100);
setSlider('wind', state.wind); setSlider('throttle', state.throttle * 100);
if (state.xray) $('btnXray').classList.add('on');
resize(); refreshForces();
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
