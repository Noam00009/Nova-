// Jewellery Heist — Character Studio (v=char1)
// Store deleted on purpose: character first. Realistic rigged humans from the
// Microsoft Rocketbox avatar library (MIT, Copyright (c) 2020 Microsoft),
// GLB conversions served by models.codelove.in. Studio scene, pistol and
// duffel are original code. No film/game assets, no copied characters.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp = (a,b,t)=>a+(b-a)*t;
const params = new URLSearchParams(location.search);

const CHARACTERS = [
  { name:'The Professional', url:'https://models.codelove.in/models/business-male-01.glb', burgundy:true },
  { name:'The Varsity',      url:'https://models.codelove.in/models/male-adult-10.glb' },
  { name:'The Drifter',      url:'https://models.codelove.in/models/male-adult-12.glb' },
];

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas:$('game'), antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x23262c);
scene.fog = new THREE.Fog(0x23262c, 9, 22);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

const camera = new THREE.PerspectiveCamera(38, 1, .1, 60);

// ---------- studio set: cyclorama backdrop + floor ----------
function gradientTexture(){
  const c=document.createElement('canvas'); c.width=64; c.height=512;
  const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#4a505c'); g.addColorStop(.55,'#343943'); g.addColorStop(1,'#262a31');
  x.fillStyle=g; x.fillRect(0,0,64,512);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
const backdrop = new THREE.Mesh(
  new THREE.CylinderGeometry(9,9,9,48,1,true,Math.PI*.65,Math.PI*.7),
  new THREE.MeshStandardMaterial({ map:gradientTexture(), side:THREE.BackSide, roughness:1 }));
backdrop.position.y=4.5; scene.add(backdrop);

function floorTexture(){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const x=c.getContext('2d');
  x.fillStyle='#3a3f47'; x.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){ const v=52+Math.random()*26;
    x.fillStyle=`rgb(${v},${v+3},${v+9})`;
    x.fillRect(Math.random()*512,Math.random()*512,1.6,1.6); }
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(6,6);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(9,64),
  new THREE.MeshStandardMaterial({ map:floorTexture(), roughness:.55, metalness:.05, envMapIntensity:.5 }));
floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.12,.07,64),
  new THREE.MeshStandardMaterial({ color:0x2c3038, roughness:.4, metalness:.15, envMapIntensity:.7 }));
podium.position.y=.035; podium.receiveShadow=true; scene.add(podium);

// ---------- studio lighting: key / fill / rim ----------
scene.add(new THREE.HemisphereLight(0xffffff,0x2c3038,.55));
const key = new THREE.DirectionalLight(0xfff1dd,2.9);
key.position.set(2.6,4.2,3.2); key.castShadow=true;
key.shadow.mapSize.set(2048,2048);
key.shadow.camera.left=-2; key.shadow.camera.right=2;
key.shadow.camera.top=3; key.shadow.camera.bottom=-1;
key.shadow.radius=6; key.shadow.bias=-.0004;
scene.add(key);
const fill = new THREE.DirectionalLight(0xdde8ff,.85); fill.position.set(-3.2,1.9,2.4); scene.add(fill);
const rim = new THREE.DirectionalLight(0xbfd4ff,2.0); rim.position.set(-1.8,3.1,-3.4); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xffd9b0,.9); rim2.position.set(2.8,2.4,-3); scene.add(rim2);
const face = new THREE.PointLight(0xfff4e6,5,7,1.8); face.position.set(.7,1.75,2.1); scene.add(face);

// ---------- props: pistol + duffel (original, code-built) ----------
function buildPistol(){
  const g=new THREE.Group();
  const metal=new THREE.MeshStandardMaterial({color:0x1c1e22,roughness:.32,metalness:.85,envMapIntensity:1.1});
  const gripM=new THREE.MeshStandardMaterial({color:0x2a2320,roughness:.8,metalness:.05});
  const slide=new THREE.Mesh(new THREE.BoxGeometry(.032,.042,.19),metal); slide.position.set(0,.028,.045);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(.028,.03,.15),metal); frame.position.set(0,-.004,.03);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.03,12),metal);
  barrel.rotation.x=Math.PI/2; barrel.position.set(0,.03,.15);
  const sight=new THREE.Mesh(new THREE.BoxGeometry(.006,.014,.01),metal); sight.position.set(0,.056,.13);
  const grip=new THREE.Mesh(new THREE.BoxGeometry(.03,.115,.045),gripM);
  grip.position.set(0,-.07,-.028); grip.rotation.x=.22;
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.026,.005,8,20,Math.PI),metal);
  guard.position.set(0,-.032,.045); guard.rotation.z=Math.PI; guard.rotation.y=Math.PI/2;
  g.add(slide,frame,barrel,sight,grip,guard);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  return g;
}
function buildDuffel(){
  const g=new THREE.Group();
  const c=document.createElement('canvas'); c.width=c.height=256;
  const x=c.getContext('2d'); x.fillStyle='#8f6f42'; x.fillRect(0,0,256,256);
  for(let i=0;i<7000;i++){ const v=112+Math.random()*42;
    x.fillStyle=`rgb(${v},${v*.78|0},${v*.5|0})`;
    x.fillRect(Math.random()*256,Math.random()*256,2,1); }
  const tex=new THREE.CanvasTexture(c); tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(3,1); tex.colorSpace=THREE.SRGBColorSpace;
  const canvasM=new THREE.MeshStandardMaterial({map:tex,roughness:.92});
  const strapM=new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.85});
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.155,.34,8,20),canvasM);
  body.rotation.z=Math.PI/2; body.scale.set(1,1,.88);
  g.add(body);
  for(const sx of [-.17,.17]){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.158,.016,10,28),strapM);
    band.position.x=sx; band.rotation.y=Math.PI/2; band.scale.set(1,1,.9); g.add(band);
  }
  const zip=new THREE.Mesh(new THREE.BoxGeometry(.42,.018,.03),
    new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:.4,metalness:.7}));
  zip.position.y=.15; g.add(zip);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.075,.013,8,20,Math.PI),strapM);
  handle.position.y=.15; g.add(handle);
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  return g;
}
const pistol=buildPistol(); pistol.scale.setScalar(.82); scene.add(pistol);
const duffel=buildDuffel(); duffel.scale.setScalar(.8); scene.add(duffel);
const strap=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1,8),
  new THREE.MeshStandardMaterial({color:0x4a3826,roughness:.85}));
strap.castShadow=true; scene.add(strap);

// ---------- character loading ----------
const loader=new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const stage=new THREE.Group(); stage.position.y=.07; scene.add(stage);

// Recolour the black suit to deep burgundy in the body texture:
// dark neutral pixels become burgundy cloth, shirt/tie/skin stay.
function burgundyTexture(tex){
  const img=tex.image; if(!img||!img.width) return tex;
  const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
  const x=c.getContext('2d'); x.drawImage(img,0,0);
  const d=x.getImageData(0,0,c.width,c.height), p=d.data;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    const mx=Math.max(r,g,b), mn=Math.min(r,g,b);
    if(mx<105 && mx-mn<34){           // dark neutral cloth (suit/shoes)
      const v=mx/105;
      p[i]=38+v*72; p[i+1]=7+v*16; p[i+2]=16+v*26;
    }
  }
  x.putImageData(d,0,0);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace; t.flipY=tex.flipY;
  t.wrapS=tex.wrapS; t.wrapT=tex.wrapT; t.anisotropy=8;
  return t;
}

function findBone(root,name){
  const norm=s=>s.replace(/[^a-zA-Z0-9]/g,'').toLowerCase();
  const target=norm(name); let f=null;
  root.traverse(o=>{ if(!f&&norm(o.name)===target) f=o; });
  return f;
}

async function loadCharacter(def){
  const gltf=await loader.loadAsync(def.url);
  const root=gltf.scene;
  root.traverse(o=>{
    if(!o.isMesh) return;
    o.castShadow=true; o.frustumCulled=false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    o.material=mats.map(m=>{
      const c=m.clone();
      c.envMapIntensity=.55;
      if('roughness' in c) c.roughness=clamp(c.roughness??.7,.42,.88);
      if(c.map) c.map.anisotropy=renderer.capabilities.getMaxAnisotropy();
      if(def.burgundy && /body/i.test(c.name) && c.map) c.map=burgundyTexture(c.map);
      return c;
    });
    if(o.material.length===1) o.material=o.material[0];
  });
  const bones={};
  for(const n of ['Bip01','Bip01 Pelvis','Bip01 Spine','Bip01 Spine1','Bip01 Spine2','Bip01 Neck','Bip01 Head',
    'Bip01 L Clavicle','Bip01 L UpperArm','Bip01 L Forearm','Bip01 L Hand',
    'Bip01 R Clavicle','Bip01 R UpperArm','Bip01 R Forearm','Bip01 R Hand',
    'Bip01 L Thigh','Bip01 L Calf','Bip01 L Foot','Bip01 R Thigh','Bip01 R Calf','Bip01 R Foot'])
    bones[n.replace('Bip01 ','').replace(' ','')]=findBone(root,n);
  const bind=new Map();
  root.traverse(o=>{ if(o.isBone) bind.set(o,{q:o.quaternion.clone(),p:o.position.clone()}); });
  const wrap=new THREE.Group(); wrap.add(root); wrap.visible=false; stage.add(wrap);
  return { def, root, wrap, bones, bind };
}

// ---------- procedural posing (world-space bone aiming) ----------
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3();
const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion();
function aimBone(bone,child,dirWorld,weight=1){
  if(!bone||!child||weight<=0) return;
  bone.updateWorldMatrix(true,false); child.updateWorldMatrix(true,false);
  bone.getWorldPosition(_v1); child.getWorldPosition(_v2);
  _v3.subVectors(_v2,_v1).normalize();
  _q1.setFromUnitVectors(_v3,dirWorld.clone().normalize());
  _q2.identity().slerp(_q1,clamp(weight,0,1));
  bone.getWorldQuaternion(_q3); _q3.premultiply(_q2);
  bone.parent.getWorldQuaternion(_q1).invert();
  bone.quaternion.copy(_q1.multiply(_q3));
}
function twistBone(bone,axisWorld,angle){
  if(!bone||!angle) return;
  bone.updateWorldMatrix(true,false);
  _q1.setFromAxisAngle(axisWorld.clone().normalize(),angle);
  bone.getWorldQuaternion(_q3); _q3.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q1).invert();
  bone.quaternion.copy(_q1.multiply(_q3));
}
const DOWN=new THREE.Vector3(0,-1,0), FWD=new THREE.Vector3(0,0,1),
      LEFT=new THREE.Vector3(1,0,0), UP=new THREE.Vector3(0,1,0);
function dir(fwdAmt,sideAmt=0,upAmt=-1){
  return new THREE.Vector3(sideAmt,upAmt,fwdAmt).normalize();
}

let phase=0;
function pose(ch,anim,t,dt){
  // reset to bind pose, then aim bones for this frame
  ch.bind.forEach((b,bone)=>{ bone.quaternion.copy(b.q); bone.position.copy(b.p); });
  const B=ch.bones;
  let bob=0, lean=0, sway=0;
  const breathe=Math.sin(t*1.5)*.012;

  if(anim==='idle'){
    sway=Math.sin(t*.55)*.035; bob=breathe*.4;
    aimBone(B.LUpperArm,B.LForearm,dir(.06,.17+breathe));
    aimBone(B.RUpperArm,B.RForearm,dir(.06,-.17-breathe));
    aimBone(B.LForearm,B.LHand,dir(.22,.10));
    aimBone(B.RForearm,B.RHand,dir(.22,-.10));
    aimBone(B.LThigh,B.LCalf,dir(.015,.055));
    aimBone(B.RThigh,B.RCalf,dir(-.015,-.055));
    aimBone(B.LCalf,B.LFoot,dir(-.01,.02));
    aimBone(B.RCalf,B.RFoot,dir(.01,-.02));
    twistBone(B.Spine2,FWD,breathe*.6);
    twistBone(B.Head,UP,Math.sin(t*.4)*.14);
    twistBone(B.Head,LEFT,Math.sin(t*.63)*.035);
  } else if(anim==='walk'||anim==='run'){
    const run=anim==='run';
    phase+=dt*(run?10.5:6.2);
    const s=Math.sin(phase), c=Math.cos(phase);
    const swing=run?.95:.55, armSwing=run?.85:.42;
    bob=(run?.055:.028)*Math.abs(c)-(run?.02:.008);
    lean=run?.30:.10; sway=s*.05;
    // legs
    aimBone(B.LThigh,B.LCalf,dir(s*swing,.045));
    aimBone(B.RThigh,B.RCalf,dir(-s*swing,-.045));
    const kneeL=Math.max(0,-c)*(run?1.5:.75)+Math.max(0,s)*.12;
    const kneeR=Math.max(0,c)*(run?1.5:.75)+Math.max(0,-s)*.12;
    aimBone(B.LCalf,B.LFoot,dir(s*swing-kneeL,.03));
    aimBone(B.RCalf,B.RFoot,dir(-s*swing-kneeR,-.03));
    // arms opposite to legs, elbows bent (more when running)
    aimBone(B.LUpperArm,B.LForearm,dir(-s*armSwing,.16));
    aimBone(B.RUpperArm,B.RForearm,dir(s*armSwing,-.16));
    aimBone(B.LForearm,B.LHand,dir(-s*armSwing+(run?.95:.38),.08,run?-.45:-1));
    aimBone(B.RForearm,B.RHand,dir(s*armSwing+(run?.95:.38),-.08,run?-.45:-1));
    twistBone(B.Pelvis,UP,s*.10);
    twistBone(B.Spine2,UP,-s*.13);
    twistBone(B.Head,UP,s*.05);
  } else if(anim==='aim'){
    lean=.07; bob=breathe*.3; sway=.02;
    // staggered stance
    aimBone(B.LThigh,B.LCalf,dir(.34,.10));
    aimBone(B.RThigh,B.RCalf,dir(-.40,-.12));
    aimBone(B.LCalf,B.LFoot,dir(.05,.04));
    aimBone(B.RCalf,B.RFoot,dir(-.12,-.05));
    // two-handed pistol grip, arms forward
    aimBone(B.RUpperArm,B.RForearm,dir(1,-.10,-.12));
    aimBone(B.RForearm,B.RHand,dir(1,-.02,-.02));
    aimBone(B.LUpperArm,B.LForearm,dir(.92,.34,-.30));
    aimBone(B.LForearm,B.LHand,dir(1,-.10,-.04));
    twistBone(B.Spine2,UP,-.16);
    twistBone(B.Head,UP,.10);
    twistBone(B.Head,LEFT,.05);
  }
  if(lean) twistBone(B.Spine1,LEFT,lean);
  ch.root.position.y=bob;
  ch.root.position.x=sway;
  ch.wrap.updateMatrixWorld(true);
}

// ---------- props follow the body ----------
const _hp=new THREE.Vector3(),_sp=new THREE.Vector3(),_mid=new THREE.Vector3();
function updateProps(ch,anim,t,showWeapon,showDuffel){
  const B=ch.bones;
  pistol.visible=showWeapon && anim==='aim';
  if(pistol.visible && B.RHand){
    B.RHand.getWorldPosition(_hp);
    pistol.position.copy(_hp).add(new THREE.Vector3(-.005,.02,.015));
    pistol.rotation.set(0,0,0);
  }
  duffel.visible=showDuffel; strap.visible=showDuffel;
  if(showDuffel && B.Pelvis){
    B.Pelvis.getWorldPosition(_hp);
    const swayZ=Math.sin(t*2.1)*.012;
    duffel.position.set(_hp.x+.27,.55+Math.sin(t*2.1+1)*.008,_hp.z-.10+swayZ);
    duffel.rotation.set(.08,-.5,.10);
    if(B.LClavicle||B.Spine2){
      (B.Spine2||B.Pelvis).getWorldPosition(_sp);
      _sp.x-=.10; _sp.y+=.10;
      _mid.addVectors(_sp,duffel.position).multiplyScalar(.5);
      strap.position.copy(_mid);
      strap.scale.y=_sp.distanceTo(duffel.position);
      strap.quaternion.setFromUnitVectors(UP,_v1.subVectors(_sp,duffel.position).normalize());
    }
  }
}

// ---------- camera orbit ----------
let yaw=parseFloat(params.get('yaw')||'0.35'), pitch=.06, dist=3.4;
let closeUp=params.get('view')==='close';
let spin=params.get('spin')==='1';
function applyCamera(){
  const targetY=closeUp?1.52:.98, d=closeUp?1.15:dist;
  camera.position.set(
    Math.sin(yaw)*Math.cos(pitch)*d,
    targetY+Math.sin(pitch)*d+.12,
    Math.cos(yaw)*Math.cos(pitch)*d);
  camera.lookAt(0,targetY,0);
}
const pointers=new Map(); let pinchD=0;
const cv=$('game');
cv.addEventListener('pointerdown',e=>{ pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)) return;
  const p=pointers.get(e.pointerId);
  if(pointers.size===1){
    yaw-=(e.clientX-p.x)*.008;
    pitch=clamp(pitch+(e.clientY-p.y)*.005,-.25,.65);
  }
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){
    const [a,b]=[...pointers.values()];
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinchD) dist=clamp(dist*pinchD/d,1.6,6);
    pinchD=d;
  }
});
const endPointer=e=>{ pointers.delete(e.pointerId); pinchD=0; };
cv.addEventListener('pointerup',endPointer);
cv.addEventListener('pointercancel',endPointer);
cv.addEventListener('wheel',e=>{ e.preventDefault(); dist=clamp(dist*(1+Math.sign(e.deltaY)*.08),1.6,6); },{passive:false});

// ---------- UI ----------
let charIndex=clamp(parseInt(params.get('char')||'0'),0,2);
let anim=params.get('anim')||'idle';
let showWeapon=true, showDuffel=true;
const chars=[null,null,null];
function refreshUI(){
  document.querySelectorAll('.charBtn').forEach((b,i)=>b.classList.toggle('selected',i===charIndex));
  document.querySelectorAll('.animBtn').forEach(b=>b.classList.toggle('selected',b.dataset.anim===anim));
  $('btnWeapon').classList.toggle('on',showWeapon);
  $('btnDuffel').classList.toggle('on',showDuffel);
  $('btnClose').classList.toggle('on',closeUp);
  $('btnSpin').classList.toggle('on',spin);
  chars.forEach((c,i)=>{ if(c) c.wrap.visible=i===charIndex; });
}
document.querySelectorAll('.charBtn').forEach(b=>b.onclick=()=>{ charIndex=+b.dataset.char; refreshUI(); });
document.querySelectorAll('.animBtn').forEach(b=>b.onclick=()=>{ anim=b.dataset.anim; refreshUI(); });
$('btnWeapon').onclick=()=>{ showWeapon=!showWeapon; refreshUI(); };
$('btnDuffel').onclick=()=>{ showDuffel=!showDuffel; refreshUI(); };
$('btnClose').onclick=()=>{ closeUp=!closeUp; refreshUI(); };
$('btnSpin').onclick=()=>{ spin=!spin; refreshUI(); };

// ---------- resize + main loop ----------
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.8?44:38;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize); resize();

(async()=>{
  try{
    const order=[charIndex,...CHARACTERS.keys()].filter((v,i,a)=>a.indexOf(v)===i);
    for(const i of order){
      $('loading').textContent=`Loading ${CHARACTERS[i].name}…`;
      chars[i]=await loadCharacter(CHARACTERS[i]);
      refreshUI();
      if(i===charIndex){ $('loading').classList.add('hidden'); window.__ready=true; }
    }
    $('loading').classList.add('hidden');
    window.__ready=true;
  }catch(err){
    console.error(err);
    $('loading').textContent='Character failed to load — check your connection and refresh.';
  }
})();

const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05), t=clock.elapsedTime;
  if(spin) yaw+=dt*.5;
  const ch=chars[charIndex];
  if(ch){ pose(ch,anim,t,dt); updateProps(ch,anim,t,showWeapon,showDuffel); }
  applyCamera();
  renderer.render(scene,camera);
});
refreshUI();
