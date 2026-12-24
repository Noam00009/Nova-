import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { VERSION, TECHNIQUES, centerX, centerSlope, makeRace, stepRace, positionOf, lapOf, formatTime, LAPS, TRACK_LENGTH } from './core.js';
console.log(VERSION);
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);

// ---------- procedural textures (technique 1,2,3,4 sources) ----------
function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noiseField(ctx, size, base, amp, octaves = 5) {
  const img = ctx.createImageData(size, size);
  const grids = [];
  for (let o = 0; o < octaves; o++) {
    const n = 4 * 2 ** o, g = new Float32Array((n + 1) * (n + 1));
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    grids.push({ n, g });
  }
  const sample = (g, n, x, y) => {
    const fx = x * n, fy = y * n, ix = Math.floor(fx) % n, iy = Math.floor(fy) % n;
    const tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const at = (a, b) => g[((b % n) * (n + 1)) + (a % n)];
    return at(ix, iy) * (1 - sx) * (1 - sy) + at(ix + 1, iy) * sx * (1 - sy) +
           at(ix, iy + 1) * (1 - sx) * sy + at(ix + 1, iy + 1) * sx * sy;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, w = 0.55, tot = 0;
    for (const { n, g } of grids) { v += sample(g, n, x / size, y / size) * w; tot += w; w *= 0.55; }
    v /= tot;
    const i = (y * size + x) * 4, d = (v - 0.5) * amp;
    img.data[i] = base[0] + d; img.data[i + 1] = base[1] + d * 0.8; img.data[i + 2] = base[2] + d * 0.55; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
// 1. Procedural noise sand
const sandTex = canvasTex(512, (ctx, s) => {
  noiseField(ctx, s, [190, 126, 68], 58);
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = Math.random() < .5 ? '#8a5426' : '#e8b877'; ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
}, 90);
const roadTex = canvasTex(256, (ctx, s) => {
  noiseField(ctx, s, [122, 84, 52], 70);
  ctx.fillStyle = 'rgba(60,38,20,.55)'; ctx.fillRect(s * .18, 0, s * .13, s); ctx.fillRect(s * .69, 0, s * .13, s);
}, 1);
roadTex.repeat.set(1, 1);
// 2. Normal map from crack heightfield
const rockNormalTex = (() => {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d'); noiseField(ctx, s, [128, 128, 128], 90);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath(); let x = Math.random() * s, y = Math.random() * s; ctx.moveTo(x, y);
    for (let j = 0; j < 7; j++) { x += (Math.random() - .5) * 70; y += (Math.random() - .5) * 70; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  const src = ctx.getImageData(0, 0, s, s).data, out = ctx.createImageData(s, s);
  const h = (x, y) => src[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * 2.2, dy = (h(x, y - 1) - h(x, y + 1)) * 2.2;
    const inv = 1 / Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
    out.data[i] = (dx * inv * .5 + .5) * 255; out.data[i + 1] = (dy * inv * .5 + .5) * 255;
    out.data[i + 2] = (inv * .5 + .5) * 255; out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
// 3. Roughness map: dark = shiny chrome patches, bright = rough rust
const roughTex = canvasTex(256, (ctx, s) => {
  noiseField(ctx, s, [200, 200, 200], 60);
  for (let i = 0; i < 90; i++) {
    const g = ctx.createRadialGradient(Math.random() * s, Math.random() * s, 2, Math.random() * s, Math.random() * s, 14 + Math.random() * 42);
    g.addColorStop(0, 'rgba(25,25,25,.95)'); g.addColorStop(1, 'rgba(25,25,25,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  }
});
roughTex.colorSpace = THREE.NoColorSpace;
const rustTex = canvasTex(256, (ctx, s) => noiseField(ctx, s, [128, 74, 44], 110));
// 4. AO map: dark crevices
const aoTex = canvasTex(256, (ctx, s) => {
  noiseField(ctx, s, [235, 235, 235], 40);
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * s, y = Math.random() * s, r = 8 + Math.random() * 38;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
});
aoTex.colorSpace = THREE.NoColorSpace;

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 5
renderer.toneMapping = THREE.ACESFilmicToneMapping; // 12
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd97c3e);
scene.fog = new THREE.FogExp2(0xd98a52, 0.0031); // 10
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 900);
const sun = new THREE.DirectionalLight(0xffe3b3, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
sun.shadow.camera.far = 260; sun.shadow.bias = -0.0006; sun.shadow.radius = 4;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xffd9a8, 0x7a4a26, 0.62));
// 11. Emissive bloom via additive glow sprites (bloom post pass renders black on some GPUs)
const glowTex = canvasTex(128, (ctx,s)=>{ const gr=ctx.createRadialGradient(s/2,s/2,2,s/2,s/2,s/2); gr.addColorStop(0,'rgba(255,190,90,1)'); gr.addColorStop(0.35,'rgba(255,110,20,.55)'); gr.addColorStop(1,'rgba(255,80,0,0)'); ctx.fillStyle=gr; ctx.fillRect(0,0,s,s); });
const glowSprites = [];
function addGlow(parent, x, y, z, scale) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }));
  sp.position.set(x,y,z); sp.scale.setScalar(scale); parent.add(sp); glowSprites.push(sp); return sp;
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- materials ----------
const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xffffff, roughness: 1 });
const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a6a48, roughness: .95, normalMap: rockNormalTex, normalScale: new THREE.Vector2(1.6, 1.6), aoMap: aoTex, aoMapIntensity: 1.15 });
const cliffMat = new THREE.MeshStandardMaterial({ color: 0x8a5638, roughness: 1, normalMap: rockNormalTex, normalScale: new THREE.Vector2(2.4, 2.4), aoMap: aoTex, aoMapIntensity: 1.3 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 1, roughness: 1, roughnessMap: roughTex, envMapIntensity: 1.4 });
const rustMat = new THREE.MeshStandardMaterial({ map: rustTex, metalness: .35, roughness: 1, roughnessMap: roughTex, aoMap: aoTex, aoMapIntensity: .9 });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: .95, aoMap: aoTex });
// environment reflections for chrome (simple gradient env)
{
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xf7b267);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
}
// 9. Fresnel rim shader
const fresnelMats = [];
function fresnelMat(color) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOn: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uOn; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); vec3 base = uColor * 0.32; gl_FragColor = vec4(base + uColor * f * 1.7 * uOn, 1.0); }',
  });
  fresnelMats.push(m); return m;
}
// 6. Subsurface-scattering flag shader (backlit translucency)
const flagUniforms = { uTime: { value: 0 }, uOn: { value: 1 }, uSun: { value: new THREE.Vector3(0.5, 0.35, -1).normalize() } };
const flagMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: flagUniforms,
  vertexShader: 'uniform float uTime; varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.x * 9.0 - uTime * 7.0) * 0.16 * uv.x; p.y += sin(uv.x * 6.0 - uTime * 5.0) * 0.05 * uv.x; vec4 w = modelMatrix * vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform float uOn; uniform vec3 uSun; varying vec2 vUv; varying vec3 vW; void main(){ vec3 cloth = mix(vec3(0.72,0.16,0.05), vec3(0.95,0.45,0.08), vUv.x); float stripes = step(0.5, fract(vUv.y * 3.0)) * 0.18; cloth -= stripes; vec3 V = normalize(cameraPosition - vW); float back = pow(max(dot(V, -uSun), 0.0), 3.0); vec3 glow = vec3(1.0, 0.42, 0.1) * back * 1.5 * uOn; gl_FragColor = vec4(cloth * (0.55 + 0.45 * vUv.x) + glow, 1.0); }',
});

// ---------- world geometry ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), sandMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// road ribbon, rebuilt around player
const ROAD_SEGS = 90, ROAD_STEP = 8;
const roadGeo = new THREE.BufferGeometry();
const roadPos = new Float32Array((ROAD_SEGS + 1) * 2 * 3), roadUv = new Float32Array((ROAD_SEGS + 1) * 2 * 2);
const roadIdx = [];
for (let i = 0; i < ROAD_SEGS; i++) { const a = i * 2; roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
roadGeo.setIndex(roadIdx);
roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUv, 2));
const road = new THREE.Mesh(roadGeo, roadMat); road.receiveShadow = true; road.frustumCulled = false; scene.add(road);
function updateRoad(fromDist) {
  for (let i = 0; i <= ROAD_SEGS; i++) {
    const d = fromDist + i * ROAD_STEP, cx = centerX(d), s = centerSlope(d);
    const inv = 1 / Math.hypot(1, s), px = inv, pz = -s * inv; // perpendicular in xz (z=-d)
    const hw = 7.6;
    roadPos.set([cx - px * hw, 0.03, -d - pz * hw * -1, cx + px * hw, 0.03, -d + pz * hw * -1], i * 6);
    roadUv.set([0, d / 14, 1, d / 14], i * 4);
  }
  roadGeo.attributes.position.needsUpdate = true;
  roadGeo.attributes.uv.needsUpdate = true;
  roadGeo.computeVertexNormals();
}
// scattered props, recycled by segment
const rng = seed => { let x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };
const rockGeo = new THREE.DodecahedronGeometry(1, 0);
const spikeGeo = new THREE.ConeGeometry(0.32, 2.6, 7);
const props = [];
for (let i = 0; i < 130; i++) {
  const kind = i % 5;
  let mesh;
  if (kind < 2) { mesh = new THREE.Mesh(rockGeo, rockMat); const s = 0.8 + rng(i) * 2.6; mesh.scale.set(s, s * (0.6 + rng(i + 9)), s); }
  else if (kind === 2) { mesh = new THREE.Mesh(rockGeo, cliffMat); mesh.scale.set(7 + rng(i) * 9, 6 + rng(i + 3) * 10, 7); }
  else if (kind === 3) { mesh = new THREE.Mesh(spikeGeo, fresnelMat(0xffc46b)); }
  else { // dead tree / scrap pole
    mesh = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, 4.4, 6), rustMat); trunk.position.y = 2.2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.4, 5), rustMat);
    arm.position.set(0.8, 3.6, 0); arm.rotation.z = -1.1;
    mesh.add(trunk, arm);
  }
  mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(mesh); props.push({ mesh, kind, slot: i });
}
function placeProps(playerDist) {
  const segLen = 16, base = Math.floor((playerDist - 40) / segLen);
  for (const p of props) {
    const seg = base + p.slot;
    const d = seg * segLen + rng(seg * 3 + p.kind) * 10;
    const side = rng(seg * 7 + p.kind) < 0.5 ? -1 : 1;
    const off = p.kind === 2 ? 42 + rng(seg) * 46 : 12 + rng(seg * 5) * 30;
    p.mesh.position.set(centerX(d) + side * off, p.kind === 3 ? 1.3 : 0, -d);
    p.mesh.rotation.y = rng(seg * 11) * 6.28;
  }
}
// flags on poles beside road (subsurface)
const flags = [];
for (let i = 0; i < 10; i++) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.4, 6), rustMat);
  pole.position.y = 2.7; pole.castShadow = true;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.25, 14, 4), flagMat);
  cloth.position.set(1.18, 4.6, 0);
  g.add(pole, cloth); scene.add(g); flags.push(g);
}
// 7+8. water pool: planar reflector + caustics overlay + sunken rocks
const reflector = new Reflector(new THREE.CircleGeometry(15, 36), {
  clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, color: 0x9db8b0,
});
reflector.rotation.x = -Math.PI / 2; reflector.position.y = 0.06; scene.add(reflector);
const plainWater = new THREE.Mesh(new THREE.CircleGeometry(15, 36),
  new THREE.MeshStandardMaterial({ color: 0x2e6f73, roughness: .25, metalness: .1, transparent: true, opacity: .92 }));
plainWater.rotation.x = -Math.PI / 2; plainWater.position.y = 0.05; plainWater.visible = false; scene.add(plainWater);
const causticsUniforms = { uTime: { value: 0 }, uOn: { value: 1 } };
const caustics = new THREE.Mesh(new THREE.CircleGeometry(14.6, 36), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: causticsUniforms,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uTime; uniform float uOn; varying vec2 vUv; float caust(vec2 p, float t){ vec2 i = p; float c = 1.0; float inten = .005; for (int n = 0; n < 4; n++){ float tt = t * (1.0 - (3.5 / float(n+1))); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1.0/length(vec2(p.x / (sin(i.x+tt)/inten), p.y / (cos(i.y+tt)/inten))); } c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 7.0); } void main(){ float c = caust(vUv * 14.0, uTime * 0.55); gl_FragColor = vec4(vec3(0.75, 0.95, 1.0) * c, c * 0.75 * uOn); }',
}));
caustics.rotation.x = -Math.PI / 2; caustics.position.y = 0.12; scene.add(caustics);
const poolRocks = new THREE.Group();
for (let i = 0; i < 9; i++) {
  const r = new THREE.Mesh(rockGeo, rockMat);
  r.position.set((rng(i + 40) - .5) * 20, -0.4, (rng(i + 80) - .5) * 20);
  const s = 1 + rng(i) * 2.2; r.scale.set(s, s * .55, s); r.castShadow = true;
  poolRocks.add(r);
}
scene.add(poolRocks);
// 10. volumetric dust sheets + dust particles
const dustSheets = [];
const dustMat = new THREE.MeshBasicMaterial({ color: 0xb97a44, transparent: true, opacity: 0.05, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending });
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 15), dustMat);
  scene.add(m); dustSheets.push(m);
}
const DUST_N = 420, dustPos = new Float32Array(DUST_N * 3);
for (let i = 0; i < DUST_N; i++) dustPos.set([(Math.random() - .5) * 70, Math.random() * 9, (Math.random() - .5) * 90], i * 3);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffcf9e, size: 0.55, map: glowTex, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);
// sun disc (bloom source)
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(17, 24),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.05, 0.55), fog: false }));
scene.add(sunDisc); addGlow(sunDisc, 0, 0, 1, 64);
// checkpoint arch
const arch = new THREE.Group();
{
  const post = new THREE.CylinderGeometry(0.35, 0.35, 8, 8);
  const l = new THREE.Mesh(post, rustMat); l.position.set(-8.4, 4, 0);
  const r = new THREE.Mesh(post, rustMat); r.position.set(8.4, 4, 0);
  const top = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.5, 0.7), chromeMat); top.position.y = 8;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.25), flagMat); sign.position.set(0, 6.9, 0.4);
  arch.add(l, r, top, sign);
  arch.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
scene.add(arch);

// ---------- cars ----------
function buildCar(color, isPlayer) {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, metalness: .55, roughness: .8, roughnessMap: roughTex, aoMap: aoTex, aoMapIntensity: .8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.62, 4.5), paint); body.position.y = 0.72;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 1.1), rustMat); nose.position.set(0, 0.58, -2.55);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x1c2126, metalness: .8, roughness: .3, roughnessMap: roughTex }));
  cabin.position.set(0, 1.32, 0.25);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 0.3), chromeMat); bumper.position.set(0, 0.5, -3.05);
  const bullbar = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 18, Math.PI), chromeMat);
  bullbar.position.set(0, 0.62, -3.15); bullbar.rotation.z = 0;
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.65), rustMat); spoiler.position.set(0, 1.42, 2.25);
  car.add(body, nose, cabin, bumper, bullbar, spoiler);
  // spikes with fresnel rim (9)
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 6), fresnelMat(0xffd28a));
    sp.position.set(-0.8 + i * 0.4, 1.32, -1.5); sp.rotation.x = -0.5; car.add(sp);
  }
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.4, 14);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.44, 10);
  for (const [x, z] of [[-0.98, -1.55], [0.98, -1.55], [-0.98, 1.55], [0.98, 1.55]]) {
    const w = new THREE.Group();
    const tyre = new THREE.Mesh(wheelGeo, tyreMat); tyre.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(hubGeo, chromeMat); hub.rotation.z = Math.PI / 2;
    w.add(tyre, hub); w.position.set(x, 0.46, z); car.add(w); wheels.push(w);
  }
  // exhaust flame (11 emissive bloom)
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.85, 0.22), transparent: true, opacity: .95 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.4, 10), flameMat);
  flame.rotation.x = Math.PI / 2; flame.position.set(0.55, 0.48, 3.3); flame.visible = false;
  const flame2 = flame.clone(); flame2.position.x = -0.55;
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2; exhaust.position.set(0.55, 0.48, 2.45);
  const exhaust2 = exhaust.clone(); exhaust2.position.x = -0.55;
  car.add(flame, flame2, exhaust, exhaust2);
  addGlow(car, 0.55, 0.5, 3.1, 2.6); addGlow(car, -0.55, 0.5, 3.1, 2.6);
  car.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(car);
  return { group: car, wheels, flames: [flame, flame2], flameMat, paint };
}
let race = makeRace();
const playerCar = buildCar(race.player.color, true);
const aiCars = race.ai.map(r => buildCar(r.color, false));
function placeCar(car, racer, steerVis = 0) {
  const d = racer.dist;
  car.group.position.set(centerX(d) + racer.lat, 0, -d);
  car.group.rotation.y = -Math.atan(centerSlope(d)) + steerVis * -0.16;
  car.group.rotation.z = steerVis * 0.05;
}

// ---------- FX toggles (the 12) ----------
const fx = Object.fromEntries(TECHNIQUES.map(([id]) => [id, true]));
function applyFx() {
  sandMat.map = fx.noise ? sandTex : null; sandMat.color.set(fx.noise ? 0xffffff : 0xd97c2e); sandMat.needsUpdate = true;
  roadMat.map = fx.noise ? roadTex : null; roadMat.color.set(fx.noise ? 0xffffff : 0xa9743f); roadMat.needsUpdate = true;
  for (const m of [rockMat, cliffMat]) { m.normalMap = fx.normal ? rockNormalTex : null; m.needsUpdate = true; }
  chromeMat.roughnessMap = fx.roughness ? roughTex : null; chromeMat.roughness = fx.roughness ? 1 : 0.55; chromeMat.needsUpdate = true;
  rustMat.roughnessMap = fx.roughness ? roughTex : null; rustMat.roughness = fx.roughness ? 1 : 0.55; rustMat.needsUpdate = true;
  for (const m of [rockMat, cliffMat, rustMat, tyreMat]) { m.aoMap = fx.ao ? aoTex : null; m.needsUpdate = true; }
  renderer.shadowMap.enabled = fx.shadows; sun.castShadow = fx.shadows;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  flagUniforms.uOn.value = fx.subsurface ? 1 : 0;
  reflector.visible = fx.reflection; plainWater.visible = !fx.reflection;
  caustics.visible = fx.caustics; causticsUniforms.uOn.value = fx.caustics ? 1 : 0;
  for (const m of fresnelMats) m.uniforms.uOn.value = fx.fresnel ? 1 : 0;
  scene.fog = fx.fog ? new THREE.FogExp2(0xd98a52, 0.0031) : null;
  for (const s of dustSheets) s.visible = fx.fog;
  dust.visible = fx.fog;
  for (const s of glowSprites) s.visible = fx.bloom;
  for (const c of [playerCar, ...aiCars]) c.flameMat.color.setRGB(...(fx.bloom ? [2.1, 0.85, 0.22] : [0.9, 0.4, 0.1]));
  renderer.toneMapping = fx.aces ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  document.querySelectorAll('.switch').forEach(sw => sw.classList.toggle('on', !!fx[sw.dataset.id]));
}
const fxList = $('fxList');
TECHNIQUES.forEach(([id, name, desc], i) => {
  const row = document.createElement('div'); row.className = 'fxItem';
  row.innerHTML = `<div class="n">${i + 1}</div><div class="t"><b>${name}</b><span>${desc}</span></div>`;
  const sw = document.createElement('button'); sw.className = 'switch on'; sw.dataset.id = id;
  sw.setAttribute('aria-label', name);
  sw.onclick = () => { fx[id] = !fx[id]; applyFx(); toast(name + (fx[id] ? ' on' : ' off')); };
  row.appendChild(sw); fxList.appendChild(row);
});
$('fxFlat').onclick = () => { for (const k in fx) fx[k] = false; applyFx(); toast('Flat. Like typing make it realistic.'); };
$('fxAll').onclick = () => { for (const k in fx) fx[k] = true; applyFx(); toast('All 12 on'); };
let toastTimer;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 1800); }
$('fxBtn').onclick = () => $('fxPanel').classList.toggle('hidden');

$('fxClose').onclick = () => $('fxPanel').classList.add('hidden');
if (params.get('flat')) for (const k in fx) fx[k] = false;
for (const k of (params.get('off')||'').split(',')) if (k in fx) fx[k]=false;
applyFx();
if (params.get('fx')) $('fxPanel').classList.remove('hidden');

// ---------- input ----------
const input = { gas: 0, brake: 0, steer: 0, nitro: false };
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === 'Shift') keys.shift = true; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') keys.shift = false; });
function bindBtn(id, on, off) {
  const el = $(id);
  const start = e => { e.preventDefault(); el.classList.add('on'); on(); };
  const end = e => { e.preventDefault(); el.classList.remove('on'); off(); };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('pointerleave', end);
  el.addEventListener('contextmenu', e => e.preventDefault());
}
let touchSteer = 0;
bindBtn('btnLeft', () => touchSteer = -1, () => { if (touchSteer < 0) touchSteer = 0; });
bindBtn('btnRight', () => touchSteer = 1, () => { if (touchSteer > 0) touchSteer = 0; });
bindBtn('btnGas', () => input.gas = 1, () => input.gas = 0);
bindBtn('btnBrake', () => input.brake = 1, () => input.brake = 0);
bindBtn('btnNitro', () => input.nitro = true, () => input.nitro = false);
function readInput() {
  const demo = params.get('demo');
  input.steer = touchSteer + ((keys.arrowright || keys.d) ? 1 : 0) - ((keys.arrowleft || keys.a) ? 1 : 0);
  if (demo) input.steer = Math.sin(performance.now() * 0.0006) * 0.5;
  input.steer = Math.max(-1, Math.min(1, input.steer));
  if (keys.arrowup || keys.w) input.gas = 1; else if (!demo && input.gas && !document.querySelector('#btnGas.on')) input.gas = 0;
  if (demo) input.gas = 1;
  if (keys.arrowdown || keys.s) input.brake = 1; else if (input.brake && !document.querySelector('#btnBrake.on')) input.brake = 0;
  input.nitro = input.nitro || !!keys.shift || (demo && race.nitro > 0.55);
  if (!keys.shift && !document.querySelector('#btnNitro.on') && !demo) input.nitro = false;
}

// ---------- race flow ----------
let state = 'menu', countdown = 0, lastCheckpointShown = 0;
function startRace() {
  race = makeRace();
  $('menu').classList.add('hidden'); $('finish').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('touch').classList.remove('hidden');
  state = 'countdown'; countdown = 3.6; lastCheckpointShown = 0;
}
$('startBtn').onclick = startRace;
$('againBtn').onclick = startRace;
// Guided comparison uses the menu's moving camera and leaves race controls untouched.
const tour = document.createElement('section');
tour.style.cssText = 'position:fixed;z-index:12;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));width:min(94vw,430px);background:#140d08ed;border-top:3px solid #ff9100;padding:12px 16px';
tour.innerHTML = '<strong aria-live="polite"></strong><div style="font-size:14px;margin:4px 0 10px"></div><nav style="display:flex;gap:5px"><button>Back</button><button>Pause</button><button>Next</button><button>Done</button></nav>';
tour.hidden = true;
document.body.append(tour);
const [back, pause, next, done] = tour.querySelectorAll('button');
for (const button of [back,pause,next,done]) button.style.cssText = 'flex:1;background:#39291e;color:white;font-weight:700;height:42px;border-radius:5px';
done.style.background = '#a94200';
let step = 0, timer;
function showStep(index, playing) {
  clearTimeout(timer);
  step = index;
  const [,title,caption] = TECHNIQUES[index-1] || ['', 'Flat desert', 'All effects off. Watch the same race change.'];
  tour.querySelector('strong').textContent = index + ' / ' + TECHNIQUES.length + '   ·   ' + title;
  tour.querySelector('div').textContent = caption;
  TECHNIQUES.forEach(([key], i) => { fx[key] = i < index; });
  applyFx();
  back.disabled = !index;
  back.style.opacity = index ? 1 : .4;
  const end = index === TECHNIQUES.length;
  next.textContent = end ? 'Replay' : 'Next';
  pause.disabled = end;
  pause.style.visibility = end ? 'hidden' : 'visible';
  pause.textContent = playing ? 'Pause' : 'Play';
  if (playing && !end) timer = setTimeout(() => showStep(index+1,true), 3000);
}
function beginTour() {
  for (const id of ['menu','fxPanel','fxBtn']) $(id).classList.add('hidden');
  tour.hidden = false;
  showStep(0,true);
}
back.onclick = () => showStep(step-1,false);
next.onclick = () => step === TECHNIQUES.length ? beginTour() : showStep(step+1,false);
pause.onclick = () => showStep(step,pause.textContent === 'Play');
done.onclick = () => {
  clearTimeout(timer);
  tour.hidden = true;
  for (const id of ['menu','fxBtn']) $(id).classList.remove('hidden');
};
$('menuFxBtn').textContent = 'Watch the 12 effects';
$('menuFxBtn').onclick = beginTour;
const settings = document.createElement('button');
settings.className = 'ghost';
const compactMenu = document.createElement('style');
compactMenu.textContent = '@media(max-height:540px){#menu{padding-bottom:12px;overflow:auto;justify-content:safe center}#menu h1{font-size:10vh}#menu .tag{margin:6px}#menu .ghost,#menu #startBtn{margin-top:6px;padding:9px 16px}}';
document.head.append(compactMenu);
settings.textContent = 'Graphics settings';
settings.onclick = () => $('fxPanel').classList.remove('hidden');
$('menu').querySelector('.hint').replaceWith(settings);
$('menu').querySelector('.tag').innerHTML = '6 cars · 3 laps<br>Touch controls or WASD / arrows · Shift for nitro';
if (params.has('tour') && !params.get('demo')) beginTour();
if (params.get('demo')) startRace();
function banner(text, ms = 1100) {
  const b = $('banner'); b.textContent = text; b.classList.remove('hidden');
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.add('hidden'), ms);
}

// ---------- main loop ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsTime = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  // auto quality with DPR floor (never pixelated), recovers
  fpsAcc += dt; fpsN++; fpsTime += dt;
  if (fpsTime > 2.5) {
    const fps = fpsN / fpsAcc;
    if (fps < 42 && pixelRatio > 1.25) { pixelRatio = Math.max(1.25, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); }
    else if (fps > 57 && pixelRatio < Math.min(devicePixelRatio || 1, 2)) { pixelRatio = Math.min(2, pixelRatio + 0.25); renderer.setPixelRatio(pixelRatio); }
    fpsAcc = 0; fpsN = 0; fpsTime = 0;
  }
  readInput();
  if (state === 'countdown') {
    countdown -= dt;
    const n = Math.ceil(countdown - 0.6);
    banner(countdown > 0.6 ? String(Math.max(1, n)) : 'GO!', 300);
    if (countdown <= 0) { state = 'race'; banner('GO!', 700); }
  } else if (state === 'race') {
    const beforeCp = race.checkpoint;
    stepRace(race, input, dt);
    if (race.checkpoint > beforeCp) banner(race.checkpoint % 4 === 0 && race.player.dist < TRACK_LENGTH * LAPS ? 'LAP ' + lapOf(race.player.dist) : 'CHECKPOINT +NITRO', 1000);
    if (race.finished) {
      state = 'finished';
      const pos = positionOf(race);
      $('finishTitle').textContent = pos === 1 ? 'YOU WIN' : 'Finished ' + pos + (pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th');
      $('finishText').textContent = 'Time ' + formatTime(race.player.finishTime) + ' · Position ' + pos + ' of 6';
      $('finish').classList.remove('hidden'); $('touch').classList.add('hidden');
    }
  } else if (state === 'menu') {
    race.player.dist += dt * 14; // slow attract drive
    race.player.lat = Math.sin(now * 0.0004) * 2;
    race.ai.forEach((r, i) => { r.dist = race.player.dist + 14 + i * 11; r.lat = Math.sin(now * 0.0005 + i * 2) * 3.4; });
  }
  const p = race.player, t = now / 1000;
  flagUniforms.uTime.value = t; causticsUniforms.uTime.value = t;
  placeCar(playerCar, p, input.steer);
  race.ai.forEach((r, i) => placeCar(aiCars[i], r));
  const speedVis = state === 'menu' ? 14 : p.speed;
  for (const c of [playerCar, ...aiCars]) for (const w of c.wheels) w.rotation.x -= speedVis * dt / 0.46;
  const boosting = state === 'race' && input.nitro && input.gas > 0 && race.nitro > 0;
  for (const f of playerCar.flames) { f.visible = boosting || (state === 'race' && input.gas > 0 && p.speed > 8); const s = boosting ? 1.5 + Math.sin(t * 40) * .25 : 0.45; f.scale.set(s, s, s); }
  aiCars.forEach((c, i) => { for (const f of c.flames) { f.visible = state !== 'menu'; f.scale.setScalar(0.5 + Math.sin(t * 30 + i) * .12); } });
  // camera chase
  const camD = p.dist - 13.5, camX = centerX(camD) + p.lat * 0.72;
  camera.position.set(camX, 6.4, -camD);
  camera.lookAt(centerX(p.dist + 16) + p.lat * 0.9, 1.5, -(p.dist + 16));
  if (boosting) camera.fov = Math.min(70, camera.fov + dt * 22); else camera.fov = Math.max(62, camera.fov - dt * 22);
  camera.updateProjectionMatrix();
  // world follows player
  ground.position.set(centerX(p.dist), 0, -p.dist);
  sandTex.offset.set(centerX(p.dist) / (700 / 90), p.dist / (700 / 90));
  updateRoad(Math.floor((p.dist - 30) / ROAD_STEP) * ROAD_STEP);
  placeProps(p.dist);
  flags.forEach((f, i) => {
    const seg = Math.floor(p.dist / 130) + i, d = seg * 130 + 40, side = seg % 2 ? 1 : -1;
    f.position.set(centerX(d) + side * 10.5, 0, -d);
    f.rotation.y = side > 0 ? Math.PI : 0;
  });
  const poolSeg = Math.floor((p.dist + 90) / 420), poolD = poolSeg * 420 + 210;
  const poolX = centerX(poolD) + 26;
  for (const o of [reflector, plainWater, caustics]) o.position.set(poolX, o.position.y, -poolD);
  poolRocks.position.set(poolX, 0, -poolD);
  dustSheets.forEach((s, i) => {
    const d = p.dist + 30 + i * 26;
    s.position.set(centerX(d) + Math.sin(t * .3 + i) * 8, 6.5, -d);
    s.rotation.y = Math.sin(i * 2.3) * 0.5;
  });
  dust.position.set(centerX(p.dist), 0, -p.dist - 30);
  dust.rotation.y = t * 0.014;
  const archD = (Math.floor(p.dist / 600) + 1) * 600;
  arch.position.set(centerX(archD), 0, -archD);
  arch.rotation.y = -Math.atan(centerSlope(archD));
  sun.position.set(centerX(p.dist) + 55, 72, -p.dist - 95);
  sun.target.position.set(centerX(p.dist), 0, -p.dist);
  sunDisc.position.set(centerX(p.dist + 380) + 85, 105, -(p.dist + 380));
  sunDisc.lookAt(camera.position);
  // HUD
  if (state !== 'menu') {
    $('posNum').textContent = positionOf(race);
    $('lapNum').textContent = lapOf(p.dist) + '/' + LAPS;
    $('clock').textContent = formatTime(race.time);
    $('speedNum').textContent = Math.round(p.speed * 3.6);
    $('nitroBar').style.width = (race.nitro * 100) + '%';
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
