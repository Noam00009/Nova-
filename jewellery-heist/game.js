// Jewellery Heist 3D — original browser mini game. Real-time WebGL (Three.js).
// No film/game assets: every model and texture below is generated in code.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
renderer.toneMappingExposure = .94;
const IS_TOUCH=window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6d7278);
scene.fog = new THREE.Fog(0x7c8187, 30, 72);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const _q=new URLSearchParams(location.search).get('q'); let quality = (_q==='balanced'||_q==='high')?_q:'ultra'; // ultra | high | balanced
const QUALITY_DPR = { ultra:3, high:2, balanced:1.25 };
const QUALITY_SHADOW = { ultra:4096, high:2048, balanced:1024 };
const QUALITY_LABEL = { ultra:'Ultra', high:'High', balanced:'Balanced' };
// Post: MSAA composer + selective bloom (jewellery/neon glints) + filmic grade.
// Balanced skips bloom; auto-degrade steps quality down if fps drops.
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { samples:4, type:THREE.HalfFloatType }));
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .22, .45, .9);
composer.addPass(bloomPass);
const gradePass = new ShaderPass({
  uniforms:{ tDiffuse:{value:null} },
  vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader:`uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c=texture2D(tDiffuse,vUv);
      float l=dot(c.rgb,vec3(.299,.587,.114));
      c.rgb=mix(vec3(l),c.rgb,1.02);              // saturation lift
      c.rgb=(c.rgb-.5)*1.09+.5;                    // contrast
      c.rgb*=vec3(1.03,1.0,.96);                   // warm highlights, cool shadows feel
      c.rgb+=vec3(.012,.008,.004)*(1.0-l);         // lifted warm blacks
      float d=distance(vUv,vec2(.5,.46));
      c.rgb*=1.0-.28*smoothstep(.55,.95,d);        // vignette
      gl_FragColor=c; }`
});
composer.addPass(gradePass);
composer.addPass(new OutputPass());
function applyQuality(){
  const dpr = Math.min(devicePixelRatio||1, QUALITY_DPR[quality]);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
  bloomPass.enabled = quality!=='balanced'; bloomPass.strength = quality==='ultra'?.24:.16;
  camera.aspect = innerWidth/innerHeight; camera.fov = innerWidth<innerHeight?62:55;
  camera.updateProjectionMatrix();
  if (window.__mirror) window.__mirror.visible = quality!=='balanced';
  if (window.__sparkles) window.__sparkles.material.size = quality==='ultra' ? .085 : .06;
  if (window.__detailUltra) window.__detailUltra.visible = quality==='ultra';
  if (window.__detailHigh) window.__detailHigh.visible = quality!=='balanced';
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
  g.fillStyle='#3a1a24'; g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){ g.fillStyle=`rgba(${86+Math.random()*44|0},${34+Math.random()*20|0},${42+Math.random()*22|0},.5)`;
    g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.strokeStyle='rgba(201,168,106,.55)'; g.lineWidth=7; g.strokeRect(26,26,w-52,h-52);
  g.lineWidth=3; g.strokeRect(52,52,w-104,h-104);
  g.fillStyle='rgba(201,168,106,.32)';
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
  g.fillStyle='#5b5f66'; g.fillRect(0,0,w,h);
  // per-tile tonal variation (2x2 tiles per texture)
  for(const [tx,ty] of [[0,0],[512,0],[0,512],[512,512]]){
    const v=rand(-7,7)|0;
    g.fillStyle=`rgb(${76+v},${80+v},${87+v})`; g.fillRect(tx,ty,512,512);
    const grad=g.createLinearGradient(tx,ty,tx+512,ty+512);
    grad.addColorStop(0,'rgba(255,255,255,.10)'); grad.addColorStop(.5,'rgba(255,255,255,0)');
    grad.addColorStop(1,'rgba(0,0,0,.13)');
    g.fillStyle=grad; g.fillRect(tx,ty,512,512);
  }
  for(let i=0;i<60000;i++){ const v=58+Math.random()*72|0;
    g.fillStyle=`rgba(${v},${v+3},${v+7},.5)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  for(let i=0;i<26;i++){ g.strokeStyle=`rgba(210,214,220,${rand(.05,.16)})`; g.lineWidth=rand(.7,1.8);
    g.beginPath(); let x=rand(0,w),y=0; g.moveTo(x,y);
    while(y<h){ x+=rand(-24,24); y+=rand(26,64); g.lineTo(x,y); } g.stroke(); }
  // grout + bevel highlight
  g.strokeStyle='rgba(28,30,34,.9)'; g.lineWidth=7;
  g.strokeRect(0,0,w,h); g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
  g.strokeStyle='rgba(220,224,230,.34)'; g.lineWidth=2;
  for(const o of [5,517]){ g.beginPath(); g.moveTo(o,0); g.lineTo(o,h); g.moveTo(0,o); g.lineTo(w,o); g.stroke(); }
},[6,4]);
// light grey panelled walls
const paleWallTex = canvasTex(1024,512,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#d4d5d1'); grad.addColorStop(.75,'#bcbeb9'); grad.addColorStop(1,'#a6a8a3');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  for(let i=0;i<14000;i++){ const v=158+Math.random()*58|0;
    g.fillStyle=`rgba(${v},${v},${v-3},.32)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  // raised panel mouldings: shadow edge + highlight edge + inner panel
  for(let x=24;x<w;x+=170){
    g.fillStyle='rgba(255,255,255,.20)'; g.fillRect(x+6,34,130,h-72);
    g.strokeStyle='rgba(78,80,84,.75)'; g.lineWidth=4; g.strokeRect(x,28,142,h-56);
    g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=2; g.strokeRect(x+5,33,132,h-66);
    g.strokeStyle='rgba(96,98,102,.5)'; g.strokeRect(x+16,44,110,h-88);
  }
  g.fillStyle='rgba(58,60,64,.9)'; g.fillRect(0,h-18,w,7);       // skirting shadow line
  g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(0,h-26,w,3);   // chair rail highlight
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
  g.fillStyle='#26282d'; g.fillRect(0,0,w,h);
  // vertical wood grain streaks
  for(let i=0;i<340;i++){ const x=rand(0,w), dark=Math.random()<.7;
    g.strokeStyle=dark?`rgba(8,9,12,${rand(.12,.4)})`:`rgba(120,124,134,${rand(.05,.16)})`;
    g.lineWidth=rand(.7,2.6); g.beginPath(); g.moveTo(x,0);
    for(let y=0;y<=h;y+=64) g.lineTo(x+Math.sin(y*.012+i)*3,y); g.stroke(); }
  for(let i=0;i<9000;i++){ const v=30+Math.random()*30|0;
    g.fillStyle=`rgba(${v},${v+2},${v+6},.45)`; g.fillRect(rand(0,w),rand(0,h),3,2); }
  // drawer fronts: bevel shadow + top highlight per drawer
  for(let dx=0;dx<w;dx+=256) for(let dy=0;dy<h;dy+=256){
    g.strokeStyle='rgba(5,6,8,.95)'; g.lineWidth=6; g.strokeRect(dx+3,dy+3,250,250);
    g.strokeStyle='rgba(190,196,206,.28)'; g.lineWidth=2;
    g.beginPath(); g.moveTo(dx+8,dy+8); g.lineTo(dx+248,dy+8); g.stroke();
    g.strokeStyle='rgba(0,0,0,.55)';
    g.beginPath(); g.moveTo(dx+8,dy+248); g.lineTo(dx+248,dy+248); g.stroke();
  }
},[2,1]);
// woven carpet with border pattern + pile noise
const carpetTex2 = canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#4a1e2a'; g.fillRect(0,0,w,h);
  for(let i=0;i<26000;i++){ g.fillStyle=`rgba(${96+Math.random()*54|0},${36+Math.random()*24|0},${46+Math.random()*26|0},.55)`;
    g.fillRect(rand(0,w),rand(0,h),2,3); }
  g.strokeStyle='rgba(201,168,106,.8)'; g.lineWidth=8; g.strokeRect(24,24,w-48,h-48);
  g.lineWidth=3; g.strokeRect(52,52,w-104,h-104);
  g.fillStyle='rgba(201,168,106,.5)';
  for(let y=120;y<h-80;y+=128){ g.save(); g.translate(w/2,y); g.rotate(Math.PI/4);
    g.fillRect(-24,-24,48,48); g.restore();
    g.save(); g.translate(w/2,y); g.rotate(Math.PI/4);
    g.fillStyle='rgba(74,30,42,.9)'; g.fillRect(-13,-13,26,26); g.restore();
    g.fillStyle='rgba(201,168,106,.5)'; }
},[1,3]);
// white leather for chairs
const leatherTex = canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#e7e4dd'; g.fillRect(0,0,w,h);
  for(let i=0;i<20000;i++){ const v=205+Math.random()*42|0;
    g.fillStyle=`rgba(${v},${v-3},${v-10},.5)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.strokeStyle='rgba(150,146,138,.35)'; g.lineWidth=1;
  for(let i=0;i<130;i++){ g.beginPath(); const x=rand(0,w),y=rand(0,h);
    g.moveTo(x,y); g.lineTo(x+rand(-26,26),y+rand(-26,26)); g.stroke(); }
},[2,2]);
// ceiling tiles
const ceilingTex = canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#c6c7c3'; g.fillRect(0,0,w,h);
  for(let i=0;i<24000;i++){ const v=172+Math.random()*44|0;
    g.fillStyle=`rgba(${v},${v},${v-2},.4)`; g.fillRect(rand(0,w),rand(0,h),2,2); }
  g.strokeStyle='rgba(96,98,100,.8)'; g.lineWidth=5;
  g.strokeRect(0,0,w,h); g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke();
},[8,6]);
// tan canvas for duffel
const canvasBagTex = canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#b08d5e'; g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=4){ g.fillStyle=y%8?'rgba(70,50,28,.16)':'rgba(255,232,196,.13)'; g.fillRect(0,y,w,2); }
  for(let x=0;x<w;x+=4){ g.fillStyle=x%8?'rgba(70,50,28,.10)':'rgba(255,232,196,.08)'; g.fillRect(x,0,2,h); }
  for(let i=0;i<7000;i++){ g.fillStyle=`rgba(${120+Math.random()*70|0},${88+Math.random()*48|0},50,.4)`;
    g.fillRect(rand(0,w),rand(0,h),2,2); }
},[3,2]);

// ---------- materials ----------
const M = {
  gold:  new THREE.MeshStandardMaterial({color:0xd9a441, metalness:1, roughness:.24, envMapIntensity:1.9}),
  goldBright: new THREE.MeshStandardMaterial({color:0xffcf6e, metalness:1, roughness:.12, envMapIntensity:1.9}),
  chrome:new THREE.MeshStandardMaterial({color:0xdfe6ee, metalness:1, roughness:.16, envMapIntensity:1.4}),
  darkWood:new THREE.MeshPhysicalMaterial({map:woodTex, bumpMap:woodTex, bumpScale:.6, metalness:.1, roughness:.34, clearcoat:.85, clearcoatRoughness:.22, envMapIntensity:1}),
  velvet:new THREE.MeshStandardMaterial({color:0x4a2028, bumpMap:velvetTex, bumpScale:1.4, roughness:1}),
  velvetBlue:new THREE.MeshStandardMaterial({color:0x2c4a7c, bumpMap:velvetTex, bumpScale:1.4, roughness:1}),
  glass: new THREE.MeshPhysicalMaterial({color:0xe4f4f8, metalness:0, roughness:.015, transparent:true, opacity:.10, clearcoat:1, clearcoatRoughness:.03, envMapIntensity:3.2, specularIntensity:1.4, side:THREE.DoubleSide, depthWrite:false}),
  glassCracked: new THREE.MeshPhysicalMaterial({color:0xe8fbff, metalness:0, roughness:.35, transparent:true, opacity:.45, envMapIntensity:1.4, side:THREE.DoubleSide, depthWrite:false}),
  wall:  new THREE.MeshStandardMaterial({map:paleWallTex, bumpMap:paleWallTex, bumpScale:.35, roughness:.88, envMapIntensity:.35}),
  charcoal:new THREE.MeshPhysicalMaterial({map:cabinetTex, bumpMap:cabinetTex, bumpScale:.9, metalness:.22, roughness:.3, clearcoat:.7, clearcoatRoughness:.22, envMapIntensity:1.05}),
  trayWhite:new THREE.MeshStandardMaterial({color:0xe8e6e1, roughness:.55, envMapIntensity:.5}),
  trayDark:new THREE.MeshStandardMaterial({color:0x23252b, roughness:.7, envMapIntensity:.4}),
  bustBlue:new THREE.MeshStandardMaterial({color:0x2c4a7c, roughness:.6, envMapIntensity:.6}),
  ceiling:new THREE.MeshStandardMaterial({map:ceilingTex, bumpMap:ceilingTex, bumpScale:.3, roughness:.92, envMapIntensity:.3}),
  black: new THREE.MeshStandardMaterial({color:0x14151c, metalness:.6, roughness:.45}),
  gunMetal:new THREE.MeshStandardMaterial({color:0x2b2f38, metalness:.92, roughness:.26, envMapIntensity:1.5}),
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
scene.add(new THREE.HemisphereLight(0xf2f3f5, 0x44464e, .46));
const sun = new THREE.DirectionalLight(0xfff0d6, 2.3); sun.shadow.radius=9;
sun.position.set(3,7,18); sun.castShadow=true;
sun.shadow.mapSize.set(4096,4096);
sun.shadow.camera.left=-14; sun.shadow.camera.right=14; sun.shadow.camera.top=12; sun.shadow.camera.bottom=-8; sun.shadow.normalBias=.02;
sun.shadow.camera.far=45; sun.shadow.bias=-0.0004;
scene.add(sun); scene.add(sun.target); window.__sun=sun;
for(const [x,z] of [[-7,-1],[0,-1],[7,-1],[-4.7,1.2],[4.7,1.2],[0,-4]]){
  const spot=new THREE.SpotLight(0xfff1d8, 38, 18, .72, .65, 1.55);
  spot.position.set(x,4.05,z); spot.target.position.set(x,0,z);
  scene.add(spot, spot.target);
}
// soft fill from entrance so faces/fronts are not muddy
const fillLight=new THREE.DirectionalLight(0xe8eef4,.5);
fillLight.position.set(0,3.4,14); scene.add(fillLight);
const chandLight = new THREE.PointLight(0xffe9c8, 17, 18, 1.65); chandLight.position.set(0,3.4,-1); scene.add(chandLight);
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
  clipBias:.003, textureWidth:1024, textureHeight:1024, color:0x50555c });
mirror.rotation.x=-Math.PI/2; mirror.position.y=0; scene.add(mirror); window.__mirror=mirror;
const floorOverlay=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshPhysicalMaterial({map:greyFloorTex, bumpMap:greyFloorTex, bumpScale:.5, transparent:true, opacity:.92, roughness:.3, metalness:.08, clearcoat:.65, clearcoatRoughness:.22, envMapIntensity:.95, depthWrite:false}));
floorOverlay.rotation.x=-Math.PI/2; floorOverlay.position.y=.012; floorOverlay.receiveShadow=true; scene.add(floorOverlay);
const plainFloor=new THREE.Mesh(new THREE.PlaneGeometry(STORE.x*2,STORE.z*2),
  new THREE.MeshStandardMaterial({map:greyFloorTex, bumpMap:greyFloorTex, bumpScale:.5, roughness:.7, metalness:.05, envMapIntensity:.4}));
plainFloor.rotation.x=-Math.PI/2; plainFloor.position.y=-.01; plainFloor.receiveShadow=true; scene.add(plainFloor);
const carpet=box(2.0,.025,5.6,new THREE.MeshStandardMaterial({map:carpetTex2,bumpMap:velvetTex,bumpScale:1.6,roughness:1}),0,.026,5.1,false);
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
const doorGlow=new THREE.PointLight(0xfff1dd,2.2,6,1.8); doorGlow.position.set(0,2.4,7.1); scene.add(doorGlow);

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
    // velvet bust with shoulders, double chain, faceted pendant + side stones
    const bust=cyl(.055,.19,.42,M.bustBlue,0,-.08,-.06,18); bust.scale.z=.72; g.add(bust);
    const shoulders=new THREE.Mesh(new THREE.SphereGeometry(.17,20,14),M.bustBlue);
    shoulders.scale.set(1.25,.62,.72); shoulders.position.set(0,.1,-.06); shoulders.castShadow=true; g.add(shoulders);
    for(const [r,tube,y] of [[.155,.013,.1],[.185,.01,.05]]){
      const chain=new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,44),M.goldBright);
      chain.rotation.x=.62; chain.position.set(0,y,.015); chain.castShadow=true; g.add(chain);
    }
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.07),M.diamond);
    gem.scale.y=1.4; gem.position.set(0,-.16,.1); g.add(gem);
    for(const sx of [-1,1]){
      const side=new THREE.Mesh(new THREE.OctahedronGeometry(.034),M.ruby);
      side.position.set(sx*.1,-.1,.085); g.add(side);
    }
  } else if(kind==='ring'){
    // cushion with a row of three rings, different stones
    g.add(box(.34,.07,.2,M.velvetBlue,0,-.16,0,false));
    g.add(box(.3,.05,.05,M.velvet,0,-.1,0,false));
    const stones=[M.diamond,M.ruby,M.emerald];
    for(let i=0;i<3;i++){
      const x=-.11+i*.11;
      const band=new THREE.Mesh(new THREE.TorusGeometry(.062,.017,10,28),i===1?M.chrome:M.goldBright);
      band.position.set(x,-.02,0); band.castShadow=true; g.add(band);
      const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.04),stones[i]);
      gem.scale.y=1.3; gem.position.set(x,.055,0); g.add(gem);
      for(const sx of [-1,1]){
        const claw=new THREE.Mesh(new THREE.OctahedronGeometry(.016),M.diamond);
        claw.position.set(x+sx*.045,.03,0); g.add(claw);
      }
    }
  } else if(kind==='diamond'){
    // loose stones on a dark tray: one big, cluster of small
    g.add(cyl(.2,.23,.05,M.trayDark,0,-.2,0,22));
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.15),M.diamond);
    gem.scale.y=1.4; gem.position.y=-.02; gem.castShadow=true; g.add(gem);
    const mats=[M.diamond,M.ruby,M.emerald,M.diamond];
    for(let i=0;i<6;i++){
      const a=i/6*Math.PI*2;
      const small=new THREE.Mesh(new THREE.OctahedronGeometry(.045),mats[i%4]);
      small.scale.y=1.3; small.position.set(Math.cos(a)*.16,-.13,Math.sin(a)*.16);
      small.rotation.y=a; g.add(small);
    }
  } else { // watch on C-stand: case, dial markers, hands, crown, strap segments
    g.add(cyl(.13,.17,.07,M.velvetBlue,0,-.24,0,18));
    const stand=box(.07,.3,.07,M.charcoal,0,-.08,-.05,false); g.add(stand);
    const face=cyl(.135,.135,.05,M.goldBright,0,.1,0,28); face.rotation.x=Math.PI/2; face.castShadow=true; g.add(face);
    const dial=cyl(.112,.112,.055,new THREE.MeshPhysicalMaterial({color:0x14203a,roughness:.12,clearcoat:1,envMapIntensity:1.8}),0,.1,.004,28);
    dial.rotation.x=Math.PI/2; g.add(dial);
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2;
      const marker=box(.012,i%3?.026:.04,.006,M.goldBright,Math.sin(a)*.088,.1+Math.cos(a)*.088,.036,false);
      marker.rotation.z=-a; g.add(marker);
    }
    const hour=box(.014,.06,.006,M.chrome,0,.125,.038,false); hour.rotation.z=-.7; g.add(hour);
    const minute=box(.01,.09,.006,M.chrome,.02,.13,.039,false); minute.rotation.z=.5; g.add(minute);
    const crown=cyl(.02,.02,.035,M.goldBright,.15,.1,0,12); crown.rotation.z=Math.PI/2; g.add(crown);
    for(let i=0;i<4;i++){
      g.add(box(.1,.075,.018,M.black,0,.26+i*.072,-.012-i*.006,false));
      g.add(box(.1,.075,.018,M.black,0,-.06-i*.072,-.012-i*.006,false));
    }
  }
  return g;
}
function detailMatsSafe(){ return new THREE.MeshStandardMaterial({color:0xfff3da,emissive:0xffe9c4,emissiveIntensity:3}); }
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
  // segmented display trays with velvet insets, like a real counter
  for(let tI=0;tI<4;tI++){
    const tx=-.86+tI*.575;
    grp.add(box(.52,.045,.82,M.charcoal,tx,1.1,0,false));
    grp.add(box(.46,.03,.74,tI%2?M.velvet:M.velvetBlue,tx,1.13,0,false));
  }
  const items=new THREE.Group(); grp.add(items);
  for(let k=0;k<5;k++){
    const item=makeJewellery(KINDS[(i+k)%4]);
    item.position.set(-.92+k*.46,1.34,(k%2?-.14:.14)); item.rotation.y=rand(-.3,.3);
    item.scale.setScalar(.82);
    items.add(item);
  }
  // interior LED glow strip under glass top
  const ledIn=box(2.3,.03,.03,detailMatsSafe(),0,1.72,.42,false); grp.add(ledIn);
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
  const white=new THREE.MeshPhysicalMaterial({map:leatherTex,bumpMap:leatherTex,bumpScale:.5,roughness:.42,clearcoat:.35,clearcoatRoughness:.5,envMapIntensity:.75});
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


const flashTex=canvasTex(128,128,(g,w,h)=>{
  const grad=g.createRadialGradient(64,64,2,64,64,62);
  grad.addColorStop(0,'rgba(255,255,230,1)'); grad.addColorStop(.3,'rgba(255,190,80,.95)');
  grad.addColorStop(.65,'rgba(255,110,40,.45)'); grad.addColorStop(1,'rgba(255,80,20,0)');
  g.fillStyle=grad; g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,240,190,.95)';
  for(let i=0;i<4;i++){ g.save(); g.translate(64,64); g.rotate(i*Math.PI/4+.4);
    g.beginPath(); g.moveTo(0,-6); g.lineTo(62,0); g.lineTo(0,6); g.closePath(); g.fill(); g.restore(); }
});
// ---------- detail pass: architecture, props, outside (quality-gated) ----------
const detailUltra=new THREE.Group(), detailHigh=new THREE.Group();
scene.add(detailUltra,detailHigh);
window.__detailUltra=detailUltra; window.__detailHigh=detailHigh;
const securityCams=[], strobeMats=[];
let clockHands=null, dustPoints=null, dustBase=null, passingCar=null, passingWheels=[], turntableGem=null, cctvTex=null;
const detailMats={
  white:new THREE.MeshStandardMaterial({color:0xf0eee9,roughness:.55,envMapIntensity:.5}),
  greyMetal:new THREE.MeshStandardMaterial({color:0x8b9096,metalness:.75,roughness:.38,envMapIntensity:.9}),
  darkTrim:new THREE.MeshStandardMaterial({color:0x24262c,metalness:.4,roughness:.5}),
  paper:new THREE.MeshStandardMaterial({color:0xf6f3ec,roughness:.9}),
  red:new THREE.MeshStandardMaterial({color:0xb3232e,roughness:.45,envMapIntensity:.7}),
  brass:new THREE.MeshStandardMaterial({color:0xb08a4a,metalness:1,roughness:.3,envMapIntensity:1.3}),
  lampOn:new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xffe9bd,emissiveIntensity:2.8}),
  ledStrip:new THREE.MeshStandardMaterial({color:0xfff3da,emissive:0xffe9c4,emissiveIntensity:2.6}),
  leaf:new THREE.MeshStandardMaterial({color:0x2c6e46,roughness:.85,side:THREE.DoubleSide}),
  soil:new THREE.MeshStandardMaterial({color:0x2e2119,roughness:1}),
};
function instMesh(geo,mat,list,parent){
  const m=new THREE.InstancedMesh(geo,mat,list.length);
  const d=new THREE.Object3D();
  list.forEach((tr,i)=>{ d.position.set(tr.p[0],tr.p[1],tr.p[2]);
    const r=tr.r||[0,0,0]; d.rotation.set(r[0],r[1],r[2]);
    const s=tr.s||[1,1,1]; d.scale.set(s[0],s[1],s[2]);
    d.updateMatrix(); m.setMatrixAt(i,d.matrix); });
  m.instanceMatrix.needsUpdate=true; m.receiveShadow=true; parent.add(m); return m;
}
function textPlane(w,h,draw){
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),
    new THREE.MeshStandardMaterial({map:canvasTex(512,Math.max(64,Math.round(512*h/w)),draw),roughness:.7}));
}
{ // ceiling recessed light grid + trim rings
  const discs=[],rings=[];
  for(let x=-9;x<=9;x+=3) for(let z=-6;z<=6;z+=3){
    if(Math.abs(z+1)<1.6&&[-6,0,6].includes(x)) continue;
    discs.push({p:[x,STORE.h-.02,z]}); rings.push({p:[x,STORE.h-.015,z],r:[Math.PI/2,0,0]});
  }
  instMesh(new THREE.CylinderGeometry(.17,.17,.035,20),detailMats.lampOn,discs,detailHigh);
  instMesh(new THREE.TorusGeometry(.19,.022,8,24),detailMats.greyMetal,rings,detailHigh);
  // track spotlights over the U counters
  const heads=[],lenses=[];
  const track=(x,z,len,alongZ)=>{
    const bar=box(alongZ?.09:len,.07,alongZ?len:.09,detailMats.darkTrim,x,STORE.h-.16,z,false);
    detailHigh.add(bar);
    const n=Math.floor(len/1.4);
    for(let i=0;i<=n;i++){ const o=-len/2+i*(len/n);
      const hx=alongZ?x:x+o, hz=alongZ?z+o:z;
      heads.push({p:[hx,STORE.h-.3,hz],r:[alongZ?.5:0,0,alongZ?0:-.5]});
      lenses.push({p:[hx+(alongZ?.09:0),STORE.h-.42,hz+(alongZ?0:.09)],r:[Math.PI/2+(alongZ?.5:0),0,alongZ?0:-.5]});
    }
  };
  track(-4.7,-.1,7,true); track(4.7,-.1,7,true); track(0,-4.05,7,false);
  instMesh(new THREE.CylinderGeometry(.075,.095,.24,14),detailMats.darkTrim,heads,detailHigh);
  instMesh(new THREE.CircleGeometry(.07,14),detailMats.lampOn,lenses,detailHigh);
  // air vents, sprinklers, ceiling speakers
  const ventTex=canvasTex(256,256,(g,w,h)=>{ g.fillStyle='#9a9da0';g.fillRect(0,0,w,h);
    g.fillStyle='#55585e'; for(let y=22;y<h-16;y+=30) g.fillRect(18,y,w-36,13);
    g.strokeStyle='#6d7076';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8); });
  const vents=[[-10,-6.5],[10,-6.5],[-10,6.5],[10,6.5],[0,6.5],[-6,0]].map(p=>({p:[p[0],STORE.h-.03,p[1]],r:[Math.PI/2,0,0]}));
  instMesh(new THREE.PlaneGeometry(.95,.95),new THREE.MeshStandardMaterial({map:ventTex,roughness:.8}),vents,detailUltra);
  const sprink=[];
  for(let x=-7.5;x<=7.5;x+=5) for(let z=-4.5;z<=4.5;z+=4.5) sprink.push({p:[x,STORE.h-.14,z]});
  instMesh(new THREE.CylinderGeometry(.028,.028,.16,8),detailMats.greyMetal,sprink,detailUltra);
  instMesh(new THREE.CylinderGeometry(.085,.05,.04,12),detailMats.brass,
    sprink.map(s=>({p:[s.p[0],STORE.h-.23,s.p[2]]})),detailUltra);
  const speakers=[[-11,0],[11,0],[-11,-5],[11,5]].map(p=>({p:[p[0],STORE.h-.04,p[1]]}));
  instMesh(new THREE.CylinderGeometry(.24,.24,.05,20),detailMats.darkTrim,speakers,detailUltra);
  instMesh(new THREE.CylinderGeometry(.15,.15,.055,16),
    new THREE.MeshStandardMaterial({color:0x3a3d44,roughness:.9}),speakers,detailUltra);
}
{ // security cameras with blinking LEDs, alarm strobes, wall sconces
  for(const [cx,cz] of [[-11.25,-7.25],[11.25,-7.25],[-11.25,7.25],[11.25,7.25]]){
    const cam=new THREE.Group(); cam.position.set(cx,3.92,cz); detailHigh.add(cam);
    const arm=box(.07,.07,.5,detailMats.darkTrim,0,.12,-.18,false); cam.add(arm);
    const head=new THREE.Group(); cam.add(head);
    const bodyC=cyl(.09,.11,.42,detailMats.white,0,0,.08,14); bodyC.rotation.x=Math.PI/2; head.add(bodyC);
    const lens=cyl(.055,.07,.08,detailMats.darkTrim,0,0,.32,14); lens.rotation.x=Math.PI/2; head.add(lens);
    const glassDot=new THREE.Mesh(new THREE.CircleGeometry(.042,14),
      new THREE.MeshStandardMaterial({color:0x1a2c4a,roughness:.1,metalness:.6,envMapIntensity:2}));
    glassDot.position.z=.365; head.add(glassDot);
    const ledMat=new THREE.MeshStandardMaterial({color:0xff2233,emissive:0xff2233,emissiveIntensity:2});
    const led=new THREE.Mesh(new THREE.SphereGeometry(.028,10,8),ledMat);
    led.position.set(.09,.07,.24); head.add(led);
    cam.lookAt(0,1.1,0);
    securityCams.push({grp:cam,head,ledMat,baseYaw:cam.rotation.y,seed:cx+cz});
  }
  for(const sx of [-9,9]){
    detailHigh.add(cyl(.14,.17,.07,detailMats.white,sx,3.98,5.5,16));
    const sm=new THREE.MeshStandardMaterial({color:0xff4455,emissive:0xff2233,emissiveIntensity:.25,transparent:true,opacity:.92});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.13,18,12,0,Math.PI*2,0,Math.PI/2),sm);
    dome.position.set(sx,3.94,5.5); dome.rotation.x=Math.PI; detailHigh.add(dome);
    strobeMats.push(sm);
  }
  const sconceGlow=[];
  for(const sx of [-1,1]) for(const sz of [-5.5,0,5.5]){
    detailHigh.add(box(.09,.34,.16,detailMats.brass,sx*(STORE.x-.22),2.85,sz,false));
    const shade=cyl(.11,.16,.24,detailMats.lampOn,sx*(STORE.x-.34),2.98,sz,14);
    shade.castShadow=false; detailHigh.add(shade);
    sconceGlow.push([sx*(STORE.x-.45),2.98,sz]);
  }
  for(const p of sconceGlow) addGlow(p[0],p[1],p[2],1.15,0xffe9c4,.13);
}
{ // skirting boards, wall panel seams, floor slab seams, bordered runner
  const skirt=detailMats.darkTrim;
  detailHigh.add(box(STORE.x*2,.16,.05,skirt,0,.08,-STORE.z+.18,false));
  detailHigh.add(box(.05,.16,STORE.z*2,skirt,-STORE.x+.18,.08,0,false));
  detailHigh.add(box(.05,.16,STORE.z*2,skirt,STORE.x-.18,.08,0,false));
  detailHigh.add(box(4.4,.16,.05,skirt,-9.8,.08,STORE.z-.18,false));
  detailHigh.add(box(4.4,.16,.05,skirt,9.8,.08,STORE.z-.18,false));
  const seams=[];
  for(let x=-10;x<=10;x+=2.5) seams.push({p:[x,2.1,-STORE.z+.17]});
  for(let z=-6;z<=6;z+=2.4){ seams.push({p:[-STORE.x+.17,2.1,z],r:[0,Math.PI/2,0]});
    seams.push({p:[STORE.x-.17,2.1,z],r:[0,Math.PI/2,0]}); }
  instMesh(new THREE.BoxGeometry(.035,STORE.h,.03),
    new THREE.MeshStandardMaterial({color:0x83868a,roughness:.85}),seams,detailUltra);
  const floorSeams=[];
  for(let x=-10;x<=10;x+=2.4) floorSeams.push({p:[x,.022,0],s:[1,1,STORE.z*2]});
  for(let z=-6.4;z<=6.4;z+=2.4) floorSeams.push({p:[0,.022,z],r:[0,Math.PI/2,0],s:[1,1,STORE.x*2]});
  instMesh(new THREE.BoxGeometry(.03,.012,1),
    new THREE.MeshStandardMaterial({color:0x45484d,roughness:.9}),floorSeams,detailUltra);
  const runner=box(2.3,.03,4.4,new THREE.MeshStandardMaterial({map:carpetTex,bumpMap:velvetTex,bumpScale:1,roughness:1}),0,.035,5.5,false);
  runner.receiveShadow=true; detailHigh.add(runner);
  for(const rx of [-1.22,1.22]) detailHigh.add(box(.09,.035,4.5,detailMats.brass,rx,.035,5.5,false));
  detailHigh.add(box(2.5,.035,.09,detailMats.brass,0,.035,3.28,false));
}
{ // entrance door detail: handles, push bars, kick plates, hinges, OPEN sign, mat
  for(const hx of [-.2,.2]){
    const handle=cyl(.028,.028,1.05,M.chrome,hx,1.45,-.14,12); doorGroup.add(handle);
    for(const hy of [1.02,1.88]) doorGroup.add(box(.05,.05,.16,M.chrome,hx,hy,-.07,false));
  }
  for(const kx of [-.58,.58]){
    doorGroup.add(box(1.05,.5,.03,detailMats.greyMetal,kx,.32,-.05,false));
    doorGroup.add(box(1.0,.06,.06,M.chrome,kx,1.02,-.12,false));
  }
  for(const hx of [-1.16,1.16]) for(const hy of [.5,1.6,2.7])
    doorGroup.add(box(.07,.22,.05,detailMats.brass,hx,hy,-.08,false));
  const openSign=textPlane(.62,.3,(g,w,h)=>{ g.fillStyle='#23252b';g.fillRect(0,0,w,h);
    g.strokeStyle='#c9a86a';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);
    g.fillStyle='#f2f0ea';g.font='800 120px system-ui';g.textAlign='center';g.textBaseline='middle';
    g.fillText('OPEN',w/2,h/2+4); });
  openSign.position.set(.72,2.25,-.1); openSign.rotation.y=Math.PI; doorGroup.add(openSign);
  const arrow=textPlane(.9,.3,(g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle='#2eff8a';
    g.font='800 110px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('EXIT >',w/2,h/2); });
  arrow.material.transparent=true; arrow.position.set(1.85,3.62,STORE.z-.2); arrow.rotation.y=Math.PI; detailHigh.add(arrow);
  detailHigh.add(box(2.7,.025,1.1,new THREE.MeshStandardMaterial({color:0x33353b,bumpMap:velvetTex,bumpScale:1.4,roughness:1}),0,.03,7.35,false));
  // window blinds partially down + extra mullions
  const slats=[];
  for(const sx of [-1,1]) for(let pane=0;pane<4;pane++)
    for(let i=0;i<7;i++) slats.push({p:[sx*4.4-2.4+pane*1.6,3.14-i*.1,STORE.z-.16],r:[.5,0,0]});
  instMesh(new THREE.BoxGeometry(1.45,.018,.09),
    new THREE.MeshStandardMaterial({color:0xd8d5cd,roughness:.8}),slats,detailUltra);
  for(const sx of [-1,1]){
    detailHigh.add(box(6.5,.07,.1,M.chrome,sx*4.4,1.9,STORE.z-.02,false));
    for(const cx of [-3.05,3.05]) detailHigh.add(cyl(.012,.012,1.6,detailMats.greyMetal,sx*4.4+cx,2.6,STORE.z-.2,6));
  }
}
{ // counter props: register, card reader, phone, clipboard, coffee, lamp, CCTV monitor
  const cy=1.11, cz=-6.3;
  const reg=new THREE.Group(); reg.position.set(-6.35,cy,cz+.1); reg.rotation.y=.18; detailHigh.add(reg);
  reg.add(box(.62,.34,.55,detailMats.darkTrim,0,.17,0));
  const screen=box(.56,.42,.05,detailMats.darkTrim,0,.55,-.14); screen.rotation.x=-.22; reg.add(screen);
  const screenFace=new THREE.Mesh(new THREE.PlaneGeometry(.48,.34),
    new THREE.MeshStandardMaterial({color:0x10202c,emissive:0x2c5a72,emissiveIntensity:.9,roughness:.3}));
  screenFace.position.set(0,.56,-.105); screenFace.rotation.x=-.22; reg.add(screenFace);
  const keys=[];
  for(let r=0;r<4;r++) for(let c=0;c<6;c++) keys.push({p:[-.22+c*.09,.36,-.05+r*.1]});
  instMesh(new THREE.BoxGeometry(.065,.025,.07),detailMats.white,keys,reg);
  reg.add(box(.5,.04,.06,M.chrome,0,.06,.3,false));
  const reader=new THREE.Group(); reader.position.set(-5.55,cy,cz+.38); reader.rotation.y=-.3; detailHigh.add(reader);
  reader.add(box(.2,.3,.07,detailMats.darkTrim,0,.15,0));
  const rScreen=new THREE.Mesh(new THREE.PlaneGeometry(.15,.17),
    new THREE.MeshStandardMaterial({color:0x0e2a1c,emissive:0x2eff8a,emissiveIntensity:.55}));
  rScreen.position.set(0,.2,.04); reader.add(rScreen);
  for(let i=0;i<3;i++) reader.add(box(.045,.03,.02,detailMats.white,-.05+i*.05,.05,.04,false));
  const phone=new THREE.Group(); phone.position.set(-4.9,cy,cz-.25); phone.rotation.y=.5; detailHigh.add(phone);
  phone.add(box(.34,.09,.26,detailMats.darkTrim,0,.045,0));
  phone.add(box(.3,.06,.09,detailMats.darkTrim,0,.13,-.05));
  const pScreen=new THREE.Mesh(new THREE.PlaneGeometry(.16,.07),
    new THREE.MeshStandardMaterial({color:0x10202c,emissive:0x7fe7ff,emissiveIntensity:.7}));
  pScreen.position.set(0,.095,.06); pScreen.rotation.x=-.5; phone.add(pScreen);
  const clip=new THREE.Group(); clip.position.set(.55,cy+.02,cz+.42); clip.rotation.y=-.4; detailHigh.add(clip);
  clip.add(box(.42,.025,.58,new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.8}),0,0,0,false));
  const paper=textPlane(.36,.5,(g,w,h)=>{ g.fillStyle='#f6f3ec';g.fillRect(0,0,w,h);
    g.fillStyle='#5e1f2e';g.font='800 44px system-ui';g.textAlign='center';g.fillText('VALUATIONS',w/2,58);
    g.fillStyle='rgba(40,40,46,.75)'; for(let y=120;y<h-40;y+=44) g.fillRect(44,y,w-88-(y%3)*36,9); });
  paper.rotation.x=-Math.PI/2; paper.position.y=.02; clip.add(paper);
  clip.add(box(.16,.04,.07,M.chrome,0,.03,-.27,false));
  const pen=cyl(.014,.014,.3,new THREE.MeshStandardMaterial({color:0x2c4a7c,roughness:.4}),.3,.04,.1,8);
  pen.rotation.z=Math.PI/2; pen.rotation.y=.6; clip.add(pen);
  const cup=new THREE.Group(); cup.position.set(-1.7,cy,cz+.45); detailHigh.add(cup);
  cup.add(cyl(.075,.06,.17,detailMats.white,0,.085,0,16));
  cup.add(cyl(.082,.082,.03,detailMats.darkTrim,0,.185,0,16));
  cup.add(cyl(.072,.066,.07,new THREE.MeshStandardMaterial({color:0xa97c50,roughness:.9}),0,.09,0,16));
  const lampArm=new THREE.Group(); lampArm.position.set(-4.15,cy,cz-.32); detailHigh.add(lampArm);
  lampArm.add(cyl(.14,.17,.05,detailMats.darkTrim,0,.025,0,16));
  const arm1=cyl(.025,.025,.62,detailMats.greyMetal,.1,.32,0,10); arm1.rotation.z=-.35; lampArm.add(arm1);
  const arm2=cyl(.025,.025,.55,detailMats.greyMetal,.36,.68,.05,10); arm2.rotation.z=.75; lampArm.add(arm2);
  const lampRing=new THREE.Mesh(new THREE.TorusGeometry(.17,.035,10,28),detailMats.white);
  lampRing.position.set(.58,.78,.08); lampRing.rotation.x=.9; lampArm.add(lampRing);
  const lampLens=new THREE.Mesh(new THREE.CircleGeometry(.15,24),
    new THREE.MeshPhysicalMaterial({color:0xd8f6ff,transparent:true,opacity:.35,roughness:.05,envMapIntensity:2,side:THREE.DoubleSide}));
  lampLens.position.copy(lampRing.position); lampLens.rotation.x=.9-Math.PI/2; lampArm.add(lampLens);
  addGlow(-3.55,1.95,-6.55,.85,0xfff0d8,.16);
  // CCTV monitor behind counter with static + timestamp feel
  cctvTex=canvasTex(512,320,(g,w,h)=>{ g.fillStyle='#20262c';g.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){ const v=40+Math.random()*90|0; g.fillStyle=`rgba(${v},${v+8},${v+14},.8)`;
      g.fillRect(rand(0,w),rand(0,h),3,3); }
    g.strokeStyle='rgba(220,230,240,.7)';g.lineWidth=5;g.strokeRect(70,60,w-140,h-130);
    g.fillStyle='#ff4455';g.beginPath();g.arc(42,42,13,0,7);g.fill();
    g.fillStyle='#e8f2f8';g.font='700 34px monospace';g.textAlign='left';g.fillText('CAM 01  STORE',70,54);
    g.font='600 28px monospace';g.fillText('LIVE',w-105,h-28); });
  const mon=new THREE.Group(); mon.position.set(1.05,cy,cz-.3); mon.rotation.y=-.22; detailHigh.add(mon);
  mon.add(box(.78,.52,.06,detailMats.darkTrim,0,.42,0));
  const monFace=new THREE.Mesh(new THREE.PlaneGeometry(.7,.44),
    new THREE.MeshStandardMaterial({map:cctvTex,emissive:0xffffff,emissiveMap:cctvTex,emissiveIntensity:.75,roughness:.4}));
  monFace.position.set(0,.42,.035); mon.add(monFace);
  mon.add(box(.09,.3,.09,detailMats.darkTrim,0,.12,-.03,false));
  mon.add(box(.42,.04,.3,detailMats.darkTrim,0,.02,0,false));
  // gift boxes with ribbons + shopping bags
  const giftCols=[0x5e2432,0x2c4a7c,0xe8e6e1,0x33503e];
  [[1.75,cy,cz+.25,.42],[1.78,cy+.34,cz+.22,.32],[2.35,cy,cz-.15,.36]].forEach((p,i)=>{
    const gcol=new THREE.MeshStandardMaterial({color:giftCols[i%4],roughness:.6});
    detailHigh.add(box(p[3],p[3]*.72,p[3],gcol,p[0],p[1]+p[3]*.36,p[2]));
    detailHigh.add(box(p[3]+.02,p[3]*.74,.07,detailMats.brass,p[0],p[1]+p[3]*.36,p[2],false));
    detailHigh.add(box(.07,p[3]*.74,p[3]+.02,detailMats.brass,p[0],p[1]+p[3]*.36,p[2],false));
    const bow=new THREE.Mesh(new THREE.TorusGeometry(.07,.025,8,18),detailMats.brass);
    bow.position.set(p[0],p[1]+p[3]*.78,p[2]); bow.rotation.x=Math.PI/2; detailHigh.add(bow);
  });
  for(const [bx,bz,bc] of [[2.75,-6.05,0xe8e6e1],[3.2,-6.35,0x5e2432],[-7.6,-5.7,0x2c4a7c]]){
    const bag=new THREE.Group(); bag.position.set(bx,0,bz); bag.rotation.y=rand(-.4,.4); detailHigh.add(bag);
    bag.add(box(.46,.58,.24,new THREE.MeshStandardMaterial({color:bc,roughness:.75}),0,.29,0));
    for(const hx of [-.12,.12]){
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.09,.016,8,18,Math.PI),detailMats.brass);
      handle.position.set(hx,.58,0); bag.add(handle);
    }
    const logo=textPlane(.3,.16,(g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle='rgba(201,168,106,.95)';
      g.font='700 92px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('L',w/2,h/2); });
    logo.material.transparent=true; logo.position.set(0,.34,.125); bag.add(logo);
  }
}
{ // case dressing: LED strips, price tags, ring cushions, earring cards, watch stands, loose gems, mini busts
  const tags=[],cushions=[],cards=[],cardGems=[],stands=[],gems=[],leds=[];
  const gemMats=[M.diamond,M.ruby,M.emerald];
  cases.forEach((c,ci)=>{
    const ry=c.grp.rotation.y||0, cos=Math.cos(ry), sin=Math.sin(ry);
    const W=(lx,ly,lz)=>[c.x+lx*cos+lz*sin, ly, c.z-lx*sin+lz*cos];
    leds.push({p:W(0,1.72,.5),r:[0,ry,0]});
    leds.push({p:W(0,1.72,-.5),r:[0,ry,0]});
    for(const tx of [-.75,0,.75]) tags.push({p:W(tx,1.14,.44),r:[-.55,ry,0]});
    for(let k=0;k<5;k++) cushions.push({p:W(-.92+k*.46,1.11,.3),r:[0,ry,0]});
    for(const ex of [-.38,.38]){ cards.push({p:W(ex,1.24,-.32),r:[-.18,ry,0]});
      for(const gy of [1.3,1.18]) cardGems.push({p:W(ex,gy,-.29),r:[0,ry,0]}); }
    for(const wx of [-.95,.95]) stands.push({p:W(wx,1.2,-.3)});
    for(let k=0;k<7;k++) gems.push({p:W(rand(-1.05,1.05),1.12,rand(-.38,.38)),r:[rand(0,3),rand(0,3),0],
      s:[rand(.6,1.15),rand(.6,1.15),rand(.6,1.15)]});
    const bust=cyl(.045,.14,.27,ci%2?M.bustBlue:M.velvet,0,0,0,14);
    const bp=W(0,1.24,-.34); bust.position.set(bp[0],bp[1],bp[2]); detailHigh.add(bust);
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.11,.012,8,28),M.goldBright);
    const cp=W(0,1.36,-.3); chain.position.set(cp[0],cp[1],cp[2]); chain.rotation.set(.5,ry,0);
    detailHigh.add(chain);
  });
  instMesh(new THREE.BoxGeometry(2.3,.035,.035),detailMats.ledStrip,leds,detailHigh);
  instMesh(new THREE.BoxGeometry(.17,.11,.012),detailMats.paper,tags,detailHigh);
  instMesh(new THREE.BoxGeometry(.2,.07,.16),M.velvetBlue,cushions,detailHigh);
  instMesh(new THREE.BoxGeometry(.16,.26,.015),detailMats.paper,cards,detailHigh);
  instMesh(new THREE.OctahedronGeometry(.028),M.diamond,cardGems,detailHigh);
  instMesh(new THREE.CylinderGeometry(.07,.1,.24,14),M.velvet,stands,detailHigh);
  gemMats.forEach((gm,mi)=>instMesh(new THREE.OctahedronGeometry(.04),gm,
    gems.filter((_,i)=>i%3===mi),detailUltra));
  // contact blob shadows under cases, chairs, counter, plinths
  const blobTex=canvasTex(256,256,(g,w,h)=>{ const gr=g.createRadialGradient(128,128,8,128,128,126);
    gr.addColorStop(0,'rgba(0,0,0,.5)'); gr.addColorStop(.7,'rgba(0,0,0,.28)'); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr; g.fillRect(0,0,w,h); });
  const blobMat=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false});
  const blobs=[];
  for(const c of cases) blobs.push({p:[c.x,.028,c.z],r:[-Math.PI/2,0,-(c.grp.rotation.y||0)],s:[3.4,2,1]});
  blobs.push({p:[-2.1,.028,4.7],r:[-Math.PI/2,0,0],s:[1.5,1.5,1]});
  blobs.push({p:[2.2,.028,4.9],r:[-Math.PI/2,0,0],s:[1.5,1.5,1]});
  blobs.push({p:[-2.5,.028,-6.3],r:[-Math.PI/2,0,0],s:[10.4,2.4,1]});
  blobs.push({p:[0,.028,-.3],r:[-Math.PI/2,0,0],s:[2.6,2.6,1]});
  const blobMesh=instMesh(new THREE.PlaneGeometry(1,1),blobMat,blobs,detailHigh);
  blobMesh.renderOrder=1;
  window.__blobMat=blobMat;
}
{ // centre turntable plinth with rotating diamond under glass dome
  const grp=new THREE.Group(); grp.position.set(0,0,-.3); detailHigh.add(grp);
  grp.add(cyl(.88,.98,.92,M.charcoal,0,.46,0,28));
  grp.add(cyl(.94,.94,.07,M.chrome,0,.95,0,28));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.028,10,44),detailMats.ledStrip);
  ring.rotation.x=Math.PI/2; ring.position.y=1.0; grp.add(ring);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.72,28,18,0,Math.PI*2,0,Math.PI/2),M.glass);
  dome.position.y=.98; grp.add(dome);
  grp.add(cyl(.2,.3,.34,M.velvet,0,1.16,0,18));
  turntableGem=new THREE.Mesh(new THREE.OctahedronGeometry(.3),M.diamond);
  turntableGem.scale.y=1.4; turntableGem.position.y=1.62; turntableGem.castShadow=true; grp.add(turntableGem);
  const plaque=textPlane(.8,.2,(g,w,h)=>{ g.fillStyle='#23252b';g.fillRect(0,0,w,h);
    g.fillStyle='#c9a86a';g.font='700 62px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('THE LUMIÈRE DIAMOND',w/2,h/2); });
  plaque.position.set(0,.55,.99); grp.add(plaque);
  addCollider(0,-.3,1.05,1.05);
  addGlow(0,1.7,-.3,1.9,0xbdf3ff,.16);
}
{ // window mannequin busts on plinths, bench, umbrella stand, sign stand, queue rope
  for(const sx of [-4.4,4.4]){
    const plinth=box(.85,1.0,.85,M.charcoal,sx,.5,7.0); detailHigh.add(plinth);
    detailHigh.add(box(.95,.07,.95,M.chrome,sx,1.03,7.0,false));
    const bust=new THREE.Mesh(new THREE.SphereGeometry(.3,22,16),detailMats.white);
    bust.scale.set(1,1.25,.78); bust.position.set(sx,1.45,7.0); bust.castShadow=true; detailHigh.add(bust);
    detailHigh.add(cyl(.09,.13,.24,detailMats.white,sx,1.86,7.0,14));
    const necklace=new THREE.Mesh(new THREE.TorusGeometry(.2,.02,10,36),M.goldBright);
    necklace.position.set(sx,1.52,7.08); necklace.rotation.x=.42; detailHigh.add(necklace);
    const pendant=new THREE.Mesh(new THREE.OctahedronGeometry(.09),sx<0?M.ruby:M.emerald);
    pendant.position.set(sx,1.3,7.3); detailHigh.add(pendant);
    addCollider(sx,7.0,.58,.58);
  }
  const bench=new THREE.Group(); bench.position.set(7.6,0,6.85); bench.rotation.y=-.12; detailHigh.add(bench);
  bench.add(box(2.0,.12,.62,new THREE.MeshStandardMaterial({color:0x4a4d54,roughness:.7}),0,.46,0));
  bench.add(box(2.0,.5,.1,new THREE.MeshStandardMaterial({color:0x4a4d54,roughness:.7}),0,.78,-.28));
  for(const lx of [-.85,.85]) bench.add(box(.09,.46,.55,detailMats.darkTrim,lx,.23,0));
  addCollider(7.6,6.85,1.1,.45);
  const umb=new THREE.Group(); umb.position.set(2.25,0,7.35); detailHigh.add(umb);
  umb.add(cyl(.24,.2,.62,detailMats.greyMetal,0,.31,0,18));
  for(let i=0;i<3;i++){
    const u=new THREE.Mesh(new THREE.ConeGeometry(.09,.85,10),
      new THREE.MeshStandardMaterial({color:[0x5e2432,0x2c4a7c,0x23252b][i],roughness:.7}));
    u.position.set(rand(-.08,.08),.95,rand(-.08,.08)); u.rotation.z=rand(-.16,.16); umb.add(u);
    umb.add(cyl(.014,.014,.3,detailMats.darkTrim,u.position.x,1.45,u.position.z,8));
  }
  addCollider(2.25,7.35,.34,.34);
  const signStand=new THREE.Group(); signStand.position.set(-2.7,0,6.7); signStand.rotation.y=.35; detailHigh.add(signStand);
  const signTex=(g,w,h)=>{ g.fillStyle='#23252b';g.fillRect(0,0,w,h);
    g.strokeStyle='#c9a86a';g.lineWidth=8;g.strokeRect(12,12,w-24,h-24);
    g.fillStyle='#f2f0ea';g.textAlign='center';
    g.font='800 74px Georgia,serif';g.fillText('PRIVATE',w/2,h/2-52);g.fillText('VIEWING',w/2,h/2+36);
    g.fillStyle='#c9a86a';g.font='600 40px system-ui';g.fillText('BY APPOINTMENT',w/2,h/2+112); };
  for(const s of [-1,1]){
    const board=textPlane(.72,1.0,signTex);
    board.position.set(0,.52,s*.17); board.rotation.x=s*-.28; if(s<0)board.rotation.y=Math.PI;
    signStand.add(board);
  }
  addCollider(-2.7,6.7,.45,.45);
  // queue rope in front of counter
  const postTops=[];
  for(const px of [-5.6,-2.8,0]){
    detailHigh.add(cyl(.16,.19,.05,detailMats.brass,px,.025,-5.15,16));
    detailHigh.add(cyl(.032,.032,.92,detailMats.brass,px,.48,-5.15,12));
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.065,14,10),detailMats.brass);
    ball.position.set(px,.97,-5.15); detailHigh.add(ball);
    postTops.push(new THREE.Vector3(px,.9,-5.15));
    addCollider(px,-5.15,.2,.2);
  }
  for(let i=0;i<postTops.length-1;i++){
    const a=postTops[i], b=postTops[i+1];
    const mid=a.clone().add(b).multiplyScalar(.5); mid.y-=.24;
    const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
    const rope=new THREE.Mesh(new THREE.TubeGeometry(curve,20,.038,8),
      new THREE.MeshStandardMaterial({color:0x5e2432,bumpMap:velvetTex,bumpScale:1,roughness:1}));
    rope.castShadow=true; detailHigh.add(rope);
  }
}
{ // wall clock (working), certificates, brand plaques, extinguisher, first aid, safe keypad
  const clockGrp=new THREE.Group(); clockGrp.position.set(5.2,3.05,-STORE.z+.24); detailHigh.add(clockGrp);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.46,.05,12,44),detailMats.darkTrim); clockGrp.add(rim);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.45,40),
    new THREE.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{ g.fillStyle='#f2f0ea';
      g.beginPath();g.arc(256,256,250,0,7);g.fill();
      g.fillStyle='#23252b';g.textAlign='center';g.textBaseline='middle';
      for(let i=1;i<=12;i++){ const a=i/12*Math.PI*2-Math.PI/2;
        g.font='800 52px system-ui'; g.fillText(String(i),256+Math.cos(a)*196,256+Math.sin(a)*196); }
      g.fillStyle='#5e1f2e';g.font='700 34px Georgia,serif';g.fillText('LUMIÈRE',256,340); }),roughness:.6}));
  face.position.z=.01; clockGrp.add(face);
  const hand=(len,wid,col)=>{ const pivot=new THREE.Group(); pivot.position.z=.035;
    const m=box(wid,len,.012,new THREE.MeshBasicMaterial({color:col}),0,len/2-.04,0,false);
    pivot.add(m); clockGrp.add(pivot); return pivot; };
  clockHands={h:hand(.24,.045,0x23252b),m:hand(.36,.032,0x23252b),s:hand(.4,.014,0xb3232e)};
  const pin=new THREE.Mesh(new THREE.SphereGeometry(.035,12,10),detailMats.brass);
  pin.position.z=.045; clockGrp.add(pin);
  const certTex=(title)=> (g,w,h)=>{ g.fillStyle='#f6f3ec';g.fillRect(0,0,w,h);
    g.strokeStyle='#b08a4a';g.lineWidth=10;g.strokeRect(16,16,w-32,h-32);
    g.fillStyle='#23252b';g.textAlign='center';g.font='800 52px Georgia,serif';
    g.fillText(title,w/2,92);
    g.fillStyle='rgba(40,40,46,.65)';
    for(let y=160;y<h-130;y+=42) g.fillRect(70,y,w-140-(y%3)*44,9);
    g.fillStyle='#b3232e';g.beginPath();g.arc(w/2,h-78,42,0,7);g.fill();
    g.fillStyle='#f6f3ec';g.font='800 40px Georgia,serif';g.fillText('L',w/2,h-64); };
  [['CERTIFIED',5.1],['APPRAISED',6.35]].forEach(([title,cz])=>{
    const cert=textPlane(.85,1.1,certTex(title));
    cert.position.set(-STORE.x+.2,2.35,cz); cert.rotation.y=Math.PI/2; detailUltra.add(cert);
    const fr=box(.05,1.22,.97,detailMats.brass,-STORE.x+.16,2.35,cz,false); detailUltra.add(fr);
  });
  for(const px of [-1.95,1.95]){
    const plaque=textPlane(.95,.34,(g,w,h)=>{ g.fillStyle='#2c2e33';g.fillRect(0,0,w,h);
      g.strokeStyle='#c9a86a';g.lineWidth=7;g.strokeRect(9,9,w-18,h-18);
      g.fillStyle='#e8e6e1';g.font='700 66px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
      g.fillText('LUMIÈRE',w/2,h/2-24);
      g.fillStyle='#c9a86a';g.font='600 36px system-ui';g.fillText('FINE JEWELLERY',w/2,h/2+52); });
    plaque.position.set(px,2.5,STORE.z-.2); plaque.rotation.y=Math.PI; detailHigh.add(plaque);
  }
  const ext=new THREE.Group(); ext.position.set(-2.05,0,7.5); detailHigh.add(ext);
  ext.add(cyl(.11,.11,.52,detailMats.red,0,.34,0,16));
  ext.add(cyl(.035,.05,.12,detailMats.darkTrim,0,.66,0,10));
  ext.add(box(.2,.035,.05,detailMats.greyMetal,0,.73,0,false));
  const hose=new THREE.Mesh(new THREE.TorusGeometry(.14,.022,8,20,Math.PI*1.2),detailMats.darkTrim);
  hose.position.set(.13,.52,0); hose.rotation.z=-.6; ext.add(hose);
  const extLabel=textPlane(.15,.2,(g,w,h)=>{ g.fillStyle='#f6f3ec';g.fillRect(0,0,w,h);
    g.fillStyle='#b3232e';g.font='800 64px system-ui';g.textAlign='center';g.fillText('FIRE',w/2,90);
    g.fillStyle='#23252b';g.font='700 40px system-ui';g.fillText('PULL PIN',w/2,170); });
  extLabel.position.set(0,.36,-.115); extLabel.rotation.y=Math.PI; ext.add(extLabel);
  const aid=textPlane(.5,.5,(g,w,h)=>{ g.fillStyle='#0d6e3e';g.fillRect(0,0,w,h);
    g.fillStyle='#fff';g.fillRect(w/2-42,70,84,h-140);g.fillRect(70,h/2-42,w-140,84); });
  aid.position.set(-STORE.x+.2,2.7,7.0); aid.rotation.y=Math.PI/2; detailUltra.add(aid);
  // safe keypad, dial, hinges, bolts
  const pad=new THREE.Group(); pad.position.set(9.78,1.72,-6.78); detailHigh.add(pad);
  pad.add(box(.34,.46,.09,detailMats.darkTrim,0,0,0));
  const padScreen=new THREE.Mesh(new THREE.PlaneGeometry(.24,.09),
    new THREE.MeshStandardMaterial({color:0x0e2a1c,emissive:0x2eff8a,emissiveIntensity:.8}));
  padScreen.position.set(0,.14,.05); pad.add(padScreen);
  const padKeys=[];
  for(let r=0;r<4;r++) for(let c=0;c<3;c++) padKeys.push({p:[-.09+c*.09,.02-r*.09,.055]});
  instMesh(new THREE.BoxGeometry(.06,.055,.02),detailMats.white,padKeys,pad);
  const dial=cyl(.11,.11,.07,M.chrome,7.55,1.72,-6.8,24); dial.rotation.x=Math.PI/2; detailHigh.add(dial);
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2;
    detailHigh.add(box(.02,.05,.02,detailMats.darkTrim,7.55+Math.cos(a)*.085,1.72+Math.sin(a)*.085,-6.75,false)); }
  const bolts=[];
  for(let i=0;i<10;i++){ const a=i/10*Math.PI*2;
    bolts.push({p:[8.6+Math.cos(a)*1.02,1.7+Math.sin(a)*1.02,-6.82]}); }
  instMesh(new THREE.SphereGeometry(.055,12,10),M.chrome,bolts,detailHigh);
  for(const hy of [.75,2.65]) detailHigh.add(box(.16,.34,.12,detailMats.greyMetal,7.28,hy,-6.85));
}
{ // plants: soil, saucers, extra instanced leaves
  const leaves=[];
  for(const [px,pz] of [[-10.8,6.6],[10.8,6.6],[-10.8,-6.6]]){
    detailHigh.add(cyl(.4,.34,.07,detailMats.brass,px,.035,pz,18));
    detailHigh.add(cyl(.3,.3,.05,detailMats.soil,px,.6,pz,18));
    for(let i=0;i<16;i++){ const a=rand(0,Math.PI*2);
      leaves.push({p:[px+Math.cos(a)*rand(.08,.34),rand(.95,1.75),pz+Math.sin(a)*rand(.08,.34)],
        r:[rand(-.7,.7),a,rand(-.7,.7)],s:[1,rand(.7,1.3),.35]}); }
  }
  instMesh(new THREE.ConeGeometry(.11,1.05,6),detailMats.leaf,leaves,detailUltra);
}
{ // dust motes drifting in the light
  const N=280, pos=new Float32Array(N*3); dustBase=new Float32Array(N*3);
  for(let i=0;i<N;i++){
    dustBase[i*3]=rand(-10,10); dustBase[i*3+1]=rand(.4,3.9); dustBase[i*3+2]=rand(-7,7.4);
  }
  pos.set(dustBase);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  dustPoints=new THREE.Points(geo,new THREE.PointsMaterial({color:0xfff3da,size:.028,
    transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));
  dustPoints.frustumCulled=false; detailUltra.add(dustPoints);
}
{ // outside detail: kerb, pavement seams, street lamp, manhole, passing car, rooftops
  detailHigh.add(box(46,.14,.4,new THREE.MeshStandardMaterial({color:0x777c84,roughness:.9}),0,.02,12.85,false));
  const seams=[];
  for(let x=-21;x<=21;x+=3) seams.push({p:[x,.035,10.4]});
  instMesh(new THREE.BoxGeometry(.05,.015,4.6),
    new THREE.MeshStandardMaterial({color:0x35313e,roughness:.95}),seams,detailUltra);
  const manhole=cyl(.42,.42,.03,detailMats.darkTrim,-3.4,.03,14.2,24); detailUltra.add(manhole);
  for(let i=0;i<5;i++) detailUltra.add(box(.7,.025,.07,detailMats.greyMetal,5.8,.03,12.35+i*.13,false));
  const lamp=new THREE.Group(); lamp.position.set(3.9,0,10.7); detailHigh.add(lamp);
  lamp.add(cyl(.16,.22,.5,detailMats.darkTrim,0,.25,0,14));
  lamp.add(cyl(.055,.075,4.3,detailMats.darkTrim,0,2.4,0,12));
  const lampArm=box(.08,.08,1.5,detailMats.darkTrim,0,4.55,.7,false); lamp.add(lampArm);
  lamp.add(box(.3,.12,.62,detailMats.darkTrim,0,4.48,1.35,false));
  const lampLens=box(.24,.05,.5,detailMats.lampOn,0,4.41,1.35,false); lamp.add(lampLens);
  addGlow(3.9,4.4,12.05,2.2,0xffd98a,.2);
  for(const [bx,bh] of [[-15,13],[-7.5,9],[8,11],[15.5,15],[0,7]]){
    detailUltra.add(box(1.6,.8,1.4,new THREE.MeshStandardMaterial({color:0x2c2438,roughness:.95}),bx+1,bh+.4,20.5,false));
    detailUltra.add(cyl(.03,.03,2.2,detailMats.greyMetal,bx-1.6,bh+1.1,20.5,8));
    const beacon=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),
      new THREE.MeshStandardMaterial({color:0xff4455,emissive:0xff2233,emissiveIntensity:1.6}));
    beacon.position.set(bx-1.6,bh+2.25,20.5); detailUltra.add(beacon);
  }
  // passing car on the far lane
  passingCar=new THREE.Group(); passingCar.position.set(-26,0,16.9); detailHigh.add(passingCar);
  const paint2=new THREE.MeshPhysicalMaterial({color:0x2c4a7c,metalness:.35,roughness:.18,clearcoat:1,envMapIntensity:1.7});
  passingCar.add(box(4.1,.55,1.8,paint2,0,.5,0));
  passingCar.add(box(2.0,.5,1.6,new THREE.MeshPhysicalMaterial({color:0x101c2c,metalness:.7,roughness:.08,clearcoat:1,envMapIntensity:2}),-.1,.95,0));
  passingCar.add(box(.06,.16,1.5,detailMats.darkTrim,2.06,.42,0,false));
  for(const hz of [-.6,.6]){
    passingCar.add(box(.07,.14,.44,new THREE.MeshStandardMaterial({color:0xfff3cf,emissive:0xffd98a,emissiveIntensity:2.4}),2.08,.55,hz,false));
    passingCar.add(box(.07,.12,.44,new THREE.MeshStandardMaterial({color:0xff3355,emissive:0xff2244,emissiveIntensity:1.8}),-2.08,.58,hz,false));
    const mirror2=box(.16,.12,.06,paint2,.85,.92,hz*1.55,false); passingCar.add(mirror2);
  }
  passingWheels=[];
  for(const [wx,wz] of [[-1.4,.9],[1.4,.9],[-1.4,-.9],[1.4,-.9]]){
    const wheel=new THREE.Group(); wheel.position.set(wx,.34,wz); passingCar.add(wheel);
    const tyre=cyl(.34,.34,.24,M.black,0,0,0,20); tyre.rotation.x=Math.PI/2; wheel.add(tyre);
    const hub=cyl(.16,.16,.26,M.chrome,0,0,0,12); hub.rotation.x=Math.PI/2; wheel.add(hub);
    for(let s=0;s<3;s++){ const spoke=box(.05,.3,.27,detailMats.greyMetal,0,0,0,false);
      spoke.rotation.z=s*Math.PI/3; wheel.add(spoke); }
    passingWheels.push(wheel);
  }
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

// ---------- characters: painted key-art style, original designs ----------
// Realistic proportions (~7.5 heads), tapered torsos, painted canvas faces,
// fabric-textured clothing. Player has 3 selectable original protagonists.
function limb(mat,r,len){
  const pivot=new THREE.Group();
  const m=cyl(r*.78,r,len,mat,0,-len/2,0,14); m.scale.z=.88; pivot.add(m);
  const joint=new THREE.Mesh(new THREE.SphereGeometry(r*.96,14,10),mat);
  joint.castShadow=true; pivot.add(joint);
  return pivot;
}
const rimLight=new THREE.DirectionalLight(0xe8ecf2,.55);
rimLight.position.set(-7,5,-8); scene.add(rimLight);
const faceLight=new THREE.PointLight(0xfff0e0,1.5,6,1.9); scene.add(faceLight);

function fabricTex(base,accent,pattern){
  return canvasTex(384,384,(g,w,h)=>{
    g.fillStyle=base; g.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){ g.fillStyle=`rgba(0,0,0,${rand(.03,.13)})`;
      g.fillRect(rand(0,w),rand(0,h),2,2); }
    for(let i=0;i<5000;i++){ g.fillStyle=`rgba(255,255,255,${rand(.02,.08)})`;
      g.fillRect(rand(0,w),rand(0,h),2,1); }
    if(pattern==='pinstripe'){ g.fillStyle=accent;
      for(let x=10;x<w;x+=34) g.fillRect(x,0,2,h); }
    if(pattern==='denim'){ g.strokeStyle=accent; g.lineWidth=1.4;
      for(let y=0;y<h;y+=7){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y+10); g.stroke(); } }
    if(pattern==='knit'){ g.strokeStyle=accent; g.lineWidth=2;
      for(let y=6;y<h;y+=14){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); } }
  },[2,2]);
}
function faceTexture(o){
  return canvasTex(256,320,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const cx=w/2;
    // painted shading: cheek planes, jaw shadow, forehead light
    const sh=g.createLinearGradient(0,0,w,0);
    sh.addColorStop(0,'rgba(60,30,18,.14)'); sh.addColorStop(.3,'rgba(60,30,18,0)');
    sh.addColorStop(.7,'rgba(60,30,18,0)'); sh.addColorStop(1,'rgba(60,30,18,.14)');
    g.fillStyle=sh; g.fillRect(0,0,w,h);
    g.fillStyle='rgba(255,240,220,.16)';
    g.beginPath(); g.ellipse(cx,66,58,30,0,0,7); g.fill();
    for(const sx of [-1,1]){ // cheekbones + blush/makeup
      g.fillStyle=o.makeup?'rgba(214,110,120,.34)':'rgba(120,64,40,.18)';
      g.beginPath(); g.ellipse(cx+sx*62,176,34,20,sx*.3,0,7); g.fill();
      g.fillStyle='rgba(70,36,22,.22)';
      g.beginPath(); g.ellipse(cx+sx*76,214,26,30,0,0,7); g.fill();
    }
    // brow ridge shadow + stern brows
    g.fillStyle='rgba(70,38,24,.10)'; g.fillRect(cx-70,106,140,10);
    g.strokeStyle=o.brow||'#2a1c12'; g.lineCap='round';
    for(const sx of [-1,1]){
      g.lineWidth=o.makeup?7:11; g.beginPath();
      g.moveTo(cx+sx*18,112+(o.stern?7:0)); g.quadraticCurveTo(cx+sx*48,100,cx+sx*78,108); g.stroke();
      // eyes: white, iris, lid line, lashes
      g.fillStyle='#f4efe8'; g.beginPath(); g.ellipse(cx+sx*46,136,19,8.5,0,0,7); g.fill();
      g.fillStyle=o.eye||'#3a2a1a'; g.beginPath(); g.arc(cx+sx*46,136,7.5,0,7); g.fill();
      g.fillStyle='#0d0a08'; g.beginPath(); g.arc(cx+sx*46,136,3.8,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,.9)'; g.beginPath(); g.arc(cx+sx*43,133,2,0,7); g.fill();
      g.strokeStyle='rgba(30,18,12,.9)'; g.lineWidth=o.makeup?5:3.4; g.beginPath();
      g.moveTo(cx+sx*72,134); g.quadraticCurveTo(cx+sx*48,120,cx+sx*24,134); g.stroke();
      if(o.makeup){ g.lineWidth=3;
        for(let i=0;i<4;i++){ g.beginPath(); g.moveTo(cx+sx*(34+i*11),124-i);
          g.lineTo(cx+sx*(30+i*12),114-i); g.stroke(); }
        g.fillStyle='rgba(90,60,110,.35)';
        g.beginPath(); g.ellipse(cx+sx*48,120,26,9,0,0,7); g.fill(); }
      if(o.older){ g.strokeStyle='rgba(90,52,34,.5)'; g.lineWidth=2.4;
        g.beginPath(); g.moveTo(cx+sx*70,142); g.lineTo(cx+sx*86,148); g.stroke();
        g.beginPath(); g.moveTo(cx+sx*28,196); g.quadraticCurveTo(cx+sx*44,224,cx+sx*40,244); g.stroke(); }
    }
    if(o.older){ g.strokeStyle='rgba(90,52,34,.45)'; g.lineWidth=2.6;
      for(const y of [58,76]){ g.beginPath(); g.moveTo(cx-52,y);
        g.quadraticCurveTo(cx,y-8,cx+52,y); g.stroke(); } }
    // nose shading
    g.strokeStyle='rgba(96,52,32,.55)'; g.lineWidth=5; g.beginPath();
    g.moveTo(cx-4,140); g.lineTo(cx-9,196); g.stroke();
    g.fillStyle='rgba(255,238,218,.35)'; g.fillRect(cx-2,142,7,52);
    g.fillStyle='rgba(80,42,26,.6)';
    for(const sx of [-1,1]){ g.beginPath(); g.ellipse(cx+sx*13,204,7,4.6,0,0,7); g.fill(); }
    g.strokeStyle='rgba(96,52,32,.5)'; g.lineWidth=3.4; g.beginPath();
    g.moveTo(cx-20,208); g.quadraticCurveTo(cx,218,cx+20,208); g.stroke();
    // lips
    g.fillStyle=o.makeup?'#b84a5e':'#96604c';
    g.beginPath(); g.ellipse(cx,246,o.makeup?30:26,o.makeup?11:8,0,0,7); g.fill();
    g.strokeStyle='rgba(60,28,20,.8)'; g.lineWidth=3; g.beginPath();
    g.moveTo(cx-26,246); g.quadraticCurveTo(cx,250,cx+26,246); g.stroke();
    // stubble / beard
    if(o.stubble||o.beard){
      const n=o.beard?5200:2600;
      for(let i=0;i<n;i++){
        const a=rand(0,Math.PI), r=rand(38,o.beard?96:82);
        const x=cx+Math.cos(a)*r*.92, y=232+Math.sin(a)*r*.78;
        if(y<226&&Math.abs(x-cx)<34) continue;
        g.fillStyle=`rgba(${o.beard?'38,28,22':'52,38,30'},${rand(.25,.7)})`;
        g.fillRect(x,y,2.2,o.beard?4:2.4);
      }
    }
    // chin/jaw shadow
    g.fillStyle='rgba(70,38,24,.20)';
    g.beginPath(); g.ellipse(cx,302,52,16,0,0,7); g.fill();
  });
}
function buildHair(headGrp,o,skinM){
  const hairM=new THREE.MeshStandardMaterial({color:o.hair,roughness:.88,bumpMap:velvetTex,bumpScale:.5});
  const style=o.hairStyle||'slick';
  if(style==='buzz'){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.141,24,16),hairM);
    cap.scale.set(.94,1.14,1); cap.position.y=.018; cap.castShadow=true; headGrp.add(cap);
    return hairM;
  }
  if(style==='bald'){
    for(const sx of [-1,1]) headGrp.add(box(.03,.12,.12,hairM,sx*.128,.02,-.03,false));
    return hairM;
  }
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.147,26,16,0,Math.PI*2,0,Math.PI*.52),hairM);
  cap.scale.set(.94,1.13,1.0); cap.position.set(0,.028,-.018); cap.rotation.x=-.2;
  cap.castShadow=true; headGrp.add(cap);
  if(style==='slick'){
    const sweep=new THREE.Mesh(new THREE.SphereGeometry(.145,24,14,0,Math.PI*2,0,Math.PI*.34),hairM);
    sweep.scale.set(.95,1.05,1.02); sweep.position.set(.012,.045,-.03); sweep.rotation.x=-.34;
    sweep.rotation.z=.05; sweep.castShadow=true; headGrp.add(sweep);
    for(const sx of [-1,1]) headGrp.add(box(.02,.09,.05,hairM,sx*.122,-.02,.03,false));
  }
  if(style==='long'||style==='bob'){
    const back=box(.26,style==='long'?.5:.3,.09,hairM,0,style==='long'?-.24:-.13,-.1);
    back.rotation.x=.06; headGrp.add(back);
    for(const sx of [-1,1]) headGrp.add(box(.05,style==='long'?.42:.26,.16,hairM,sx*.135,-.16,-.01,false));
  }
  if(style==='bun'){
    const bun=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),hairM);
    bun.position.set(0,.15,-.09); bun.castShadow=true; headGrp.add(bun);
  }
  if(style==='cap'){
    const capM=new THREE.MeshStandardMaterial({color:o.capColor||0x1d2b4d,roughness:.8});
    const crown=new THREE.Mesh(new THREE.SphereGeometry(.145,22,12,0,Math.PI*2,0,Math.PI*.5),capM);
    crown.scale.set(.96,.82,1); crown.position.y=.075; crown.castShadow=true; headGrp.add(crown);
    headGrp.add(cyl(.14,.145,.045,capM,0,.078,0,20));
    const peak=box(.17,.016,.13,new THREE.MeshStandardMaterial({color:0x14161c,roughness:.45}),0,.062,.155,false);
    peak.rotation.x=.1; headGrp.add(peak);
    headGrp.add(box(.05,.04,.015,M.goldBright,0,.095,.138,false));
  }
  return hairM;
}
function buildHand(skinM,curled){
  const hand=new THREE.Group();
  const palm=box(.088,.115,.045,skinM,0,-.05,0,false); hand.add(palm);
  for(let i=0;i<4;i++){
    const f=cyl(.0135,.0155,curled?.07:.095,skinM,-.034+i*.023,-.14,curled?.032:0,8);
    if(curled) f.rotation.x=1.05;
    hand.add(f);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.013,8,8),skinM);
    tip.position.set(-.034+i*.023,curled?-.162:-.19,curled?.062:0); hand.add(tip);
  }
  const thumb=cyl(.015,.017,.08,skinM,.056,-.09,.022,8);
  thumb.rotation.z=-.65; thumb.rotation.x=curled?.5:0; hand.add(thumb);
  return hand;
}
function buildPerson(o){
  const skinM=new THREE.MeshStandardMaterial({color:o.skin,roughness:.58,envMapIntensity:.5});
  const topM=o.topTex?new THREE.MeshStandardMaterial({map:o.topTex,bumpMap:o.topTex,bumpScale:.45,roughness:.8})
                      :new THREE.MeshStandardMaterial({color:o.top,roughness:.8});
  const sleeveM=o.sleeveTex?new THREE.MeshStandardMaterial({map:o.sleeveTex,bumpMap:o.sleeveTex,bumpScale:.45,roughness:.82})
    :(o.sleeve!==undefined?new THREE.MeshStandardMaterial({color:o.sleeve,roughness:.82}):topM);
  const botM=o.bottomTex?new THREE.MeshStandardMaterial({map:o.bottomTex,bumpMap:o.bottomTex,bumpScale:.4,roughness:.85})
                        :new THREE.MeshStandardMaterial({color:o.bottom,roughness:.85});
  const grp=new THREE.Group(); scene.add(grp);
  const body=new THREE.Group(); grp.add(body);
  // hips + tapered torso with shoulders
  const hips=cyl(.172,.155,.26,botM,0,.99,0,18); hips.scale.set(1.04,1,.76); body.add(hips);
  const torso=cyl(.215,.168,.62,topM,0,1.38,0,22); torso.scale.set(1.04,1,.66); body.add(torso);
  const chest=cyl(.208,.198,.3,topM,0,1.55,0,22); chest.scale.set(1.06,1,.68); body.add(chest);
  for(const sx of [-1,1]){
    const delt=new THREE.Mesh(new THREE.SphereGeometry(.078,16,12),sleeveM);
    delt.position.set(sx*.225,1.615,0); delt.scale.set(.92,1.12,.95); delt.castShadow=true; body.add(delt);
  }
  const belt=box(.36,.06,.25,new THREE.MeshStandardMaterial({color:o.belt||0x2a1c12,roughness:.65}),0,1.1,0,false);
  body.add(belt);
  body.add(box(.1,.05,.025,M.chrome,0,1.1,.145,false));
  // outfit fronts
  const frontZ=.148;
  if(o.outfit==='suit'){
    const shirtM=new THREE.MeshStandardMaterial({map:fabricTex('#cfd9e2','#aebccb','knit'),roughness:.88});
    const shirt=box(.13,.46,.03,shirtM,0,1.43,frontZ-.012,false); body.add(shirt);
    for(let i=0;i<4;i++) body.add(box(.018,.018,.012,M.chrome,0,1.56-i*.11,frontZ+.008,false));
    const lapelM=new THREE.MeshStandardMaterial({map:o.topTex,roughness:.72});
    for(const sx of [-1,1]){
      const lapel=box(.1,.44,.028,lapelM,sx*.105,1.46,frontZ,false);
      lapel.rotation.z=sx*-.3; body.add(lapel);
      const collar=box(.1,.07,.03,shirtM,sx*.075,1.68,frontZ-.02,false);
      collar.rotation.z=sx*.5; body.add(collar);
      body.add(box(.08,.09,.02,lapelM,sx*.135,1.05,frontZ-.03,false));
    }
    const square=box(.07,.09,.02,new THREE.MeshStandardMaterial({color:0xe3e6ea,roughness:.9}),-.145,1.56,frontZ-.01,false);
    square.rotation.z=.28; body.add(square);
    for(let i=0;i<2;i++){ const b=new THREE.Mesh(new THREE.SphereGeometry(.024,10,8),M.black);
      b.position.set(.1,1.24-i*.15,frontZ); body.add(b); }
  } else if(o.outfit==='varsity'){
    const teeM=new THREE.MeshStandardMaterial({map:fabricTex('#f0eee8','#d8d4cc','knit'),roughness:.9});
    body.add(box(.2,.5,.03,teeM,0,1.4,frontZ-.015,false));
    for(const sx of [-1,1]){
      const panel=box(.13,.56,.028,topM,sx*.155,1.38,frontZ,false);
      panel.rotation.z=sx*-.1; body.add(panel);
    }
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.105,.032,10,24),
      new THREE.MeshStandardMaterial({map:stripeTex('#1e6b3a','#f0eee8'),roughness:.85}));
    collar.position.set(0,1.68,.01); collar.rotation.x=Math.PI/2-.15; body.add(collar);
    const hem=cyl(.2,.19,.09,new THREE.MeshStandardMaterial({map:stripeTex('#1e6b3a','#f0eee8'),roughness:.85}),0,1.1,0,20);
    hem.scale.set(1.06,1,.72); body.add(hem);
    const patch=textPlane(.17,.2,(g,w,h)=>{ g.clearRect(0,0,w,h);
      g.font='900 150px Georgia,serif'; g.textAlign='center'; g.textBaseline='middle';
      g.lineWidth=14; g.strokeStyle='#f0eee8'; g.strokeText('L',w/2,h/2);
      g.fillStyle='#e8c84a'; g.fillText('L',w/2,h/2); });
    patch.position.set(-.16,1.46,frontZ+.012); body.add(patch);
  } else if(o.outfit==='denim'){
    const teeM=new THREE.MeshStandardMaterial({map:fabricTex('#e6e2d8','#c9c2b2','knit'),roughness:.92});
    body.add(box(.18,.48,.03,teeM,0,1.4,frontZ-.015,false));
    const shearM=new THREE.MeshStandardMaterial({color:0xe8dcc2,roughness:1,bumpMap:velvetTex,bumpScale:1.6});
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.13,.055,12,26),shearM);
    collar.position.set(0,1.67,0); collar.rotation.x=Math.PI/2-.2; collar.castShadow=true; body.add(collar);
    for(const sx of [-1,1]){
      const panel=box(.12,.54,.03,topM,sx*.145,1.38,frontZ,false);
      panel.rotation.z=sx*-.08; body.add(panel);
      body.add(box(.045,.5,.035,shearM,sx*.085,1.4,frontZ+.004,false));
      body.add(box(.1,.1,.025,topM,sx*.17,1.52,frontZ-.02,false));
    }
    for(let i=0;i<4;i++){ const b=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),detailMats.brass);
      b.position.set(.095,1.56-i*.14,frontZ+.01); body.add(b); }
  } else {
    if(o.tie) body.add(box(.065,.34,.025,new THREE.MeshStandardMaterial({color:o.tie,roughness:.7}),0,1.42,frontZ,false));
    if(o.necklace){ const n=new THREE.Mesh(new THREE.TorusGeometry(.1,.013,8,24),M.goldBright);
      n.position.set(0,1.58,.13); n.rotation.x=.45; body.add(n); }
    for(const sx of [-1,1]){
      const collar=box(.09,.06,.025,topM,sx*.07,1.68,frontZ-.03,false);
      collar.rotation.z=sx*.45; body.add(collar);
    }
    for(let i=0;i<3;i++) body.add(box(.016,.016,.01,M.chrome,0,1.52-i*.13,frontZ+.004,false));
  }
  if(o.vest){ const vest=cyl(.225,.19,.44,new THREE.MeshStandardMaterial({color:0x1a2029,roughness:.62}),0,1.42,0,20);
    vest.scale.set(1.05,1,.7); body.add(vest);
    body.add(box(.3,.05,.02,new THREE.MeshStandardMaterial({color:0xc9ccd2,roughness:.5}),0,1.34,.152,false)); }
  if(o.badge) body.add(box(.07,.09,.024,M.goldBright,.115,1.54,.158,false));
  // neck + head with jaw, painted face, ears, nose, brow
  body.add(cyl(.052,.064,.1,skinM,0,1.695,0,14));
  const headGrp=new THREE.Group(); headGrp.position.set(0,1.845,0); body.add(headGrp);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.145,28,22),skinM);
  head.scale.set(.88,1.14,.95); head.castShadow=true; headGrp.add(head);
  const jaw=cyl(.085,.055,.13,skinM,0,-.115,.012,14); jaw.scale.set(1,1,.9); headGrp.add(jaw);
  const chin=new THREE.Mesh(new THREE.SphereGeometry(.052,14,10),skinM);
  chin.position.set(0,-.165,.035); chin.scale.set(1,.8,1); headGrp.add(chin);
  // curved face patch wrapped on the front of the skull: eyes sit at eye level,
  // no flat-plane misalignment and no dark mask band
  const face=new THREE.Mesh(
    new THREE.CylinderGeometry(.131,.124,.255,24,1,true,-.64,1.28),
    new THREE.MeshStandardMaterial({map:faceTexture(o.face||{}),transparent:true,roughness:.62,
      polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  face.position.set(0,.012,0); face.scale.set(.97,1,1.06); headGrp.add(face);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.02,.062,12),skinM);
  nose.position.set(0,-.032,.138); nose.rotation.x=Math.PI/2+.3; headGrp.add(nose);
  for(const sx of [-1,1]){
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.027,12,10),skinM);
    ear.position.set(sx*.121,-.012,-.004); ear.scale.set(.5,1,.75); headGrp.add(ear);
  }
  buildHair(headGrp,o,skinM);
  // arms with cuffs and fingered hands
  const shL=limb(sleeveM,.07,.32); shL.position.set(-.235,1.6,0); body.add(shL);
  const shR=limb(sleeveM,.07,.32); shR.position.set(.235,1.6,0); body.add(shR);
  const foreM=o.shortSleeve?skinM:sleeveM;
  const elL=limb(foreM,.056,.29); elL.position.y=-.32; shL.add(elL);
  const elR=limb(foreM,.056,.29); elR.position.y=-.32; shR.add(elR);
  const cuffM=new THREE.MeshStandardMaterial({color:o.cuff||0xe9eef2,roughness:.85});
  for(const el of [elL,elR]) el.add(cyl(.058,.062,.06,cuffM,0,-.26,0,14));
  const handL=buildHand(skinM,false); handL.position.y=-.3; elL.add(handL);
  const handR=buildHand(skinM,!!o.grip); handR.position.y=-.3; elR.add(handR);
  // legs with creases and shaped shoes
  const hipL=limb(botM,.098,.45); hipL.position.set(-.115,.94,0); body.add(hipL);
  const hipR=limb(botM,.098,.45); hipR.position.set(.115,.94,0); body.add(hipR);
  const kneeL=limb(o.bareLegs?skinM:botM,.072,.43); kneeL.position.y=-.45; hipL.add(kneeL);
  const kneeR=limb(o.bareLegs?skinM:botM,.072,.43); kneeR.position.y=-.45; hipR.add(kneeR);
  for(const hip of [hipL,hipR]) hip.add(box(.018,.4,.014,botM,0,-.22,.085,false));
  const shoeM=new THREE.MeshPhysicalMaterial({color:o.shoe,roughness:.32,clearcoat:.7,envMapIntensity:.9});
  for(const knee of [kneeL,kneeR]){
    knee.add(box(.115,.075,.27,shoeM,0,-.45,.055));
    const toe=new THREE.Mesh(new THREE.SphereGeometry(.062,14,10),shoeM);
    toe.position.set(0,-.455,.17); toe.scale.set(.92,.62,1); toe.castShadow=true; knee.add(toe);
    knee.add(box(.12,.03,.3,new THREE.MeshStandardMaterial({color:0x171310,roughness:.6}),0,-.5,.055,false));
  }
  grp.scale.setScalar(o.scale||1);
  return {grp,body,headGrp,shL,shR,elL,elR,handL,handR,hipL,hipR,kneeL,kneeR,skinM};
}
// three original protagonists in the poster's spirit (no copied likenesses)
const PROTAGONISTS=[
  {id:'suit',label:'The Professional',skin:0xdfae87,hair:0x2e2018,hairStyle:'slick',grip:true,
   face:{stern:true,older:true,stubble:true,eye:'#4a5a68',brow:'#241812'},
   outfit:'suit',topTex:fabricTex('#2b2e36','rgba(200,205,215,.5)','pinstripe'),
   bottomTex:fabricTex('#262932','rgba(200,205,215,.4)','pinstripe'),shoe:0x1c1512,belt:0x1c1410},
  {id:'varsity',label:'The Varsity',skin:0x7c4c30,hair:0x100c0a,hairStyle:'buzz',grip:true,
   face:{stern:true,eye:'#241812',brow:'#0d0a08'},
   outfit:'varsity',topTex:fabricTex('#1e6b3a','rgba(255,255,255,.12)','knit'),
   sleeveTex:fabricTex('#e3ddcc','rgba(30,107,58,.35)','knit'),cuff:0x1e6b3a,
   bottomTex:fabricTex('#2e3440','rgba(255,255,255,.14)','denim'),shoe:0xe8e6e1,belt:0x22242a},
  {id:'denim',label:'The Drifter',skin:0xd8a37c,hair:0x3a2a1c,hairStyle:'bald',grip:true,
   face:{stern:true,older:true,beard:true,eye:'#3a2c1c',brow:'#2a1c12'},
   outfit:'denim',topTex:fabricTex('#33506e','rgba(230,190,140,.35)','denim'),
   bottomTex:fabricTex('#2c3e55','rgba(230,190,140,.3)','denim'),shoe:0x3a2a1c,belt:0x3a2418},
];
const player=new THREE.Group(); scene.add(player);
const playerModels=PROTAGONISTS.map(p=>{
  const parts=buildPerson(p); scene.remove(parts.grp); player.add(parts.grp);
  parts.grp.visible=false; return parts;
});
let heroIndex=0;
let body,headGrp,shoulderL,shoulderR,elbowL,elbowR,handL,handR,hipL,hipR,kneeL,kneeR;
// big tan duffel bag slung over the left shoulder; bulges as loot is collected
const duffel=new THREE.Group(); duffel.position.set(-.27,.98,-.17); duffel.rotation.z=.14; duffel.rotation.y=.35;
const duffelMat=new THREE.MeshStandardMaterial({map:canvasBagTex,bumpMap:canvasBagTex,bumpScale:.8,roughness:.85,envMapIntensity:.45});
const duffelBody=cyl(.155,.155,.5,duffelMat,0,0,0,20); duffelBody.rotation.z=Math.PI/2-.25; duffel.add(duffelBody);
for(const ex of [-.24,.24]){ const cap=new THREE.Mesh(new THREE.SphereGeometry(.155,18,12),duffelMat);
  cap.position.set(ex*Math.cos(.25),-ex*Math.sin(.25)*-1,0); cap.scale.set(.55,1,1); duffel.add(cap); }
for(const bx of [-.13,.11]){ const strap=new THREE.Mesh(new THREE.TorusGeometry(.16,.022,8,24),
  new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.85}));
  strap.position.x=bx; strap.rotation.y=Math.PI/2-.25; duffel.add(strap); }
const shoulderStrap=box(.055,.95,.025,new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.85}),-.05,1.36,-.155,false);
shoulderStrap.rotation.z=.55;
function selectHero(i){
  heroIndex=i;
  playerModels.forEach((m,j)=>m.grp.visible=j===i);
  const m=playerModels[i];
  body=m.body; headGrp=m.headGrp; shoulderL=m.shL; shoulderR=m.shR;
  elbowL=m.elL; elbowR=m.elR; handL=m.handL; handR=m.handR;
  hipL=m.hipL; hipR=m.hipR; kneeL=m.kneeL; kneeR=m.kneeR;
  body.add(duffel,shoulderStrap);
  if(window.__weaponModels) for(const w of window.__weaponModels) handR.add(w);
  document.querySelectorAll('.charBtn').forEach((b,j)=>b.classList.toggle('selected',j===i));
  if(window.__realHeroSelect) window.__realHeroSelect(i);
}
selectHero(0);
document.querySelectorAll('.charBtn').forEach((b,i)=>b.addEventListener('click',()=>selectHero(i)));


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
  const m=w.build(); m.visible=false; m.scale.setScalar(1.18); handR.add(m); return m;
});
window.__weaponModels=weaponModels;

// muzzle flash sprite + light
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
  {role:'customer',x:-6.3,z:-.1,skin:0xe8b48c,hair:0x3a2415,hairStyle:'long',face:{makeup:true,eye:'#4a3420',brow:'#3a2415'},top:0xb8b2a6,bottom:0x3c4048,shoe:0x2a2a2e,bareLegs:true,necklace:true,line:'That necklace is gorgeous!'},
  {role:'customer',x:6.3,z:.4,skin:0x8a5a3c,hair:0x100c0a,hairStyle:'buzz',face:{stern:true,brow:'#0d0a08'},outfit:'varsity',topTex:fabricTex('#24507e','rgba(255,255,255,.12)','knit'),sleeveTex:fabricTex('#e3ddcc','rgba(36,80,126,.35)','knit'),cuff:0x24507e,bottom:0x33363d,shoe:0xe8e6e1,line:'How much for the watch?'},
  {role:'customer',x:-3.2,z:4.2,skin:0xf0c8a0,hair:0xb07a2e,hairStyle:'bun',face:{makeup:true,eye:'#3c5a4a',brow:'#7a5220'},top:0xd8d4cc,bottom:0x5e2432,shoe:0x4a3626,bareLegs:true,necklace:true,scale:.96,line:'Just browsing, thanks.'},
  {role:'customer',x:0,z:-2.4,skin:0xc98d64,hair:0x222222,hairStyle:'slick',face:{older:true,stubble:true,brow:'#1c1410'},outfit:'denim',topTex:fabricTex('#3c4a5a','rgba(230,190,140,.3)','denim'),bottom:0x2b2d33,shoe:0x1c1c20,line:'The blue busts are lovely.'},
  {role:'assistant',x:-2.5,z:-7.15,skin:0xe8b48c,hair:0x191210,hairStyle:'bob',face:{makeup:true,eye:'#2c2018',brow:'#191210'},top:0xe9e7e2,bottom:0x2e3036,shoe:0x14151c,bareLegs:true,line:'Welcome to Lumière.'},
  {role:'guard',x:3.2,z:6.4,skin:0x9a6a44,hair:0x100c0a,hairStyle:'cap',face:{stern:true,stubble:true,brow:'#14100c'},top:0x333a44,bottom:0x23262d,shoe:0x101014,vest:true,badge:true,scale:1.05,line:'Afternoon. Keep it calm.'},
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

// ---------- detail pass: character, NPC outfits, weapons, effects ----------
{ // duffel detail (suit/face/hands now in buildPerson)
  const zip=box(.46,.02,.04,detailMats.darkTrim,0,.15,0,false);
  zip.rotation.z=-.25; duffel.add(zip);
  duffel.add(box(.03,.07,.02,detailMats.brass,.19,.12,.03,false));
  const patch=textPlane(.2,.14,(g,w,h)=>{ g.fillStyle='#5e2432';g.fillRect(0,0,w,h);
    g.strokeStyle='#c9a86a';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);
    g.fillStyle='#f2f0ea';g.font='800 120px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('L',w/2,h/2+4); });
  patch.position.set(-.04,.01,.16); patch.rotation.z=-.25; duffel.add(patch);
  const endHandle=new THREE.Mesh(new THREE.TorusGeometry(.09,.02,8,18,Math.PI),
    new THREE.MeshStandardMaterial({color:0x6e4c2e,roughness:.85}));
  endHandle.position.set(.29,.04,0); endHandle.rotation.z=-Math.PI/2; duffel.add(endHandle);
  for(const sx of [-.19,.17]){
    const stitch=new THREE.Mesh(new THREE.TorusGeometry(.158,.007,6,28),
      new THREE.MeshStandardMaterial({color:0xe8dcc4,roughness:.9}));
    stitch.position.x=sx; stitch.rotation.y=Math.PI/2-.25; duffel.add(stitch);
  }
}
{ // weapon detail: trigger guards, serrations, sling, shell holder, sights
  const [pistol,rifle,shotgun]=weaponModels;
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.045,.011,8,18,Math.PI),M.gunMetal);
  guard.position.set(0,-.055,.02); guard.rotation.z=Math.PI; guard.rotation.y=Math.PI/2; pistol.add(guard);
  pistol.add(box(.014,.05,.02,M.black,0,-.045,.015,false));
  for(let i=0;i<5;i++) pistol.add(box(.06,.05,.012,M.black,0,.03,-.07+i*.028,false));
  for(let i=0;i<4;i++) pistol.add(box(.056,.018,.05,detailMats.darkTrim,0,-.06-i*.04,-.045-i*.012,false));
  pistol.add(box(.02,.045,.03,M.gunMetal,0,.055,-.115,false)); // hammer
  rifle.add(box(.02,.03,.09,M.black,.04,.05,-.02,false)); // charging handle / ejection port
  rifle.add(box(.05,.16,.06,M.black,0,-.11,.34,false)).children;
  rifle.children[rifle.children.length-1].rotation.x=.22; // foregrip
  const sling=new THREE.Mesh(new THREE.TorusGeometry(.3,.016,8,32),
    new THREE.MeshStandardMaterial({color:0x3a3d33,roughness:.95}));
  sling.position.set(0,-.16,.05); sling.scale.set(.5,1,1.5); sling.rotation.y=Math.PI/2; rifle.add(sling);
  for(let i=0;i<3;i++) rifle.add(box(.045,.02,.02,M.black,0,.045,.68+i*.03,false)); // muzzle brake slots
  const bead=new THREE.Mesh(new THREE.SphereGeometry(.016,10,8),detailMats.brass);
  bead.position.set(0,.095,.55); shotgun.add(bead);
  for(let i=0;i<5;i++){
    const shell=cyl(.02,.02,.07,detailMats.red,.045,-.02,-.16+i*.075,10);
    shell.rotation.x=Math.PI/2; shotgun.add(shell);
    const shellBase=cyl(.021,.021,.02,detailMats.brass,.045,-.02,-.19+i*.075,10);
    shellBase.rotation.x=Math.PI/2; shotgun.add(shellBase);
  }
  for(let i=0;i<6;i++) shotgun.add(box(.07,.012,.03,M.black,0,.085,.12+i*.07,false)); // heat shield slots
}
{ // NPC outfit detail: dresses, handbags, glasses, hats, briefcase, guard gear, name tag, hands, watches
  const addHandbag=(npc,col)=>{
    const bag=new THREE.Group(); bag.position.set(-.36,1.02,.02); npc.body.add(bag);
    bag.add(box(.3,.34,.13,new THREE.MeshStandardMaterial({color:col,roughness:.55,envMapIntensity:.7}),0,0,0));
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.11,.018,8,20,Math.PI),detailMats.brass);
    handle.position.y=.17; bag.add(handle);
    bag.add(box(.1,.05,.03,detailMats.brass,0,.1,.07,false));
  };
  const addGlasses=(npc)=>{
    for(const sx of [-1,1]){
      const lens=new THREE.Mesh(new THREE.TorusGeometry(.052,.009,8,22),detailMats.darkTrim);
      lens.position.set(sx*.062,.028,.152); npc.headGrp.add(lens);
      npc.headGrp.add(box(.02,.012,.15,detailMats.darkTrim,sx*.125,.05,.08,false));
    }
    npc.headGrp.add(box(.045,.012,.015,detailMats.darkTrim,0,.04,.155,false));
  };
  const addDress=(npc,col)=>{
    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.24,.44,.78,20,1,true),
      new THREE.MeshStandardMaterial({color:col,roughness:.85,side:THREE.DoubleSide}));
    skirt.position.y=.72; skirt.castShadow=true; npc.body.add(skirt);
    const hem=new THREE.Mesh(new THREE.TorusGeometry(.44,.02,8,28),
      new THREE.MeshStandardMaterial({color:0xe8e6e1,roughness:.8}));
    hem.rotation.x=Math.PI/2; hem.position.y=.34; npc.body.add(hem);
  };
  const addHeels=(npc,col)=>{
    for(const knee of [npc.kneeL,npc.kneeR]){
      knee.add(box(.11,.05,.24,new THREE.MeshPhysicalMaterial({color:col,roughness:.25,clearcoat:.8}),0,-.46,.05,false));
      knee.add(box(.05,.11,.05,new THREE.MeshStandardMaterial({color:col,roughness:.4}),0,-.5,-.06,false));
    }
  };
  npcs.forEach((npc,i)=>{
    // watch + blob shadow for everyone (fingered hands are built in)
    const watch=new THREE.Mesh(new THREE.TorusGeometry(.062,.016,8,20),
      i%2?M.chrome:detailMats.brass);
    watch.position.y=-.25; watch.rotation.x=Math.PI/2; npc.elL.add(watch);
    const blob=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),window.__blobMat);
    blob.rotation.x=-Math.PI/2; blob.position.y=.03; blob.renderOrder=1; npc.grp.add(blob);
    if(i===0){ addDress(npc,0x6e4453); addHandbag(npc,0x3a2c34); addHeels(npc,0x2b2d33);
      for(const sx of [-1,1]){ const earring=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),M.goldBright);
        earring.position.set(sx*.13,-.07,0); npc.headGrp.add(earring); } }
    if(i===1){ addGlasses(npc); }
    if(i===2){ addDress(npc,0x44586a); addHandbag(npc,0xe8e6e1); addHeels(npc,0x5e2432);
      const scarf2=new THREE.Mesh(new THREE.TorusGeometry(.13,.04,10,24),
        new THREE.MeshStandardMaterial({color:0xd8d4cc,roughness:.9}));
      scarf2.position.set(0,1.6,.02); scarf2.rotation.x=Math.PI/2-.2; npc.body.add(scarf2); }
    if(i===3){ addGlasses(npc);
      const brief=new THREE.Group(); brief.position.set(.38,.72,.02); npc.body.add(brief);
      brief.add(box(.46,.36,.13,new THREE.MeshStandardMaterial({color:0x3a2a20,roughness:.55,envMapIntensity:.6}),0,0,0));
      const bHandle=new THREE.Mesh(new THREE.TorusGeometry(.1,.018,8,20,Math.PI),detailMats.darkTrim);
      bHandle.position.y=.18; brief.add(bHandle);
      for(const lx of [-.15,.15]) brief.add(box(.07,.06,.03,detailMats.brass,lx,.1,.07,false)); }
    if(i===4){ // assistant: name tag, pen, lanyard, polishing cloth
      const tag=textPlane(.17,.07,(g,w,h)=>{ g.fillStyle='#f6f3ec';g.fillRect(0,0,w,h);
        g.fillStyle='#5e1f2e';g.font='800 74px system-ui';g.textAlign='center';g.textBaseline='middle';
        g.fillText('MAYA',w/2,h/2); });
      tag.position.set(.14,1.52,.165); npc.body.add(tag);
      npc.body.add(cyl(.013,.013,.13,new THREE.MeshStandardMaterial({color:0x2c4a7c,roughness:.4}),-.15,1.5,.16,8));
      const lanyard=new THREE.Mesh(new THREE.TorusGeometry(.12,.012,8,24),
        new THREE.MeshStandardMaterial({color:0x5e2432,roughness:.9}));
      lanyard.position.set(0,1.58,.1); lanyard.rotation.x=.5; npc.body.add(lanyard);
      npc.body.add(box(.09,.13,.02,detailMats.white,0,1.32,.18,false));
      const cloth=box(.17,.2,.03,detailMats.white,0,-.36,.04,false); npc.elR.add(cloth);
    }
    if(i===5){ // guard: radio, belt gear, torch, cuffs, earpiece
      const radio=new THREE.Group(); radio.position.set(-.15,1.5,.19); npc.body.add(radio);
      radio.add(box(.11,.17,.06,detailMats.darkTrim,0,0,0));
      radio.add(cyl(.008,.008,.3,detailMats.darkTrim,-.035,.22,0,6));
      radio.add(cyl(.025,.025,.035,detailMats.greyMetal,.03,.1,0,10));
      const rLed=new THREE.Mesh(new THREE.SphereGeometry(.016,8,8),
        new THREE.MeshStandardMaterial({color:0x2eff8a,emissive:0x2eff8a,emissiveIntensity:1.8}));
      rLed.position.set(.03,.05,.035); radio.add(rLed);
      npc.body.add(box(.46,.09,.31,new THREE.MeshStandardMaterial({color:0x14151c,roughness:.6}),0,1.04,0,false));
      for(const px of [-.17,.17]) npc.body.add(box(.13,.17,.08,detailMats.darkTrim,px,.94,.14,false));
      const torch=cyl(.035,.045,.17,detailMats.greyMetal,.24,.98,.1,12); npc.body.add(torch);
      const cuffs=new THREE.Mesh(new THREE.TorusGeometry(.06,.014,8,20),M.chrome);
      cuffs.position.set(-.26,.92,.08); npc.body.add(cuffs);
      const earpiece=new THREE.Mesh(new THREE.SphereGeometry(.028,10,8),detailMats.darkTrim);
      earpiece.position.set(.135,.02,.02); npc.headGrp.add(earpiece);
      npc.body.add(box(.2,.07,.03,detailMats.white,0,1.66,.14,false)); // collar
    }
  });
  const playerBlob=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.05),window.__blobMat);
  playerBlob.rotation.x=-Math.PI/2; playerBlob.position.y=.03; playerBlob.renderOrder=1; player.add(playerBlob);
  // customer phone for idle phone-check animation
  const phoneProp=box(.09,.17,.02,detailMats.darkTrim,0,-.38,.05,false);
  const phoneGlow=new THREE.Mesh(new THREE.PlaneGeometry(.075,.15),
    new THREE.MeshStandardMaterial({color:0x10202c,emissive:0x9fd8ff,emissiveIntensity:1.1}));
  phoneGlow.position.set(0,-.38,.065); npcs[0].elR.add(phoneProp,phoneGlow);
  npcs[0].phoneProp=phoneProp; npcs[0].phoneGlow=phoneGlow;
  phoneProp.visible=false; phoneGlow.visible=false;
}

// ---------- real rigged 3D human models (glTF) ----------
// Models: Polyfork Hotel Casino / city kits (CC BY 4.0, commercial use OK):
// clothed low-poly people with faces, hair and Idle/Walk/Run clips, chosen
// and screenshot-verified headlessly. Xbot/Michelle/Soldier were rejected
// visually (faceless mannequin / cartoon dancer / armour).
// The primitive people above remain only as an offline/CDN fallback.
const MODEL_URLS={
  pitboss:'https://polyfork.dev/cdn/pit-boss-234a94.glb',
  student:'https://polyfork.dev/cdn/student-in-a-hoodie-7c8223.glb',
  director:'https://polyfork.dev/cdn/young-director-c936f9.glb',
  highroller:'https://polyfork.dev/cdn/high-roller-9d0aa1.glb',
  manwalking:'https://polyfork.dev/cdn/man-walking-base.glb',
  pokerpro:'https://polyfork.dev/cdn/poker-pro-da0258.glb',
  clerk:'https://polyfork.dev/cdn/front-desk-clerk-99f0c2.glb',
  security:'https://polyfork.dev/cdn/casino-security-officer-adca27.glb',
};
let realReady=false, realFailed=false;
let playerReal=[], npcReal=[];
const _v1=V3(),_v2=V3(),_v3=V3(),_q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion();
function findBone(root,name){
  let found=null;
  root.traverse(o=>{ if(!found&&o.isBone&&o.name.replace(/[^a-zA-Z]/g,'').endsWith(name)) found=o; });
  return found;
}
// Paint clothing zones onto the Xbot surface by bind-pose position, so the
// realistic body wears a suit / varsity / denim outfit with skin head+hands.
function paintOutfit(geo,o){
  const g=geo.clone(), pos=g.attributes.position, n=pos.count;
  const col=new Float32Array(n*3), c=new THREE.Color();
  const skin=new THREE.Color(o.skin), top=new THREE.Color(o.top), sleeve=new THREE.Color(o.sleeve??o.top),
        shirt=new THREE.Color(o.shirt??o.top), bottom=new THREE.Color(o.bottom),
        shoe=new THREE.Color(o.shoe), hair=new THREE.Color(o.hair);
  for(let i=0;i<n;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), ax=Math.abs(x);
    if(y<.115) c.copy(shoe);
    else if(y<.99) c.copy(bottom);
    else if(ax>.66&&y>1.3&&y<1.58) c.copy(skin);                    // hands
    else if(ax>.2&&y>1.3&&y<1.58) c.copy(sleeve);                   // arms
    else if(y>=1.52){                                                // head + neck
      c.copy(skin);
      if(y>1.695&&z<.035) c.copy(hair);                              // hair zone
      if(o.beard&&y<1.635&&z>.03&&ax<.075) c.copy(hair);             // beard zone
    }
    else if(ax<.062&&z>.045&&y>1.1) c.copy(shirt);                   // shirt front
    else c.copy(top);
    const v=.94+((i*2654435761)%100)/100*.1;                         // fabric variation
    col[i*3]=c.r*v; col[i*3+1]=c.g*v; col[i*3+2]=c.b*v;
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  return g;
}
function headProps(bone,o){
  // props ride the head bone; bone space is centimetres, so scale x100
  const grp=new THREE.Group(); grp.scale.setScalar(100); bone.add(grp);
  const hairM=new THREE.MeshStandardMaterial({color:o.hair,roughness:.85});
  if(o.hairStyle==='slick'||o.hairStyle==='bun'||o.hairStyle==='long'){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.118,24,16,0,Math.PI*2,0,Math.PI*.55),hairM);
    cap.scale.set(.92,1.05,1); cap.position.set(0,.105,-.018); cap.rotation.x=-.22;
    cap.castShadow=true; grp.add(cap);
  } else if(o.hairStyle==='buzz'){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.112,24,16,0,Math.PI*2,0,Math.PI*.62),hairM);
    cap.scale.set(.92,1.02,1); cap.position.set(0,.098,-.012); grp.add(cap);
  }
  if(o.beard){
    const beard=new THREE.Mesh(new THREE.SphereGeometry(.085,18,12),hairM);
    beard.scale.set(.95,.85,.8); beard.position.set(0,-.015,.045); grp.add(beard);
  }
  // eyes + brows on the smooth realistic head
  const eyeM=new THREE.MeshStandardMaterial({color:0x1a120c,roughness:.25});
  for(const sx of [-1,1]){
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.0115,12,10),eyeM);
    eye.position.set(sx*.033,.088,.102); grp.add(eye);
    const brow=box(.038,.008,.01,hairM,sx*.034,.112,.1,false);
    brow.rotation.z=sx*-.18; grp.add(brow);
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.02,10,8),
      new THREE.MeshStandardMaterial({color:o.skin,roughness:.6}));
    ear.scale.set(.45,1,.7); ear.position.set(sx*.093,.075,-.005); grp.add(ear);
  }
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.016,.05,10),
    new THREE.MeshStandardMaterial({color:o.skin,roughness:.6}));
  nose.position.set(0,.055,.112); nose.rotation.x=Math.PI/2+.25; grp.add(nose);
  return grp;
}
function makeRealChar(gltf,clips,o){
  const root=SkeletonUtils.clone(gltf.scene);
  const wrap=new THREE.Group(); wrap.add(root);
  wrap.scale.setScalar(o.scale||1);
  root.traverse(m=>{
    if(!m.isMesh) return;
    m.frustumCulled=false; m.castShadow=true; m.receiveShadow=false;
    if(/joints/i.test(m.name)){ m.visible=false; return; }        // robot joint spheres
    if(o.hide&&o.hide.some(h=>m.name.includes(h))){ m.visible=false; return; } // held props (megaphone, coffee)
    if(o.greenTop&&m.geometry.attributes.color){
      // recolour the white hoodie torso/sleeves green, keep skin/shoes
      const g=m.geometry.clone(), p=g.attributes.position, c=g.attributes.color;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        if(y>.95&&y<1.52&&c.getX(i)>.72&&c.getY(i)>.72&&c.getZ(i)>.72)
          c.setXYZ(i,.10,.42,.22);
      }
      m.geometry=g;
    }
    if(m.material&&!o.paint){ m.material=m.material.clone();
      if('envMapIntensity' in m.material) m.material.envMapIntensity=.85;
      if('roughness' in m.material) m.material.roughness=clamp(m.material.roughness||.7,.38,.85);
      if(m.material.map&&!m.material.bumpMap){ m.material.bumpMap=m.material.map; m.material.bumpScale=.35; }
      if(m.material.map) m.material.map.anisotropy=renderer.capabilities.getMaxAnisotropy();
      if(o.burgundySuit&&m.geometry.attributes.color){
        // reference look: burgundy patterned suit. Vertex colours: dark suit
        // cloth -> deep burgundy with subtle motif variation; keep shirt/tie/skin.
        const g=m.geometry.clone(), c=g.attributes.color, pp=g.attributes.position;
        for(let i=0;i<c.count;i++){
          const r=c.getX(i),gg=c.getY(i),b=c.getZ(i), y=pp.getY(i);
          const lum=(r+gg+b)/3;
          if(lum<.34&&y<1.62){ const motif=((i*2654435761)%97)/97;
            c.setXYZ(i,.045+motif*.016,.006+motif*.004,.015+motif*.007); }
        }
        m.geometry=g;
      }
      if(m.material.color&&!o.burgundySuit) m.material.color.setRGB(.8,.8,.85); }
    if(o.paint){ m.geometry=paintOutfit(m.geometry,o.paint);
      m.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,envMapIntensity:.55}); }
    else if(o.tint){ m.material=m.material.clone(); m.material.color=new THREE.Color(o.tint);
      m.material.roughness=.68; }
  });
  const bones={};
  for(const bn of ['Hips','Spine','Spine2','Neck','Head','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot'])
    bones[bn]=findBone(root,bn);
  if(o.headProps&&bones.Head) headProps(bones.Head,o.headProps);
  // retargeted clips address .bones[...] so their mixer must root at the skinned mesh
  let mixerRoot=root;
  if(o.mixerMesh) root.traverse(m=>{ if(m.isSkinnedMesh&&mixerRoot===root) mixerRoot=m; });
  const mixer=new THREE.AnimationMixer(mixerRoot);
  const actions={};
  for(const clip of clips){
    const key=clip.name.toLowerCase();
    const a=mixer.clipAction(clip); a.enabled=true; a.setEffectiveWeight(0); a.play();
    actions[key]=a;
  }
  const idle=actions.idle||Object.values(actions)[0];
  if(idle) idle.setEffectiveWeight(1);
  return {wrap,root,mixer,actions,bones,current:'idle',speed:0,crouch:0,hands:0,procedural:!!o.procedural};
}
function fadeTo(ch,name,rate=1){
  const next=ch.actions[name]||ch.actions.idle;
  if(!next) return;
  next.timeScale=rate;
  if(ch.current===name) return;
  const prev=ch.actions[ch.current];
  next.reset(); next.setEffectiveWeight(1); next.fadeIn(.28); next.play();
  if(prev&&prev!==next) prev.fadeOut(.28);
  ch.current=name;
}
// Rotate a bone so its child direction points along a world direction.
// Works regardless of Mixamo local-axis conventions.
function aimBone(bone,child,dirWorld,weight){
  if(!bone||!child||weight<=0) return;
  bone.updateWorldMatrix(true,false); child.updateWorldMatrix(true,false);
  bone.getWorldPosition(_v1); child.getWorldPosition(_v2);
  _v3.subVectors(_v2,_v1).normalize();
  _q1.setFromUnitVectors(_v3,dirWorld.clone().normalize());
  _q2.identity().slerp(_q1,clamp(weight,0,1));
  bone.getWorldQuaternion(_q3);
  _q3.premultiply(_q2);
  bone.parent.getWorldQuaternion(_q1).invert();
  bone.quaternion.copy(_q1.multiply(_q3));
}
const PLAYER_MODELS=[
  {model:'pitboss',scale:1.0,burgundySuit:true},                 // burgundy suit like reference, gold tie
  {model:'student',scale:1.0,greenTop:true,hide:['attach-lefthand','attach-righthand']}, // green hoodie
  {model:'director',scale:.97,hide:['mesh_8']},                  // denim jacket, beard, no megaphone
];
const NPC_REAL=[
  {model:'highroller',scale:.98},                                // customer, emerald gown
  {model:'manwalking',scale:.99},                                // customer, jacket + jeans
  {model:'pokerpro',scale:.98},                                  // customer, hoodie + cap
  {model:'director',scale:.96,hide:['mesh_8']},                  // customer, denim + beard
  {model:'clerk',scale:.98},                                     // assistant, blazer + skirt
  {model:'security',scale:1.0},                                  // guard, black suit + badge
];
async function loadRealCharacters(){
  const manager=new THREE.LoadingManager();
  const note=$('loadNote'), btn=$('btnStart');
  manager.onProgress=(url,loaded,total)=>{
    const pct=Math.round(loaded/total*100);
    btn.textContent='Loading real 3D characters... '+pct+'%';
    note.textContent='Downloading clothed 3D people ('+loaded+' of '+total+'). One time, then cached.';
  };
  const loader=new GLTFLoader(manager);
  const names=[...new Set([...PLAYER_MODELS,...NPC_REAL].map(o=>o.model))];
  const loaded={};
  await Promise.all(names.map(async n=>{ loaded[n]=await loader.loadAsync(MODEL_URLS[n]); }));
  playerReal=PLAYER_MODELS.map((o,i)=>{
    const g=loaded[o.model];
    const ch=makeRealChar(g,g.animations,o);
    ch.wrap.visible=i===heroIndex;
    player.add(ch.wrap);
    return ch;
  });
  npcReal=NPC_REAL.map((o,i)=>{
    const g=loaded[o.model];
    const ch=makeRealChar(g,g.animations,o);
    npcs[i].body.visible=false;                 // hide primitive person, keep bubble + blob
    npcs[i].grp.add(ch.wrap);
    return ch;
  });
  playerModels.forEach(m=>m.grp.visible=false);
  // duffel + weapons become world-placed props following the rigged bones
  duffel.scale.setScalar(.78);
  player.add(duffel,shoulderStrap);
  for(const w of weaponModels) scene.add(w);
  realReady=true;
  note.textContent='Real 3D characters loaded.';
  btn.disabled=false; btn.textContent='Start the job';
}
window.__realHeroSelect=i=>{
  if(!realReady) return;
  playerModels.forEach(m=>m.grp.visible=false);
  playerReal.forEach((ch,j)=>ch.wrap.visible=j===i);
};
const realLoadPromise=Promise.race([
  loadRealCharacters(),
  new Promise((_,rej)=>setTimeout(()=>rej(new Error('model load timeout')),90000)),
]).catch(err=>{
  realFailed=true;
  console.warn('Real character models unavailable, using fallback people.',err);
  const note=$('loadNote'), btn=$('btnStart');
  note.textContent='Character models could not load, using the built-in characters.';
  btn.disabled=false; btn.textContent='Start the job';
  playerReal.forEach(ch=>ch.wrap.visible=false);
  npcReal.forEach(ch=>ch.wrap.visible=false);
  npcs.forEach(n=>n.body.visible=true);
  duffel.position.set(-.27,.98,-.17); duffel.rotation.set(0,.35,.14);
  selectHero(heroIndex);
});

function poseProcedural(ch,npc,t){
  const f=V3(Math.sin(npc.facing),0,Math.cos(npc.facing));
  const side=V3(Math.cos(npc.facing),0,-Math.sin(npc.facing)); // character left
  const down=V3(0,-1,0);
  const swing=clamp(npc.speedNow/3,0,1)*.55, ph=npc.walkPhase, cr=npc.crouch;
  const dir=(ang,out=0)=>down.clone().addScaledVector(f,Math.sin(ang)).addScaledVector(side,out).normalize();
  const b=ch.bones;
  aimBone(b.LeftUpLeg,b.LeftLeg,dir(Math.sin(ph)*swing+cr*1.15),1);
  aimBone(b.RightUpLeg,b.RightLeg,dir(Math.sin(ph+Math.PI)*swing+cr*1.15),1);
  aimBone(b.LeftLeg,b.LeftFoot,dir(Math.sin(ph)*swing-Math.max(0,-Math.cos(ph))*swing*.8-cr*1.5),1);
  aimBone(b.RightLeg,b.RightFoot,dir(Math.sin(ph+Math.PI)*swing-Math.max(0,Math.cos(ph))*swing*.8-cr*1.5),1);
  const sway=Math.sin(t*1.4+npc.seed)*.04;
  aimBone(b.LeftArm,b.LeftForeArm,dir(Math.sin(ph+Math.PI)*swing*.7+sway,.16),1);
  aimBone(b.RightArm,b.RightForeArm,dir(Math.sin(ph)*swing*.7-sway,-.16),1);
  aimBone(b.LeftForeArm,b.LeftHand,dir(Math.sin(ph+Math.PI)*swing*.7+.3,.1),1);
  aimBone(b.RightForeArm,b.RightHand,dir(Math.sin(ph)*swing*.7+.3,-.1),1);
}
function updateRealCharacters(dt,t,aimingPose,moving){
  if(!realReady) return;
  const fwd=V3(Math.sin(playerState.facing),0,Math.cos(playerState.facing));
  // player
  const pc=playerReal[heroIndex];
  if(pc){
    if(aimingPose) fadeTo(pc,'idle',1);
    else if(moving>2.7) fadeTo(pc,'run',moving/4.6);
    else if(moving>.35) fadeTo(pc,'walk',.7+moving/4.6);
    else fadeTo(pc,'idle',1);
    pc.mixer.update(dt);
    if(aimingPose){
      aimBone(pc.bones.RightArm,pc.bones.RightForeArm,fwd,.92);
      aimBone(pc.bones.RightForeArm,pc.bones.RightHand,fwd,.92);
      if(state.weapon>0||state.mode==='menu'){
        aimBone(pc.bones.LeftArm,pc.bones.LeftForeArm,fwd.clone().add(V3(0,-.18,0)),.8);
        aimBone(pc.bones.LeftForeArm,pc.bones.LeftHand,fwd,.8);
      }
    }
    pc.wrap.position.y=0; pc.wrap.rotation.x=0;
    // weapon follows the real right hand
    const hand=pc.bones.RightHand;
    if(hand){
      hand.updateWorldMatrix(true,false);
      hand.getWorldPosition(_v1);
      for(const w of weaponModels){
        w.position.copy(_v1).addScaledVector(fwd,.03); w.position.y-=.015;
        w.rotation.order='YXZ';
        w.rotation.y=playerState.facing;
        w.rotation.x=aimingPose?clamp((camPitch-.3)*.75,-.15,.75)+playerState.recoil*.22:.95;
        w.rotation.z=0;
      }
    }
    // duffel rides the spine, behind the left hip
    const spine=pc.bones.Spine2||pc.bones.Spine;
    if(spine){
      spine.updateWorldMatrix(true,false);
      spine.getWorldPosition(_v1);
      duffel.position.copy(player.worldToLocal(_v1.clone()));
      duffel.position.x+=.2; duffel.position.y-=.42; duffel.position.z-=.24;
      duffel.rotation.set(Math.sin(t*2.2)*.05*(1+moving*.2),0,.14+Math.sin(t*1.8)*.04);
      shoulderStrap.position.copy(duffel.position).add(V3(0,.42,0));
      shoulderStrap.rotation.set(0,duffel.rotation.y,.55);
    }
  }
  // NPCs
  for(let i=0;i<npcs.length;i++){
    const npc=npcs[i], ch=npcReal[i];
    if(!ch) continue;
    ch.crouch=npc.crouch; ch.hands=npc.hands;
    if(ch.procedural) poseProcedural(ch,npc,t);
    else{
      if(npc.crouch>.45) fadeTo(ch,'idle',1);
      else if(npc.speedNow>2.2) fadeTo(ch,'run',npc.speedNow/3.4);
      else if(npc.speedNow>.2) fadeTo(ch,'walk',.65+npc.speedNow/2.2);
      else fadeTo(ch,'idle',1);
      ch.mixer.update(dt);
    }
    ch.wrap.position.y=-npc.crouch*.36;
    ch.wrap.rotation.x=npc.crouch*.3;
    const up=V3(0,1,0);
    if(npc.hands>.03){
      const side=V3(Math.cos(npc.facing),0,-Math.sin(npc.facing));
      aimBone(ch.bones.LeftArm,ch.bones.LeftForeArm,up.clone().addScaledVector(side,-.45),npc.hands);
      aimBone(ch.bones.RightArm,ch.bones.RightForeArm,up.clone().addScaledVector(side,.45),npc.hands);
      aimBone(ch.bones.LeftForeArm,ch.bones.LeftHand,up,npc.hands);
      aimBone(ch.bones.RightForeArm,ch.bones.RightHand,up,npc.hands);
    } else if(!state.alarm&&i===4){ // assistant polishing
      const f=V3(Math.sin(npc.facing),0,Math.cos(npc.facing));
      aimBone(ch.bones.RightArm,ch.bones.RightForeArm,
        f.clone().add(V3(Math.sin(t*2.6)*.25,-.55,0)),.75);
    } else if(!state.alarm&&i===5&&(t%13)>10.5){ // guard radio check
      aimBone(ch.bones.LeftArm,ch.bones.LeftForeArm,V3(0,-.4,0).add(
        V3(Math.sin(npc.facing),0,Math.cos(npc.facing)).multiplyScalar(.6)),.8);
      aimBone(ch.bones.LeftForeArm,ch.bones.LeftHand,up,.85);
    } else if(!state.alarm&&i===0&&npc.speedNow===0&&(t%17)>11){ // phone check
      const f=V3(Math.sin(npc.facing),0,Math.cos(npc.facing));
      aimBone(ch.bones.RightArm,ch.bones.RightForeArm,f.clone().add(V3(0,-.5,0)),.8);
      aimBone(ch.bones.RightForeArm,ch.bones.RightHand,up,.8);
    }
  }
}

// persistent glass shards + bullet holes (instanced pools)
const SHARD_MAX=260, HOLE_MAX=140;
const shardMesh=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.055),
  new THREE.MeshPhysicalMaterial({color:0xcfeef5,transparent:true,opacity:.75,roughness:.08,envMapIntensity:2}),SHARD_MAX);
const holeMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(.045,14),
  new THREE.MeshBasicMaterial({color:0x14151a,transparent:true,opacity:.85,depthWrite:false}),HOLE_MAX);
shardMesh.frustumCulled=false; holeMesh.frustumCulled=false; holeMesh.renderOrder=2;
scene.add(shardMesh,holeMesh);
let shardCursor=0, holeCursor=0;
const dummyObj=new THREE.Object3D();
function clearDecals(){
  dummyObj.position.set(0,-50,0); dummyObj.scale.setScalar(.001); dummyObj.rotation.set(0,0,0);
  dummyObj.updateMatrix();
  for(let i=0;i<SHARD_MAX;i++) shardMesh.setMatrixAt(i,dummyObj.matrix);
  for(let i=0;i<HOLE_MAX;i++) holeMesh.setMatrixAt(i,dummyObj.matrix);
  shardMesh.instanceMatrix.needsUpdate=true; holeMesh.instanceMatrix.needsUpdate=true;
  shardCursor=0; holeCursor=0;
}
clearDecals();
function spawnShards(x,z,count=34){
  for(let n=0;n<count;n++){
    const i=shardCursor; shardCursor=(shardCursor+1)%SHARD_MAX;
    const a=rand(0,Math.PI*2), r=rand(.25,1.5);
    dummyObj.position.set(x+Math.cos(a)*r,.035,z+Math.sin(a)*r*.8);
    dummyObj.rotation.set(rand(0,3),rand(0,3),rand(0,3));
    dummyObj.scale.set(rand(.6,1.7),rand(.25,.6),rand(.6,1.7));
    dummyObj.updateMatrix(); shardMesh.setMatrixAt(i,dummyObj.matrix);
  }
  shardMesh.instanceMatrix.needsUpdate=true;
}
function spawnHole(point){
  const i=holeCursor; holeCursor=(holeCursor+1)%HOLE_MAX;
  dummyObj.position.copy(point);
  dummyObj.lookAt(camera.position);
  dummyObj.scale.setScalar(rand(.7,1.5));
  dummyObj.updateMatrix(); holeMesh.setMatrixAt(i,dummyObj.matrix);
  holeMesh.instanceMatrix.needsUpdate=true;
}
function lootPopup(text){
  const wrap=$('lootPopups'); if(!wrap) return;
  const el=document.createElement('div');
  el.className='lootPopup'; el.textContent=text;
  el.style.left=(46+Math.random()*10)+'%';
  wrap.appendChild(el);
  setTimeout(()=>el.remove(),1900);
}
// HUD detail helpers (cached DOM writes)
const WEAPON_ICONS=[
  '<svg viewBox="0 0 64 28"><path d="M4 8h38l4 5H24l3 11h-9l-4-11H6z" fill="currentColor"/><rect x="44" y="10" width="14" height="4" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 64 28"><path d="M2 12h14l4-5h18l3 5h21v4H38l-2 8h-7l1-8H16l-3 6H7l2-6H2z" fill="currentColor"/><rect x="24" y="3" width="12" height="4" fill="currentColor"/></svg>',
  '<svg viewBox="0 0 64 28"><path d="M2 10h10l6 3h42v5H26l-3 7h-8l2-7H8l-6-3z" fill="currentColor"/><rect x="34" y="15" width="14" height="5" fill="currentColor"/></svg>',
];
const hudCache={weapon:-1,ammo:-1,loot:-1,sec:-1,stars:-1,smashed:-1,pips:'',check:''};
function updateHUDDetail(){
  if(hudCache.weapon!==state.weapon){
    hudCache.weapon=state.weapon;
    $('weaponIcon').innerHTML=WEAPON_ICONS[state.weapon];
  }
  const ammo=state.ammo[state.weapon];
  const pipKey=state.weapon+':'+ammo;
  if(hudCache.pips!==pipKey){
    hudCache.pips=pipKey; hudCache.ammo=ammo;
    const mag=WEAPONS[state.weapon].mag;
    let pips='';
    for(let i=0;i<mag;i++) pips+=`<span class="pip${i<ammo?' on':''}"></span>`;
    $('ammoPips').innerHTML=pips;
  }
  if(hudCache.loot!==state.loot){
    hudCache.loot=state.loot;
    $('bagFill').style.width=clamp(state.loot/GOAL*100,0,100)+'%';
    $('bagLabel').textContent='DUFFEL '+money(state.loot)+' / '+money(GOAL);
  }
  const sec=Math.ceil(state.timeLeft);
  if(hudCache.sec!==sec){
    hudCache.sec=sec;
    $('timerFill').style.width=clamp(state.timeLeft/TIME_LIMIT*100,0,100)+'%';
    $('timerFill').classList.toggle('low',state.timeLeft<=20);
  }
  const checkKey=state.casesSmashed+':'+state.loot;
  if(hudCache.check!==checkKey){
    hudCache.check=checkKey; hudCache.smashed=state.casesSmashed;
    $('checkSmash').classList.toggle('done',state.casesSmashed>0);
    $('checkSmash').textContent=(state.casesSmashed>0?'✓ ':'○ ')+'Smash cases ('+state.casesSmashed+')';
    $('checkLoot').classList.toggle('done',state.loot>=GOAL);
    $('checkLoot').textContent=(state.loot>=GOAL?'✓ ':'○ ')+'Grab '+money(GOAL);
    $('checkEscape').classList.toggle('done',state.loot>=GOAL);
    $('checkEscape').textContent=(state.loot>=GOAL?'› ':'○ ')+'Escape out the exit';
  }
}
// per-frame detail animation
function updateDetails(dt,t){
  for(const cam of securityCams){
    cam.grp.rotation.y=cam.baseYaw+Math.sin(t*.45+cam.seed)*.38;
    cam.ledMat.emissiveIntensity=(Math.sin(t*4+cam.seed*3)>0)?2.6:.15;
  }
  if(clockHands){
    const now=new Date();
    const s=now.getSeconds()+now.getMilliseconds()/1000;
    const m=now.getMinutes()+s/60, h=(now.getHours()%12)+m/60;
    clockHands.s.rotation.z=-s/60*Math.PI*2;
    clockHands.m.rotation.z=-m/60*Math.PI*2;
    clockHands.h.rotation.z=-h/12*Math.PI*2;
  }
  if(dustPoints&&detailUltra.visible){
    const pos=dustPoints.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      pos.array[i*3]=dustBase[i*3]+Math.sin(t*.22+i*1.7)*.35;
      pos.array[i*3+1]=dustBase[i*3+1]+Math.sin(t*.16+i*2.3)*.22;
      pos.array[i*3+2]=dustBase[i*3+2]+Math.cos(t*.19+i)*.3;
    }
    pos.needsUpdate=true;
  }
  if(passingCar){
    passingCar.position.x+=dt*7.5;
    if(passingCar.position.x>30) passingCar.position.x=-30;
    for(const w of passingWheels) w.rotation.z-=dt*7.5/.34;
  }
  if(turntableGem){ turntableGem.rotation.y+=dt*.9;
    turntableGem.position.y=1.62+Math.sin(t*1.8)*.03; }
  if(cctvTex&&Math.random()<dt*2) cctvTex.offset.set(rand(-.01,.01),rand(-.01,.01));
  const strobeOn=state.alarm&&state.mode==='playing'&&Math.sin(t*7)>0;
  for(const sm of strobeMats) sm.emissiveIntensity=strobeOn?3.2:.25;
  // NPC idle extras (applied after updateNPCs pose)
  if(state.mode!=='ended'){
    const c0=npcs[0];
    const phoneTime=!state.alarm&&c0.speedNow===0&&(t%17)>11;
    if(c0.phoneProp){ c0.phoneProp.visible=phoneTime; c0.phoneGlow.visible=phoneTime; }
    if(phoneTime){ c0.shR.rotation.x=-.85; c0.elR.rotation.x=-.75; c0.headGrp.rotation.x=.38; }
    const assistant=npcs[4];
    if(!state.alarm){ // polishing the counter glass in small circles
      assistant.shR.rotation.x=-.95+Math.sin(t*2.6)*.14;
      assistant.shR.rotation.z=-.14+Math.cos(t*2.6)*.2;
      assistant.elR.rotation.x=-.35;
    }
    const guard=npcs[5];
    if(!state.alarm&&(t%13)>10.5){ // radio check
      guard.shL.rotation.x=-1.15; guard.elL.rotation.x=-1.5; guard.headGrp.rotation.x=.18;
    }
  }
}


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
  c.rot.set(rand(-9,9),rand(-9,9),rand(-9,9)); c.life=16;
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
let camYaw=0, camPitch=.33, camDist=5.5;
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
  $('reloadHint').textContent=state.reloading>0?'Reloading...':(state.ammo[state.weapon]===0?(IS_TOUCH?'Tap RELOAD':'Press R / RELOAD'):(IS_TOUCH?'':'R to reload'));
  $('objectiveFill').style.width=clamp(state.loot/GOAL*100,0,100)+'%';
  $('objectiveText').textContent = state.loot>=GOAL
    ? 'Enough loot. Escape through the glowing exit door'
    : `Smash cases and grab ${money(GOAL-state.loot)} more`;
  updateHUDDetail();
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
  playerState.pos.set(0,0,4.1); playerState.vel.set(0,0,0); playerState.facing=Math.PI;
  camYaw=0; camPitch=.33;
  for(const c of cases){
    c.hp=2; c.shattered=false; c.collected=false;
    c.glass.visible=true; c.glass.material=M.glass;
    c.items.visible=true; c.items.position.y=0;
    c.items.children.forEach(it=>{ it.visible=true; });
  }
  stopAlarm();
  alarmLights.forEach(l=>l.intensity=0);
  resetNPCs();
  clearDecals();
  Object.assign(hudCache,{weapon:-1,ammo:-1,loot:-1,sec:-1,smashed:-1,pips:'',check:''});
  setWeapon(0); updateHUD();
}
function startGame(){
  ensureAudio(); resetGame();
  state.mode='playing';
  $('menu').classList.add('hidden'); $('overlay').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('crosshair').classList.remove('hidden');
  toast('Smash the cases. Grab '+money(GOAL)+'.',1.6);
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
    spawnShards(c.x,c.z,42);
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
      else if(!c){ burst(end,0xffcf8a,9,1.3,.45,-5,1.6); spawnHole(end); }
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
let lastMenuRender=0;
function animate(){
  requestAnimationFrame(animate);
  // while character models download/parse, render the menu at 4fps so the
  // loader gets the CPU (matters on slow phones and software rendering)
  if(state.mode==='menu'&&!realReady&&!realFailed){
    const now=performance.now();
    if(now-lastMenuRender<250) return;
    lastMenuRender=now;
  }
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
          lootPopup('+'+money(c.value));
          for(let s=1;s<=4;s++) burst(V3(c.x+(playerState.pos.x-c.x)*s/5,1.5-s*.12,c.z+(playerState.pos.z-c.z)*s/5),0xffd76e,10,1,.7,-1.5,1.6);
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
    duffel.scale.setScalar(Math.min(bulge,1.22));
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
  updateDetails(dt,t);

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
  body.rotation.x=clamp(moving/4.6,0,1)*.1+Math.sin(t*1.9)*.012; body.rotation.z=Math.sin(ph)*swing*.05;
  playerState.recoil*=Math.pow(.0018,dt);
  const aimingPose=(state.mode==='playing'&&(firing||state.fireCooldown>.05))||state.mode==='menu';
  const armTarget=aimingPose?-1.42+playerState.recoil*.5:Math.sin(ph+Math.PI)*swing*.7;
  shoulderR.rotation.x+=(armTarget-shoulderR.rotation.x)*Math.min(1,dt*14);
  elbowR.rotation.x+=((aimingPose?-.12:-.25)-elbowR.rotation.x)*Math.min(1,dt*14);
  const twoHands=state.weapon>0||state.mode==='menu';
  const leftTarget=aimingPose&&twoHands?-1.25:Math.sin(ph)*swing*.7;
  shoulderL.rotation.x+=(leftTarget-shoulderL.rotation.x)*Math.min(1,dt*14);
  shoulderL.rotation.z=aimingPose&&twoHands?.55:.12;
  elbowL.rotation.x+=((aimingPose&&twoHands?-.5:-.3)-elbowL.rotation.x)*Math.min(1,dt*14);
  headGrp.rotation.y=state.mode==='menu'?Math.sin(t*.5)*.35:0;
  updateRealCharacters(dt,t,aimingPose,moving);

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
    if(c.m.position.y<.03){ c.m.position.y=.03;
      if(Math.abs(c.vel.y)>.7) c.vel.y*=-.38; else { c.vel.y=0; c.rot.set(0,0,0); c.m.rotation.x=Math.PI/2; }
      c.vel.x*=.55; c.vel.z*=.55; }
    if(c.life<=0) c.m.position.y=-50;
  }
  updateParticles(dt);

  // camera: menu orbit, else third person
  if(state.mode==='menu'){
    const a=Math.sin(t*.11)*.16;
    camera.position.set(1.15+Math.sin(a)*1.4,2.05,7.9);
    camera.lookAt(-.85,1.32,3.4);
    playerState.pos.set(-.85,0,3.6);
    playerState.facing=.32+Math.sin(t*.3)*.14;
    player.position.copy(playerState.pos);
    player.rotation.y=playerState.facing;
  } else {
    const aimingNow=firing||state.fireCooldown>0;
    const dist=state.mode==='ended'?7.2:(aimingNow?4.1:camDist);
    const rX=Math.cos(camYaw), rZ=-Math.sin(camYaw); // camera right
    const off=innerWidth<innerHeight?.42:.8; // shift view right so the character sits left-of-centre
    camPos.set(
      playerState.pos.x+Math.sin(camYaw)*Math.cos(camPitch)*dist+rX*off,
      1.5+Math.sin(camPitch)*dist,
      playerState.pos.z+Math.cos(camYaw)*Math.cos(camPitch)*dist+rZ*off);
    camPos.x=clamp(camPos.x,-STORE.x+.4,STORE.x-.4);
    camPos.z=clamp(camPos.z,-STORE.z+.4,STORE.z-.25);
    camPos.y=clamp(camPos.y,.7,STORE.h-.25);
    camera.position.lerp(camPos,1-Math.pow(.000001,dt));
    if(camera.position.lengthSq()===0) camera.position.copy(camPos);
    camTarget.set(playerState.pos.x+rX*off,1.28,playerState.pos.z+rZ*off);
    camera.lookAt(camTarget);
  }
  faceLight.position.set(playerState.pos.x+1.6,2.3,playerState.pos.z+2.2);
  camera.position.y+=Math.sin(t*1.7)*.014+playerState.recoil*.05; // breathing + recoil kick
  camera.rotation.x+=playerState.recoil*.035;
  camera.rotation.z+=Math.sin(t*.9)*.0035;
  composer.render();
}

// boot
resetGame();
applyQuality();
camera.position.set(0,3.1,9.8);
animate();
const startBtn=$('btnStart');
startBtn.disabled=true;
startBtn.textContent='Loading real 3D characters...';
