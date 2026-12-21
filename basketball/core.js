// HoopStats core: pure ball-tracking + stats logic. No DOM. Tested in node.
export const VERSION = "hoopstats-v2.0.0";

// ---------- Colour ----------
export function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
export function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
// Default target: classic orange basketball.
export const DEFAULT_BALL = { h: 24, s: 0.82, v: 0.85 };
// sensitivity 0..1 (higher = more tolerant)
export function isBallPixel(r, g, b, target = DEFAULT_BALL, sensitivity = 0.5) {
  const { h, s, v } = rgbToHsv(r, g, b);
  const hueTol = 14 + sensitivity * 26;          // 14..40 degrees
  const satMin = Math.max(0.18, target.s - 0.25 - sensitivity * 0.35);
  const valMin = Math.max(0.12, target.v - 0.45 - sensitivity * 0.3);
  return hueDistance(h, target.h) <= hueTol && s >= satMin && v >= valMin && v <= 1;
}
export function calibrateFromSamples(samples) {
  // samples: [{r,g,b}] -> average HSV target (circular mean for hue)
  if (!samples || !samples.length) return { ...DEFAULT_BALL };
  let sx = 0, sy = 0, ss = 0, sv = 0;
  for (const { r, g, b } of samples) {
    const { h, s, v } = rgbToHsv(r, g, b);
    const rad = (h * Math.PI) / 180;
    sx += Math.cos(rad); sy += Math.sin(rad); ss += s; sv += v;
  }
  let h = (Math.atan2(sy, sx) * 180) / Math.PI; if (h < 0) h += 360;
  return { h, s: ss / samples.length, v: sv / samples.length };
}

// ---------- Blob detection on a frame ----------
// frame: {data: Uint8ClampedArray RGBA, width, height}
// Returns null or {x,y (0..1), radius (0..1 of width), pixels, confidence 0..1, bbox}
export function detectBall(frame, opts = {}) {
  const target = opts.target || DEFAULT_BALL;
  const sensitivity = opts.sensitivity ?? 0.5;
  const step = opts.step || 2;
  const minPixels = opts.minPixels || 12;
  const { data, width, height } = frame;
  // First pass: collect matching pixel coords (sampled grid).
  const pts = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (isBallPixel(data[i], data[i + 1], data[i + 2], target, sensitivity)) pts.push([x, y]);
    }
  }
  if (pts.length < minPixels) return null;
  // Largest connected-ish cluster via grid bucketing: use density around median seed.
  // Simple approach: histogram buckets of 1/16 frame, take densest bucket neighbourhood.
  const bw = Math.max(8, width / 16), bh = Math.max(8, height / 16);
  const buckets = new Map();
  for (const [x, y] of pts) {
    const k = Math.floor(x / bw) + ":" + Math.floor(y / bh);
    buckets.set(k, (buckets.get(k) || 0) + 1);
  }
  let bestKey = null, bestCount = -1;
  for (const [k, c] of buckets) if (c > bestCount) { bestCount = c; bestKey = k; }
  const [bx, by] = bestKey.split(":").map(Number);
  const cx0 = (bx + 0.5) * bw, cy0 = (by + 0.5) * bh;
  // Keep points within 2.2 bucket-widths of densest bucket centre, then centroid.
  const reach = Math.max(bw, bh) * 2.2;
  let cluster = pts.filter(([x, y]) => Math.hypot(x - cx0, y - cy0) <= reach);
  if (cluster.length < minPixels) cluster = pts;
  let sx = 0, sy = 0, minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
  for (const [x, y] of cluster) {
    sx += x; sy += y;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const cx = sx / cluster.length, cy = sy / cluster.length;
  const w = maxX - minX + step, h = maxY - minY + step;
  const radiusPx = Math.max(w, h) / 2;
  // Confidence: fill ratio of bbox + cluster share of all matches.
  const fill = cluster.length / Math.max(1, (w / step) * (h / step));
  const share = cluster.length / pts.length;
  const roundness = Math.min(w, h) / Math.max(w, h);
  const confidence = Math.max(0, Math.min(1, 0.45 * Math.min(1, fill * 1.6) + 0.3 * share + 0.25 * roundness));
  return {
    x: cx / width, y: cy / height,
    radius: radiusPx / width,
    pixels: cluster.length,
    confidence,
    bbox: { x: minX / width, y: minY / height, w: w / width, h: h / height },
  };
}

// ---------- Trajectory / shot classification ----------
// points: [{x,y,t}] normalised coords, y down. hoop: {x,y,r} normalised (r = rim radius in x units)
// Returns {result:'make'|'miss'|'none', confidence, apex, crossingX}
export function analyzeTrajectory(points, hoop) {
  if (!points || points.length < 5 || !hoop) return { result: "none", confidence: 0 };
  const pts = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length < 5) return { result: "none", confidence: 0 };
  // Apex = highest point (min y). Ball must rise then fall.
  let apexIdx = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].y < pts[apexIdx].y) apexIdx = i;
  const apex = pts[apexIdx];
  const start = pts[0], end = pts[pts.length - 1];
  const rose = start.y - apex.y;          // how much it went up
  const fell = end.y - apex.y;            // how much it came down
  if (apexIdx === 0 || apexIdx === pts.length - 1 || rose < 0.08 || fell < 0.05)
    return { result: "none", confidence: 0.1, apex };
  // Ball must get near hoop height.
  if (apex.y > hoop.y + 0.05) return { result: "none", confidence: 0.15, apex };
  // Find downward crossing of hoop rim height after apex.
  let crossingX = null;
  for (let i = apexIdx; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (a.y <= hoop.y && b.y >= hoop.y && b.y > a.y) {
      const f = (hoop.y - a.y) / (b.y - a.y);
      crossingX = a.x + (b.x - a.x) * f;
      break;
    }
  }
  if (crossingX === null) {
    // Never came down through rim height near hoop: if it got close horizontally, call miss.
    const minDist = Math.min(...pts.map(p => Math.hypot(p.x - hoop.x, p.y - hoop.y)));
    if (minDist < hoop.r * 4) return { result: "miss", confidence: 0.45, apex, crossingX: null };
    return { result: "none", confidence: 0.2, apex };
  }
  const dx = Math.abs(crossingX - hoop.x);
  if (dx <= hoop.r) {
    // Through the rim. Confidence higher when centred.
    return { result: "make", confidence: 0.65 + 0.35 * (1 - dx / hoop.r), apex, crossingX };
  }
  if (dx <= hoop.r * 3.2) {
    return { result: "miss", confidence: 0.55 + 0.3 * (1 - (dx - hoop.r) / (hoop.r * 2.2)), apex, crossingX };
  }
  return { result: "none", confidence: 0.25, apex, crossingX };
}

// Stateful detector: feed ball positions, emits shot events.
export class ShotDetector {
  constructor(hoop, opts = {}) {
    this.hoop = hoop;
    this.windowMs = opts.windowMs || 2600;
    this.cooldownMs = opts.cooldownMs || 2200;
    this.points = [];
    this.lastShotAt = -Infinity;
    this.armed = true;
  }
  setHoop(hoop) { this.hoop = hoop; }
  reset() { this.points = []; this.armed = true; }
  // Returns shot event or null. point: {x,y} or null (ball lost), t in ms.
  feed(point, t) {
    if (point) this.points.push({ x: point.x, y: point.y, t });
    this.points = this.points.filter(p => t - p.t <= this.windowMs);
    if (t - this.lastShotAt < this.cooldownMs) return null;
    if (this.points.length < 8) return null;
    const res = analyzeTrajectory(this.points, this.hoop);
    if (res.result === "none") return null;
    // Require the ball to have come down below rim after crossing (event complete).
    const last = this.points[this.points.length - 1];
    if (last.y < this.hoop.y + 0.04) return null;
    this.lastShotAt = t;
    const event = { result: res.result, confidence: res.confidence, t, crossingX: res.crossingX };
    this.points = [];
    return event;
  }
}

// ---------- Stats ----------
export const SHOT_TYPES = ["2pt", "3pt", "ft"];
export function emptyStats() {
  return { shots: 0, makes: 0, misses: 0, fgPct: 0, points: 0,
    byType: { "2pt": { shots: 0, makes: 0, pct: 0 }, "3pt": { shots: 0, makes: 0, pct: 0 }, ft: { shots: 0, makes: 0, pct: 0 } },
    currentStreak: 0, bestStreak: 0, autoShots: 0, manualShots: 0 };
}
export function computeStats(shots) {
  const s = emptyStats();
  let streak = 0;
  for (const shot of shots || []) {
    s.shots++;
    const type = SHOT_TYPES.includes(shot.type) ? shot.type : "2pt";
    s.byType[type].shots++;
    if (shot.source === "auto") s.autoShots++; else s.manualShots++;
    if (shot.made) {
      s.makes++; s.byType[type].makes++;
      s.points += type === "3pt" ? 3 : type === "ft" ? 1 : 2;
      streak++; if (streak > s.bestStreak) s.bestStreak = streak;
    } else { s.misses++; streak = 0; }
  }
  s.currentStreak = streak;
  s.fgPct = s.shots ? Math.round((s.makes / s.shots) * 1000) / 10 : 0;
  for (const t of SHOT_TYPES) {
    const b = s.byType[t];
    b.pct = b.shots ? Math.round((b.makes / b.shots) * 1000) / 10 : 0;
  }
  return s;
}
export function shotsPerMinute(shots, durationMs) {
  if (!durationMs || durationMs <= 0) return 0;
  return Math.round(((shots || []).length / (durationMs / 60000)) * 10) / 10;
}
// Court zones from normalised court coords: x 0..1 left-right, y 0..1 (0 = under hoop, 1 = half court)
export const ZONES = ["paint", "left-mid", "right-mid", "top", "left-corner3", "right-corner3", "left-wing3", "right-wing3", "deep"];
export function zoneFor(x, y) {
  if (y < 0.32 && x > 0.34 && x < 0.66) return "paint";
  if (y < 0.35 && (x < 0.18 || x > 0.82)) return x < 0.5 ? "left-corner3" : "right-corner3";
  const dist = Math.hypot(x - 0.5, (y - 0.08) * 1.15);
  if (dist > 0.62) {
    if (y < 0.3) return x < 0.5 ? "left-corner3" : "right-corner3";
    if (y > 0.78) return "deep";
    return x < 0.5 ? "left-wing3" : "right-wing3";
  }
  if (y >= 0.55) return "top";
  return x < 0.5 ? "left-mid" : "right-mid";
}
export function zoneStats(shots) {
  const out = {};
  for (const z of ZONES) out[z] = { shots: 0, makes: 0, pct: 0 };
  for (const s of shots || []) {
    if (typeof s.cx !== "number" || typeof s.cy !== "number") continue;
    const z = zoneFor(s.cx, s.cy);
    out[z].shots++; if (s.made) out[z].makes++;
  }
  for (const z of ZONES) out[z].pct = out[z].shots ? Math.round((out[z].makes / out[z].shots) * 100) : 0;
  return out;
}
export function summarizeSession(session) {
  const stats = computeStats(session.shots);
  const durationMs = session.endedAt && session.startedAt ? session.endedAt - session.startedAt : 0;
  return { ...stats, durationMs, spm: shotsPerMinute(session.shots, durationMs) };
}
export function records(sessions) {
  const list = (sessions || []).filter(s => s && Array.isArray(s.shots));
  let best = null, mostMakes = null, bestStreak = 0, totalShots = 0, totalMakes = 0;
  for (const s of list) {
    const sum = summarizeSession(s);
    totalShots += sum.shots; totalMakes += sum.makes;
    if (sum.bestStreak > bestStreak) bestStreak = sum.bestStreak;
    if (sum.shots >= 10 && (!best || sum.fgPct > best.fgPct)) best = { id: s.id, fgPct: sum.fgPct, shots: sum.shots, makes: sum.makes, startedAt: s.startedAt };
    if (!mostMakes || sum.makes > mostMakes.makes) mostMakes = { id: s.id, makes: sum.makes, startedAt: s.startedAt };
  }
  return {
    sessions: list.length, totalShots, totalMakes,
    careerPct: totalShots ? Math.round((totalMakes / totalShots) * 1000) / 10 : 0,
    bestSession: best, mostMakes, bestStreak,
  };
}
export function trend(sessions, max = 10) {
  return (sessions || []).slice(-max).map(s => {
    const sum = summarizeSession(s);
    return { id: s.id, startedAt: s.startedAt, fgPct: sum.fgPct, shots: sum.shots, makes: sum.makes };
  });
}
// Around-the-world spots (court coords) and progression
export const ATW_SPOTS = [
  { cx: 0.08, cy: 0.16 }, { cx: 0.16, cy: 0.48 }, { cx: 0.32, cy: 0.68 },
  { cx: 0.5, cy: 0.76 }, { cx: 0.68, cy: 0.68 }, { cx: 0.84, cy: 0.48 }, { cx: 0.92, cy: 0.16 },
];
export function createSession(mode = "free", now = Date.now()) {
  return { id: "s" + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    mode, startedAt: now, endedAt: null, shots: [] };
}
export function isValidSession(s) {
  return !!s && typeof s.id === "string" && typeof s.startedAt === "number" && Array.isArray(s.shots) &&
    s.shots.every(sh => sh && typeof sh.made === "boolean");
}
export function fmtDuration(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

// ---------- v2: goals, drills, insights, tracking smoothing ----------
export const DRILLS = [
  { id:"form", mode:"free", target:30, type:"2pt", he:["זריקות טכניקה","קרוב לסל, יד אחת, קשת גבוהה"], en:["Form shooting","Close to the hoop, one hand, high arc"] },
  { id:"mikan", mode:"free", target:20, type:"2pt", he:["מייקן","ליאפ ימין ושמאל לסירוגין מתחת לסל"], en:["Mikan drill","Alternating right/left layups under the hoop"] },
  { id:"spots", mode:"atw", target:7, type:"2pt", he:["חמש נקודות","קלעו מכל נקודה לפי הסדר"], en:["Spot shooting","Make it from every spot in order"] },
  { id:"ft10", mode:"ft", target:10, type:"ft", he:["עונשין ×10","עשר קליעות עונשין, אותו קצב כל פעם"], en:["Free throws ×10","Ten free throws, same routine every time"] },
  { id:"corner3", mode:"free", target:15, type:"3pt", he:["פינות שלוש","שלשות מהפינות, רגליים מוכנות"], en:["Corner threes","Corner 3s, feet ready before the catch"] },
  { id:"minute", mode:"timer", target:10, type:"2pt", he:["דקת קליעות","כמה שיותר קליעות ב-60 שניות"], en:["One-minute makes","As many makes as you can in 60 seconds"] },
];
export function dayKey(ts){ const d=new Date(ts); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
export function todayStats(sessions, current, now=Date.now()){
  const shots=[];
  for(const s of sessions||[]) for(const sh of s.shots||[]) if(dayKey(sh.at||s.startedAt)===dayKey(now)) shots.push(sh);
  if(current) for(const sh of current.shots||[]) if(dayKey(sh.at||current.startedAt)===dayKey(now)) shots.push(sh);
  const st=computeStats(shots); return {...st, day:dayKey(now)};
}
export function goalProgress(today, goal){
  const g=Math.max(1, goal||50);
  return { goal:g, makes:today?today.makes:0, pct:Math.min(100, Math.round(((today?today.makes:0)/g)*100)), done:(today?today.makes:0)>=g };
}
export function weeklySummary(sessions, now=Date.now()){
  const weekAgo=now-7*86400000; const shots=[]; let count=0;
  for(const s of sessions||[]){ if(s.startedAt>=weekAgo){ count++; shots.push(...(s.shots||[])); } }
  const st=computeStats(shots);
  return { sessions:count, shots:st.shots, makes:st.makes, fgPct:st.fgPct, bestStreak:st.bestStreak };
}
export function weaknessFinder(shots){
  const zs=zoneStats(shots); let worst=null, best=null;
  for(const z of ZONES){ const d=zs[z]; if(d.shots>=5){
    if(!worst||d.pct<worst.pct) worst={zone:z,...d};
    if(!best||d.pct>best.pct) best={zone:z,...d};
  }}
  const drillFor={paint:"mikan","left-mid":"form","right-mid":"form",top:"spots","left-corner3":"corner3","right-corner3":"corner3","left-wing3":"corner3","right-wing3":"corner3",deep:"form"};
  if(worst && worst.pct>60) worst=null;
  return { worst, best, drillId: worst?drillFor[worst.zone]:"form" };
}
export function smoothPoint(prev, point, alpha=0.55){
  if(!point) return prev||null;
  if(!prev) return {...point, vx:0, vy:0};
  const x=prev.x+alpha*(point.x-prev.x), y=prev.y+alpha*(point.y-prev.y);
  return { x, y, radius:point.radius, confidence:point.confidence,
    vx:(prev.vx||0)*0.6+(x-prev.x)*0.4, vy:(prev.vy||0)*0.6+(y-prev.y)*0.4 };
}
export function predictPoint(p, steps=1){
  if(!p) return null;
  return {...p, x:Math.min(1,Math.max(0,p.x+(p.vx||0)*steps)), y:Math.min(1,Math.max(0,p.y+(p.vy||0)*steps))};
}
export function nextSensitivity(current, state){
  // state: 'lost' (no ball for a while) | 'noisy' (too much orange) | 'ok'
  if(state==="lost") return Math.min(0.85, Math.round((current+0.08)*100)/100);
  if(state==="noisy") return Math.max(0.2, Math.round((current-0.08)*100)/100);
  return current;
}
export function isPersonalBest(session, sessions){
  const sum=summarizeSession(session); if(sum.shots<10) return false;
  const prev=(sessions||[]).map(summarizeSession).filter(s=>s.shots>=10);
  return prev.every(s=>sum.fgPct>s.fgPct);
}
