import * as C from "./core.js";
let pass = 0, fail = 0;
function ok(cond, name) { if (cond) pass++; else { fail++; console.log("FAIL:", name); } }
function eq(a, b, name) { ok(a === b, `${name} (${a} !== ${b})`); }

// colour
const orange = C.rgbToHsv(230, 110, 25);
ok(orange.h > 10 && orange.h < 40, "orange hue");
ok(C.isBallPixel(230, 110, 25), "orange is ball");
ok(!C.isBallPixel(40, 90, 200), "blue not ball");
ok(!C.isBallPixel(120, 120, 120), "grey not ball");
ok(!C.isBallPixel(30, 30, 30), "black not ball");
ok(C.hueDistance(350, 10) === 20, "hue wrap");
const cal = C.calibrateFromSamples([{ r: 220, g: 100, b: 30 }, { r: 235, g: 115, b: 20 }]);
ok(cal.h > 8 && cal.h < 42 && cal.s > 0.5, "calibrate orange");

// synthetic frame with orange disc
function frameWithDisc(w, h, cx, cy, r, bg = [30, 40, 60], fg = [232, 112, 26]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const inside = Math.hypot(x - cx, y - cy) <= r;
    const c = inside ? fg : bg;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  return { data, width: w, height: h };
}
const det = C.detectBall(frameWithDisc(160, 120, 100, 40, 14));
ok(det && Math.abs(det.x - 100 / 160) < 0.03 && Math.abs(det.y - 40 / 120) < 0.04, "detect centroid");
ok(det && det.confidence > 0.5, "detect confidence");
ok(det && det.radius > 0.05 && det.radius < 0.13, "detect radius");
eq(C.detectBall(frameWithDisc(160, 120, 80, 60, 0)), null, "no ball -> null");
// distractor: small orange patch elsewhere, big ball wins
{
  const f = frameWithDisc(160, 120, 40, 80, 16);
  for (let y = 8; y < 16; y++) for (let x = 140; x < 148; x++) {
    const i = (y * 160 + x) * 4; f.data[i] = 232; f.data[i + 1] = 112; f.data[i + 2] = 26;
  }
  const d2 = C.detectBall(f);
  ok(d2 && d2.x < 0.4, "biggest blob wins over distractor");
}
// calibrated colour: red-ish ball found with calibration, missed with default at low sensitivity
{
  const f = frameWithDisc(160, 120, 80, 60, 14, [30, 40, 60], [200, 40, 30]);
  const target = C.calibrateFromSamples([{ r: 200, g: 40, b: 30 }]);
  ok(C.detectBall(f, { target, sensitivity: 0.4 }), "calibrated red ball found");
}

// trajectory
const hoop = { x: 0.5, y: 0.3, r: 0.045 };
function arc(xEnd, n = 20) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    pts.push({ x: 0.5 + (xEnd - 0.5) * f, y: 0.85 - Math.sin(f * Math.PI) * 0.72, t: i * 90 });
  }
  return pts;
}
eq(C.analyzeTrajectory(arc(0.5), hoop).result, "make", "centred arc = make");
ok(C.analyzeTrajectory(arc(0.5), hoop).confidence > 0.8, "make confidence high");
eq(C.analyzeTrajectory(arc(0.60), hoop).result, "miss", "offset arc = miss");
eq(C.analyzeTrajectory(arc(0.9), hoop).result, "none", "far arc = none");
eq(C.analyzeTrajectory([{ x: .5, y: .8, t: 0 }, { x: .5, y: .8, t: 1 }, { x: .5, y: .8, t: 2 }, { x: .5, y: .8, t: 3 }, { x: .5, y: .8, t: 4 }, { x: .5, y: .8, t: 5 }], hoop).result, "none", "static = none");
eq(C.analyzeTrajectory(arc(0.5).slice(0, 3), hoop).result, "none", "too few points");

// ShotDetector emits once with cooldown
{
  const d = new C.ShotDetector(hoop);
  let events = [];
  const pts = arc(0.5, 24);
  pts.forEach((p, i) => { const e = d.feed(p, i * 90); if (e) events.push(e); });
  // keep feeding ball below hoop; cooldown must prevent duplicates
  for (let i = 0; i < 10; i++) { const e = d.feed({ x: 0.5, y: 0.8 }, 2200 + i * 90); if (e) events.push(e); }
  eq(events.length, 1, "detector emits exactly one shot");
  eq(events[0] && events[0].result, "make", "detector make");
}

// stats
const shots = [
  { made: true, type: "2pt" }, { made: true, type: "3pt" }, { made: false, type: "2pt" },
  { made: true, type: "ft", source: "auto" }, { made: true, type: "2pt", cx: 0.5, cy: 0.15 },
  { made: false, type: "3pt", cx: 0.08, cy: 0.16 },
];
const st = C.computeStats(shots);
eq(st.shots, 6, "shots"); eq(st.makes, 4, "makes"); eq(st.points, 2 + 3 + 1 + 2, "points");
eq(st.fgPct, 66.7, "fg%"); eq(st.bestStreak, 2, "best streak"); eq(st.currentStreak, 0, "current streak");
eq(st.byType["3pt"].pct, 50, "3pt pct"); eq(st.autoShots, 1, "auto count");
eq(C.computeStats([]).fgPct, 0, "empty fg");
eq(C.shotsPerMinute(shots, 120000), 3, "spm");

// zones
eq(C.zoneFor(0.5, 0.15), "paint", "paint zone");
eq(C.zoneFor(0.08, 0.16), "left-corner3", "corner3 zone");
eq(C.zoneFor(0.5, 0.95), "deep", "deep zone");
const zs = C.zoneStats(shots);
eq(zs.paint.shots, 1, "zone paint shots"); eq(zs.paint.pct, 100, "zone paint pct");

// sessions / records / trend
const s1 = C.createSession("free", 1000); s1.endedAt = 61000;
s1.shots = Array.from({ length: 10 }, (_, i) => ({ made: i < 7, type: "2pt" }));
const s2 = C.createSession("ft", 2000); s2.endedAt = 32000;
s2.shots = Array.from({ length: 5 }, () => ({ made: true, type: "ft" }));
ok(C.isValidSession(s1), "valid session");
ok(!C.isValidSession({ id: 1 }), "invalid session");
const rec = C.records([s1, s2]);
eq(rec.totalShots, 15, "career shots"); eq(rec.bestStreak, 7, "career streak");
eq(rec.bestSession.fgPct, 70, "best session needs >=10 shots");
eq(C.trend([s1, s2]).length, 2, "trend length");
eq(C.summarizeSession(s1).durationMs, 60000, "duration");
eq(C.fmtDuration(75000), "1:15", "fmt duration");
eq(C.ATW_SPOTS.length, 7, "atw spots");



// v2 additions
ok(C.DRILLS.length===6 && C.DRILLS.every(d=>d.target>0&&d.he&&d.en), "drills library");
{
  const now=Date.now();
  const cur={startedAt:now,shots:[{made:true,at:now},{made:true,at:now},{made:false,at:now}]};
  const today=C.todayStats([],cur,now);
  eq(today.makes,2,"today makes");
  eq(C.goalProgress(today,4).pct,50,"goal pct");
  ok(C.goalProgress(today,2).done,"goal done");
  const s={startedAt:now,endedAt:now+60000,shots:Array.from({length:6},(_,i)=>({made:i<1,cx:0.08,cy:0.16,at:now}))};
  eq(C.weeklySummary([s],now).sessions,1,"weekly sessions");
  const w=C.weaknessFinder(s.shots);
  eq(w.worst.zone,"left-corner3","weak zone"); eq(w.drillId,"corner3","weak drill");
}
{
  const a=C.smoothPoint(null,{x:0,y:0}); const b=C.smoothPoint(a,{x:1,y:0});
  ok(b.x>0&&b.x<1&&b.vx>0,"smoothing");
  ok(C.predictPoint(b,1).x>b.x,"prediction");
  ok(C.nextSensitivity(0.5,"lost")>0.5,"sens up");
  ok(C.nextSensitivity(0.5,"noisy")<0.5,"sens down");
  eq(C.nextSensitivity(0.85,"lost"),0.85,"sens cap");
  const mk=(m,n)=>({startedAt:1,endedAt:2,shots:Array.from({length:n},(_,i)=>({made:i<m}))});
  ok(C.isPersonalBest(mk(8,10),[mk(5,10)]),"pb true");
  ok(!C.isPersonalBest(mk(4,10),[mk(5,10)]),"pb false");
  ok(!C.isPersonalBest(mk(3,3),[]),"pb needs 10");
}

console.log(`${pass} passed, ${fail} failed`);
if(fail) process.exit(1);
