'use strict';
/* Jewellery Heist — original mini game. No external assets. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const dist2 = (x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1;return dx*dx+dy*dy;};
const rand = (a,b)=>a+Math.random()*(b-a);
const TAU = Math.PI*2;

/* ---------- world layout ---------- */
const W = 1500, H = 980;               // store interior, world units
const WALL = 46;
const EXIT = {x: W/2-95, y: H-WALL-6, w:190, h:WALL+6};
const TARGET = 40000;
const TIME_LIMIT = 120;

function makeCases(){
  const cases=[]; let id=0;
  const rows=[300,520,720];
  const cols=[210,520,830,1120];
  const kinds=['Necklaces','Rings','Diamonds','Watches','Bracelets','Earrings','Gemstones','Gold chains','Pearls','Brooches','Cufflinks','Pendants'];
  for(const y of rows) for(const x of cols){
    if(x===520 && y===520) continue; // open centre
    cases.push({id:id, x:x, y:y, w:210, h:92, hp:2, broken:false, looted:false,
      label:kinds[id%kinds.length], value: 4500+((id*1373)%5200), seed:id*97+13});
    id++;
  }
  return cases;
}
const COUNTER = {x:120,y:150,w:520,h:64};
const SAFE = {x:W-300,y:128,w:170,h:150,open:false};
const SHELVES = [{x:760,y:132,w:430,h:36},{x:120,y:H-190,w:300,h:36},{x:W-420,y:H-190,w:300,h:36}];
const PLANTS = [{x:120,y:880},{x:W-120,y:880},{x:120,y:250},{x:W-120,y:330}];

const WEAPONS=[
  {name:'Pistol',  dmg:1, rate:0.24, mag:12, reload:0.9, spread:0.018, pellets:1, speed:1150, kick:2.2, len:30, auto:false},
  {name:'Rifle',   dmg:1, rate:0.095,mag:30, reload:1.5, spread:0.035, pellets:1, speed:1350, kick:1.4, len:44, auto:true},
  {name:'Shotgun', dmg:1, rate:0.85, mag:6,  reload:2.0, spread:0.11,  pellets:6, speed:1050, kick:6.5, len:42, auto:false},
];

let state='menu', quality='high', soundOn=true;
let player, cases, bullets, particles, casings, lootItems, keys={}, joy={x:0,y:0,active:false,id:null};
let aim={x:1,y:0,angle:0}, firing=false, fireCd=0, reloadT=0, muzzle=0, shake=0;
let loot=0, wanted=0, alarm=false, alarmT=0, timeLeft=TIME_LIMIT, elapsed=0, toastT=0;
let cam={x:W/2,y:H/2,zoom:1};
let view={w:0,h:0,dpr:1};

function reset(){
  player={x:W/2,y:H-150,r:22,speed:265,angle:-Math.PI/2,walk:0,moving:false,weapon:0,
    ammo:WEAPONS.map(w=>w.mag)};
  cases=makeCases(); bullets=[]; particles=[]; casings=[]; lootItems=[];
  loot=0; wanted=0; alarm=false; alarmT=0; timeLeft=TIME_LIMIT; elapsed=0;
  firing=false; fireCd=0; reloadT=0; muzzle=0; shake=0; SAFE.open=false;
  aim={x:0,y:-1,angle:-Math.PI/2};
  updateHUD(); setObjective('Smash the cases, grab the jewellery');
}
function setObjective(t){ $('objectiveText').textContent=t; }
function toast(t){ const el=$('toast'); el.textContent=t; el.classList.remove('hidden'); toastT=2.2; }

/* ---------- audio (WebAudio, gesture-started) ---------- */
let AC=null, master=null;
function initAudio(){
  if(AC || !soundOn) return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    master=AC.createGain(); master.gain.value=0.5; master.connect(AC.destination);
  }catch(e){ AC=null; }
}
function beep(freq,dur,type,vol,slide){
  if(!AC||!soundOn) return;
  const o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime;
  o.type=type||'square'; o.frequency.setValueAtTime(freq,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
  g.gain.setValueAtTime(vol||0.15,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur);
}
function noise(dur,vol,filterFreq){
  if(!AC||!soundOn) return;
  const n=Math.floor(AC.sampleRate*dur), buf=AC.createBuffer(1,n,AC.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const src=AC.createBufferSource(); src.buffer=buf;
  const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filterFreq||2400;
  const g=AC.createGain(); g.gain.value=vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
const sfx={
  shot(w){ noise(w===2?0.28:0.14, w===2?0.5:0.32, w===2?1400:3200); beep(w===2?90:150,0.1,'triangle',0.22,-70); },
  glass(){ noise(0.35,0.3,6500); beep(2400,0.18,'sine',0.1,-1500); setTimeout(()=>beep(3100,0.14,'sine',0.07,-1900),60); },
  coin(){ beep(1320,0.09,'sine',0.14); setTimeout(()=>beep(1760,0.14,'sine',0.14),70); },
  reload(){ beep(320,0.07,'square',0.1); setTimeout(()=>beep(520,0.07,'square',0.1),160); },
  empty(){ beep(900,0.05,'square',0.08); },
  alarm(){ beep(880,0.22,'sine',0.06,440); },
  win(){ [660,880,1100,1320].forEach((f,i)=>setTimeout(()=>beep(f,0.22,'sine',0.14),i*130)); },
  lose(){ [440,360,280].forEach((f,i)=>setTimeout(()=>beep(f,0.3,'sine',0.14),i*180)); },
};

/* ---------- sizing / resolution ---------- */
function resize(){
  const cap = quality==='high' ? 3 : 1.5;
  view.dpr = clamp(window.devicePixelRatio||1, 1, cap);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w*view.dpr);
  canvas.height = Math.round(view.h*view.dpr);
}
window.addEventListener('resize', resize);

/* ---------- collision helpers (pure, testable) ---------- */
function circleRect(cx,cy,r,rect){
  const nx=clamp(cx,rect.x,rect.x+rect.w), ny=clamp(cy,rect.y,rect.y+rect.h);
  return dist2(cx,cy,nx,ny) < r*r;
}
function resolveCircleRect(p,rect){
  const nx=clamp(p.x,rect.x,rect.x+rect.w), ny=clamp(p.y,rect.y,rect.y+rect.h);
  let dx=p.x-nx, dy=p.y-ny; const d2=dx*dx+dy*dy;
  if(d2 >= p.r*p.r) return false;
  if(d2 < 0.0001){ p.y = rect.y - p.r; return true; }
  const d=Math.sqrt(d2); p.x = nx + dx/d*p.r; p.y = ny + dy/d*p.r; return true;
}
function solids(){
  const s=[COUNTER, SAFE].concat(SHELVES);
  for(const c of cases) s.push(c);
  return s;
}

/* ---------- gameplay ---------- */
function startAlarm(){
  if(alarm) return;
  alarm=true; wanted=1; toast('Alarm triggered'); sfx.alarm();
  setObjective('Alarm on. Grab $40,000 and escape');
}
function switchWeapon(i){
  if(reloadT>0) return;
  player.weapon = ((i%WEAPONS.length)+WEAPONS.length)%WEAPONS.length;
  fireCd=Math.max(fireCd,0.18); updateHUD();
}
function reload(){
  const w=WEAPONS[player.weapon];
  if(reloadT>0 || player.ammo[player.weapon]>=w.mag) return;
  reloadT=w.reload; sfx.reload();
}
function shoot(){
  const w=WEAPONS[player.weapon];
  if(reloadT>0 || fireCd>0) return;
  if(player.ammo[player.weapon]<=0){ sfx.empty(); fireCd=0.3; reload(); return; }
  player.ammo[player.weapon]--; fireCd=w.rate; muzzle=0.06; shake=Math.min(9,shake+w.kick);
  startAlarm(); sfx.shot(player.weapon);
  const gx=player.x+Math.cos(aim.angle)*34, gy=player.y+Math.sin(aim.angle)*34;
  for(let i=0;i<w.pellets;i++){
    const a=aim.angle + rand(-w.spread,w.spread);
    bullets.push({x:gx,y:gy,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,life:0.9,dmg:w.dmg});
  }
  casings.push({x:player.x,y:player.y,vx:rand(-40,40)-Math.sin(aim.angle)*rand(60,120),
    vy:rand(-40,40)+Math.cos(aim.angle)*rand(60,120),rot:rand(0,TAU),vr:rand(-9,9),life:2.4});
  updateHUD();
}
function burst(x,y,n,colors,speed,life,size,grav){
  for(let i=0;i<n;i++){
    const a=rand(0,TAU), s=rand(speed*0.25,speed);
    particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(life*0.4,life),
      maxLife:life,color:colors[(Math.random()*colors.length)|0],size:rand(size*0.5,size),grav:grav||0});
  }
}
function breakCase(c){
  c.broken=true; sfx.glass(); shake=Math.min(9,shake+3);
  burst(c.x+c.w/2,c.y+c.h/2,42,['#bdf3ff','#ffffff','#7fe7ff','#ffd166'],330,0.8,4,520);
  const pieces=4;
  for(let i=0;i<pieces;i++){
    lootItems.push({x:c.x+rand(24,c.w-24), y:c.y+rand(18,c.h-18),
      value:Math.round(c.value/pieces/50)*50, kind:(Math.random()*4)|0, bob:rand(0,TAU), taken:false});
  }
  toast(c.label+' case smashed');
}
function collect(item){
  item.taken=true; loot+=item.value; sfx.coin();
  burst(item.x,item.y,14,['#ffd166','#fff3c4','#8dffb0'],150,0.55,3.4,0);
  toast('+$'+item.value.toLocaleString('en-US'));
  if(loot>=TARGET) setObjective('Enough loot. Escape through the exit door');
  updateHUD();
}
function endGame(win,title,text){
  state='over';
  $('overlayTitle').textContent=title;
  $('overlayText').textContent=text;
  $('btnResume').classList.add('hidden');
  $('overlay').classList.remove('hidden');
  if(win) sfx.win(); else sfx.lose();
}
function update(dt){
  elapsed+=dt;
  if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.add('hidden'); }
  fireCd-=dt; muzzle-=dt; shake=Math.max(0,shake-dt*26);
  if(reloadT>0){ reloadT-=dt; if(reloadT<=0){ player.ammo[player.weapon]=WEAPONS[player.weapon].mag; updateHUD(); } }

  if(alarm){
    alarmT+=dt; timeLeft-=dt;
    wanted = alarmT>55 ? 3 : alarmT>22 ? 2 : 1;
    if(Math.floor(alarmT)%4===0 && Math.random()<dt*0.5) sfx.alarm();
    if(timeLeft<=0){ timeLeft=0; updateHUD();
      endGame(false,'Lockdown','The shutters came down with $'+loot.toLocaleString('en-US')+' in your bag. Try again, faster.'); return; }
  }

  // movement
  let mx=joy.x, my=joy.y;
  if(keys['arrowleft']||keys['a']) mx-=1;
  if(keys['arrowright']||keys['d']) mx+=1;
  if(keys['arrowup']||keys['w']) my-=1;
  if(keys['arrowdown']||keys['s']) my+=1;
  const ml=Math.hypot(mx,my);
  player.moving = ml>0.12;
  if(player.moving){
    mx/=Math.max(1,ml); my/=Math.max(1,ml);
    player.x+=mx*player.speed*dt; player.y+=my*player.speed*dt;
    player.walk+=dt*11;
    if(!aimLocked) aim.angle=Math.atan2(my,mx);
  }
  player.x=clamp(player.x,WALL+player.r,W-WALL-player.r);
  player.y=clamp(player.y,WALL+player.r,H-player.r+8);
  for(const s of solids()) resolveCircleRect(player,s);
  player.angle=aim.angle;

  if(firing) shoot();

  // bullets
  for(const b of bullets){
    b.x+=b.vx*dt; b.y+=b.vy*dt; b.life-=dt;
    if(b.x<WALL||b.x>W-WALL||b.y<WALL||b.y>H-8){ b.life=0; burst(b.x,b.y,5,['#ffd166','#ffffff'],140,0.3,2.6,300); continue; }
    for(const c of cases){
      if(c.broken) continue;
      if(b.x>c.x&&b.x<c.x+c.w&&b.y>c.y&&b.y<c.y+c.h){
        b.life=0; c.hp-=b.dmg;
        burst(b.x,b.y,10,['#bdf3ff','#ffffff'],220,0.45,3,420);
        if(c.hp<=0) breakCase(c); else { sfx.glass(); startAlarm(); }
        break;
      }
    }
    if(b.life>0 && circleRect(b.x,b.y,3,SAFE) && !SAFE.open){
      b.life=0; burst(b.x,b.y,8,['#ffd166','#ffffff'],180,0.35,2.6,300);
      toast('The safe needs the manager key');
    }
  }
  bullets=bullets.filter(b=>b.life>0);

  for(const p of particles){ p.life-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=p.grav*dt; }
  particles=particles.filter(p=>p.life>0);
  for(const c of casings){ c.life-=dt; c.x+=c.vx*dt; c.y+=c.vy*dt; c.vx*=0.9; c.vy*=0.9; c.rot+=c.vr*dt; }
  casings=casings.filter(c=>c.life>0);

  for(const item of lootItems){
    if(!item.taken && dist2(player.x,player.y,item.x,item.y) < 46*46) collect(item);
  }

  // exit
  if(player.y > H-WALL-26 && player.x>EXIT.x && player.x<EXIT.x+EXIT.w){
    if(loot>=TARGET){
      const bonus=Math.round(timeLeft)*25;
      endGame(true,'Clean getaway','You escaped with $'+loot.toLocaleString('en-US')+' of jewellery plus a $'+bonus.toLocaleString('en-US')+' speed bonus. Total $'+(loot+bonus).toLocaleString('en-US')+'.');
    } else if(!exitWarned){
      exitWarned=true; toast('Need $40,000 before you leave');
      setTimeout(()=>{exitWarned=false;},2600);
    }
  }
  updateHUD();
}
let exitWarned=false, aimLocked=false;

function updateHUD(){
  $('loot').textContent='$'+loot.toLocaleString('en-US');
  const t=Math.max(0,Math.ceil(timeLeft));
  $('timer').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('timer').classList.toggle('low', alarm && timeLeft<30);
  let stars='';
  for(let i=0;i<3;i++) stars+='<span class="'+(i<wanted?'on':'')+'">&#9733;</span>';
  $('stars').innerHTML=stars;
  const w=WEAPONS[player?player.weapon:0];
  $('weaponName').textContent=w.name;
  $('ammo').textContent=(player?player.ammo[player.weapon]:w.mag)+' / '+w.mag;
  $('reloadHint').textContent = reloadT>0 ? 'Reloading...' : 'R to reload';
  $('objectiveFill').style.width=clamp(loot/TARGET*100,0,100)+'%';
}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function drawFloor(){
  const g=ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'#3a2b57'); g.addColorStop(0.45,'#2b2049'); g.addColorStop(1,'#1d1738');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // polished tiles
  ctx.strokeStyle='rgba(255,255,255,0.07)'; ctx.lineWidth=2;
  for(let x=WALL;x<W-WALL;x+=92){ ctx.beginPath(); ctx.moveTo(x,WALL); ctx.lineTo(x,H-WALL); ctx.stroke(); }
  for(let y=WALL;y<H-WALL;y+=92){ ctx.beginPath(); ctx.moveTo(WALL,y); ctx.lineTo(W-WALL,y); ctx.stroke(); }
  // sunset light through windows (top)
  const sun=ctx.createLinearGradient(0,0,260,H);
  sun.addColorStop(0,'rgba(255,150,90,0.34)'); sun.addColorStop(0.55,'rgba(255,110,140,0.10)'); sun.addColorStop(1,'rgba(255,110,140,0)');
  ctx.fillStyle=sun;
  for(let i=0;i<5;i++){
    const x=170+i*300;
    ctx.beginPath(); ctx.moveTo(x,WALL); ctx.lineTo(x+190,WALL); ctx.lineTo(x+420,H-WALL); ctx.lineTo(x+150,H-WALL); ctx.closePath(); ctx.fill();
  }
  // red carpet to exit
  ctx.fillStyle='rgba(150,24,52,0.85)'; ctx.fillRect(W/2-95,H-330,190,330-WALL);
  ctx.strokeStyle='rgba(255,209,102,0.75)'; ctx.lineWidth=4; ctx.strokeRect(W/2-95,H-330,190,330-WALL);
}
function drawWalls(){
  ctx.fillStyle='#241640'; ctx.fillRect(0,0,W,WALL); ctx.fillRect(0,0,WALL,H); ctx.fillRect(W-WALL,0,WALL,H);
  ctx.fillRect(0,H-WALL,EXIT.x,WALL); ctx.fillRect(EXIT.x+EXIT.w,H-WALL,W-EXIT.x-EXIT.w,WALL);
  // windows with sunset
  for(let i=0;i<5;i++){
    const x=170+i*300, g=ctx.createLinearGradient(0,0,0,WALL);
    g.addColorStop(0,'#ffd166'); g.addColorStop(0.6,'#ff7a59'); g.addColorStop(1,'#ff4e8a');
    ctx.fillStyle=g; rr(x,7,190,WALL-14,8); ctx.fill();
    ctx.strokeStyle='rgba(20,8,40,0.8)'; ctx.lineWidth=4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+95,7); ctx.lineTo(x+95,WALL-7); ctx.stroke();
  }
  // neon sign
  ctx.save();
  ctx.font='900 34px ui-rounded,system-ui,sans-serif'; ctx.textAlign='center';
  ctx.shadowColor='#ff4e8a'; ctx.shadowBlur=22; ctx.fillStyle='#ffd7ec';
  ctx.fillText('LUMIÈRE  JOAILLERIE', W/2, 108);
  ctx.shadowColor='#7fe7ff'; ctx.fillStyle='#dff8ff'; ctx.font='700 17px ui-rounded,system-ui,sans-serif';
  ctx.fillText('diamonds  ·  gold  ·  watches', W/2, 134);
  ctx.restore();
  // exit door
  const eg=ctx.createLinearGradient(0,H-WALL,0,H);
  eg.addColorStop(0, loot>=TARGET ? '#8dffb0' : '#5db9ff'); eg.addColorStop(1,'#123a24');
  ctx.fillStyle=eg; ctx.fillRect(EXIT.x,H-WALL,EXIT.w,WALL);
  ctx.fillStyle='#0c2417'; ctx.font='900 24px ui-rounded,system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillText('EXIT', W/2, H-14);
}
function drawJewellery(x,y,kind,seed,t){
  ctx.save(); ctx.translate(x,y);
  const sparkle=0.55+0.45*Math.sin(t*4+seed);
  if(kind===0){ // ring
    ctx.strokeStyle='#ffd166'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(0,4,10,0,TAU); ctx.stroke();
    ctx.fillStyle='#bdf3ff'; ctx.beginPath(); ctx.moveTo(0,-16); ctx.lineTo(8,-7); ctx.lineTo(0,-1); ctx.lineTo(-8,-7); ctx.closePath(); ctx.fill();
  }else if(kind===1){ // necklace
    ctx.strokeStyle='#ffd166'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,-6,15,0.25*Math.PI,0.75*Math.PI); ctx.stroke();
    ctx.fillStyle='#ff8fb8'; ctx.beginPath(); ctx.arc(0,11,6,0,TAU); ctx.fill();
  }else if(kind===2){ // gem
    ctx.fillStyle='#7fe7ff'; ctx.beginPath(); ctx.moveTo(0,-14); ctx.lineTo(13,-3); ctx.lineTo(0,15); ctx.lineTo(-13,-3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.85)'; ctx.lineWidth=2; ctx.stroke();
  }else{ // watch
    ctx.fillStyle='#8a5a2b'; rr(-6,-17,12,34,5); ctx.fill();
    ctx.fillStyle='#f6e7c8'; ctx.beginPath(); ctx.arc(0,0,11,0,TAU); ctx.fill();
    ctx.strokeStyle='#333'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-7); ctx.moveTo(0,0); ctx.lineTo(5,2); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,255,255,'+sparkle+')'; ctx.lineWidth=2;
  const s=7+4*sparkle;
  ctx.beginPath(); ctx.moveTo(14,-14-s); ctx.lineTo(14,-14+s); ctx.moveTo(14-s,-14); ctx.lineTo(14+s,-14); ctx.stroke();
  ctx.restore();
}
function drawCase(c,t){
  // shadow + reflection
  ctx.fillStyle='rgba(0,0,0,0.38)'; rr(c.x+7,c.y+12,c.w,c.h,14); ctx.fill();
  ctx.fillStyle='rgba(127,231,255,0.10)'; rr(c.x,c.y+c.h+4,c.w,20,10); ctx.fill();
  // cabinet base
  const g=ctx.createLinearGradient(c.x,c.y,c.x,c.y+c.h);
  g.addColorStop(0,'#4a2f6e'); g.addColorStop(1,'#2a1a4a');
  ctx.fillStyle=g; rr(c.x,c.y,c.w,c.h,14); ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,0.8)'; ctx.lineWidth=3; ctx.stroke();
  // velvet interior
  ctx.fillStyle='#571d3d'; rr(c.x+12,c.y+12,c.w-24,c.h-24,10); ctx.fill();
  for(let i=0;i<4;i++){
    drawJewellery(c.x+38+i*48, c.y+c.h/2, (c.id+i)%4, c.seed+i*1.7, t);
  }
  if(!c.broken){
    // glass
    const gg=ctx.createLinearGradient(c.x,c.y,c.x+c.w,c.y+c.h);
    gg.addColorStop(0,'rgba(190,240,255,0.42)'); gg.addColorStop(0.45,'rgba(190,240,255,0.08)');
    gg.addColorStop(0.62,'rgba(255,255,255,0.34)'); gg.addColorStop(1,'rgba(190,240,255,0.14)');
    ctx.fillStyle=gg; rr(c.x+5,c.y+5,c.w-10,c.h-10,12); ctx.fill();
    ctx.strokeStyle='rgba(220,250,255,0.85)'; ctx.lineWidth=2.5; ctx.stroke();
    if(c.hp===1){ // cracks
      ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.lineWidth=1.8;
      ctx.beginPath();
      const cx=c.x+c.w/2, cy=c.y+c.h/2;
      for(let i=0;i<7;i++){ const a=i/7*TAU; ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(a)*rand(30,58),cy+Math.sin(a)*rand(16,30)); }
      ctx.stroke();
    }
  }else{
    ctx.strokeStyle='rgba(190,240,255,0.55)'; ctx.lineWidth=2;
    for(let i=0;i<9;i++){
      const x=c.x+14+((c.seed*(i+3))%(c.w-28)), y=c.y+12+((c.seed*(i+7))%(c.h-24));
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+9,y+5); ctx.lineTo(x+3,y+11); ctx.closePath(); ctx.stroke();
    }
  }
  ctx.fillStyle='rgba(255,233,221,0.92)'; ctx.font='700 15px ui-rounded,system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillText(c.label.toUpperCase(), c.x+c.w/2, c.y-9);
}
function drawFurniture(t){
  // counter
  ctx.fillStyle='rgba(0,0,0,0.38)'; rr(COUNTER.x+7,COUNTER.y+12,COUNTER.w,COUNTER.h,14); ctx.fill();
  const g=ctx.createLinearGradient(0,COUNTER.y,0,COUNTER.y+COUNTER.h);
  g.addColorStop(0,'#5a3a82'); g.addColorStop(1,'#33205c');
  ctx.fillStyle=g; rr(COUNTER.x,COUNTER.y,COUNTER.w,COUNTER.h,14); ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,0.85)'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle='#ffe9dd'; ctx.font='800 18px ui-rounded,system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillText('SERVICE COUNTER', COUNTER.x+COUNTER.w/2, COUNTER.y+40);
  // shelves
  for(const s of SHELVES){
    ctx.fillStyle='#3c2766'; rr(s.x,s.y,s.w,s.h,10); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.28)'; ctx.lineWidth=2; ctx.stroke();
    for(let x=s.x+26;x<s.x+s.w-14;x+=44) drawJewellery(x,s.y+s.h/2,(x/44|0)%4,x*0.13,t);
  }
  // safe
  ctx.fillStyle='rgba(0,0,0,0.4)'; rr(SAFE.x+8,SAFE.y+14,SAFE.w,SAFE.h,16); ctx.fill();
  const sg=ctx.createLinearGradient(SAFE.x,SAFE.y,SAFE.x+SAFE.w,SAFE.y+SAFE.h);
  sg.addColorStop(0,'#4d5566'); sg.addColorStop(1,'#232833');
  ctx.fillStyle=sg; rr(SAFE.x,SAFE.y,SAFE.w,SAFE.h,16); ctx.fill();
  ctx.strokeStyle='#9fb4cc'; ctx.lineWidth=4; ctx.stroke();
  ctx.strokeStyle='#c8d6e8'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.arc(SAFE.x+SAFE.w/2,SAFE.y+SAFE.h/2,34,0,TAU); ctx.stroke();
  for(let i=0;i<3;i++){ const a=i/3*TAU+t*0.15;
    ctx.beginPath(); ctx.moveTo(SAFE.x+SAFE.w/2,SAFE.y+SAFE.h/2);
    ctx.lineTo(SAFE.x+SAFE.w/2+Math.cos(a)*34,SAFE.y+SAFE.h/2+Math.sin(a)*34); ctx.stroke(); }
  ctx.fillStyle='#dfe9f5'; ctx.font='900 17px ui-rounded,system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillText('VAULT', SAFE.x+SAFE.w/2, SAFE.y+26);
  // plants
  for(const p of PLANTS){
    ctx.fillStyle='#7a4a2b'; ctx.beginPath(); ctx.arc(p.x,p.y,20,0,TAU); ctx.fill();
    ctx.strokeStyle='#2fae72'; ctx.lineWidth=6; ctx.lineCap='round';
    for(let i=0;i<7;i++){ const a=i/7*TAU+0.4;
      ctx.beginPath(); ctx.moveTo(p.x,p.y);
      ctx.quadraticCurveTo(p.x+Math.cos(a)*26,p.y+Math.sin(a)*26-8,p.x+Math.cos(a)*40,p.y+Math.sin(a)*40+8); ctx.stroke(); }
  }
}
function drawPlayer(t){
  const p=player, w=WEAPONS[p.weapon];
  ctx.save(); ctx.translate(p.x,p.y);
  // shadow + floor reflection
  ctx.fillStyle='rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(4,16,26,11,0,0,TAU); ctx.fill();
  ctx.fillStyle='rgba(255,122,89,0.14)'; ctx.beginPath(); ctx.ellipse(0,30,20,8,0,0,TAU); ctx.fill();
  ctx.rotate(p.angle);
  const step=p.moving?Math.sin(p.walk)*9:0;
  // legs
  ctx.strokeStyle='#22263a'; ctx.lineWidth=11; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-6,7); ctx.lineTo(-20+step,13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6,-7); ctx.lineTo(-20-step,-13); ctx.stroke();
  // shoes
  ctx.fillStyle='#f2f2f2';
  ctx.beginPath(); ctx.arc(-22+step,13,6,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(-22-step,-13,6,0,TAU); ctx.fill();
  // torso (jacket)
  const g=ctx.createLinearGradient(-18,-18,18,18);
  g.addColorStop(0,'#ff7a59'); g.addColorStop(1,'#c93a6e');
  ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(0,0,21,17,0,0,TAU); ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.lineWidth=2; ctx.stroke();
  // loot bag
  ctx.fillStyle='#2e7d4f'; rr(-30,-11,17,22,7); ctx.fill();
  ctx.fillStyle='#dff5e6'; ctx.font='900 14px system-ui,sans-serif'; ctx.textAlign='center';
  ctx.fillText('$',-21.5,5);
  // arms to gun
  ctx.strokeStyle='#e8a583'; ctx.lineWidth=9;
  ctx.beginPath(); ctx.moveTo(8,12); ctx.lineTo(26,5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8,-12); ctx.lineTo(24,-4); ctx.stroke();
  // gun (original drawn shapes)
  ctx.fillStyle='#1c1f2a';
  if(p.weapon===0){ rr(20,-4,w.len,8,3); ctx.fill(); rr(22,2,8,11,3); ctx.fill(); }
  else if(p.weapon===1){ rr(16,-4.5,w.len,9,3); ctx.fill(); rr(30,3,8,14,3); ctx.fill(); rr(8,-3,12,7,3); ctx.fill(); }
  else { rr(16,-5.5,w.len,11,4); ctx.fill(); ctx.fillStyle='#7a4a2b'; rr(24,3,16,8,4); ctx.fill(); }
  ctx.fillStyle='#454c61'; rr(20+w.len-8,-2.5,8,5,2); ctx.fill();
  // head + cap
  ctx.fillStyle='#e8a583'; ctx.beginPath(); ctx.arc(2,0,12.5,0,TAU); ctx.fill();
  ctx.fillStyle='#232946'; ctx.beginPath(); ctx.arc(0,0,12.5,Math.PI*0.55,Math.PI*1.45); ctx.fill();
  ctx.fillStyle='#ff4e8a'; rr(8,-11,13,22,6); ctx.fill();
  // muzzle flash
  if(muzzle>0){
    const fx=24+w.len, fl=30+Math.random()*22;
    ctx.save(); ctx.translate(fx,0);
    ctx.fillStyle='rgba(255,209,102,0.95)';
    ctx.beginPath(); ctx.moveTo(0,-9); ctx.lineTo(fl,0); ctx.lineTo(0,9); ctx.lineTo(9,0); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(6,0,7,0,TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function draw(t){
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  ctx.fillStyle='#120826'; ctx.fillRect(0,0,view.w,view.h);
  // camera: fit store, follow slightly on small screens
  const fit=Math.min(view.w/W, view.h/H);
  const zoom = view.w<700 ? Math.max(fit, Math.min(view.w/760, view.h/620)) : fit;
  cam.zoom=zoom;
  const tx=clamp(player?player.x:W/2, view.w/(2*zoom), Math.max(view.w/(2*zoom), W-view.w/(2*zoom)));
  const ty=clamp(player?player.y:H/2, view.h/(2*zoom), Math.max(view.h/(2*zoom), H-view.h/(2*zoom)));
  cam.x += (tx-cam.x)*0.12; cam.y += (ty-cam.y)*0.12;
  const shx=shake?rand(-shake,shake):0, shy=shake?rand(-shake,shake):0;
  ctx.translate(view.w/2+shx, view.h/2+shy);
  ctx.scale(zoom,zoom);
  ctx.translate(-cam.x,-cam.y);

  drawFloor(); drawWalls(); drawFurniture(t);
  for(const c of cases) drawCase(c,t);
  // loot items
  for(const item of lootItems){
    if(item.taken) continue;
    const bobY=Math.sin(t*3.4+item.bob)*4;
    ctx.fillStyle='rgba(255,209,102,0.28)';
    ctx.beginPath(); ctx.arc(item.x,item.y,24+4*Math.sin(t*4+item.bob),0,TAU); ctx.fill();
    drawJewellery(item.x,item.y+bobY,item.kind,item.bob*10,t);
  }
  // casings
  ctx.fillStyle='#e8b64c';
  for(const c of casings){ ctx.save(); ctx.translate(c.x,c.y); ctx.rotate(c.rot); ctx.fillRect(-4,-1.8,8,3.6); ctx.restore(); }
  drawPlayer(t);
  // bullets
  ctx.strokeStyle='#ffe9a8'; ctx.lineWidth=3.4; ctx.lineCap='round';
  for(const b of bullets){
    ctx.beginPath(); ctx.moveTo(b.x-b.vx*0.016,b.y-b.vy*0.016); ctx.lineTo(b.x,b.y); ctx.stroke();
  }
  // particles
  for(const p of particles){
    ctx.globalAlpha=clamp(p.life/p.maxLife,0,1); ctx.fillStyle=p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,TAU); ctx.fill();
  }
  ctx.globalAlpha=1;
  // alarm lights
  if(alarm){
    const a=0.10+0.08*Math.sin(t*7);
    ctx.fillStyle='rgba(255,40,70,'+a+')'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(60,120,255,'+(a*0.8)+')';
    ctx.beginPath(); ctx.arc(W*0.2,60,190,0,TAU); ctx.fill();
    ctx.fillStyle='rgba(255,40,70,'+(a*0.9)+')';
    ctx.beginPath(); ctx.arc(W*0.8,60,190,0,TAU); ctx.fill();
  }
  // vignette
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  const v=ctx.createRadialGradient(view.w/2,view.h/2,Math.min(view.w,view.h)*0.42,view.w/2,view.h/2,Math.max(view.w,view.h)*0.78);
  v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(8,2,24,0.5)');
  ctx.fillStyle=v; ctx.fillRect(0,0,view.w,view.h);
}

/* ---------- input ---------- */
function screenToWorld(sx,sy){
  return {x: cam.x + (sx-view.w/2)/cam.zoom, y: cam.y + (sy-view.h/2)/cam.zoom};
}
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(); keys[k]=true;
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(state!=='playing') return;
  if(k==='1') switchWeapon(0); if(k==='2') switchWeapon(1); if(k==='3') switchWeapon(2);
  if(k==='q') switchWeapon(player.weapon+1);
  if(k==='r') reload();
  if(k==='p'||k==='escape') pauseGame();
});
window.addEventListener('keyup',e=>{ keys[e.key.toLowerCase()]=false; });

let mouseDown=false;
canvas.addEventListener('pointermove',e=>{
  if(state!=='playing') return;
  if(e.pointerType==='mouse' || aimTouchId===e.pointerId){
    const w=screenToWorld(e.clientX,e.clientY);
    aim.angle=Math.atan2(w.y-player.y,w.x-player.x); aimLocked=true;
  }
});
canvas.addEventListener('pointerdown',e=>{
  if(state!=='playing') return;
  initAudio(); if(AC&&AC.state==='suspended') AC.resume();
  if(e.pointerType==='mouse'){
    mouseDown=true; firing=true;
    const w=screenToWorld(e.clientX,e.clientY);
    aim.angle=Math.atan2(w.y-player.y,w.x-player.x); aimLocked=true;
  }else if(e.clientX>view.w*0.42){
    aimTouchId=e.pointerId;
    const w=screenToWorld(e.clientX,e.clientY);
    aim.angle=Math.atan2(w.y-player.y,w.x-player.x); aimLocked=true;
  }
});
window.addEventListener('pointerup',e=>{
  if(e.pointerType==='mouse'){ mouseDown=false; if(!fireHeld) firing=false; }
  if(aimTouchId===e.pointerId) aimTouchId=null;
});
let aimTouchId=null, fireHeld=false;

// joystick
const joyEl=$('joystick'), stick=$('stick');
function joyMove(e){
  const r=joyEl.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width/2), dy=(e.clientY-cy)/(r.height/2);
  const m=Math.hypot(dx,dy); if(m>1){dx/=m;dy/=m;}
  joy.x=dx; joy.y=dy;
  stick.style.transform='translate(calc(-50% + '+(dx*36)+'px), calc(-50% + '+(dy*36)+'px))';
}
joyEl.addEventListener('pointerdown',e=>{ joy.active=true; joy.id=e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove',e=>{ if(joy.active&&e.pointerId===joy.id) joyMove(e); });
function joyEnd(e){ if(e.pointerId===joy.id){ joy.active=false; joy.x=0; joy.y=0; stick.style.transform='translate(-50%,-50%)'; } }
joyEl.addEventListener('pointerup',joyEnd); joyEl.addEventListener('pointercancel',joyEnd);

function bindHold(id,on,off){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); initAudio(); on(); });
  el.addEventListener('pointerup',off); el.addEventListener('pointercancel',off); el.addEventListener('pointerleave',off);
}
bindHold('btnFire',()=>{ fireHeld=true; firing=true; },()=>{ fireHeld=false; if(!mouseDown) firing=false; });
$('btnWeapon').addEventListener('click',()=>switchWeapon(player.weapon+1));
$('btnReload').addEventListener('click',reload);

/* ---------- menu / state ---------- */
function startGame(){
  initAudio(); if(AC&&AC.state==='suspended') AC.resume();
  reset(); state='playing';
  $('menu').classList.add('hidden'); $('overlay').classList.add('hidden');
  $('hud').classList.remove('hidden');
  toast('Grab $40,000, then escape');
}
function pauseGame(){
  if(state!=='playing') return;
  state='paused';
  $('overlayTitle').textContent='Paused';
  $('overlayText').textContent='Loot so far: $'+loot.toLocaleString('en-US')+'. Wanted: '+wanted+' star'+(wanted===1?'':'s')+'.';
  $('btnResume').classList.remove('hidden');
  $('overlay').classList.remove('hidden');
}
$('btnStart').addEventListener('click',startGame);
$('btnResume').addEventListener('click',()=>{ state='playing'; $('overlay').classList.add('hidden'); });
$('btnRestart').addEventListener('click',startGame);
$('btnPause').addEventListener('click',pauseGame);
function setQuality(q){
  quality=q; resize();
  const label='Resolution: '+(q==='high'?'High':'Balanced');
  $('btnQualityMenu').textContent=label;
  $('btnQuality').textContent=q==='high'?'High res':'Balanced';
}
function setSound(on){
  soundOn=on;
  $('btnSoundMenu').textContent='Sound: '+(on?'On':'Off');
  $('btnSound').textContent=on?'Sound on':'Sound off';
  if(on) initAudio();
}
$('btnQualityMenu').addEventListener('click',()=>setQuality(quality==='high'?'balanced':'high'));
$('btnQuality').addEventListener('click',()=>setQuality(quality==='high'?'balanced':'high'));
$('btnSoundMenu').addEventListener('click',()=>setSound(!soundOn));
$('btnSound').addEventListener('click',()=>setSound(!soundOn));

/* ---------- main loop ---------- */
reset(); resize();
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  let dt=(now-last)/1000; last=now;
  dt=clamp(dt,0,0.05);
  if(state==='playing') update(dt);
  draw(now/1000);
}
requestAnimationFrame(frame);

/* exposed for logic tests */
window.__heist={circleRect,resolveCircleRect,makeCases,WEAPONS,TARGET};
