// Jewellery Heist 3D (v=gta3) — crisp rendering fix, Vice-style sunset pass,
// cops + shootable people — full game rebuilt around realistic Rocketbox
// characters (Microsoft Rocketbox avatar library, MIT, Copyright (c) 2020
// Microsoft; GLB conversions via models.codelove.in). Store, weapons,
// jewellery and gameplay are original code matching a reference composition:
// burgundy-suit protagonist, U-shaped glass counters, dark cabinets, blue
// necklace busts, lit niches with blue vases, white chairs, minimap, cash.
// No film/game assets, no copied characters, logos or likenesses.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const params=new URLSearchParams(location.search);
const MODEL='https://models.codelove.in/models/';
const PLAYERS=[
  {name:'The Professional',url:MODEL+'business-male-01.glb',tint:'burgundy'},
  {name:'The Varsity',url:MODEL+'male-adult-10.glb'},
  {name:'The Drifter',url:MODEL+'male-adult-12.glb'},
];
const NPC_DEFS=[
  {role:'customer',url:MODEL+'female-adult-01.glb',x:-4.9,z:-.6,wp:[[-4.9,-.6],[-4.9,1.8],[-2.2,2.6]],line:'These necklaces are beautiful.'},
  {role:'customer',url:MODEL+'business-male-02.glb',x:4.9,z:.8,wp:[[4.9,.8],[4.9,-1.6],[2.4,-2.4]],line:'I need a ring for Saturday.'},
  {role:'customer',url:MODEL+'male-adult-03.glb',x:-2.0,z:3.4,wp:[[-2,3.4],[1.8,3.6],[3.2,1.6]],line:'Just browsing, thanks.'},
  {role:'customer',url:MODEL+'male-adult-07.glb',x:2.2,z:-2.6,wp:[[2.2,-2.6],[-2.4,-2.6],[-4.8,-2.2]],line:'How much is that watch?'},
  {role:'assistant',url:MODEL+'business-female-01.glb',x:0,z:-4.85,wp:[[0,-4.85],[1.6,-4.85],[-1.6,-4.85]],line:'Welcome to Lumière.'},
  {role:'guard',url:MODEL+'business-male-03.glb',tint:'navy',x:3.4,z:4.9,wp:[[3.4,4.9],[-3.4,4.9],[0,4.4]],line:'Afternoon.'},
];

const COP_URLS=['business-male-03.glb','male-adult-03.glb','business-male-02.glb','male-adult-07.glb',
  'business-male-01.glb','male-adult-12.glb'];
const COP_COVERS=[[-2.2,3.9],[2.2,3.9],[-5.7,1.1],[5.7,1.1],[-2.2,-.9],[2.2,-.9],[-5.7,-3.1],[5.7,-3.1],[0,4.3],[-5.7,4.2],[5.7,4.2]];

// ---------- renderer / quality ----------
const QUALITIES=['Ultra','High','Balanced'];
// Phones default to High: Ultra's old 2.4x DPR + bloom choked iPhones, then
// auto-degrade dumped them to 1.2x and the game turned to pixels. Balanced
// now keeps a 1.5x floor, so no setting ever looks low-res again.
const isTouchPhone=matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<600;
let quality=params.get('q')==='balanced'?2:params.get('q')==='high'?1:
  params.get('q')==='ultra'?0:(isTouchPhone?1:0);
let autoLevel=0; // gentle in-between steps before dropping a whole quality tier
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=.88;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x2b1836); // Vice sunset purple
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
const camera=new THREE.PerspectiveCamera(52,1,.08,80);

const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(
  innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4}));
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.34,.55,.84); // lens glow
composer.addPass(bloom);
const grade=new ShaderPass({
  uniforms:{tDiffuse:{value:null}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;varying vec2 vUv;
    void main(){vec4 c=texture2D(tDiffuse,vUv);
    float l=dot(c.rgb,vec3(.299,.587,.114));
    c.rgb=mix(vec3(l),c.rgb,1.13);
    c.rgb=(c.rgb-.5)*1.05+.5;
    // Vice sunset split-tone: teal-cyan shadows, pink-peach highlights
    c.rgb+=vec3(-.008,.016,.030)*(1.-smoothstep(0.,.55,l));
    c.rgb+=vec3(.055,.012,.038)*smoothstep(.45,1.,l);
    float d=distance(vUv,vec2(.5,.46));
    c.rgb*=1.-.28*smoothstep(.55,.95,d);
    gl_FragColor=c;}`});
composer.addPass(grade);
composer.addPass(new OutputPass());
function effectiveDpr(){
  const cap=[2,1.85,1.6][quality];
  let dpr=Math.min(devicePixelRatio||1,cap);
  if(autoLevel>=2)dpr=Math.max(1.5,dpr-.18);
  if(autoLevel>=3)dpr=1.5;
  return Math.max(1.5,Math.min(2,dpr)); // hard floor: never pixelated
}
function applyQuality(){
  const dpr=effectiveDpr();
  renderer.setPixelRatio(dpr); composer.setPixelRatio(dpr);
  bloom.enabled=quality<2&&autoLevel<1;
  const shadowSize=autoLevel>=3||quality===2?1024:2048;
  if(typeof sun!=='undefined'){
  if(sun.shadow.mapSize.x!==shadowSize){
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  } }
  $('btnQuality').textContent=QUALITIES[quality];
  $('btnQualityMenu').textContent='Resolution: '+QUALITIES[quality];
  resize();
}

// ---------- procedural PBR-ish textures ----------
function canvasTex(w,h,draw,rx=1,ry=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
const rnd=(a,b)=>a+Math.random()*(b-a);
const stoneTex=canvasTex(1024,1024,(x,w,h)=>{
  x.fillStyle='#8d8f92';x.fillRect(0,0,w,h);
  const T=256;
  for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){
    const v=132+rnd(-14,16);
    x.fillStyle=`rgb(${v},${v+2},${v+5})`;x.fillRect(tx*T+3,ty*T+3,T-6,T-6);
    for(let i=0;i<2600;i++){const s=v+rnd(-34,34);
      x.fillStyle=`rgba(${s},${s},${s+4},.55)`;
      x.fillRect(tx*T+rnd(4,T-6),ty*T+rnd(4,T-6),rnd(1,2.6),rnd(1,2.6));}
    x.strokeStyle='rgba(255,255,255,.20)';x.lineWidth=2;
    x.strokeRect(tx*T+4,ty*T+4,T-8,T-8);
  }
  x.strokeStyle='#5d5f63';x.lineWidth=6;
  for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*T,0);x.lineTo(i*T,h);x.stroke();
    x.beginPath();x.moveTo(0,i*T);x.lineTo(w,i*T);x.stroke();}
},4,3);
const carpetTex=canvasTex(512,512,(x,w,h)=>{
  x.fillStyle='#52222c';x.fillRect(0,0,w,h);
  for(let i=0;i<26000;i++){const v=rnd(52,112);
    x.fillStyle=`rgba(${v+30},${v*.42|0},${v*.55|0},.6)`;
    x.fillRect(rnd(0,w),rnd(0,h),2,1);}
  x.strokeStyle='#c9a45c';x.lineWidth=5;x.strokeRect(22,22,w-44,h-44);
  x.lineWidth=2;x.strokeRect(40,40,w-80,h-80);
  x.save();x.translate(w/2,h/2);x.rotate(Math.PI/4);
  x.strokeRect(-105,-105,210,210);x.strokeRect(-72,-72,144,144);x.restore();
},1,4);
const wallTex=canvasTex(1024,512,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#cfc9bd');g.addColorStop(.75,'#bfb8aa');g.addColorStop(1,'#a89f8f');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){const v=rnd(168,214);
    x.fillStyle=`rgba(${v},${v-6},${v-22},.35)`;x.fillRect(rnd(0,w),rnd(0,h),2,2);}
  for(let px=0;px<4;px++){
    const X=px*256;
    x.strokeStyle='rgba(90,82,68,.55)';x.lineWidth=4;x.strokeRect(X+34,52,188,330);
    x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;x.strokeRect(X+40,58,176,318);
    x.strokeStyle='rgba(90,82,68,.35)';x.strokeRect(X+58,76,140,282);
  }
  x.fillStyle='#8f8574';x.fillRect(0,402,w,10);
  x.fillStyle='#6e6557';x.fillRect(0,478,w,34);
},3,1);
const woodTex=canvasTex(1024,512,(x,w,h)=>{
  x.fillStyle='#2b2622';x.fillRect(0,0,w,h);
  for(let i=0;i<340;i++){const y=rnd(0,h),v=rnd(28,74);
    x.strokeStyle=`rgba(${v+22},${v+8},${v},${rnd(.25,.7)})`;x.lineWidth=rnd(.6,2.6);
    x.beginPath();x.moveTo(0,y);
    for(let px=0;px<=w;px+=64)x.lineTo(px,y+Math.sin(px*.01+i)*3);x.stroke();}
  for(let d=0;d<4;d++){const X=d*256;
    x.strokeStyle='rgba(0,0,0,.75)';x.lineWidth=5;x.strokeRect(X+14,26,228,h-52);
    x.strokeStyle='rgba(255,235,200,.14)';x.lineWidth=2;x.strokeRect(X+20,32,216,h-64);}
},1,1);
const marbleTex=canvasTex(512,512,(x,w,h)=>{
  x.fillStyle='#e9e7e2';x.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){x.strokeStyle=`rgba(120,124,132,${rnd(.12,.4)})`;
    x.lineWidth=rnd(.6,2.2);x.beginPath();let px=rnd(0,w),py=0;x.moveTo(px,py);
    while(py<h){py+=rnd(24,70);px+=rnd(-42,42);x.lineTo(px,py);}x.stroke();}
},2,1);
const ceilTex=canvasTex(512,512,(x,w,h)=>{
  x.fillStyle='#d8d4cb';x.fillRect(0,0,w,h);
  x.strokeStyle='#a49c8d';x.lineWidth=6;x.strokeRect(8,8,w-16,h-16);
  x.strokeStyle='rgba(140,132,116,.6)';x.lineWidth=3;x.strokeRect(52,52,w-104,h-104);
  for(let i=0;i<5000;i++){const v=rnd(190,228);
    x.fillStyle=`rgba(${v},${v-4},${v-14},.4)`;x.fillRect(rnd(0,w),rnd(0,h),2,2);}
},6,5);
const streetTex=canvasTex(1024,512,(x,w,h)=>{
  // Vice sunset: violet zenith -> magenta -> peach horizon -> cyan street glow
  const g=x.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#2b1b4d');g.addColorStop(.34,'#7a2a6d');
  g.addColorStop(.55,'#e85d8a');g.addColorStop(.70,'#ffb27a');
  g.addColorStop(.78,'#3d2b4a');g.addColorStop(1,'#1d2438');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  // sun disc + halo low over the skyline
  const sunG=x.createRadialGradient(w*.50,h*.58,8,w*.50,h*.58,210);
  sunG.addColorStop(0,'rgba(255,236,190,.95)');sunG.addColorStop(.25,'rgba(255,170,140,.55)');
  sunG.addColorStop(1,'rgba(255,120,170,0)');
  x.fillStyle=sunG;x.fillRect(0,0,w,h);
  x.fillStyle='#ffe9bd';x.beginPath();x.arc(w*.50,h*.58,46,0,7);x.fill();
  x.fillStyle='rgba(232,93,138,.55)';
  for(let i=0;i<4;i++)x.fillRect(w*.50-48,h*.58+6+i*12,96,4); // retro sun bands
  // skyline silhouettes with pink/cyan lit windows
  for(let i=0;i<34;i++){const bw=rnd(34,84),bh=rnd(50,175),bx=rnd(-20,w);
    x.fillStyle=`rgba(${38+rnd(0,22)|0},${26+rnd(0,16)|0},${58+rnd(0,26)|0},.96)`;
    x.fillRect(bx,h*.78-bh,bw,bh);
    for(let wy=0;wy<bh-14;wy+=15)for(let wx=6;wx<bw-9;wx+=12)
      if(Math.random()<.42){x.fillStyle=Math.random()<.5?'rgba(255,150,200,.75)':'rgba(140,235,255,.75)';
        x.fillRect(bx+wx,h*.78-bh+8+wy,5,7);}}
  // neon signs (original generic words)
  const neon=(txt,nx,ny,col)=>{x.save();x.font='bold 34px Arial';x.textAlign='center';
    x.shadowColor=col;x.shadowBlur=22;x.strokeStyle=col;x.lineWidth=2;
    x.strokeText(txt,nx,ny);x.shadowBlur=8;x.strokeText(txt,nx,ny);x.restore();};
  neon('PALMS',w*.43,h*.47,'#ff5fa8');
  neon('HOTEL',w*.58,h*.45,'#4de8ff');
  neon('OPEN',w*.50,h*.40,'#ffe27a');
  // palm silhouettes
  const palm=(px,ph,lean)=>{x.strokeStyle='#1c1230';x.lineCap='round';
    x.lineWidth=9;x.beginPath();x.moveTo(px,h*.86);
    x.quadraticCurveTo(px+lean*.4,h*.86-ph*.6,px+lean,h*.86-ph);x.stroke();
    x.lineWidth=5;
    for(let i=0;i<8;i++){const a=-.25-i*.38;
      x.beginPath();x.moveTo(px+lean,h*.86-ph);
      x.quadraticCurveTo(px+lean+Math.cos(a)*62,h*.86-ph+Math.sin(a)*40-16,
        px+lean+Math.cos(a)*104,h*.86-ph+Math.sin(a)*62+22);x.stroke();}};
  palm(w*.415,215,40);palm(w*.59,235,-44);palm(w*.08,180,34);palm(w*.92,200,-38);
  // street with cyan/pink reflections
  x.fillStyle='#232038';x.fillRect(0,h*.86,w,h*.14);
  for(let i=0;i<46;i++){x.fillStyle=Math.random()<.5?'rgba(255,95,168,.35)':'rgba(77,232,255,.35)';
    x.fillRect(rnd(0,w),h*.87+rnd(0,h*.11),rnd(18,70),3);}
  x.fillStyle='rgba(255,240,220,.9)';for(let i=0;i<12;i++)x.fillRect(i*92+8,h*.925,52,5);
},1,1);
function velvetTex(col){return canvasTex(256,256,(x,w,h)=>{
  x.fillStyle=col;x.fillRect(0,0,w,h);
  for(let i=0;i<16000;i++){x.fillStyle=`rgba(255,255,255,${rnd(.015,.07)})`;
    x.fillRect(rnd(0,w),rnd(0,h),1.6,1);}
},2,2);}

// ---------- materials / helpers ----------
const M={
  stone:new THREE.MeshPhysicalMaterial({map:stoneTex,roughness:.24,clearcoat:.85,clearcoatRoughness:.18,envMapIntensity:1.0}),
  carpet:new THREE.MeshStandardMaterial({map:carpetTex,roughness:.96}),
  wall:new THREE.MeshStandardMaterial({map:wallTex,roughness:.88}),
  wood:new THREE.MeshPhysicalMaterial({map:woodTex,roughness:.42,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.7}),
  marble:new THREE.MeshPhysicalMaterial({map:marbleTex,roughness:.14,clearcoat:.9,envMapIntensity:1.15}),
  ceil:new THREE.MeshStandardMaterial({map:ceilTex,roughness:.92,emissive:0x4a463f,emissiveIntensity:.55}),
  chrome:new THREE.MeshStandardMaterial({color:0xd7dde6,roughness:.12,metalness:1,envMapIntensity:1.7}),
  brass:new THREE.MeshStandardMaterial({color:0xc9a45c,roughness:.3,metalness:1,envMapIntensity:1.2}),
  gold:new THREE.MeshStandardMaterial({color:0xf2c14e,roughness:.2,metalness:1,envMapIntensity:1.5}),
  silver:new THREE.MeshStandardMaterial({color:0xe8edf4,roughness:.14,metalness:1,envMapIntensity:1.5}),
  glass:new THREE.MeshPhysicalMaterial({color:0xdff2f7,transparent:true,opacity:.08,roughness:.04,metalness:0,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.45,side:THREE.DoubleSide,depthWrite:false}),
  blueVelvet:new THREE.MeshStandardMaterial({map:velvetTex('#1d3f8f'),roughness:.98}),
  blackVelvet:new THREE.MeshStandardMaterial({map:velvetTex('#17181c'),roughness:.98}),
  creamVelvet:new THREE.MeshStandardMaterial({map:velvetTex('#e6ddcb'),roughness:.98}),
  leather:new THREE.MeshStandardMaterial({color:0xf0ece2,roughness:.55,envMapIntensity:.5}),
  dark:new THREE.MeshStandardMaterial({color:0x1d1f24,roughness:.6,metalness:.3}),
  plant:new THREE.MeshStandardMaterial({color:0x2e6b3a,roughness:.9}),
  vase:new THREE.MeshPhysicalMaterial({color:0x2456b8,roughness:.15,clearcoat:1,envMapIntensity:1.2}),
  led:new THREE.MeshBasicMaterial({color:0xe8dcc2}),
  neonPink:new THREE.MeshBasicMaterial({color:0xff5fa8}),
  neonCyan:new THREE.MeshBasicMaterial({color:0x4de8ff}),
  exitGlow:new THREE.MeshBasicMaterial({color:0x39ff88}),
};
function box(w,h,d,mat,x=0,y=0,z=0,parent=scene,shadow=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;
}
function cyl(rt,rb,h,mat,x=0,y=0,z=0,parent=scene,seg=20){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const blobTex=canvasTex(128,128,(x,w,h)=>{
  const g=x.createRadialGradient(64,64,6,64,64,62);
  g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);});
function contactShadow(x,z,sx,sz,parent=scene){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(sx,sz),
    new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.012,z);parent.add(m);return m;
}

// ---------- store: 16 wide (x) by 12 deep (z), entrance south +z ----------
const ROOM={x:8,z:6,h:4.3};
const colliders=[]; // {minX,maxX,minZ,maxZ}
function addCollider(x,z,hw,hd){colliders.push({minX:x-hw,maxX:x+hw,minZ:z-hd,maxZ:z+hd});}
const cases=[];
const sparklePts=[];

function buildJewellery(parent,kind){
  const g=new THREE.Group();parent.add(g);
  const gemCols=[0xbfe9ff,0xff4d6d,0x2ee6a8,0x7ab8ff,0xffe27a];
  const gem=i=>new THREE.MeshPhysicalMaterial({color:gemCols[i%5],roughness:.05,metalness:.1,
    clearcoat:1,envMapIntensity:2.2,emissive:gemCols[i%5],emissiveIntensity:.18});
  if(kind===0){ // necklace bust, blue velvet, double chain + pendant
    const bust=new THREE.Mesh(new THREE.CylinderGeometry(.085,.17,.34,20),M.blueVelvet);
    bust.position.y=.17;bust.scale.z=.72;bust.castShadow=true;g.add(bust);
    const neck=cyl(.055,.07,.1,M.blueVelvet,0,.37,0,g);
    for(const [r,y] of [[.105,.30],[.125,.24]]){
      const chain=new THREE.Mesh(new THREE.TorusGeometry(r,.006,8,36),M.gold);
      chain.position.set(0,y,.015);chain.rotation.x=.5;chain.scale.y=1.25;g.add(chain);
    }
    const pend=new THREE.Mesh(new THREE.OctahedronGeometry(.032),gem(0));
    pend.position.set(0,.155,.105);g.add(pend);
    for(const sx of [-.05,.05]){
      const s=new THREE.Mesh(new THREE.OctahedronGeometry(.016),gem(1));
      s.position.set(sx,.20,.095);g.add(s);
    }
  }else if(kind===1){ // ring cushion row
    box(.42,.07,.2,M.creamVelvet,0,.035,0,g);
    for(let i=0;i<3;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.042,.009,10,28),i===1?M.silver:M.gold);
      ring.position.set(-.13+i*.13,.115,0);ring.castShadow=true;g.add(ring);
      const stone=new THREE.Mesh(new THREE.OctahedronGeometry(.026),gem(i));
      stone.position.set(-.13+i*.13,.168,0);g.add(stone);
    }
  }else if(kind===2){ // watch on C-stand
    box(.3,.05,.22,M.blackVelvet,0,.025,0,g);
    const stand=new THREE.Mesh(new THREE.TorusGeometry(.105,.028,10,28,Math.PI*1.25),M.blackVelvet);
    stand.position.y=.16;stand.rotation.z=Math.PI*.87;g.add(stand);
    const face=cyl(.062,.062,.022,M.gold,0,.245,.01,g,28);face.rotation.x=Math.PI/2;
    const dial=cyl(.05,.05,.024,new THREE.MeshStandardMaterial({color:0xf4f1e8,roughness:.3}),0,.245,.012,g,28);
    dial.rotation.x=Math.PI/2;
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
      box(.005,.014,.004,M.dark,Math.sin(a)*.04,.245+Math.cos(a)*.04,.026,g,false);}
    const h1=box(.006,.032,.004,M.dark,0,.257,.027,g,false);h1.rotation.z=-.7;
    const h2=box(.005,.044,.004,M.dark,.012,.252,.027,g,false);h2.rotation.z=1.9;
    cyl(.012,.012,.02,M.gold,.07,.245,.01,g,12).rotation.z=Math.PI/2;
  }else if(kind===3){ // diamond cluster on dark tray
    box(.44,.045,.3,M.blackVelvet,0,.023,0,g);
    const big=new THREE.Mesh(new THREE.OctahedronGeometry(.062),gem(0));
    big.position.y=.115;big.castShadow=true;g.add(big);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
      const s=new THREE.Mesh(new THREE.OctahedronGeometry(.028),gem(i+1));
      s.position.set(Math.cos(a)*.14,.07,Math.sin(a)*.09);g.add(s);}
  }else{ // bracelets + earrings
    box(.42,.05,.26,M.blueVelvet,0,.025,0,g);
    for(let i=0;i<2;i++){
      const b=new THREE.Mesh(new THREE.TorusGeometry(.085,.014,10,36),i?M.silver:M.gold);
      b.position.set(-.11+i*.22,.1,0);b.rotation.x=.35;b.castShadow=true;g.add(b);
      for(let j=0;j<5;j++){const a=j/5*Math.PI*2;
        const s=new THREE.Mesh(new THREE.OctahedronGeometry(.014),gem(j+i));
        s.position.set(-.11+i*.22+Math.cos(a)*.085,.1+Math.sin(a)*.08,.03);g.add(s);}
    }
  }
  // price tag
  const tag=box(.09,.05,.004,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),.16,.045,.13,g,false);
  tag.rotation.x=-.5;
  return g;
}

function buildCase(x,z,rotY,kind){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotY;scene.add(g);
  // dark cabinet base with drawer fronts + chrome trim + marble plinth
  box(1.9,.78,.78,M.wood,0,.39,0,g);
  box(1.98,.06,.86,M.marble,0,.81,0,g);
  box(1.94,.05,.82,M.dark,0,.025,0,g);
  for(const sx of [-.47,.47]){
    box(.8,.3,.02,M.wood,sx,.55,.40,g);
    box(.8,.26,.02,M.wood,sx,.20,.40,g);
    const h1=cyl(.012,.012,.34,M.chrome,sx,.55,.43,g,10);h1.rotation.z=Math.PI/2;
    const h2=cyl(.012,.012,.34,M.chrome,sx,.20,.43,g,10);h2.rotation.z=Math.PI/2;
  }
  box(1.9,.035,.03,M.chrome,0,.845,.40,g);
  // interior: velvet deck, segmented trays, LED strip
  box(1.78,.05,.66,M.blackVelvet,0,.865,0,g);
  const loot=new THREE.Group();loot.position.y=.89;g.add(loot);
  const kinds=[kind,(kind+2)%5,(kind+3)%5];
  kinds.forEach((k,i)=>{
    const tray=box(.54,.03,.56,i===1?M.creamVelvet:M.blueVelvet,-.58+i*.58,.015,0,loot);
    tray.receiveShadow=true;
    const j=buildJewellery(loot,k);j.position.set(-.58+i*.58,.03,0);
    j.scale.setScalar(.92);
  });
  box(1.78,.02,.03,M.led,0,1.42,-.30,g,false);
  box(1.9,.025,.025,kind%2?M.neonCyan:M.neonPink,0,.10,.42,g,false); // Vice neon trim
  // glass hood: top + front + sides, chrome edges
  const glass=new THREE.Group();g.add(glass);
  const gp=(w,h,d,px,py,pz)=>{const m=box(w,h,d,M.glass,px,py,pz,glass,false);m.receiveShadow=false;return m;};
  gp(1.86,.02,.74,0,1.46,0);
  gp(1.86,.60,.02,0,1.16,.37);
  gp(1.86,.60,.02,0,1.16,-.37);
  gp(.02,.60,.74,-.93,1.16,0);
  gp(.02,.60,.74,.93,1.16,0);
  for(const sx of [-.93,.93])for(const sz of [-.37,.37])
    box(.035,.62,.035,M.chrome,sx,1.16,sz,glass);
  box(1.9,.035,.035,M.chrome,0,1.475,.37,glass);
  box(1.9,.035,.035,M.chrome,0,1.475,-.37,glass);
  contactShadow(0,.1,2.3,1.25,g);
  const hw=Math.abs(Math.cos(rotY))*.98+Math.abs(Math.sin(rotY))*.45;
  const hd=Math.abs(Math.sin(rotY))*.98+Math.abs(Math.cos(rotY))*.45;
  addCollider(x,z,hw,hd);
  const c={x,z,rotY,group:g,glass,loot,smashed:false,collected:false,
    value:6000+Math.round(rnd(0,3000)/100)*100,kind};
  glass.traverse(o=>{if(o.isMesh)o.userData.case=c;});
  cases.push(c);
  // sparkle points above jewellery
  for(let i=0;i<7;i++)sparklePts.push(new THREE.Vector3(
    x+rnd(-.8,.8),rnd(1.0,1.35),z+rnd(-.25,.25)));
  return c;
}

function buildStore(){
  // floor: grey stone + burgundy runner down the centre
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x*2,ROOM.z*2),M.stone);
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const runner=new THREE.Mesh(new THREE.PlaneGeometry(2.5,9.6),M.carpet);
  runner.rotation.x=-Math.PI/2;runner.position.set(0,.008,.6);runner.receiveShadow=true;scene.add(runner);
  // ceiling with coffers + light panels
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x*2,ROOM.z*2),M.ceil);
  ceil.rotation.x=Math.PI/2;ceil.position.y=ROOM.h;scene.add(ceil);
  for(let ix=-2;ix<=2;ix++)for(let iz=-1;iz<=1;iz++){
    box(1.7,.05,1.1,M.dark,ix*3,ROOM.h-.03,iz*3.4,scene,false);
    box(1.55,.03,.95,M.led,ix*3,ROOM.h-.06,iz*3.4,scene,false);
  }
  // walls: back + sides panelled
  const back=box(ROOM.x*2,ROOM.h,.25,M.wall,0,ROOM.h/2,-ROOM.z-.12);
  const left=box(.25,ROOM.h,ROOM.z*2,M.wall,-ROOM.x-.12,ROOM.h/2,0);
  const right=box(.25,ROOM.h,ROOM.z*2,M.wall,ROOM.x+.12,ROOM.h/2,0);
  // entrance wall (south): pillars + glass doors/windows + street outside
  box(4.6,ROOM.h,.25,M.wall,-5.7,ROOM.h/2,ROOM.z+.12);
  box(4.6,ROOM.h,.25,M.wall,5.7,ROOM.h/2,ROOM.z+.12);
  box(6.8,1.0,.25,M.wall,0,ROOM.h-.5,ROOM.z+.12);
  const street=new THREE.Mesh(new THREE.PlaneGeometry(30,11),
    new THREE.MeshBasicMaterial({map:streetTex}));
  street.position.set(0,3.2,ROOM.z+7);street.rotation.y=Math.PI;scene.add(street);
  const pavement=new THREE.Mesh(new THREE.PlaneGeometry(30,8),
    new THREE.MeshStandardMaterial({color:0x77787c,roughness:.9}));
  pavement.rotation.x=-Math.PI/2;pavement.position.set(0,-.01,ROOM.z+4);scene.add(pavement);
  // glass storefront + double doors (exit)
  for(const sx of [-2.55,2.55]){
    const win=box(2.3,3.3,.04,M.glass,sx,1.65,ROOM.z+.12,scene,false);
    box(2.36,.08,.08,M.chrome,sx,3.32,ROOM.z+.12);
    box(2.36,.08,.08,M.chrome,sx,.04,ROOM.z+.12);
    // window busts
    const b=new THREE.Mesh(new THREE.CylinderGeometry(.09,.18,.36,18),M.blueVelvet);
    b.position.set(sx,.95,ROOM.z-.25);b.castShadow=true;scene.add(b);
    box(.7,.75,.5,M.wood,sx,.38,ROOM.z-.25);
    const ch=new THREE.Mesh(new THREE.TorusGeometry(.11,.007,8,32),M.gold);
    ch.position.set(sx,1.08,ROOM.z-.18);ch.rotation.x=.5;scene.add(ch);
  }
  for(const sx of [-.62,.62]){
    box(1.18,3.3,.06,M.glass,sx,1.65,ROOM.z+.12,scene,false);
    box(.06,3.3,.09,M.chrome,sx+(sx<0?-.59:.59),1.65,ROOM.z+.12);
    const handle=cyl(.018,.018,.85,M.chrome,sx+(sx<0?.42:-.42),1.25,ROOM.z-.02,scene,10);
    box(1.18,.5,.07,M.dark,sx,.25,ROOM.z+.12);
  }
  box(2.6,.09,.09,M.chrome,0,3.34,ROOM.z+.12);
  box(6.6,.035,.035,M.neonPink,0,3.42,ROOM.z-.02,scene,false);
  box(6.6,.02,.02,M.neonCyan,0,3.36,ROOM.z-.02,scene,false);
  const exitSign=box(.85,.26,.06,M.dark,0,3.62,ROOM.z-.05,scene,false);
  const exitFace=new THREE.Mesh(new THREE.PlaneGeometry(.78,.2),
    new THREE.MeshBasicMaterial({map:canvasTex(256,64,(x,w,h)=>{
      x.fillStyle='#0a2e18';x.fillRect(0,0,w,h);
      x.fillStyle='#39ff88';x.font='bold 44px Arial';x.textAlign='center';
      x.fillText('EXIT',w/2,47);})}));
  exitFace.position.set(0,3.62,ROOM.z-.09);exitFace.rotation.y=Math.PI;scene.add(exitFace);
  const doorGlow=new THREE.PointLight(0x39ffb0,1.1,4,1.8);
  doorGlow.position.set(0,2.6,ROOM.z-.7);scene.add(doorGlow);
  // brand lettering on back wall
  const brand=new THREE.Mesh(new THREE.PlaneGeometry(4.6,.72),
    new THREE.MeshBasicMaterial({transparent:true,map:canvasTex(1024,160,(x,w,h)=>{
      x.clearRect(0,0,w,h);x.fillStyle='#ffd9ec';
      x.shadowColor='#ff5fa8';x.shadowBlur=26;
      x.font='600 92px Georgia,serif';x.textAlign='center';
      x.fillText('L U M I È R E',w/2,108);x.fillText('L U M I È R E',w/2,108);})}));
  brand.position.set(0,3.72,-ROOM.z+.02);scene.add(brand);
  // back-wall lit niches with blue vases
  for(const nx of [-4.4,0,4.4]){
    box(1.7,2.5,.14,new THREE.MeshStandardMaterial({color:0x4a4238,roughness:.8}),nx,1.95,-ROOM.z+.05);
    box(1.5,2.3,.06,new THREE.MeshBasicMaterial({color:0xcbb894}),nx,1.95,-ROOM.z+.10,scene,false);
    box(1.5,.07,.3,M.marble,nx,.82,-ROOM.z+.18);
    const vase=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,.62,22),M.vase);
    vase.position.set(nx,1.17,-ROOM.z+.18);vase.castShadow=true;scene.add(vase);
    const neck=cyl(.07,.11,.24,M.vase,nx,1.58,-ROOM.z+.18,scene,18);
    for(let i=0;i<7;i++){const a=rnd(0,Math.PI*2);
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(.045,.55,7),M.plant);
      leaf.position.set(nx+Math.cos(a)*.09,1.92,-ROOM.z+.18+Math.sin(a)*.09);
      leaf.rotation.set(rnd(-.5,.5),0,rnd(-.5,.5));scene.add(leaf);}
    const nl=new THREE.PointLight(0xffdfae,1.6,3.4,1.9);
    nl.position.set(nx,2.5,-ROOM.z+.55);scene.add(nl);
  }
  // back cabinetry run (assistant behind it) with register etc.
  box(7.6,1.02,.8,M.wood,0,.51,-4.25);
  box(7.7,.06,.88,M.marble,0,1.05,-4.25);
  addCollider(0,-4.25,3.85,.48);
  box(.52,.4,.42,M.dark,-2.6,1.28,-4.3);                       // register
  const screen=box(.46,.32,.03,new THREE.MeshBasicMaterial({color:0x9fd8e8}),-2.6,1.42,-4.06,scene,false);
  screen.rotation.x=-.18;
  box(.16,.24,.12,M.dark,-1.95,1.2,-4.15);                     // card reader
  cyl(.05,.04,.11,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4}),2.4,1.14,-4.2); // coffee
  box(.3,.02,.42,new THREE.MeshStandardMaterial({color:0xf2eee2,roughness:.7}),1.4,1.09,-4.2,scene,false);
  for(let i=0;i<4;i++)box(.34,.16,.26,new THREE.MeshStandardMaterial(
    {color:[0x7a1f2b,0x1d3f8f,0x24503a,0xc9a45c][i],roughness:.6}),3.1+(i%2)*.4,1.16+((i/2)|0)*.17,-4.35);
  // U-shaped counters: left row, right row, back row segments
  buildCase(-3.7,1.9,Math.PI/2,0); buildCase(-3.7,-.1,Math.PI/2,1); buildCase(-3.7,-2.1,Math.PI/2,2);
  buildCase(3.7,1.9,-Math.PI/2,3); buildCase(3.7,-.1,-Math.PI/2,4); buildCase(3.7,-2.1,-Math.PI/2,0);
  buildCase(-1.95,-3.15,0,1); buildCase(0,-3.15,0,2); buildCase(1.95,-3.15,0,3);
  // white chairs (reference foreground)
  for(const cx of [-1.55,1.55]){
    const ch=new THREE.Group();ch.position.set(cx,0,3.15);ch.rotation.y=cx<0?.35:-.35;scene.add(ch);
    box(.62,.09,.58,M.leather,0,.47,0,ch);
    const bk=box(.62,.72,.09,M.leather,0,.9,.30,ch);bk.rotation.x=.14;
    for(const sx of [-.26,.26])for(const sz of [-.24,.24])
      cyl(.022,.022,.47,M.chrome,sx,.235,sz,ch,10);
    contactShadow(0,0,.95,.95,ch);
    addCollider(cx,3.15,.42,.42);
  }
  // column right (reference)
  const col=cyl(.34,.38,ROOM.h,M.marble,5.9,ROOM.h/2,2.6,scene,26);
  cyl(.46,.5,.22,M.brass,5.9,ROOM.h-.35,2.6,scene,26);
  cyl(.48,.52,.3,M.dark,5.9,.15,2.6,scene,26);
  addCollider(5.9,2.6,.48,.48);
  const col2=cyl(.34,.38,ROOM.h,M.marble,-5.9,ROOM.h/2,2.6,scene,26);
  cyl(.46,.5,.22,M.brass,-5.9,ROOM.h-.35,2.6,scene,26);
  cyl(.48,.52,.3,M.dark,-5.9,.15,2.6,scene,26);
  addCollider(-5.9,2.6,.48,.48);
  // plants in brass pots
  for(const [px,pz] of [[-6.9,-4.9],[6.9,-4.9],[-6.9,4.9]]){
    cyl(.3,.24,.55,M.brass,px,.28,pz,scene,18);
    cyl(.035,.05,.8,new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.9}),px,.9,pz,scene,8);
    for(let i=0;i<16;i++){const a=rnd(0,Math.PI*2),r=rnd(.05,.34);
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(.06,rnd(.5,.95),7),M.plant);
      leaf.position.set(px+Math.cos(a)*r,rnd(1.25,1.75),pz+Math.sin(a)*r);
      leaf.rotation.set(rnd(-.7,.7),0,rnd(-.7,.7));leaf.castShadow=true;scene.add(leaf);}
    addCollider(px,pz,.38,.38);
  }
  // queue ropes near entrance
  for(const qx of [-2.2,2.2]){
    cyl(.035,.035,.92,M.brass,qx,.46,4.55,scene,12);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),M.brass);
    ball.position.set(qx,.95,4.55);scene.add(ball);
    cyl(.17,.19,.04,M.brass,qx,.02,4.55,scene,18);
  }
  const rope=new THREE.Mesh(new THREE.TorusGeometry(2.2,.028,8,40,Math.PI),
    new THREE.MeshStandardMaterial({color:0x7a1f2b,roughness:.85}));
  rope.position.set(0,.92,4.55);rope.rotation.z=Math.PI;rope.scale.y=.16;scene.add(rope);
  // wall clock, certificates, safe, extinguisher, cameras
  const clockF=cyl(.34,.34,.05,M.dark,-ROOM.x+.1,3.1,-1,scene,30);clockF.rotation.z=Math.PI/2;
  const clockFace=cyl(.30,.30,.055,new THREE.MeshStandardMaterial({color:0xf6f2e8,roughness:.5}),-ROOM.x+.1,3.1,-1,scene,30);
  clockFace.rotation.z=Math.PI/2;
  for(let i=0;i<3;i++){
    box(.06,.78,.6,M.brass,ROOM.x-.06,2.3,-2.6+i*1.5);
    box(.03,.66,.48,new THREE.MeshStandardMaterial({color:0xf4efe2,roughness:.7}),ROOM.x-.1,2.3,-2.6+i*1.5,scene,false);
  }
  const safe=box(1.05,1.35,.8,new THREE.MeshStandardMaterial({color:0x2e3238,roughness:.35,metalness:.8,envMapIntensity:.9}),-6.9,.68,-5.2);
  const dial=cyl(.17,.17,.07,M.chrome,-6.9,.92,-4.78,scene,24);dial.rotation.x=Math.PI/2;
  box(.5,.07,.05,M.chrome,-6.9,.45,-4.78);
  addCollider(-6.9,-5.2,.6,.5);
  const ext=cyl(.09,.09,.48,new THREE.MeshStandardMaterial({color:0xc22222,roughness:.4}),7.55,.55,5.3,scene,16);
  cyl(.02,.02,.16,M.dark,7.55,.86,5.3,scene,8);
  window.__cams=[];
  for(const [cx,cz,ry] of [[-7.5,-5.5,.7],[7.5,-5.5,-.7],[-7.5,5.5,2.4],[7.5,5.5,-2.4]]){
    const cam=new THREE.Group();cam.position.set(cx,3.85,cz);cam.rotation.y=ry;scene.add(cam);
    box(.1,.1,.3,M.dark,0,0,0,cam);
    cyl(.045,.055,.09,M.dark,0,0,.19,cam,14).rotation.x=Math.PI/2;
    const led=new THREE.Mesh(new THREE.SphereGeometry(.016,8,8),
      new THREE.MeshBasicMaterial({color:0xff3333}));
    led.position.set(.04,.045,.16);cam.add(led);
    cam.userData.baseRy=ry;window.__cams.push(cam);
  }
  // sparkles over cases
  const sg=new THREE.BufferGeometry().setFromPoints(sparklePts);
  const sparkles=new THREE.Points(sg,new THREE.PointsMaterial({color:0xfff2b8,size:.035,
    transparent:true,opacity:.9,depthWrite:false}));
  scene.add(sparkles);window.__sparkles=sparkles;
}

// ---------- lighting: soft daylight + warm spots ----------
scene.add(new THREE.HemisphereLight(0xffe3f0,0x3a4a6e,.38));
const sun=new THREE.DirectionalLight(0xffb08a,1.5); // sunset key through storefront
sun.position.set(3,7,11);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-10;sun.shadow.camera.right=10;
sun.shadow.camera.top=9;sun.shadow.camera.bottom=-7;
sun.shadow.camera.far=32;sun.shadow.radius=5;sun.shadow.bias=-.0004;
scene.add(sun);scene.add(sun.target);
for(const [sx,sz] of [[-3.7,.8],[3.7,.8],[-3.7,-2.4],[3.7,-2.4],[0,-3.2],[0,2.2]]){
  const spot=new THREE.SpotLight(0xffe3b8,11,13,.62,.85,1.7);
  spot.position.set(sx,ROOM.h-.15,sz+.4);
  spot.target.position.set(sx,1,sz);
  scene.add(spot);scene.add(spot.target);
}
const fillLight=new THREE.DirectionalLight(0xbfeaff,.52); // cyan face fill, skin stays natural
fillLight.position.set(-6,5,-4);scene.add(fillLight);
const alarmLights=[];
for(const ax of [-5,5]){
  const al=new THREE.PointLight(0xff6a55,0,11,1.9);
  al.position.set(ax,4.05,0);scene.add(al);alarmLights.push(al);
  box(.3,.12,.12,new THREE.MeshBasicMaterial({color:0x881111}),ax,4.05,0,scene,false);
}
buildStore();

// ---------- characters (Rocketbox) ----------
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const _recolourCache=new Map();
function recolourTexture(tex,mode,url=''){
  const img=tex.image;if(!img||!img.width)return tex;
  const cacheKey=mode+'|'+url+'|'+img.width+'x'+img.height;
  if(url&&_recolourCache.has(cacheKey))return _recolourCache.get(cacheKey);
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const x=c.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    if(mx<108&&mx-mn<36){
      const v=mx/108;
      if(mode==='burgundy'){p[i]=30+v*64;p[i+1]=6+v*14;p[i+2]=13+v*24;}
      else if(mode==='navy'){p[i]=10+v*26;p[i+1]=16+v*36;p[i+2]=34+v*64;}
      else if(mode==='police'){p[i]=6+v*20;p[i+1]=10+v*28;p[i+2]=30+v*72;}
    }
  }
  x.putImageData(d,0,0);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;t.flipY=tex.flipY;
  t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  if(url)_recolourCache.set(cacheKey,t);
  return t;
}
function findBone(root,name){
  const norm=s=>s.replace(/[^a-zA-Z0-9]/g,'').toLowerCase();
  const target=norm(name);let f=null;
  root.traverse(o=>{if(!f&&norm(o.name)===target)f=o;});
  return f;
}
async function loadCharacter(def){
  const gltf=await loader.loadAsync(def.url);
  const root=gltf.scene;
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    o.material=mats.map(m=>{
      const c=m.clone();c.envMapIntensity=.8; // skin/hair sheen
      if('roughness' in c)c.roughness=clamp(c.roughness??.7,.36,.82);
      if(c.map)c.map.anisotropy=renderer.capabilities.getMaxAnisotropy();
      if(def.tint&&/body/i.test(c.name)&&c.map)c.map=recolourTexture(c.map,def.tint,def.url);
      return c;
    });
    if(o.material.length===1)o.material=o.material[0];
  });
  const bones={};
  for(const n of ['Bip01','Bip01 Pelvis','Bip01 Spine','Bip01 Spine1','Bip01 Spine2','Bip01 Neck','Bip01 Head',
    'Bip01 L Clavicle','Bip01 L UpperArm','Bip01 L Forearm','Bip01 L Hand',
    'Bip01 R Clavicle','Bip01 R UpperArm','Bip01 R Forearm','Bip01 R Hand',
    'Bip01 L Thigh','Bip01 L Calf','Bip01 L Foot','Bip01 R Thigh','Bip01 R Calf','Bip01 R Foot'])
    bones[n.replace('Bip01 ','').replace(' ','')]=findBone(root,n);
  const bind=new Map();
  root.traverse(o=>{if(o.isBone)bind.set(o,{q:o.quaternion.clone(),p:o.position.clone()});});
  const wrap=new THREE.Group();wrap.add(root);scene.add(wrap);
  const shadow=contactShadow(0,0,.85,.85,wrap);
  return {def,root,wrap,shadow,bones,bind,phase:rnd(0,6),heading:0,anim:'idle',speed:0};
}

// ---------- procedural posing, heading-aware ----------
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3();
const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion();
const UP=new THREE.Vector3(0,1,0);
let curHeading=0;
function rotDir(f,s,u){
  const v=new THREE.Vector3(s,u,f);
  v.applyAxisAngle(UP,curHeading);return v.normalize();
}
function aimBone(bone,child,dirWorld,weight=1){
  if(!bone||!child||weight<=0)return;
  bone.updateWorldMatrix(true,false);child.updateWorldMatrix(true,false);
  bone.getWorldPosition(_v1);child.getWorldPosition(_v2);
  _v3.subVectors(_v2,_v1).normalize();
  _q1.setFromUnitVectors(_v3,dirWorld);
  _q2.identity().slerp(_q1,clamp(weight,0,1));
  bone.getWorldQuaternion(_q3);_q3.premultiply(_q2);
  bone.parent.getWorldQuaternion(_q1).invert();
  bone.quaternion.copy(_q1.multiply(_q3));
}
function twistBone(bone,f,s,u,angle){
  if(!bone||!angle)return;
  bone.updateWorldMatrix(true,false);
  _q1.setFromAxisAngle(rotDir(f,s,u),angle);
  bone.getWorldQuaternion(_q3);_q3.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q1).invert();
  bone.quaternion.copy(_q1.multiply(_q3));
}
function pose(ch,anim,t,dt){
  ch.bind.forEach((b,bone)=>{bone.quaternion.copy(b.q);bone.position.copy(b.p);});
  curHeading=ch.heading;
  const B=ch.bones;
  let bob=0,lean=0,sway=0,drop=0;
  const breathe=Math.sin(t*1.5+ch.phase)*.012;
  const armsDown=(f=.06,spread=.17,ef=.22)=>{
    aimBone(B.LUpperArm,B.LForearm,rotDir(f,spread+breathe,-1));
    aimBone(B.RUpperArm,B.RForearm,rotDir(f,-spread-breathe,-1));
    aimBone(B.LForearm,B.LHand,rotDir(ef,.10,-1));
    aimBone(B.RForearm,B.RHand,rotDir(ef,-.10,-1));
  };
  const legsIdle=()=>{
    aimBone(B.LThigh,B.LCalf,rotDir(.015,.055,-1));
    aimBone(B.RThigh,B.RCalf,rotDir(-.015,-.055,-1));
    aimBone(B.LCalf,B.LFoot,rotDir(-.01,.02,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(.01,-.02,-1));
  };
  if(anim==='idle'){
    sway=Math.sin(t*.55+ch.phase)*.03;bob=breathe*.4;
    armsDown();legsIdle();
    twistBone(B.Spine2,1,0,0,breathe*.6);
    twistBone(B.Head,0,0,1,Math.sin(t*.4+ch.phase)*.16);
    twistBone(B.Head,0,1,0,Math.sin(t*.63+ch.phase)*.04);
  }else if(anim==='walk'||anim==='run'){
    const run=anim==='run';
    ch.phase+=dt*(run?10.5:6.4)*(ch.speed?clamp(ch.speed/(run?4.4:2.1),.55,1.25):1);
    const s=Math.sin(ch.phase),c=Math.cos(ch.phase);
    const swing=run?.95:.55,armSwing=run?.85:.42;
    bob=(run?.055:.028)*Math.abs(c)-(run?.02:.008);
    lean=run?.30:.10;sway=s*.045;
    aimBone(B.LThigh,B.LCalf,rotDir(s*swing,.045,-1));
    aimBone(B.RThigh,B.RCalf,rotDir(-s*swing,-.045,-1));
    const kneeL=Math.max(0,-c)*(run?1.5:.75)+Math.max(0,s)*.12;
    const kneeR=Math.max(0,c)*(run?1.5:.75)+Math.max(0,-s)*.12;
    aimBone(B.LCalf,B.LFoot,rotDir(s*swing-kneeL,.03,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(-s*swing-kneeR,-.03,-1));
    aimBone(B.LUpperArm,B.LForearm,rotDir(-s*armSwing,.16,-1));
    aimBone(B.RUpperArm,B.RForearm,rotDir(s*armSwing,-.16,-1));
    aimBone(B.LForearm,B.LHand,rotDir(-s*armSwing+(run?.95:.38),.08,run?-.45:-1));
    aimBone(B.RForearm,B.RHand,rotDir(s*armSwing+(run?.95:.38),-.08,run?-.45:-1));
    twistBone(B.Pelvis,0,0,1,s*.10);
    twistBone(B.Spine2,0,0,1,-s*.13);
    twistBone(B.Head,0,0,1,s*.05);
  }else if(anim==='aim'){
    lean=.07;bob=breathe*.3;sway=.02;
    aimBone(B.LThigh,B.LCalf,rotDir(.34,.10,-1));
    aimBone(B.RThigh,B.RCalf,rotDir(-.40,-.12,-1));
    aimBone(B.LCalf,B.LFoot,rotDir(.05,.04,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(-.12,-.05,-1));
    aimBone(B.RUpperArm,B.RForearm,rotDir(1,-.10,-.12));
    aimBone(B.RForearm,B.RHand,rotDir(1,-.02,-.02));
    aimBone(B.LUpperArm,B.LForearm,rotDir(.92,.34,-.30));
    aimBone(B.LForearm,B.LHand,rotDir(1,-.10,-.04));
    twistBone(B.Spine2,0,0,1,-.16);
    twistBone(B.Head,0,0,1,.10);
    twistBone(B.Head,0,1,0,.05);
  }else if(anim==='handsup'){
    drop=.06;sway=Math.sin(t*7+ch.phase)*.012;
    aimBone(B.LThigh,B.LCalf,rotDir(.22,.09,-1));
    aimBone(B.RThigh,B.RCalf,rotDir(-.18,-.09,-1));
    aimBone(B.LCalf,B.LFoot,rotDir(-.05,.03,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(.02,-.03,-1));
    aimBone(B.LUpperArm,B.LForearm,rotDir(.12,.55,.95));
    aimBone(B.RUpperArm,B.RForearm,rotDir(.12,-.55,.95));
    aimBone(B.LForearm,B.LHand,rotDir(.05,.18,1));
    aimBone(B.RForearm,B.RHand,rotDir(.05,-.18,1));
    twistBone(B.Head,0,1,0,-.10);
  }else if(anim==='crouch'){
    drop=.52;lean=.42;
    aimBone(B.LThigh,B.LCalf,rotDir(.95,.14,-.55));
    aimBone(B.RThigh,B.RCalf,rotDir(.75,-.16,-.75));
    aimBone(B.LCalf,B.LFoot,rotDir(-.55,.05,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(-.35,-.05,-1));
    aimBone(B.LUpperArm,B.LForearm,rotDir(.35,.3,-.85));
    aimBone(B.RUpperArm,B.RForearm,rotDir(.35,-.3,-.85));
    aimBone(B.LForearm,B.LHand,rotDir(.1,.25,.75));
    aimBone(B.RForearm,B.RHand,rotDir(.1,-.25,.75));
    twistBone(B.Head,0,1,0,.22);
  }else if(anim==='duck'){
    drop=.62;lean=.55;
    legsIdle();
    aimBone(B.LUpperArm,B.LForearm,rotDir(.2,.4,-.6));
    aimBone(B.RUpperArm,B.RForearm,rotDir(.2,-.4,-.6));
    aimBone(B.LForearm,B.LHand,rotDir(-.3,.2,.8));
    aimBone(B.RForearm,B.RHand,rotDir(-.3,-.2,.8));
    twistBone(B.Head,0,1,0,.3);
  }else if(anim==='hit'){
    drop=.10;lean=-.38;sway=Math.sin(t*22+ch.phase)*.02;
    legsIdle();
    aimBone(B.LUpperArm,B.LForearm,rotDir(-.5,.75,-.35));
    aimBone(B.RUpperArm,B.RForearm,rotDir(-.35,-.85,-.2));
    aimBone(B.LForearm,B.LHand,rotDir(.25,.3,-.7));
    aimBone(B.RForearm,B.RHand,rotDir(.1,-.35,-.65));
    twistBone(B.Head,0,1,0,-.28);twistBone(B.Spine2,0,0,1,.22);
  }else if(anim==='down'){
    drop=.16;lean=.12;
    aimBone(B.LThigh,B.LCalf,rotDir(.28,.34,-1));
    aimBone(B.RThigh,B.RCalf,rotDir(-.12,-.30,-1));
    aimBone(B.LCalf,B.LFoot,rotDir(.42,.22,-1));
    aimBone(B.RCalf,B.RFoot,rotDir(-.3,-.18,-1));
    aimBone(B.LUpperArm,B.LForearm,rotDir(.55,.95,-.15));
    aimBone(B.RUpperArm,B.RForearm,rotDir(-.45,-.95,-.25));
    aimBone(B.LForearm,B.LHand,rotDir(.9,.45,-.1));
    aimBone(B.RForearm,B.RHand,rotDir(-.8,-.5,-.15));
    twistBone(B.Head,0,0,1,.55);twistBone(B.Head,0,1,0,.18);
  }
  if(lean)twistBone(B.Spine1,0,1,0,lean);
  ch.root.position.y=bob-drop;
  ch.root.position.x=Math.cos(ch.heading)*sway;
  ch.root.position.z=-Math.sin(ch.heading)*sway;
  ch.wrap.updateMatrixWorld(true);
}

// ---------- weapons + duffel props ----------
function buildWeapon(kind){
  const g=new THREE.Group();
  const metal=new THREE.MeshStandardMaterial({color:0x1c1e22,roughness:.3,metalness:.88,envMapIntensity:1.15});
  const wood=new THREE.MeshStandardMaterial({color:0x5a3d24,roughness:.75});
  const gripM=new THREE.MeshStandardMaterial({color:0x2a2320,roughness:.85});
  if(kind==='pistol'){
    box(.032,.042,.19,metal,0,.028,.045,g);
    box(.028,.03,.15,metal,0,-.004,.03,g);
    cyl(.009,.009,.03,metal,0,.03,.15,g,12).rotation.x=Math.PI/2;
    box(.006,.014,.01,metal,0,.056,.13,g);
    const grip=box(.03,.115,.045,gripM,0,-.07,-.028,g);grip.rotation.x=.22;
    const guard=new THREE.Mesh(new THREE.TorusGeometry(.026,.005,8,20,Math.PI),metal);
    guard.position.set(0,-.032,.045);guard.rotation.set(0,Math.PI/2,Math.PI);g.add(guard);
  }else if(kind==='rifle'){
    box(.04,.07,.62,metal,0,.02,.18,g);
    cyl(.014,.014,.3,metal,0,.035,.6,g,12).rotation.x=Math.PI/2;
    box(.035,.16,.05,metal,0,-.11,.14,g).rotation.x=.18;
    box(.04,.09,.24,wood,0,-.01,-.24,g);
    box(.03,.07,.04,gripM,0,-.08,-.05,g).rotation.x=.3;
    box(.012,.05,.02,metal,0,.085,.42,g);
    box(.05,.035,.16,metal,0,.075,.08,g);
  }else{ // shotgun
    cyl(.026,.026,.58,metal,0,.035,.3,g,16).rotation.x=Math.PI/2;
    cyl(.02,.02,.5,metal,0,-.005,.26,g,14).rotation.x=Math.PI/2;
    box(.045,.07,.3,wood,0,-.01,.28,g);
    box(.045,.1,.3,wood,0,-.015,-.22,g).rotation.x=.1;
    box(.035,.09,.045,gripM,0,-.085,-.04,g).rotation.x=.32;
  }
  const flash=new THREE.Mesh(new THREE.ConeGeometry(.07,.24,10),
    new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0}));
  flash.rotation.x=Math.PI/2;
  flash.position.set(0,.035,kind==='pistol'?.26:kind==='rifle'?.82:.68);
  g.add(flash);g.userData.flash=flash;
  g.traverse(o=>{if(o.isMesh&&o!==flash)o.castShadow=true;});
  g.scale.setScalar(.85);
  return g;
}
const WEAPONS=[
  {id:'pistol',name:'PISTOL',mag:12,rate:.24,spread:.012,pellets:1,kick:.05,dmg:34},
  {id:'rifle',name:'RIFLE',mag:30,rate:.11,spread:.03,pellets:1,kick:.035,dmg:23},
  {id:'shotgun',name:'SHOTGUN',mag:6,rate:.85,spread:.085,pellets:6,kick:.13,dmg:14},
];
const weaponMeshes=WEAPONS.map(w=>{const m=buildWeapon(w.id);m.visible=false;scene.add(m);return m;});
function buildDuffel(){
  const g=new THREE.Group();
  const tex=canvasTex(256,256,(x,w,h)=>{
    x.fillStyle='#8f6f42';x.fillRect(0,0,w,h);
    for(let i=0;i<7000;i++){const v=112+Math.random()*42;
      x.fillStyle=`rgb(${v|0},${v*.78|0},${v*.5|0})`;
      x.fillRect(Math.random()*w,Math.random()*h,2,1);}
  },3,1);
  const canvasM=new THREE.MeshStandardMaterial({map:tex,roughness:.92});
  const strapM=new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.85});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.155,.34,8,20),canvasM);
  body.rotation.z=Math.PI/2;body.scale.set(1,1,.88);body.castShadow=true;g.add(body);
  for(const sx of [-.17,.17]){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.158,.016,10,28),strapM);
    band.position.x=sx;band.rotation.y=Math.PI/2;band.scale.set(1,1,.9);g.add(band);
  }
  box(.42,.018,.03,new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:.4,metalness:.7}),0,.15,0,g);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.075,.013,8,20,Math.PI),strapM);
  handle.position.y=.15;g.add(handle);
  g.scale.setScalar(.8);
  return g;
}
const duffel=buildDuffel();scene.add(duffel);
const duffelStrap=cyl(.014,.014,1,new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.85}),0,0,0,scene,8);
const _hp=new THREE.Vector3(),_sp=new THREE.Vector3(),_mid=new THREE.Vector3();
function updatePlayerProps(ch,t,aiming,weaponIdx,recoil){
  weaponMeshes.forEach((m,i)=>{
    m.visible=i===weaponIdx;
    if(!m.visible)return;
    if(ch.bones.RHand)ch.bones.RHand.getWorldPosition(_hp);
    const fwd=new THREE.Vector3(Math.sin(ch.heading),0,Math.cos(ch.heading));
    m.position.copy(_hp).addScaledVector(fwd,.02-recoil*.12);
    m.position.y+=.02+recoil*.05;
    m.rotation.set(-recoil*.7,ch.heading,0,'YXZ');
    m.userData.flash.material.opacity=recoil>.55?.95:0;
    m.userData.flash.scale.setScalar(.8+Math.random()*.7);
  });
  if(ch.bones.Pelvis)ch.bones.Pelvis.getWorldPosition(_hp);
  const side=new THREE.Vector3(Math.cos(ch.heading),0,-Math.sin(ch.heading));
  const back=new THREE.Vector3(-Math.sin(ch.heading),0,-Math.cos(ch.heading));
  duffel.position.copy(_hp).addScaledVector(side,.30).addScaledVector(back,.10);
  duffel.position.y=.55+Math.sin(t*2.1+1)*.008;
  duffel.rotation.set(.08,ch.heading-.5,.10,'YXZ');
  if(ch.bones.Spine2)ch.bones.Spine2.getWorldPosition(_sp);
  _sp.addScaledVector(side,-.10);_sp.y+=.10;
  _mid.addVectors(_sp,duffel.position).multiplyScalar(.5);
  duffelStrap.position.copy(_mid);
  duffelStrap.scale.y=_sp.distanceTo(duffel.position);
  duffelStrap.quaternion.setFromUnitVectors(UP,_v1.subVectors(_sp,duffel.position).normalize());
}

// ---------- audio (synth, no files) ----------
let audioCtx=null,soundOn=true,alarmOsc=null,alarmGain=null;
function audio(){
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume();
  return audioCtx;
}
function noiseBurst(dur,freq,gain,type='lowpass'){
  if(!soundOn)return;
  try{
    const ctx=audio(),n=ctx.sampleRate*dur,buf=ctx.createBuffer(1,n,ctx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const src=ctx.createBufferSource();src.buffer=buf;
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;
    const g=ctx.createGain();g.gain.value=gain;
    src.connect(f).connect(g).connect(ctx.destination);src.start();
  }catch(e){}
}
function tone(freq,dur,gain,type='sine',slide=0){
  if(!soundOn)return;
  try{
    const ctx=audio(),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;o.frequency.value=freq;
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,ctx.currentTime+dur);
    g.gain.setValueAtTime(gain,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+dur);
    o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+dur);
  }catch(e){}
}
const sfx={
  shot:()=>{noiseBurst(.16,900,.5);tone(120,.12,.35,'triangle',45);},
  glass:()=>{noiseBurst(.4,5200,.32,'highpass');tone(2400,.25,.08,'sine',1400);},
  collect:()=>{tone(880,.12,.16);setTimeout(()=>tone(1320,.18,.16),80);},
  reload:()=>{noiseBurst(.07,1800,.15);setTimeout(()=>noiseBurst(.07,1200,.18),220);},
  click:()=>tone(600,.05,.08,'square'),
  win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.35,.18),i*140)),
  lose:()=>[392,330,262].forEach((f,i)=>setTimeout(()=>tone(f,.4,.18,'triangle'),i*180)),
  copShot:()=>{noiseBurst(.13,750,.34);tone(105,.1,.22,'triangle',42);},
  hit:()=>tone(1750,.045,.10,'square'),
  hurt:()=>{tone(90,.16,.32,'triangle',55);noiseBurst(.08,420,.2);},
  radio:()=>{tone(1250,.05,.07,'square');setTimeout(()=>tone(950,.05,.07,'square'),75);},
  siren:()=>{[660,880,660,880,660,880].forEach((f,i)=>setTimeout(()=>tone(f,.34,.075,'triangle'),i*330));},
};
function setAlarm(on){
  if(on&&soundOn&&!alarmOsc){
    try{
      const ctx=audio();
      alarmOsc=ctx.createOscillator();alarmGain=ctx.createGain();
      alarmOsc.type='triangle';alarmGain.gain.value=.045;
      const lfo=ctx.createOscillator(),lg=ctx.createGain();
      lfo.frequency.value=.55;lg.gain.value=260;
      alarmOsc.frequency.value=820;
      lfo.connect(lg).connect(alarmOsc.frequency);
      alarmOsc.connect(alarmGain).connect(ctx.destination);
      alarmOsc.start();lfo.start();alarmOsc._lfo=lfo;
    }catch(e){}
  }else if(!on&&alarmOsc){
    try{alarmOsc.stop();alarmOsc._lfo.stop();}catch(e){}
    alarmOsc=null;
  }
}

// ---------- game state ----------
const state={
  mode:'menu', // menu | play | pause | end
  charIndex:clamp(parseInt(params.get('char')||'0'),0,2),
  loot:0,smashed:0,alarm:false,stars:0,time:120,health:100,lastHurt:-99,
  wave:0,copTimer:0,violence:0,peopleDown:0,copsDown:0,dead:false,shake:0,
  weapon:0,ammo:WEAPONS.map(w=>w.mag),reloading:0,cool:0,recoil:0,
  aiming:false,firing:false,
};
const player={ch:null,pos:new THREE.Vector3(0,0,2.3),heading:Math.PI,speed:0,anim:'idle'};
let camYaw=0,camPitch=.25,camDist=4.15;
const players=[null,null,null];
const npcs=[];
const cops=[];let copsReady=false;
const shards=[],tracers=[],casings=[];
const raycaster=new THREE.Raycaster();

function toast(msg,ms=1800){
  const el=$('toast');el.textContent=msg;el.classList.add('on');
  clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove('on'),ms);
}
function prompt(msg){
  const el=$('prompt');
  if(msg){el.textContent=msg;el.classList.add('on');}
  else el.classList.remove('on');
}
function fmt(n){return '$'+n.toLocaleString('en-US');}
function refreshHUD(){
  $('cash').textContent=fmt(state.loot);
  $('stars').textContent='★★★★★'.slice(0,state.stars)+'☆☆☆☆☆'.slice(0,5-state.stars);
  const aliveCops=cops.filter(c=>c.active&&c.health>0).length;
  $('copCount').textContent=state.alarm?('Police: '+aliveCops+(state.wave?' · Wave '+state.wave:'')):'';
  $('healthFill').style.width=clamp(state.health,0,100)+'%';
  $('healthFill').style.background=state.health>55?'#58d977':state.health>28?'#ffb84d':'#ff5252';
  $('healthText').textContent='Health '+Math.ceil(clamp(state.health,0,100));
  const t=Math.max(0,Math.ceil(state.time));
  $('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('timer').style.color=state.time<25?'#ff6b6b':'#fff';
  $('timerFill').style.width=(state.time/120*100)+'%';
  $('checklist').textContent=`Cases ${state.smashed}/9 · Duffel ${fmt(state.loot)} / $40,000`+
    (state.loot>=40000?' · ESCAPE through the exit door':'');
  $('objective').textContent=state.loot>=40000
    ?'Escape through the glowing exit door!'
    :'Smash the cases. Grab $40,000.';
  const w=WEAPONS[state.weapon];
  $('weaponName').textContent=w.name;
  $('ammo').textContent=state.ammo[state.weapon]+' / '+w.mag;
  $('ammoPips').textContent='▮'.repeat(Math.min(state.ammo[state.weapon],30));
  $('reloadHint').textContent=state.reloading>0?'Reloading…':'R to reload';
}

// ---------- collision ----------
function collide(pos,r=.34){
  pos.x=clamp(pos.x,-ROOM.x+r,ROOM.x-r);
  pos.z=clamp(pos.z,-ROOM.z+r,ROOM.z-.15);
  for(const c of colliders){
    if(pos.x>c.minX-r&&pos.x<c.maxX+r&&pos.z>c.minZ-r&&pos.z<c.maxZ+r){
      const dxl=pos.x-(c.minX-r),dxr=(c.maxX+r)-pos.x;
      const dzl=pos.z-(c.minZ-r),dzr=(c.maxZ+r)-pos.z;
      const m=Math.min(dxl,dxr,dzl,dzr);
      if(m===dxl)pos.x=c.minX-r;else if(m===dxr)pos.x=c.maxX+r;
      else if(m===dzl)pos.z=c.minZ-r;else pos.z=c.maxZ+r;
    }
  }
}
function angleLerp(a,b,t){
  let d=(b-a)%(Math.PI*2);
  if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;
  return a+d*clamp(t,0,1);
}

// ---------- input ----------
const keys={};
addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true;
  if(state.mode!=='play')return;
  if(e.key==='1')switchWeapon(0);
  if(e.key==='2')switchWeapon(1);
  if(e.key==='3')switchWeapon(2);
  if(e.key.toLowerCase()==='q')switchWeapon((state.weapon+1)%3);
  if(e.key.toLowerCase()==='r')reload();
  if(e.key.toLowerCase()==='p')pauseGame();
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let joyVec={x:0,y:0},joyId=null;
const stick=$('stick'),knob=$('stickKnob');
function stickMove(e){
  const r=stick.getBoundingClientRect();
  let dx=(e.clientX-(r.left+r.width/2))/(r.width/2);
  let dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
  const m=Math.hypot(dx,dy);
  if(m>1){dx/=m;dy/=m;}
  joyVec={x:dx,y:dy};
  knob.style.transform=`translate(calc(-50% + ${dx*32}px),calc(-50% + ${dy*32}px))`;
}
stick.addEventListener('pointerdown',e=>{joyId=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)stickMove(e);});
const stickEnd=e=>{if(e.pointerId===joyId){joyId=null;joyVec={x:0,y:0};
  knob.style.transform='translate(-50%,-50%)';}};
stick.addEventListener('pointerup',stickEnd);
stick.addEventListener('pointercancel',stickEnd);
// camera drag on canvas (right side / mouse), click to shoot
let dragId=null,dragMoved=0,lastPX=0,lastPY=0,mouseDownAt=0;
const cv=$('game');
cv.addEventListener('pointerdown',e=>{
  if(state.mode!=='play')return;
  dragId=e.pointerId;dragMoved=0;lastPX=e.clientX;lastPY=e.clientY;
  mouseDownAt=performance.now();
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId!==dragId||state.mode!=='play')return;
  const dx=e.clientX-lastPX,dy=e.clientY-lastPY;
  dragMoved+=Math.abs(dx)+Math.abs(dy);
  camYaw-=dx*.0062;
  camPitch=clamp(camPitch+dy*.0045,.06,.95);
  lastPX=e.clientX;lastPY=e.clientY;
});
cv.addEventListener('pointerup',e=>{
  if(e.pointerId!==dragId)return;
  dragId=null;
  if(state.mode==='play'&&dragMoved<7&&performance.now()-mouseDownAt<350&&e.pointerType==='mouse')
    shoot();
});
cv.addEventListener('wheel',e=>{
  if(state.mode==='play')camDist=clamp(camDist*(1+Math.sign(e.deltaY)*.09),3.6,8.5);
},{passive:true});
const fireBtn=$('btnFire');
fireBtn.addEventListener('pointerdown',e=>{e.preventDefault();state.firing=true;state.aiming=true;});
['pointerup','pointerleave','pointercancel'].forEach(ev=>
  fireBtn.addEventListener(ev,()=>{state.firing=false;}));
$('btnWeapon').onclick=()=>switchWeapon((state.weapon+1)%3);
$('btnReload').onclick=()=>reload();
$('btnPause').onclick=()=>pauseGame();
function toggleSound(){
  soundOn=!soundOn;
  $('btnSound').textContent=soundOn?'Sound on':'Sound off';
  $('btnSoundMenu').textContent='Sound: '+(soundOn?'On':'Off');
  if(!soundOn)setAlarm(false);
  else if(state.alarm&&state.mode==='play')setAlarm(true);
}
$('btnSound').onclick=toggleSound;
$('btnSoundMenu').onclick=toggleSound;
function cycleQuality(){
  quality=(quality+1)%3;autoLevel=0;applyQuality();sfx.click();
}
$('btnQuality').onclick=cycleQuality;
$('btnQualityMenu').onclick=cycleQuality;
document.querySelectorAll('.charBtn').forEach(b=>b.onclick=()=>{
  state.charIndex=+b.dataset.char;
  document.querySelectorAll('.charBtn').forEach((x,i)=>x.classList.toggle('selected',i===state.charIndex));
  syncPlayerVisibility();sfx.click();
});


// ---------- combat: health, cops, shootable people ----------
function updateStars(){
  if(!state.alarm){state.stars=0;return;}
  let s=1;
  if(state.smashed>=3||state.loot>=20000)s=2;
  if(state.violence>=1||state.loot>=40000)s=Math.max(s,3);
  if(state.copsDown>=1||state.peopleDown>=2)s=Math.max(s,4);
  if(state.copsDown>=3||state.peopleDown>=4||(state.loot>=40000&&state.copsDown>=1))s=5;
  if(s>state.stars){state.stars=s;toast('Wanted level '+s+' — more police coming!');sfx.radio();}
  else state.stars=s;
}
function hitmarker(down=false){
  const el=$('hitmarker');el.classList.remove('on','down');void el.offsetWidth;
  el.classList.add('on');if(down)el.classList.add('down');
  clearTimeout(hitmarker._t);hitmarker._t=setTimeout(()=>el.classList.remove('on','down'),down?420:180);
  sfx.hit();
}
const puffs=[];
function impactPuff(p){
  for(let i=0;i<7;i++){
    const m=new THREE.Mesh(new THREE.SphereGeometry(rnd(.018,.04),8,6),
      new THREE.MeshBasicMaterial({color:0xf2ede2,transparent:true,opacity:.75}));
    m.position.copy(p);scene.add(m);
    puffs.push({m,vx:rnd(-.7,.7),vy:rnd(.2,1.1),vz:rnd(-.7,.7),life:.38});
  }
}
function personHit(origin,dir,maxDist){
  let best=null;
  for(const n of [...npcs,...cops]){
    if(n.health<=0||(n.isCop&&!n.active))continue;
    // closest point on ray to the person's vertical body axis
    const cx=n.pos.x-origin.x,cz=n.pos.z-origin.z;
    const along=cx*dir.x+cz*dir.z;
    if(along<.4||along>maxDist)continue;
    const px=origin.x+dir.x*along,pz=origin.z+dir.z*along,py=origin.y+dir.y*along;
    const radial=Math.hypot(px-n.pos.x,pz-n.pos.z);
    if(radial<.36&&py>-.1&&py<1.86&&(!best||along<best.along))
      best={n,along,point:new THREE.Vector3(px,clamp(py,.15,1.8),pz),head:py>1.42};
  }
  return best;
}
function pickFallYaw(pos,heading){
  // Body rotates about the feet and lands behind the facing direction;
  // choose the nearby yaw whose landing strip avoids counters and walls.
  let best=heading,bestScore=1e9;
  for(const off of [0,.7,-.7,1.4,-1.4,2.2,-2.2,Math.PI]){
    const yaw=heading+off;let score=Math.abs(off)*.6;
    for(const d of [.45,.95,1.45,1.8]){
      const x=pos.x-Math.sin(yaw)*d,z=pos.z-Math.cos(yaw)*d;
      if(Math.abs(x)>ROOM.x-.35||z<-ROOM.z+.35||z>ROOM.z-.2)score+=4;
      for(const c of colliders)
        if(x>c.minX-.28&&x<c.maxX+.28&&z>c.minZ-.28&&z<c.maxZ+.28)score+=3;
    }
    if(score<bestScore){bestScore=score;best=yaw;}
  }
  return best;
}
function fallYawBlend(heading,fallYaw,fall){
  let d=(fallYaw-heading)%(Math.PI*2);
  if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;
  return heading+d*Math.min(1,fall*1.6);
}
function damagePerson(n,dmg,point,head=false){
  if(n.health<=0)return;
  n.health-=dmg*(head?2:1);
  n.flinch=.32;
  impactPuff(point);
  if(n.health<=0){
    n.health=0;n.state='down';n.fall=0;n.fallYaw=pickFallYaw(n.pos,n.ch.heading);
    n.bubble.style.display='none';if(n.ch.shadow)n.ch.shadow.visible=false;
    state.peopleDown++;state.violence++;
    if(n.isCop){state.copsDown++;toast('Officer down! Wanted level rising');}
    else toast(n.def.role==='guard'?'Guard down!':'Civilian down! Police are coming');
    hitmarker(true);updateStars();
  }else{
    hitmarker(false);
    if(n.isCop){say(n,['Officer hit!','I need backup!','Cover me!'][Math.floor(rnd(0,3))],2.2);n.coverT=Math.min(n.coverT,.4);}
    else if(n.def.role==='guard'){n.state='confront';say(n,'You will regret that!',2.4);}
    else{n.state='flee';say(n,['Please stop!','Help!','Do not shoot!'][Math.floor(rnd(0,3))],2.6);}
    state.violence++;updateStars();
  }
  refreshHUD();
}
function damagePlayer(dmg){
  if(state.mode!=='play'||state.dead)return;
  state.health-=dmg;state.lastHurt=clock.elapsedTime;state.shake=Math.min(1,state.shake+.55);
  const el=$('damageFlash');el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
  sfx.hurt();refreshHUD();
  if(state.health<=0){
    state.health=0;state.dead=true;player.anim='down';
    player.fallYaw=pickFallYaw(player.pos,player.heading);
    setTimeout(()=>endGame(false,'The police stopped you in the store.'),900);
  }
}
function makeCopProps(ch){
  const navy=new THREE.MeshStandardMaterial({color:0x14264d,roughness:.72});
  const black=new THREE.MeshStandardMaterial({color:0x11151d,roughness:.62});
  const gold=new THREE.MeshStandardMaterial({color:0xd8a83c,roughness:.28,metalness:.85});
  const g=new THREE.Group();ch.wrap.add(g);
  // peaked cap
  const cap=cyl(.125,.14,.10,navy,0,1.745,0,g,20);
  const brim=box(.17,.02,.12,black,0,1.705,.14,g);brim.rotation.x=.08;
  box(.05,.05,.012,gold,0,1.755,.135,g,false);
  // tactical vest front/back + badge + belt + radio
  box(.42,.52,.07,black,0,1.18,.17,g);
  box(.42,.52,.07,black,0,1.18,-.17,g);
  box(.34,.045,.075,new THREE.MeshStandardMaterial({color:0x9fb4cc,roughness:.45}),0,1.32,.175,g,false);
  box(.07,.09,.02,gold,-.13,1.38,.215,g,false);
  box(.4,.09,.3,black,0,.88,0,g);
  box(.07,.14,.05,black,.24,1.28,.12,g);
  cyl(.008,.008,.2,black,.24,1.45,.12,g,6);
  // red/blue shoulder lights (flash in update)
  const rl=new THREE.Mesh(new THREE.SphereGeometry(.032,10,8),new THREE.MeshBasicMaterial({color:0xff3344}));
  rl.position.set(-.27,1.48,0);g.add(rl);
  const bl=new THREE.Mesh(new THREE.SphereGeometry(.032,10,8),new THREE.MeshBasicMaterial({color:0x3388ff}));
  bl.position.set(.27,1.48,0);g.add(bl);
  return {group:g,rl,bl};
}
function spawnWave(){
  if(state.mode!=='play'||state.dead)return;
  state.wave++;
  const want=Math.min(1+state.wave,5);
  let spawned=0;
  for(const c of cops){
    if(spawned>=want)break;
    if(c.active&&c.health>0)continue;
    const slot=spawned;
    c.active=true;c.health=95+state.wave*12;c.maxHealth=c.health;
    c.state='enter';c.fall=0;c.flinch=0;c.burst=0;c.shootT=rnd(1.2,2.2);c.coverT=rnd(2,4);
    c.pos.set((slot-(want-1)/2)*1.15,0,8.6+ (slot%2)*.9);
    c.ch.heading=Math.PI;c.ch.wrap.visible=true;c.ch.wrap.rotation.set(0,Math.PI,0);
    c.weapon.visible=true;
    c.cover=COP_COVERS[(state.wave*2+slot)%COP_COVERS.length];
    spawned++;
  }
  if(spawned){
    toast('Police wave '+state.wave+' — '+spawned+' officer'+(spawned>1?'s':'')+' entering!');
    sfx.siren();sfx.radio();
    const first=cops.find(c=>c.active&&c.health>0);
    if(first)say(first,'Police! Drop the weapon!',3);
  }else state.copTimer=3;
  refreshHUD();
}
function lineBlocked(x1,z1,x2,z2){
  for(const c of colliders){
    // segment vs AABB (slab test), shrunk so cover edges do not block everything
    const minX=c.minX+.08,maxX=c.maxX-.08,minZ=c.minZ+.08,maxZ=c.maxZ-.08;
    const dx=x2-x1,dz=z2-z1;let t0=.06,t1=.94,ok=true;
    for(const [p,d,lo,hi] of [[x1,dx,minX,maxX],[z1,dz,minZ,maxZ]]){
      if(Math.abs(d)<1e-6){if(p<lo||p>hi){ok=false;break;}}
      else{let ta=(lo-p)/d,tb=(hi-p)/d;if(ta>tb)[ta,tb]=[tb,ta];
        t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1){ok=false;break;}}
    }
    if(ok)return true;
  }
  return false;
}
function copShoot(c){
  const from=new THREE.Vector3(c.pos.x,1.42,c.pos.z)
    .addScaledVector(new THREE.Vector3(Math.sin(c.ch.heading),0,Math.cos(c.ch.heading)),.55);
  const dist=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z);
  const moving=player.speed>2.8?.16:player.speed>.4?.08:0;
  const hitChance=clamp(.62-dist*.035-moving+state.stars*.025,.14,.62);
  const hit=Math.random()<hitChance&&!state.dead;
  const end=new THREE.Vector3(player.pos.x+rnd(-1,1)*(hit?.16:.75),
    hit?rnd(.85,1.45):rnd(.4,1.8),player.pos.z+rnd(-1,1)*(hit?.16:.75));
  const tg=new THREE.BufferGeometry().setFromPoints([from,end]);
  const tr=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0xffd9c4,transparent:true,opacity:.55}));
  scene.add(tr);tracers.push({m:tr,life:.05});
  c.recoil=1;sfx.copShot();
  if(hit)damagePlayer(rnd(4,8)+state.wave*.7);
}
function updateCop(c,t,dt){
  if(!c.active)return;
  let anim='idle';
  const distP=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z);
  // flashing shoulder lights
  const ph=Math.sin(t*9+c.seed*20)>0;
  c.props.rl.material.color.setHex(ph?0xff3344:0x551118);
  c.props.bl.material.color.setHex(ph?0x113366:0x3388ff);
  if(c.health<=0){
    c.fall=Math.min(1,(c.fall||0)+dt*2.6);
    anim='down';c.weapon.visible=false;c.bubble.style.display='none';
  }else if(c.flinch>0){
    c.flinch-=dt;anim='hit';
    c.ch.heading=angleLerp(c.ch.heading,Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),dt*8);
  }else if(state.mode==='play'&&!state.dead){
    if(c.state==='enter'){
      const tx=clamp(c.pos.x,-.8,.8);
      if(moveNpc(c,tx,4.55,3.2,dt,true))c.state='advance';
      else anim='run';
      if(Math.random()<dt*.3)say(c,'Police! Hands up!',2.2);
    }else{
      const los=!lineBlocked(c.pos.x,c.pos.z,player.pos.x,player.pos.z);
      c.coverT-=dt;
      if(c.state==='advance'){
        const [cx,cz]=c.cover;
        if(moveNpc(c,cx,cz,2.7,dt))c.state='combat';
        else anim='run';
        if(distP<4.2&&los)c.state='combat';
      }
      if(c.state==='combat'){
        c.ch.heading=angleLerp(c.ch.heading,Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),dt*9);
        if(!los||distP>8.5){
          // reposition to a fresh cover point nearer the player
          const sorted=[...COP_COVERS].sort((a,b)=>
            Math.hypot(a[0]-player.pos.x,a[1]-player.pos.z)-Math.hypot(b[0]-player.pos.x,b[1]-player.pos.z));
          c.cover=sorted[Math.floor(rnd(0,3))];c.state='advance';
        }else if(distP>5.2&&c.coverT<=0){
          c.state='advance';c.coverT=rnd(2.5,4.5);
          const sorted=[...COP_COVERS].sort((a,b)=>
            Math.hypot(a[0]-player.pos.x,a[1]-player.pos.z)-Math.hypot(b[0]-player.pos.x,b[1]-player.pos.z));
          c.cover=sorted[Math.floor(rnd(0,2))];
        }else{
          anim=(c.coverT%3.4)<.8?'crouch':'aim';
          c.shootT-=dt;
          if(c.burst>0){
            c.burstT-=dt;
            if(c.burstT<=0){copShoot(c);c.burst--;c.burstT=.17;}
          }else if(c.shootT<=0&&anim==='aim'){
            c.burst=3;c.burstT=0;c.shootT=rnd(1.5,2.6)-Math.min(.7,state.stars*.12);
            if(Math.random()<.35)say(c,['Drop it!','Stop shooting!','You are surrounded!'][Math.floor(rnd(0,3))],2);
          }
        }
      }
    }
  }
  c.ch.wrap.position.copy(c.pos);
  const cYaw=c.health<=0?fallYawBlend(c.ch.heading,c.fallYaw??c.ch.heading,c.fall||0):c.ch.heading;
  c.ch.wrap.rotation.set(-(c.fall||0)*Math.PI/2*.92,cYaw,(c.fall||0)*.14,'YXZ');
  if(c.health<=0)c.ch.wrap.position.y=.17*(c.fall||0);
  pose(c.ch,anim,t,dt);
  // cop pistol follows right hand
  if(c.active&&c.health>0){
    c.recoil=Math.max(0,(c.recoil||0)-dt*7);
    if(c.ch.bones.RHand)c.ch.bones.RHand.getWorldPosition(_hp);
    const fwd=new THREE.Vector3(Math.sin(c.ch.heading),0,Math.cos(c.ch.heading));
    c.weapon.position.copy(_hp).addScaledVector(fwd,.02);
    c.weapon.position.y+=.02;
    c.weapon.rotation.set(-c.recoil*.6,c.ch.heading,0,'YXZ');
    c.weapon.userData.flash.material.opacity=c.recoil>.55?.95:0;
    c.weapon.visible=anim==='aim'||anim==='run'||anim==='crouch'||c.state==='enter';
  }
  const now=performance.now()/1000;
  if(now<c.bubbleUntil&&c.health>0){
    _v1.set(c.pos.x,2.1,c.pos.z).project(camera);
    if(_v1.z<1){c.bubble.style.display='block';
      c.bubble.style.left=((_v1.x*.5+.5)*innerWidth)+'px';
      c.bubble.style.top=((-_v1.y*.5+.5)*innerHeight)+'px';}
    else c.bubble.style.display='none';
  }else c.bubble.style.display='none';
}

// ---------- actions ----------
function switchWeapon(i){
  if(i===state.weapon||state.mode!=='play')return;
  state.weapon=i;state.reloading=0;sfx.click();refreshHUD();
}
function reload(){
  const w=WEAPONS[state.weapon];
  if(state.mode!=='play'||state.reloading>0||state.ammo[state.weapon]===w.mag)return;
  state.reloading=1.15;sfx.reload();refreshHUD();
}
function triggerAlarm(){
  if(state.alarm)return;
  state.alarm=true;state.stars=1;setAlarm(true);
  toast('ALARM! Police are on their way!');
  sfx.siren();state.copTimer=4.5;
  npcs.forEach(n=>{
    if(n.health<=0)return;
    if(n.def.role==='customer'){n.state='flee';say(n,['Please, take the jewellery, not us!','Oh no!','Do not hurt us!'][Math.floor(rnd(0,3))],3.2);}
    if(n.def.role==='assistant'){n.state='duck';say(n,'Please, just take it all!',3.2);}
    if(n.def.role==='guard'){n.state='confront';say(n,'Stop! Drop the weapon!',3.2);}
  });
  refreshHUD();
}
function say(npc,text,secs=2.6){
  npc.bubble.textContent=text;npc.bubbleUntil=performance.now()/1000+secs;
  npc.bubble.style.display='block';
}
function smashCase(c){
  if(c.smashed)return;
  c.smashed=true;state.smashed++;
  c.glass.visible=false;
  sfx.glass();triggerAlarm();
  updateStars();
  // glass shards burst + persistent floor shards
  const shardMat=new THREE.MeshPhysicalMaterial({color:0xcfeef7,transparent:true,opacity:.55,
    roughness:.08,envMapIntensity:1.6,side:THREE.DoubleSide});
  for(let i=0;i<26;i++){
    const s=new THREE.Mesh(new THREE.TetrahedronGeometry(rnd(.02,.06)),shardMat);
    s.position.set(c.x+rnd(-.8,.8),rnd(.95,1.45),c.z+rnd(-.3,.3));
    s.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));
    scene.add(s);
    shards.push({m:s,vx:rnd(-1.4,1.4),vy:rnd(.5,2.4),vz:rnd(-1.4,1.4),
      rx:rnd(-6,6),rz:rnd(-6,6),rest:false});
  }
  toast('Case smashed — walk over the jewellery!');
  refreshHUD();
}
function collectCase(c){
  c.collected=true;c.loot.visible=false;
  state.loot+=c.value;sfx.collect();
  toast('+'+fmt(c.value)+'  ·  Duffel '+fmt(state.loot));updateStars();
  duffel.scale.setScalar(.8+Math.min(.35,state.loot/40000*.35));
  refreshHUD();
}
function shoot(){
  if(state.mode!=='play'||state.cool>0||state.reloading>0)return;
  const w=WEAPONS[state.weapon];
  if(state.ammo[state.weapon]<=0){tone(1400,.05,.1,'square');reload();return;}
  state.ammo[state.weapon]--;state.cool=w.rate;state.recoil=1;
  state.aiming=true;sfx.shot();triggerAlarm();
  const fwd=new THREE.Vector3();camera.getWorldDirection(fwd);
  const origin=camera.position.clone().addScaledVector(fwd,.4);
  const glassMeshes=[];
  cases.forEach(c=>{if(!c.smashed)c.glass.traverse(o=>{if(o.isMesh)glassMeshes.push(o);});});
  for(let p=0;p<w.pellets;p++){
    const dir=fwd.clone();
    dir.x+=rnd(-w.spread,w.spread);dir.y+=rnd(-w.spread,w.spread)*.7;dir.z+=rnd(-w.spread,w.spread);
    dir.normalize();
    raycaster.set(origin,dir);raycaster.far=30;
    const hits=raycaster.intersectObjects(glassMeshes,false);
    const glassDist=hits.length?hits[0].distance:30;
    const person=personHit(origin,dir,glassDist);
    let end=origin.clone().addScaledVector(dir,18);
    if(person){end=person.point;damagePerson(person.n,w.dmg,person.point,person.head);}
    else if(hits.length){end=hits[0].point;smashCase(hits[0].object.userData.case);}
    // tracer
    const tg=new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(player.pos.x,1.42,player.pos.z).addScaledVector(
        new THREE.Vector3(Math.sin(player.heading),0,Math.cos(player.heading)),.55),end]);
    const tr=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0xffe9a8,transparent:true,opacity:.6}));
    scene.add(tr);tracers.push({m:tr,life:.05});
  }
  // casing
  const casing=cyl(.008,.008,.03,M.brass,player.pos.x,1.35,player.pos.z,scene,8);
  casings.push({m:casing,vx:rnd(.6,1.4)*(Math.random()<.5?-1:1),vy:rnd(1.4,2.2),vz:rnd(-.5,.5),rest:false});
  camPitch=clamp(camPitch-w.kick*.35,.06,.95);
  if(state.ammo[state.weapon]===0)setTimeout(()=>reload(),260);
  refreshHUD();
}
function pauseGame(){
  if(state.mode==='play'){state.mode='pause';setAlarm(false);
    $('menu').classList.remove('hidden');$('btnStart').textContent='Resume';}
  else if(state.mode==='pause'){startGame(true);}
}
function endGame(won,reason){
  state.mode='end';state.firing=false;setAlarm(false);
  $('hud').classList.add('hidden');
  $('endScreen').classList.remove('hidden');
  $('endTitle').textContent=won?'You got away':state.dead?'Stopped by police':'Lockdown';
  const bonus=won?Math.round(state.time)*25:0;
  $('endText').textContent=reason+(won
    ?` Loot ${fmt(state.loot)} plus a ${fmt(bonus)} speed bonus. Total ${fmt(state.loot+bonus)}.`
    :` You had ${fmt(state.loot)} in the duffel.`);
  if(won)sfx.win();else sfx.lose();
}
function resetGame(){
  state.loot=0;state.smashed=0;state.alarm=false;state.stars=0;state.time=120;
  state.health=100;state.wave=0;state.copTimer=0;state.violence=0;
  state.peopleDown=0;state.copsDown=0;state.dead=false;state.shake=0;player.anim='idle';
  state.weapon=0;state.ammo=WEAPONS.map(w=>w.mag);state.reloading=0;state.cool=0;
  player.pos.set(0,0,2.3);player.heading=Math.PI;player.speed=0;
  camYaw=0;camPitch=.25;camDist=4.15;
  cases.forEach(c=>{c.smashed=false;c.collected=false;c.glass.visible=true;c.loot.visible=true;});
  shards.forEach(s=>scene.remove(s.m));shards.length=0;
  casings.forEach(s=>scene.remove(s.m));casings.length=0;
  duffel.scale.setScalar(.8);
  npcs.forEach((n,i)=>{
    n.pos.set(n.def.x,0,n.def.z);n.state='browse';n.wpIndex=0;n.wait=rnd(0,2);
    n.health=n.maxHealth;n.fall=0;n.flinch=0;
    n.ch.wrap.rotation.set(0,n.ch.heading,0);n.ch.wrap.position.y=0;
    if(n.ch.shadow)n.ch.shadow.visible=true;
    n.bubble.style.display='none';
  });
  cops.forEach(c=>{c.active=false;c.health=c.maxHealth;c.fall=0;c.flinch=0;
    c.ch.wrap.visible=false;c.weapon.visible=false;c.bubble.style.display='none';
    c.pos.set(0,0,9);c.ch.wrap.rotation.set(0,Math.PI,0);});
  setAlarm(false);refreshHUD();
}
function syncPlayerVisibility(){
  players.forEach((p,i)=>{if(p)p.wrap.visible=i===state.charIndex;});
  player.ch=players[state.charIndex];
}
function startGame(resume=false){
  if(!player.ch)return;
  if(!resume&&state.mode!=='pause')resetGame();
  state.mode='play';
  $('menu').classList.add('hidden');
  $('endScreen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('btnStart').textContent='Start the job';
  if(state.alarm)setAlarm(true);
  audio();refreshHUD();
}
$('btnStart').onclick=()=>startGame(state.mode==='pause');
$('btnRestart').onclick=()=>{resetGame();startGame();};

// ---------- NPC behaviour ----------
function moveNpc(n,tx,tz,speed,dt,free=false){
  const dx=tx-n.pos.x,dz=tz-n.pos.z,d=Math.hypot(dx,dz);
  if(d<.12){n.ch.speed=0;return true;}
  const targetHeading=Math.atan2(dx,dz);
  n.ch.heading=angleLerp(n.ch.heading,targetHeading,dt*7);
  const step=Math.min(d,speed*dt);
  n.pos.x+=Math.sin(n.ch.heading)*step;
  n.pos.z+=Math.cos(n.ch.heading)*step;
  if(!free)collide(n.pos,.3);
  n.ch.speed=speed;
  return false;
}
function updateNpc(n,t,dt){
  const role=n.def.role;
  let anim='idle';
  if(n.health<=0){
    n.fall=Math.min(1,(n.fall||0)+dt*2.6);
    n.ch.wrap.position.copy(n.pos);n.ch.wrap.position.y=.17*n.fall;
    n.ch.wrap.rotation.set(-n.fall*Math.PI/2*.92,
      fallYawBlend(n.ch.heading,n.fallYaw??n.ch.heading,n.fall),n.fall*.14,'YXZ');
    pose(n.ch,'down',t,dt);n.bubble.style.display='none';return;
  }
  if(n.flinch>0){n.flinch-=dt;anim='hit';
    n.ch.wrap.position.copy(n.pos);n.ch.wrap.rotation.y=n.ch.heading;
    pose(n.ch,anim,t,dt);
    const now2=performance.now()/1000;
    if(now2<n.bubbleUntil){_v1.set(n.pos.x,2.05,n.pos.z).project(camera);
      if(_v1.z<1){n.bubble.style.display='block';
        n.bubble.style.left=((_v1.x*.5+.5)*innerWidth)+'px';
        n.bubble.style.top=((-_v1.y*.5+.5)*innerHeight)+'px';}}
    return;
  }
  if(state.mode==='menu'||state.mode==='end'){
    anim='idle';
  }else if(n.state==='browse'){
    if(n.wait>0){n.wait-=dt;anim='idle';}
    else{
      const wp=n.def.wp[n.wpIndex%n.def.wp.length];
      if(moveNpc(n,wp[0],wp[1],role==='guard'?1.15:.85,dt)){
        n.wpIndex++;n.wait=rnd(1.6,3.6);
        if(Math.random()<.3)say(n,n.def.line,2.4);
      }else anim='walk';
    }
  }else if(n.state==='flee'){
    const corner=n.pos.x<0?[-6.9,-4.6]:[6.9,-4.6];
    if(moveNpc(n,corner[0]+(n.seed-.5)*1.6,corner[1]+n.seed*.8,3.1,dt)){
      n.state='handsup';
    }else anim='run';
  }else if(n.state==='handsup'){
    anim=Math.sin(t*.7+n.seed*9)>.25?'handsup':'crouch';
    n.ch.heading=angleLerp(n.ch.heading,
      Math.atan2(player.pos.x-n.pos.x,player.pos.z-n.pos.z),dt*4);
  }else if(n.state==='duck'){
    anim='duck';
  }else if(n.state==='confront'){
    const d=Math.hypot(player.pos.x-n.pos.x,player.pos.z-n.pos.z);
    const aimDir=new THREE.Vector3(Math.sin(player.heading),0,Math.cos(player.heading));
    const toGuard=new THREE.Vector3(n.pos.x-player.pos.x,0,n.pos.z-player.pos.z).normalize();
    const aimingAtGuard=state.aiming&&aimDir.dot(toGuard)>.86&&d<7;
    if(aimingAtGuard){
      if(n.state!=='backoff'){n.state='backoff';say(n,'Okay! Okay! Take it all!',3);}
    }else if(d>2.3){
      moveNpc(n,player.pos.x,player.pos.z,2.2,dt);anim='walk';
    }else{
      anim='idle';
      n.ch.heading=angleLerp(n.ch.heading,
        Math.atan2(player.pos.x-n.pos.x,player.pos.z-n.pos.z),dt*6);
      if(Math.random()<dt*.25)say(n,'Put the weapon down!',2.2);
    }
  }else if(n.state==='backoff'){
    anim='handsup';
    const away=new THREE.Vector3(n.pos.x-player.pos.x,0,n.pos.z-player.pos.z).normalize();
    if(Math.hypot(player.pos.x-n.pos.x,player.pos.z-n.pos.z)<3.4)
      moveNpc(n,n.pos.x+away.x*2,n.pos.z+away.z*2,1.1,dt);
    n.ch.heading=angleLerp(n.ch.heading,
      Math.atan2(player.pos.x-n.pos.x,player.pos.z-n.pos.z),dt*5);
  }
  n.ch.wrap.position.copy(n.pos);
  n.ch.wrap.rotation.y=n.ch.heading;
  pose(n.ch,anim,t,dt);
  // speech bubble projection
  const now=performance.now()/1000;
  if(now<n.bubbleUntil){
    _v1.set(n.pos.x,2.05,n.pos.z).project(camera);
    if(_v1.z<1){
      n.bubble.style.display='block';
      n.bubble.style.left=((_v1.x*.5+.5)*innerWidth)+'px';
      n.bubble.style.top=((-_v1.y*.5+.5)*innerHeight)+'px';
    }else n.bubble.style.display='none';
  }else n.bubble.style.display='none';
}

// ---------- minimap (grey, reference style) ----------
const mm=$('minimap').getContext('2d');
function drawMinimap(){
  const S=132,cx=S/2,cy=S/2,scale=7.2;
  mm.clearRect(0,0,S,S);
  mm.save();
  mm.beginPath();mm.arc(cx,cy,62,0,7);mm.clip();
  mm.fillStyle='#3a3d42';mm.fillRect(0,0,S,S);
  mm.strokeStyle='rgba(255,255,255,.14)';mm.lineWidth=5;
  for(let i=-2;i<=2;i++){
    mm.beginPath();mm.moveTo(cx+i*34,0);mm.lineTo(cx+i*34,S);mm.stroke();
    mm.beginPath();mm.moveTo(0,cy+i*34);mm.lineTo(S,cy+i*34);mm.stroke();
  }
  const px=x=>cx+(x-player.pos.x)*scale;
  const pz=z=>cy+(z-player.pos.z)*scale;
  // store + U counters
  mm.fillStyle='#565b63';
  mm.fillRect(px(-ROOM.x),pz(-ROOM.z),ROOM.x*2*scale,ROOM.z*2*scale);
  mm.fillStyle='#2c2f35';
  cases.forEach(c=>{
    mm.fillStyle=c.collected?'#2c2f35':c.smashed?'#c9a45c':'#454a52';
    mm.save();mm.translate(px(c.x),pz(c.z));mm.rotate(-c.rotY);
    mm.fillRect(-7,-3,14,6);mm.restore();
  });
  mm.fillStyle='#39ff88';mm.fillRect(px(-1.2),pz(ROOM.z)-2,2.4*scale,4);
  npcs.forEach(n=>{
    mm.fillStyle=n.health<=0?'#666':n.def.role==='guard'?'#ff5252':'#e8ecf2';
    mm.beginPath();mm.arc(px(n.pos.x),pz(n.pos.z),3,0,7);mm.fill();
  });
  cops.forEach(c=>{if(!c.active||c.health<=0)return;
    mm.fillStyle=Math.sin(performance.now()*.012+c.seed*9)>0?'#ff3344':'#3388ff';
    mm.beginPath();mm.arc(px(c.pos.x),pz(c.pos.z),4,0,7);mm.fill();
    mm.strokeStyle='#fff';mm.lineWidth=1.4;mm.stroke();});
  // player arrow
  mm.save();mm.translate(cx,cy);
  mm.rotate(Math.atan2(Math.sin(player.heading),-Math.cos(player.heading))+Math.PI);
  mm.fillStyle='#fff';
  mm.beginPath();mm.moveTo(0,-8);mm.lineTo(5.5,6);mm.lineTo(0,3);mm.lineTo(-5.5,6);
  mm.closePath();mm.fill();mm.restore();
  mm.fillStyle='rgba(255,255,255,.85)';mm.font='bold 11px Arial';
  mm.fillText('N',cx-4,15);
  mm.restore();
}

// ---------- resize ----------
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  composer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.75?62:52;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
addEventListener('orientationchange',()=>setTimeout(resize,60));
if(window.visualViewport)visualViewport.addEventListener('resize',resize);

// ---------- loading ----------
(async()=>{
  $('btnStart').disabled=true;
  try{
    const order=[state.charIndex,0,1,2].filter((v,i,a)=>a.indexOf(v)===i);
    for(const i of order){
      $('loading').textContent='Loading '+PLAYERS[i].name+'…';
      players[i]=await loadCharacter(PLAYERS[i]);
      syncPlayerVisibility();
      if(i===state.charIndex){
        $('loading').textContent='Loading customers and staff…';
        window.__ready=true;
        if(params.get('auto')==='1')startGame();
      }
    }
    for(const def of NPC_DEFS){
      const ch=await loadCharacter(def);
      const bubble=document.createElement('div');
      bubble.className='bubble';bubble.style.display='none';
      $('bubbles').appendChild(bubble);
      const maxHealth=def.role==='guard'?110:65;
      const npc={def,ch,pos:new THREE.Vector3(def.x,0,def.z),state:'browse',
        wpIndex:1,wait:rnd(0,2),seed:Math.random(),bubble,bubbleUntil:0,
        health:maxHealth,maxHealth,fall:0,flinch:0,isCop:false};
      ch.heading=def.role==='assistant'?0:Math.PI;
      npcs.push(npc);
    }
    $('loading').textContent='';$('btnStart').disabled=false;window.__ready=true;
    if(params.get('auto')==='1'&&state.mode==='menu')startGame();
    // police pool loads in the background; waves wait for copsReady
    for(let i=0;i<COP_URLS.length;i++){
      const def={role:'cop',url:MODEL+COP_URLS[i],tint:'police',x:0,z:9,wp:[],line:'Police!'};
      const ch=await loadCharacter(def);
      const bubble=document.createElement('div');
      bubble.className='bubble';bubble.style.display='none';
      $('bubbles').appendChild(bubble);
      const weapon=buildWeapon('pistol');weapon.visible=false;scene.add(weapon);
      const cop={def,ch,pos:new THREE.Vector3(0,0,9),state:'enter',wpIndex:0,wait:0,
        seed:Math.random(),bubble,bubbleUntil:0,health:110,maxHealth:110,fall:0,flinch:0,
        isCop:true,active:false,weapon,props:makeCopProps(ch),cover:COP_COVERS[i%COP_COVERS.length],
        shootT:2,burst:0,burstT:0,coverT:3,recoil:0};
      ch.heading=Math.PI;ch.wrap.visible=false;ch.wrap.position.copy(cop.pos);
      cops.push(cop);
    }
    copsReady=true;
    if(state.alarm&&state.mode==='play'&&!cops.some(c=>c.active))state.copTimer=Math.min(state.copTimer||2,2);
    $('loading').textContent='';
    $('btnStart').disabled=false;
    window.__ready=true;
    if(params.get('auto')==='1'&&state.mode==='menu'){startGame();
      if(params.get('cops')==='1'){triggerAlarm();state.copTimer=0;spawnWave();}}
  }catch(err){
    console.error(err);
    $('loading').textContent='Characters failed to load — check your connection and refresh.';
  }
})();

// ---------- main loop ----------
const clock=new THREE.Clock();
let fpsTime=0,fpsFrames=0,menuYaw=0,goodWindows=0;
applyQuality();refreshHUD();resize();
window.__game={state,player,npcs,cops,triggerAlarm,spawnWave,shoot,damagePerson,damagePlayer,startGame,
  qualityInfo:()=>({quality,autoLevel,dpr:effectiveDpr(),bloom:bloom.enabled,
    buffer:[renderer.domElement.width,renderer.domElement.height]}),setCam:(y,p)=>{camYaw=y;if(p!==undefined)camPitch=p;}};
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  // FPS auto-degrade: small steps first (bloom off, then DPR toward the
  // 1.5 floor, then shadows), whole tier only as a last resort, and it
  // climbs back up when the frame rate recovers. Never below 1.5x DPR.
  if(state.mode==='play'){
    fpsTime+=dt;fpsFrames++;
    if(fpsTime>2.5){
      const fps=fpsFrames/fpsTime;
      if(fps<24){
        goodWindows=0;
        if(autoLevel<3){autoLevel++;applyQuality();}
        else if(quality<2){quality++;autoLevel=1;applyQuality();
          toast('Graphics set to '+QUALITIES[quality]+' for smoothness');}
      }else if(fps>52&&(autoLevel>0)){
        if(++goodWindows>=2){autoLevel--;goodWindows=0;applyQuality();}
      }else goodWindows=0;
      fpsTime=0;fpsFrames=0;
    }
  }
  const ch=player.ch;
  if(state.mode==='play'&&ch){
    state.time-=dt;
    if(state.time<=0){state.time=0;refreshHUD();
      endGame(false,'The lockdown shutters came down.');}
    state.cool=Math.max(0,state.cool-dt);
    state.recoil=Math.max(0,state.recoil-dt*7);
    if(state.reloading>0){
      state.reloading-=dt;
      if(state.reloading<=0){state.ammo[state.weapon]=WEAPONS[state.weapon].mag;refreshHUD();}
    }
    if(state.firing&&!state.dead)shoot();
    // police waves: first after alarm, then escalating
    if(state.alarm&&copsReady&&!state.dead){
      const alive=cops.filter(c=>c.active&&c.health>0).length;
      state.copTimer-=dt;
      if(state.copTimer<=0&&(alive===0||state.copTimer<-14)){
        spawnWave();state.copTimer=20;
      }
    }
    // health regen after 5s without damage, up to 80
    if(!state.dead&&state.health<80&&t-state.lastHurt>5)
      state.health=Math.min(80,state.health+dt*4);
    // movement input (camera-relative)
    let ix=joyVec.x,iz=-joyVec.y;
    if(keys['w']||keys['arrowup'])iz+=1;
    if(keys['s']||keys['arrowdown'])iz-=1;
    if(keys['a']||keys['arrowleft'])ix-=1;
    if(keys['d']||keys['arrowright'])ix+=1;
    const mag=Math.hypot(ix,iz);
    const aiming=state.aiming&&(state.firing||dragId!==null||mag<.1);
    const screenFwd=new THREE.Vector3(-Math.sin(camYaw),0,-Math.cos(camYaw));
    const screenRight=new THREE.Vector3(-screenFwd.z,0,screenFwd.x);
    let moving=false;
    if(mag>.12){
      ix/=Math.max(1,mag);iz/=Math.max(1,mag);
      const move=screenFwd.clone().multiplyScalar(iz).addScaledVector(screenRight,ix);
      const run=mag>.92&&!aiming;
      const speed=aiming?1.7:run?4.4:2.6;
      player.pos.addScaledVector(move.normalize(),speed*dt);
      collide(player.pos);
      const targetHeading=aiming
        ?Math.atan2(screenFwd.x,screenFwd.z)
        :Math.atan2(move.x,move.z);
      player.heading=angleLerp(player.heading,targetHeading,dt*11);
      player.speed=speed;ch.speed=speed;
      player.anim=aiming?'aim':run?'run':'walk';
      moving=true;
    }else{
      player.speed=0;ch.speed=0;
      if(aiming){
        player.heading=angleLerp(player.heading,Math.atan2(screenFwd.x,screenFwd.z),dt*11);
        player.anim='aim';
      }else player.anim='idle';
    }
    if(!state.firing&&dragId===null&&mag>.12)state.aiming=false;
    $('crosshair').classList.toggle('on',player.anim==='aim');
    // collect + escape + prompts
    let nearPrompt='';
    for(const c of cases){
      const d=Math.hypot(player.pos.x-c.x,player.pos.z-c.z);
      if(c.smashed&&!c.collected&&d<1.45)collectCase(c);
      else if(!c.smashed&&d<2.1)nearPrompt='JEWELLERY — shoot the glass, walk over it to grab it';
    }
    if(player.pos.z>5.35&&Math.abs(player.pos.x)<1.5){
      if(state.loot>=40000)endGame(true,'Clean getaway through the front door.');
      else nearPrompt='You need '+fmt(40000-state.loot)+' more before escaping';
    }
    prompt(nearPrompt);
    refreshHUD();drawMinimap();
  }
  // player pose + props
  if(ch){
    ch.heading=player.heading;
    ch.wrap.position.copy(player.pos);
    if(state.dead){ch.wrap.rotation.set(-Math.PI/2*.92,player.fallYaw??player.heading,.14,'YXZ');ch.wrap.position.y=.17;
      if(ch.shadow)ch.shadow.visible=false;}
    else ch.wrap.rotation.set(0,player.heading,0);
    const anim=state.mode==='menu'?'aim':state.dead?'down':player.anim;
    pose(ch,anim,t,dt);
    updatePlayerProps(ch,t,anim==='aim',state.weapon,state.recoil);
  }
  npcs.forEach(n=>updateNpc(n,t,dt));
  cops.forEach(c=>updateCop(c,t,dt));
  for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.life-=dt;
    p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;
    p.m.material.opacity=Math.max(0,p.life/.38)*.75;
    p.m.scale.multiplyScalar(1+dt*2.2);
    if(p.life<=0){scene.remove(p.m);puffs.splice(i,1);}}
  // effects
  for(let i=shards.length-1;i>=0;i--){const s=shards[i];if(s.rest)continue;
    s.vy-=9.8*dt;
    s.m.position.x+=s.vx*dt;s.m.position.y+=s.vy*dt;s.m.position.z+=s.vz*dt;
    s.m.rotation.x+=s.rx*dt;s.m.rotation.z+=s.rz*dt;
    if(s.m.position.y<.03){s.m.position.y=.03;s.rest=true;}
  }
  for(let i=tracers.length-1;i>=0;i--){const tr=tracers[i];tr.life-=dt;
    tr.m.material.opacity=Math.max(0,tr.life/.05)*.6;
    if(tr.life<=0){scene.remove(tr.m);tracers.splice(i,1);}}
  for(const c of casings){if(c.rest)continue;
    c.vy-=9.8*dt;
    c.m.position.x+=c.vx*dt;c.m.position.y+=c.vy*dt;c.m.position.z+=c.vz*dt;
    c.m.rotation.x+=dt*14;
    if(c.m.position.y<.015){c.m.position.y=.015;c.m.rotation.set(Math.PI/2,0,rnd(0,3));c.rest=true;}
  }
  if(window.__sparkles){
    window.__sparkles.material.opacity=.55+Math.sin(t*6)*.35;
    window.__sparkles.visible=quality<2&&autoLevel<3;
  }
  (window.__cams||[]).forEach((cam,i)=>{
    cam.rotation.y=cam.userData.baseRy+Math.sin(t*.45+i*1.7)*.4;
  });
  alarmLights.forEach((al,i)=>{
    // soft desaturated pulse, low enough that skin stays skin-coloured
    al.intensity=state.alarm&&state.mode==='play'
      ?2.2+2.6*Math.max(0,Math.sin(t*5.2+i*Math.PI)):0;
  });
  // camera
  if(state.mode==='menu'||state.mode==='end'){
    menuYaw+=dt*.12;
    const a=params.get('cam')==='front'?Math.PI:menuYaw;
    camera.position.set(player.pos.x+Math.sin(a)*3.1,1.75,player.pos.z+Math.cos(a)*3.1);
    camera.lookAt(player.pos.x,1.25,player.pos.z);
    player.heading=angleLerp(player.heading,
      Math.atan2(camera.position.x-player.pos.x,camera.position.z-player.pos.z),dt*3);
  }else{
    const aiming=player.anim==='aim';
    const dist=aiming?camDist*.62:camDist;
    const shoulder=aiming?.55:.25;
    const back=new THREE.Vector3(Math.sin(camYaw),0,Math.cos(camYaw));
    const right=new THREE.Vector3(-back.z,0,back.x);
    const target=player.pos.clone();target.y=1.55;
    const desired=target.clone()
      .addScaledVector(back,Math.cos(camPitch)*dist)
      .addScaledVector(right,shoulder);
    desired.y=target.y+Math.sin(camPitch)*dist;
    desired.x=clamp(desired.x,-ROOM.x+.3,ROOM.x-.3);
    desired.z=clamp(desired.z,-ROOM.z+.3,ROOM.z-.25);
    desired.y=clamp(desired.y,.5,ROOM.h-.25);
    camera.position.lerp(desired,1-Math.pow(.0001,dt));
    if(state.shake>0){state.shake=Math.max(0,state.shake-dt*2.4);
      camera.position.x+=rnd(-1,1)*state.shake*.09;
      camera.position.y+=rnd(-1,1)*state.shake*.07;}
    const look=target.clone().addScaledVector(back,-2.2);
    look.y=1.35;
    camera.lookAt(look);
  }
  composer.render();
});
