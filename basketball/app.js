import * as C from "./core.js";
const $=(id)=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem("hoopstats-"+k);return v?JSON.parse(v):d}catch{return d}},
set(k,v){try{localStorage.setItem("hoopstats-"+k,JSON.stringify(v))}catch{}}};

const STR={
he:{subtitle:"סטטיסטיקות כדורסל",playerName:"שם השחקן",chooseMode:"מצבי אימון",fgPct:"אחוז קליעה",
makesShots:"קליעות / זריקות",streak:"רצף",tapCourt:"הקישו על המגרש איפה זרקתם",undo:"בטל",
endSession:"סיום ושמירה",made:"קלעתי",miss:"החמצתי",shotSpot:"מיקום זריקה",back:"חזרה",
startWithCamera:"התחל עם מצלמה",startManual:"התחל בלי מצלמה",quickDrills:"תרגילים מהירים",
drillLibrary:"ספריית תרגילים",settings:"הגדרות",voiceFeedback:"קול מעודד",hapticFeedback:"רטט",
sensitivity:"רגישות זיהוי כדור",clearHistory:"מחק היסטוריה",shareCard:"שתף כרטיס",
hello:(n)=>n?`שלום ${n}`:"מוכן לזרוק?",today:(s)=>`היום: ${s.makes}/${s.shots} · ${s.fgPct}%`,
goal:(g)=>`יעד יומי: ${g} קליעות`,goalDone:"היעד היומי הושלם!",
weak:(z,p)=>`האזור החלש: ${z} (${p}%). נסה את התרגיל המוצע.`,
weekly:(w)=>`השבוע: ${w.sessions} אימונים · ${w.makes}/${w.shots} · ${w.fgPct}%`,
target:(n)=>`יעד: ${n} קליעות`,drillDone:"התרגיל הושלם!",pb:"שיא אישי חדש!",
navHome:"בית",navCamera:"מצלמה",navDrills:"תרגילים",navProgress:"התקדמות",
modes:{free:["זריקות חופשיות","זרקו ורשמו"],ft:["זריקות עונשין","אתגר רצף מהקו"],
atw:["מסביב לעולם","קלעו מכל 7 הנקודות"],timer:["אתגר 60 שניות","כמה קליעות בדקה?"]},
types:{"2pt":"2 נקודות","3pt":"3 נקודות",ft:"עונשין"},
zones:{paint:"מתחת לסל","left-mid":"אמצע שמאל","right-mid":"אמצע ימין",top:"למעלה",
"left-corner3":"פינה שמאל 3","right-corner3":"פינה ימין 3","left-wing3":"כנף שמאל 3","right-wing3":"כנף ימין 3",deep:"רחוק"},
sessionMeta:(s,spm)=>`${s.shots} זריקות · ${spm} לדקה · שיא רצף ${s.bestStreak}`,
atwSpot:(i,n)=>`נקודה ${i+1} מתוך ${n}`,atwDone:"סיימתם מסביב לעולם!",
ftStreak:(n)=>`רצף עונשין: ${n}`,timerLeft:(s)=>`נשארו ${s} שניות`,timerDone:(n)=>`הזמן נגמר! ${n} קליעות`,
saved:"האימון נשמר",noHistory:"עדיין אין אימונים שמורים.",noShots:"עדיין אין זריקות. התחילו לזרוק!",
steps:["הניחו את הטלפון","סמנו את הסל","כוונו את הכדור","זרקו!"],
stepText:["הניחו את הטלפון כך שרואים את הסל ואתכם, ואז הפעילו מצלמה.",
"הקישו על הסל בתמונה כדי לסמן אותו.","הקישו על הכדור כדי לכוון את הצבע שלו.",
"זרקו! המצלמה סופרת קליעות והחמצות."],
stepBtn:["הפעל מצלמה","סימנתי את הסל","הכדור מכוון","אני זורק"],
flipCamera:"הפוך מצלמה",stopCamera:"עצור",
camHonest:"עובד הכי טוב עם כדור כתום, אור טוב ורקע פשוט. תמיד אפשר לתקן ידנית.",
correct:"נכון",flipResult:"הפוך",deleteShot:"מחק",allTime:"כל הזמנים",zoneChart:"מפת אזורים",
trend:"מגמה",records:"שיאים",pastSessions:"אימונים קודמים",
ballSeen:(p)=>`רואה את הכדור · ${p}%`,ballLost:"מחפש את הכדור...",
camDenied:"אין גישה למצלמה. אשרו מצלמה, או רשמו ידנית.",
camUnsupported:"הדפדפן לא תומך במצלמה כאן. אפשר לרשום ידנית.",
autoShot:(m,p)=>`המצלמה זיהתה: ${m?"קליעה":"החמצה"} (${p}%)`,
recBest:"אחוז הכי טוב (10+)",recMakes:"הכי הרבה קליעות",recStreak:"רצף הכי ארוך",recCareer:"אחוז כל הזמנים",
confirmClear:"למחוק את כל ההיסטוריה?",points:"נקודות",
voiceMake:(n)=>n>=3?`רצף של ${n}!`:"קליעה!",voiceGoal:"היעד היומי הושלם!"},
en:{subtitle:"Basketball stats",playerName:"Player name",chooseMode:"Training modes",fgPct:"FG%",
makesShots:"Makes / shots",streak:"Streak",tapCourt:"Tap the court where you shot from",undo:"Undo",
endSession:"End + save",made:"Made it",miss:"Missed",shotSpot:"Shot spot",back:"Back",
startWithCamera:"Start with camera",startManual:"Start without camera",quickDrills:"Quick drills",
drillLibrary:"Drill library",settings:"Settings",voiceFeedback:"Voice feedback",hapticFeedback:"Vibration",
sensitivity:"Ball detection sensitivity",clearHistory:"Clear history",shareCard:"Share card",
hello:(n)=>n?`Hi ${n}`:"Ready to shoot?",today:(s)=>`Today: ${s.makes}/${s.shots} · ${s.fgPct}%`,
goal:(g)=>`Daily goal: ${g} makes`,goalDone:"Daily goal complete!",
weak:(z,p)=>`Weakest zone: ${z} (${p}%). Try the suggested drill.`,
weekly:(w)=>`This week: ${w.sessions} sessions · ${w.makes}/${w.shots} · ${w.fgPct}%`,
target:(n)=>`Target: ${n} makes`,drillDone:"Drill complete!",pb:"New personal best!",
navHome:"Home",navCamera:"Camera",navDrills:"Drills",navProgress:"Progress",
modes:{free:["Free shooting","Shoot and log"],ft:["Free throws","Streak challenge"],
atw:["Around the world","Make all 7 spots"],timer:["60-second challenge","Makes in a minute?"]},
types:{"2pt":"2PT","3pt":"3PT",ft:"Free throw"},
zones:{paint:"Paint","left-mid":"Left mid","right-mid":"Right mid",top:"Top",
"left-corner3":"Left corner 3","right-corner3":"Right corner 3","left-wing3":"Left wing 3","right-wing3":"Right wing 3",deep:"Deep"},
sessionMeta:(s,spm)=>`${s.shots} shots · ${spm}/min · best streak ${s.bestStreak}`,
atwSpot:(i,n)=>`Spot ${i+1} of ${n}`,atwDone:"Around the world complete!",
ftStreak:(n)=>`Free-throw streak: ${n}`,timerLeft:(s)=>`${s} seconds left`,timerDone:(n)=>`Time! ${n} makes`,
saved:"Session saved",noHistory:"No saved sessions yet.",noShots:"No shots yet. Start shooting!",
steps:["Place the phone","Mark the hoop","Calibrate the ball","Shoot!"],
stepText:["Place the phone so it sees the hoop and you, then start the camera.",
"Tap the hoop in the picture to mark it.","Tap the ball to calibrate its colour.",
"Shoot! The camera counts makes and misses."],
stepBtn:["Start camera","Hoop marked","Ball calibrated","I'm shooting"],
flipCamera:"Flip camera",stopCamera:"Stop",
camHonest:"Works best with an orange ball, good light and a plain background. Manual correction always there.",
correct:"Correct",flipResult:"Flip",deleteShot:"Delete",allTime:"All time",zoneChart:"Zone chart",
trend:"Trend",records:"Records",pastSessions:"Past sessions",
ballSeen:(p)=>`Ball tracked · ${p}%`,ballLost:"Looking for the ball...",
camDenied:"No camera access. Allow the camera, or log manually.",
camUnsupported:"This browser cannot use the camera here. Manual logging works.",
autoShot:(m,p)=>`Camera detected: ${m?"MAKE":"MISS"} (${p}%)`,
recBest:"Best FG% (10+)",recMakes:"Most makes",recStreak:"Longest streak",recCareer:"Career FG%",
confirmClear:"Delete all history?",points:"points",
voiceMake:(n)=>n>=3?`${n} in a row!`:"Make!",voiceGoal:"Daily goal complete!"}};

let lang=store.get("lang","he"); const t=()=>STR[lang];
let sessions=store.get("sessions",[]).filter(C.isValidSession);
let session=C.createSession("free");
let shotType="2pt", courtSpot=null, atwIndex=0, timerEndsAt=null, lastAutoShotIdx=-1;
let activeDrill=null, camStep=0, goal=store.get("goal",50);
let voiceOn=store.get("voice",false), hapticOn=store.get("haptic",true);
let goalCelebrated=false;

const ICONS={
home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>',
camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
drills:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
progress:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
free:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/></svg>',
ft:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><path d="M12 3v18M5 8h14M7 21h10"/></svg>',
atw:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
timer:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>'};

function toast(msg){const el=$("toast");el.textContent=msg;el.classList.remove("hidden");
clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.add("hidden"),2600);}
function speak(text){if(!voiceOn||!("speechSynthesis" in window))return;
try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
u.lang=lang==="he"?"he-IL":"en-GB";u.rate=1.05;speechSynthesis.speak(u);}catch{}}
function buzz(p){if(hapticOn&&navigator.vibrate)navigator.vibrate(p);}

function courtSVG(zoneData,spot){
const W=400,H=340;let zoneRects="";
if(zoneData){const blocks={"left-corner3":[0,0,72,110],"right-corner3":[328,0,72,110],
paint:[136,0,128,108],"left-mid":[72,0,64,170],"right-mid":[264,0,64,170],
"left-wing3":[0,110,110,150],"right-wing3":[290,110,110,150],top:[110,170,180,90],deep:[110,260,180,80]};
for(const[z,[x,y,w,h]]of Object.entries(blocks)){const d=zoneData[z];
const fill=!d||!d.shots?"rgba(255,255,255,.03)":d.pct>=60?"rgba(46,224,111,.45)":d.pct>=40?"rgba(255,178,94,.45)":"rgba(255,77,77,.4)";
zoneRects+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
if(d&&d.shots)zoneRects+=`<text x="${x+w/2}" y="${y+h/2+5}" fill="#fff" font-size="15" font-weight="800" text-anchor="middle">${d.makes}/${d.shots}</text>`;}}
const spotDot=spot?`<circle cx="${spot.cx*W}" cy="${spot.cy*H}" r="11" fill="#ff7a1a" stroke="#fff" stroke-width="3"/>`:"";
const atwDots=session.mode==="atw"&&!zoneData?C.ATW_SPOTS.map((s,i)=>
`<circle cx="${s.cx*W}" cy="${s.cy*H}" r="${i===atwIndex?13:8}" fill="${i<atwIndex?"#2ee06f":i===atwIndex?"#ff7a1a":"#333"}" stroke="#fff" stroke-width="2"/><text x="${s.cx*W}" y="${s.cy*H+4}" fill="#000" font-size="11" font-weight="900" text-anchor="middle">${i+1}</text>`).join(""):"";
return `<svg viewBox="0 0 ${W} ${H}" role="img"><rect width="${W}" height="${H}" fill="#0b0b10"/>${zoneRects}
<g fill="none" stroke="#8a8a96" stroke-width="2.5"><rect x="4" y="4" width="${W-8}" height="${H-8}"/>
<rect x="136" y="4" width="128" height="150"/><circle cx="200" cy="154" r="46"/>
<path d="M28 4v92a196 196 0 0 0 344 0V4"/><line x1="168" y1="34" x2="232" y2="34" stroke="#fff"/></g>
<circle cx="200" cy="46" r="13" fill="none" stroke="#ff7a1a" stroke-width="3.5"/>${atwDots}${spotDot}</svg>`;}

const TABS=[["home","navHome"],["camera","navCamera"],["drills","navDrills"],["progress","navProgress"]];
let currentTab="home";
function renderNav(){
$("bottomNav").innerHTML=TABS.map(([id,key])=>
`<button class="nav-btn ${currentTab===id?"active":""}" data-tab="${id}" type="button">${ICONS[id]}<span>${t()[key]}</span></button>`).join("");
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));}
function showTab(id){
currentTab=id==="session"?"home":id;
document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+id));
if(id!=="camera")stopCamera();
renderNav();renderAll();window.scrollTo(0,0);}

function drillCard(d,small){
const[name,desc]=d[lang];
return `<button class="drill-card ${small?"small":""}" data-drill="${d.id}" type="button">
<div class="mode-name">${name}</div><div class="mode-desc">${desc}</div>
<div class="drill-target">${t().target(d.target)}</div></button>`;}
function bindDrills(root){root.querySelectorAll("[data-drill]").forEach(b=>
b.addEventListener("click",()=>startDrill(b.dataset.drill)));}

function renderHome(){
const today=C.todayStats(sessions,session);
const gp=C.goalProgress(today,goal);
const r=54,circ=2*Math.PI*r;
$("goalRing").innerHTML=`<svg viewBox="0 0 128 128" class="ring">
<circle cx="64" cy="64" r="${r}" fill="none" stroke="#26262f" stroke-width="11"/>
<circle cx="64" cy="64" r="${r}" fill="none" stroke="${gp.done?"#2ee06f":"#ff7a1a"}" stroke-width="11"
stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ*(1-gp.pct/100)}"
transform="rotate(-90 64 64)"/>
<text x="64" y="60" fill="#fff" font-size="27" font-weight="900" text-anchor="middle">${gp.makes}/${gp.goal}</text>
<text x="64" y="82" fill="#9a9aa5" font-size="12" font-weight="700" text-anchor="middle">${gp.pct}%</text></svg>`;
$("heroHello").textContent=t().hello(store.get("playerName",""));
$("todayLine").textContent=gp.done?t().goalDone:t().today(today);
$("goalLabel").textContent=t().goal(goal);
$("startCameraBtn").textContent=t().startWithCamera;
$("startManualBtn").textContent=t().startManual;
const allShots=sessions.flatMap(s=>s.shots).concat(session.shots);
const weak=C.weaknessFinder(allShots);
if(weak.worst){const d=C.DRILLS.find(x=>x.id===weak.drillId);
$("weakCard").classList.remove("hidden");
$("weakCard").innerHTML=`<div class="weak-text">${t().weak(t().zones[weak.worst.zone],weak.worst.pct)}</div>`+drillCard(d,true);
bindDrills($("weakCard"));}
else $("weakCard").classList.add("hidden");
$("drillRow").innerHTML=C.DRILLS.slice(0,3).map(d=>drillCard(d,true)).join("");
bindDrills($("drillRow"));}

function renderSession(){
const s=C.computeStats(session.shots);
const dur=Date.now()-session.startedAt;
$("sessionModeLabel").textContent=activeDrill?activeDrill[lang][0]:t().modes[session.mode][0];
$("sessionMeta").textContent=t().sessionMeta(s,C.shotsPerMinute(session.shots,dur));
$("statFg").textContent=s.fgPct+"%";
$("statMakes").textContent=`${s.makes}/${s.shots}`;
$("statStreak").textContent=s.currentStreak;
$("madeBtn").textContent=t().made;$("missBtn").textContent=t().miss;
$("camMadeBtn").textContent=t().made;$("camMissBtn").textContent=t().miss;
$("typeCycleBtn").textContent=t().types[shotType];
$("camScore").textContent=s.shots?`${s.makes}/${s.shots} · ${s.fgPct}%`:"";
let challenge="";
if(activeDrill)challenge=`${t().target(activeDrill.target)} · ${s.makes}/${activeDrill.target}`;
else if(session.mode==="atw")challenge=atwIndex>=C.ATW_SPOTS.length?t().atwDone:t().atwSpot(atwIndex,C.ATW_SPOTS.length);
else if(session.mode==="ft")challenge=t().ftStreak(s.currentStreak);
else if(session.mode==="timer"&&timerEndsAt){const left=Math.ceil((timerEndsAt-Date.now())/1000);
challenge=left>0?t().timerLeft(left):t().timerDone(s.makes);}
$("challengeLine").textContent=challenge;
$("courtTap").innerHTML=courtSVG(null,courtSpot);}

function renderDrills(){
$("drillList").innerHTML=C.DRILLS.map(d=>drillCard(d,false)).join("");
bindDrills($("drillList"));
$("modeGrid").innerHTML=Object.entries(t().modes).map(([id,[name,desc]])=>
`<button class="mode-card" data-mode="${id}" type="button">${ICONS[id]}<div class="mode-name">${name}</div><div class="mode-desc">${desc}</div></button>`).join("");
document.querySelectorAll(".mode-card").forEach(b=>b.addEventListener("click",()=>{
setMode(b.dataset.mode);showTab("session");}));}

function renderProgress(){
const allShots=sessions.flatMap(s=>s.shots).concat(session.shots);
const s=C.computeStats(allShots);
$("careerStats").innerHTML=`
<div class="big-stat"><div class="big-num">${s.fgPct}%</div><div class="big-lab">${t().fgPct}</div></div>
<div class="big-stat"><div class="big-num">${s.makes}/${s.shots}</div><div class="big-lab">${t().makesShots}</div></div>
<div class="big-stat"><div class="big-num">${s.points}</div><div class="big-lab">${t().points}</div></div>`;
$("weeklyLine").textContent=t().weekly(C.weeklySummary(sessions.concat(session.shots.length?[session]:[])));
$("typeBars").innerHTML=C.SHOT_TYPES.map(ty=>{const b=s.byType[ty];
return `<div class="bar-row"><div class="bar-lab">${t().types[ty]}</div>
<div class="bar-track"><div class="bar-fill" style="width:${b.pct}%"></div></div>
<div class="bar-val">${b.makes}/${b.shots} · ${b.pct}%</div></div>`;}).join("");
const zs=C.zoneStats(allShots);
$("courtZones").innerHTML=courtSVG(zs,null);
$("zoneList").innerHTML=C.ZONES.filter(z=>zs[z].shots).sort((a,b)=>zs[b].shots-zs[a].shots)
.map(z=>`<div class="zone-row"><span>${t().zones[z]}</span><b>${zs[z].makes}/${zs[z].shots} · ${zs[z].pct}%</b></div>`).join("")
||`<p class="muted center">${t().noShots}</p>`;
const weak=C.weaknessFinder(allShots);
$("weakLine").innerHTML=weak.worst?`<p class="weak-text center">${t().weak(t().zones[weak.worst.zone],weak.worst.pct)}</p>`:"";
const tr=C.trend(sessions.concat(session.shots.length?[session]:[]));
$("trendChart").innerHTML=tr.length?`<div class="trend">${tr.map(p=>
`<div class="trend-col"><div class="trend-lab">${p.fgPct}%</div><div class="trend-bar" style="height:${Math.max(4,p.fgPct)}%"></div><div class="trend-lab">${p.makes}/${p.shots}</div></div>`).join("")}</div>`
:`<p class="muted center">${t().noShots}</p>`;
const rec=C.records(sessions);
$("recordsBox").innerHTML=`<div class="record-grid">
<div class="record"><div class="record-num">${rec.bestSession?rec.bestSession.fgPct+"%":"—"}</div><div class="record-lab">${t().recBest}</div></div>
<div class="record"><div class="record-num">${rec.mostMakes?rec.mostMakes.makes:"—"}</div><div class="record-lab">${t().recMakes}</div></div>
<div class="record"><div class="record-num">${rec.bestStreak}</div><div class="record-lab">${t().recStreak}</div></div>
<div class="record"><div class="record-num">${rec.careerPct}%</div><div class="record-lab">${t().recCareer}</div></div></div>`;
$("historyList").innerHTML=sessions.length?[...sessions].reverse().map(s2=>{
const sum=C.summarizeSession(s2);const d=new Date(s2.startedAt);
const name=s2.drill?(C.DRILLS.find(x=>x.id===s2.drill)?.[lang][0]||s2.mode):(t().modes[s2.mode]?t().modes[s2.mode][0]:s2.mode);
return `<div class="history-item"><div><b>${name}</b>
<div class="muted small">${d.toLocaleDateString(lang==="he"?"he-IL":"en-GB")} · ${C.fmtDuration(sum.durationMs)}</div></div>
<div style="text-align:end"><b>${sum.makes}/${sum.shots} · ${sum.fgPct}%</b>
<div class="muted small">${t().streak} ${sum.bestStreak}</div></div></div>`;}).join("")
:`<p class="muted center">${t().noHistory}</p>`;
$("versionLine").textContent=C.VERSION;}

function renderCamSteps(){
$("camSteps").innerHTML=t().steps.map((s,i)=>
`<div class="step ${i===camStep?"active":i<camStep?"done":""}"><span class="step-num">${i<camStep?"✓":i+1}</span>${s}</div>`).join("");
$("camStepText").textContent=t().stepText[camStep];
$("camMainBtn").textContent=t().stepBtn[camStep];
$("camMainBtn").classList.toggle("hidden",camStep>=3);
$("camBackBtn").classList.toggle("hidden",camStep===0);
$("camShotBox").classList.toggle("hidden",camStep<3);
$("camFlipBtn").classList.toggle("hidden",!stream);
$("camStopBtn").classList.toggle("hidden",!stream);}

function renderAll(){
document.documentElement.lang=lang;
document.documentElement.dir=lang==="he"?"rtl":"ltr";
$("langBtn").textContent=lang==="he"?"EN":"עברית";
document.querySelectorAll("[data-i18n]").forEach(el=>{const v=t()[el.dataset.i18n];
if(typeof v==="string")el.textContent=v;});
renderHome();renderSession();renderDrills();renderProgress();renderCamSteps();renderNav();}

// ---------- Session logic ----------
function setMode(mode){
if(session.shots.length&&!session.endedAt)endSession(false);
session=C.createSession(mode);activeDrill=null;
atwIndex=0;courtSpot=null;lastAutoShotIdx=-1;
shotType=mode==="ft"?"ft":"2pt";
timerEndsAt=mode==="timer"?Date.now()+60000:null;
hideConfirm();}
function startDrill(id){
const d=C.DRILLS.find(x=>x.id===id);if(!d)return;
setMode(d.mode);activeDrill=d;session.drill=d.id;shotType=d.type;
showTab("session");}
function logShot(made,source="manual"){
const shot={made,type:shotType,source,at:Date.now()};
if(session.mode==="atw"&&atwIndex<C.ATW_SPOTS.length){
shot.cx=C.ATW_SPOTS[atwIndex].cx;shot.cy=C.ATW_SPOTS[atwIndex].cy;
if(made)atwIndex++;}
else if(courtSpot){shot.cx=courtSpot.cx;shot.cy=courtSpot.cy;}
session.shots.push(shot);
const s=C.computeStats(session.shots);
if(made){buzz([40]);if(s.currentStreak>=3||s.makes%10===0)speak(t().voiceMake(s.currentStreak));}
const gp=C.goalProgress(C.todayStats(sessions,session),goal);
if(gp.done&&!goalCelebrated){goalCelebrated=true;toast(t().goalDone);speak(t().voiceGoal);buzz([80,50,80,50,120]);}
if(activeDrill&&s.makes>=activeDrill.target&&!logShot._drillDone){
logShot._drillDone=true;toast(t().drillDone);buzz([80,50,120]);}
renderAll();
return session.shots.length-1;}
function endSession(announce=true){
if(!session.shots.length){session=C.createSession(session.mode);activeDrill=null;renderAll();return;}
session.endedAt=Date.now();
const pb=C.isPersonalBest(session,sessions);
sessions.push(session);store.set("sessions",sessions);
const mode=session.mode;
session=C.createSession(mode);activeDrill=null;logShot._drillDone=false;
atwIndex=0;courtSpot=null;timerEndsAt=mode==="timer"?Date.now()+60000:null;
renderAll();
if(announce)toast(pb?t().pb:t().saved);
if(pb)buzz([100,60,100,60,160]);}

// ---------- Share card ----------
async function shareCard(){
const allShots=sessions.flatMap(s=>s.shots).concat(session.shots);
const s=C.computeStats(allShots);const rec=C.records(sessions);
const cv=document.createElement("canvas");cv.width=1080;cv.height=1350;
const x=cv.getContext("2d");
x.fillStyle="#000";x.fillRect(0,0,1080,1350);
const g=x.createRadialGradient(880,120,40,880,120,700);
g.addColorStop(0,"rgba(255,122,26,.35)");g.addColorStop(1,"rgba(0,0,0,0)");
x.fillStyle=g;x.fillRect(0,0,1080,1350);
x.strokeStyle="#ff7a1a";x.lineWidth=10;
x.beginPath();x.arc(540,300,150,0,Math.PI*2);x.stroke();
x.lineWidth=6;x.beginPath();
x.moveTo(390,300);x.lineTo(690,300);x.moveTo(540,150);x.lineTo(540,450);x.stroke();
x.fillStyle="#fff";x.textAlign="center";
x.font="900 84px Arial";x.fillText("HoopStats",540,580);
const name=store.get("playerName","");
if(name){x.font="700 52px Arial";x.fillStyle="#ffb25e";x.fillText(name,540,660);}
x.fillStyle="#fff";x.font="900 150px Arial";x.fillText(s.fgPct+"%",540,850);
x.font="700 54px Arial";x.fillStyle="#9a9aa5";
x.fillText(`${s.makes}/${s.shots} · ${s.points} pts`,540,940);
x.fillText(`Best streak ${rec.bestStreak}`,540,1030);
x.font="600 40px Arial";x.fillText("hoopstats.onrender.com",540,1240);
const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
const file=new File([blob],"hoopstats.png",{type:"image/png"});
if(navigator.canShare&&navigator.canShare({files:[file]})){
try{await navigator.share({files:[file],title:"HoopStats"});return;}catch{}}
const a=document.createElement("a");a.href=URL.createObjectURL(blob);
a.download="hoopstats.png";a.click();}

// ---------- Camera ----------
let stream=null,facing="environment",rafId=null;
let hoop=store.get("hoop",{x:0.5,y:0.3,r:0.05});
let ballTarget=store.get("ballTarget",{...C.DEFAULT_BALL});
let sensitivity=store.get("sensitivity",0.5);
let detector=new C.ShotDetector(hoop);
let trail=[],smoothBall=null,lostSince=null,lastAutoSens=0;
const work=document.createElement("canvas");work.width=192;work.height=256;
const wctx=work.getContext("2d",{willReadFrequently:true});

async function startCamera(){
if(!navigator.mediaDevices?.getUserMedia){$("camStatus").textContent=t().camUnsupported;return false;}
try{stopCamera(true);
stream=await navigator.mediaDevices.getUserMedia({
video:{facingMode:facing,width:{ideal:1280},height:{ideal:960}},audio:false});
const video=$("camVideo");video.srcObject=stream;
await video.play().catch(()=>{});
$("camPlaceholder").classList.add("hidden");
$("ballBadge").classList.remove("hidden");
detector.reset();trail=[];smoothBall=null;
cancelAnimationFrame(rafId);rafId=requestAnimationFrame(camLoop);
renderCamSteps();return true;
}catch{$("camStatus").textContent=t().camDenied;return false;}}
function stopCamera(keepUi=false){
cancelAnimationFrame(rafId);rafId=null;
if(stream){stream.getTracks().forEach(tr=>tr.stop());stream=null;}
if(!keepUi&&$("camPlaceholder")){
$("camPlaceholder").classList.remove("hidden");
$("ballBadge").classList.add("hidden");
const c=$("camCanvas");c.getContext("2d").clearRect(0,0,c.width,c.height);
renderCamSteps();}}
let lastFrameAt=0;
function camLoop(now){
rafId=requestAnimationFrame(camLoop);
if(!stream||now-lastFrameAt<66)return;
lastFrameAt=now;
const video=$("camVideo"),canvas=$("camCanvas"),stage=$("camStage");
if(!video.videoWidth)return;
const rect=stage.getBoundingClientRect();
canvas.width=Math.round(rect.width*devicePixelRatio);
canvas.height=Math.round(rect.height*devicePixelRatio);
const va=video.videoWidth/video.videoHeight,sa=rect.width/rect.height;
let sw,sh,sx,sy;
if(va>sa){sh=video.videoHeight;sw=sh*sa;sx=(video.videoWidth-sw)/2;sy=0;}
else{sw=video.videoWidth;sh=sw/sa;sx=0;sy=(video.videoHeight-sh)/2;}
wctx.drawImage(video,sx,sy,sw,sh,0,0,work.width,work.height);
let frame;try{frame=wctx.getImageData(0,0,work.width,work.height);}catch{return;}
const raw=C.detectBall(frame,{target:ballTarget,sensitivity,step:2,minPixels:10});
const seen=raw&&raw.confidence>=0.35?raw:null;
smoothBall=seen?C.smoothPoint(smoothBall,seen):null;
const ball=smoothBall?C.predictPoint(smoothBall,1):null;
// auto-sensitivity: if ball lost a while, widen; if frame flooded orange, narrow
if(!seen){if(!lostSince)lostSince=now;
if(now-lostSince>3000&&now-lastAutoSens>3000){lastAutoSens=now;
sensitivity=C.nextSensitivity(sensitivity,"lost");store.set("sensitivity",sensitivity);
const sens=$("sensitivity");sens.value=Math.round(sensitivity*100);
$("sensVal").textContent=sens.value+"%";}}
else lostSince=null;
const ctx=canvas.getContext("2d");
ctx.clearRect(0,0,canvas.width,canvas.height);
const W=canvas.width,H=canvas.height;
ctx.strokeStyle="#38c8ff";ctx.lineWidth=3*devicePixelRatio;
ctx.beginPath();ctx.ellipse(hoop.x*W,hoop.y*H,hoop.r*W,hoop.r*W*0.38,0,0,Math.PI*2);ctx.stroke();
ctx.beginPath();
ctx.moveTo((hoop.x-hoop.r)*W,hoop.y*H);ctx.lineTo((hoop.x-hoop.r*0.6)*W,(hoop.y+0.07)*H);
ctx.moveTo((hoop.x+hoop.r)*W,hoop.y*H);ctx.lineTo((hoop.x+hoop.r*0.6)*W,(hoop.y+0.07)*H);
ctx.stroke();
const badge=$("ballBadge");
if(ball){
trail.push({x:ball.x,y:ball.y,t:now});
trail=trail.filter(p=>now-p.t<1600);
ctx.strokeStyle="rgba(255,122,26,.75)";ctx.lineWidth=3*devicePixelRatio;
ctx.beginPath();
trail.forEach((p,i)=>i?ctx.lineTo(p.x*W,p.y*H):ctx.moveTo(p.x*W,p.y*H));
ctx.stroke();
ctx.strokeStyle="#ff7a1a";ctx.lineWidth=4*devicePixelRatio;
ctx.beginPath();ctx.arc(ball.x*W,ball.y*H,Math.max(14,(ball.radius||0.05)*W),0,Math.PI*2);ctx.stroke();
badge.textContent=t().ballSeen(Math.round((seen.confidence)*100));
badge.classList.remove("lost");
}else{badge.textContent=t().ballLost;badge.classList.add("lost");}
const event=detector.feed(ball,now);
if(event&&camStep>=3)onAutoShot(event);}
function onAutoShot(event){
const made=event.result==="make";
lastAutoShotIdx=logShot(made,"auto");
const flash=$("shotFlash");
flash.textContent=made?t().made:t().miss;
flash.classList.toggle("miss",!made);
flash.classList.remove("hidden");
setTimeout(()=>flash.classList.add("hidden"),1400);
$("confirmText").textContent=t().autoShot(made,Math.round(event.confidence*100));
$("confirmBox").classList.remove("hidden");
buzz(made?[60,40,60]:80);}
function hideConfirm(){$("confirmBox")?.classList.add("hidden");lastAutoShotIdx=-1;}

function stageTap(ev){
if(camStep!==1&&camStep!==2)return;
const rect=$("camStage").getBoundingClientRect();
const x=(ev.clientX-rect.left)/rect.width,y=(ev.clientY-rect.top)/rect.height;
if(camStep===1){hoop={x,y,r:hoop.r||0.05};store.set("hoop",hoop);
detector.setHoop(hoop);detector.reset();buzz(30);}
else{const px=Math.round(x*work.width),py=Math.round(y*work.height);
const samples=[];
try{const img=wctx.getImageData(Math.max(0,px-3),Math.max(0,py-3),7,7);
for(let i=0;i<img.data.length;i+=4)samples.push({r:img.data[i],g:img.data[i+1],b:img.data[i+2]});}catch{}
if(samples.length){ballTarget=C.calibrateFromSamples(samples);
store.set("ballTarget",ballTarget);buzz(30);}}
renderCamSteps();}

async function camMain(){
if(camStep===0){if(await startCamera()){camStep=1;}}
else if(camStep<3)camStep++;
renderCamSteps();renderSession();}

// ---------- Wire ----------
function init(){
$("playerName").value=store.get("playerName","");
$("playerName").addEventListener("input",e=>{store.set("playerName",e.target.value);renderHome();});
$("langBtn").addEventListener("click",()=>{lang=lang==="he"?"en":"he";store.set("lang",lang);renderAll();});
$("settingsBtn").addEventListener("click",()=>$("settingsSheet").classList.remove("hidden"));
$("settingsClose").addEventListener("click",()=>$("settingsSheet").classList.add("hidden"));
$("settingsSheet").addEventListener("click",e=>{if(e.target.id==="settingsSheet")e.target.classList.add("hidden");});
$("voiceToggle").checked=voiceOn;$("hapticToggle").checked=hapticOn;
$("voiceToggle").addEventListener("change",e=>{voiceOn=e.target.checked;store.set("voice",voiceOn);});
$("hapticToggle").addEventListener("change",e=>{hapticOn=e.target.checked;store.set("haptic",hapticOn);});
$("goalMinus").addEventListener("click",()=>{goal=Math.max(10,goal-10);store.set("goal",goal);renderHome();});
$("goalPlus").addEventListener("click",()=>{goal=Math.min(500,goal+10);store.set("goal",goal);renderHome();});
$("startCameraBtn").addEventListener("click",()=>{camStep=0;showTab("camera");});
$("startManualBtn").addEventListener("click",()=>showTab("session"));
$("madeBtn").addEventListener("click",()=>logShot(true));
$("missBtn").addEventListener("click",()=>logShot(false));
$("camMadeBtn").addEventListener("click",()=>logShot(true));
$("camMissBtn").addEventListener("click",()=>logShot(false));
$("typeCycleBtn").addEventListener("click",()=>{
const i=C.SHOT_TYPES.indexOf(shotType);
shotType=C.SHOT_TYPES[(i+1)%C.SHOT_TYPES.length];renderSession();});
$("courtToggleBtn").addEventListener("click",()=>{
$("courtBox").classList.toggle("hidden");renderSession();});
$("undoBtn").addEventListener("click",()=>{
const removed=session.shots.pop();
if(removed?.made&&session.mode==="atw"&&atwIndex>0)atwIndex--;
renderAll();});
$("endSessionBtn").addEventListener("click",()=>{endSession(true);showTab("progress");});
$("camEndBtn").addEventListener("click",()=>{endSession(true);showTab("progress");});
$("shareBtn").addEventListener("click",shareCard);
$("courtTap").addEventListener("click",ev=>{
const svg=ev.currentTarget.querySelector("svg");const r=svg.getBoundingClientRect();
courtSpot={cx:Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)),
cy:Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height))};
const zone=C.zoneFor(courtSpot.cx,courtSpot.cy);
if(zone.includes("3")||zone==="deep")shotType="3pt";
else if(shotType==="3pt")shotType="2pt";
renderSession();});
$("camMainBtn").addEventListener("click",camMain);
$("camBackBtn").addEventListener("click",()=>{camStep=Math.max(0,camStep-1);renderCamSteps();});
$("camStopBtn").addEventListener("click",()=>{stopCamera();camStep=0;renderCamSteps();});
$("camFlipBtn").addEventListener("click",()=>{
facing=facing==="environment"?"user":"environment";startCamera();});
$("camStage").addEventListener("click",stageTap);
const sens=$("sensitivity");sens.value=Math.round(sensitivity*100);
$("sensVal").textContent=sens.value+"%";
sens.addEventListener("input",()=>{sensitivity=sens.value/100;
store.set("sensitivity",sensitivity);$("sensVal").textContent=sens.value+"%";});
$("confirmYes").addEventListener("click",hideConfirm);
$("confirmFlip").addEventListener("click",()=>{
if(lastAutoShotIdx>=0&&session.shots[lastAutoShotIdx]){
session.shots[lastAutoShotIdx].made=!session.shots[lastAutoShotIdx].made;renderAll();}
hideConfirm();});
$("confirmDelete").addEventListener("click",()=>{
if(lastAutoShotIdx>=0)session.shots.splice(lastAutoShotIdx,1);
hideConfirm();renderAll();});
$("clearHistoryBtn").addEventListener("click",()=>{
if(confirm(t().confirmClear)){sessions=[];store.set("sessions",sessions);renderAll();}});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopCamera();});
setInterval(()=>{
if($("view-session").classList.contains("active")){
$("sessionClock").textContent=session.mode==="timer"&&timerEndsAt
?C.fmtDuration(Math.max(0,timerEndsAt-Date.now()))
:C.fmtDuration(Date.now()-session.startedAt);
if(session.mode==="timer")renderSession();}},500);
const hashParts=location.hash.replace("#","").split("-");
if(hashParts[0]==="demo"&&!sessions.length){
const demo=C.createSession("free",Date.now()-86400000);
demo.endedAt=demo.startedAt+18*60000;
const spots=[[.5,.15],[.08,.16],[.84,.48],[.5,.7],[.2,.5],[.92,.16],[.5,.3],[.35,.65]];
demo.shots=spots.flatMap(([cx,cy],i)=>[
{made:i%3!==2,type:cx<.2||cx>.8?"3pt":"2pt",cx,cy,source:"manual",at:demo.startedAt+i*60000},
{made:i%2===0,type:"2pt",cx,cy,source:"auto",at:demo.startedAt+i*60000+30000}]);
sessions=[demo];store.set("sessions",sessions);
session.shots=demo.shots.slice(0,9).map(s=>({...s,at:Date.now()-600000}));
session.startedAt=Date.now()-12*60000;}
renderAll();
const hash=hashParts[hashParts.length-1];
if(["home","camera","drills","progress","session"].includes(hash))showTab(hash);
if(hashParts[0]==="demo"&&hash==="camera"){camStep=3;renderCamSteps();drawDemoScene();}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});}
function drawDemoScene(){
$("camPlaceholder").classList.add("hidden");
const canvas=$("camCanvas"),stage=$("camStage");
const rect=stage.getBoundingClientRect();
canvas.width=rect.width*2;canvas.height=rect.height*2;
const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
const g=ctx.createLinearGradient(0,0,0,H);
g.addColorStop(0,"#1a2436");g.addColorStop(0.7,"#2a1c10");g.addColorStop(1,"#3a2410");
ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;
ctx.beginPath();ctx.moveTo(0,H*0.82);ctx.lineTo(W,H*0.82);ctx.stroke();
ctx.strokeStyle="#fff";ctx.lineWidth=5;
ctx.strokeRect(hoop.x*W-W*0.16,hoop.y*H-H*0.13,W*0.32,H*0.11);
ctx.strokeStyle="#38c8ff";ctx.lineWidth=6;
ctx.beginPath();ctx.ellipse(hoop.x*W,hoop.y*H,hoop.r*W,hoop.r*W*0.38,0,0,Math.PI*2);ctx.stroke();
ctx.strokeStyle="rgba(255,122,26,.8)";ctx.lineWidth=6;ctx.setLineDash([14,10]);
ctx.beginPath();
for(let i=0;i<=24;i++){const f=i/24,x=(0.18+0.32*f)*W,
y=(0.85-Math.sin(f*Math.PI*0.92)*0.68)*H;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
ctx.stroke();ctx.setLineDash([]);
const bx=hoop.x*W,by=(hoop.y-0.055)*H,br=W*0.085;
ctx.fillStyle="#e8701a";ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();
ctx.strokeStyle="#160a00";ctx.lineWidth=4;
ctx.beginPath();ctx.moveTo(bx-br,by);ctx.lineTo(bx+br,by);
ctx.moveTo(bx,by-br);ctx.lineTo(bx,by+br);ctx.stroke();
ctx.strokeStyle="#ff7a1a";ctx.lineWidth=7;
ctx.beginPath();ctx.arc(bx,by,br+12,0,Math.PI*2);ctx.stroke();
const badge=$("ballBadge");badge.textContent=t().ballSeen(92);
badge.classList.remove("hidden","lost");}
init();
