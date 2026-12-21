"use strict";
/* SignBridge v1.2.0 — text/speech/captions bridge, camera for sign photos
   and short clips, and real ISL signs from ISL-LEX with source videos.
   Still no camera sign-language recognition. */
var DATA = window.SignBridgeData;
var SIGNS = window.SignBridgeSigns;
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
    honestBody: "זו גשר של טקסט, קול וכתוביות, עם מצלמה לצילום והקלטת סימנים, וסימנים אמיתיים בשפת הסימנים הישראלית ממאגר ISL-LEX של אוניברסיטת חיפה, עם קישור לסרטון של כל סימן. היא עדיין לא מזהה שפת סימנים מהמצלמה — זה קשה מאוד, וחברות גדולות עובדות על זה. לא המצאנו סימנים או איורים.",
    cameraIntro: "צלמו סימן בתמונה או בסרטון קצר, והראו או שלחו אותו.",
    guideLabel: "פנים וידיים בתוך המסגרת",
    cameraOff: "המצלמה כבויה",
    cameraPrivacy: "הווידאו נשאר במכשיר הזה. שום דבר לא נשלח ולא נשמר בשרת.",
    motionDetected: "זוהתה תנועה",
    cameraErrorTitle: "המצלמה לא נפתחה",
    tryAgain: "נסו שוב",
    motionToggle: "הבהוב כשיש תנועה במסגרת (ניסיוני)",
    yourPhoto: "התמונה שלכם", yourClip: "הסרטון שלכם",
    share: "שתף", download: "הורד", deleteItem: "מחק",
    framingTipsTitle: "איך למסגר סימן טוב",
    tipLight: "אור טוב על הפנים והידיים, לא חלון מאחוריכם.",
    tipFrame: "הפנים והידיים בתוך המסגרת, מהמותניים ומעלה.",
    tipStill: "החזיקו את הטלפון יציב, או הניחו אותו על שולחן.",
    tipSlow: "סמנו לאט וברור. סרטון של עד 10 שניות מספיק למשפט.",
    recognitionTitle: "בכנות: זיהוי סימנים עדיין לא כאן",
    recognitionBody: "המצלמה עוזרת למסגר, לצלם ולהקליט סימנים, ולהבהב כשיש תנועה. היא עדיין לא מבינה שפת סימנים — לזה צריך מודל מאומן והרבה סרטוני סימנים מקהילת החירשים, וחברות גדולות עובדות על זה. הקלטת סרטוני תרגול היום היא הצעד הראשון.",
    navCamera: "מצלמה",
    startCamera: "הפעל מצלמה", stopCamera: "עצור מצלמה",
    flipCamera: "הפוך מצלמה", takePhoto: "צלם תמונה",
    recordClip: "הקלט סרטון", stopRecording: "עצור הקלטה",
    cameraStarting: "פותח מצלמה...",
    cameraOn: "המצלמה פועלת. מסגרו פנים וידיים, ואז צלמו או הקליטו.",
    cameraStopped: "המצלמה עצרה.",
    photoTaken: "התמונה מוכנה למטה. אפשר לשתף או להוריד.",
    recordingNow: "מקליט... סמנו עכשיו",
    clipReady: "הסרטון מוכן למטה. אפשר לצפות, לשתף או להוריד.",
    recorderUnsupported: "הדפדפן הזה לא יכול להקליט סרטון כאן. אפשר עדיין לצלם תמונה, או להקליט באפליקציית המצלמה של הטלפון.",
    shareUnsupported: "שיתוף לא נתמך כאן. הורידו את הקובץ ושלחו אותו משם.",
    camErrDenied: "אין הרשאה למצלמה. בהגדרות הדפדפן או הטלפון, אפשרו מצלמה לאתר הזה ונסו שוב.",
    camErrNoCamera: "לא נמצאה מצלמה במכשיר הזה.",
    camErrBusy: "המצלמה עסוקה באפליקציה אחרת. סגרו אותה ונסו שוב.",
    camErrInsecure: "המצלמה עובדת רק בחיבור מאובטח (https). פתחו את האתר מהקישור הרשמי.",
    camErrUnsupported: "הדפדפן הזה לא תומך במצלמה כאן. נסו דפדפן מעודכן.",
    camErrUnknown: "משהו השתבש בפתיחת המצלמה. נסו שוב.",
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
    deletePhrase: "מחק משפט", noResults: "לא נמצאו משפטים.",
    signsTitle: "סימנים בשפת הסימנים הישראלית",
    signsIntro: "40 סימנים של יום־יום. בכל כרטיס: איך עושים את הסימן, וקישור לסרטון אמיתי. התיאור הוא סיכום קצר — צפו בסרטון כדי ללמוד נכון.",
    searchSigns: "חפשו סימן...",
    signsSource: "מקור הסימנים והסרטונים: ISL-LEX, אוניברסיטת חיפה (CC BY-NC 4.0). הסרטונים נפתחים באתר המקור.",
    watchSign: "צפו בסימן", practiseCamera: "תרגלו עם המצלמה",
    islBadge: "שס״י · ISL", aslBadge: "ASL",
    noSigns: "לא נמצאו סימנים.",
    practiceTitle: "תרגול סימנים",
    practiceIntro: "קראו את התיאור ובחרו את המילה הנכונה. או נסו לסמן בעצמכם ואז גלו.",
    practiceScore: "נקודות", practiceStreak: "רצף", practiceBest: "שיא",
    practiceQuestion: "איזו מילה הסימן הזה?",
    practiceCorrect: "נכון! כל הכבוד.", practiceWrong: "לא בדיוק. התשובה הנכונה:",
    practiceNext: "הסימן הבא", practiceReveal: "גלו את התשובה",
    practiceFlash: "כרטיס תרגול: נסו לסמן את המילה, ואז גלו את התיאור.",
    practiceModeQuiz: "חידון", practiceModeFlash: "כרטיסים",
    practiseSignNow: "מתרגלים את הסימן:"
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
    honestBody: "This is a bridge of text, speech and captions, with a camera for sign photos and clips, and real Israeli Sign Language signs from the University of Haifa ISL-LEX database, each linked to its source video. It does not recognise sign language from the camera yet — that is very hard AI, and big companies work on it. We did not invent signs or illustrations.",
    cameraIntro: "Take a photo or a short clip of a sign, then show or send it.",
    guideLabel: "Face and hands inside the frame",
    cameraOff: "Camera is off",
    cameraPrivacy: "Video stays on this device. Nothing is uploaded or stored on a server.",
    motionDetected: "Movement detected",
    cameraErrorTitle: "Camera did not open",
    tryAgain: "Try again",
    motionToggle: "Flash when there is movement in frame (experimental)",
    yourPhoto: "Your photo", yourClip: "Your clip",
    share: "Share", download: "Download", deleteItem: "Delete",
    framingTipsTitle: "How to frame a sign well",
    tipLight: "Good light on your face and hands, no window behind you.",
    tipFrame: "Face and hands inside the frame, from the waist up.",
    tipStill: "Hold the phone steady, or rest it on a table.",
    tipSlow: "Sign slowly and clearly. A clip of up to 10 seconds fits a sentence.",
    recognitionTitle: "Honestly: sign recognition is not here yet",
    recognitionBody: "The camera helps you frame, photograph and record signs, and flash when there is movement. It does not understand sign language yet — that needs a trained model and lots of sign videos from the deaf community, and big companies work on it. Recording practice clips today is the first step.",
    navCamera: "Camera",
    startCamera: "Start camera", stopCamera: "Stop camera",
    flipCamera: "Flip camera", takePhoto: "Take photo",
    recordClip: "Record clip", stopRecording: "Stop recording",
    cameraStarting: "Opening camera...",
    cameraOn: "Camera is on. Frame your face and hands, then take a photo or record.",
    cameraStopped: "Camera stopped.",
    photoTaken: "Your photo is ready below. Share or download it.",
    recordingNow: "Recording... sign now",
    clipReady: "Your clip is ready below. Watch, share or download it.",
    recorderUnsupported: "This browser cannot record a clip here. You can still take a photo, or record with the phone camera app.",
    shareUnsupported: "Sharing is not supported here. Download the file and send it from there.",
    camErrDenied: "Camera permission denied. In your browser or phone settings, allow the camera for this site and try again.",
    camErrNoCamera: "No camera was found on this device.",
    camErrBusy: "The camera is busy in another app. Close it and try again.",
    camErrInsecure: "The camera only works on a secure connection (https). Open the site from its official link.",
    camErrUnsupported: "This browser does not support the camera here. Try an updated browser.",
    camErrUnknown: "Something went wrong opening the camera. Try again.",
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
    deletePhrase: "Delete phrase", noResults: "No phrases found.",
    signsTitle: "Signs in Israeli Sign Language",
    signsIntro: "40 everyday signs. Each card: how to make the sign, and a link to a real video. The description is a short summary — watch the video to learn it properly.",
    searchSigns: "Search signs...",
    signsSource: "Signs and videos source: ISL-LEX, University of Haifa (CC BY-NC 4.0). Videos open on the source site.",
    watchSign: "Watch the sign", practiseCamera: "Practise with camera",
    islBadge: "ISL", aslBadge: "ASL",
    noSigns: "No signs found.",
    practiceTitle: "Sign practice",
    practiceIntro: "Read the description and pick the right word. Or try signing it yourself, then reveal.",
    practiceScore: "Score", practiceStreak: "Streak", practiceBest: "Best",
    practiceQuestion: "Which word is this sign?",
    practiceCorrect: "Correct! Well done.", practiceWrong: "Not quite. The right answer:",
    practiceNext: "Next sign", practiceReveal: "Reveal the answer",
    practiceFlash: "Flashcard: try to sign the word, then reveal the description.",
    practiceModeQuiz: "Quiz", practiceModeFlash: "Flashcards",
    practiseSignNow: "Practising the sign:"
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
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4V8z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9a7 7 0 0 1 12-3l2 2M19 15a7 7 0 0 1-12 3l-2-2"/><path d="M19 3v5h-5M5 21v-5h5"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/></svg>',
  record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><rect x="9" y="9" width="6" height="6" fill="currentColor" stroke="none"/></svg>'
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
  listening: false,
  signCategory: "greetings",
  practice: CORE.sanitizePractice(store.get("signPractice", {})),
  practiceMode: "quiz",
  quiz: null, quizAnswered: false, flashSign: null, flashRevealed: false,
  camera: {
    stream: null, facing: "user", starting: false,
    recorder: null, chunks: [], recording: false, recordTimer: null, recordStartedAt: 0,
    photoBlob: null, photoUrl: "", clipBlob: null, clipUrl: "", clipMime: "",
    motionTimer: null, prevFrame: null, lastMotionFlashAt: 0, statusKey: ""
  }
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
  var nav = { speak: ["speak", "navSpeak"], listen: ["captions", "navListen"], chat: ["chat", "navChat"], camera: ["camera", "navCamera"], emergency: ["alert", "navEmergency"], learn: ["learn", "navLearn"] };
  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    var cfg = nav[btn.getAttribute("data-view")];
    btn.innerHTML = ICONS[cfg[0]] + "<span>" + esc(t(cfg[1])) + "</span>";
  });
  renderMicButton();
  renderCameraButtons();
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

/* ---------- signs (ISL, from ISL-LEX) ---------- */
function signWord(sign) { return state.lang === "he" ? sign.he : sign.en; }
function signSub(sign) { return state.lang === "he" ? sign.en : sign.he; }
function signDesc(sign) { return state.lang === "he" ? sign.descHe : sign.descEn; }

function renderSignCategories() {
  var cats = [{ id: "all", he: "הכול", en: "All" }].concat(SIGNS.SIGN_CATEGORIES);
  $("signCategoryRow").innerHTML = cats.map(function (c) {
    var active = c.id === state.signCategory ? " active" : "";
    return '<button type="button" class="cat-btn' + active + '" data-signcat="' + c.id + '">' +
      esc(state.lang === "he" ? c.he : c.en) + "</button>";
  }).join("");
  document.querySelectorAll("[data-signcat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.signCategory = btn.getAttribute("data-signcat");
      renderSignCategories(); renderSigns();
    });
  });
}

function renderSigns() {
  var list = CORE.searchSigns(SIGNS, $("signSearch").value, state.signCategory);
  if (!list.length) {
    $("signList").innerHTML = '<p class="muted">' + esc(t("noSigns")) + "</p>";
    return;
  }
  $("signList").innerHTML = list.map(function (sign) {
    var badge = sign.lang === "ISL" ? t("islBadge") : t("aslBadge");
    return '<article class="sign-card">' +
      '<div class="sign-head"><span class="sign-word">' + esc(signWord(sign)) + "</span>" +
      '<span class="sign-sub">' + esc(signSub(sign)) + "</span>" +
      '<span class="sign-badge">' + esc(badge) + "</span></div>" +
      '<p class="sign-desc">' + esc(signDesc(sign)) + "</p>" +
      '<div class="row sign-actions">' +
      '<a class="btn primary" target="_blank" rel="noopener" href="' + esc(sign.video) + '">' + esc(t("watchSign")) + "</a>" +
      '<button type="button" class="btn" data-practise="' + esc(sign.id) + '">' + esc(t("practiseCamera")) + "</button>" +
      "</div></article>";
  }).join("");
  document.querySelectorAll("[data-practise]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sign = SIGNS.SIGNS.filter(function (s) { return s.id === btn.getAttribute("data-practise"); })[0];
      var navBtn = document.querySelector('.nav-btn[data-view="camera"]');
      if (navBtn) navBtn.click();
      if (sign) $("camStatus").textContent = t("practiseSignNow") + " " + signWord(sign) + " — " + signDesc(sign);
    });
  });
}

function renderPracticeStats() {
  var p = state.practice;
  $("practiceStats").textContent =
    t("practiceScore") + ": " + p.score + " · " +
    t("practiceStreak") + ": " + p.streak + " · " +
    t("practiceBest") + ": " + p.best;
}

function newQuiz() {
  state.quiz = CORE.buildSignQuiz(SIGNS.SIGNS);
  state.quizAnswered = false;
}

function newFlash() {
  var list = SIGNS.SIGNS;
  state.flashSign = list[Math.floor(Math.random() * list.length)];
  state.flashRevealed = false;
}

function renderPractice() {
  renderPracticeStats();
  var box = $("practiceBox");
  var modeRow = '<div class="row practice-modes">' +
    '<button type="button" class="btn' + (state.practiceMode === "quiz" ? " primary" : "") + '" data-pmode="quiz">' + esc(t("practiceModeQuiz")) + "</button>" +
    '<button type="button" class="btn' + (state.practiceMode === "flash" ? " primary" : "") + '" data-pmode="flash">' + esc(t("practiceModeFlash")) + "</button></div>";
  var html = modeRow;
  if (state.practiceMode === "quiz") {
    if (!state.quiz) newQuiz();
    if (state.quiz) {
      html += '<p class="practice-q">' + esc(t("practiceQuestion")) + "</p>" +
        '<p class="sign-desc big-desc">' + esc(signDesc(state.quiz.sign)) + "</p>" +
        '<div class="phrase-grid">' + state.quiz.options.map(function (opt) {
          var cls = "phrase-btn";
          if (state.quizAnswered && opt.id === state.quiz.answerId) cls += " correct";
          return '<button type="button" class="' + cls + '" data-answer="' + esc(opt.id) + '">' +
            '<span class="phrase-main">' + esc(signWord(opt)) + "</span></button>";
        }).join("") + "</div>" +
        '<p id="practiceFeedback" class="status" role="status"></p>' +
        (state.quizAnswered
          ? '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + esc(state.quiz.sign.video) + '">' + esc(t("watchSign")) + "</a>" +
            '<button type="button" class="btn primary big" id="practiceNextBtn">' + esc(t("practiceNext")) + "</button></div>"
          : "");
    }
  } else {
    if (!state.flashSign) newFlash();
    if (state.flashSign) {
      html += '<p class="muted">' + esc(t("practiceFlash")) + "</p>" +
        '<div class="flash-word">' + esc(signWord(state.flashSign)) +
        ' <span class="sign-sub">' + esc(signSub(state.flashSign)) + "</span></div>" +
        (state.flashRevealed
          ? '<p class="sign-desc big-desc">' + esc(signDesc(state.flashSign)) + "</p>" +
            '<div class="row"><a class="btn" target="_blank" rel="noopener" href="' + esc(state.flashSign.video) + '">' + esc(t("watchSign")) + "</a>" +
            '<button type="button" class="btn primary big" id="practiceNextBtn">' + esc(t("practiceNext")) + "</button></div>"
          : '<button type="button" class="btn primary big" id="flashRevealBtn">' + esc(t("practiceReveal")) + "</button>");
    }
  }
  box.innerHTML = html;
  box.querySelectorAll("[data-pmode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.practiceMode = btn.getAttribute("data-pmode");
      if (state.practiceMode === "quiz") newQuiz(); else newFlash();
      renderPractice();
    });
  });
  box.querySelectorAll("[data-answer]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (state.quizAnswered || !state.quiz) return;
      var correct = btn.getAttribute("data-answer") === state.quiz.answerId;
      state.quizAnswered = true;
      state.practice = CORE.applyPracticeAnswer(state.practice, correct);
      store.set("signPractice", state.practice);
      renderPractice();
      var fb = $("practiceFeedback");
      if (fb) {
        fb.textContent = correct
          ? t("practiceCorrect")
          : t("practiceWrong") + " " + signWord(state.quiz.sign);
      }
    });
  });
  var nextBtn = $("practiceNextBtn");
  if (nextBtn) nextBtn.addEventListener("click", function () {
    if (state.practiceMode === "quiz") newQuiz(); else newFlash();
    renderPractice();
  });
  var revealBtn = $("flashRevealBtn");
  if (revealBtn) revealBtn.addEventListener("click", function () {
    state.flashRevealed = true;
    renderPractice();
  });
}

function renderAll() {
  renderStatic(); renderCategories(); renderPhrases();
  renderChat(); renderCaptions(); renderEmergency(); renderLearn();
  renderSignCategories(); renderSigns(); renderPractice();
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

/* ---------- camera ----------
   Framing, sign photos, short sign clips, movement flash.
   Video never leaves the device. This does not recognise signs. */
function setCamStatus(key) {
  state.camera.statusKey = key || "";
  $("camStatus").textContent = key ? t(key) : "";
}

function renderCameraButtons() {
  var cam = state.camera;
  var on = !!cam.stream;
  $("camPlaceholderIcon").innerHTML = ICONS.camera;
  $("camStartStop").innerHTML = ICONS.camera + "<span>" + esc(t(on ? "stopCamera" : "startCamera")) + "</span>";
  $("camFlip").innerHTML = ICONS.flip + "<span>" + esc(t("flipCamera")) + "</span>";
  $("camSnapshot").innerHTML = ICONS.photo + "<span>" + esc(t("takePhoto")) + "</span>";
  $("camRecord").innerHTML = (cam.recording ? ICONS.stop : ICONS.record) +
    "<span>" + esc(t(cam.recording ? "stopRecording" : "recordClip")) + "</span>";
  $("camFlip").hidden = !on;
  $("camSnapshot").hidden = !on;
  $("camRecord").hidden = !on;
  $("camPlaceholder").hidden = on;
  $("camGuide").hidden = !on;
  $("camVideo").hidden = !on;
  $("camVideo").classList.toggle("mirrored", cam.facing === "user");
  $("camRecBadge").hidden = !cam.recording;
  if (cam.statusKey) $("camStatus").textContent = t(cam.statusKey);
}

function showCameraError(kind) {
  var key = {
    denied: "camErrDenied", "no-camera": "camErrNoCamera", busy: "camErrBusy",
    insecure: "camErrInsecure", unsupported: "camErrUnsupported", unknown: "camErrUnknown"
  }[kind] || "camErrUnknown";
  $("camErrorText").textContent = t(key);
  $("camError").hidden = false;
  setCamStatus("");
}

function stopMotionWatch() {
  var cam = state.camera;
  if (cam.motionTimer) { clearInterval(cam.motionTimer); cam.motionTimer = null; }
  cam.prevFrame = null;
  $("camMotionBadge").hidden = true;
  $("camStage").classList.remove("motion-flash");
}

function startMotionWatch() {
  var cam = state.camera;
  stopMotionWatch();
  if (!cam.stream || !$("camMotionToggle").checked) return;
  var canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 48;
  var ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  cam.motionTimer = setInterval(function () {
    var video = $("camVideo");
    if (!cam.stream || video.readyState < 2) return;
    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      var frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      if (cam.prevFrame) {
        var level = CORE.changedPixelRatio(cam.prevFrame, frame);
        var now = Date.now();
        if (CORE.motionTriggered(level) && now - cam.lastMotionFlashAt > 3000) {
          cam.lastMotionFlashAt = now;
          $("camStage").classList.add("motion-flash");
          $("camMotionBadge").hidden = false;
          if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
          setTimeout(function () {
            $("camStage").classList.remove("motion-flash");
            $("camMotionBadge").hidden = true;
          }, 900);
        }
      }
      cam.prevFrame = frame;
    } catch (e) { stopMotionWatch(); }
  }, 350);
}

function stopRecording() {
  var cam = state.camera;
  if (cam.recordTimer) { clearInterval(cam.recordTimer); cam.recordTimer = null; }
  if (cam.recorder && cam.recorder.state !== "inactive") {
    try { cam.recorder.stop(); } catch (e) {}
  }
  cam.recording = false;
  renderCameraButtons();
}

function stopCamera(messageKey) {
  var cam = state.camera;
  stopMotionWatch();
  if (cam.recording) stopRecording();
  if (cam.stream) {
    cam.stream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
    cam.stream = null;
  }
  var video = $("camVideo");
  try { video.pause(); } catch (e) {}
  video.srcObject = null;
  renderCameraButtons();
  if (messageKey) setCamStatus(messageKey);
}

function startCamera() {
  var cam = state.camera;
  if (cam.stream || cam.starting) return;
  $("camError").hidden = true;
  var hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  if (!hasMedia || window.isSecureContext === false) {
    showCameraError(CORE.cameraErrorKind("", window.isSecureContext, hasMedia));
    return;
  }
  cam.starting = true;
  setCamStatus("cameraStarting");
  navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: cam.facing },
      width: { ideal: 1280 },
      height: { ideal: 720 }
    },
    audio: false
  }).then(function (stream) {
    cam.starting = false;
    cam.stream = stream;
    var video = $("camVideo");
    video.srcObject = stream;
    var playPromise = video.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () {});
    renderCameraButtons();
    setCamStatus("cameraOn");
    startMotionWatch();
  }).catch(function (err) {
    cam.starting = false;
    cam.stream = null;
    renderCameraButtons();
    showCameraError(CORE.cameraErrorKind(err && err.name, window.isSecureContext, true));
  });
}

function flipCamera() {
  var cam = state.camera;
  cam.facing = CORE.nextFacingMode(cam.facing);
  if (!cam.stream) { renderCameraButtons(); return; }
  var wasRecording = cam.recording;
  stopCamera("");
  if (wasRecording) setCamStatus("clipReady");
  startCamera();
}

function takePhoto() {
  var cam = state.camera;
  var video = $("camVideo");
  if (!cam.stream || video.readyState < 2) return;
  var dims = CORE.snapshotDimensions(video.videoWidth, video.videoHeight, 1280);
  var canvas = document.createElement("canvas");
  canvas.width = dims.width; canvas.height = dims.height;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  /* Saved as the camera sees it (not mirrored), so the sign reads
     correctly to the person facing the signer. Preview is mirrored. */
  ctx.drawImage(video, 0, 0, dims.width, dims.height);
  var done = function (blob) {
    if (!blob) return;
    if (cam.photoUrl) URL.revokeObjectURL(cam.photoUrl);
    cam.photoBlob = blob;
    cam.photoUrl = URL.createObjectURL(blob);
    $("photoPreview").src = cam.photoUrl;
    $("photoDownload").href = cam.photoUrl;
    $("photoCard").hidden = false;
    setCamStatus("photoTaken");
    $("photoCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  if (canvas.toBlob) canvas.toBlob(done, "image/jpeg", 0.9);
  else {
    try {
      var dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      fetch(dataUrl).then(function (r) { return r.blob(); }).then(done).catch(function () {});
    } catch (e) {}
  }
}

function startRecording() {
  var cam = state.camera;
  if (!cam.stream || cam.recording) return;
  if (typeof MediaRecorder === "undefined") { setCamStatus("recorderUnsupported"); return; }
  var mime = CORE.pickRecorderMimeType(function (m) { return MediaRecorder.isTypeSupported(m); });
  var recorder;
  try {
    recorder = mime ? new MediaRecorder(cam.stream, { mimeType: mime }) : new MediaRecorder(cam.stream);
  } catch (e) {
    setCamStatus("recorderUnsupported");
    return;
  }
  cam.recorder = recorder;
  cam.clipMime = recorder.mimeType || mime || "";
  cam.chunks = [];
  recorder.ondataavailable = function (event) {
    if (event.data && event.data.size > 0) cam.chunks.push(event.data);
  };
  recorder.onstop = function () {
    var blob = new Blob(cam.chunks, { type: cam.clipMime || "video/webm" });
    if (cam.clipUrl) URL.revokeObjectURL(cam.clipUrl);
    cam.clipBlob = blob;
    cam.clipUrl = URL.createObjectURL(blob);
    $("clipPreview").src = cam.clipUrl;
    var ext = CORE.fileExtensionForMime(cam.clipMime);
    var download = $("clipDownload");
    download.href = cam.clipUrl;
    download.setAttribute("download", "signbridge-sign." + ext);
    $("clipCard").hidden = false;
    setCamStatus("clipReady");
    renderCameraButtons();
    $("clipCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  try { recorder.start(250); } catch (e) { setCamStatus("recorderUnsupported"); return; }
  cam.recording = true;
  cam.recordStartedAt = Date.now();
  var maxSeconds = CORE.clampClipSeconds(CORE.MAX_CLIP_SECONDS);
  $("camRecTime").textContent = CORE.formatClipTime(maxSeconds);
  renderCameraButtons();
  setCamStatus("recordingNow");
  cam.recordTimer = setInterval(function () {
    var elapsed = (Date.now() - cam.recordStartedAt) / 1000;
    var left = maxSeconds - elapsed;
    $("camRecTime").textContent = CORE.formatClipTime(Math.max(0, left));
    if (left <= 0) stopRecording();
  }, 200);
}

function shareFile(blob, filename, fallbackKey) {
  if (!blob) return;
  var file = null;
  try { file = new File([blob], filename, { type: blob.type || "application/octet-stream" }); } catch (e) {}
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: "SignBridge" }).catch(function () {});
  } else if (navigator.share && file) {
    navigator.share({ files: [file], title: "SignBridge" }).catch(function () { setCamStatus(fallbackKey); });
  } else {
    setCamStatus(fallbackKey);
  }
}

/* ---------- events ---------- */
document.querySelectorAll(".nav-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var view = btn.getAttribute("data-view");
    document.querySelectorAll(".nav-btn").forEach(function (b) { b.classList.toggle("active", b === btn); });
    document.querySelectorAll(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + view); });
    if (view !== "camera" && state.camera.stream) stopCamera("cameraStopped");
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
$("signSearch").addEventListener("input", renderSigns);

$("camStartStop").addEventListener("click", function () {
  if (state.camera.stream) stopCamera("cameraStopped");
  else startCamera();
});
$("camRetry").addEventListener("click", startCamera);
$("camFlip").addEventListener("click", flipCamera);
$("camSnapshot").addEventListener("click", takePhoto);
$("camRecord").addEventListener("click", function () {
  if (state.camera.recording) stopRecording();
  else startRecording();
});
$("camMotionToggle").addEventListener("change", startMotionWatch);
$("photoShare").addEventListener("click", function () {
  shareFile(state.camera.photoBlob, "signbridge-sign.jpg", "shareUnsupported");
});
$("photoDelete").addEventListener("click", function () {
  if (state.camera.photoUrl) URL.revokeObjectURL(state.camera.photoUrl);
  state.camera.photoBlob = null; state.camera.photoUrl = "";
  $("photoPreview").removeAttribute("src");
  $("photoCard").hidden = true;
});
$("clipShare").addEventListener("click", function () {
  var ext = CORE.fileExtensionForMime(state.camera.clipMime);
  shareFile(state.camera.clipBlob, "signbridge-sign." + ext, "shareUnsupported");
});
$("clipDelete").addEventListener("click", function () {
  if (state.camera.clipUrl) URL.revokeObjectURL(state.camera.clipUrl);
  state.camera.clipBlob = null; state.camera.clipUrl = "";
  $("clipPreview").removeAttribute("src");
  $("clipCard").hidden = true;
});
document.addEventListener("visibilitychange", function () {
  if (document.hidden && state.camera.stream) stopCamera("cameraStopped");
});
window.addEventListener("pagehide", function () {
  if (state.camera.stream) stopCamera("");
});

/* Deep link: #camera (or another view name) opens that tab. */
(function () {
  var view = (location.hash || "").replace("#", "");
  var btn = document.querySelector('.nav-btn[data-view="' + view + '"]');
  if (btn && view !== "speak") btn.click();
})();

renderAll();

if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  navigator.serviceWorker.register("sw.js").catch(function () {});
}
