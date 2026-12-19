// Jewellery Heist 3D — original browser mini game. Real-time WebGL (Three.js).
// No film/game assets: every model and texture below is generated in code.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const rand = (a,b)=>a+Math.random()*(b-a);
const V3 = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias:true, powerPreference:'high-performance' });
} catch(e) {
  $('btnStart').textContent = 'WebGL is not available on this device';
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c0b33);
scene.fog = new THREE.Fog(0x1c0b33, 26, 60);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

let quality = 'high';
function applyQuality(){
  const dpr = quality==='high' ? Math.min(devicePixelRatio||1, 2) : Math.min(devicePixelRatio||1, 1.25);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  if (window.__mirror) window.__mirror.visible = quality==='high';
  if (window.__sun) {
    const s = quality==='high' ? 2048 : 1024;
    if (window.__sun.shadow.mapSize.x !== s) {
      window.__sun.shadow.mapSize.set(s,s);
      if (window.__sun.shadow.map) { window.__sun.shadow.map.dispose(); window.__sun.shadow.map = null; }
    }
  }
  $('btnQuality').textContent = quality==='high' ? 'High res' : 'Balanced';
  $('btnQualityMenu').textContent = 'Resolution: ' + (quality==='high' ? 'High' : 'Balanced');
}
addEventListener('resize', applyQuality);

// ---------- procedural textures ----------
function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
  if(repeat){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeat[0],repeat[1]); }
  return t;
}
const marbleTex = canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#e9e4da'; g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){ g.strokeStyle=`rgba(${140+Math.random()*60|0},${130+Math.random()*50|0},${120+Math.random()*40|0},${rand(.12,.4)})`;
    g.lineWidth=rand(.6,2.4); g.beginPath(); let x=rand(0,w),y=0; g.moveTo(x,y);
    while(y<h){ x+=rand(-26,26); y+=rand(18,52); g.lineTo(x,y); } g.stroke(); }
  g.strokeStyle='rgba(90,80,70,.55)'; g.lineWidth=3;
  g.strokeRect(0,0,w,h); g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
},[6,4]);
const wallTex = canvasTex(512,256,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#3a2a52'); grad.addColorStop(1,'#241640');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,205,120,.5)'; g.lineWidth=3;
  for(let x=32;x<w;x+=96){ g.strokeRect(x,26,64,h-52); }
  g.fillStyle='rgba(255,205,120,.75)'; g.fillRect(0,h-14,w,4);
},[4,1]);
const sunsetTex = canvasTex(1024,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#2b1055'); grad.addColorStop(.42,'#93316e'); grad.addColorStop(.68,'#ff6b4a'); grad.addColorStop(.86,'#ffb347'); grad.addColorStop(1,'#ffe3a3');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  const sun=g.createRadialGradient(w*.5,h*.8,10,w*.5,h*.8,190);
  sun.addColorStop(0,'rgba(255,246,200,1)'); sun.addColorStop(.25,'rgba(255,190,90,.95)'); sun.addColorStop(1,'rgba(255,140,60,0)');
  g.fillStyle=sun; g.fillRect(0,0,w,h);
  g.fillStyle='#fff3c4'; g.beginPath(); g.arc(w*.5,h*.8,52,0,7); g.fill();
  g.fillStyle='rgba(24,8,44,.92)';
  for(let x=0;x<w;x+=64){ const bh=rand(50,150); g.fillRect(x,h-bh,58,bh); }
  g.fillStyle='rgba(255,220,150,.9)';
  for(let i=0;i<260;i++) g.fillRect(rand(0,w),rand(h*.62,h-8),3,4);
  // palm silhouettes
  g.strokeStyle='rgba(16,4,34,.95)'; g.lineCap='round';
  for(const px of [90,210,820,940]){
    g.lineWidth=11; g.beginPath(); g.moveTo(px,h); g.quadraticCurveTo(px+16,h-150,px+42,h-235); g.stroke();
    g.lineWidth=7;
    for(let a=0;a<7;a++){ const ang=Math.PI*(0.08+a*0.14);
      g.beginPath(); g.moveTo(px+42,h-235);
      g.quadraticCurveTo(px+42+Math.cos(ang)*78,h-235-Math.sin(ang)*52,px+42+Math.cos(ang)*128,h-235-Math.sin(ang)*30+44); g.stroke(); }
  }
});
const neonTex = canvasTex(1024,192,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  g.font='700 104px Georgia, serif'; g.textAlign='center'; g.textBaseline='middle';
  g.shadowColor='#ff4e8a'; g.shadowBlur=34; g.strokeStyle='#ffd7ea'; g.lineWidth=3;
  g.strokeText('Lumière', w/2, h/2-26);
  g.shadowColor='#7fe7ff'; g.shadowBlur=22; g.fillStyle='#dff7ff';
  g.font='600 40px system-ui, sans-serif';
  g.fillText('J O A I L L E R I E', w/2, h/2+58);
});
const posterTex = (c1,c2,label)=>canvasTex(256,384,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,h); grad.addColorStop(0,c1); grad.addColorStop(1,c2);
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.85)'; g.lineWidth=4; g.strokeRect(14,14,w-28,h-28);
  g.fillStyle='rgba(255,255,255,.92)';
  g.beginPath(); g.moveTo(w/2,70); g.lineTo(w/2+58,140); g.lineTo(w/2,250); g.lineTo(w/2-58,140); g.closePath(); g.fill();
  g.fillStyle='#1b1035'; g.font='800 34px system-ui'; g.textAlign='center'; g.fillText(label,w/2,h-52);
});

// ---------- materials ----------
const M = {
  gold:  new THREE.MeshStandardMaterial({color:0xd9a441, metalness:1, roughness:.24, envMapIntensity:1.5}),
  goldBright: new THREE.MeshStandardMaterial({color:0xffcf6e, metalness:1, roughness:.12, envMapIntensity:1.9}),
  chrome:new THREE.MeshStandardMaterial({color:0xdfe6ee, metalness:1, roughness:.16, envMapIntensity:1.4}),
  darkWood:new THREE.MeshStandardMaterial({color:0x2a1a2e, metalness:.25, roughness:.42, envMapIntensity:.8}),
  velvet:new THREE.MeshStandardMaterial({color:0x5e1030, roughness:.95}),
  velvetBlue:new THREE.MeshStandardMaterial({color:0x14275e, roughness:.95}),
  glass: new THREE.MeshPhysicalMaterial({color:0xcfeef5, metalness:0, roughness:.06, transparent:true, opacity:.20, envMapIntensity:1.8, side:THREE.DoubleSide, depthWrite:false}),
  glassCracked: new THREE.MeshPhysicalMaterial({color:0xe8fbff, metalness:0, roughness:.35, transparent:true, opacity:.45, envMapIntensity:1.4, side:THREE.DoubleSide, depthWrite:false}),
  wall:  new THREE.MeshStandardMaterial({map:wallTex, roughness:.85}),
  ceiling:new THREE.MeshStandardMaterial({color:0x1d1233, roughness:.95}),
  black: new THREE.MeshStandardMaterial({color:0x14151c, metalness:.6, roughness:.45}),
  gunMetal:new THREE.MeshStandardMaterial({color:0x23262e, metalness:.9, roughness:.34, envMapIntensity:1.1}),
  diamond:new THREE.MeshPhysicalMaterial({color:0xbdf3ff, metalness:0, roughness:.02, transparent:true, opacity:.92, envMapIntensity:2.6, emissive:0x1c4d5e, emissiveIntensity:.7}),
  ruby:  new THREE.MeshPhysicalMaterial({color:0xff2e63, roughness:.08, envMapIntensity:2.2, emissive:0x5e0a24, emissiveIntensity:.8}),
  emerald:new THREE.MeshPhysicalMaterial({color:0x19d68c, roughness:.08, envMapIntensity:2.2, emissive:0x06402a, emissiveIntensity:.8}),
};
function box(w,h,d,mat,x=0,y=0,z=0,shadow=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; return m;
}
function cyl(rt,rb,h,mat,x=0,y=0,z=0,seg=20){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; return m;
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xffe0c2, 0x2a1745, .55));
const sun = new THREE.DirectionalLight(0xff9a52, 3.2);
sun.position.set(3,7,18); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-16; sun.shadow.camera.right=16; sun.shadow.camera.top=14; sun.shadow.camera.bottom=-10;
sun.shadow.camera.far=45; sun.shadow.bias=-0.0004;
scene.add(sun); scene.add(sun.target); window.__sun=sun;
for(const x of [-7,0,7]){
  const spot=new THREE.SpotLight(0xfff1d6, 55, 18, .72, .55, 1.6);
  spot.position.set(x,4.05,-1); spot.target.position.set(x,0,-1);
  scene.add(spot, spot.target);
}
const chandLight = new THREE.PointLight(0xffd9a0, 26, 17, 1.7); chandLight.position.set(0,3.4,-1); scene.add(chandLight);
const neonLight = new THREE.PointLight(0xff4e8a, 15, 13, 1.8); neonLight.position.set(0,3.1,-6.9); scene.add(neonLight);
const alarmLights=[0,1].map(i=>{
  const l=new THREE.PointLight(0xff2233, 0, 15, 1.6); l.position.set(i?9:-9,3.7,5.5); scene.add(l); return l;
});

// ---------- store shell ----------
const STORE={x:12,z:8,h:4.2};
const colliders=[]; // {minX,maxX,minZ,maxZ}
function addCollider(x,z,hw,hd){ colliders.push({minX:x-hw,maxX:x+hw,minZ:z-hd,maxZ:z+hd}); }
const shootables=[];

// reflective marble floor (real mirror under a translucent marble overlay)
const mirror = new Reflector(new THREE.PlaneGeometry(STORE.x*2, STORE.z*2), {
  clipBias:.003, textureWidth:1024, textureHeight:1024, color:0x9aa3ad });
mirror.rotation.x=-Math.PI/2; mirror.position.y=0; scene.add(mirror); window.__mirror=mirror;
const floorOverlay=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshStandardMaterial({map:marbleTex, transparent:true, opacity:.62, roughness:.32, metalness:.1, envMapIntensity:.7, depthWrite:false}));
floorOverlay.rotation.x=-Math.PI/2; floorOverlay.position.y=.012; floorOverlay.receiveShadow=true; scene.add(floorOverlay);
const plainFloor=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshStandardMaterial({map:marbleTex, roughness:.22, metalness:.35, envMapIntensity:1}));
plainFloor.rotation.x=-Math.PI/2; plainFloor.position.y=-.01; plainFloor.receiveShadow=true; scene.add(plainFloor);
const carpet=box(3.4,.025,13.5,new THREE.MeshStandardMaterial({color:0x7a1230,roughness:.96}),0,.026,.4,false);
carpet.receiveShadow=true; scene.add(carpet);
shootables.push(floorOverlay);

// walls
function wall(w,h,x,y,z,ry=0){
  const m=box(w,h,.3,M.wall,x,y,z); m.rotation.y=ry; scene.add(m); shootables.push(m); return m;
}
wall(STORE.x*2,STORE.h,0,STORE.h/2,-STORE.z);                       // back
wall(STORE.z*2,STORE.h,-STORE.x,STORE.h/2,0,Math.PI/2);           // left
wall(STORE.z*2,STORE.h, STORE.x,STORE.h/2,0,Math.PI/2);           // right
// front wall segments around windows + door
wall(4.4,STORE.h,-9.8,STORE.h/2,STORE.z); wall(4.4,STORE.h,9.8,STORE.h/2,STORE.z);
wall(15.2,1.0,0,STORE.h-.5,STORE.z);                               // header
wall(6.4,.55,-4.4,.275,STORE.z); wall(6.4,.55,4.4,.275,STORE.z);   // sills
addCollider(-4.4,STORE.z,3.4,.45); addCollider(4.4,STORE.z,3.4,.45);
// window glass + frames
for(const sx of [-1,1]){
  const g=new THREE.Mesh(new THREE.PlaneGeometry(6.4,2.65), M.glass);
  g.position.set(sx*4.4,1.9,STORE.z); g.rotation.y=Math.PI; scene.add(g);
  for(let i=0;i<=4;i++) scene.add(box(.09,2.7,.12,M.gold,sx*4.4-3.2+i*1.6,1.9,STORE.z));
  scene.add(box(6.5,.1,.14,M.gold,sx*4.4,3.24,STORE.z));
  scene.add(box(6.5,.1,.14,M.gold,sx*4.4,.56,STORE.z));
}
// exit door (glowing frame)
const doorGroup=new THREE.Group(); doorGroup.position.set(0,0,STORE.z); scene.add(doorGroup);
const doorGlass=new THREE.Mesh(new THREE.PlaneGeometry(2.2,3.2),
  new THREE.MeshPhysicalMaterial({color:0x9fe8ff,transparent:true,opacity:.28,roughness:.05,envMapIntensity:1.6,side:THREE.DoubleSide,depthWrite:false}));
doorGlass.position.y=1.6; doorGlass.rotation.y=Math.PI; doorGroup.add(doorGlass);
for(const dx of [-1.16,0,1.16]) doorGroup.add(box(.1,3.25,.14,M.gold,dx,1.62,0));
doorGroup.add(box(2.45,.12,.16,M.gold,0,3.28,0));
const exitSign=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.42),
  new THREE.MeshBasicMaterial({map:canvasTex(512,144,(g,w,h)=>{g.fillStyle='#062b16';g.fillRect(0,0,w,h);
    g.font='800 92px system-ui';g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#2eff8a';g.shadowBlur=26;g.fillStyle='#c9ffe0';g.fillText('EXIT',w/2,h/2);}),transparent:false}));
exitSign.position.set(0,3.62,-.2); exitSign.rotation.y=Math.PI; scene.add(exitSign);
const doorGlow=new THREE.PointLight(0x51ff9a,7,7,1.8); doorGlow.position.set(0,2.4,7.1); scene.add(doorGlow);

// sunset backdrop outside the windows
const sunset=new THREE.Mesh(new THREE.PlaneGeometry(46,15),
  new THREE.MeshBasicMaterial({map:sunsetTex}));
sunset.position.set(0,4.6,15); sunset.rotation.y=Math.PI; scene.add(sunset);

// ceiling, beams, chandeliers
const ceil=box(STORE.x*2,.18,STORE.z*2,M.ceiling,0,STORE.h+.09,0,false); scene.add(ceil);
for(let x=-9;x<=9;x+=4.5) scene.add(box(.32,.24,STORE.z*2,M.darkWood,x,STORE.h-.12,0,false));
const chandelierBulbs=[];
for(const cx of [-6,0,6]){
  const ch=new THREE.Group(); ch.position.set(cx,3.55,-1); scene.add(ch);
  ch.add(cyl(.03,.03,.65,M.gold,0,.35,0,8));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.72,.045,10,36),M.gold);
  ring.rotation.x=Math.PI/2; ring.castShadow=true; ch.add(ring);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(.45,.035,10,30),M.gold);
  ring2.rotation.x=Math.PI/2; ring2.position.y=.28; ch.add(ring2);
  for(let i=0;i<10;i++){
    const a=i/10*Math.PI*2;
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.055,10,10),
      new THREE.MeshStandardMaterial({color:0xfff2cf,emissive:0xffc978,emissiveIntensity:2.6}));
    bulb.position.set(Math.cos(a)*.72,.1,Math.sin(a)*.72); ch.add(bulb); chandelierBulbs.push(bulb);
    const drop=new THREE.Mesh(new THREE.OctahedronGeometry(.05),M.diamond);
    drop.position.set(Math.cos(a+.31)*.72,-.16,Math.sin(a+.31)*.72); ch.add(drop);
  }
}

// neon sign on back wall
const neon=new THREE.Mesh(new THREE.PlaneGeometry(7.6,1.42),
  new THREE.MeshBasicMaterial({map:neonTex,transparent:true,depthWrite:false}));
neon.position.set(0,3.25,-STORE.z+.18); scene.add(neon);

// posters on side walls
const posters=[['#93316e','#2b1055','DIAMONDS',-STORE.x+.18,-2.5,Math.PI/2],
               ['#0f5e6e','#123','SAPPHIRE',-STORE.x+.18,2.8,Math.PI/2],
               ['#8a5a12','#2b1055','GOLD',STORE.x-.18,-2.5,-Math.PI/2],
               ['#5e1030','#1b1035','RUBIES',STORE.x-.18,2.8,-Math.PI/2]];
for(const [c1,c2,label,x,z,ry] of posters){
  const p=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.55),
    new THREE.MeshStandardMaterial({map:posterTex(c1,c2,label),roughness:.6,emissive:0xffffff,emissiveMap:posterTex(c1,c2,label),emissiveIntensity:.18}));
  p.position.set(x,2.1,z); p.rotation.y=ry; scene.add(p);
  const frame=box(1.84,2.69,.06,M.gold,x,2.1,z); frame.rotation.y=ry;
  frame.position.x += (ry>0?-.04:.04); scene.add(frame);
}

// vault on back wall (right)
const vault=new THREE.Group(); vault.position.set(8.6,0,-STORE.z+.55); scene.add(vault);
vault.add(box(3.1,3.3,.8,M.black,0,1.65,0));
const vaultDoor=cyl(1.18,1.18,.22,M.chrome,0,1.7,.45,40); vaultDoor.rotation.x=Math.PI/2; vault.add(vaultDoor);
const vaultRing=new THREE.Mesh(new THREE.TorusGeometry(.92,.07,12,44),M.gold);
vaultRing.position.set(0,1.7,.58); vault.add(vaultRing);
const vaultWheel=new THREE.Mesh(new THREE.TorusGeometry(.34,.045,10,28),M.gold);
vaultWheel.position.set(0,1.7,.66); vault.add(vaultWheel);
for(let i=0;i<4;i++){ const spoke=box(.62,.06,.05,M.gold,0,1.7,.66); spoke.rotation.z=i*Math.PI/4; vault.add(spoke); }
addCollider(8.6,-STORE.z+.55,1.65,.7);

// shelves on left wall with gems
for(let s=0;s<3;s++){
  const y=.9+s*.85;
  scene.add(box(.55,.07,6.4,M.darkWood,-STORE.x+.45,y,-.5));
  scene.add(box(.06,.05,6.4,M.gold,-STORE.x+.72,y+.02,-.5,false));
  for(let i=0;i<9;i++){
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(rand(.09,.15)),
      [M.diamond,M.ruby,M.emerald,M.goldBright][i%4]);
    gem.position.set(-STORE.x+.45,y+.2,-3.4+i*.72); gem.castShadow=true; scene.add(gem);
  }
}
addCollider(-STORE.x+.45,-.5,.55,3.3);

// service counter across the back
const counter=new THREE.Group(); counter.position.set(-2.5,0,-6.3); scene.add(counter);
counter.add(box(9,1.02,1.1,M.darkWood,0,.51,0));
counter.add(box(9.2,.09,1.3,M.gold,0,1.06,0));
const counterGlass=new THREE.Mesh(new THREE.BoxGeometry(8.7,.62,.9),M.glass);
counterGlass.position.y=1.42; counter.add(counterGlass);
for(let i=0;i<7;i++){
  const item=new THREE.Mesh(new THREE.OctahedronGeometry(.13),[M.diamond,M.ruby,M.emerald][i%3]);
  item.position.set(-3.6+i*1.2,1.3,0); counter.add(item);
}
addCollider(-2.5,-6.3,4.7,.75);

// plants in corners
for(const [px,pz] of [[-10.8,6.6],[10.8,6.6],[-10.8,-6.6]]){
  const pot=cyl(.34,.26,.6,M.gold,px,.3,pz,16); scene.add(pot);
  for(let i=0;i<7;i++){
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(.14,1.5,6),
      new THREE.MeshStandardMaterial({color:0x1d7a4a,roughness:.8}));
    const a=i/7*Math.PI*2;
    leaf.position.set(px+Math.cos(a)*.22,1.25,pz+Math.sin(a)*.22);
    leaf.rotation.set(Math.sin(a)*.5,0,Math.cos(a)*.5); leaf.castShadow=true; scene.add(leaf);
  }
  addCollider(px,pz,.45,.45);
}

// ---------- display cases + jewellery ----------
function makeJewellery(kind){
  const g=new THREE.Group();
  if(kind==='necklace'){
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.17,.016,8,36),M.goldBright);
    chain.rotation.x=.5; chain.castShadow=true; g.add(chain);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.075),M.diamond);
    gem.position.set(0,-.17,.07); g.add(gem);
    const bust=cyl(.05,.16,.3,M.velvet,0,-.12,-.05,14); g.add(bust);
  } else if(kind==='ring'){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.1,.028,10,28),M.goldBright);
    band.castShadow=true; g.add(band);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.07),M.ruby);
    gem.position.y=.13; g.add(gem);
    g.add(cyl(.11,.13,.06,M.velvetBlue,0,-.14,0,16));
  } else if(kind==='diamond'){
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.16),M.diamond);
    gem.scale.y=1.35; gem.castShadow=true; g.add(gem);
    g.add(cyl(.13,.17,.09,M.velvet,0,-.2,0,16));
  } else { // watch
    const face=cyl(.13,.13,.045,M.goldBright,0,0,0,24); face.rotation.x=Math.PI/2; g.add(face);
    const dial=cyl(.105,.105,.05,new THREE.MeshStandardMaterial({color:0x101828,roughness:.25,metalness:.4}),0,0,.004,24);
    dial.rotation.x=Math.PI/2; g.add(dial);
    const strap=box(.11,.34,.02,M.black,0,0,-.035); g.add(strap);
    g.add(cyl(.12,.15,.07,M.velvetBlue,0,-.22,0,16));
  }
  return g;
}
const CASE_DEFS=[
  {x:-7.5,z:-2.6,value:9000},{x:-2.5,z:-2.6,value:12000},{x:2.5,z:-2.6,value:8000},{x:7.5,z:-2.6,value:14000},
  {x:-7.5,z:1.8,value:7000},{x:-2.5,z:1.8,value:10000},{x:2.5,z:1.8,value:11000},{x:7.5,z:1.8,value:9000},
];
const KINDS=['necklace','ring','diamond','watch'];
const cases=[];
CASE_DEFS.forEach((def,i)=>{
  const grp=new THREE.Group(); grp.position.set(def.x,0,def.z); scene.add(grp);
  grp.add(box(2.5,.92,1.15,M.darkWood,0,.46,0));
  grp.add(box(2.62,.08,1.27,M.gold,0,.95,0));
  grp.add(box(2.62,.1,1.27,M.gold,0,.05,0));
  const cushion=box(2.3,.1,.95,i%2?M.velvetBlue:M.velvet,0,1.03,0,false); grp.add(cushion);
  const items=new THREE.Group(); grp.add(items);
  for(let k=0;k<3;k++){
    const item=makeJewellery(KINDS[(i+k)%4]);
    item.position.set(-.75+k*.75,1.32,0); item.rotation.y=rand(-.4,.4);
    items.add(item);
  }
  const glass=new THREE.Mesh(new THREE.BoxGeometry(2.5,.78,1.15),M.glass);
  glass.position.y=1.38; grp.add(glass);
  // gold frame edges
  for(const ex of [-1.25,1.25]) for(const ez of [-.575,.575])
    grp.add(box(.05,.8,.05,M.gold,ex,1.38,ez,false));
  grp.add(box(2.56,.05,1.21,M.gold,0,1.79,0,false));
  const c={...def,grp,glass,items,hp:2,shattered:false,collected:false,baseY:1.32};
  glass.userData.caseRef=c;
  cases.push(c); shootables.push(glass);
  addCollider(def.x,def.z,1.38,.72);
});

// ambient sparkles inside cases
const sparkleGeo=new THREE.BufferGeometry();
{
  const pos=new Float32Array(160*3);
  for(let i=0;i<160;i++){
    const c=CASE_DEFS[i%8];
    pos[i*3]=c.x+rand(-1.1,1.1); pos[i*3+1]=rand(1.1,1.7); pos[i*3+2]=c.z+rand(-.45,.45);
  }
  sparkleGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
}
const sparkles=new THREE.Points(sparkleGeo,new THREE.PointsMaterial({
  color:0xffe9a8,size:.045,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(sparkles);

// ---------- character ----------
function limb(mat,r,len){
  const pivot=new THREE.Group();
  const m=cyl(r*.82,r,len,mat,0,-len/2,0,12); pivot.add(m);
  return pivot;
}
const skin=new THREE.MeshStandardMaterial({color:0xc98d64,roughness:.65});
const jacket=new THREE.MeshStandardMaterial({color:0x1d2b4d,roughness:.7});
const shirt=new THREE.MeshStandardMaterial({color:0xf2ead9,roughness:.85});
const trousers=new THREE.MeshStandardMaterial({color:0x23232c,roughness:.8});
const hairMat=new THREE.MeshStandardMaterial({color:0x191210,roughness:.9});

const player=new THREE.Group(); scene.add(player);
const body=new THREE.Group(); player.add(body);
const hips=box(.4,.24,.26,trousers,0,.98,0); body.add(hips);
const torso=box(.46,.62,.3,jacket,0,1.38,0); body.add(torso);
const chest=box(.3,.5,.05,shirt,0,1.4,.155,false); body.add(chest);
const chain=new THREE.Mesh(new THREE.TorusGeometry(.13,.018,8,24),M.goldBright);
chain.position.set(0,1.58,.17); chain.rotation.x=.35; body.add(chain);
const headGrp=new THREE.Group(); headGrp.position.set(0,1.78,0); body.add(headGrp);
const head=new THREE.Mesh(new THREE.SphereGeometry(.17,24,18),skin);
head.scale.set(.92,1.08,.98); head.castShadow=true; headGrp.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.178,24,14,0,Math.PI*2,0,Math.PI*.52),hairMat);
hair.scale.set(.95,1.05,1); hair.position.y=.025; hair.rotation.x=-.18; headGrp.add(hair);
const shades=box(.27,.07,.05,M.black,0,.03,.15,false); headGrp.add(shades);
for(const sx of [-1,1]){
  const lens=box(.11,.06,.02,new THREE.MeshStandardMaterial({color:0x0a1420,metalness:.9,roughness:.1,envMapIntensity:2}),sx*.07,.03,.18,false);
  headGrp.add(lens);
}
const shoulderL=limb(jacket,.085,.34); shoulderL.position.set(-.3,1.62,0); body.add(shoulderL);
const shoulderR=limb(jacket,.085,.34); shoulderR.position.set(.3,1.62,0); body.add(shoulderR);
const elbowL=limb(skin,.065,.3); elbowL.position.y=-.34; shoulderL.add(elbowL);
const elbowR=limb(skin,.065,.3); elbowR.position.y=-.34; shoulderR.add(elbowR);
const handR=new THREE.Group(); handR.position.y=-.32; elbowR.add(handR);
const handL=new THREE.Group(); handL.position.y=-.32; elbowL.add(handL);
const hipL=limb(trousers,.105,.44); hipL.position.set(-.13,.92,0); body.add(hipL);
const hipR=limb(trousers,.105,.44); hipR.position.set(.13,.92,0); body.add(hipR);
const kneeL=limb(trousers,.08,.42); kneeL.position.y=-.44; hipL.add(kneeL);
const kneeR=limb(trousers,.08,.42); kneeR.position.y=-.44; hipR.add(kneeR);
for(const knee of [kneeL,kneeR]){
  const shoe=box(.13,.09,.3,new THREE.MeshStandardMaterial({color:0xf4f4f6,roughness:.5}),0,-.44,.06);
  knee.add(shoe);
  const sole=box(.14,.035,.32,new THREE.MeshStandardMaterial({color:0xff4e8a,roughness:.6}),0,-.5,.06,false);
  knee.add(sole);
}

// ---------- weapons (original primitive models, barrel = +z) ----------
function buildPistol(){
  const g=new THREE.Group();
  g.add(box(.055,.09,.24,M.gunMetal,0,.02,.06));
  g.add(box(.05,.16,.07,M.black,0,-.09,-.03)).children;
  g.children[1].rotation.x=.28;
  g.add(cyl(.02,.02,.07,M.black,0,.045,.21,10)).children;
  g.children[2].rotation.x=Math.PI/2;
  g.add(box(.012,.035,.012,M.gold,0,.085,.16,false));
  const muzzle=new THREE.Object3D(); muzzle.position.set(0,.045,.26); g.add(muzzle);
  g.userData.muzzle=muzzle; return g;
}
function buildRifle(){
  const g=new THREE.Group();
  g.add(box(.06,.1,.62,M.gunMetal,0,.02,.14));
  g.add(box(.05,.07,.3,new THREE.MeshStandardMaterial({color:0x4a2f1d,roughness:.7}),0,-.01,-.24));
  const barrel=cyl(.018,.018,.3,M.black,0,.045,.56,10); barrel.rotation.x=Math.PI/2; g.add(barrel);
  const mag=box(.045,.2,.08,M.black,0,-.13,.1); mag.rotation.x=.18; g.add(mag);
  g.add(box(.04,.05,.16,M.black,0,.1,.12,false)); // sight rail
  const scope=cyl(.028,.028,.14,M.black,0,.14,.1,12); scope.rotation.x=Math.PI/2; g.add(scope);
  const grip=box(.045,.13,.06,M.black,0,-.1,-.08); grip.rotation.x=.3; g.add(grip);
  const muzzle=new THREE.Object3D(); muzzle.position.set(0,.045,.72); g.add(muzzle);
  g.userData.muzzle=muzzle; return g;
}
function buildShotgun(){
  const g=new THREE.Group();
  const barrel=cyl(.032,.032,.58,M.gunMetal,0,.05,.3,14); barrel.rotation.x=Math.PI/2; g.add(barrel);
  const tube=cyl(.024,.024,.5,M.black,0,-.005,.26,12); tube.rotation.x=Math.PI/2; g.add(tube);
  g.add(box(.065,.11,.3,M.gunMetal,0,.01,-.08));
  g.add(box(.055,.08,.26,new THREE.MeshStandardMaterial({color:0x5e3a1e,roughness:.65}),0,-.015,-.34));
  const pump=box(.075,.075,.17,new THREE.MeshStandardMaterial({color:0x5e3a1e,roughness:.65}),0,-.005,.3); g.add(pump);
  const muzzle=new THREE.Object3D(); muzzle.position.set(0,.05,.62); g.add(muzzle);
  g.userData.muzzle=muzzle; return g;
}
const WEAPONS=[
  {name:'Pistol', build:buildPistol, mag:12, rate:.27, pellets:1, spread:.004, auto:false, kick:.5},
  {name:'Rifle', build:buildRifle, mag:30, rate:.115, pellets:1, spread:.009, auto:true, kick:.35},
  {name:'Shotgun', build:buildShotgun, mag:6, rate:.85, pellets:6, spread:.045, auto:false, kick:1.6},
];
const weaponModels=WEAPONS.map(w=>{
  const m=w.build(); m.visible=false; handR.add(m); return m;
});

// muzzle flash sprite + light
const flashTex=canvasTex(128,128,(g,w,h)=>{
  const grad=g.createRadialGradient(64,64,2,64,64,62);
  grad.addColorStop(0,'rgba(255,255,230,1)'); grad.addColorStop(.3,'rgba(255,190,80,.95)');
  grad.addColorStop(.65,'rgba(255,110,40,.45)'); grad.addColorStop(1,'rgba(255,80,20,0)');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,240,190,.95)';
  for(let i=0;i<4;i++){ g.save(); g.translate(64,64); g.rotate(i*Math.PI/4+.4);
    g.beginPath(); g.moveTo(0,-6); g.lineTo(62,0); g.lineTo(0,6); g.closePath(); g.fill(); g.restore(); }
});
const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
flash.scale.set(.7,.7,1); scene.add(flash);
const flashLight=new THREE.PointLight(0xffb35c,0,9,1.8); scene.add(flashLight);

// ---------- particles / tracers / casings ----------
const PMAX=700;
const pPos=new Float32Array(PMAX*3), pCol=new Float32Array(PMAX*3);
const pVel=new Float32Array(PMAX*3), pLife=new Float32Array(PMAX), pGrav=new Float32Array(PMAX);
let pCursor=0;
const pGeo=new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const points=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.055,vertexColors:true,transparent:true,opacity:.95,depthWrite:false}));
points.frustumCulled=false; scene.add(points);
const tmpColor=new THREE.Color();
function burst(pos,color,count,speed,life=.7,gravity=-6,up=1.6){
  tmpColor.set(color);
  for(let n=0;n<count;n++){
    const i=pCursor; pCursor=(pCursor+1)%PMAX;
    pPos[i*3]=pos.x; pPos[i*3+1]=pos.y; pPos[i*3+2]=pos.z;
    const a=rand(0,Math.PI*2), r=rand(.2,1)*speed;
    pVel[i*3]=Math.cos(a)*r; pVel[i*3+1]=rand(.2,1)*up; pVel[i*3+2]=Math.sin(a)*r;
    pCol[i*3]=tmpColor.r*rand(.7,1.25); pCol[i*3+1]=tmpColor.g*rand(.7,1.25); pCol[i*3+2]=tmpColor.b*rand(.7,1.25);
    pLife[i]=life*rand(.55,1.15); pGrav[i]=gravity;
  }
}
function updateParticles(dt){
  for(let i=0;i<PMAX;i++){
    if(pLife[i]<=0){ pPos[i*3+1]=-50; continue; }
    pLife[i]-=dt;
    pVel[i*3+1]+=pGrav[i]*dt;
    pPos[i*3]+=pVel[i*3]*dt; pPos[i*3+1]+=pVel[i*3+1]*dt; pPos[i*3+2]+=pVel[i*3+2]*dt;
    if(pPos[i*3+1]<.03){ pPos[i*3+1]=.03; pVel[i*3+1]*=-.35; pVel[i*3]*=.7; pVel[i*3+2]*=.7; }
  }
  pGeo.attributes.position.needsUpdate=true;
  pGeo.attributes.color.needsUpdate=true;
}
const tracers=[];
for(let i=0;i<14;i++){
  const geo=new THREE.BufferGeometry().setFromPoints([V3(),V3()]);
  const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffd98a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
  line.frustumCulled=false; scene.add(line);
  tracers.push({line,life:0});
}
let tracerCursor=0;
function tracer(from,to){
  const t=tracers[tracerCursor]; tracerCursor=(tracerCursor+1)%tracers.length;
  const attr=t.line.geometry.attributes.position;
  attr.setXYZ(0,from.x,from.y,from.z); attr.setXYZ(1,to.x,to.y,to.z);
  attr.needsUpdate=true; t.life=.09; t.line.material.opacity=.95;
}
const casings=[];
for(let i=0;i<24;i++){
  const m=box(.018,.018,.045,M.goldBright,0,-50,0,false); scene.add(m);
  casings.push({m,vel:V3(),rot:V3(),life:0});
}
let casingCursor=0;
function ejectCasing(from,right){
  const c=casings[casingCursor]; casingCursor=(casingCursor+1)%casings.length;
  c.m.position.copy(from);
  c.vel.copy(right).multiplyScalar(rand(1,1.7)); c.vel.y=rand(1.6,2.4);
  c.rot.set(rand(-9,9),rand(-9,9),rand(-9,9)); c.life=1.6;
}

// ---------- audio (synthesised, no files) ----------
let audioCtx=null, soundOn=true, alarmNodes=null;
function ensureAudio(){
  if(!audioCtx){ try{ audioCtx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(audioCtx && audioCtx.state==='suspended') audioCtx.resume();
}
function noiseBurst(dur,freq,type='lowpass',gain=.5){
  if(!audioCtx||!soundOn) return;
  const t=audioCtx.currentTime, len=Math.max(1,audioCtx.sampleRate*dur|0);
  const buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const src=audioCtx.createBufferSource(); src.buffer=buf;
  const f=audioCtx.createBiquadFilter(); f.type=type; f.frequency.value=freq;
  const g=audioCtx.createGain(); g.gain.setValueAtTime(gain,t);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  src.connect(f).connect(g).connect(audioCtx.destination); src.start();
}
function tone(freq,dur,type='sine',gain=.18,slideTo=null,delay=0){
  if(!audioCtx||!soundOn) return;
  const t=audioCtx.currentTime+delay;
  const o=audioCtx.createOscillator(), g=audioCtx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+dur+.02);
}
const sfx={
  shot(w){ noiseBurst(w===2?.34:.16, w===2?900:1700,'lowpass',w===2?.85:.55); tone(w===2?70:110,.14,'triangle',.4,38); },
  glass(){ noiseBurst(.4,5200,'highpass',.4); for(let i=0;i<5;i++) tone(rand(2400,4600),.16,'sine',.07,null,i*.045); },
  crack(){ noiseBurst(.12,3800,'highpass',.25); },
  coin(){ tone(1320,.12,'sine',.16); tone(1980,.22,'sine',.14,null,.07); },
  reload(){ tone(320,.06,'square',.08); tone(210,.06,'square',.08,null,.16); tone(520,.07,'square',.1,null,.34); },
  empty(){ tone(900,.05,'square',.07); },
  win(){ [523,659,784,1047].forEach((f,i)=>tone(f,.32,'triangle',.2,null,i*.13)); },
  lose(){ [392,330,262,196].forEach((f,i)=>tone(f,.36,'triangle',.2,null,i*.16)); },
};
function startAlarm(){
  if(!audioCtx||alarmNodes) return;
  const o=audioCtx.createOscillator(), g=audioCtx.createGain(), lfo=audioCtx.createOscillator(), lg=audioCtx.createGain();
  o.type='triangle'; o.frequency.value=720;
  lfo.frequency.value=.55; lg.gain.value=180;
  lfo.connect(lg).connect(o.frequency);
  g.gain.value=soundOn?.035:0;
  o.connect(g).connect(audioCtx.destination); o.start(); lfo.start();
  alarmNodes={o,lfo,g};
}
function stopAlarm(){
  if(!alarmNodes) return;
  try{ alarmNodes.o.stop(); alarmNodes.lfo.stop(); }catch(e){}
  alarmNodes=null;
}

// ---------- game state ----------
const GOAL=40000, TIME_LIMIT=120;
const state={
  mode:'menu', // menu | playing | paused | ended
  loot:0, timeLeft:TIME_LIMIT, alarm:false, alarmTime:0, stars:0,
  weapon:0, ammo:WEAPONS.map(w=>w.mag), reloading:0, fireCooldown:0,
  shots:0, casesSmashed:0, toastTimer:0, doorToastCooldown:0,
};
const playerState={
  pos:V3(0,0,6.1), vel:V3(), facing:Math.PI, walkPhase:0, speedNow:0, recoil:0,
};
let camYaw=0, camPitch=.34, camDist=5.4;
const keys={};
const joy={active:false,id:null,x:0,y:0};
let firing=false, firePressed=false;

function money(n){ return '$'+n.toLocaleString('en-US'); }
function toast(msg,secs=1.8){
  const el=$('toast'); el.textContent=msg; el.classList.remove('hidden');
  state.toastTimer=secs;
}
function updateHUD(){
  $('loot').textContent=money(state.loot);
  const t=Math.max(0,Math.ceil(state.timeLeft));
  $('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('timer').classList.toggle('low',state.timeLeft<=20);
  $('stars').innerHTML=[1,2,3].map(i=>`<span class="${i<=state.stars?'on':''}">★</span>`).join('');
  $('weaponName').textContent=WEAPONS[state.weapon].name;
  $('ammo').textContent=state.ammo[state.weapon]+' / '+WEAPONS[state.weapon].mag;
  $('reloadHint').textContent=state.reloading>0?'Reloading...':(state.ammo[state.weapon]===0?'Press R / RELOAD':'R to reload');
  $('objectiveFill').style.width=clamp(state.loot/GOAL*100,0,100)+'%';
  $('objectiveText').textContent = state.loot>=GOAL
    ? 'Enough loot. Escape through the glowing exit door'
    : `Smash cases and grab ${money(GOAL-state.loot)} more`;
}
function setWeapon(i){
  if(state.mode!=='playing'&&state.mode!=='menu') return;
  state.weapon=(i+WEAPONS.length)%WEAPONS.length;
  weaponModels.forEach((m,k)=>m.visible=k===state.weapon);
  state.reloading=0; updateHUD();
}
function reload(){
  const w=WEAPONS[state.weapon];
  if(state.reloading>0||state.ammo[state.weapon]>=w.mag) return;
  state.reloading=.95; sfx.reload(); updateHUD();
}
function resetGame(){
  state.loot=0; state.timeLeft=TIME_LIMIT; state.alarm=false; state.alarmTime=0;
  state.stars=0; state.ammo=WEAPONS.map(w=>w.mag); state.reloading=0;
  state.fireCooldown=0; state.shots=0; state.casesSmashed=0;
  playerState.pos.set(0,0,6.1); playerState.vel.set(0,0,0); playerState.facing=Math.PI;
  camYaw=0; camPitch=.34;
  for(const c of cases){
    c.hp=2; c.shattered=false; c.collected=false;
    c.glass.visible=true; c.glass.material=M.glass;
    c.items.visible=true; c.items.position.y=0;
    c.items.children.forEach(it=>{ it.visible=true; });
  }
  stopAlarm();
  alarmLights.forEach(l=>l.intensity=0);
  setWeapon(0); updateHUD();
}
function startGame(){
  ensureAudio(); resetGame();
  state.mode='playing';
  $('menu').classList.add('hidden'); $('overlay').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('crosshair').classList.remove('hidden');
  toast('Smash the cases. Grab '+money(GOAL)+'.',2.4);
}
function endGame(won,reason){
  state.mode='ended'; firing=false; stopAlarm();
  $('hud').classList.add('hidden'); $('crosshair').classList.add('hidden');
  $('overlay').classList.remove('hidden');
  const bonus=won?Math.round(state.timeLeft)*100:0;
  $('overlayTitle').textContent=won?'You got away':'Lockdown';
  $('overlayText').textContent=won
    ? `Out the door with ${money(state.loot)} of jewellery and ${Math.ceil(state.timeLeft)} seconds to spare. Speed bonus ${money(bonus)}. Total ${money(state.loot+bonus)}.`
    : reason+` You grabbed ${money(state.loot)} of the ${money(GOAL)} target.`;
  $('btnResume').textContent='Play again';
  if(won) sfx.win(); else sfx.lose();
}
function pauseGame(){
  if(state.mode!=='playing') return;
  state.mode='paused'; firing=false;
  $('overlayTitle').textContent='Paused';
  $('overlayText').textContent='The alarm can wait. Probably.';
  $('btnResume').textContent='Resume';
  $('overlay').classList.remove('hidden');
}

// ---------- shooting ----------
const raycaster=new THREE.Raycaster();
const muzzleWorld=V3(), camDir=V3(), hitPoint=V3();
function damageCase(c,point,amount=1){
  if(c.shattered) return;
  c.hp-=amount;
  burst(point,0xbdf3ff,16,1.6,.55,-7,1.2);
  if(c.hp<=0){
    c.shattered=true; state.casesSmashed++;
    c.glass.visible=false;
    burst(V3(c.x,1.4,c.z),0xd8f6ff,90,2.6,.9,-7,2.2);
    burst(V3(c.x,1.35,c.z),0xffd76e,26,1.4,.8,-3,2);
    sfx.glass();
    toast('Case smashed. Grab the jewellery',1.5);
  } else {
    c.glass.material=M.glassCracked;
    sfx.crack();
  }
}
function shoot(){
  const w=WEAPONS[state.weapon];
  if(state.ammo[state.weapon]<=0){ sfx.empty(); reload(); state.fireCooldown=.3; return; }
  state.ammo[state.weapon]--; state.shots++;
  state.fireCooldown=w.rate;
  playerState.recoil=Math.min(1,playerState.recoil+w.kick*.55);
  if(!state.alarm){
    state.alarm=true; startAlarm();
    toast('Alarm triggered. Police are coming',2.2);
  }
  sfx.shot(state.weapon);
  const model=weaponModels[state.weapon];
  model.userData.muzzle.getWorldPosition(muzzleWorld);
  flash.position.copy(muzzleWorld);
  flash.material.opacity=1;
  flash.material.rotation=rand(0,Math.PI*2);
  const fs=state.weapon===2?1.05:.62;
  flash.scale.set(fs,fs,1);
  flashLight.position.copy(muzzleWorld); flashLight.intensity=26;
  const right=V3(Math.cos(camYaw),0,-Math.sin(camYaw));
  ejectCasing(muzzleWorld,right);
  const damaged=new Set();
  for(let p=0;p<w.pellets;p++){
    camera.getWorldDirection(camDir);
    camDir.x+=rand(-w.spread,w.spread); camDir.y+=rand(-w.spread,w.spread); camDir.z+=rand(-w.spread,w.spread);
    camDir.normalize();
    raycaster.set(camera.position,camDir);
    raycaster.far=60;
    const hits=raycaster.intersectObjects(shootables,false);
    let end;
    if(hits.length){
      end=hits[0].point;
      const c=hits[0].object.userData.caseRef;
      if(c && !damaged.has(c)){ damaged.add(c); damageCase(c,end,state.weapon===2?2:1); }
      else if(!c) burst(end,0xffcf8a,7,1.1,.4,-5,1.4);
    } else {
      end=camera.position.clone().addScaledVector(camDir,40);
    }
    tracer(muzzleWorld,end);
  }
  updateHUD();
}

// ---------- input ----------
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(state.mode==='playing'){
    if(e.code==='Digit1') setWeapon(0);
    if(e.code==='Digit2') setWeapon(1);
    if(e.code==='Digit3') setWeapon(2);
    if(e.code==='KeyQ') setWeapon(state.weapon+1);
    if(e.code==='KeyR') reload();
    if(e.code==='KeyP'||e.code==='Escape') pauseGame();
  } else if(state.mode==='paused'&&(e.code==='KeyP'||e.code==='Escape')){
    resumeGame();
  }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup',e=>{ keys[e.code]=false; });

const canvas=$('game');
let lookPointer=null, lastLook={x:0,y:0};
canvas.addEventListener('pointerdown',e=>{
  ensureAudio();
  if(state.mode!=='playing') return;
  if(e.pointerType==='mouse'){
    firing=true; firePressed=true;
  } else if(e.clientX>innerWidth*.38 && lookPointer===null){
    lookPointer=e.pointerId; lastLook={x:e.clientX,y:e.clientY};
  }
});
addEventListener('pointermove',e=>{
  if(state.mode!=='playing') return;
  if(e.pointerType==='mouse' && (e.buttons&1)){
    camYaw -= (e.movementX||0)*.0042;
    camPitch = clamp(camPitch+(e.movementY||0)*.003,.06,1.05);
  } else if(lookPointer===e.pointerId){
    camYaw -= (e.clientX-lastLook.x)*.0052;
    camPitch = clamp(camPitch+(e.clientY-lastLook.y)*.004,.06,1.05);
    lastLook={x:e.clientX,y:e.clientY};
  }
});
function endPointer(e){
  if(e.pointerType==='mouse') firing=false;
  if(lookPointer===e.pointerId) lookPointer=null;
}
addEventListener('pointerup',endPointer);
addEventListener('pointercancel',endPointer);

// joystick
const joyEl=$('joystick'), stickEl=$('stick');
function joySet(dx,dy){
  const max=42, len=Math.hypot(dx,dy);
  if(len>max){ dx*=max/len; dy*=max/len; }
  joy.x=dx/max; joy.y=dy/max;
  stickEl.style.transform=`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joyEl.addEventListener('pointerdown',e=>{
  e.preventDefault(); ensureAudio();
  joy.active=true; joy.id=e.pointerId; joyEl.setPointerCapture(e.pointerId);
  const r=joyEl.getBoundingClientRect();
  joySet(e.clientX-(r.left+r.width/2), e.clientY-(r.top+r.height/2));
});
joyEl.addEventListener('pointermove',e=>{
  if(!joy.active||e.pointerId!==joy.id) return;
  const r=joyEl.getBoundingClientRect();
  joySet(e.clientX-(r.left+r.width/2), e.clientY-(r.top+r.height/2));
});
function joyEnd(e){
  if(e.pointerId!==joy.id) return;
  joy.active=false; joy.id=null; joy.x=0; joy.y=0;
  stickEl.style.transform='translate(-50%,-50%)';
}
joyEl.addEventListener('pointerup',joyEnd);
joyEl.addEventListener('pointercancel',joyEnd);

function bindHold(id,on,off){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); ensureAudio(); on(); });
  el.addEventListener('pointerup',e=>{ e.preventDefault(); off&&off(); });
  el.addEventListener('pointercancel',()=>off&&off());
  el.addEventListener('pointerleave',()=>off&&off());
}
bindHold('btnFire',()=>{ firing=true; firePressed=true; },()=>{ firing=false; });
bindHold('btnWeapon',()=>setWeapon(state.weapon+1));
bindHold('btnReload',()=>reload());
$('btnPause').addEventListener('click',()=>pauseGame());
function toggleSound(){
  soundOn=!soundOn;
  $('btnSound').textContent=soundOn?'Sound on':'Sound off';
  $('btnSoundMenu').textContent='Sound: '+(soundOn?'On':'Off');
  if(alarmNodes) alarmNodes.g.gain.value=soundOn?.035:0;
}
$('btnSound').addEventListener('click',toggleSound);
$('btnSoundMenu').addEventListener('click',()=>{ ensureAudio(); toggleSound(); });
function toggleQuality(){
  quality=quality==='high'?'balanced':'high';
  applyQuality();
  toast(quality==='high'?'High resolution graphics':'Balanced graphics (faster)',1.4);
}
$('btnQuality').addEventListener('click',toggleQuality);
$('btnQualityMenu').addEventListener('click',toggleQuality);
$('btnStart').addEventListener('click',startGame);
$('btnRestart').addEventListener('click',startGame);
function resumeGame(){
  if(state.mode==='ended'){ startGame(); return; }
  if(state.mode!=='paused') return;
  state.mode='playing';
  $('overlay').classList.add('hidden');
}
$('btnResume').addEventListener('click',resumeGame);

// ---------- collision ----------
function collide(pos){
  pos.x=clamp(pos.x,-STORE.x+.55,STORE.x-.55);
  pos.z=clamp(pos.z,-STORE.z+.55,STORE.z-.45);
  const r=.36;
  for(const c of colliders){
    const nx=clamp(pos.x,c.minX,c.maxX), nz=clamp(pos.z,c.minZ,c.maxZ);
    const dx=pos.x-nx, dz=pos.z-nz, d2=dx*dx+dz*dz;
    if(d2<r*r){
      if(d2<1e-6){ pos.z=c.maxZ+r; continue; }
      const d=Math.sqrt(d2);
      pos.x=nx+dx/d*r; pos.z=nz+dz/d*r;
    }
  }
}

// ---------- main loop ----------
const clock=new THREE.Clock();
let fpsTime=0, fpsFrames=0, autoDegraded=false;
const camTarget=V3(), camPos=V3();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  const t=clock.elapsedTime;

  // auto quality: drop to balanced if the phone is struggling
  if(state.mode==='playing'&&quality==='high'&&!autoDegraded){
    fpsTime+=dt; fpsFrames++;
    if(fpsTime>3.5){
      if(fpsFrames/fpsTime<26){
        autoDegraded=true; quality='balanced'; applyQuality();
        toast('Balanced graphics for a smoother frame rate',2);
      }
      fpsTime=0; fpsFrames=0;
    }
  }

  if(state.mode==='playing'){
    state.timeLeft-=dt;
    if(state.timeLeft<=0){ state.timeLeft=0; endGame(false,'The shutters came down.'); }
    if(state.alarm){
      state.alarmTime+=dt;
      state.stars=clamp(1+Math.floor(state.alarmTime/32)+(state.loot>=GOAL?1:0),1,3);
      const phase=Math.sin(t*7)>0;
      alarmLights[0].intensity=phase?34:0;
      alarmLights[1].intensity=phase?0:34;
    }
    if(state.toastTimer>0){ state.toastTimer-=dt; if(state.toastTimer<=0) $('toast').classList.add('hidden'); }
    state.doorToastCooldown=Math.max(0,state.doorToastCooldown-dt);
    if(state.reloading>0){
      state.reloading-=dt;
      if(state.reloading<=0){ state.ammo[state.weapon]=WEAPONS[state.weapon].mag; updateHUD(); }
    }
    state.fireCooldown-=dt;
    const w=WEAPONS[state.weapon];
    if((firing&&(w.auto||firePressed))&&state.fireCooldown<=0&&state.reloading<=0) shoot();
    firePressed=false;

    // movement input (camera relative)
    let ix=0, iz=0;
    if(keys.KeyW||keys.ArrowUp) iz+=1;
    if(keys.KeyS||keys.ArrowDown) iz-=1;
    if(keys.KeyA||keys.ArrowLeft) ix-=1;
    if(keys.KeyD||keys.ArrowRight) ix+=1;
    if(joy.active){ ix+=joy.x; iz+=-joy.y; }
    const len=Math.hypot(ix,iz);
    if(len>1){ ix/=len; iz/=len; }
    const fwd=V3(-Math.sin(camYaw),0,-Math.cos(camYaw));
    const right=V3(Math.cos(camYaw),0,-Math.sin(camYaw));
    const move=V3().addScaledVector(fwd,iz).addScaledVector(right,ix);
    const speed=4.6;
    playerState.vel.lerp(move.multiplyScalar(speed),1-Math.pow(.0001,dt));
    playerState.pos.addScaledVector(playerState.vel,dt);
    collide(playerState.pos);
    playerState.speedNow=playerState.vel.length();

    // facing: aim direction while firing/recently fired, else movement
    const aiming=firing||state.fireCooldown>0;
    let targetFacing=playerState.facing;
    if(aiming) targetFacing=Math.atan2(fwd.x,fwd.z);
    else if(playerState.speedNow>.6) targetFacing=Math.atan2(playerState.vel.x,playerState.vel.z);
    let diff=targetFacing-playerState.facing;
    while(diff>Math.PI)diff-=Math.PI*2;
    while(diff<-Math.PI)diff+=Math.PI*2;
    playerState.facing+=diff*Math.min(1,dt*11);

    // collect jewellery
    for(const c of cases){
      if(c.shattered&&!c.collected){
        const d=Math.hypot(playerState.pos.x-c.x,playerState.pos.z-c.z);
        if(d<1.75){
          c.collected=true; state.loot+=c.value;
          c.items.visible=false;
          burst(V3(c.x,1.5,c.z),0xffd76e,42,1.8,.9,-2.5,2.6);
          burst(V3(c.x,1.5,c.z),0x8dffb0,22,1.3,.8,-2,2.2);
          sfx.coin();
          toast('+'+money(c.value)+(state.loot>=GOAL?' — now escape through the exit':''),2);
          updateHUD();
        }
      }
    }
    // escape door
    if(playerState.pos.z>7.05&&Math.abs(playerState.pos.x)<1.25){
      if(state.loot>=GOAL) endGame(true);
      else if(state.doorToastCooldown<=0){
        toast('You need '+money(GOAL-state.loot)+' more before you run',2);
        state.doorToastCooldown=3;
      }
    }
    updateHUD();
  }

  // character animation
  player.position.copy(playerState.pos);
  player.rotation.y=playerState.facing;
  const moving=state.mode==='playing'?playerState.speedNow:0;
  playerState.walkPhase+=dt*(2+moving*2.1);
  const swing=clamp(moving/4.6,0,1)*.62;
  const ph=playerState.walkPhase;
  hipL.rotation.x=Math.sin(ph)*swing;
  hipR.rotation.x=Math.sin(ph+Math.PI)*swing;
  kneeL.rotation.x=Math.max(0,-Math.cos(ph))*swing*.9;
  kneeR.rotation.x=Math.max(0,Math.cos(ph))*swing*.9;
  body.position.y=Math.abs(Math.sin(ph))*swing*.07+(state.mode==='menu'?Math.sin(t*1.6)*.015:0);
  body.rotation.x=clamp(moving/4.6,0,1)*.1;
  playerState.recoil*=Math.pow(.0018,dt);
  const aimingPose=(state.mode==='playing'&&(firing||state.fireCooldown>-.4))||state.mode==='menu';
  const armTarget=aimingPose?-1.42+playerState.recoil*.5:Math.sin(ph+Math.PI)*swing*.7;
  shoulderR.rotation.x+=(armTarget-shoulderR.rotation.x)*Math.min(1,dt*14);
  elbowR.rotation.x+=((aimingPose?-.12:-.25)-elbowR.rotation.x)*Math.min(1,dt*14);
  const twoHands=state.weapon>0;
  const leftTarget=aimingPose&&twoHands?-1.25:Math.sin(ph)*swing*.7;
  shoulderL.rotation.x+=(leftTarget-shoulderL.rotation.x)*Math.min(1,dt*14);
  shoulderL.rotation.z=aimingPose&&twoHands?.55:.12;
  elbowL.rotation.x+=((aimingPose&&twoHands?-.5:-.3)-elbowL.rotation.x)*Math.min(1,dt*14);
  headGrp.rotation.y=state.mode==='menu'?Math.sin(t*.5)*.35:0;

  // jewellery idle motion + sparkle twinkle
  for(const c of cases){
    if(!c.collected){
      c.items.rotation.y=Math.sin(t*.7+c.x)*.16;
      c.items.position.y=c.shattered?Math.sin(t*3+c.x)*.05+.06:0;
    }
  }
  sparkles.material.opacity=.55+Math.sin(t*5)*.35;
  neon.material.opacity=.92+Math.sin(t*23)*.03+(Math.random()<.012?-.35:0);
  doorGlow.intensity=6+Math.sin(t*3.2)*2.2;

  // fx decay
  flash.material.opacity*=Math.pow(.000001,dt);
  flashLight.intensity*=Math.pow(.00001,dt);
  for(const tr of tracers){
    if(tr.life>0){ tr.life-=dt; tr.line.material.opacity=Math.max(0,tr.life/.09)*.95; }
  }
  for(const c of casings){
    if(c.life<=0) continue;
    c.life-=dt;
    c.vel.y-=9.8*dt;
    c.m.position.addScaledVector(c.vel,dt);
    c.m.rotation.x+=c.rot.x*dt; c.m.rotation.y+=c.rot.y*dt; c.m.rotation.z+=c.rot.z*dt;
    if(c.m.position.y<.03){ c.m.position.y=.03; c.vel.y*=-.4; c.vel.x*=.6; c.vel.z*=.6; }
    if(c.life<=0) c.m.position.y=-50;
  }
  updateParticles(dt);

  // camera: menu orbit, else third person
  if(state.mode==='menu'){
    const a=t*.14;
    camera.position.set(Math.sin(a)*8.6,3.1,Math.cos(a)*8.6+1.2);
    camera.lookAt(0,1.25,-.6);
    playerState.pos.set(0,0,3.4);
    playerState.facing=Math.PI+Math.sin(t*.3)*.4;
    player.position.copy(playerState.pos);
    player.rotation.y=playerState.facing;
  } else {
    const dist=state.mode==='ended'?7:camDist;
    camPos.set(
      playerState.pos.x+Math.sin(camYaw)*Math.cos(camPitch)*dist,
      1.65+Math.sin(camPitch)*dist,
      playerState.pos.z+Math.cos(camYaw)*Math.cos(camPitch)*dist);
    camPos.x=clamp(camPos.x,-STORE.x+.4,STORE.x-.4);
    camPos.z=clamp(camPos.z,-STORE.z+.4,STORE.z-.25);
    camPos.y=clamp(camPos.y,.7,STORE.h-.25);
    camera.position.lerp(camPos,1-Math.pow(.000001,dt));
    if(camera.position.lengthSq()===0) camera.position.copy(camPos);
    camTarget.set(playerState.pos.x,1.62,playerState.pos.z);
    camera.lookAt(camTarget);
  }
  renderer.render(scene,camera);
}

// boot
resetGame();
applyQuality();
camera.position.set(0,3.1,9.8);
animate();
const startBtn=$('btnStart');
startBtn.disabled=false;
startBtn.textContent='Start the job';
