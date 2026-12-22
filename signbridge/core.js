/* SignBridge core logic: pure functions, testable in Node and browser. */
(function (root) {
  "use strict";

  var VERSION = "signbridge-v2.1.0";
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
     real on-device recognition of 11 static hand gestures (MediaPipe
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
      howHe: "אגודל וזרת פרושים, שאר האצבעות סגורות (ניסיוני)", howEn: "Thumb and pinky out, other fingers closed (experimental)" },
    { id: "Point_Left", he: "שמאלה", en: "Left", meaningHe: "שמאלה / שם", meaningEn: "Left / over there", experimental: true,
      howHe: "רק האצבע המורה מצביעה שמאלה (ניסיוני)", howEn: "Only the index finger pointing left (experimental)" },
    { id: "Point_Right", he: "ימינה", en: "Right", meaningHe: "ימינה / שם", meaningEn: "Right / over there", experimental: true,
      howHe: "רק האצבע המורה מצביעה ימינה (ניסיוני)", howEn: "Only the index finger pointing right (experimental)" },
    { id: "Point_Down", he: "למטה", en: "Down", meaningHe: "למטה / כאן", meaningEn: "Down / here", experimental: true,
      howHe: "רק האצבע המורה מצביעה למטה (ניסיוני)", howEn: "Only the index finger pointing down (experimental)" },
    { id: "Letter_L", he: "אות L", en: "Letter L", meaningHe: "צורת L", meaningEn: "L shape", experimental: true,
      howHe: "אגודל ומורה פרושים בזווית, שאר האצבעות סגורות (ניסיוני)", howEn: "Thumb and index out at an angle, other fingers closed (experimental)" },
    { id: "Rock_On", he: "רוק", en: "Rock on", meaningHe: "רוק / מגניב", meaningEn: "Rock on / cool", experimental: true,
      howHe: "מורה וזרת למעלה, אגודל סגור (ניסיוני)", howEn: "Index and pinky up, thumb closed (experimental)" },
    { id: "Letter_C", he: "אות C", en: "Letter C", meaningHe: "צורת C / כוס", meaningEn: "C shape / cup", experimental: true,
      howHe: "האצבעות מעוגלות כמו C, כאילו מחזיקים כוס (ניסיוני)", howEn: "Fingers curved like a C, as if holding a cup (experimental)" },
    { id: "Prayer", he: "בבקשה", en: "Please", meaningHe: "בבקשה / תפילה", meaningEn: "Please / prayer", experimental: true, twoHands: true,
      howHe: "שתי כפות הידיים צמודות, אצבעות למעלה (ניסיוני)", howEn: "Both palms together, fingers up (experimental)" },
    { id: "Heart_Hands", he: "לב", en: "Heart", meaningHe: "לב / אהבה", meaningEn: "Heart / love", experimental: true, twoHands: true,
      howHe: "קצות המורות והאגודלים נוגעים ויוצרים לב (ניסיוני)", howEn: "Index tips and thumb tips touch making a heart (experimental)" }
  ];
  var GESTURE_SCORE_THRESHOLD = 0.55;
  var GESTURE_HOLD_MS = 600;

  function gestureInfo(id) {
    for (var i = 0; i < GESTURES.length; i++) if (GESTURES[i].id === id) return GESTURES[i];
    return typeof DYNAMIC_GESTURES !== "undefined" ? dynamicGestureInfo(id) : null;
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
      /* Grace period: one dropped frame (hand briefly lost) must not
         reset the hold, or real gestures never confirm. Only a loss
         longer than 400ms resets. */
      var lastSeen = typeof prev.lastSeen === "number" ? prev.lastSeen : 0;
      if (prev.candidate && at - lastSeen <= 400) {
        return { state: { candidate: prev.candidate, since: prev.since || at,
          confirmedId: prev.confirmedId || null, lastSeen: lastSeen }, confirmed: false };
      }
      return { state: { candidate: null, since: 0, confirmedId: null, lastSeen: 0 }, confirmed: false };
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
      state: { candidate: candidate, since: since, confirmedId: confirmedId, lastSeen: at },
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
    var pinch = landmarkDist(landmarks[4], landmarks[8]);
    var handSize = landmarkDist(landmarks[0], landmarks[9]) || 1;
    /* OK: thumb tip touches index tip, other three fingers up. */
    if (pinch < handSize * 0.35 && f.middle && f.ring && f.pinky) {
      return { id: "OK_Sign", score: 0.72, experimental: true };
    }
    if (!f.thumb && f.index && f.middle && f.ring && !f.pinky) {
      return { id: "Number_3", score: 0.72, experimental: true };
    }
    if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { id: "Number_4", score: 0.72, experimental: true };
    }
    if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      return { id: "Call_Me", score: 0.72, experimental: true };
    }
    /* Rock on: index + pinky up, thumb closed (ILoveYou has thumb out). */
    if (!f.thumb && f.index && !f.middle && !f.ring && f.pinky) {
      return { id: "Rock_On", score: 0.72, experimental: true };
    }
    /* L shape: thumb + index out and far apart, rest closed. */
    if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky &&
        pinch > handSize * 0.9) {
      return { id: "Letter_L", score: 0.72, experimental: true };
    }
    /* Pointing sideways/down: only index extended, direction from
       wrist to index tip. Pointing up is the canned model. */
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      var dx = landmarks[8].x - landmarks[0].x;
      var dy = landmarks[8].y - landmarks[0].y;
      if (dy > Math.abs(dx) * 1.4) return { id: "Point_Down", score: 0.72, experimental: true };
      if (Math.abs(dx) > Math.abs(dy) * 1.4) {
        return { id: dx < 0 ? "Point_Left" : "Point_Right", score: 0.72, experimental: true };
      }
      return null;
    }
    /* C shape: every finger half-curved (tip neither clearly extended
       nor folded to the palm) and thumb-index gap open like a cup. */
    var curlPairs = [[8,6],[12,10],[16,14],[20,18]];
    var halfCurved = curlPairs.every(function (pr) {
      var ratio = landmarkDist(landmarks[pr[0]], landmarks[0]) /
        Math.max(0.001, landmarkDist(landmarks[pr[1]], landmarks[0]));
      return ratio > 0.82 && ratio < 1.14;
    });
    if (halfCurved && pinch > handSize * 0.55 && pinch < handSize * 1.7) {
      return { id: "Letter_C", score: 0.68, experimental: true };
    }
    return null;
  }

  /* Two-hand static handshapes: prayer palms and heart hands. */
  function classifyTwoHandStatic(hands) {
    if (!Array.isArray(hands) || hands.length < 2) return null;
    var a = hands[0], b = hands[1];
    if (!Array.isArray(a) || a.length < 21 || !Array.isArray(b) || b.length < 21) return null;
    function centre(lm) { return { x: (lm[0].x + lm[9].x) / 2, y: (lm[0].y + lm[9].y) / 2 }; }
    var ca = centre(a), cb = centre(b);
    var d = landmarkDist(ca, cb);
    var fa = fingerStates(a), fb = fingerStates(b);
    var openA = fa ? [fa.index, fa.middle, fa.ring, fa.pinky].filter(Boolean).length : 0;
    var openB = fb ? [fb.index, fb.middle, fb.ring, fb.pinky].filter(Boolean).length : 0;
    /* Heart: index tips touch and thumb tips touch, hands apart. */
    if (d > 0.1 && d < 0.42 &&
        landmarkDist(a[8], b[8]) < 0.09 && landmarkDist(a[4], b[4]) < 0.09) {
      return { id: "Heart_Hands", score: 0.72, experimental: true };
    }
    /* Prayer: palms together (centres close), fingers up, hands open. */
    var tipsUp = a[12].y < a[0].y - 0.08 && b[12].y < b[0].y - 0.08;
    if (d <= 0.17 && openA >= 3 && openB >= 3 && tipsUp) {
      return { id: "Prayer", score: 0.72, experimental: true };
    }
    return null;
  }

  /* Framing feedback from landmarks + sampled frame brightness
     (0..1, or null when unknown). Returns a stable key the UI maps
     to Hebrew/English text, so failures are explained, not silent. */
  function framingFeedback(hands, brightness) {
    var list = (Array.isArray(hands) ? hands : []).filter(function (h) {
      return Array.isArray(h) && h.length >= 21;
    });
    if (typeof brightness === "number" && isFinite(brightness) && brightness < 0.16) return "dark";
    if (!list.length) return "no-hands";
    var sizes = list.map(function (lm) { return landmarkDist(lm[0], lm[9]); });
    var maxSize = Math.max.apply(null, sizes);
    if (maxSize > 0.3) return "too-close";
    var edge = list.some(function (lm) {
      return lm.some(function (pt) {
        return pt && (pt.x < 0.02 || pt.x > 0.98 || pt.y < 0.02 || pt.y > 0.98);
      });
    });
    if (edge) return "edge";
    if (maxSize < 0.065) return "too-far";
    return "good";
  }

  /* Keep hand identity stable between frames: MediaPipe order can
     swap, which used to corrupt motion trajectories. Match each new
     hand to the nearest previous slot centre. */
  function assignHandSlots(prevCentres, hands) {
    var list = (Array.isArray(hands) ? hands : []).filter(function (h) {
      return Array.isArray(h) && h.length >= 21;
    }).slice(0, 2);
    if (list.length < 2 || !Array.isArray(prevCentres) || prevCentres.length < 2 ||
        !prevCentres[0] || !prevCentres[1]) return list;
    function centre(lm) { return { x: (lm[0].x + lm[9].x) / 2, y: (lm[0].y + lm[9].y) / 2 }; }
    var c0 = centre(list[0]), c1 = centre(list[1]);
    var straight = landmarkDist(c0, prevCentres[0]) + landmarkDist(c1, prevCentres[1]);
    var swapped = landmarkDist(c1, prevCentres[0]) + landmarkDist(c0, prevCentres[1]);
    return swapped < straight ? [list[1], list[0]] : list;
  }

  /* Exponential landmark smoothing: kills jitter without lagging
     real movement much (alpha = weight of the new frame). */
  function smoothHandLandmarks(prev, curr, alpha) {
    if (!Array.isArray(curr)) return curr;
    if (!Array.isArray(prev) || prev.length !== curr.length) return curr;
    var a = typeof alpha === "number" && alpha > 0 && alpha <= 1 ? alpha : 0.6;
    return curr.map(function (pt, i) {
      var p = prev[i];
      if (!p || !pt || !isFinite(p.x) || !isFinite(pt.x)) return pt;
      return { x: p.x + (pt.x - p.x) * a, y: p.y + (pt.y - p.y) * a,
               z: isFinite(pt.z) ? pt.z : 0 };
    });
  }

  function gestureConfidencePercent(score) {
    var n = typeof score === "number" && isFinite(score) ? score : 0;
    return Math.max(0, Math.min(100, Math.round(n * 100)));
  }




  /* ---------- dynamic motion gestures (v1.8) ----------
     Real signs move, often with both hands. These 12 built-in motion
     gestures are recognised from hand-landmark TRAJECTORIES over a
     0.8-2.4s window: wrist/hand-centre paths, hand-to-hand distance,
     spread, apparent hand size (depth proxy) and direction reversals.
     Every detector is a trajectory rule with amplitude thresholds in
     frame units; static hands, one hand where two are required, or
     movement in the wrong pattern returns null. These are basic
     motion gestures, not ISL signs: full automatic ISL recognition
     still needs a trained model, and any of the 962 library signs can
     be taught to the camera instead. */
  var DYNAMIC_GESTURES = [
    { id: "Motion_Clap", he: "מחיאת כפיים", en: "Clap", meaningHe: "מחיאת כפיים / כל הכבוד", meaningEn: "Clap / well done", dynamic: true, twoHands: true,
      howHe: "שתי ידיים נפגשות ונפרדות, פעמיים לפחות", howEn: "Both hands meet and part, at least twice" },
    { id: "Motion_Wave", he: "שלום בנפנוף", en: "Wave hello", meaningHe: "שלום (נפנוף)", meaningEn: "Hello (wave)", dynamic: true, twoHands: false,
      howHe: "יד אחת פתוחה מתנועעת מצד לצד", howEn: "One open hand waves side to side" },
    { id: "Motion_Come", he: "בוא", en: "Come here", meaningHe: "בוא הנה", meaningEn: "Come here", dynamic: true, twoHands: false,
      howHe: "יד מושטת קדימה ונמשכת אל הגוף, שוב ושוב", howEn: "Hand reaches out and pulls toward the body, repeatedly" },
    { id: "Motion_StopPush", he: "עצור", en: "Stop", meaningHe: "עצור", meaningEn: "Stop", dynamic: true, twoHands: true,
      howHe: "שתי כפות ידיים פתוחות דוחפות קדימה", howEn: "Both open palms push forward" },
    { id: "Motion_HandsUp", he: "ידיים למעלה", en: "Hands up", meaningHe: "ידיים למעלה", meaningEn: "Hands up", dynamic: true, twoHands: true,
      howHe: "שתי הידיים עולות מעל הראש", howEn: "Both hands rise above the head" },
    { id: "Motion_HandsDown", he: "ידיים למטה", en: "Hands down", meaningHe: "ידיים למטה / הירגע", meaningEn: "Hands down / calm down", dynamic: true, twoHands: true,
      howHe: "שתי הידיים יורדות למטה", howEn: "Both hands lower down" },
    { id: "Motion_YesBob", he: "כן", en: "Yes", meaningHe: "כן (הנהון ידיים)", meaningEn: "Yes (hands bobbing)", dynamic: true, twoHands: true,
      howHe: "שתי הידיים עולות ויורדות יחד, כמו הנהון", howEn: "Both hands bob up and down together, like nodding" },
    { id: "Motion_NoShake", he: "לא", en: "No", meaningHe: "לא (ניעור ידיים)", meaningEn: "No (hands shaking)", dynamic: true, twoHands: true,
      howHe: "שתי הידיים מתנועעות מצד לצד יחד", howEn: "Both hands shake side to side together" },
    { id: "Motion_Hug", he: "חיבוק", en: "Hug", meaningHe: "חיבוק", meaningEn: "Hug", dynamic: true, twoHands: true,
      howHe: "הידיים נפתחות לצדדים ונסגרות לחיבוק על החזה", howEn: "Arms open wide and close into a hug on the chest" },
    { id: "Motion_Big", he: "גדול", en: "Big", meaningHe: "גדול", meaningEn: "Big", dynamic: true, twoHands: true,
      howHe: "הידיים מתרחקות זו מזו, רחב", howEn: "Hands move far apart, wide" },
    { id: "Motion_Small", he: "קטן", en: "Small", meaningHe: "קטן", meaningEn: "Small", dynamic: true, twoHands: true,
      howHe: "הידיים מתקרבות זו לזו, קרוב", howEn: "Hands move close together" },
    { id: "Motion_Circle", he: "סיבוב", en: "Circle", meaningHe: "סיבוב / עוד פעם", meaningEn: "Circle / again", dynamic: true, twoHands: true,
      howHe: "הידיים מסתובבות זו סביב זו", howEn: "Hands circle around each other" },
    { id: "Motion_ThankYou", he: "תודה", en: "Thank you", meaningHe: "תודה", meaningEn: "Thank you", dynamic: true, twoHands: false,
      howHe: "יד פתוחה מהסנטר קדימה ולמטה, כמו שולחים נשיקה", howEn: "Open hand from the chin forward and down" },
    { id: "Motion_Eat", he: "לאכול", en: "Eat", meaningHe: "לאכול / רעב", meaningEn: "Eat / hungry", dynamic: true, twoHands: false,
      howHe: "קצות האצבעות צמודות ונוגעות בפה שוב ושוב", howEn: "Fingertips together tapping the mouth repeatedly" },
    { id: "Motion_Drink", he: "לשתות", en: "Drink", meaningHe: "לשתות / צמא", meaningEn: "Drink / thirsty", dynamic: true, twoHands: false,
      howHe: "אגרוף עם אגודל למעלה מתרומם לפה ומטה כמו כוס", howEn: "Fist with thumb up lifts to the mouth and tilts like a cup" },
    { id: "Motion_Sleep", he: "לישון", en: "Sleep", meaningHe: "לישון / עייף", meaningEn: "Sleep / tired", dynamic: true, twoHands: true,
      howHe: "כפות הידיים צמודות ועוברות לצד הראש", howEn: "Palms together moving to the side of the head" },
    { id: "Motion_Book", he: "ספר", en: "Book", meaningHe: "ספר / לקרוא", meaningEn: "Book / read", dynamic: true, twoHands: true,
      howHe: "הידיים צמודות ונפתחות כמו ספר", howEn: "Hands together then open like a book" },
    { id: "Motion_Help", he: "לעזור", en: "Help", meaningHe: "לעזור / עזרה", meaningEn: "Help", dynamic: true, twoHands: true,
      howHe: "אגרוף על כף היד השנייה, ושתי הידיים עולות יחד", howEn: "Fist resting on the other palm, both hands rise together" },
    { id: "Motion_Please", he: "בבקשה", en: "Please", meaningHe: "בבקשה", meaningEn: "Please", dynamic: true, twoHands: false,
      howHe: "יד פתוחה מסתובבת בעיגול על החזה", howEn: "Open hand circling on the chest" },
    { id: "Motion_Go", he: "לך", en: "Go", meaningHe: "לך / ללכת", meaningEn: "Go / go away", dynamic: true, twoHands: false,
      howHe: "יד אחת פתוחה דוחפת קדימה, הרחק מהגוף", howEn: "One open hand pushes forward, away from the body" }
  ];
  var BUILTIN_GESTURE_COUNT = GESTURES.length + DYNAMIC_GESTURES.length;

  function dynamicGestureInfo(id) {
    for (var i = 0; i < DYNAMIC_GESTURES.length; i++) {
      if (DYNAMIC_GESTURES[i].id === id) return DYNAMIC_GESTURES[i];
    }
    return null;
  }

  /* One motion frame from MediaPipe landmarks: hand centres in signer
     space (mirror corrected), openness from finger states, and
     apparent size (wrist->middle knuckle) as a depth proxy: bigger
     means closer to the camera. Hand order is preserved as detected
     so crossing hands (hug, circle) keep their identity. */
  function motionFrame(hands, options) {
    var mirrored = !!(options && options.mirrored);
    var at = options && typeof options.at === "number" && isFinite(options.at) ? options.at : 0;
    var out = [];
    if (Array.isArray(hands)) {
      hands.slice(0, 2).forEach(function (lm) {
        if (!Array.isArray(lm) || lm.length < 21) return;
        var wrist = lm[0], mid = lm[9];
        if (!wrist || !mid || !isFinite(wrist.x) || !isFinite(wrist.y)) return;
        var cx = (wrist.x + mid.x) / 2, cy = (wrist.y + mid.y) / 2;
        var f = fingerStates(lm);
        var fingers = f ? [f.thumb, f.index, f.middle, f.ring, f.pinky].filter(Boolean).length : 0;
        var size = Math.max(0.01, landmarkDist(wrist, mid));
        out.push({
          x: mirrored ? 1 - cx : cx,
          y: cy,
          open: fingers >= 3,
          fingers: fingers,
          thumb: !!(f && f.thumb),
          pinch: landmarkDist(lm[4], lm[8]) / size,
          size: size
        });
      });
    }
    return { t: at, hands: out };
  }

  function motionSeries(frames) {
    var list = (Array.isArray(frames) ? frames : []).filter(function (f) {
      return f && typeof f.t === "number" && isFinite(f.t) && Array.isArray(f.hands);
    }).slice().sort(function (a, b) { return a.t - b.t; });
    if (!list.length) return list;
    var end = list[list.length - 1].t;
    return list.filter(function (f) { return f.t >= end - 2400; });
  }
  function smoothSeries(values) {
    return values.map(function (v, i) {
      var a = values[Math.max(0, i - 1)], b = v, c = values[Math.min(values.length - 1, i + 1)];
      return (a + b + c) / 3;
    });
  }
  function seriesStats(values) {
    if (!values.length) return null;
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var q = Math.max(1, Math.floor(values.length / 4));
    function avg(part) { return part.reduce(function (s, v) { return s + v; }, 0) / part.length; }
    return {
      min: min, max: max, range: max - min,
      head: avg(values.slice(0, q)), tail: avg(values.slice(values.length - q)),
      mean: avg(values)
    };
  }
  /* Direction reversals with hysteresis: a reversal counts only when
     the series moves at least minAmp back from its extreme, so jitter
     never counts as movement. */
  function countReversals(values, minAmp) {
    if (values.length < 3) return 0;
    var dir = 0, extreme = values[0], count = 0;
    for (var i = 1; i < values.length; i++) {
      var v = values[i];
      if (dir === 0) {
        if (v - extreme >= minAmp) { dir = 1; extreme = v; }
        else if (extreme - v >= minAmp) { dir = -1; extreme = v; }
      } else if (dir === 1) {
        if (v > extreme) extreme = v;
        else if (extreme - v >= minAmp) { count++; dir = -1; extreme = v; }
      } else {
        if (v < extreme) extreme = v;
        else if (v - extreme >= minAmp) { count++; dir = 1; extreme = v; }
      }
    }
    return count;
  }
  /* Recent hand speed (frame units per second): drives the live
     "seeing movement" indicator and static-gesture suppression. */
  function handMotionLevel(frames) {
    var list = motionSeries(frames);
    if (list.length < 2) return 0;
    var end = list[list.length - 1].t;
    var recent = list.filter(function (f) { return f.t >= end - 700; });
    if (recent.length < 2) recent = list.slice(-2);
    var travel = 0, steps = 0;
    for (var i = 1; i < recent.length; i++) {
      var prev = recent[i - 1].hands, curr = recent[i].hands;
      var n = Math.min(prev.length, curr.length);
      for (var h = 0; h < n; h++) {
        travel += Math.sqrt(Math.pow(curr[h].x - prev[h].x, 2) + Math.pow(curr[h].y - prev[h].y, 2));
        steps++;
      }
    }
    var span = Math.max(1, recent[recent.length - 1].t - recent[0].t) / 1000;
    return steps ? (travel / Math.max(1, recent.length - 1)) / span : 0;
  }

  /* Detect a dynamic motion gesture from a trajectory window.
     Returns {id, score, hands} or null. All thresholds are in frame
     units (0..1 across the image), so they scale with distance. */
  function detectMotionGestureWindow(frames) {
    var list = motionSeries(frames);
    if (list.length < 7) return null;
    var span = list[list.length - 1].t - list[0].t;
    if (span < 650) return null;
    var two = list.filter(function (f) { return f.hands.length >= 2; });
    var twoFrac = two.length / list.length;
    var candidates = [];
    function add(id, score, hands) {
      if (score >= 0.55) candidates.push({ id: id, score: Math.min(0.95, score), hands: hands });
    }
    /* Per-slot paths (identity preserved) and symmetric two-hand series. */
    function slotSeries(slot, key) {
      return list.filter(function (f) { return f.hands[slot]; })
        .map(function (f) { return f.hands[slot][key]; });
    }
    var slotFrac = [0, 1].map(function (slot) {
      return list.filter(function (f) { return f.hands[slot]; }).length / list.length;
    });
    var slotX = [smoothSeries(slotSeries(0, "x")), smoothSeries(slotSeries(1, "x"))];
    var slotY = [smoothSeries(slotSeries(0, "y")), smoothSeries(slotSeries(1, "y"))];
    var slotOpenFrac = [0, 1].map(function (slot) {
      var seen = list.filter(function (f) { return f.hands[slot]; });
      if (!seen.length) return 0;
      return seen.filter(function (f) { return f.hands[slot].open; }).length / seen.length;
    });
    var dSeries = [], spreadSeries = [], midXSeries = [], meanYSeries = [], sizeSeries = [];
    list.forEach(function (f) {
      if (f.hands.length >= 2) {
        var a = f.hands[0], b = f.hands[1];
        dSeries.push(Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)));
        spreadSeries.push(Math.abs(a.x - b.x));
        midXSeries.push((a.x + b.x) / 2);
        meanYSeries.push((a.y + b.y) / 2);
        sizeSeries.push((a.size + b.size) / 2);
      } else if (f.hands.length === 1) {
        sizeSeries.push(f.hands[0].size);
      }
    });
    dSeries = smoothSeries(dSeries); spreadSeries = smoothSeries(spreadSeries);
    midXSeries = smoothSeries(midXSeries); meanYSeries = smoothSeries(meanYSeries);
    sizeSeries = smoothSeries(sizeSeries);
    var d = seriesStats(dSeries), spread = seriesStats(spreadSeries);
    var midX = seriesStats(midXSeries), meanY = seriesStats(meanYSeries);
    var size = seriesStats(sizeSeries);
    var bothOpenFrac = two.length ? two.filter(function (f) {
      return f.hands[0].open && f.hands[1].open;
    }).length / two.length : 0;

    if (twoFrac >= 0.6 && d && spread && midX && meanY) {
      /* Clap: hands repeatedly meet (d small) and part (d large). */
      var approaches = 0, wasApart = false;
      dSeries.forEach(function (v) {
        if (v >= 0.27) wasApart = true;
        if (wasApart && v <= 0.18) { approaches++; wasApart = false; }
      });
      if (approaches >= 2 && d.max >= 0.3 && d.min <= 0.18) {
        add("Motion_Clap", 0.72 + Math.min(0.18, (d.range - 0.15) * 0.6) + (approaches > 2 ? 0.05 : 0), 2);
      }
      /* Circle: the hand-to-hand vector rotates around itself. */
      var angleTotal = 0, prevAngle = null;
      list.forEach(function (f) {
        if (f.hands.length < 2) return;
        var ang = Math.atan2(f.hands[1].y - f.hands[0].y, f.hands[1].x - f.hands[0].x);
        if (prevAngle !== null) {
          var diff = ang - prevAngle;
          while (diff > Math.PI) diff -= 2 * Math.PI;
          while (diff < -Math.PI) diff += 2 * Math.PI;
          if (Math.abs(diff) < 1.2) angleTotal += diff;
        }
        prevAngle = ang;
      });
      if (Math.abs(angleTotal) >= 3.4 && d.mean >= 0.14 && d.mean <= 0.55 && d.range <= 0.32) {
        add("Motion_Circle", 0.7 + Math.min(0.2, (Math.abs(angleTotal) - 3.4) * 0.06), 2);
      }
      /* Hug: wide open, then hands close/cross on the chest. */
      var lastTwo = two[two.length - 1];
      var crossed = lastTwo.hands[0].x > lastTwo.hands[1].x + 0.03;
      if (spread.head >= 0.34 && (spread.tail <= 0.2 || crossed) &&
          spread.head - spread.tail >= 0.2 && meanY.tail >= 0.22 && meanY.tail <= 0.78 &&
          approaches < 2) {
        add("Motion_Hug", 0.7 + Math.min(0.18, (spread.head - spread.tail - 0.2) * 0.5) + (crossed ? 0.05 : 0), 2);
      }
      /* Big / small: spread grows or shrinks a lot, once, no clapping. */
      if (spread.tail - spread.head >= 0.28 && spread.tail >= 0.56 && approaches < 2) {
        add("Motion_Big", 0.68 + Math.min(0.2, (spread.tail - spread.head - 0.28) * 0.55), 2);
      }
      if (spread.head - spread.tail >= 0.26 && spread.head >= 0.5 &&
          spread.tail >= 0.19 && spread.tail <= 0.4 && approaches < 2 &&
          countReversals(dSeries, 0.07) <= 1) {
        add("Motion_Small", 0.68 + Math.min(0.2, (spread.head - spread.tail - 0.26) * 0.55), 2);
      }
      /* Hands up / down: both hands travel vertically together. */
      if (meanY.head - meanY.tail >= 0.26 && meanY.tail <= 0.38) {
        add("Motion_HandsUp", 0.7 + Math.min(0.2, (meanY.head - meanY.tail - 0.26) * 0.6), 2);
      }
      if (meanY.tail - meanY.head >= 0.26 && meanY.head <= 0.48 && meanY.tail >= 0.58) {
        add("Motion_HandsDown", 0.7 + Math.min(0.2, (meanY.tail - meanY.head - 0.26) * 0.6), 2);
      }
      /* Yes bob / no shake: together, repeated, other axis quiet. */
      if (meanY.range >= 0.13 && countReversals(meanYSeries, 0.05) >= 2 &&
          midX.range <= 0.17 && d.range <= 0.19) {
        add("Motion_YesBob", 0.68 + Math.min(0.2, (meanY.range - 0.13) * 0.9), 2);
      }
      if (midX.range >= 0.17 && countReversals(midXSeries, 0.06) >= 2 &&
          meanY.range <= 0.18 && d.range <= 0.17) {
        add("Motion_NoShake", 0.68 + Math.min(0.2, (midX.range - 0.17) * 0.9), 2);
      }
      /* Stop push: both open palms grow (toward camera) steadily. */
      if (size && bothOpenFrac >= 0.55 && size.head > 0 &&
          size.tail / size.head >= 1.32 && spread.tail >= 0.22) {
        add("Motion_StopPush", 0.68 + Math.min(0.2, (size.tail / size.head - 1.32) * 0.45), 2);
      }
    }
    /* Wave: one open hand travels side to side repeatedly; the other
       hand, if present, is much quieter (else it is a two-hand shake). */
    [0, 1].forEach(function (slot) {
      if (slotFrac[slot] < 0.6 || slotOpenFrac[slot] < 0.45) return;
      var xs = seriesStats(slotX[slot]), ys = seriesStats(slotY[slot]);
      if (!xs || !ys) return;
      var other = seriesStats(slotX[1 - slot]);
      var otherRange = slotFrac[1 - slot] >= 0.6 && other ? other.range : 0;
      if (xs.range >= 0.2 && countReversals(slotX[slot], 0.07) >= 2 &&
          ys.range <= Math.max(0.16, xs.range * 0.9) && otherRange < xs.range * 0.62) {
        add("Motion_Wave", 0.7 + Math.min(0.2, (xs.range - 0.2) * 0.7), slotFrac[1 - slot] >= 0.6 ? 2 : 1);
      }
    });
    /* Come here: apparent size oscillates as the hand reaches out and
       pulls back toward the body, ending no bigger than it started. */
    if (size && size.min > 0 && size.max / size.min >= 1.42 &&
        countReversals(sizeSeries, size.mean * 0.14) >= 1 &&
        size.tail <= size.head * 1.08 &&
        !(twoFrac >= 0.7 && bothOpenFrac >= 0.55 && size.tail / size.head >= 1.32)) {
      add("Motion_Come", 0.66 + Math.min(0.2, (size.max / size.min - 1.42) * 0.4), twoFrac >= 0.7 ? 2 : 1);
    }
    /* ---- v2.1 motion signs ---- */
    function slotPath(slot) {
      return list.filter(function (f) { return f.hands[slot]; })
        .map(function (f) { return f.hands[slot]; });
    }
    [0, 1].forEach(function (slot) {
      if (slotFrac[slot] < 0.6) return;
      var path = slotPath(slot);
      var ys2 = seriesStats(smoothSeries(path.map(function (h) { return h.y; })));
      var xs2 = seriesStats(smoothSeries(path.map(function (h) { return h.x; })));
      var sz2 = seriesStats(smoothSeries(path.map(function (h) { return h.size; })));
      var pinchFrac = path.filter(function (h) {
        return typeof h.pinch === "number" && h.pinch < 0.55;
      }).length / path.length;
      var fistFrac = path.filter(function (h) { return !h.open; }).length / path.length;
      if (!ys2 || !xs2 || !sz2) return;
      /* Thank you: open hand starts high (chin), moves down + grows
         (toward camera), once, mostly vertical. */
      if (slotOpenFrac[slot] >= 0.5 && ys2.head <= 0.48 && ys2.tail - ys2.head >= 0.16 &&
          sz2.tail >= sz2.head * 1.12 && xs2.range <= 0.22 &&
          countReversals(smoothSeries(path.map(function (h) { return h.y; })), 0.05) <= 1) {
        add("Motion_ThankYou", 0.7 + Math.min(0.18, (ys2.tail - ys2.head - 0.16) * 0.7), 1);
      }
      /* Eat: pinched fingertips bobbing near mouth height. */
      if (pinchFrac >= 0.5 && ys2.mean >= 0.18 && ys2.mean <= 0.55 &&
          ys2.range >= 0.07 && ys2.range <= 0.3 &&
          countReversals(smoothSeries(path.map(function (h) { return h.y; })), 0.03) >= 2 &&
          xs2.range <= 0.18) {
        add("Motion_Eat", 0.68 + Math.min(0.18, ys2.range * 0.5), 1);
      }
      /* Drink: closed hand (cup) rises to mouth height and tilts back
         down, thumb out. */
      var thumbFrac = path.filter(function (h) { return h.thumb; }).length / path.length;
      if (fistFrac >= 0.5 && thumbFrac >= 0.4 && ys2.min <= 0.45 &&
          ys2.head - ys2.min >= 0.12 && ys2.tail - ys2.min >= 0.08 &&
          xs2.range <= 0.2) {
        add("Motion_Drink", 0.68 + Math.min(0.18, (ys2.head - ys2.min) * 0.6), 1);
      }
      /* Please: open hand circling on the chest (path angle turns). */
      if (slotOpenFrac[slot] >= 0.5 && ys2.mean >= 0.35 && ys2.mean <= 0.75 &&
          xs2.range >= 0.1 && xs2.range <= 0.34 && ys2.range >= 0.08 && ys2.range <= 0.3) {
        var cxm = xs2.mean, cym = ys2.mean, angTot = 0, prevAng = null;
        path.forEach(function (h) {
          var ang = Math.atan2(h.y - cym, h.x - cxm);
          if (prevAng !== null) {
            var diff = ang - prevAng;
            while (diff > Math.PI) diff -= 2 * Math.PI;
            while (diff < -Math.PI) diff += 2 * Math.PI;
            if (Math.abs(diff) < 1.2) angTot += diff;
          }
          prevAng = ang;
        });
        if (Math.abs(angTot) >= 3.6) {
          add("Motion_Please", 0.68 + Math.min(0.18, (Math.abs(angTot) - 3.6) * 0.05), 1);
        }
      }
      /* Go: one open hand pushes toward camera (grows a lot), other
         hand absent or quiet; two open palms growing is stop-push. */
      if (slotOpenFrac[slot] >= 0.55 && sz2.head > 0 && sz2.tail / sz2.head >= 1.45 &&
          ys2.range <= 0.3 && !(twoFrac >= 0.6 && bothOpenFrac >= 0.5)) {
        add("Motion_Go", 0.68 + Math.min(0.18, (sz2.tail / sz2.head - 1.45) * 0.4), 1);
      }
    });
    if (twoFrac >= 0.6 && d && spread && midX && meanY) {
      /* Sleep: palms together travel to the side of the head, high. */
      if (d.tail <= 0.2 && Math.abs(midX.tail - 0.5) >= 0.16 &&
          Math.abs(midX.tail - midX.head) >= 0.14 && meanY.tail <= 0.45) {
        add("Motion_Sleep", 0.7 + Math.min(0.18, Math.abs(midX.tail - midX.head) * 0.6), 2);
      }
      /* Book: hands start together low, open apart like a book,
         staying at reading height (not rising like hands-up). */
      if (spread.head <= 0.2 && spread.tail >= 0.36 &&
          spread.tail - spread.head >= 0.2 && meanY.mean >= 0.42 &&
          Math.abs(meanY.tail - meanY.head) <= 0.16 && approaches < 2) {
        add("Motion_Book", 0.7 + Math.min(0.18, (spread.tail - spread.head - 0.2) * 0.6), 2);
      }
      /* Help: hands stay together (fist on palm) and rise together. */
      if (d.mean <= 0.24 && d.range <= 0.16 &&
          meanY.head - meanY.tail >= 0.18 && meanY.head >= 0.5) {
        add("Motion_Help", 0.7 + Math.min(0.18, (meanY.head - meanY.tail - 0.18) * 0.7), 2);
      }
    }
    if (!candidates.length) return null;
    candidates.sort(function (a, b) { return b.score - a.score; });
    return candidates[0];
  }

  /* Public detector: tries the full window AND shorter suffix
     windows, because a pause before/after the sign used to dilute
     the head/tail statistics and the gesture "did not work".
     Sensitivity "high" scales trajectories up so smaller movements
     still cross the amplitude thresholds. */
  function detectMotionGesture(frames, options) {
    var list = motionSeries(frames);
    if (list.length < 7) return null;
    var sensitive = options && options.sensitivity === "high";
    function scaled(framesIn) {
      if (!sensitive) return framesIn;
      var k = 1.3;
      return framesIn.map(function (f) {
        return { t: f.t, hands: f.hands.map(function (h) {
          var copy = {};
          for (var key in h) copy[key] = h[key];
          copy.x = 0.5 + (h.x - 0.5) * k;
          copy.y = 0.5 + (h.y - 0.5) * k;
          copy.size = h.size * k;
          return copy;
        }) };
      });
    }
    var end = list[list.length - 1].t;
    var windows = [list,
      list.filter(function (f) { return f.t >= end - 1700; }),
      list.filter(function (f) { return f.t >= end - 1200; })];
    var best = null;
    windows.forEach(function (w) {
      if (w.length < 7) return;
      var r = detectMotionGestureWindow(scaled(w));
      if (r && (!best || r.score > best.score)) best = r;
    });
    return best;
  }

  /* Motion confirm guard: a detected motion gesture confirms once,
     then stays locked until it disappears from the window or the
     cooldown passes, so one clap never speaks five times. */
  function nextMotionState(state, gestureId, now, cooldownMs) {
    var prev = state && typeof state === "object" ? state : {};
    var at = typeof now === "number" && isFinite(now) ? now : 0;
    var cooldown = typeof cooldownMs === "number" && cooldownMs >= 0 ? cooldownMs : 2600;
    var lockedId = typeof prev.lockedId === "string" ? prev.lockedId : null;
    var lockedAt = typeof prev.lockedAt === "number" ? prev.lockedAt : 0;
    if (!gestureId) return { state: { lockedId: null, lockedAt: 0 }, confirmed: false };
    if (lockedId === gestureId && at - lockedAt < cooldown) {
      return { state: { lockedId: lockedId, lockedAt: lockedAt }, confirmed: false };
    }
    return { state: { lockedId: gestureId, lockedAt: at }, confirmed: true };
  }

  /* One result flow, no fighting: a confident taught sign wins; a
     motion gesture needs real movement and beats static handshapes
     seen mid-motion; a static gesture confirms only when the hands
     are fairly still; an unsure taught match is shown, not guessed. */
  function recognitionPriority(input) {
    var o = input && typeof input === "object" ? input : {};
    if (o.trainedAccepted) return "trained";
    if (o.dynamic) return "dynamic";
    if (o.staticGesture && (!o.moving || (typeof o.staticScore === "number" && o.staticScore >= 0.82))) return "static";
    if (o.trainedUnsure) return "unsure";
    if (o.staticGesture && o.moving) return "moving";
    return null;
  }

  /* Teach capture: longer window for motion signs, and two-hand signs
     must actually show two hands for most of the capture. */
  var TEACH_CAPTURE_CHOICES = [2200, 3500, 4500];
  function teachCaptureMs(choice) {
    var n = typeof choice === "number" ? choice : parseInt(choice, 10);
    return TEACH_CAPTURE_CHOICES.indexOf(n) >= 0 ? n : 2200;
  }
  function teachQualityOk(input) {
    var o = input && typeof input === "object" ? input : {};
    if (!(o.quality >= 0.6) || !(o.frames >= 8)) return false;
    if (o.needsTwoHands && !(o.twoHandFraction >= 0.5)) return false;
    return true;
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


  /* v2: quick replies, conversation export, visual sound alerts */
  var QUICK_REPLIES = [
    { he: "כן", en: "Yes" }, { he: "לא", en: "No" },
    { he: "תודה", en: "Thank you" }, { he: "רגע אחד", en: "One moment" },
    { he: "לא הבנתי", en: "I did not understand" },
    { he: "אפשר לכתוב?", en: "Can you write it?" }
  ];
  function conversationExportText(messages, lang) {
    var lines = (messages || []).map(function (m) {
      var who = m.side === "deaf" ? (lang === "en" ? "Me" : "אני") : (lang === "en" ? "Them" : "הם");
      return who + ": " + cleanText(m.text || "");
    }).filter(function (l) { return l.length > 4; });
    return (lang === "en" ? "SignBridge conversation" : "שיחה מ-SignBridge") + "\n" + lines.join("\n");
  }
  function soundRms(samples) {
    if (!samples || !samples.length) return 0;
    var sum = 0;
    for (var i = 0; i < samples.length; i++) { var v = samples[i]; sum += v * v; }
    return Math.sqrt(sum / samples.length);
  }
  function isLoudSound(rms, threshold) {
    var th = typeof threshold === "number" && threshold > 0 ? threshold : 0.18;
    return typeof rms === "number" && isFinite(rms) && rms >= th;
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
    DYNAMIC_GESTURES: DYNAMIC_GESTURES,
    BUILTIN_GESTURE_COUNT: BUILTIN_GESTURE_COUNT,
    dynamicGestureInfo: dynamicGestureInfo,
    motionFrame: motionFrame,
    handMotionLevel: handMotionLevel,
    detectMotionGesture: detectMotionGesture,
    countReversals: countReversals,
    nextMotionState: nextMotionState,
    recognitionPriority: recognitionPriority,
    TEACH_CAPTURE_CHOICES: TEACH_CAPTURE_CHOICES,
    teachCaptureMs: teachCaptureMs,
    teachQualityOk: teachQualityOk,
    fingerStates: fingerStates,
    classifyHandshape: classifyHandshape,
    classifyTwoHandStatic: classifyTwoHandStatic,
    framingFeedback: framingFeedback,
    assignHandSlots: assignHandSlots,
    smoothHandLandmarks: smoothHandLandmarks,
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
    AVATAR_IDLE: AVATAR_IDLE,
    QUICK_REPLIES: QUICK_REPLIES,
    conversationExportText: conversationExportText,
    soundRms: soundRms,
    isLoudSound: isLoudSound
  };
  root.SignBridgeCore = core;
  if (typeof module !== "undefined" && module.exports) module.exports = core;
})(typeof window !== "undefined" ? window : globalThis);
