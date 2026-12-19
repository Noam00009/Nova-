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
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa0a4);
scene.fog = new THREE.Fog(0xa8adb0, 34, 78);
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

let quality = 'ultra'; // ultra | high | balanced
const QUALITY_DPR = { ultra:3, high:2, balanced:1.25 };
const QUALITY_SHADOW = { ultra:4096, high:2048, balanced:1024 };
const QUALITY_LABEL = { ultra:'Ultra', high:'High', balanced:'Balanced' };
function applyQuality(){
  const dpr = Math.min(devicePixelRatio||1, QUALITY_DPR[quality]);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  if (window.__mirror) window.__mirror.visible = quality!=='balanced';
  if (window.__sparkles) window.__sparkles.material.size = quality==='ultra' ? .06 : .045;
  if (window.__sun) {
    const s = QUALITY_SHADOW[quality];
    if (window.__sun.shadow.mapSize.x !== s) {
      window.__sun.shadow.mapSize.set(s,s);
      if (window.__sun.shadow.map) { window.__sun.shadow.map.dispose(); window.__sun.shadow.map = null; }
    }
  }
  $('btnQuality').textContent = QUALITY_LABEL[quality]+' res';
  $('btnQualityMenu').textContent = 'Resolution: ' + QUALITY_LABEL[quality];
}
addEventListener('resize', applyQuality);

// ---------- procedural textures ----------
function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  if(repeat){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeat[0],repeat[1]); }
  return t;
}
const marbleTex = canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#e9e4da'; g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){ g.strokeStyle=`rgba(${140+Math.random()*60|0},${130+Math.random()*50|0},${120+Math.random()*40|0},${rand(.12,.4)})`;
    g.lineWidth=rand(.6,2.4); g.beginPath(); let x=rand(0,w),y=0; g.moveTo(x,y);
    while(y<h){ x+=rand(-26,26); y+=rand(18,52); g.lineTo(x,y); } g.stroke(); }
  g.strokeStyle='rgba(90,80,70,.55)'; g.lineWidth=3;
  g.strokeRect(0,0,w,h); g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
},[6,4]);
const wallTex = canvasTex(1024,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#3a2a52'); grad.addColorStop(1,'#241640');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,205,120,.5)'; g.lineWidth=3;
  for(let x=32;x<w;x+=96){ g.strokeRect(x,26,64,h-52); }
  g.fillStyle='rgba(255,205,120,.75)'; g.fillRect(0,h-14,w,4);
},[4,1]);
const sunsetTex = canvasTex(2048,1024,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#aebfc9'); grad.addColorStop(.45,'#c8cdd0'); grad.addColorStop(.72,'#ddd6c8'); grad.addColorStop(.9,'#e8e0d0'); grad.addColorStop(1,'#efe8da');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  const sun=g.createRadialGradient(w*.5,h*.8,10,w*.5,h*.8,190);
  sun.addColorStop(0,'rgba(255,246,200,1)'); sun.addColorStop(.25,'rgba(255,190,90,.95)'); sun.addColorStop(1,'rgba(255,140,60,0)');
  g.fillStyle=sun; g.fillRect(0,0,w,h);
  g.fillStyle='#fff3c4'; g.beginPath(); g.arc(w*.5,h*.8,52,0,7); g.fill();
  g.fillStyle='rgba(74,80,88,.92)';
  for(let x=0;x<w;x+=64){ const bh=rand(50,150); g.fillRect(x,h-bh,58,bh); }
  g.fillStyle='rgba(240,238,230,.85)';
  for(let i=0;i<260;i++) g.fillRect(rand(0,w),rand(h*.62,h-8),3,4);
  // palm silhouettes
  g.strokeStyle='rgba(52,64,56,.95)'; g.lineCap='round';
  for(const px of [90,210,820,940]){
    g.lineWidth=11; g.beginPath(); g.moveTo(px,h); g.quadraticCurveTo(px+16,h-150,px+42,h-235); g.stroke();
    g.lineWidth=7;
    for(let a=0;a<7;a++){ const ang=Math.PI*(0.08+a*0.14);
      g.beginPath(); g.moveTo(px+42,h-235);
      g.quadraticCurveTo(px+42+Math.cos(ang)*78,h-235-Math.sin(ang)*52,px+42+Math.cos(ang)*128,h-235-Math.sin(ang)*30+44); g.stroke(); }
  }
});
const neonTex = canvasTex(2048,384,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  g.font='700 208px Georgia, serif'; g.textAlign='center'; g.textBaseline='middle';
  g.shadowColor='#ff4e8a'; g.shadowBlur=34; g.strokeStyle='#ffd7ea'; g.lineWidth=3;
  g.strokeText('Lumière', w/2, h/2-52);
  g.shadowColor='#7fe7ff'; g.shadowBlur=22; g.fillStyle='#dff7ff';
  g.font='600 80px system-ui, sans-serif';
  g.fillText('J O A I L L E R I E', w/2, h/2+116);
});
const posterTex = (c1,c2,label)=>canvasTex(512,768,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,h); grad.addColorStop(0,c1); grad.addColorStop(1,c2);
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.85)'; g.lineWidth=4; g.strokeRect(14,14,w-28,h-28);
  g.fillStyle='rgba(255,255,255,.92)';
  g.beginPath(); g.moveTo(w/2,70); g.lineTo(w/2+58,140); g.lineTo(w/2,250); g.lineTo(w/2-58,140); g.closePath(); g.fill();
  g.fillStyle='#1b1035'; g.font='800 34px system-ui'; g.textAlign='center'; g.fillText(label,w/2,h-52);
});

const woodTex = canvasTex(1024,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#4a2c20'); grad.addColorStop(1,'#2c1811');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  for(let i=0;i<130;i++){ g.strokeStyle=`rgba(${20+Math.random()*60|0},${10+Math.random()*34|0},8,${rand(.15,.5)})`;
    g.lineWidth=rand(.7,3.2); g.beginPath(); const y=rand(0,h); g.moveTo(0,y);
    for(let x=0;x<=w;x+=64) g.lineTo(x,y+Math.sin(x*.01+i)*rand(2,9)); g.stroke(); }
  for(let i=0;i<26;i++){ g.strokeStyle='rgba(255,190,120,.10)'; g.lineWidth=rand(1,2.4);
    g.beginPath(); const y=rand(0,h); g.moveTo(0,y); g.lineTo(w,y+rand(-14,14)); g.stroke(); }
},[2,1]);
const carpetTex = canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#6d0f2b'; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ g.fillStyle=`rgba(${120+Math.random()*90|0},${16+Math.random()*30|0},${40+Math.random()*40|0},.5)`;
    g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.strokeStyle='rgba(255,205,120,.85)'; g.lineWidth=7; g.strokeRect(26,26,w-52,h-52);
  g.lineWidth=3; g.strokeRect(52,52,w-104,h-104);
  g.fillStyle='rgba(255,205,120,.5)';
  for(let y=110;y<h-80;y+=128){ g.save(); g.translate(w/2,y); g.rotate(Math.PI/4);
    g.fillRect(-26,-26,52,52); g.restore(); }
},[1,3]);
const velvetTex = canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#8a8a8a'; g.fillRect(0,0,w,h);
  for(let i=0;i<16000;i++){ const v=90+Math.random()*110|0;
    g.fillStyle=`rgb(${v},${v},${v})`; g.fillRect(rand(0,w),rand(0,h),2,3); }
},[3,2]);
const buildingTex = canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#170a2e'; g.fillRect(0,0,w,h);
  for(let y=26;y<h-30;y+=44) for(let x=22;x<w-30;x+=42){
    g.fillStyle=Math.random()<.62?'rgba(255,214,140,.95)':'rgba(70,50,110,.8)';
    g.fillRect(x,y,24,28); }
});
const stripeTex = (c1,c2)=>canvasTex(256,256,(g,w,h)=>{
  g.fillStyle=c1; g.fillRect(0,0,w,h); g.fillStyle=c2;
  for(let x=0;x<w;x+=42) g.fillRect(x,0,16,h);
},[2,2]);
// grey stone/carpet floor like the reference: matte, speckled, large slabs
const greyFloorTex = canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#6f7276'; g.fillRect(0,0,w,h);
  for(let i=0;i<26000;i++){ const v=88+Math.random()*52|0;
    g.fillStyle=`rgba(${v},${v+2},${v+5},.55)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  for(let i=0;i<40;i++){ g.strokeStyle=`rgba(52,54,58,${rand(.08,.22)})`; g.lineWidth=rand(1,3);
    g.beginPath(); let x=rand(0,w),y=0; g.moveTo(x,y);
    while(y<h){ x+=rand(-30,30); y+=rand(24,60); g.lineTo(x,y); } g.stroke(); }
  g.strokeStyle='rgba(40,42,46,.65)'; g.lineWidth=4; g.strokeRect(0,0,w,h);
  g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
},[5,4]);
// light grey panelled walls
const paleWallTex = canvasTex(1024,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#c9cbc9'); grad.addColorStop(1,'#a9aba8');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ const v=150+Math.random()*55|0;
    g.fillStyle=`rgba(${v},${v},${v-3},.35)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.strokeStyle='rgba(90,92,94,.55)'; g.lineWidth=3;
  for(let x=24;x<w;x+=170) g.strokeRect(x,28,142,h-56);
  g.fillStyle='rgba(70,72,76,.8)'; g.fillRect(0,h-16,w,6);
},[4,1]);
// burgundy patterned suit fabric (small diamond motif)
const suitTex = canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#5e1f2e'; g.fillRect(0,0,w,h);
  for(let i=0;i<12000;i++){ g.fillStyle=`rgba(${86+Math.random()*46|0},${26+Math.random()*20|0},${40+Math.random()*22|0},.5)`;
    g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.fillStyle='rgba(214,164,140,.5)';
  for(let y=18;y<h;y+=42) for(let x=18+((y/42)%2)*21;x<w;x+=42){
    g.save(); g.translate(x,y); g.rotate(Math.PI/4); g.fillRect(-4,-4,8,8); g.restore(); }
},[2,2]);
// dark charcoal cabinetry with drawer fronts
const cabinetTex = canvasTex(1024,512,(g,w,h)=>{
  g.fillStyle='#2c2e33'; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ const v=34+Math.random()*26|0;
    g.fillStyle=`rgba(${v},${v+2},${v+6},.5)`; g.fillRect(rand(0,w),rand(0,h),3,2); }
  g.strokeStyle='rgba(10,11,14,.9)'; g.lineWidth=5;
  for(let x=0;x<=w;x+=256){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); }
  g.beginPath(); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
},[2,1]);

// ---------- materials ----------
const M = {
  gold:  new THREE.MeshStandardMaterial({color:0xd9a441, metalness:1, roughness:.24, envMapIntensity:1.5}),
  goldBright: new THREE.MeshStandardMaterial({color:0xffcf6e, metalness:1, roughness:.12, envMapIntensity:1.9}),
  chrome:new THREE.MeshStandardMaterial({color:0xdfe6ee, metalness:1, roughness:.16, envMapIntensity:1.4}),
  darkWood:new THREE.MeshPhysicalMaterial({map:woodTex, bumpMap:woodTex, bumpScale:.6, metalness:.1, roughness:.34, clearcoat:.85, clearcoatRoughness:.22, envMapIntensity:1}),
  velvet:new THREE.MeshStandardMaterial({color:0x4a2028, bumpMap:velvetTex, bumpScale:1.4, roughness:1}),
  velvetBlue:new THREE.MeshStandardMaterial({color:0x2c4a7c, bumpMap:velvetTex, bumpScale:1.4, roughness:1}),
  glass: new THREE.MeshPhysicalMaterial({color:0xcfeef5, metalness:0, roughness:.03, transparent:true, opacity:.17, clearcoat:1, clearcoatRoughness:.05, envMapIntensity:2.4, side:THREE.DoubleSide, depthWrite:false}),
  glassCracked: new THREE.MeshPhysicalMaterial({color:0xe8fbff, metalness:0, roughness:.35, transparent:true, opacity:.45, envMapIntensity:1.4, side:THREE.DoubleSide, depthWrite:false}),
  wall:  new THREE.MeshStandardMaterial({map:paleWallTex, bumpMap:paleWallTex, bumpScale:.35, roughness:.88, envMapIntensity:.35}),
  charcoal:new THREE.MeshPhysicalMaterial({map:cabinetTex, bumpMap:cabinetTex, bumpScale:.4, metalness:.25, roughness:.42, clearcoat:.5, clearcoatRoughness:.3, envMapIntensity:.8}),
  trayWhite:new THREE.MeshStandardMaterial({color:0xe8e6e1, roughness:.55, envMapIntensity:.5}),
  trayDark:new THREE.MeshStandardMaterial({color:0x23252b, roughness:.7, envMapIntensity:.4}),
  bustBlue:new THREE.MeshStandardMaterial({color:0x2c4a7c, roughness:.6, envMapIntensity:.6}),
  ceiling:new THREE.MeshStandardMaterial({color:0xb9bab6, roughness:.95}),
  black: new THREE.MeshStandardMaterial({color:0x14151c, metalness:.6, roughness:.45}),
  gunMetal:new THREE.MeshStandardMaterial({color:0x23262e, metalness:.9, roughness:.34, envMapIntensity:1.1}),
  diamond:new THREE.MeshPhysicalMaterial({color:0xd8f8ff, metalness:0, roughness:.01, transparent:true, opacity:.94, clearcoat:1, envMapIntensity:3.6, emissive:0x2a7d9e, emissiveIntensity:.9, flatShading:true}),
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
scene.add(new THREE.HemisphereLight(0xf2f0ea, 0x55565a, .85));
const sun = new THREE.DirectionalLight(0xfff2df, 2.3);
sun.position.set(3,7,18); sun.castShadow=true;
sun.shadow.mapSize.set(4096,4096);
sun.shadow.camera.left=-14; sun.shadow.camera.right=14; sun.shadow.camera.top=12; sun.shadow.camera.bottom=-8; sun.shadow.normalBias=.02;
sun.shadow.camera.far=45; sun.shadow.bias=-0.0004;
scene.add(sun); scene.add(sun.target); window.__sun=sun;
for(const x of [-7,0,7]){
  const spot=new THREE.SpotLight(0xfff6e8, 42, 18, .72, .6, 1.6);
  spot.position.set(x,4.05,-1); spot.target.position.set(x,0,-1);
  scene.add(spot, spot.target);
}
const chandLight = new THREE.PointLight(0xfff0d8, 15, 17, 1.7); chandLight.position.set(0,3.4,-1); scene.add(chandLight);
const neonLight = new THREE.PointLight(0xffe8c8, 5, 11, 1.8); neonLight.position.set(0,3.1,-6.9); scene.add(neonLight);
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
  clipBias:.003, textureWidth:1024, textureHeight:1024, color:0x6a6e72 });
mirror.rotation.x=-Math.PI/2; mirror.position.y=0; scene.add(mirror); window.__mirror=mirror;
const floorOverlay=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshPhysicalMaterial({map:greyFloorTex, bumpMap:greyFloorTex, bumpScale:.5, transparent:true, opacity:.9, roughness:.62, metalness:.04, clearcoat:.18, clearcoatRoughness:.5, envMapIntensity:.45, depthWrite:false}));
floorOverlay.rotation.x=-Math.PI/2; floorOverlay.position.y=.012; floorOverlay.receiveShadow=true; scene.add(floorOverlay);
const plainFloor=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshStandardMaterial({map:greyFloorTex, bumpMap:greyFloorTex, bumpScale:.5, roughness:.7, metalness:.05, envMapIntensity:.4}));
plainFloor.rotation.x=-Math.PI/2; plainFloor.position.y=-.01; plainFloor.receiveShadow=true; scene.add(plainFloor);
const carpet=box(2.6,.025,5.6,new THREE.MeshStandardMaterial({color:0x5a5c60,bumpMap:velvetTex,bumpScale:1.2,roughness:1}),0,.026,5.1,false);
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
  for(let i=0;i<=4;i++) scene.add(box(.09,2.7,.12,M.chrome,sx*4.4-3.2+i*1.6,1.9,STORE.z));
  scene.add(box(6.5,.1,.14,M.chrome,sx*4.4,3.24,STORE.z));
  scene.add(box(6.5,.1,.14,M.chrome,sx*4.4,.56,STORE.z));
}
// exit door (glowing frame)
const doorGroup=new THREE.Group(); doorGroup.position.set(0,0,STORE.z); scene.add(doorGroup);
const doorGlass=new THREE.Mesh(new THREE.PlaneGeometry(2.2,3.2),
  new THREE.MeshPhysicalMaterial({color:0x9fe8ff,transparent:true,opacity:.28,roughness:.05,envMapIntensity:1.6,side:THREE.DoubleSide,depthWrite:false}));
doorGlass.position.y=1.6; doorGlass.rotation.y=Math.PI; doorGroup.add(doorGlass);
for(const dx of [-1.16,0,1.16]) doorGroup.add(box(.1,3.25,.14,M.chrome,dx,1.62,0));
doorGroup.add(box(2.45,.12,.16,M.chrome,0,3.28,0));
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
for(let x=-9;x<=9;x+=4.5) scene.add(box(.32,.24,STORE.z*2,M.charcoal,x,STORE.h-.12,0,false));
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
const neon=new THREE.Mesh(new THREE.PlaneGeometry(4.6,.62),
  new THREE.MeshBasicMaterial({map:canvasTex(1400,200,(g,w,h)=>{g.clearRect(0,0,w,h);
    g.font='600 118px Georgia, serif'; g.textAlign='center'; g.textBaseline='middle';
    g.fillStyle='rgba(226,222,214,.95)'; g.fillText('L U M I È R E',w/2,h/2);}),transparent:true,depthWrite:false}));
neon.position.set(0,3.78,-STORE.z+.2); scene.add(neon);

// posters on side walls
const posters=[['#4c4f57','#23252b','DIAMONDS',-STORE.x+.18,-2.5,Math.PI/2],
               ['#33506e','#1d2733','SAPPHIRE',-STORE.x+.18,2.8,Math.PI/2],
               ['#6e5a33','#2e2a22','GOLD',STORE.x-.18,-2.5,-Math.PI/2],
               ['#5e2432','#2b1d22','RUBIES',STORE.x-.18,2.8,-Math.PI/2]];
for(const [c1,c2,label,x,z,ry] of posters){
  const p=new THREE.Mesh(new THREE.PlaneGeometry(1.7,2.55),
    new THREE.MeshStandardMaterial({map:posterTex(c1,c2,label),roughness:.6,emissive:0xffffff,emissiveMap:posterTex(c1,c2,label),emissiveIntensity:.18}));
  p.position.set(x,2.1,z); p.rotation.y=ry; scene.add(p);
  const frame=box(1.84,2.69,.06,M.charcoal,x,2.1,z); frame.rotation.y=ry;
  frame.position.x += (ry>0?-.04:.04); scene.add(frame);
}

// vault on back wall (right)
const vault=new THREE.Group(); vault.position.set(8.6,0,-STORE.z+.55); scene.add(vault);
vault.add(box(3.1,3.3,.8,M.black,0,1.65,0));
const vaultDoor=cyl(1.18,1.18,.22,M.chrome,0,1.7,.45,40); vaultDoor.rotation.x=Math.PI/2; vault.add(vaultDoor);
const vaultRing=new THREE.Mesh(new THREE.TorusGeometry(.92,.07,12,44),M.chrome);
vaultRing.position.set(0,1.7,.58); vault.add(vaultRing);
const vaultWheel=new THREE.Mesh(new THREE.TorusGeometry(.34,.045,10,28),M.chrome);
vaultWheel.position.set(0,1.7,.66); vault.add(vaultWheel);
for(let i=0;i<4;i++){ const spoke=box(.62,.06,.05,M.chrome,0,1.7,.66); spoke.rotation.z=i*Math.PI/4; vault.add(spoke); }
addCollider(8.6,-STORE.z+.55,1.65,.7);

// shelves on left wall with gems
for(let s=0;s<3;s++){
  const y=.9+s*.85;
  scene.add(box(.55,.07,6.4,M.charcoal,-STORE.x+.45,y,-.5));
  scene.add(box(.06,.05,6.4,M.chrome,-STORE.x+.72,y+.02,-.5,false));
  for(let i=0;i<9;i++){
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(rand(.09,.15)),
      [M.diamond,M.ruby,M.emerald,M.goldBright][i%4]);
    gem.position.set(-STORE.x+.45,y+.2,-3.4+i*.72); gem.castShadow=true; scene.add(gem);
  }
}
addCollider(-STORE.x+.45,-.5,.55,3.3);

// service counter across the back
const counter=new THREE.Group(); counter.position.set(-2.5,0,-6.3); scene.add(counter);
counter.add(box(9,1.02,1.1,M.charcoal,0,.51,0));
counter.add(box(9.2,.09,1.3,M.chrome,0,1.06,0));
for(let i=0;i<6;i++) for(const hy of [.78,.34])
  counter.add(box(.5,.045,.04,M.chrome,-3.7+i*1.48,hy,.57,false));
// dark feature wall with three lit niches holding blue vases (reference back wall)
{
  const feature=box(11.5,3.1,.16,new THREE.MeshStandardMaterial({color:0x2e3036,roughness:.85}),-2.2,2.35,-STORE.z+.22,false);
  scene.add(feature);
  for(let i=0;i<3;i++){
    const nx=-5.9+i*3.7;
    const niche=box(2.5,1.7,.1,new THREE.MeshStandardMaterial({color:0x1d1f24,roughness:.9}),nx,2.72,-STORE.z+.32,false);
    scene.add(niche);
    scene.add(box(2.56,.07,.14,M.chrome,nx,3.6,-STORE.z+.34,false));
    scene.add(box(2.56,.07,.14,M.chrome,nx,1.85,-STORE.z+.34,false));
    const strip=box(2.3,.04,.04,new THREE.MeshStandardMaterial({color:0xfff3da,emissive:0xffe9c4,emissiveIntensity:2.4}),nx,3.5,-STORE.z+.4,false);
    scene.add(strip);
    const vaseMat=new THREE.MeshPhysicalMaterial({color:i===1?0x35507e:0x2c4a7c,roughness:.18,clearcoat:.9,envMapIntensity:1.4});
    const vase=new THREE.Mesh(new THREE.SphereGeometry(.34,24,18),vaseMat);
    vase.scale.set(1,1.28,1); vase.position.set(nx,2.42,-STORE.z+.52); vase.castShadow=true; scene.add(vase);
    scene.add(cyl(.13,.18,.34,vaseMat,nx,2.95,-STORE.z+.52,18));
    const side=new THREE.Mesh(new THREE.SphereGeometry(.2,20,14),vaseMat);
    side.scale.set(1,1.25,1); side.position.set(nx+.72,2.24,-STORE.z+.52); scene.add(side);
    const nicheLight=new THREE.PointLight(0xfff0d8,4.5,4.2,1.8);
    nicheLight.position.set(nx,3.3,-STORE.z+1.1); scene.add(nicheLight);
  }
}
const counterGlass=new THREE.Mesh(new THREE.BoxGeometry(8.7,.62,.9),M.glass);
counterGlass.position.y=1.42; counter.add(counterGlass);
for(let i=0;i<7;i++){
  const item=new THREE.Mesh(new THREE.OctahedronGeometry(.13),[M.diamond,M.ruby,M.emerald][i%3]);
  item.position.set(-3.6+i*1.2,1.3,0); counter.add(item);
}
addCollider(-2.5,-6.3,4.7,.75);

// plants in corners
for(const [px,pz] of [[-10.8,6.6],[10.8,6.6],[-10.8,-6.6]]){
  const pot=cyl(.34,.26,.6,M.charcoal,px,.3,pz,16); scene.add(pot);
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
    const bust=cyl(.05,.16,.3,M.bustBlue,0,-.12,-.05,14); g.add(bust);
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
// U-shaped counter wrapping the centre, opening toward the entrance (reference layout)
const CASE_DEFS=[
  {x:-4.7,z:2.5,ry:Math.PI/2,value:8000},{x:-4.7,z:-.1,ry:Math.PI/2,value:11000},{x:-4.7,z:-2.7,ry:Math.PI/2,value:9000},
  {x:-2.55,z:-3.9,ry:0,value:13000},{x:0,z:-4.05,ry:0,value:15000},{x:2.55,z:-3.9,ry:0,value:12000},
  {x:4.7,z:-2.7,ry:-Math.PI/2,value:10000},{x:4.7,z:-.1,ry:-Math.PI/2,value:9000},{x:4.7,z:2.5,ry:-Math.PI/2,value:8000},
];
const KINDS=['necklace','ring','diamond','watch'];
const cases=[];
CASE_DEFS.forEach((def,i)=>{
  const grp=new THREE.Group(); grp.position.set(def.x,0,def.z); grp.rotation.y=def.ry||0; scene.add(grp);
  grp.add(box(2.5,.92,1.15,M.charcoal,0,.46,0));
  grp.add(box(2.62,.07,1.27,M.chrome,0,.95,0));
  grp.add(box(2.62,.1,1.27,M.charcoal,0,.05,0));
  for(const hx of [-.62,.62]) grp.add(box(.52,.045,.04,M.chrome,hx,.66,.59,false));
  for(const hx of [-.62,.62]) grp.add(box(.52,.045,.04,M.chrome,hx,.3,.59,false));
  const cushion=box(2.3,.1,.95,i%3===0?M.trayWhite:i%3===1?M.trayDark:M.velvetBlue,0,1.03,0,false); grp.add(cushion);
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
    grp.add(box(.05,.8,.05,M.chrome,ex,1.38,ez,false));
  grp.add(box(2.56,.05,1.21,M.chrome,0,1.79,0,false));
  const c={...def,grp,glass,items,hp:2,shattered:false,collected:false,baseY:1.32};
  glass.userData.caseRef=c;
  cases.push(c); shootables.push(glass);
  if(Math.abs(def.ry||0)>1) addCollider(def.x,def.z,.72,1.38); else addCollider(def.x,def.z,1.38,.72);
});


// ---------- extra set dressing: columns, coffers, street outside ----------
// marble columns with gold capitals
for(const cx of [-10.6,10.6]) for(const cz of [-4.4,0,4.4]){
  const col=cyl(.34,.38,STORE.h,new THREE.MeshStandardMaterial({map:paleWallTex,roughness:.7,envMapIntensity:.4}),cx,STORE.h/2,cz,24);
  scene.add(col);
  scene.add(box(.92,.24,.92,M.charcoal,cx,STORE.h-.16,cz));
  scene.add(box(.92,.3,.92,M.charcoal,cx,.15,cz));
  const band=new THREE.Mesh(new THREE.TorusGeometry(.37,.035,10,28),M.chrome);
  band.rotation.x=Math.PI/2; band.position.set(cx,2.6,cz); scene.add(band);
  addCollider(cx,cz,.5,.5);
}
// ceiling coffers with gold trim
for(let x=-8;x<=8;x+=4) for(let z=-5;z<=5;z+=3.4){
  scene.add(box(3.2,.07,2.5,new THREE.MeshStandardMaterial({color:0xa9aba8,roughness:.9}),x,STORE.h-.05,z,false));
  scene.add(box(3.34,.05,.09,M.charcoal,x,STORE.h-.09,z-1.28,false));
  scene.add(box(3.34,.05,.09,M.charcoal,x,STORE.h-.09,z+1.28,false));
}
// case trim: gold name plates + under-case glow strips
for(const c of cases){
  c.grp.add(box(.9,.13,.03,M.chrome,0,.86,.6,false));
  const strip=box(2.3,.035,.035,new THREE.MeshStandardMaterial({color:0xffe2a8,emissive:0xfff0d8,emissiveIntensity:1.5}),0,.99,.62,false);
  c.grp.add(strip);
  for(const ex of [-1.18,1.18]) c.grp.add(box(.07,.92,.07,M.chrome,ex,.46,.55,false));
}
// two white modern chairs in the foreground, facing the counters
for(const [chx,chz,cry] of [[-2.1,4.7,.25],[2.2,4.9,-.2]]){
  const chair=new THREE.Group(); chair.position.set(chx,0,chz); chair.rotation.y=Math.PI+cry; scene.add(chair);
  const white=new THREE.MeshStandardMaterial({color:0xe9e7e2,roughness:.5,envMapIntensity:.6});
  chair.add(box(.78,.09,.72,white,0,.48,0));
  const back=box(.78,.85,.09,white,0,.95,-.36); back.rotation.x=-.12; chair.add(back);
  for(const lx of [-.32,.32]) for(const lz of [-.28,.28])
    chair.add(cyl(.028,.028,.48,M.chrome,lx,.24,lz,10));
  addCollider(chx,chz,.48,.48);
}
// pale column right foreground
{
  const col=cyl(.42,.46,STORE.h,new THREE.MeshStandardMaterial({map:paleWallTex,roughness:.7}),8.1,STORE.h/2,4.6,24);
  scene.add(col); scene.add(box(1.05,.3,1.05,M.charcoal,8.1,.15,4.6)); addCollider(8.1,4.6,.58,.58);
}
// street outside the windows: pavement, road, buildings, palms, parked car
{
  const pavement=box(46,.08,4.6,new THREE.MeshStandardMaterial({color:0x4b4258,roughness:.9}),0,-.02,10.4,false);
  scene.add(pavement);
  const road=box(46,.06,5,new THREE.MeshStandardMaterial({color:0x1d1d26,roughness:.55,metalness:.25,envMapIntensity:.8}),0,-.03,15,false);
  scene.add(road);
  for(let x=-20;x<=20;x+=4) scene.add(box(1.8,.02,.18,new THREE.MeshBasicMaterial({color:0xffd98a}),x,.02,15,false));
  const bMat=new THREE.MeshStandardMaterial({map:buildingTex,emissive:0xffffff,emissiveMap:buildingTex,emissiveIntensity:.55,roughness:.9});
  for(const [bx,bw,bh] of [[-15,7,13],[-7.5,6,9],[8,6.5,11],[15.5,7,15],[0,5,7]]){
    const b=box(bw,bh,3,bMat,bx,bh/2,20.5,false); scene.add(b);
  }
  const trunkMat=new THREE.MeshStandardMaterial({color:0x5e4630,roughness:.95});
  const frondMat=new THREE.MeshStandardMaterial({color:0x1e7a4c,roughness:.85,side:THREE.DoubleSide});
  for(const px of [-9.5,-5.5,5.5,9.5]){
    let x=px,y=0; const lean=px<0?.14:-.14;
    for(let i=0;i<6;i++){ const seg=cyl(.11-i*.008,.13-i*.008,.95,trunkMat,x,y+.47,10.9,10);
      seg.rotation.z=lean; scene.add(seg); x+=lean*.9; y+=.92; }
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2;
      const frond=new THREE.Mesh(new THREE.ConeGeometry(.17,2.5,5),frondMat);
      frond.position.set(x+Math.cos(a)*1.05,y+.45,10.9+Math.sin(a)*1.05);
      frond.rotation.set(Math.sin(a)*1.15,0,-Math.cos(a)*1.15);
      frond.scale.z=.28; scene.add(frond);
    }
    for(let i=0;i<4;i++){ const nut=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),trunkMat);
      nut.position.set(x+rand(-.18,.18),y-.05,10.9+rand(-.18,.18)); scene.add(nut); }
  }
  // parked sports car (original primitive model)
  const car=new THREE.Group(); car.position.set(-6.4,0,13.6); car.rotation.y=.06; scene.add(car);
  const paint=new THREE.MeshPhysicalMaterial({color:0xc2184f,metalness:.35,roughness:.16,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.8});
  car.add(box(4.3,.52,1.85,paint,0,.48,0));
  car.add(box(4.45,.3,1.9,paint,0,.3,0));
  const cabin=box(2.1,.48,1.62,new THREE.MeshPhysicalMaterial({color:0x101c2c,metalness:.7,roughness:.08,clearcoat:1,envMapIntensity:2}),-.15,.92,0);
  car.add(cabin);
  car.add(box(.5,.1,1.7,M.black,-2.05,.78,0)); // spoiler
  for(const [wx,wz] of [[-1.45,.92],[1.45,.92],[-1.45,-.92],[1.45,-.92]]){
    const wheel=cyl(.34,.34,.26,M.black,wx,.34,wz,22); wheel.rotation.x=Math.PI/2; car.add(wheel);
    const hub=cyl(.17,.17,.28,M.chrome,wx,.34,wz,14); hub.rotation.x=Math.PI/2; car.add(hub);
  }
  for(const hz of [-.62,.62]){
    const lamp=box(.08,.13,.42,new THREE.MeshStandardMaterial({color:0xfff3cf,emissive:0xffd98a,emissiveIntensity:2.6}),2.18,.52,hz,false);
    car.add(lamp);
    const tail=box(.08,.11,.42,new THREE.MeshStandardMaterial({color:0xff3355,emissive:0xff2244,emissiveIntensity:2}),-2.18,.55,hz,false);
    car.add(tail);
  }
  const carGlow=new THREE.PointLight(0xffd98a,5,6,1.9); carGlow.position.set(-3.6,.6,13.6); scene.add(carGlow);
}

// ambient sparkles inside cases
const sparkleGeo=new THREE.BufferGeometry();
{
  const pos=new Float32Array(420*3);
  for(let i=0;i<420;i++){
    const c=CASE_DEFS[i%CASE_DEFS.length];
    pos[i*3]=c.x+rand(-1.1,1.1); pos[i*3+1]=rand(1.1,1.7); pos[i*3+2]=c.z+rand(-.45,.45);
  }
  sparkleGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
}
const sparkles=new THREE.Points(sparkleGeo,new THREE.PointsMaterial({
  color:0xfff3da,size:.04,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(sparkles); window.__sparkles=sparkles;

// ---------- character ----------
function limb(mat,r,len){
  const pivot=new THREE.Group();
  const m=cyl(r*.82,r,len,mat,0,-len/2,0,12); pivot.add(m);
  return pivot;
}
const skin=new THREE.MeshStandardMaterial({color:0xe3b48f,roughness:.62});
const jacket=new THREE.MeshStandardMaterial({map:suitTex,bumpMap:suitTex,bumpScale:.5,roughness:.78});
const shirt=new THREE.MeshStandardMaterial({color:0xf4f1ea,roughness:.85});
const trousers=new THREE.MeshStandardMaterial({map:suitTex,roughness:.82});
const hairMat=new THREE.MeshStandardMaterial({color:0xc9a86a,roughness:.75});

const player=new THREE.Group(); scene.add(player);
const body=new THREE.Group(); player.add(body);
const hips=box(.4,.24,.26,trousers,0,.98,0); body.add(hips);
const torso=box(.46,.62,.3,jacket,0,1.38,0); body.add(torso);
const chest=box(.3,.5,.05,shirt,0,1.4,.155,false); body.add(chest);
// white scarf around the neck
const scarf=new THREE.Mesh(new THREE.TorusGeometry(.155,.055,12,28),shirt);
scarf.position.set(0,1.66,.01); scarf.rotation.x=Math.PI/2-.18; scarf.castShadow=true; body.add(scarf);
body.add(box(.13,.3,.04,shirt,.09,1.44,.18,false));
// big tan duffel bag slung over the left shoulder; bulges as loot is collected
const duffel=new THREE.Group(); duffel.position.set(-.42,.92,-.05); duffel.rotation.z=.16; body.add(duffel);
const duffelMat=new THREE.MeshStandardMaterial({color:0xa97c50,roughness:.82,bumpMap:velvetTex,bumpScale:.7});
const duffelBody=cyl(.21,.21,.62,duffelMat,0,0,0,20); duffelBody.rotation.z=Math.PI/2-.25; duffel.add(duffelBody);
for(const ex of [-.3,.3]){ const cap=new THREE.Mesh(new THREE.SphereGeometry(.21,18,12),duffelMat);
  cap.position.set(ex*Math.cos(.25),-ex*Math.sin(.25)*-1,0); cap.scale.set(.55,1,1); duffel.add(cap); }
for(const bx of [-.16,.14]){ const strap=new THREE.Mesh(new THREE.TorusGeometry(.215,.028,8,24),
  new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.85}));
  strap.position.x=bx; strap.rotation.y=Math.PI/2-.25; duffel.add(strap); }
const shoulderStrap=box(.07,1.05,.03,new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.85}),-.13,1.38,-.17,false);
shoulderStrap.rotation.z=-.62; body.add(shoulderStrap);
const headGrp=new THREE.Group(); headGrp.position.set(0,1.78,0); body.add(headGrp);
const head=new THREE.Mesh(new THREE.SphereGeometry(.17,24,18),skin);
head.scale.set(.92,1.08,.98); head.castShadow=true; headGrp.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.178,24,14,0,Math.PI*2,0,Math.PI*.52),hairMat);
hair.scale.set(.95,1.05,1); hair.position.y=.025; hair.rotation.x=-.18; headGrp.add(hair);
for(const sx of [-1,1]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.019,8,8),new THREE.MeshBasicMaterial({color:0x201812}));
  eye.position.set(sx*.06,.03,.155); headGrp.add(eye);
  headGrp.add(box(.07,.016,.02,hairMat,sx*.06,.085,.155,false));
}
// slicked-back blond top sweep
const sweep=box(.24,.07,.3,hairMat,0,.15,-.03,false); sweep.rotation.x=-.22; headGrp.add(sweep);
const nose=box(.045,.07,.05,skin,0,-.015,.165,false); headGrp.add(nose);
const mouth=box(.07,.016,.02,new THREE.MeshStandardMaterial({color:0x7a4632,roughness:.8}),0,-.095,.155,false); headGrp.add(mouth);
for(const sx of [-1,1]){ const ear=new THREE.Mesh(new THREE.SphereGeometry(.04,10,8),skin);
  ear.position.set(sx*.155,0,0); headGrp.add(ear); }
const belt=box(.42,.07,.28,new THREE.MeshStandardMaterial({color:0x3a2418,roughness:.8}),0,1.08,0,false); body.add(belt);
body.add(box(.12,.055,.03,M.chrome,0,1.08,.15,false));
const shoulderL=limb(jacket,.085,.34); shoulderL.position.set(-.3,1.62,0); body.add(shoulderL);
const shoulderR=limb(jacket,.085,.34); shoulderR.position.set(.3,1.62,0); body.add(shoulderR);
const elbowL=limb(jacket,.062,.3); elbowL.position.y=-.34; shoulderL.add(elbowL);
const elbowR=limb(jacket,.062,.3); elbowR.position.y=-.34; shoulderR.add(elbowR);
const handR=new THREE.Group(); handR.position.y=-.32; elbowR.add(handR);
const handL=new THREE.Group(); handL.position.y=-.32; elbowL.add(handL);
const hipL=limb(trousers,.105,.44); hipL.position.set(-.13,.92,0); body.add(hipL);
const hipR=limb(trousers,.105,.44); hipR.position.set(.13,.92,0); body.add(hipR);
const kneeL=limb(trousers,.08,.42); kneeL.position.y=-.44; hipL.add(kneeL);
const kneeR=limb(trousers,.08,.42); kneeR.position.y=-.44; hipR.add(kneeR);
for(const knee of [kneeL,kneeR]){
  const shoe=box(.13,.09,.3,new THREE.MeshStandardMaterial({color:0x2a201c,roughness:.45}),0,-.44,.06);
  knee.add(shoe);
  const sole=box(.14,.035,.32,new THREE.MeshStandardMaterial({color:0x171310,roughness:.6}),0,-.5,.06,false);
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
  g.add(box(.05,.03,.02,M.black,0,.08,-.09,false));
  g.add(box(.06,.03,.09,M.gold,0,-.175,-.055,false));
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
  for(let i=0;i<4;i++) g.add(box(.065,.03,.05,M.black,0,.02,.3+i*.09,false));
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
// fake bloom: additive glow sprites on neon, chandeliers, exit (cheaper than post-processing on phones)
function addGlow(x,y,z,scale,color,opacity){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.position.set(x,y,z); sp.scale.set(scale,scale*.55,1); scene.add(sp); return sp;
}
addGlow(0,3.7,-7.5,6,0xffe9c4,.12);
for(const cx of [-6,0,6]) addGlow(cx,3.55,-1,3,0xfff0d8,.18);
addGlow(0,3.6,7.6,2.6,0x2eff8a,.18);
addGlow(0,2.2,7.4,4,0xfff2df,.10);


// ---------- NPCs: customers, shop assistant, security guard ----------
function buildPerson(o){
  const skinM=new THREE.MeshStandardMaterial({color:o.skin,roughness:.62});
  const topM=o.topTex?new THREE.MeshStandardMaterial({map:o.topTex,roughness:.8})
                      :new THREE.MeshStandardMaterial({color:o.top,roughness:.78});
  const botM=new THREE.MeshStandardMaterial({color:o.bottom,roughness:.85});
  const hairM=new THREE.MeshStandardMaterial({color:o.hair,roughness:.92});
  const grp=new THREE.Group(); scene.add(grp);
  const body=new THREE.Group(); grp.add(body);
  body.add(box(.38,.24,.25,botM,0,.97,0));
  const torso=box(.44,.6,.29,topM,0,1.37,0); body.add(torso);
  if(o.vest) body.add(box(.47,.42,.32,new THREE.MeshStandardMaterial({color:0x151a24,roughness:.6}),0,1.42,0));
  if(o.badge) body.add(box(.09,.11,.03,M.goldBright,.13,1.52,.17,false));
  if(o.tie) body.add(box(.07,.34,.03,new THREE.MeshStandardMaterial({color:0x8a1230,roughness:.7}),0,1.42,.16,false));
  if(o.necklace){ const n=new THREE.Mesh(new THREE.TorusGeometry(.11,.014,8,22),M.goldBright);
    n.position.set(0,1.56,.15); n.rotation.x=.4; body.add(n); }
  const headGrp=new THREE.Group(); headGrp.position.set(0,1.76,0); body.add(headGrp);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.165,24,18),skinM);
  head.scale.set(.92,1.08,.98); head.castShadow=true; headGrp.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.173,24,14,0,Math.PI*2,0,Math.PI*(o.longHair?.78:.52)),hairM);
  hair.scale.set(.96,1.06,1); hair.position.y=.028; hair.rotation.x=-.16; headGrp.add(hair);
  if(o.longHair) headGrp.add(box(.3,.42,.1,hairM,0,-.2,-.11));
  if(o.cap){ const cap=cyl(.17,.18,.09,new THREE.MeshStandardMaterial({color:0x1d2b4d,roughness:.7}),0,.13,0,18);
    headGrp.add(cap); headGrp.add(box(.2,.03,.16,new THREE.MeshStandardMaterial({color:0x1d2b4d,roughness:.7}),0,.1,.19,false)); }
  if(o.bun){ const bun=new THREE.Mesh(new THREE.SphereGeometry(.085,14,10),hairM);
    bun.position.set(0,.16,-.1); headGrp.add(bun); }
  const eyeM=new THREE.MeshBasicMaterial({color:0x14100e});
  for(const sx of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,8,8),eyeM);
    eye.position.set(sx*.058,.025,.15); headGrp.add(eye);
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.038,10,8),skinM);
    ear.position.set(sx*.15,0,0); headGrp.add(ear);
  }
  headGrp.add(box(.04,.065,.045,skinM,0,-.02,.16,false));
  headGrp.add(box(.065,.015,.02,new THREE.MeshStandardMaterial({color:0x8a4a3a,roughness:.8}),0,-.095,.15,false));
  const shL=limb(topM,.08,.33); shL.position.set(-.29,1.6,0); body.add(shL);
  const shR=limb(topM,.08,.33); shR.position.set(.29,1.6,0); body.add(shR);
  const elL=limb(skinM,.06,.29); elL.position.y=-.33; shL.add(elL);
  const elR=limb(skinM,.06,.29); elR.position.y=-.33; shR.add(elR);
  const hipL=limb(botM,.1,.43); hipL.position.set(-.125,.9,0); body.add(hipL);
  const hipR=limb(botM,.1,.43); hipR.position.set(.125,.9,0); body.add(hipR);
  const kneeL=limb(botM,.075,.41); kneeL.position.y=-.43; hipL.add(kneeL);
  const kneeR=limb(botM,.075,.41); kneeR.position.y=-.43; hipR.add(kneeR);
  const shoeM=new THREE.MeshStandardMaterial({color:o.shoe,roughness:.5});
  for(const knee of [kneeL,kneeR]) knee.add(box(.125,.085,.29,shoeM,0,-.43,.055));
  grp.scale.setScalar(o.scale||1);
  return {grp,body,headGrp,shL,shR,elL,elR,hipL,hipR,kneeL,kneeR};
}
function makeBubble(){
  const c=document.createElement('canvas'); c.width=512; c.height=168;
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(2.35,.77,1); sp.position.y=2.42; sp.visible=false;
  return {sp,c,tex};
}
function npcSay(npc,text,secs=2.6){
  const g=npc.bubble.c.getContext('2d'), w=512, h=168;
  g.clearRect(0,0,w,h);
  g.fillStyle='rgba(255,252,246,.96)';
  g.beginPath(); g.roundRect(14,10,w-28,h-52,34); g.fill();
  g.beginPath(); g.moveTo(w/2-20,h-44); g.lineTo(w/2+20,h-44); g.lineTo(w/2,h-8); g.closePath(); g.fill();
  g.strokeStyle='rgba(40,24,60,.35)'; g.lineWidth=4;
  g.beginPath(); g.roundRect(14,10,w-28,h-52,34); g.stroke();
  g.fillStyle='#241640'; g.textAlign='center'; g.textBaseline='middle';
  const words=text.split(' '); const lines=[]; let line='';
  g.font='700 44px system-ui, sans-serif';
  for(const word of words){
    if(g.measureText(line+' '+word).width>w-90&&line){ lines.push(line); line=word; }
    else line=line?line+' '+word:word;
  }
  lines.push(line);
  lines.slice(0,2).forEach((l,i)=>g.fillText(l,w/2,58+i*48-(lines.length>1?22:0)));
  npc.bubble.tex.needsUpdate=true;
  npc.bubble.sp.visible=true; npc.bubbleT=secs;
}
const NPC_DEFS=[
  {role:'customer',x:-6.3,z:-.1,skin:0xe8b48c,hair:0x3a2415,top:0xb8b2a6,bottom:0x3c4048,shoe:0x2a2a2e,longHair:true,necklace:true,line:'That necklace is gorgeous!'},
  {role:'customer',x:6.3,z:.4,skin:0x8a5a3c,hair:0x100c0a,top:0x4c5a58,bottom:0x33363d,shoe:0x22222a,line:'How much for the watch?'},
  {role:'customer',x:-3.2,z:4.2,skin:0xf0c8a0,hair:0xb07a2e,top:0xd8d4cc,bottom:0x5e2432,shoe:0x4a3626,bun:true,necklace:true,scale:.96,line:'Just browsing, thanks.'},
  {role:'customer',x:0,z:-2.4,skin:0xc98d64,hair:0x222222,top:0x3c4149,bottom:0x2b2d33,shoe:0x1c1c20,line:'The blue busts are lovely.'},
  {role:'assistant',x:-2.5,z:-7.15,skin:0xe8b48c,hair:0x191210,top:0xe9e7e2,bottom:0x2e3036,shoe:0x14151c,tie:true,line:'Welcome to Lumière.'},
  {role:'guard',x:3.2,z:6.4,skin:0x9a6a44,hair:0x100c0a,top:0x333a44,bottom:0x23262d,shoe:0x101014,cap:true,vest:true,badge:true,scale:1.05,line:'Afternoon. Keep it calm.'},
];
const npcs=NPC_DEFS.map((d,i)=>{
  const parts=buildPerson(d);
  const bubble=makeBubble(); parts.grp.add(bubble.sp);
  const npc={...d,...parts,bubble,bubbleT:0,home:V3(d.x,0,d.z),target:V3(d.x,0,d.z),
    facing:d.role==='assistant'?0:Math.PI,idleT:rand(.5,3),walkPhase:rand(0,6),speedNow:0,
    mode:'browse',crouch:0,hands:0,saidAlarm:false,backoffT:0,seed:i*1.7,sayCooldown:rand(4,12)};
  parts.grp.position.copy(npc.home);
  return npc;
});
const BROWSE_SPOTS=[[-6.3,2.5],[-6.3,-.1],[-6.3,-2.7],[6.3,2.5],[6.3,-.1],[6.3,-2.7],
  [-2.55,-2.5],[0,-2.6],[2.55,-2.5],[-3.1,1.2],[3.1,1.2],[0,3.4]];
const FLEE_SPOTS=[[-10.4,6.4],[10.4,6.4],[-10.4,-4.6],[10.4,-4.6]];
function resetNPCs(){
  npcs.forEach((npc,i)=>{
    npc.grp.position.copy(npc.home); npc.target.copy(npc.home);
    npc.mode='browse'; npc.crouch=0; npc.hands=0; npc.saidAlarm=false;
    npc.idleT=rand(.5,3); npc.bubble.sp.visible=false; npc.bubbleT=0; npc.backoffT=0;
    npc.facing=npc.role==='assistant'?0:Math.PI;
  });
}
function npcMove(npc,dt,speed){
  const pos=npc.grp.position;
  const dx=npc.target.x-pos.x, dz=npc.target.z-pos.z;
  const dist=Math.hypot(dx,dz);
  if(dist<.18){ npc.speedNow=0; return true; }
  const step=Math.min(dist,speed*dt);
  pos.x+=dx/dist*step; pos.z+=dz/dist*step;
  npc.speedNow=speed;
  const targetFacing=Math.atan2(dx,dz);
  let diff=targetFacing-npc.facing;
  while(diff>Math.PI)diff-=Math.PI*2;
  while(diff<-Math.PI)diff+=Math.PI*2;
  npc.facing+=diff*Math.min(1,dt*8);
  return false;
}
function updateNPCs(dt,t){
  const playing=state.mode==='playing';
  for(let i=0;i<npcs.length;i++){
    const npc=npcs[i], pos=npc.grp.position;
    let crouchTarget=0, handsTarget=0;
    if(npc.bubbleT>0){ npc.bubbleT-=dt; if(npc.bubbleT<=0) npc.bubble.sp.visible=false; }
    npc.sayCooldown-=dt;
    if(playing&&state.alarm&&!npc.saidAlarm){
      npc.saidAlarm=true;
      if(npc.role==='customer'){ npcSay(npc,['Please, take the jewellery, not us!','Do not shoot!','Oh no, oh no!','I am just a customer!'][i%4],3.2);
        const f=FLEE_SPOTS[i%FLEE_SPOTS.length]; npc.target.set(f[0],0,f[1]); npc.mode='flee'; }
      else if(npc.role==='assistant'){ npcSay(npc,'Alarm triggered! Take anything!',3); npc.mode='duck'; }
      else { npcSay(npc,'Stop! Drop the weapon!',3); npc.mode='approach'; }
    }
    if(!playing||!state.alarm){
      if(npc.role==='assistant'){
        pos.x=npc.home.x+Math.sin(t*.5+npc.seed)*.7; pos.z=npc.home.z;
        npc.facing=Math.sin(t*.4+npc.seed)*.5; npc.speedNow=0;
        if(playing&&npc.sayCooldown<=0){ npcSay(npc,'Can I show you a diamond?',2.6); npc.sayCooldown=rand(14,24); }
      } else if(npc.role==='guard'){
        if(npc.idleT>0){ npc.idleT-=dt; npc.speedNow=0; npc.facing=Math.PI+Math.sin(t*.6)*.7; }
        else if(npcMove(npc,dt,1.5)){ npc.idleT=rand(2,4);
          npc.target.set(npc.target.x>0?-3.6:3.6,0,6.3); }
      } else {
        if(npc.idleT>0){ npc.idleT-=dt; npc.speedNow=0;
          npc.facing+=Math.sin(t*.8+npc.seed)*dt*.6;
          if(playing&&npc.sayCooldown<=0){ npcSay(npc,npc.line,2.6); npc.sayCooldown=rand(16,30); } }
        else if(npcMove(npc,dt,1.35)){ npc.idleT=rand(2.5,6);
          const spot=BROWSE_SPOTS[Math.floor(Math.random()*BROWSE_SPOTS.length)];
          npc.target.set(spot[0]+rand(-.7,.7),0,spot[1]+rand(-.3,.3)); }
      }
    } else {
      // alarm behaviour
      if(npc.role==='customer'){
        if(npc.mode==='flee'&&npcMove(npc,dt,3.4)){ npc.mode='crouch'; }
        if(npc.mode==='crouch'){ crouchTarget=1; handsTarget=1; npc.speedNow=0;
          const dx=playerState.pos.x-pos.x, dz=playerState.pos.z-pos.z;
          npc.facing=Math.atan2(dx,dz); }
      } else if(npc.role==='assistant'){
        crouchTarget=1; npc.speedNow=0;
        pos.x+=(npc.home.x-pos.x)*Math.min(1,dt*3);
      } else if(npc.role==='guard'){
        const dx=playerState.pos.x-pos.x, dz=playerState.pos.z-pos.z;
        const dist=Math.hypot(dx,dz);
        const fwdX=-Math.sin(camYaw), fwdZ=-Math.cos(camYaw);
        const aimingAtGuard=(firing||state.fireCooldown>0)&&dist>0&&
          ((dx/dist)*fwdX+(dz/dist)*fwdZ)>.82;
        if(aimingAtGuard&&npc.backoffT<=0){
          npc.backoffT=2.4; npcSay(npc,'Okay! Okay! Take it all!',2.6);
        }
        if(npc.backoffT>0){
          npc.backoffT-=dt; handsTarget=1;
          npc.target.set(clamp(pos.x-dx/dist*3,-10.6,10.6),0,clamp(pos.z-dz/dist*3,-6.8,7));
          npcMove(npc,dt,1.9);
          npc.facing=Math.atan2(dx,dz);
        } else if(dist>2.4){
          npc.target.copy(playerState.pos);
          npcMove(npc,dt,2.5);
          if(npc.sayCooldown<=0){ npcSay(npc,'Put the gun down!',2.2); npc.sayCooldown=5; }
        } else {
          npc.speedNow=0; npc.facing=Math.atan2(dx,dz);
          if(npc.sayCooldown<=0){ npcSay(npc,'Stop right there!',2.2); npc.sayCooldown=5; }
        }
      }
    }
    // separation from player and other NPCs (soft, no pushing through cases)
    if(playing){
      const dx=pos.x-playerState.pos.x, dz=pos.z-playerState.pos.z, d=Math.hypot(dx,dz);
      if(d<.75&&d>1e-4){ pos.x+=dx/d*(.75-d); pos.z+=dz/d*(.75-d); }
    }
    if(npc.role!=='assistant') collide(pos);
    // pose + walk animation
    npc.crouch+=(crouchTarget-npc.crouch)*Math.min(1,dt*7);
    npc.hands+=(handsTarget-npc.hands)*Math.min(1,dt*8);
    npc.walkPhase+=dt*(2+npc.speedNow*2.4);
    const swing=clamp(npc.speedNow/3,0,1)*.6, ph=npc.walkPhase;
    npc.grp.rotation.y=npc.facing;
    npc.body.position.y=Math.abs(Math.sin(ph))*swing*.06-npc.crouch*.44;
    npc.body.rotation.x=npc.crouch*.48;
    npc.hipL.rotation.x=Math.sin(ph)*swing-npc.crouch*1.5;
    npc.hipR.rotation.x=Math.sin(ph+Math.PI)*swing-npc.crouch*1.5;
    npc.kneeL.rotation.x=Math.max(0,-Math.cos(ph))*swing*.9+npc.crouch*1.9;
    npc.kneeR.rotation.x=Math.max(0,Math.cos(ph))*swing*.9+npc.crouch*1.9;
    const armWalk=Math.sin(ph+Math.PI)*swing*.65;
    npc.shL.rotation.x=armWalk*(1-npc.hands)+(-2.85)*npc.hands;
    npc.shR.rotation.x=-armWalk*(1-npc.hands)+(-2.85)*npc.hands;
    npc.shL.rotation.z=.14+npc.hands*.5;
    npc.shR.rotation.z=-.14-npc.hands*.5;
    npc.elL.rotation.x=-.3-npc.hands*.25;
    npc.elR.rotation.x=-.3-npc.hands*.25;
    npc.headGrp.rotation.y=Math.sin(t*.7+npc.seed)*.22*(1-npc.hands);
    npc.headGrp.rotation.x=npc.crouch*.35;
  }
}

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
let camYaw=0, camPitch=.62, camDist=6.9;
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
  camYaw=0; camPitch=.62;
  for(const c of cases){
    c.hp=2; c.shattered=false; c.collected=false;
    c.glass.visible=true; c.glass.material=M.glass;
    c.items.visible=true; c.items.position.y=0;
    c.items.children.forEach(it=>{ it.visible=true; });
  }
  stopAlarm();
  alarmLights.forEach(l=>l.intensity=0);
  resetNPCs();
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
  // NPCs dive away from gunfire; nobody can be hurt
  for(const npc of npcs){
    const toNpc=V3().subVectors(npc.grp.position,camera.position);
    const along=toNpc.dot(camDir);
    if(along>0&&along<30){
      const closest=camera.position.clone().addScaledVector(camDir,along);
      closest.y=npc.grp.position.y+1.2;
      if(closest.distanceTo(V3(npc.grp.position.x,1.2,npc.grp.position.z))<.8&&npc.sayCooldown<=0){
        npcSay(npc,npc.role==='guard'?'Hey! Watch it!':'Do not shoot us!',2.2);
        npc.sayCooldown=4;
      }
    }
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
    camPitch = clamp(camPitch+(e.movementY||0)*.003,.16,1.12);
  } else if(lookPointer===e.pointerId){
    camYaw -= (e.clientX-lastLook.x)*.0052;
    camPitch = clamp(camPitch+(e.clientY-lastLook.y)*.004,.16,1.12);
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
  quality=quality==='ultra'?'high':quality==='high'?'balanced':'ultra';
  autoDegraded=false;
  applyQuality();
  toast(QUALITY_LABEL[quality]+' resolution graphics',1.4);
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

// ---------- minimap (grey, bottom-left) ----------
const mapCtx=$('minimap').getContext('2d');
function drawMinimap(){
  const g=mapCtx, W=150, H=104;
  const mx=x=>(x+STORE.x)/(STORE.x*2)*W, mz=z=>(z+STORE.z)/(STORE.z*2)*H;
  g.clearRect(0,0,W,H);
  g.fillStyle='rgba(58,60,64,.88)'; g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(220,222,224,.5)'; g.lineWidth=2; g.strokeRect(3,3,W-6,H-6);
  g.fillStyle='rgba(150,154,158,.9)';
  for(const c of cases){
    if(c.collected) continue;
    g.save(); g.translate(mx(c.x),mz(c.z)); g.rotate(-(c.grp.rotation.y||0));
    g.fillStyle=c.shattered?'rgba(255,209,102,.95)':'rgba(190,196,202,.95)';
    g.fillRect(-8,-3.5,16,7); g.restore();
  }
  g.fillStyle='rgba(120,124,128,.9)';
  g.fillRect(mx(-7),mz(-6.9),mx(2)-mx(-7),5); // back counter
  g.fillStyle='#2eff8a'; g.fillRect(mx(-1.1),H-7,mx(1.1)-mx(-1.1),4); // exit
  for(const npc of npcs){
    g.fillStyle=npc.role==='guard'?'#ffd166':'rgba(230,230,230,.75)';
    g.beginPath(); g.arc(mx(npc.grp.position.x),mz(npc.grp.position.z),2.2,0,7); g.fill();
  }
  const px=mx(playerState.pos.x), pz=mz(playerState.pos.z);
  g.fillStyle='#fff'; g.strokeStyle='#5e1f2e'; g.lineWidth=2;
  g.beginPath(); g.arc(px,pz,4,0,7); g.fill(); g.stroke();
  g.strokeStyle='rgba(255,255,255,.9)'; g.lineWidth=2;
  g.beginPath(); g.moveTo(px,pz);
  g.lineTo(px+Math.sin(playerState.facing)*9,pz+Math.cos(playerState.facing)*9); g.stroke();
}

// ---------- main loop ----------
const clock=new THREE.Clock();
let fpsTime=0, fpsFrames=0, autoDegraded=false; // legacy flag, kept for toggle reset
const camTarget=V3(), camPos=V3();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  const t=clock.elapsedTime;

  // auto quality: step down Ultra -> High -> Balanced if the phone is struggling
  if(state.mode==='playing'&&quality!=='balanced'){
    fpsTime+=dt; fpsFrames++;
    if(fpsTime>3.5){
      if(fpsFrames/fpsTime<26){
        quality=quality==='ultra'?'high':'balanced'; applyQuality();
        toast(QUALITY_LABEL[quality]+' graphics for a smoother frame rate',2);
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
    // duffel bag bulges as loot grows
    const bulge=1+clamp(state.loot/GOAL,0,1)*.5;
    duffel.scale.set(bulge,bulge,bulge);
    // interaction prompt near cases / exit
    let prompt='';
    let nearest=null, nd=1e9;
    for(const c of cases){ if(c.collected) continue;
      const d=Math.hypot(playerState.pos.x-c.x,playerState.pos.z-c.z);
      if(d<nd){ nd=d; nearest=c; } }
    if(nearest&&nd<2.6) prompt=nearest.shattered?'JEWELLERY — walk over it to grab it':'JEWELLERY — shoot the glass';
    else if(playerState.pos.z>5.6&&Math.abs(playerState.pos.x)<2.2)
      prompt=state.loot>=GOAL?'EXIT — run through the door':'EXIT — you need '+money(GOAL-state.loot)+' more';
    const promptEl=$('prompt');
    if(promptEl.textContent!==prompt){ promptEl.textContent=prompt; }
    promptEl.classList.toggle('hidden',!prompt);
    drawMinimap();
    updateHUD();
  }

  updateNPCs(dt,t);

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
  neon.material.opacity=.96;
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
    const a=Math.sin(t*.11)*.38;
    camera.position.set(Math.sin(a)*3.2+1.1,4.6,9.6);
    camera.lookAt(-.4,1.0,-2.2);
    playerState.pos.set(-.7,0,3.6);
    playerState.facing=Math.PI+Math.sin(t*.3)*.4;
    player.position.copy(playerState.pos);
    player.rotation.y=playerState.facing;
  } else {
    const aimingNow=firing||state.fireCooldown>0;
    const dist=state.mode==='ended'?7.6:(aimingNow?5.3:camDist);
    const rX=Math.cos(camYaw), rZ=-Math.sin(camYaw); // camera right
    const off=.95; // shift view right so the character sits left-of-centre
    camPos.set(
      playerState.pos.x+Math.sin(camYaw)*Math.cos(camPitch)*dist+rX*off,
      1.5+Math.sin(camPitch)*dist,
      playerState.pos.z+Math.cos(camYaw)*Math.cos(camPitch)*dist+rZ*off);
    camPos.x=clamp(camPos.x,-STORE.x+.4,STORE.x-.4);
    camPos.z=clamp(camPos.z,-STORE.z+.4,STORE.z-.25);
    camPos.y=clamp(camPos.y,.7,STORE.h-.25);
    camera.position.lerp(camPos,1-Math.pow(.000001,dt));
    if(camera.position.lengthSq()===0) camera.position.copy(camPos);
    camTarget.set(playerState.pos.x+rX*off,1.35,playerState.pos.z+rZ*off);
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
