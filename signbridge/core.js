/* SignBridge core logic: pure functions, testable in Node and browser. */
(function (root) {
  "use strict";

  var VERSION = "signbridge-v1.1.0";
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

  /* ---------- camera (v1.1) ----------
     Honest scope: framing, photo capture, short sign clips and simple
     movement detection. This is NOT sign-language recognition. */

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

  var core = {
    VERSION: VERSION,
    MAX_TEXT: MAX_TEXT,
    MAX_CLIP_SECONDS: MAX_CLIP_SECONDS,
    MOTION_THRESHOLD: MOTION_THRESHOLD,
    cleanText: cleanText,
    validateData: validateData,
    phrasesForCategory: phrasesForCategory,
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
    motionTriggered: motionTriggered
  };
  root.SignBridgeCore = core;
  if (typeof module !== "undefined" && module.exports) module.exports = core;
})(typeof window !== "undefined" ? window : globalThis);
