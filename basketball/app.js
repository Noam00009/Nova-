import * as C from "./core.js";

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem("hoopstats-" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("hoopstats-" + k, JSON.stringify(v)); } catch {} },
};

const STR = {
  he: {
    subtitle: "סטטיסטיקות כדורסל", playerName: "שם השחקן", chooseMode: "בחרו אימון",
    fgPct: "אחוז קליעה", makesShots: "קליעות / זריקות", streak: "רצף",
    tapCourt: "הקישו על המגרש איפה זרקתם (לא חובה)", undo: "בטל אחרון",
    endSession: "סיום אימון ושמירה", made: "קלעתי", miss: "החמצתי",
    camIntro: "המצלמה עוקבת אחרי הכדור הכתום ומזהה קליעות ליד הסל.",
    startCamera: "הפעל מצלמה", flipCamera: "הפוך מצלמה", stopCamera: "עצור",
    markHoop: "סמן את הסל", calibrate: "כוון צבע: הקש על הכדור",
    sensitivity: "רגישות זיהוי",
    camHonest: "הזיהוי עובד הכי טוב עם כדור כתום, אור טוב ורקע פשוט. לפעמים הוא טועה, לכן תמיד אפשר לתקן ידנית.",
    correct: "נכון", flipResult: "הפוך תוצאה", deleteShot: "מחק",
    allTime: "כל הזמנים", zoneChart: "מפת אזורים", trend: "מגמת אחוז קליעה",
    records: "שיאים", pastSessions: "אימונים קודמים", clearHistory: "מחק היסטוריה",
    navTrain: "אימון", navCamera: "מצלמה", navStats: "סטטיסטיקה", navHistory: "היסטוריה",
    modes: {
      free: ["זריקות חופשיות", "זרקו ורשמו, ידנית או עם המצלמה"],
      ft: ["זריקות עונשין", "אתגר רצף מהקו"],
      atw: ["מסביב לעולם", "קלעו מכל 7 הנקודות לפי הסדר"],
      timer: ["אתגר 60 שניות", "כמה קליעות בדקה?"],
    },
    types: { "2pt": "2 נקודות", "3pt": "3 נקודות", ft: "עונשין" },
    zones: { paint: "מתחת לסל", "left-mid": "אמצע שמאל", "right-mid": "אמצע ימין", top: "למעלה",
      "left-corner3": "פינה שמאל 3", "right-corner3": "פינה ימין 3", "left-wing3": "כנף שמאל 3",
      "right-wing3": "כנף ימין 3", deep: "רחוק" },
    career: (r) => `${r.sessions} אימונים · ${r.totalMakes}/${r.totalShots} קליעות · ${r.careerPct}%`,
    sessionMeta: (s, spm) => `${s.shots} זריקות · ${spm} לדקה · שיא רצף ${s.bestStreak}`,
    atwSpot: (i, n) => `נקודה ${i + 1} מתוך ${n} — קלעו כדי להתקדם`,
    atwDone: "סיימתם מסביב לעולם!",
    ftStreak: (n) => `רצף עונשין: ${n}`,
    timerLeft: (s) => `נשארו ${s} שניות`,
    timerDone: (n) => `הזמן נגמר! ${n} קליעות`,
    saved: "האימון נשמר בהיסטוריה",
    noHistory: "עדיין אין אימונים שמורים. סיימו אימון כדי לשמור אותו.",
    noShots: "עדיין אין זריקות. התחילו לזרוק!",
    ballSeen: (p) => `רואה את הכדור · ${p}%`,
    ballLost: "מחפש את הכדור...",
    camOn: "המצלמה פועלת. סמנו את הסל, ואז זרקו.",
    camDenied: "אין גישה למצלמה. אשרו מצלמה בדפדפן, או רשמו ידנית.",
    camUnsupported: "הדפדפן לא תומך במצלמה כאן. אפשר לרשום ידנית.",
    hoopTap: "הקישו על הסל בתמונה",
    calibTap: "הקישו על הכדור בתמונה כדי לכוון את הצבע",
    calibDone: "הצבע כוון לכדור שלכם",
    hoopDone: "הסל סומן. עכשיו זרקו!",
    autoShot: (made, p) => `המצלמה זיהתה: ${made ? "קליעה" : "החמצה"} (ביטחון ${p}%)`,
    camSession: (s) => `באימון הזה: ${s.makes}/${s.shots} · ${s.fgPct}%`,
    recBest: "אחוז הכי טוב (10+ זריקות)", recMakes: "הכי הרבה קליעות באימון",
    recStreak: "רצף הכי ארוך", recCareer: "אחוז כל הזמנים",
    confirmClear: "למחוק את כל ההיסטוריה?",
    points: "נקודות",
  },
  en: {
    subtitle: "Basketball stats", playerName: "Player name", chooseMode: "Choose a workout",
    fgPct: "FG%", makesShots: "Makes / shots", streak: "Streak",
    tapCourt: "Tap the court where you shot from (optional)", undo: "Undo last",
    endSession: "End + save session", made: "Made it", miss: "Missed",
    camIntro: "The camera tracks the orange ball and detects shots near the hoop.",
    startCamera: "Start camera", flipCamera: "Flip camera", stopCamera: "Stop",
    markHoop: "Mark the hoop", calibrate: "Calibrate: tap the ball",
    sensitivity: "Detection sensitivity",
    camHonest: "Detection works best with an orange ball, good light and a plain background. It sometimes gets it wrong, so manual correction is always there.",
    correct: "Correct", flipResult: "Flip result", deleteShot: "Delete",
    allTime: "All time", zoneChart: "Zone chart", trend: "FG% trend",
    records: "Records", pastSessions: "Past sessions", clearHistory: "Clear history",
    navTrain: "Train", navCamera: "Camera", navStats: "Stats", navHistory: "History",
    modes: {
      free: ["Free shooting", "Shoot and log, manually or with the camera"],
      ft: ["Free throws", "Streak challenge from the line"],
      atw: ["Around the world", "Make all 7 spots in order"],
      timer: ["60-second challenge", "How many makes in a minute?"],
    },
    types: { "2pt": "2PT", "3pt": "3PT", ft: "Free throw" },
    zones: { paint: "Paint", "left-mid": "Left mid", "right-mid": "Right mid", top: "Top",
      "left-corner3": "Left corner 3", "right-corner3": "Right corner 3", "left-wing3": "Left wing 3",
      "right-wing3": "Right wing 3", deep: "Deep" },
    career: (r) => `${r.sessions} sessions · ${r.totalMakes}/${r.totalShots} makes · ${r.careerPct}%`,
    sessionMeta: (s, spm) => `${s.shots} shots · ${spm}/min · best streak ${s.bestStreak}`,
    atwSpot: (i, n) => `Spot ${i + 1} of ${n} — make it to advance`,
    atwDone: "Around the world complete!",
    ftStreak: (n) => `Free-throw streak: ${n}`,
    timerLeft: (s) => `${s} seconds left`,
    timerDone: (n) => `Time! ${n} makes`,
    saved: "Session saved to history",
    noHistory: "No saved sessions yet. End a session to save it.",
    noShots: "No shots yet. Start shooting!",
    ballSeen: (p) => `Ball tracked · ${p}%`,
    ballLost: "Looking for the ball...",
    camOn: "Camera on. Mark the hoop, then shoot.",
    camDenied: "No camera access. Allow the camera, or log manually.",
    camUnsupported: "This browser cannot use the camera here. Manual logging still works.",
    hoopTap: "Tap the hoop in the picture",
    calibTap: "Tap the ball in the picture to calibrate its colour",
    calibDone: "Colour calibrated to your ball",
    hoopDone: "Hoop marked. Now shoot!",
    autoShot: (made, p) => `Camera detected: ${made ? "MAKE" : "MISS"} (${p}% confidence)`,
    camSession: (s) => `This session: ${s.makes}/${s.shots} · ${s.fgPct}%`,
    recBest: "Best FG% (10+ shots)", recMakes: "Most makes in a session",
    recStreak: "Longest streak", recCareer: "Career FG%",
    confirmClear: "Delete all history?",
    points: "points",
  },
};

let lang = store.get("lang", "he");
const t = () => STR[lang];
let sessions = store.get("sessions", []).filter(C.isValidSession);
let session = C.createSession("free");
let shotType = "2pt";
let courtSpot = null;       // {cx, cy} chosen on court diagram
let atwIndex = 0;
let timerEndsAt = null;
let lastAutoShotIdx = -1;

const ICONS = {
  train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M6 6c4 4 4 8 0 12M18 6c-4 4-4 8 0 12"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v5l3 2"/></svg>',
  free: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/></svg>',
  ft: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><path d="M12 3v18M5 8h14M7 21h10"/></svg>',
  atw: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
  timer: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff7a1a" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
};

// ---------- Court diagram ----------
function courtSVG(zoneData, spot) {
  const W = 400, H = 340;
  let zoneRects = "";
  if (zoneData) {
    // approximate zone blocks for heatmap
    const blocks = {
      "left-corner3": [0, 0, 72, 110], "right-corner3": [328, 0, 72, 110],
      paint: [136, 0, 128, 108], "left-mid": [72, 0, 64, 170], "right-mid": [264, 0, 64, 170],
      "left-wing3": [0, 110, 110, 150], "right-wing3": [290, 110, 110, 150],
      top: [110, 170, 180, 90], deep: [110, 260, 180, 80],
    };
    for (const [z, [x, y, w, h]] of Object.entries(blocks)) {
      const d = zoneData[z];
      const fill = !d || !d.shots ? "rgba(255,255,255,.03)"
        : d.pct >= 60 ? "rgba(46,224,111,.45)" : d.pct >= 40 ? "rgba(255,178,94,.45)" : "rgba(255,77,77,.4)";
      zoneRects += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
      if (d && d.shots) zoneRects += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" fill="#fff" font-size="15" font-weight="800" text-anchor="middle">${d.makes}/${d.shots}</text>`;
    }
  }
  const spotDot = spot ? `<circle cx="${spot.cx * W}" cy="${spot.cy * H}" r="11" fill="#ff7a1a" stroke="#fff" stroke-width="3"/>` : "";
  const atwDots = session.mode === "atw" && !zoneData
    ? C.ATW_SPOTS.map((s, i) => `<circle cx="${s.cx * W}" cy="${s.cy * H}" r="${i === atwIndex ? 13 : 8}" fill="${i < atwIndex ? "#2ee06f" : i === atwIndex ? "#ff7a1a" : "#333"}" stroke="#fff" stroke-width="2"/><text x="${s.cx * W}" y="${s.cy * H + 4}" fill="#000" font-size="11" font-weight="900" text-anchor="middle">${i + 1}</text>`).join("")
    : "";
  return `<svg viewBox="0 0 ${W} ${H}" role="img">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#0b0b10"/>
    ${zoneRects}
    <g fill="none" stroke="#8a8a96" stroke-width="2.5">
      <rect x="4" y="4" width="${W - 8}" height="${H - 8}"/>
      <rect x="136" y="4" width="128" height="150"/>
      <circle cx="200" cy="154" r="46"/>
      <path d="M28 4v92a196 196 0 0 0 344 0V4"/>
      <line x1="168" y1="34" x2="232" y2="34" stroke="#fff"/>
    </g>
    <circle cx="200" cy="46" r="13" fill="none" stroke="#ff7a1a" stroke-width="3.5"/>
    ${atwDots}${spotDot}
  </svg>`;
}

// ---------- Rendering ----------
function renderNav() {
  const tabs = [["train", t().navTrain], ["camera", t().navCamera], ["stats", t().navStats], ["history", t().navHistory]];
  $("bottomNav").innerHTML = tabs.map(([id, label]) =>
    `<button class="nav-btn ${document.querySelector("#view-" + id).classList.contains("active") ? "active" : ""}" data-tab="${id}" type="button">${ICONS[id]}<span>${label}</span></button>`).join("");
  document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
}
function showTab(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + id));
  if (id !== "camera") stopCamera();
  renderNav(); renderAll();
  window.scrollTo(0, 0);
}
function renderModes() {
  $("modeGrid").innerHTML = Object.entries(t().modes).map(([id, [name, desc]]) =>
    `<button class="mode-card ${session.mode === id ? "active" : ""}" data-mode="${id}" type="button">${ICONS[id]}<div class="mode-name">${name}</div><div class="mode-desc">${desc}</div></button>`).join("");
  document.querySelectorAll(".mode-card").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
}
function renderTypes(el) {
  el.innerHTML = C.SHOT_TYPES.map(ty =>
    `<button class="type-btn ${shotType === ty ? "active" : ""}" data-type="${ty}" type="button">${t().types[ty]}</button>`).join("");
  el.querySelectorAll(".type-btn").forEach(b => b.addEventListener("click", () => { shotType = b.dataset.type; renderAll(); }));
}
function renderSession() {
  const s = C.computeStats(session.shots);
  const dur = Date.now() - session.startedAt;
  $("sessionModeLabel").textContent = t().modes[session.mode][0];
  $("sessionMeta").textContent = t().sessionMeta(s, C.shotsPerMinute(session.shots, dur));
  $("statFg").textContent = s.fgPct + "%";
  $("statMakes").textContent = `${s.makes}/${s.shots}`;
  $("statStreak").textContent = s.currentStreak;
  $("madeBtn").textContent = t().made;
  $("missBtn").textContent = t().miss;
  $("camMadeBtn").textContent = t().made;
  $("camMissBtn").textContent = t().miss;
  $("camSessionLine").textContent = t().camSession(s);
  let challenge = "";
  if (session.mode === "atw") challenge = atwIndex >= C.ATW_SPOTS.length ? t().atwDone : t().atwSpot(atwIndex, C.ATW_SPOTS.length);
  else if (session.mode === "ft") challenge = t().ftStreak(s.currentStreak);
  else if (session.mode === "timer" && timerEndsAt) {
    const left = Math.ceil((timerEndsAt - Date.now()) / 1000);
    challenge = left > 0 ? t().timerLeft(left) : t().timerDone(s.makes);
  }
  $("challengeLine").textContent = challenge;
  $("courtTap").innerHTML = courtSVG(null, courtSpot);
  const rec = C.records(sessions);
  $("careerLine").textContent = sessions.length ? t().career(rec) : "";
}
function renderStats() {
  const allShots = sessions.flatMap(s => s.shots).concat(session.shots);
  const s = C.computeStats(allShots);
  $("careerStats").innerHTML = `
    <div class="big-stat"><div class="big-num">${s.fgPct}%</div><div class="big-lab">${t().fgPct}</div></div>
    <div class="big-stat"><div class="big-num">${s.makes}/${s.shots}</div><div class="big-lab">${t().makesShots}</div></div>
    <div class="big-stat"><div class="big-num">${s.points}</div><div class="big-lab">${t().points}</div></div>`;
  $("typeBars").innerHTML = C.SHOT_TYPES.map(ty => {
    const b = s.byType[ty];
    return `<div class="bar-row"><div class="bar-lab">${t().types[ty]}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${b.pct}%"></div></div>
      <div class="bar-val">${b.makes}/${b.shots} · ${b.pct}%</div></div>`;
  }).join("");
  const zs = C.zoneStats(allShots);
  $("courtZones").innerHTML = courtSVG(zs, null);
  $("zoneList").innerHTML = C.ZONES.filter(z => zs[z].shots)
    .sort((a, b) => zs[b].shots - zs[a].shots)
    .map(z => `<div class="zone-row"><span>${t().zones[z]}</span><b>${zs[z].makes}/${zs[z].shots} · ${zs[z].pct}%</b></div>`).join("")
    || `<p class="muted center">${t().noShots}</p>`;
  const tr = C.trend(sessions.concat(session.shots.length ? [session] : []));
  $("trendChart").innerHTML = tr.length
    ? `<div class="trend">${tr.map(p => `<div class="trend-col"><div class="trend-lab">${p.fgPct}%</div><div class="trend-bar" style="height:${Math.max(4, p.fgPct)}%"></div><div class="trend-lab">${p.makes}/${p.shots}</div></div>`).join("")}</div>`
    : `<p class="muted center">${t().noShots}</p>`;
}
function renderHistory() {
  const rec = C.records(sessions);
  $("recordsBox").innerHTML = `<div class="record-grid">
    <div class="record"><div class="record-num">${rec.bestSession ? rec.bestSession.fgPct + "%" : "—"}</div><div class="record-lab">${t().recBest}</div></div>
    <div class="record"><div class="record-num">${rec.mostMakes ? rec.mostMakes.makes : "—"}</div><div class="record-lab">${t().recMakes}</div></div>
    <div class="record"><div class="record-num">${rec.bestStreak}</div><div class="record-lab">${t().recStreak}</div></div>
    <div class="record"><div class="record-num">${rec.careerPct}%</div><div class="record-lab">${t().recCareer}</div></div>
  </div>`;
  $("historyList").innerHTML = sessions.length
    ? [...sessions].reverse().map(s => {
        const sum = C.summarizeSession(s);
        const d = new Date(s.startedAt);
        return `<div class="history-item"><div><b>${t().modes[s.mode] ? t().modes[s.mode][0] : s.mode}</b>
          <div class="muted small">${d.toLocaleDateString(lang === "he" ? "he-IL" : "en-GB")} ${d.toLocaleTimeString(lang === "he" ? "he-IL" : "en-GB", { hour: "2-digit", minute: "2-digit" })} · ${C.fmtDuration(sum.durationMs)}</div></div>
          <div style="text-align:end"><b>${sum.makes}/${sum.shots} · ${sum.fgPct}%</b>
          <div class="muted small">${t().streak} ${sum.bestStreak}</div></div></div>`;
      }).join("")
    : `<p class="muted center">${t().noHistory}</p>`;
  $("versionLine").textContent = C.VERSION;
}
function renderAll() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  $("langBtn").textContent = lang === "he" ? "EN" : "עברית";
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = t()[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  renderModes(); renderTypes($("typeRow")); renderTypes($("camTypeRow"));
  renderSession(); renderStats(); renderHistory(); renderNav();
}

// ---------- Session logic ----------
function setMode(mode) {
  if (session.shots.length && !session.endedAt) endSession(false);
  session = C.createSession(mode);
  atwIndex = 0; courtSpot = null; lastAutoShotIdx = -1;
  shotType = mode === "ft" ? "ft" : "2pt";
  timerEndsAt = mode === "timer" ? Date.now() + 60000 : null;
  hideConfirm(); renderAll();
}
function logShot(made, source = "manual") {
  const shot = { made, type: shotType, source, at: Date.now() };
  if (session.mode === "atw" && atwIndex < C.ATW_SPOTS.length) {
    shot.cx = C.ATW_SPOTS[atwIndex].cx; shot.cy = C.ATW_SPOTS[atwIndex].cy;
    if (made) atwIndex++;
  } else if (courtSpot) { shot.cx = courtSpot.cx; shot.cy = courtSpot.cy; }
  session.shots.push(shot);
  renderAll();
  return session.shots.length - 1;
}
function endSession(announce = true) {
  if (!session.shots.length) { session = C.createSession(session.mode); renderAll(); return; }
  session.endedAt = Date.now();
  sessions.push(session);
  store.set("sessions", sessions);
  const mode = session.mode;
  session = C.createSession(mode);
  atwIndex = 0; courtSpot = null; timerEndsAt = mode === "timer" ? Date.now() + 60000 : null;
  if (announce) $("challengeLine").textContent = t().saved;
  renderAll();
  if (announce) $("challengeLine").textContent = t().saved;
}

// ---------- Camera ----------
let stream = null, facing = "environment", rafId = null;
let hoop = store.get("hoop", { x: 0.5, y: 0.3, r: 0.05 });
let ballTarget = store.get("ballTarget", { ...C.DEFAULT_BALL });
let sensitivity = store.get("sensitivity", 0.5);
let detector = new C.ShotDetector(hoop);
let trail = [];
let tapMode = null; // 'hoop' | 'calibrate'
const work = document.createElement("canvas"); work.width = 192; work.height = 256;
const wctx = work.getContext("2d", { willReadFrequently: true });

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) { $("camStatus").textContent = t().camUnsupported; return; }
  try {
    stopCamera(true);
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false,
    });
    const video = $("camVideo");
    video.srcObject = stream;
    await video.play().catch(() => {});
    $("camPlaceholder").classList.add("hidden");
    $("camStartBtn").classList.add("hidden");
    $("camFlipBtn").classList.remove("hidden");
    $("camStopBtn").classList.remove("hidden");
    $("ballBadge").classList.remove("hidden");
    $("camStatus").textContent = t().camOn;
    detector.reset(); trail = [];
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(camLoop);
  } catch {
    $("camStatus").textContent = t().camDenied;
  }
}
function stopCamera(keepUi = false) {
  cancelAnimationFrame(rafId); rafId = null;
  if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
  if (!keepUi && $("camPlaceholder")) {
    $("camPlaceholder").classList.remove("hidden");
    $("camStartBtn").classList.remove("hidden");
    $("camFlipBtn").classList.add("hidden");
    $("camStopBtn").classList.add("hidden");
    $("ballBadge").classList.add("hidden");
    const c = $("camCanvas"); c.getContext("2d").clearRect(0, 0, c.width, c.height);
  }
}
let lastFrameAt = 0;
function camLoop(now) {
  rafId = requestAnimationFrame(camLoop);
  if (!stream || now - lastFrameAt < 66) return; // ~15fps analysis
  lastFrameAt = now;
  const video = $("camVideo"), canvas = $("camCanvas"), stage = $("camStage");
  if (!video.videoWidth) return;
  const rect = stage.getBoundingClientRect();
  canvas.width = Math.round(rect.width * devicePixelRatio);
  canvas.height = Math.round(rect.height * devicePixelRatio);
  // object-fit: cover crop mapping between video and stage
  const va = video.videoWidth / video.videoHeight, sa = rect.width / rect.height;
  let sw, sh, sx, sy;
  if (va > sa) { sh = video.videoHeight; sw = sh * sa; sx = (video.videoWidth - sw) / 2; sy = 0; }
  else { sw = video.videoWidth; sh = sw / sa; sx = 0; sy = (video.videoHeight - sh) / 2; }
  wctx.drawImage(video, sx, sy, sw, sh, 0, 0, work.width, work.height);
  let frame;
  try { frame = wctx.getImageData(0, 0, work.width, work.height); } catch { return; }
  const ball = C.detectBall(frame, { target: ballTarget, sensitivity, step: 2, minPixels: 10 });
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const W = canvas.width, H = canvas.height;
  // hoop marker
  ctx.strokeStyle = "#38c8ff"; ctx.lineWidth = 3 * devicePixelRatio;
  ctx.beginPath(); ctx.ellipse(hoop.x * W, hoop.y * H, hoop.r * W, hoop.r * W * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo((hoop.x - hoop.r) * W, hoop.y * H); ctx.lineTo((hoop.x - hoop.r * 0.6) * W, (hoop.y + 0.07) * H);
  ctx.moveTo((hoop.x + hoop.r) * W, hoop.y * H); ctx.lineTo((hoop.x + hoop.r * 0.6) * W, (hoop.y + 0.07) * H);
  ctx.stroke();
  const badge = $("ballBadge");
  if (ball && ball.confidence >= 0.35) {
    trail.push({ x: ball.x, y: ball.y, t: now });
    trail = trail.filter(p => now - p.t < 1600);
    ctx.strokeStyle = "rgba(255,122,26,.75)"; ctx.lineWidth = 3 * devicePixelRatio;
    ctx.beginPath();
    trail.forEach((p, i) => i ? ctx.lineTo(p.x * W, p.y * H) : ctx.moveTo(p.x * W, p.y * H));
    ctx.stroke();
    ctx.strokeStyle = "#ff7a1a"; ctx.lineWidth = 4 * devicePixelRatio;
    ctx.beginPath(); ctx.arc(ball.x * W, ball.y * H, Math.max(14, ball.radius * W), 0, Math.PI * 2); ctx.stroke();
    badge.textContent = t().ballSeen(Math.round(ball.confidence * 100));
    badge.classList.remove("lost");
  } else {
    badge.textContent = t().ballLost;
    badge.classList.add("lost");
  }
  const event = detector.feed(ball && ball.confidence >= 0.35 ? ball : null, now);
  if (event) onAutoShot(event);
}
function onAutoShot(event) {
  const made = event.result === "make";
  lastAutoShotIdx = logShot(made, "auto");
  const flash = $("shotFlash");
  flash.textContent = made ? t().made : t().miss;
  flash.classList.toggle("miss", !made);
  flash.classList.remove("hidden");
  setTimeout(() => flash.classList.add("hidden"), 1400);
  $("confirmText").textContent = t().autoShot(made, Math.round(event.confidence * 100));
  $("confirmBox").classList.remove("hidden");
  if (navigator.vibrate) navigator.vibrate(made ? [60, 40, 60] : 80);
}
function hideConfirm() { $("confirmBox").classList.add("hidden"); lastAutoShotIdx = -1; }

function stageTap(ev) {
  const rect = $("camStage").getBoundingClientRect();
  const x = (ev.clientX - rect.left) / rect.width;
  const y = (ev.clientY - rect.top) / rect.height;
  if (tapMode === "hoop") {
    hoop = { x, y, r: hoop.r || 0.05 };
    store.set("hoop", hoop); detector.setHoop(hoop); detector.reset();
    $("camStatus").textContent = t().hoopDone;
  } else if (tapMode === "calibrate") {
    // sample 7x7 around tap from work canvas
    const px = Math.round(x * work.width), py = Math.round(y * work.height);
    const samples = [];
    try {
      const img = wctx.getImageData(Math.max(0, px - 3), Math.max(0, py - 3), 7, 7);
      for (let i = 0; i < img.data.length; i += 4) samples.push({ r: img.data[i], g: img.data[i + 1], b: img.data[i + 2] });
    } catch {}
    if (samples.length) {
      ballTarget = C.calibrateFromSamples(samples);
      store.set("ballTarget", ballTarget);
      $("camStatus").textContent = t().calibDone;
    }
  } else return;
  tapMode = null;
  $("hoopBtn").classList.remove("armed"); $("calibrateBtn").classList.remove("armed");
}

// ---------- Wire up ----------
function init() {
  $("playerName").value = store.get("playerName", "");
  $("playerName").addEventListener("input", (e) => store.set("playerName", e.target.value));
  $("langBtn").addEventListener("click", () => { lang = lang === "he" ? "en" : "he"; store.set("lang", lang); renderAll(); });
  $("madeBtn").addEventListener("click", () => logShot(true));
  $("missBtn").addEventListener("click", () => logShot(false));
  $("camMadeBtn").addEventListener("click", () => logShot(true));
  $("camMissBtn").addEventListener("click", () => logShot(false));
  $("undoBtn").addEventListener("click", () => {
    const removed = session.shots.pop();
    if (removed?.made && session.mode === "atw" && atwIndex > 0) atwIndex--;
    renderAll();
  });
  $("endSessionBtn").addEventListener("click", () => endSession(true));
  $("courtTap").addEventListener("click", (ev) => {
    const svg = ev.currentTarget.querySelector("svg");
    const r = svg.getBoundingClientRect();
    courtSpot = { cx: Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)),
                  cy: Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)) };
    // auto-suggest shot type from distance
    const zone = C.zoneFor(courtSpot.cx, courtSpot.cy);
    if (zone.includes("3") || zone === "deep") shotType = "3pt";
    else if (shotType === "3pt") shotType = "2pt";
    renderAll();
  });
  $("camStartBtn").addEventListener("click", startCamera);
  $("camStopBtn").addEventListener("click", () => stopCamera());
  $("camFlipBtn").addEventListener("click", () => { facing = facing === "environment" ? "user" : "environment"; startCamera(); });
  $("hoopBtn").addEventListener("click", () => {
    tapMode = tapMode === "hoop" ? null : "hoop";
    $("hoopBtn").classList.toggle("armed", tapMode === "hoop");
    $("calibrateBtn").classList.remove("armed");
    if (tapMode) $("camStatus").textContent = t().hoopTap;
  });
  $("calibrateBtn").addEventListener("click", () => {
    tapMode = tapMode === "calibrate" ? null : "calibrate";
    $("calibrateBtn").classList.toggle("armed", tapMode === "calibrate");
    $("hoopBtn").classList.remove("armed");
    if (tapMode) $("camStatus").textContent = t().calibTap;
  });
  $("camStage").addEventListener("click", stageTap);
  const sens = $("sensitivity");
  sens.value = Math.round(sensitivity * 100);
  $("sensVal").textContent = sens.value + "%";
  sens.addEventListener("input", () => {
    sensitivity = sens.value / 100; store.set("sensitivity", sensitivity);
    $("sensVal").textContent = sens.value + "%";
  });
  $("confirmYes").addEventListener("click", hideConfirm);
  $("confirmFlip").addEventListener("click", () => {
    if (lastAutoShotIdx >= 0 && session.shots[lastAutoShotIdx]) {
      session.shots[lastAutoShotIdx].made = !session.shots[lastAutoShotIdx].made;
      renderAll();
    }
    hideConfirm();
  });
  $("confirmDelete").addEventListener("click", () => {
    if (lastAutoShotIdx >= 0) session.shots.splice(lastAutoShotIdx, 1);
    hideConfirm(); renderAll();
  });
  $("clearHistoryBtn").addEventListener("click", () => {
    if (confirm(t().confirmClear)) { sessions = []; store.set("sessions", sessions); renderAll(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopCamera(); });
  setInterval(() => {
    if (document.querySelector("#view-train").classList.contains("active")) {
      $("sessionClock").textContent = session.mode === "timer" && timerEndsAt
        ? C.fmtDuration(Math.max(0, timerEndsAt - Date.now()))
        : C.fmtDuration(Date.now() - session.startedAt);
      if (session.mode === "timer") renderSession();
    }
  }, 500);
  // Deep links / screenshot seeding: #stats, #history, #camera, #demo
  const hashParts = location.hash.replace("#","").split("-");
  if (hashParts[0] === "demo" && !sessions.length) {
    const demo = C.createSession("free", Date.now() - 86400000);
    demo.endedAt = demo.startedAt + 18 * 60000;
    const spots = [[.5,.15],[.08,.16],[.84,.48],[.5,.7],[.2,.5],[.92,.16],[.5,.3],[.35,.65]];
    demo.shots = spots.flatMap(([cx, cy], i) => [
      { made: i % 3 !== 2, type: cx < .2 || cx > .8 ? "3pt" : "2pt", cx, cy, source: "manual", at: demo.startedAt + i * 60000 },
      { made: i % 2 === 0, type: "2pt", cx, cy, source: "auto", at: demo.startedAt + i * 60000 + 30000 },
    ]);
    sessions = [demo]; store.set("sessions", sessions);
    session.shots = demo.shots.slice(0, 9).map(s => ({ ...s }));
    session.startedAt = Date.now() - 12 * 60000;
  }
  renderAll();
  const hash = hashParts[hashParts.length - 1];
  if (["train", "camera", "stats", "history"].includes(hash)) showTab(hash);
  if (hashParts[0] === "demo" && hash === "camera") drawDemoScene();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function drawDemoScene() {
  // Screenshot/demo only (#demo-camera): simulated tracking overlay.
  $("camPlaceholder").classList.add("hidden");
  const canvas = $("camCanvas"), stage = $("camStage");
  const rect = stage.getBoundingClientRect();
  canvas.width = rect.width * 2; canvas.height = rect.height * 2;
  const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1a2436"); g.addColorStop(0.7, "#2a1c10"); g.addColorStop(1, "#3a2410");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, H * 0.82); ctx.lineTo(W, H * 0.82); ctx.stroke();
  // backboard + hoop at hoop marker
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 5;
  ctx.strokeRect(hoop.x * W - W * 0.16, hoop.y * H - H * 0.13, W * 0.32, H * 0.11);
  ctx.strokeStyle = "#38c8ff"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(hoop.x * W, hoop.y * H, hoop.r * W, hoop.r * W * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
  // trajectory trail into hoop
  ctx.strokeStyle = "rgba(255,122,26,.8)"; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const f = i / 24, x = (0.18 + 0.32 * f) * W, y = (0.85 - Math.sin(f * Math.PI * 0.92) * 0.68) * H;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  // ball near hoop
  const bx = hoop.x * W, by = (hoop.y - 0.055) * H, br = W * 0.085;
  ctx.fillStyle = "#e8701a"; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#160a00"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(bx - br, by); ctx.lineTo(bx + br, by);
  ctx.moveTo(bx, by - br); ctx.lineTo(bx, by + br); ctx.stroke();
  ctx.strokeStyle = "#ff7a1a"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(bx, by, br + 12, 0, Math.PI * 2); ctx.stroke();
  const badge = $("ballBadge");
  badge.textContent = t().ballSeen(92);
  badge.classList.remove("hidden", "lost");
}
init();
