/* SignBridge core logic: pure functions, testable in Node and browser. */
(function (root) {
  "use strict";

  var VERSION = "signbridge-v1.7.0";
  var MAX_TEXT = 300;
  var MAX_CONVERSATION = 200;
  var MAX_CUSTOM = 60;
  var MAX_CLIP_SECONDS = 10;
  var MOTION_THRESHOLD = 0.03;

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    var limit = typeof max === "number" && max > 0 ? max : MAX_TEXT;
    return value.replace(/\s+/g, " ").trim().slice(0, limit);
  }

  function validateData(data) {
    var problems = [];
    if (!data || !Array.isArray(data.CATEGORIES) || !Array.isArray(data.PHRASES)) {
      return ["missing categories or phrases"];
    }
    var catIds = {};
    data.CATEGORIES.forEach(function (c) {
      if (!c.id || !c.he || !c.en) problems.push("bad category " + (c && c.id));
      if (catIds[c.id]) problems.push("duplicate category " + c.id);
      catIds[c.id] = true;
    });
    var seen = {};
    data.PHRASES.forEach(function (p) {
      if (!p.id || !p.he || !p.en) problems.push("bad phrase " + (p && p.id));
      if (seen[p.id]) problems.push("duplicate phrase " + p.id);
      seen[p.id] = true;
      if (!catIds[p.cat]) problems.push("phrase " + p.id + " in unknown category " + p.cat);
    });
    data.CATEGORIES.forEach(function (c) {
      var count = data.PHRASES.filter(function (p) { return p.cat === c.id; }).length;
      if (count < 3) problems.push("category " + c.id + " has only " + count + " phrases");
    });
    (data.ARABIC_PHRASES || []).forEach(function (p) {
      if (!p.id || !p.ar || !p.he || !p.en) problems.push("bad arabic phrase " + (p && p.id));
    });
    return problems;
  }

  function phrasesForCategory(data, catId) {
    return data.PHRASES.filter(function (p) { return p.cat === catId; });
  }

  /* Signs: every sign must carry its language label, a how-to summary in
     both languages and a source video link. No unlabelled signs. */
  function validateSigns(data) {
    var problems = [];
    if (!data || !Array.isArray(data.SIGN_CATEGORIES) || !Array.isArray(data.SIGNS)) {
      return ["missing sign categories or signs"];
    }
    var catIds = {};
    data.SIGN_CATEGORIES.forEach(function (c) {
      if (!c.id || !c.he || !c.en) problems.push("bad sign category " + (c && c.id));
      if (catIds[c.id]) problems.push("duplicate sign category " + c.id);
      catIds[c.id] = true;
    });
    var seen = {};
    data.SIGNS.forEach(function (s) {
      if (!s.id || !s.he || !s.en) problems.push("bad sign " + (s && s.id));
      if (seen[s.id]) problems.push("duplicate sign " + s.id);
      seen[s.id] = true;
      if (!catIds[s.cat]) problems.push("sign " + s.id + " in unknown category " + s.cat);
      if (s.lang !== "ISL" && s.lang !== "ASL") problems.push("sign " + s.id + " has no language label");
      if (!s.descHe || !s.descEn) problems.push("sign " + s.id + " missing description");
      if (!s.video || s.video.indexOf("https://") !== 0) problems.push("sign " + s.id + " missing source video");
    });
    data.SIGN_CATEGORIES.forEach(function (c) {
      var count = data.SIGNS.filter(function (s) { return s.cat === c.id; }).length;
      if (count < 3) problems.push("sign category " + c.id + " has only " + count + " signs");
    });
    return problems;
  }

  function signsForCategory(data, catId) {
    if (!data || !Array.isArray(data.SIGNS)) return [];
    if (!catId || catId === "all") return data.SIGNS.slice();
    return data.SIGNS.filter(function (s) { return s.cat === catId; });
  }

  function searchSigns(data, query, catId) {
    var q = cleanText(query).toLowerCase();
    return signsForCategory(data, catId).filter(function (s) {
      if (!q) return true;
      return s.he.toLowerCase().indexOf(q) >= 0 || s.en.toLowerCase().indexOf(q) >= 0;
    });
  }

  /* Practice quiz: pick one sign, offer it plus 3 other words, shuffled.
     rand is injectable so tests are deterministic. */
  function buildSignQuiz(signs, rand) {
    var list = Array.isArray(signs) ? signs.filter(function (s) { return s && s.id && s.he && s.en; }) : [];
    if (list.length < 4) return null;
    var random = typeof rand === "function" ? rand : Math.random;
    function pick(arr) { return arr[Math.min(arr.length - 1, Math.floor(random() * arr.length))]; }
    var answer = pick(list);
    var others = list.filter(function (s) { return s.id !== answer.id; });
    var options = [answer];
    while (options.length < 4 && others.length) {
      var next = pick(others);
      options.push(next);
      others = others.filter(function (s) { return s.id !== next.id; });
    }
    for (var i = options.length - 1; i > 0; i--) {
      var j = Math.min(i, Math.floor(random() * (i + 1)));
      var tmp = options[i]; options[i] = options[j]; options[j] = tmp;
    }
    return { answerId: answer.id, sign: answer, options: options };
  }

  function sanitizePractice(input) {
    var p = input && typeof input === "object" ? input : {};
    function num(v) { return typeof v === "number" && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
    return { score: num(p.score), streak: num(p.streak), best: num(p.best), answered: num(p.answered) };
  }

  function applyPracticeAnswer(practice, correct) {
    var p = sanitizePractice(practice);
    p.answered += 1;
    if (correct) {
      p.score += 10;
      p.streak += 1;
      if (p.streak > p.best) p.best = p.streak;
    } else {
      p.streak = 0;
    }
    return p;
  }

  /* Conversation: array of {side: "deaf"|"hearing", text, at} */
  function addMessage(conversation, side, text, at) {
    var list = Array.isArray(conversation) ? conversation.slice() : [];
    var clean = cleanText(text);
    if (!clean) return list;
    if (side !== "deaf" && side !== "hearing") return list;
    list.push({ side: side, text: clean, at: typeof at === "number" ? at : Date.now() });
    if (list.length > MAX_CONVERSATION) list = list.slice(list.length - MAX_CONVERSATION);
    return list;
  }

  function clearConversation() { return []; }

  /* Custom phrases: array of strings, deduped case-insensitively, newest first. */
  function addCustomPhrase(custom, text) {
    var list = Array.isArray(custom) ? custom.slice() : [];
    var clean = cleanText(text, 120);
    if (!clean) return list;
    var lower = clean.toLowerCase();
    list = list.filter(function (p) { return String(p).toLowerCase() !== lower; });
    list.unshift(clean);
    return list.slice(0, MAX_CUSTOM);
  }

  function removeCustomPhrase(custom, text) {
    if (!Array.isArray(custom)) return [];
    return custom.filter(function (p) { return p !== text; });
  }

  /* Emergency card: sanitize stored fields. */
  function sanitizeEmergency(input) {
    var src = input && typeof input === "object" ? input : {};
    var phone = typeof src.phone === "string" ? src.phone.replace(/[^0-9+*#-]/g, "").slice(0, 20) : "";
    return {
      name: cleanText(src.name, 60),
      contactName: cleanText(src.contactName, 60),
      phone: phone,
      note: cleanText(src.note, 160)
    };
  }

  function emergencyLines(card, lang) {
    var c = sanitizeEmergency(card);
    var lines = [];
    if (lang === "en") {
      lines.push("I am deaf");
      lines.push("Please write or type to me");
      if (c.name) lines.push("My name is " + c.name);
      if (c.contactName || c.phone) lines.push("Please call " + (c.contactName || "my contact") + (c.phone ? ": " + c.phone : ""));
      if (c.note) lines.push(c.note);
    } else {
      lines.push("אני לא שומע/ת");
      lines.push("בבקשה כתבו או הקלידו לי");
      if (c.name) lines.push("קוראים לי " + c.name);
      if (c.contactName || c.phone) lines.push("בבקשה התקשרו ל" + (c.contactName || "איש הקשר שלי") + (c.phone ? ": " + c.phone : ""));
      if (c.note) lines.push(c.note);
    }
    return lines;
  }

  function clampCaptionSize(size) {
    var n = typeof size === "number" && isFinite(size) ? size : 34;
    return Math.max(22, Math.min(64, Math.round(n)));
  }

  function speechLangFor(lang) {
    if (lang === "en") return "en-US";
    if (lang === "ar") return "ar-SA";
    return "he-IL";
  }

  /* ---------- camera (v1.1) + gesture recognition (v1.3) ----------
     Framing, photo capture, short sign clips, movement detection, and
     real on-device recognition of 11 hand gestures (MediaPipe
     GestureRecognizer). That is NOT full sign-language recognition:
     Israeli Sign Language sentences still need a trained ISL model. */

  function clampClipSeconds(seconds) {
    var n = typeof seconds === "number" && isFinite(seconds) ? seconds : MAX_CLIP_SECONDS;
    return Math.max(1, Math.min(MAX_CLIP_SECONDS, Math.round(n)));
  }

  /* Map a getUserMedia failure to a friendly error kind. */
  function cameraErrorKind(errorName, isSecureContext, hasMediaDevices) {
    if (isSecureContext === false) return "insecure";
    if (!hasMediaDevices) return "unsupported";
    if (errorName === "NotAllowedError" || errorName === "SecurityError" ||
        errorName === "PermissionDeniedError") return "denied";
    if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError" ||
        errorName === "OverconstrainedError") return "no-camera";
    if (errorName === "NotReadableError" || errorName === "TrackStartError" ||
        errorName === "AbortError") return "busy";
    return "unknown";
  }

  function nextFacingMode(current) {
    return current === "environment" ? "user" : "environment";
  }

  /* Pick a MediaRecorder mime type the browser actually supports.
     isTypeSupported is injected so this stays pure and testable. */
  function pickRecorderMimeType(isTypeSupported) {
    var candidates = [
      "video/mp4;codecs=avc1",
      "video/mp4",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];
    if (typeof isTypeSupported !== "function") return "";
    for (var i = 0; i < candidates.length; i++) {
      try { if (isTypeSupported(candidates[i])) return candidates[i]; } catch (e) {}
    }
    return "";
  }

  function fileExtensionForMime(mime) {
    if (typeof mime === "string" && mime.indexOf("mp4") >= 0) return "mp4";
    if (typeof mime === "string" && mime.indexOf("quicktime") >= 0) return "mov";
    return "webm";
  }

  /* Scale a video frame down to at most maxDim on the long side. */
  function snapshotDimensions(videoWidth, videoHeight, maxDim) {
    var w = typeof videoWidth === "number" && videoWidth > 0 ? videoWidth : 640;
    var h = typeof videoHeight === "number" && videoHeight > 0 ? videoHeight : 480;
    var cap = typeof maxDim === "number" && maxDim > 0 ? maxDim : 1280;
    var scale = Math.min(1, cap / Math.max(w, h));
    return {
      width: Math.max(1, Math.round(w * scale)),
      height: Math.max(1, Math.round(h * scale))
    };
  }

  function formatClipTime(seconds) {
    var n = typeof seconds === "number" && isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 0;
    var m = Math.floor(n / 60);
    var s = n % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* Movement level between two RGBA frames of equal length: mean absolute
     per-channel difference, normalised to 0..1. Detects movement in the
     frame only — it does not recognise hands, signs or letters. */
  function motionLevel(prevData, currData) {
    if (!prevData || !currData || prevData.length !== currData.length || prevData.length === 0) return 0;
    var total = 0;
    var samples = 0;
    for (var i = 0; i < currData.length; i += 4) {
      total += Math.abs(currData[i] - prevData[i]);
      total += Math.abs(currData[i + 1] - prevData[i + 1]);
      total += Math.abs(currData[i + 2] - prevData[i + 2]);
      samples += 3;
    }
    if (!samples) return 0;
    return total / samples / 255;
  }

  /* Fraction of pixels that changed strongly (any channel by more than
     delta). A waving hand changes several percent of the frame; camera
     noise in a still scene changes almost none. Measured on a moving
     test pattern: 4.7-7.3% per 350ms step. */
  function changedPixelRatio(prevData, currData, delta) {
    if (!prevData || !currData || prevData.length !== currData.length || prevData.length === 0) return 0;
    var limit = typeof delta === "number" && delta > 0 ? delta : 40;
    var changed = 0;
    var pixels = currData.length / 4;
    for (var i = 0; i < currData.length; i += 4) {
      if (Math.abs(currData[i] - prevData[i]) > limit ||
          Math.abs(currData[i + 1] - prevData[i + 1]) > limit ||
          Math.abs(currData[i + 2] - prevData[i + 2]) > limit) changed++;
    }
    return pixels ? changed / pixels : 0;
  }

  function motionTriggered(ratio, threshold) {
    var th = typeof threshold === "number" && threshold > 0 ? threshold : MOTION_THRESHOLD;
    return typeof ratio === "number" && isFinite(ratio) && ratio >= th;
  }


  /* ---------- gesture recognition (v1.3) ----------
     The 7 canned gestures of Google's MediaPipe GestureRecognizer,
     mapped to useful everyday meanings. These are basic hand gestures,
     not Israeli Sign Language signs. */
  var GESTURES = [
    { id: "Thumb_Up", he: "כן", en: "Yes", meaningHe: "כן / טוב", meaningEn: "Yes / good",
      howHe: "אגודל למעלה, שאר האצבעות סגורות", howEn: "Thumb up, other fingers closed" },
    { id: "Thumb_Down", he: "לא", en: "No", meaningHe: "לא / רע", meaningEn: "No / bad",
      howHe: "אגודל למטה, שאר האצבעות סגורות", howEn: "Thumb down, other fingers closed" },
    { id: "Open_Palm", he: "שלום", en: "Hello", meaningHe: "עצור / שלום", meaningEn: "Stop / hello",
      howHe: "כף יד פתוחה, כל האצבעות פרושות", howEn: "Open palm, all fingers spread" },
    { id: "Victory", he: "ניצחון", en: "Victory", meaningHe: "ניצחון / שתיים", meaningEn: "Victory / two",
      howHe: "אצבע ואמה למעלה בצורת V", howEn: "Index and middle finger up in a V" },
    { id: "Pointing_Up", he: "אחד", en: "One", meaningHe: "למעלה / אחד", meaningEn: "Up / one",
      howHe: "רק האצבע המורה למעלה", howEn: "Only the index finger pointing up" },
    { id: "Closed_Fist", he: "חזק", en: "Strong", meaningHe: "אגרוף / חזק", meaningEn: "Fist / strong",
      howHe: "אגרוף סגור לגמרי", howEn: "A fully closed fist" },
    { id: "ILoveYou", he: "אני אוהב אותך", en: "I love you", meaningHe: "אני אוהב אותך", meaningEn: "I love you",
      howHe: "אגודל, אצבע וזרת פרושות; אמה וקמיצה סגורות", howEn: "Thumb, index and pinky out; middle and ring closed" },
    /* Experimental, from hand landmarks (finger positions), not the
       canned model: patterns the 7 canned gestures do not cover. */
    { id: "Number_3", he: "שלוש", en: "Three", meaningHe: "שלוש", meaningEn: "Three", experimental: true,
      howHe: "אצבע, אמה וקמיצה למעלה; אגודל וזרת סגורים (ניסיוני)", howEn: "Index, middle and ring up; thumb and pinky closed (experimental)" },
    { id: "Number_4", he: "ארבע", en: "Four", meaningHe: "ארבע", meaningEn: "Four", experimental: true,
      howHe: "ארבע אצבעות למעלה, אגודל סגור (ניסיוני)", howEn: "Four fingers up, thumb closed (experimental)" },
    { id: "OK_Sign", he: "בסדר", en: "OK", meaningHe: "בסדר / אוקיי", meaningEn: "OK / fine", experimental: true,
      howHe: "אגודל ומורה נוגעים בעיגול, שאר האצבעות למעלה (ניסיוני)", howEn: "Thumb and index touching in a circle, other fingers up (experimental)" },
    { id: "Call_Me", he: "טלפון", en: "Phone", meaningHe: "טלפון / להתקשר", meaningEn: "Phone / call me", experimental: true,
      howHe: "אגודל וזרת פרושים, שאר האצבעות סגורות (ניסיוני)", howEn: "Thumb and pinky out, other fingers closed (experimental)" }
  ];
  var GESTURE_SCORE_THRESHOLD = 0.55;
  var GESTURE_HOLD_MS = 600;

  function gestureInfo(id) {
    for (var i = 0; i < GESTURES.length; i++) if (GESTURES[i].id === id) return GESTURES[i];
    return null;
  }

  /* Pick the best recognised gesture from a MediaPipe result shape:
     gestures is an array (per hand) of category arrays with
     categoryName + score. Returns {id, score} or null. */
  function pickGesture(gestures, threshold) {
    var limit = typeof threshold === "number" && threshold > 0 ? threshold : GESTURE_SCORE_THRESHOLD;
    if (!Array.isArray(gestures)) return null;
    var best = null;
    gestures.forEach(function (hand) {
      if (!Array.isArray(hand)) return;
      hand.forEach(function (cat) {
        if (!cat || typeof cat.categoryName !== "string") return;
        if (!gestureInfo(cat.categoryName)) return;
        var score = typeof cat.score === "number" && isFinite(cat.score) ? cat.score : 0;
        if (score < limit) return;
        if (!best || score > best.score) best = { id: cat.categoryName, score: score };
      });
    });
    return best;
  }

  /* Stable-hold guard: a gesture must be held continuously for holdMs
     before it confirms (speaks / enters the conversation), and holding
     it longer never re-confirms. Losing the hand resets, so the same
     gesture can confirm again next time. Pure state transition. */
  function nextGestureState(state, gestureId, now, holdMs) {
    var prev = state && typeof state === "object" ? state : {};
    var hold = typeof holdMs === "number" && holdMs >= 0 ? holdMs : GESTURE_HOLD_MS;
    var at = typeof now === "number" && isFinite(now) ? now : 0;
    if (!gestureId || typeof gestureId !== "string" || gestureId === "None") {
      return { state: { candidate: null, since: 0, confirmedId: null }, confirmed: false };
    }
    var candidate = prev.candidate === gestureId ? gestureId : gestureId;
    var since = prev.candidate === gestureId && typeof prev.since === "number" ? prev.since : at;
    var confirmedId = typeof prev.confirmedId === "string" ? prev.confirmedId : null;
    var confirmed = false;
    if (confirmedId !== gestureId && at - since >= hold) {
      confirmed = true;
      confirmedId = gestureId;
    }
    return {
      state: { candidate: candidate, since: since, confirmedId: confirmedId },
      confirmed: confirmed
    };
  }

  /* Add a recognised gesture to the conversation, deduped: the same
     text from the signer inside windowMs is not added twice. */
  function addGestureMessage(conversation, text, at, windowMs) {
    var list = Array.isArray(conversation) ? conversation.slice() : [];
    var clean = cleanText(text);
    if (!clean) return list;
    var when = typeof at === "number" && isFinite(at) ? at : Date.now();
    var win = typeof windowMs === "number" && windowMs >= 0 ? windowMs : 4000;
    var last = list[list.length - 1];
    if (last && last.side === "deaf" && last.text === clean &&
        typeof last.at === "number" && when - last.at < win) return list;
    return addMessage(list, "deaf", clean, when);
  }

  /* Experimental handshape recognition from MediaPipe hand landmarks
     (21 points). A finger counts as extended when its tip is clearly
     farther from the wrist than its middle joint. Only patterns that
     are distinct from the 7 canned gestures are returned, so this
     never fights the model: three, four, OK and call-me. Anything
     ambiguous returns null. */
  function landmarkDist(a, b) {
    if (!a || !b) return 0;
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function fingerStates(landmarks) {
    if (!Array.isArray(landmarks) || landmarks.length < 21) return null;
    var wrist = landmarks[0];
    function extended(tip, pip) {
      return landmarkDist(landmarks[tip], wrist) > landmarkDist(landmarks[pip], wrist) * 1.12;
    }
    /* Thumb: tip far from the pinky knuckle means it is out. */
    var thumbOut = landmarkDist(landmarks[4], landmarks[17]) >
      landmarkDist(landmarks[3], landmarks[17]) * 1.15;
    return {
      thumb: thumbOut,
      index: extended(8, 6),
      middle: extended(12, 10),
      ring: extended(16, 14),
      pinky: extended(20, 18)
    };
  }
  function classifyHandshape(landmarks) {
    var f = fingerStates(landmarks);
    if (!f) return null;
    /* OK: thumb tip touches index tip, other three fingers up. */
    var pinch = landmarkDist(landmarks[4], landmarks[8]);
    var handSize = landmarkDist(landmarks[0], landmarks[9]) || 1;
    if (pinch < handSize * 0.35 && f.middle && f.ring && f.pinky) {
      return { id: "OK_Sign", score: 0.8, experimental: true };
    }
    if (!f.thumb && f.index && f.middle && f.ring && !f.pinky) {
      return { id: "Number_3", score: 0.8, experimental: true };
    }
    if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { id: "Number_4", score: 0.8, experimental: true };
    }
    if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      return { id: "Call_Me", score: 0.8, experimental: true };
    }
    return null;
  }

  function gestureConfidencePercent(score) {
    var n = typeof score === "number" && isFinite(score) ? score : 0;
    return Math.max(0, Math.min(100, Math.round(n * 100)));
  }


  /* ---------- teachable sign recognition (v1.7) ----------
     Any of the 962 library signs can be taught to the camera: the
     user signs it 2-3 times, hand-landmark sequences (both hands,
     normalised for position, scale and mirror) are stored on-device
     as templates, and live signing is matched against them by DTW
     sequence distance. This is real template matching, not a trained
     ISL model: it recognises signs the user taught it, in similar
     conditions, and says "not sure" below threshold. */
  var TEACH_FRAME_COUNT = 16;
  var TEACH_VECTOR_SIZE = 90; /* 2 hands x (21 landmarks x2 + wrist x2 + presence) */
  var TEACH_MATCH_THRESHOLD = 0.26;
  var TEACH_UNSURE_THRESHOLD = 0.38;
  var TEACH_MAX_PER_SIGN = 5;
  var TEACH_MAX_TEMPLATES = 300;

  function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round3(v) { return Math.round(v * 1000) / 1000; }

  /* Normalise one frame of MediaPipe landmarks (array of hands, each
     21 points) into a fixed 90-number vector. Hands are sorted into
     left/right slots by wrist position in signer space (mirrored
     preview corrected), each hand is centred on its wrist and scaled
     by wrist->middle-knuckle distance, and the wrist position in the
     frame is kept at reduced weight so location still matters. */
  function normalizeHandFrame(hands, options) {
    var mirrored = !!(options && options.mirrored);
    var valid = [];
    if (Array.isArray(hands)) {
      hands.forEach(function (lm) {
        if (!Array.isArray(lm) || lm.length < 21) return;
        var ok = lm.slice(0, 21).every(function (pt) {
          return pt && isFinite(pt.x) && isFinite(pt.y);
        });
        if (ok) valid.push(lm);
      });
    }
    valid = valid.slice(0, 2).map(function (lm) {
      var wristX = mirrored ? 1 - lm[0].x : lm[0].x;
      return { lm: lm, wristX: wristX };
    }).sort(function (a, b) { return a.wristX - b.wristX; });
    var vector = [];
    for (var slot = 0; slot < 2; slot++) {
      var hand = valid[slot];
      if (!hand) {
        for (var z = 0; z < 45; z++) vector.push(0);
        continue;
      }
      var lm = hand.lm;
      var wrist = lm[0];
      var scale = landmarkDist(wrist, lm[9]) || 0.1;
      if (scale < 0.02) scale = 0.02;
      var dirX = mirrored ? -1 : 1;
      for (var i = 0; i < 21; i++) {
        vector.push(round3(clampNum(dirX * (lm[i].x - wrist.x) / scale, -3, 3)));
        vector.push(round3(clampNum((lm[i].y - wrist.y) / scale, -3, 3)));
      }
      var wx = mirrored ? 1 - wrist.x : wrist.x;
      /* Wrist position is weighted heavily (x3.2): where the hand is
         and how it travels is most of what makes signs different. */
      vector.push(round3(clampNum((wx - 0.5) * 3.2, -2, 2)));
      vector.push(round3(clampNum((wrist.y - 0.55) * 3.2, -2, 2)));
      vector.push(1);
    }
    return { vector: vector, hands: valid.length, present: [!!valid[0], !!valid[1]] };
  }

  function frameVector(frame) {
    if (Array.isArray(frame)) return frame;
    if (frame && Array.isArray(frame.vector)) return frame.vector;
    return null;
  }

  /* RMS distance between two normalised frames. Presence flags are
     part of the vector, so a missing second hand is penalised but
     does not make matching impossible. */
  function teachFrameDistance(a, b) {
    var va = frameVector(a), vb = frameVector(b);
    if (!va || !vb || va.length !== vb.length || !va.length) return Infinity;
    /* Shape (84 landmark dims) and location (wrist dims 42,43,87,88)
       are scored separately: plain RMS over all 90 dims would dilute
       hand position/movement to almost nothing. */
    var shapeSum = 0, shapeCount = 0, locSum = 0, locCount = 0, presencePenalty = 0;
    for (var i = 0; i < va.length; i++) {
      var d = va[i] - vb[i];
      if (i === 42 || i === 43 || i === 87 || i === 88) { locSum += d * d; locCount++; }
      else if (i === 44 || i === 89) { if (va[i] !== vb[i]) presencePenalty += 0.3; }
      else { shapeSum += d * d; shapeCount++; }
    }
    var shape = Math.sqrt(shapeSum / Math.max(1, shapeCount));
    var loc = Math.sqrt(locSum / Math.max(1, locCount));
    return Math.sqrt(shape * shape + Math.pow(loc * 0.55, 2) + presencePenalty * presencePenalty);
  }
  /* Net wrist travel start->end: distinguishes up vs down vs static
     even when individual frames look similar. */
  function teachDisplacement(frames) {
    var list = resampleSequence(frames, TEACH_FRAME_COUNT);
    if (list.length < 2) return [0, 0, 0, 0];
    var first = list[0], last = list[list.length - 1];
    return [42, 43, 87, 88].map(function (i) { return last[i] - first[i]; });
  }

  /* Resample a sequence of frames to a fixed count by interpolation,
     so fast and slow signings of the same sign line up. */
  function resampleSequence(frames, count) {
    var list = (Array.isArray(frames) ? frames : []).map(frameVector).filter(Boolean);
    var n = typeof count === "number" && count > 0 ? Math.floor(count) : TEACH_FRAME_COUNT;
    if (!list.length) return [];
    if (list.length === 1) {
      return Array.from({ length: n }, function () { return list[0].slice(); });
    }
    var out = [];
    for (var i = 0; i < n; i++) {
      var pos = i * (list.length - 1) / (n - 1);
      var lo = Math.floor(pos), hi = Math.min(list.length - 1, lo + 1);
      var frac = pos - lo;
      var frame = [];
      for (var j = 0; j < list[lo].length; j++) {
        frame.push(round3(list[lo][j] * (1 - frac) + list[hi][j] * frac));
      }
      out.push(frame);
    }
    return out;
  }

  /* DTW distance between two signing sequences, normalised per frame.
     Warping absorbs timing differences inside the sign. */
  function teachSequenceDistance(a, b) {
    var sa = resampleSequence(a, TEACH_FRAME_COUNT);
    var sb = resampleSequence(b, TEACH_FRAME_COUNT);
    if (!sa.length || !sb.length) return Infinity;
    var n = sa.length, m = sb.length;
    var prev = new Array(m + 1).fill(Infinity);
    var curr = new Array(m + 1).fill(Infinity);
    prev[0] = 0;
    /* Sakoe band: without it DTW can warp a reversed sign into a
       match; direction of movement must matter. */
    for (var i = 1; i <= n; i++) {
      curr.fill(Infinity);
      for (var j = Math.max(1, i - 3); j <= Math.min(m, i + 3); j++) {
        var cost = teachFrameDistance(sa[i - 1], sb[j - 1]);
        curr[j] = cost + Math.min(prev[j], curr[j - 1], prev[j - 1]);
      }
      var tmp = prev; prev = curr; curr = tmp;
    }
    var dtw = prev[m] / Math.max(n, m);
    var da = teachDisplacement(sa), db = teachDisplacement(sb);
    var dispSum = 0;
    for (var k = 0; k < da.length; k++) dispSum += Math.pow(da[k] - db[k], 2);
    var dispPenalty = Math.sqrt(dispSum / da.length) * 0.35;
    /* Total wrist travel: a static hand must not match a moving sign
       just because the sign passes through that position. */
    function pathLength(list) {
      var total = 0;
      for (var i = 1; i < list.length; i++) {
        total += Math.sqrt(Math.pow(list[i][42] - list[i - 1][42], 2) +
          Math.pow(list[i][43] - list[i - 1][43], 2) +
          Math.pow(list[i][87] - list[i - 1][87], 2) +
          Math.pow(list[i][88] - list[i - 1][88], 2));
      }
      return total;
    }
    var pathPenalty = Math.abs(pathLength(sa) - pathLength(sb)) * 0.25;
    return Math.sqrt(dtw * dtw + dispPenalty * dispPenalty + pathPenalty * pathPenalty);
  }

  function teachConfidence(distance) {
    if (typeof distance !== "number" || !isFinite(distance) || distance < 0) return 0;
    return 1 / (1 + Math.pow(distance / 0.28, 2));
  }

  /* Template store logic (pure): a template is one recorded sample of
     one sign: {id, signId, he, en, handCount, createdAt, frames}. */
  function sanitizeTemplate(input) {
    if (!input || typeof input !== "object") return null;
    var signId = cleanText(input.signId, 40);
    if (!signId || !Array.isArray(input.frames) || input.frames.length < 4) return null;
    var frames = resampleSequence(input.frames, TEACH_FRAME_COUNT);
    if (!frames.length || frames[0].length !== TEACH_VECTOR_SIZE) return null;
    return {
      id: cleanText(input.id, 60) || (signId + "-" + (input.createdAt || 0)),
      signId: signId,
      he: cleanText(input.he, 60),
      en: cleanText(input.en, 60),
      handCount: input.handCount === 2 ? 2 : 1,
      createdAt: typeof input.createdAt === "number" && isFinite(input.createdAt) ? input.createdAt : 0,
      frames: frames
    };
  }
  function sanitizeTemplates(input) {
    if (!Array.isArray(input)) return [];
    var out = [], seen = {};
    input.forEach(function (raw) {
      var tpl = sanitizeTemplate(raw);
      if (!tpl || seen[tpl.id]) return;
      seen[tpl.id] = true;
      out.push(tpl);
    });
    return out.slice(0, TEACH_MAX_TEMPLATES);
  }
  function addTemplate(templates, template) {
    var list = sanitizeTemplates(templates);
    var tpl = sanitizeTemplate(template);
    if (!tpl) return list;
    list = list.filter(function (x) { return x.id !== tpl.id; });
    list.push(tpl);
    var same = list.filter(function (x) { return x.signId === tpl.signId; });
    if (same.length > TEACH_MAX_PER_SIGN) {
      var drop = same.slice(0, same.length - TEACH_MAX_PER_SIGN).map(function (x) { return x.id; });
      list = list.filter(function (x) { return drop.indexOf(x.id) < 0; });
    }
    return list.slice(-TEACH_MAX_TEMPLATES);
  }
  function removeTemplatesForSign(templates, signId) {
    return sanitizeTemplates(templates).filter(function (x) { return x.signId !== signId; });
  }
  function trainedSignSummary(templates) {
    var bySign = {};
    sanitizeTemplates(templates).forEach(function (tpl) {
      if (!bySign[tpl.signId]) {
        bySign[tpl.signId] = { signId: tpl.signId, he: tpl.he, en: tpl.en, samples: 0, handCount: tpl.handCount };
      }
      bySign[tpl.signId].samples++;
      if (tpl.handCount === 2) bySign[tpl.signId].handCount = 2;
    });
    return Object.keys(bySign).map(function (k) { return bySign[k]; })
      .sort(function (a, b) { return a.he.localeCompare(b.he); });
  }

  /* Match a live sequence against all templates. Returns top-3 sign
     candidates with distance/confidence, whether the best is accepted
     (close enough AND clearly ahead of the runner-up), and whether it
     is in the "not sure" band instead of a guess. */
  function matchTemplates(frames, templates, options) {
    var threshold = options && typeof options.threshold === "number" ? options.threshold : TEACH_MATCH_THRESHOLD;
    var list = sanitizeTemplates(templates);
    if (!Array.isArray(frames) || frames.length < 6 || !list.length) {
      return { candidates: [], best: null, accepted: false, unsure: false };
    }
    var bySign = {};
    list.forEach(function (tpl) {
      var d = teachSequenceDistance(frames, tpl.frames);
      if (!isFinite(d)) return;
      var cur = bySign[tpl.signId];
      if (!cur || d < cur.distance) {
        bySign[tpl.signId] = {
          signId: tpl.signId, he: tpl.he, en: tpl.en,
          distance: d, confidence: teachConfidence(d), handCount: tpl.handCount
        };
      }
    });
    var candidates = Object.keys(bySign).map(function (k) { return bySign[k]; })
      .sort(function (a, b) { return a.distance - b.distance; }).slice(0, 3);
    var best = candidates[0] || null;
    var second = candidates[1] || null;
    var margin = second ? second.distance - best.distance : Infinity;
    var accepted = !!best && best.distance <= threshold && (margin >= 0.035 || best.distance <= 0.17);
    var unsure = !!best && !accepted && best.distance <= TEACH_UNSURE_THRESHOLD;
    return { candidates: candidates, best: best, accepted: accepted, unsure: unsure, margin: margin };
  }

  /* Teach-sample quality: fraction of captured frames that actually
     contained a hand. Below 0.6 the sample is rejected, not stored. */
  function teachSampleQuality(framesWithHands, totalFrames) {
    if (typeof totalFrames !== "number" || totalFrames <= 0) return 0;
    var good = typeof framesWithHands === "number" && framesWithHands > 0 ? framesWithHands : 0;
    return Math.min(1, good / totalFrames);
  }
  function teachFlowNext(state, event) {
    var s = state && typeof state === "object" ? state : {};
    var phase = s.phase || "idle";
    var samples = typeof s.samples === "number" ? s.samples : 0;
    if (event === "select") return { phase: "selected", samples: samples };
    if (event === "record" && (phase === "selected" || phase === "saved" || phase === "rejected")) {
      return { phase: "countdown", samples: samples };
    }
    if (event === "countdown-done" && phase === "countdown") return { phase: "capturing", samples: samples };
    if (event === "capture-good" && phase === "capturing") return { phase: "saved", samples: samples + 1 };
    if (event === "capture-bad" && phase === "capturing") return { phase: "rejected", samples: samples };
    if (event === "cancel") return { phase: s.signId ? "selected" : "idle", samples: samples };
    return { phase: phase, samples: samples };
  }

  /* ---------- signing avatar (v1.4): speech/text -> ISL signs ----------
     The opposite direction: a hearing person talks or types, the avatar
     performs the sentence sign by sign. Vocabulary is the verified
     ISL signs in signs.js (ISL-LEX, University of Haifa). Words with no
     known sign are reported honestly as unknown — never invented.
     Pronouns and small grammar words are skipped, as sign languages
     drop them. Avatar poses are derived from each sign's ISL-LEX
     phonology summary (hands, handshape, location, movement): a
     stylised approximation for learning, not a replacement for the
     reference video or a deaf signer. */

  var AVATAR_SKIP = {};
  ("אני אתה את הוא היא אנחנו הם הן לי לך לו לה לנו להם שלי שלך שלו שלה אותי אותך אותו אותה " +
   "זה זאת אלה של על אל עם גם רבה מאוד " +
   "i you he she we they me him her us them my your his our the a an is are am to of and")
    .split(/\s+/).forEach(function (w) { if (w) AVATAR_SKIP[w] = true; });

  /* Common inflections/variants mapped to the dictionary form of a sign.
     Only forms of the same word — never a different meaning. */
  var AVATAR_ALIASES = {
    "היי": "שלום", "שלומות": "שלום",
    "תודות": "תודה",
    "מצטער": "סליחה", "מצטערת": "סליחה", "סליחות": "סליחה",
    "נכונה": "נכון", "נכונים": "נכון",
    "מצויין": "מצוין", "מצוינת": "מצוין",
    "עזרה": "לעזור", "עזור": "לעזור", "עזרי": "לעזור", "תעזור": "לעזור",
    "תעזרי": "לעזור", "עוזר": "לעזור", "עוזרת": "לעזור", "עוזרים": "לעזור",
    "אוכל": "לאכול", "אוכלת": "לאכול", "אוכלים": "לאכול", "אכל": "לאכול",
    "שותה": "לשתות", "שותים": "לשתות", "שתה": "לשתות",
    "כואב": "כאב", "כואבת": "כאב", "כאבים": "כאב",
    "רופאה": "רופא", "רופאים": "רופא",
    "רעבה": "רעב", "רעבים": "רעב",
    "צמאה": "צמא", "צמאים": "צמא",
    "אימא": "אמא",
    "חברה": "חבר", "חברים": "חבר", "חברות": "חבר",
    "מורות": "מורה", "מורים": "מורה",
    "סבתות": "סבתא", "משפחות": "משפחה",
    "לומד": "ללמוד", "לומדת": "ללמוד", "לומדים": "ללמוד", "למד": "ללמוד",
    "שואל": "לשאול", "שואלת": "לשאול", "שאלה": "לשאול", "שאלות": "לשאול",
    "כותב": "לכתוב", "כותבת": "לכתוב", "כתב": "לכתוב",
    "קורא": "לקרוא", "קוראת": "לקרוא", "קרא": "לקרוא",
    "מסמן": "לסמן", "מסמנת": "לסמן", "סימן": "לסמן", "סימנים": "לסמן",
    "שמחה": "שמח", "שמחים": "שמח",
    "כועסת": "כועס", "כועסים": "כועס", "כעס": "כועס",
    "אוהב": "לאהוב", "אוהבת": "לאהוב", "אוהבים": "לאהוב", "אהבה": "לאהוב",
    "טובה": "טוב", "טובים": "טוב", "טובות": "טוב",
    "יפהפייה": "יפה", "יפים": "יפה",
    "בתים": "בית", "כיתות": "כיתה",
    "רוצה": "לרצות", "רוצים": "לרצות", "רואה": "לראות", "אומר": "להגיד",
    "מדבר": "לדבר", "שומע": "לשמוע", "ישן": "לישון", "יושב": "לשבת",
    "עומד": "לעמוד", "נותן": "לתת", "לוקח": "לקחת", "קונה": "לקנות",
    "מוכר": "למכור", "פותח": "לפתוח", "סוגר": "לסגור", "חוזר": "לחזור",
    "מוצא": "למצוא", "זוכר": "לזכור", "מבקש": "לבקש", "שונא": "לשנוא",
    "בוכה": "לבכות", "מחייך": "לחייך", "רוקד": "לרקוד", "שר": "לשיר",
    "מצייר": "לצייר", "שוטף": "לשטוף",
    "hi": "hello", "hey": "hello", "thanks": "thank you",
    "mom": "mother", "mum": "mother", "dad": "father",
    "grandma": "grandmother",
    "study": "learn", "studying": "learn", "learning": "learn",
    "eating": "eat", "drinking": "drink", "helping": "help",
    "asking": "ask", "writing": "write", "reading": "read",
    "signing": "sign", "loves": "love", "loving": "love",
    "house": "home", "right": "true", "correct": "true"
  };

  function normalizeToken(word) {
    return String(word || "")
      .replace(/[.,!?;:"'()\[\]{}<>|/\\@#$%^&*_+=~`־–—-]/g, " ")
      .replace(/\s+/g, " ").trim().toLowerCase();
  }

  /* Build lookup: normalised word/phrase -> sign. Hebrew dictionary
     form, English gloss parts ("Sorry / excuse me" -> sorry, excuse me),
     plus aliases resolved to the sign they point at. */
  function avatarVocabulary(signs) {
    var list = Array.isArray(signs) ? signs.filter(function (s) { return s && s.id && s.he && s.en; }) : [];
    var byWord = {};
    list.forEach(function (s) {
      /* Hebrew glosses carry variants: "אוטו/ מכונית", "חיה - בעל חיים".
         Index every variant so the parser matches natural words.
         First sign wins, so the original everyday signs keep priority. */
      String(s.he).split(/[\/-]/).forEach(function (part) {
        var w = normalizeToken(part.replace(/\[[^\]]*\]/g, " "));
        if (w && !byWord[w]) byWord[w] = s;
      });
      String(s.en).split("/").forEach(function (part) {
        var w = normalizeToken(part.replace(/\([^)]*\)/g, " "));
        if (w && !byWord[w]) byWord[w] = s;
      });
    });
    Object.keys(AVATAR_ALIASES).forEach(function (alias) {
      var target = byWord[normalizeToken(AVATAR_ALIASES[alias])];
      if (target && !byWord[normalizeToken(alias)]) byWord[normalizeToken(alias)] = target;
    });
    return byWord;
  }

  /* Parse a sentence into sign tokens. Longest phrase wins first
     ("thank you", "excuse me", "i love you" via love after skipping i),
     then single words, then skip-words, else unknown. Returns tokens
     in order plus coverage over the words that needed a sign. */
  function parseAvatarSentence(text, signs) {
    var clean = cleanText(text, 300);
    var byWord = avatarVocabulary(signs);
    var words = clean ? clean.split(/\s+/) : [];
    var tokens = [];
    var i = 0;
    while (i < words.length) {
      var matched = null, used = 0;
      for (var len = Math.min(3, words.length - i); len >= 1; len--) {
        var phrase = normalizeToken(words.slice(i, i + len).join(" "));
        if (phrase && byWord[phrase]) { matched = byWord[phrase]; used = len; break; }
      }
      if (matched) {
        tokens.push({ word: words.slice(i, i + used).join(" "), status: "sign", signId: matched.id, sign: matched });
        i += used;
        continue;
      }
      var raw = words[i];
      var norm = normalizeToken(raw);
      /* Hebrew prefixes stick to the word: המכונית, בבית, לכלב.
         If the bare word is unknown, try dropping one prefix letter. */
      if (norm && !AVATAR_SKIP[norm] && norm.length > 2 &&
          "הבלמושכ".indexOf(norm.charAt(0)) >= 0 && byWord[norm.slice(1)]) {
        var bare = byWord[norm.slice(1)];
        tokens.push({ word: raw, status: "sign", signId: bare.id, sign: bare });
        i += 1;
        continue;
      }
      if (!norm || AVATAR_SKIP[norm]) tokens.push({ word: raw, status: "skip", signId: null, sign: null });
      else tokens.push({ word: raw, status: "unknown", signId: null, sign: null });
      i += 1;
    }
    var needed = tokens.filter(function (t) { return t.status !== "skip"; }).length;
    var matchedCount = tokens.filter(function (t) { return t.status === "sign"; }).length;
    return {
      text: clean,
      tokens: tokens,
      sequence: tokens.filter(function (t) { return t.status !== "skip"; }),
      matched: matchedCount,
      total: needed,
      coverage: needed ? matchedCount / needed : 0
    };
  }

  /* Avatar pose from a sign's phonology summary (descEn). Coordinates
     are in a 300x340 stage: head centre (150,80), shoulders y=152.
     The dominant hand is on the viewer's left, as when facing a signer.
     Unknown/thin data falls back to a neutral pose — no fake precision. */
  var AVATAR_LOCATIONS = {
    forehead: { x: 116, y: 54 }, face: { x: 102, y: 80 },
    cheek: { x: 104, y: 90 }, mouth: { x: 122, y: 102 },
    chin: { x: 122, y: 114 }, neck: { x: 124, y: 134 },
    chest: { x: 120, y: 186 }, stomach: { x: 120, y: 228 },
    wrist: { x: 150, y: 208 }, palm: { x: 150, y: 202 },
    neutral: { x: 110, y: 206 }
  };
  var AVATAR_IDLE = { left: { x: 88, y: 252 }, right: { x: 212, y: 252 }, handshape: "relaxed" };

  function poseForSign(sign) {
    var desc = sign && typeof sign.descEn === "string" ? sign.descEn.toLowerCase() : "";
    var twoHands = desc.indexOf("two hands") === 0 || desc.indexOf("two hands") >= 0;
    var location = "neutral";
    if (/forehead|over the head|on top of the head/.test(desc)) location = "forehead";
    else if (/cheek/.test(desc)) location = "cheek";
    else if (/side of the face|near the nose|near the eye|under the eye|near the ear|eyebrows/.test(desc)) location = "face";
    else if (/under the mouth/.test(desc)) location = "chin";
    else if (/mouth/.test(desc)) location = "mouth";
    else if (/\bchin\b|under the face/.test(desc)) location = "chin";
    else if (/neck/.test(desc)) location = "neck";
    else if (/face/.test(desc)) location = "face";
    else if (/chest|armpit|over the shoulder/.test(desc)) location = "chest";
    else if (/stomach|pelvis|on the leg|buttock/.test(desc)) location = "stomach";
    else if (/wrist|forearm|elbow|upper arm/.test(desc)) location = "wrist";
    else if (/other hand|grasp/.test(desc)) location = "palm";

    var handshape = "open";
    if (/fingertips touching/.test(desc)) handshape = "pinch";
    else if (/thumb and index touching/.test(desc)) handshape = "ok";
    else if (/thumb and pinky/.test(desc)) handshape = "thumb-pinky";
    else if (/two fingers up in a v/.test(desc)) handshape = "v";
    else if (/c-shaped/.test(desc)) handshape = "c";
    else if (/claw|bent fingers/.test(desc)) handshape = "claw";
    else if (/fist with thumb out/.test(desc)) handshape = "thumb-fist";
    else if (/fist/.test(desc)) handshape = "fist";
    else if (/three fingers|four fingers/.test(desc)) handshape = "spread";
    else if (/two fingers together|two fingers crossed/.test(desc)) handshape = "v";
    else if (/l shape|pinky finger/.test(desc)) handshape = "index";
    else if (/fingertips opening/.test(desc)) handshape = "pinch";
    else if (/index finger pointing/.test(desc)) handshape = "index";
    else if (/fingers spread/.test(desc)) handshape = "spread";
    else if (/fingers together/.test(desc)) handshape = "flat";

    var movement = "hold";
    if (/circular|in a circle/.test(desc)) movement = "circle";
    else if (/arc movement/.test(desc)) movement = "arc";
    else if (/wiggle/.test(desc)) movement = "wiggle";
    else if (/grasp/.test(desc)) movement = "grasp";
    else if (/hand closes/.test(desc)) movement = "close";
    else if (/moves forward|away from the body/.test(desc)) movement = "forward";
    else if (/towards the body/.test(desc)) movement = "toward";
    else if (/moves upwards|moves up/.test(desc)) movement = "up";
    else if (/moves downwards|moves down/.test(desc)) movement = "down";
    else if (/across to the other side|moves to the side/.test(desc)) movement = "side";

    var base = AVATAR_LOCATIONS[location];
    var left, right;
    if (twoHands) {
      var spread = (location === "chest" || location === "stomach") ? 36 : 32;
      left = { x: 150 - spread, y: base.y };
      right = { x: 150 + spread, y: base.y };
      if (location === "palm" || location === "wrist") {
        left = { x: 128, y: base.y + 14 };
        right = { x: 168, y: base.y - 12 };
      }
    } else {
      left = { x: base.x, y: base.y };
      right = { x: AVATAR_IDLE.right.x, y: AVATAR_IDLE.right.y };
    }
    return {
      hands: twoHands ? 2 : 1,
      location: location,
      handshape: handshape,
      movement: movement,
      repeat: /repeat/.test(desc),
      left: left, right: right
    };
  }

  /* Keyframes for one sign: start at the pose, move per movement type,
     settle back. Pure coordinates so tests can verify the motion. */
  function avatarKeyframes(sign) {
    var pose = poseForSign(sign);
    function shift(p, dx, dy) { return { x: p.x + dx, y: p.y + dy }; }
    function frame(l, r) { return { left: l, right: r, handshape: pose.handshape }; }
    var L = pose.left, R = pose.right;
    var frames;
    switch (pose.movement) {
      case "forward": /* toward the viewer: hands drop slightly + grow via scale hint */
        frames = [frame(L, R), frame(shift(L, -4, 16), pose.hands === 2 ? shift(R, 4, 16) : R), frame(L, R)];
        break;
      case "toward":
        frames = [frame(shift(L, -4, 16), pose.hands === 2 ? shift(R, 4, 16) : R), frame(L, R), frame(L, R)];
        break;
      case "up":
        frames = [frame(shift(L, 0, 22), pose.hands === 2 ? shift(R, 0, 22) : R), frame(shift(L, 0, -10), pose.hands === 2 ? shift(R, 0, -10) : R), frame(L, R)];
        break;
      case "down":
        frames = [frame(shift(L, 0, -18), pose.hands === 2 ? shift(R, 0, -18) : R), frame(shift(L, 0, 14), pose.hands === 2 ? shift(R, 0, 14) : R), frame(L, R)];
        break;
      case "side":
        frames = [frame(shift(L, -20, 0), pose.hands === 2 ? shift(R, -20, 0) : R),
                  frame(shift(L, 22, 0), pose.hands === 2 ? shift(R, 22, 0) : R),
                  frame(shift(L, -20, 0), pose.hands === 2 ? shift(R, -20, 0) : R)];
        break;
      case "circle":
        frames = [frame(shift(L, 0, -14), pose.hands === 2 ? shift(R, 0, -14) : R),
                  frame(shift(L, 16, 4), pose.hands === 2 ? shift(R, -16, 4) : R),
                  frame(shift(L, 0, 16), pose.hands === 2 ? shift(R, 0, 16) : R),
                  frame(shift(L, -16, 4), pose.hands === 2 ? shift(R, 16, 4) : R),
                  frame(shift(L, 0, -14), pose.hands === 2 ? shift(R, 0, -14) : R)];
        break;
      case "arc":
        frames = [frame(shift(L, -18, 12), pose.hands === 2 ? shift(R, 18, 12) : R),
                  frame(shift(L, 0, -16), pose.hands === 2 ? shift(R, 0, -16) : R),
                  frame(shift(L, 18, 12), pose.hands === 2 ? shift(R, -18, 12) : R)];
        break;
      case "wiggle":
        frames = [frame(shift(L, -8, 0), pose.hands === 2 ? shift(R, 8, 0) : R),
                  frame(shift(L, 8, 0), pose.hands === 2 ? shift(R, -8, 0) : R),
                  frame(shift(L, -8, 0), pose.hands === 2 ? shift(R, 8, 0) : R),
                  frame(L, R)];
        break;
      case "grasp":
        frames = [frame(shift(L, -14, 0), shift(R, 14, 0)), frame(L, R),
                  frame(shift(L, -14, 0), shift(R, 14, 0)), frame(L, R)];
        break;
      case "close":
        frames = [frame(L, R), frame(shift(L, 0, 10), R), frame(shift(L, 0, 18), R)];
        break;
      default: /* hold: small settle so the sign reads as performed */
        frames = [frame(shift(L, 0, 8), pose.hands === 2 ? shift(R, 0, 8) : R), frame(L, R), frame(L, R)];
    }
    if (pose.repeat) frames = frames.concat(frames.slice(1));
    return { pose: pose, frames: frames };
  }

  /* Sequence stepping for the player controls. */
  function avatarStep(index, delta, length) {
    var n = typeof length === "number" && length > 0 ? Math.floor(length) : 0;
    if (!n) return -1;
    var i = typeof index === "number" && isFinite(index) ? Math.floor(index) : 0;
    var d = typeof delta === "number" && isFinite(delta) ? Math.floor(delta) : 0;
    return Math.max(0, Math.min(n - 1, i + d));
  }

  var core = {
    VERSION: VERSION,
    MAX_TEXT: MAX_TEXT,
    MAX_CLIP_SECONDS: MAX_CLIP_SECONDS,
    MOTION_THRESHOLD: MOTION_THRESHOLD,
    cleanText: cleanText,
    validateData: validateData,
    phrasesForCategory: phrasesForCategory,
    validateSigns: validateSigns,
    signsForCategory: signsForCategory,
    searchSigns: searchSigns,
    buildSignQuiz: buildSignQuiz,
    sanitizePractice: sanitizePractice,
    applyPracticeAnswer: applyPracticeAnswer,
    addMessage: addMessage,
    clearConversation: clearConversation,
    addCustomPhrase: addCustomPhrase,
    removeCustomPhrase: removeCustomPhrase,
    sanitizeEmergency: sanitizeEmergency,
    emergencyLines: emergencyLines,
    clampCaptionSize: clampCaptionSize,
    speechLangFor: speechLangFor,
    clampClipSeconds: clampClipSeconds,
    cameraErrorKind: cameraErrorKind,
    nextFacingMode: nextFacingMode,
    pickRecorderMimeType: pickRecorderMimeType,
    fileExtensionForMime: fileExtensionForMime,
    snapshotDimensions: snapshotDimensions,
    formatClipTime: formatClipTime,
    motionLevel: motionLevel,
    changedPixelRatio: changedPixelRatio,
    motionTriggered: motionTriggered,
    GESTURES: GESTURES,
    GESTURE_SCORE_THRESHOLD: GESTURE_SCORE_THRESHOLD,
    GESTURE_HOLD_MS: GESTURE_HOLD_MS,
    gestureInfo: gestureInfo,
    pickGesture: pickGesture,
    nextGestureState: nextGestureState,
    addGestureMessage: addGestureMessage,
    gestureConfidencePercent: gestureConfidencePercent,
    fingerStates: fingerStates,
    classifyHandshape: classifyHandshape,
    TEACH_FRAME_COUNT: TEACH_FRAME_COUNT,
    TEACH_VECTOR_SIZE: TEACH_VECTOR_SIZE,
    TEACH_MATCH_THRESHOLD: TEACH_MATCH_THRESHOLD,
    normalizeHandFrame: normalizeHandFrame,
    teachFrameDistance: teachFrameDistance,
    resampleSequence: resampleSequence,
    teachSequenceDistance: teachSequenceDistance,
    teachConfidence: teachConfidence,
    sanitizeTemplate: sanitizeTemplate,
    sanitizeTemplates: sanitizeTemplates,
    addTemplate: addTemplate,
    removeTemplatesForSign: removeTemplatesForSign,
    trainedSignSummary: trainedSignSummary,
    matchTemplates: matchTemplates,
    teachSampleQuality: teachSampleQuality,
    teachFlowNext: teachFlowNext,
    parseAvatarSentence: parseAvatarSentence,
    avatarVocabulary: avatarVocabulary,
    poseForSign: poseForSign,
    avatarKeyframes: avatarKeyframes,
    avatarStep: avatarStep,
    AVATAR_IDLE: AVATAR_IDLE
  };
  root.SignBridgeCore = core;
  if (typeof module !== "undefined" && module.exports) module.exports = core;
})(typeof window !== "undefined" ? window : globalThis);
