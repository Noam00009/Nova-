"use strict";
/* SignBridge v1.0.0 — text/speech/captions bridge. No camera sign recognition. */
var DATA = window.SignBridgeData;
var CORE = window.SignBridgeCore;

var STR = {
  he: {
    tagline: "גשר תקשורת בין חירשים לשומעים",
    speakIntro: "לחצו על משפט — הוא יופיע בגדול וייאמר בקול.",
    typeAnything: "כתבו כל דבר", typePlaceholder: "כתבו כאן...",
    showAndSpeak: "הצג ואמור בקול", savePhrase: "שמור משפט", myPhrases: "המשפטים שלי",
    getAttention: "למשוך תשומת לב", attentionHelp: "הבהוב מסך ורטט, כדי שמישהו ישים לב אליכם.",
    flashAndVibrate: "הבהב ורטט",
    listenIntro: "האדם השומע מדבר — המילים מופיעות בגדול.",
    captionEmpty: "הכתוביות יופיעו כאן",
    typeInstead: "או הקלידו כאן", typeHere: "הקלידו כאן...", add: "הוסף",
    captionHistory: "מה נאמר", clear: "נקה",
    chatIntro: "כל השיחה במקום אחד, משני הצדדים.",
    chatEmpty: "עדיין אין שיחה. התחילו בלשונית ״אני מדבר״ או ״כתוביות״.",
    clearConversation: "נקה שיחה",
    speakAloud: "אמור בקול", callContact: "התקשר לאיש הקשר", flashingBorder: "מסגרת מהבהבת",
    myDetails: "הפרטים שלי", myName: "השם שלי", contactName: "איש קשר לחירום",
    contactPhone: "טלפון של איש הקשר", note: "הערה חשובה (למשל אלרגיה)",
    save: "שמור", storedLocally: "הפרטים נשמרים רק במכשיר הזה.",
    honestTitle: "בכנות, מה האפליקציה עושה",
    honestBody: "גרסה 1 היא גשר של טקסט, קול וכתוביות. היא עדיין לא מזהה שפת סימנים מהמצלמה — זה קשה מאוד, וחברות גדולות עובדות על זה. סרטוני סימנים אמיתיים צריכים להגיע מקהילת החירשים, ולכן לא המצאנו איורים.",
    commonPhrases: "משפטים נפוצים", searchPhrases: "חפשו משפט...",
    arabicPhrases: "משפטים בערבית", arabicHelp: "סט קטן של משפטים נפוצים. לחצו כדי להציג בגדול ולומר בקול.",
    speakAgain: "אמור שוב", close: "סגור",
    navSpeak: "אני מדבר", navListen: "כתוביות", navChat: "שיחה", navEmergency: "חירום", navLearn: "ללמוד",
    startMic: "התחל להקשיב", stopMic: "עצור",
    micUnsupported: "הדפדפן הזה לא תומך בהקשבה למיקרופון. אפשר להקליד במקום, למטה. ב-iPhone, הכתוביות החיות של Apple בהגדרות הנגישות עובדות טוב יותר.",
    micListening: "מקשיב... דברו עכשיו", micStopped: "ההקשבה עצרה.",
    micDenied: "אין הרשאה למיקרופון. אפשר להקליד במקום, למטה.",
    micError: "ההקשבה נכשלה. נסו שוב או הקלידו למטה.",
    saved: "נשמר במכשיר הזה.", phraseSaved: "המשפט נשמר.",
    attentionDone: "המסך הבהב. אם המכשיר תומך, הוא גם רטט.",
    whoDeaf: "אני", whoHearing: "הצד השני",
    deletePhrase: "מחק משפט", noResults: "לא נמצאו משפטים."
  },
  en: {
    tagline: "A bridge between deaf and hearing people",
    speakIntro: "Tap a phrase — it shows huge and speaks aloud.",
    typeAnything: "Type anything", typePlaceholder: "Type here...",
    showAndSpeak: "Show & speak", savePhrase: "Save phrase", myPhrases: "My phrases",
    getAttention: "Get attention", attentionHelp: "Flash the screen and vibrate, so someone notices you.",
    flashAndVibrate: "Flash & vibrate",
    listenIntro: "The hearing person speaks — words appear huge.",
    captionEmpty: "Captions will appear here",
    typeInstead: "Or type here", typeHere: "Type here...", add: "Add",
    captionHistory: "What was said", clear: "Clear",
    chatIntro: "The whole conversation in one place, both sides.",
    chatEmpty: "No conversation yet. Start in “I speak” or “Captions”.",
    clearConversation: "Clear conversation",
    speakAloud: "Speak aloud", callContact: "Call contact", flashingBorder: "Flashing border",
    myDetails: "My details", myName: "My name", contactName: "Emergency contact",
    contactPhone: "Contact phone", note: "Important note (e.g. allergy)",
    save: "Save", storedLocally: "Details are stored only on this device.",
    honestTitle: "Honestly, what this app does",
    honestBody: "Version 1 is a bridge of text, speech and captions. It does not recognise sign language from the camera yet — that is very hard AI, and big companies work on it. Real sign videos must come from the deaf community, so we did not invent illustrations.",
    commonPhrases: "Common phrases", searchPhrases: "Search phrases...",
    arabicPhrases: "Arabic phrases", arabicHelp: "A small set of common phrases. Tap to show huge and speak aloud.",
    speakAgain: "Speak again", close: "Close",
    navSpeak: "I speak", navListen: "Captions", navChat: "Chat", navEmergency: "Emergency", navLearn: "Learn",
    startMic: "Start listening", stopMic: "Stop",
    micUnsupported: "This browser cannot listen to the microphone. Type below instead. On iPhone, Apple's Live Captions in Accessibility settings work better.",
    micListening: "Listening... speak now", micStopped: "Listening stopped.",
    micDenied: "Microphone permission denied. Type below instead.",
    micError: "Listening failed. Try again or type below.",
    saved: "Saved on this device.", phraseSaved: "Phrase saved.",
    attentionDone: "Screen flashed. If the device supports it, it also vibrated.",
    whoDeaf: "Me", whoHearing: "Other side",
    deletePhrase: "Delete phrase", noResults: "No phrases found."
  }
};

var ICONS = {
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 11V5a1.5 1.5 0 0 1 3 0v5V4a1.5 1.5 0 0 1 3 0v6V5a1.5 1.5 0 0 1 3 0v7c0 5-3 8-7 8s-6-2-7.5-6L.8 9.6C.4 8.4 1.9 7.4 3 8.2L5 10V6a1.5 1.5 0 0 1 2-1.4z" transform="translate(1.5 1) scale(.92)"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v16M4 12h16"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v5M12 17.8v.2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></svg>',
  bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16M8 21l1.5-4M16 21l-1.5-4"/><circle cx="8" cy="14.5" r=".6" fill="currentColor"/><circle cx="16" cy="14.5" r=".6" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20.5S3.5 15 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 5.7-8.5 11.2-8.5 11.2z"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  captions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 12h4M7 15.5h7M14.5 12H17"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4V5z"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4 2.5 8.5 12 13l9.5-4.5L12 4z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'
};

var store = {
  get: function (key, fallback) {
    try { var v = localStorage.getItem("signbridge." + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  },
  set: function (key, value) {
    try { localStorage.setItem("signbridge." + key, JSON.stringify(value)); } catch (e) {}
  }
};

var state = {
  lang: store.get("lang", "he") === "en" ? "en" : "he",
  category: "greetings",
  conversation: store.get("conversation", []),
  custom: store.get("custom", []),
  emergency: CORE.sanitizeEmergency(store.get("emergency", {})),
  captionSize: CORE.clampCaptionSize(store.get("captionSize", 34)),
  captions: [],
  bigText: "", bigLang: "he",
  listening: false
};
if (!Array.isArray(state.conversation)) state.conversation = [];
if (!Array.isArray(state.custom)) state.custom = [];

function t(key) { return STR[state.lang][key] || key; }
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function speak(text, lang) {
  var clean = CORE.cleanText(text);
  if (!clean || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(clean);
    u.lang = CORE.speechLangFor(lang || state.lang);
    u.rate = 0.95;
    var voices = window.speechSynthesis.getVoices() || [];
    var match = voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(u.lang.slice(0, 2)) === 0; })[0];
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

function addToConversation(side, text) {
  state.conversation = CORE.addMessage(state.conversation, side, text);
  store.set("conversation", state.conversation);
  renderChat();
}

function showBig(text, lang) {
  var clean = CORE.cleanText(text);
  if (!clean) return;
  state.bigText = clean;
  state.bigLang = lang || state.lang;
  $("bigText").textContent = clean;
  $("bigOverlay").hidden = false;
  speak(clean, state.bigLang);
  addToConversation("deaf", clean);
}

/* ---------- rendering ---------- */
function renderStatic() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "he" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
    el.placeholder = t(el.getAttribute("data-i18n-ph"));
  });
  $("langToggle").textContent = state.lang === "he" ? "EN" : "עברית";
  var nav = { speak: ["speak", "navSpeak"], listen: ["captions", "navListen"], chat: ["chat", "navChat"], emergency: ["alert", "navEmergency"], learn: ["learn", "navLearn"] };
  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    var cfg = nav[btn.getAttribute("data-view")];
    btn.innerHTML = ICONS[cfg[0]] + "<span>" + esc(t(cfg[1])) + "</span>";
  });
  renderMicButton();
}

function renderCategories() {
  $("categoryRow").innerHTML = DATA.CATEGORIES.map(function (c) {
    var active = c.id === state.category ? " active" : "";
    return '<button type="button" class="cat-btn' + active + '" data-cat="' + c.id + '">' +
      (ICONS[c.icon] || "") + esc(state.lang === "he" ? c.he : c.en) + "</button>";
  }).join("");
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.category = btn.getAttribute("data-cat");
      renderCategories(); renderPhrases();
    });
  });
}

function phraseButton(main, sub, onClick) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "phrase-btn";
  btn.innerHTML = '<span class="phrase-main">' + esc(main) + '</span>' +
    (sub ? '<span class="phrase-sub">' + esc(sub) + "</span>" : "");
  btn.addEventListener("click", onClick);
  return btn;
}

function renderPhrases() {
  var grid = $("phraseGrid");
  grid.innerHTML = "";
  CORE.phrasesForCategory(DATA, state.category).forEach(function (p) {
    var main = state.lang === "he" ? p.he : p.en;
    var sub = state.lang === "he" ? p.en : p.he;
    grid.appendChild(phraseButton(main, sub, function () { showBig(main, state.lang); }));
  });
  renderCustom();
}

function renderCustom() {
  var card = $("customCard");
  var grid = $("customGrid");
  grid.innerHTML = "";
  card.hidden = state.custom.length === 0;
  state.custom.forEach(function (text) {
    var wrap = document.createElement("div");
    wrap.className = "custom-wrap";
    wrap.appendChild(phraseButton(text, "", function () { showBig(text, state.lang); }));
    var del = document.createElement("button");
    del.type = "button"; del.className = "custom-del"; del.textContent = "×";
    del.setAttribute("aria-label", t("deletePhrase"));
    del.addEventListener("click", function () {
      state.custom = CORE.removeCustomPhrase(state.custom, text);
      store.set("custom", state.custom);
      renderCustom();
    });
    wrap.appendChild(del);
    grid.appendChild(wrap);
  });
}

function renderChat() {
  var list = $("chatList");
  list.innerHTML = state.conversation.map(function (m) {
    var who = m.side === "deaf" ? t("whoDeaf") : t("whoHearing");
    return '<div class="bubble ' + m.side + '"><span class="who">' + esc(who) + "</span>" + esc(m.text) + "</div>";
  }).join("");
  $("chatEmpty").hidden = state.conversation.length > 0;
  $("chatClear").hidden = state.conversation.length === 0;
}

function renderCaptions() {
  $("captionLive").style.fontSize = state.captionSize + "px";
  $("captionHistory").innerHTML = state.captions.slice().reverse().map(function (c) {
    return "<li>" + esc(c) + "</li>";
  }).join("");
}

function setCaption(text, final) {
  var clean = CORE.cleanText(text);
  $("captionLive").textContent = clean;
  $("captionEmpty").hidden = !!clean;
  if (final && clean) {
    state.captions.push(clean);
    if (state.captions.length > 50) state.captions = state.captions.slice(-50);
    addToConversation("hearing", clean);
    renderCaptions();
  }
}

function renderEmergency() {
  var lines = CORE.emergencyLines(state.emergency, state.lang);
  $("emergencyLines").innerHTML = lines.map(function (line, i) {
    var html = esc(line);
    if (state.emergency.phone) {
      html = html.replace(esc(state.emergency.phone), '<bdi dir="ltr">' + esc(state.emergency.phone) + "</bdi>");
    }
    return '<div class="em-line' + (i > 1 ? " small" : "") + '">' + html + "</div>";
  }).join("");
  var call = $("emergencyCall");
  if (state.emergency.phone) {
    call.hidden = false;
    call.href = "tel:" + state.emergency.phone;
  } else {
    call.hidden = true;
  }
  $("emName").value = state.emergency.name;
  $("emContact").value = state.emergency.contactName;
  $("emPhone").value = state.emergency.phone;
  $("emNote").value = state.emergency.note;
}

function renderLearn() {
  var q = CORE.cleanText($("learnSearch").value).toLowerCase();
  var html = "";
  DATA.CATEGORIES.forEach(function (c) {
    var items = CORE.phrasesForCategory(DATA, c.id).filter(function (p) {
      return !q || p.he.toLowerCase().indexOf(q) >= 0 || p.en.toLowerCase().indexOf(q) >= 0;
    });
    if (!items.length) return;
    html += '<div class="learn-group"><h3>' + esc(state.lang === "he" ? c.he : c.en) + "</h3>";
    items.forEach(function (p) {
      var main = state.lang === "he" ? p.he : p.en;
      var sub = state.lang === "he" ? p.en : p.he;
      html += '<div class="learn-item" data-phrase="' + esc(main) + '"><div><div class="learn-he">' +
        esc(main) + '</div><div class="learn-en">' + esc(sub) + '</div></div>' +
        '<span class="learn-speak">' + ICONS.speak + "</span></div>";
    });
    html += "</div>";
  });
  $("learnList").innerHTML = html || '<p class="muted">' + esc(t("noResults")) + "</p>";
  document.querySelectorAll(".learn-item").forEach(function (el) {
    el.addEventListener("click", function () { showBig(el.getAttribute("data-phrase"), state.lang); });
  });

  var ar = $("arabicList");
  ar.innerHTML = "";
  DATA.ARABIC_PHRASES.forEach(function (p) {
    ar.appendChild(phraseButton(p.ar, state.lang === "he" ? p.he : p.en, function () { showBig(p.ar, "ar"); }));
  });
}

function renderAll() {
  renderStatic(); renderCategories(); renderPhrases();
  renderChat(); renderCaptions(); renderEmergency(); renderLearn();
}

/* ---------- captions / mic ---------- */
var recognition = null;
function recognitionCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}
function renderMicButton() {
  $("micBtn").innerHTML = ICONS.mic + "<span>" + esc(state.listening ? t("stopMic") : t("startMic")) + "</span>";
}
function stopMic(message) {
  state.listening = false;
  renderMicButton();
  if (message) $("micStatus").textContent = message;
  if (recognition) { try { recognition.stop(); } catch (e) {} recognition = null; }
}
function toggleMic() {
  if (state.listening) { stopMic(t("micStopped")); return; }
  var Ctor = recognitionCtor();
  if (!Ctor) { $("micStatus").textContent = t("micUnsupported"); return; }
  recognition = new Ctor();
  recognition.lang = CORE.speechLangFor(state.lang);
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = function (event) {
    var interim = "", finalText = "";
    for (var i = event.resultIndex; i < event.results.length; i++) {
      var r = event.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    if (finalText) setCaption(finalText, true);
    else if (interim) setCaption(interim, false);
  };
  recognition.onerror = function (event) {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") stopMic(t("micDenied"));
    else if (event.error === "no-speech" || event.error === "aborted") stopMic(t("micStopped"));
    else stopMic(t("micError"));
  };
  recognition.onend = function () {
    if (state.listening) stopMic(t("micStopped"));
  };
  try {
    recognition.start();
    state.listening = true;
    renderMicButton();
    $("micStatus").textContent = t("micListening");
  } catch (e) {
    stopMic(t("micError"));
  }
}

/* ---------- events ---------- */
document.querySelectorAll(".nav-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var view = btn.getAttribute("data-view");
    document.querySelectorAll(".nav-btn").forEach(function (b) { b.classList.toggle("active", b === btn); });
    document.querySelectorAll(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + view); });
    window.scrollTo(0, 0);
  });
});

$("langToggle").addEventListener("click", function () {
  state.lang = state.lang === "he" ? "en" : "he";
  store.set("lang", state.lang);
  renderAll();
});

$("freeShow").addEventListener("click", function () { showBig($("freeText").value, state.lang); });
$("freeSave").addEventListener("click", function () {
  var before = state.custom.length;
  state.custom = CORE.addCustomPhrase(state.custom, $("freeText").value);
  store.set("custom", state.custom);
  renderCustom();
  if (state.custom.length >= before && CORE.cleanText($("freeText").value)) {
    $("freeText").value = "";
  }
});

$("bigClose").addEventListener("click", function () { $("bigOverlay").hidden = true; });
$("bigSpeak").addEventListener("click", function () { speak(state.bigText, state.bigLang); });
$("bigOverlay").addEventListener("click", function (e) {
  if (e.target === $("bigOverlay")) $("bigOverlay").hidden = true;
});

$("attentionBtn").addEventListener("click", function () {
  var overlay = $("flashOverlay");
  var flashes = 0;
  if (navigator.vibrate) { try { navigator.vibrate([200, 120, 200, 120, 400]); } catch (e) {} }
  var timer = setInterval(function () {
    overlay.hidden = flashes % 2 === 1;
    flashes++;
    if (flashes > 6) { clearInterval(timer); overlay.hidden = true; }
  }, 220);
  $("attentionStatus").textContent = t("attentionDone");
});

$("micBtn").addEventListener("click", toggleMic);
$("sizeUp").addEventListener("click", function () {
  state.captionSize = CORE.clampCaptionSize(state.captionSize + 4);
  store.set("captionSize", state.captionSize); renderCaptions();
});
$("sizeDown").addEventListener("click", function () {
  state.captionSize = CORE.clampCaptionSize(state.captionSize - 4);
  store.set("captionSize", state.captionSize); renderCaptions();
});
$("captionAdd").addEventListener("click", function () {
  setCaption($("captionType").value, true);
  $("captionType").value = "";
});
$("captionType").addEventListener("keydown", function (e) {
  if (e.key === "Enter") $("captionAdd").click();
});
$("captionClear").addEventListener("click", function () {
  state.captions = [];
  setCaption("", false);
  renderCaptions();
});
$("chatClear").addEventListener("click", function () {
  state.conversation = CORE.clearConversation();
  store.set("conversation", state.conversation);
  renderChat();
});

$("emSave").addEventListener("click", function () {
  state.emergency = CORE.sanitizeEmergency({
    name: $("emName").value, contactName: $("emContact").value,
    phone: $("emPhone").value, note: $("emNote").value
  });
  store.set("emergency", state.emergency);
  renderEmergency();
  $("emStatus").textContent = t("saved");
});
$("emergencySpeak").addEventListener("click", function () {
  speak(CORE.emergencyLines(state.emergency, state.lang).join(". "), state.lang);
});
$("flashToggle").addEventListener("change", function () {
  $("emergencyCard").classList.toggle("flashing", $("flashToggle").checked);
});
$("learnSearch").addEventListener("input", renderLearn);

renderAll();

if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  navigator.serviceWorker.register("sw.js").catch(function () {});
}
