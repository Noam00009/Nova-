import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const DATA = require("./data.js");
const CORE = require("./core.js");
const SIGNS = require("./signs.js");

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error("FAIL:", name); }
}
function eq(name, a, b) { check(name + ` (got ${JSON.stringify(a)})`, JSON.stringify(a) === JSON.stringify(b)); }

// phrase data integrity
eq("data has no problems", CORE.validateData(DATA), []);
check("at least 7 categories", DATA.CATEGORIES.length >= 7);
check("at least 40 phrases", DATA.PHRASES.length >= 40);
check("arabic set present", DATA.ARABIC_PHRASES.length >= 6);
for (const c of DATA.CATEGORIES) {
  check(`category ${c.id} has phrases`, CORE.phrasesForCategory(DATA, c.id).length >= 3);
}
check("unknown category is empty", CORE.phrasesForCategory(DATA, "nope").length === 0);
check("every phrase has he+en", DATA.PHRASES.every(p => p.he && p.en));

// cleanText
eq("cleanText trims/collapses", CORE.cleanText("  שלום   עולם  "), "שלום עולם");
eq("cleanText non-string", CORE.cleanText(42), "");
check("cleanText caps length", CORE.cleanText("x".repeat(500)).length === CORE.MAX_TEXT);

// conversation
let conv = [];
conv = CORE.addMessage(conv, "deaf", "שלום", 1);
conv = CORE.addMessage(conv, "hearing", "Hello", 2);
eq("conversation has 2", conv.length, 2);
eq("conversation sides", conv.map(m => m.side), ["deaf", "hearing"]);
conv = CORE.addMessage(conv, "deaf", "   ", 3);
eq("empty message ignored", conv.length, 2);
conv = CORE.addMessage(conv, "robot", "beep", 4);
eq("bad side ignored", conv.length, 2);
let big = [];
for (let i = 0; i < 250; i++) big = CORE.addMessage(big, "deaf", "m" + i, i);
check("conversation capped", big.length <= 200);
eq("clear conversation", CORE.clearConversation(), []);

// custom phrases
let custom = [];
custom = CORE.addCustomPhrase(custom, "אני צריך מים");
custom = CORE.addCustomPhrase(custom, "תודה");
eq("custom newest first", custom, ["תודה", "אני צריך מים"]);
custom = CORE.addCustomPhrase(custom, "תודה");
eq("custom dedupes", custom, ["תודה", "אני צריך מים"]);
custom = CORE.addCustomPhrase(custom, "  ");
eq("custom ignores empty", custom.length, 2);
custom = CORE.removeCustomPhrase(custom, "תודה");
eq("custom remove", custom, ["אני צריך מים"]);

// emergency card
const card = CORE.sanitizeEmergency({ name: "  נועם ", contactName: "אמא", phone: "050-123 4567!", note: "אלרגיה לבוטנים" });
eq("emergency name trimmed", card.name, "נועם");
eq("emergency phone sanitized", card.phone, "050-1234567");
const heLines = CORE.emergencyLines(card, "he");
check("hebrew emergency says deaf", heLines[0].includes("לא שומע"));
check("hebrew emergency has contact+phone", heLines.some(l => l.includes("אמא") && l.includes("050-1234567")));
check("hebrew emergency has note", heLines.some(l => l.includes("אלרגיה")));
const enLines = CORE.emergencyLines(card, "en");
eq("english emergency first line", enLines[0], "I am deaf");
eq("empty card still has 2 lines", CORE.emergencyLines({}, "he").length, 2);
eq("sanitize junk input", CORE.sanitizeEmergency(null), { name: "", contactName: "", phone: "", note: "" });

// caption size + speech lang
eq("caption size clamps low", CORE.clampCaptionSize(5), 22);
eq("caption size clamps high", CORE.clampCaptionSize(500), 64);
eq("caption size default", CORE.clampCaptionSize("x"), 34);
eq("speech lang he", CORE.speechLangFor("he"), "he-IL");
eq("speech lang en", CORE.speechLangFor("en"), "en-US");
eq("speech lang ar", CORE.speechLangFor("ar"), "ar-SA");

// camera logic (v1.1)
eq("version marker", CORE.VERSION, "signbridge-v2.1.0");
eq("clip cap is 10s", CORE.MAX_CLIP_SECONDS, 10);
eq("clampClipSeconds caps high", CORE.clampClipSeconds(60), 10);
eq("clampClipSeconds floors low", CORE.clampClipSeconds(0), 1);
eq("clampClipSeconds default", CORE.clampClipSeconds("x"), 10);
eq("clampClipSeconds passes 7", CORE.clampClipSeconds(7), 7);

eq("camera error insecure wins", CORE.cameraErrorKind("NotAllowedError", false, true), "insecure");
eq("camera error unsupported", CORE.cameraErrorKind("", true, false), "unsupported");
eq("camera error denied", CORE.cameraErrorKind("NotAllowedError", true, true), "denied");
eq("camera error no camera", CORE.cameraErrorKind("NotFoundError", true, true), "no-camera");
eq("camera error overconstrained", CORE.cameraErrorKind("OverconstrainedError", true, true), "no-camera");
eq("camera error busy", CORE.cameraErrorKind("NotReadableError", true, true), "busy");
eq("camera error unknown", CORE.cameraErrorKind("WeirdError", true, true), "unknown");

eq("flip to back", CORE.nextFacingMode("user"), "environment");
eq("flip to front", CORE.nextFacingMode("environment"), "user");
eq("flip junk goes back", CORE.nextFacingMode(""), "environment");

eq("recorder prefers mp4", CORE.pickRecorderMimeType(m => m.includes("mp4")), "video/mp4;codecs=avc1");
eq("recorder falls to webm", CORE.pickRecorderMimeType(m => m === "video/webm"), "video/webm");
eq("recorder none supported", CORE.pickRecorderMimeType(() => false), "");
eq("recorder no checker", CORE.pickRecorderMimeType(null), "");
eq("recorder checker throws", CORE.pickRecorderMimeType(() => { throw new Error("x"); }), "");
eq("extension mp4", CORE.fileExtensionForMime("video/mp4;codecs=avc1"), "mp4");
eq("extension webm", CORE.fileExtensionForMime("video/webm;codecs=vp9"), "webm");
eq("extension junk", CORE.fileExtensionForMime(""), "webm");

eq("snapshot scales down", CORE.snapshotDimensions(1920, 1080, 1280), { width: 1280, height: 720 });
eq("snapshot keeps small", CORE.snapshotDimensions(640, 480, 1280), { width: 640, height: 480 });
eq("snapshot portrait", CORE.snapshotDimensions(720, 1280, 1280), { width: 720, height: 1280 });
eq("snapshot junk defaults", CORE.snapshotDimensions(0, 0), { width: 640, height: 480 });

eq("clip time 10", CORE.formatClipTime(10), "0:10");
eq("clip time 7", CORE.formatClipTime(7), "0:07");
eq("clip time ceil", CORE.formatClipTime(6.2), "0:07");
eq("clip time zero", CORE.formatClipTime(0), "0:00");
eq("clip time junk", CORE.formatClipTime("x"), "0:00");

// motion: identical frames = 0, black->white = 1, small change stays low
const black = new Uint8ClampedArray(64 * 48 * 4);
const white = new Uint8ClampedArray(64 * 48 * 4).fill(255);
eq("motion identical is 0", CORE.motionLevel(black, black), 0);
eq("motion black to white is 1", CORE.motionLevel(black, white), 1);
const slight = new Uint8ClampedArray(64 * 48 * 4).fill(6);
check("motion slight change is small", CORE.motionLevel(black, slight) < 0.03);
eq("motion mismatched lengths", CORE.motionLevel(black, new Uint8ClampedArray(8)), 0);
eq("motion null frames", CORE.motionLevel(null, white), 0);
eq("changed ratio identical is 0", CORE.changedPixelRatio(black, black), 0);
eq("changed ratio black to white is 1", CORE.changedPixelRatio(black, white), 1);
eq("changed ratio slight change is 0", CORE.changedPixelRatio(black, slight), 0);
const quarter = new Uint8ClampedArray(64 * 48 * 4);
for (let i = 0; i < quarter.length / 4; i += 4) { quarter[i] = 200; quarter[i+1] = 200; quarter[i+2] = 200; }
check("changed ratio quarter frame", Math.abs(CORE.changedPixelRatio(black, quarter) - 0.25) < 0.001);
eq("changed ratio mismatched", CORE.changedPixelRatio(black, new Uint8ClampedArray(8)), 0);
check("motion triggers above threshold", CORE.motionTriggered(0.05));
check("motion quiet below threshold", !CORE.motionTriggered(0.01));
check("motion junk never triggers", !CORE.motionTriggered("x"));


// signs data integrity (ISL from ISL-LEX)
eq("signs have no problems", CORE.validateSigns(SIGNS), []);
check("at least 900 signs", SIGNS.SIGNS.length >= 900);
check("sign ids unique", new Set(SIGNS.SIGNS.map(s => s.id)).size === SIGNS.SIGNS.length);
check("original 40 signs kept", SIGNS.SIGNS.slice(0, 40).every((s, i) => s.id === "sign" + (i + 1)));
check("search finds dog in Hebrew", CORE.searchSigns(SIGNS, "כלב", "all").some(s => s.en === "Dog"));
check("search finds car variant", CORE.searchSigns(SIGNS, "מכונית", "all").length >= 1);
check("animals category has many signs", CORE.signsForCategory(SIGNS, "animals").length >= 30);
{
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) CORE.searchSigns(SIGNS, "כלב", "all");
  check("search stays fast over full vocabulary", Date.now() - t0 < 2000);
}
check("all signs labelled ISL", SIGNS.SIGNS.every(s => s.lang === "ISL"));
check("every sign has source video", SIGNS.SIGNS.every(s => s.video && s.video.startsWith("https://vimeo.com/")));
check("every sign has he+en descriptions", SIGNS.SIGNS.every(s => s.descHe.length > 5 && s.descEn.length > 5));
for (const c of SIGNS.SIGN_CATEGORIES) {
  check(`sign category ${c.id} has signs`, CORE.signsForCategory(SIGNS, c.id).length >= 3);
}
eq("signs all category", CORE.signsForCategory(SIGNS, "all").length, SIGNS.SIGNS.length);
check("search finds water in Hebrew", CORE.searchSigns(SIGNS, "מים", "all").some(s => s.en === "Water"));
check("search finds water in English", CORE.searchSigns(SIGNS, "water", "all").some(s => s.he === "מים"));
check("search respects category", CORE.searchSigns(SIGNS, "מים", "greetings").length === 0);
check("search junk is empty", CORE.searchSigns(SIGNS, "zzzz", "all").length === 0);
check("validateSigns catches unlabelled sign",
  CORE.validateSigns({ SIGN_CATEGORIES: SIGNS.SIGN_CATEGORIES, SIGNS: [{ id: "x", cat: "greetings", he: "א", en: "a", descHe: "א", descEn: "a", video: "https://vimeo.com/1" }] }).length > 0);

// practice quiz logic (deterministic rand)
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (let i = 0; i < 25; i++) {
  const q = CORE.buildSignQuiz(SIGNS.SIGNS, rand);
  check("quiz has 4 options", q && q.options.length === 4);
  check("quiz options unique", new Set(q.options.map(o => o.id)).size === 4);
  check("quiz answer among options", q.options.some(o => o.id === q.answerId));
}
eq("quiz needs 4 signs", CORE.buildSignQuiz(SIGNS.SIGNS.slice(0, 3), rand), null);
let practice = CORE.sanitizePractice(null);
eq("practice starts at zero", practice, { score: 0, streak: 0, best: 0, answered: 0 });
practice = CORE.applyPracticeAnswer(practice, true);
practice = CORE.applyPracticeAnswer(practice, true);
eq("practice two correct", practice, { score: 20, streak: 2, best: 2, answered: 2 });
practice = CORE.applyPracticeAnswer(practice, false);
eq("practice wrong resets streak", practice, { score: 20, streak: 0, best: 2, answered: 3 });
eq("practice junk sanitised", CORE.sanitizePractice({ score: -5, streak: "x" }), { score: 0, streak: 0, best: 0, answered: 0 });


// gesture recognition logic (v1.3)
eq("19 gestures", CORE.GESTURES.length, 19);
check("experimental gestures labelled", CORE.GESTURES.filter(g => g.experimental).length === 12);
check("gesture ids include the MediaPipe canned set",
  ["Closed_Fist","Open_Palm","Pointing_Up","Thumb_Down","Thumb_Up","Victory","ILoveYou"]
    .every(id => CORE.gestureInfo(id)));
check("every gesture has he+en meaning and how-to",
  CORE.GESTURES.every(g => g.he && g.en && g.meaningHe && g.meaningEn && g.howHe && g.howEn));
eq("unknown gesture info is null", CORE.gestureInfo("None"), null);
eq("pickGesture picks best above threshold",
  CORE.pickGesture([[{ categoryName: "Thumb_Up", score: 0.9 }, { categoryName: "Victory", score: 0.7 }]]),
  { id: "Thumb_Up", score: 0.9 });
eq("pickGesture ignores None and low scores",
  CORE.pickGesture([[{ categoryName: "None", score: 0.99 }, { categoryName: "Thumb_Up", score: 0.4 }]]), null);
eq("pickGesture junk is null", CORE.pickGesture("nope"), null);
eq("pickGesture empty is null", CORE.pickGesture([[]]), null);
check("pickGesture across two hands",
  CORE.pickGesture([[{ categoryName: "Victory", score: 0.6 }], [{ categoryName: "Open_Palm", score: 0.8 }]]).id === "Open_Palm");
// stable hold: no confirm before 600ms, confirm at 600ms, no repeat while held
let gs = { candidate: null, since: 0, confirmedId: null };
let step = CORE.nextGestureState(gs, "Thumb_Up", 1000); gs = step.state;
check("hold: not confirmed instantly", !step.confirmed);
step = CORE.nextGestureState(gs, "Thumb_Up", 1500); gs = step.state;
check("hold: not confirmed at 500ms", !step.confirmed);
step = CORE.nextGestureState(gs, "Thumb_Up", 1600); gs = step.state;
check("hold: confirmed at 600ms", step.confirmed);
step = CORE.nextGestureState(gs, "Thumb_Up", 5000); gs = step.state;
check("hold: no repeat while held", !step.confirmed);
// switching gesture needs a fresh hold, then confirms
step = CORE.nextGestureState(gs, "Open_Palm", 5100); gs = step.state;
check("switch: not confirmed instantly", !step.confirmed);
step = CORE.nextGestureState(gs, "Open_Palm", 5700); gs = step.state;
check("switch: confirmed after hold", step.confirmed);
// brief dropout keeps the hold (grace), long loss resets
step = CORE.nextGestureState(gs, null, 5800); gs = step.state;
check("brief dropout keeps candidate", gs.candidate === "Open_Palm");
step = CORE.nextGestureState(gs, "Open_Palm", 5900); gs = step.state;
check("hold survives dropout, no double confirm", !step.confirmed);
step = CORE.nextGestureState(gs, null, 7000); gs = step.state;
check("long hand loss resets candidate", gs.candidate === null && gs.confirmedId === null);
step = CORE.nextGestureState(gs, "Open_Palm", 7100); gs = step.state;
step = CORE.nextGestureState(gs, "Open_Palm", 7700); gs = step.state;
check("same gesture confirms again after reset", step.confirmed);
check("unknown gesture never confirms", !CORE.nextGestureState(gs, "None", 99999).confirmed);
// conversation dedupe
let gconv = CORE.addGestureMessage([], "כן / טוב", 10000);
eq("gesture message added", gconv.length, 1);
gconv = CORE.addGestureMessage(gconv, "כן / טוב", 11000);
eq("gesture message deduped inside window", gconv.length, 1);
gconv = CORE.addGestureMessage(gconv, "כן / טוב", 20000);
eq("gesture message allowed after window", gconv.length, 2);
gconv = CORE.addGestureMessage(gconv, "עצור / שלום", 20500);
eq("different gesture added at once", gconv.length, 3);
eq("confidence percent", CORE.gestureConfidencePercent(0.876), 88);
eq("confidence percent clamps", CORE.gestureConfidencePercent(2), 100);
eq("confidence percent junk", CORE.gestureConfidencePercent("x"), 0);
// experimental landmark handshapes with synthetic fixtures
function handFixture(fingers, thumbOut, pinch) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6 }));
  lm[0] = { x: 0.5, y: 0.9 };
  const bases = { index: [5, 0.38], middle: [9, 0.46], ring: [13, 0.54], pinky: [17, 0.62] };
  for (const [name, [mcp, x]] of Object.entries(bases)) {
    lm[mcp] = { x, y: 0.62 };
    lm[mcp + 1] = { x, y: 0.48 };
    lm[mcp + 2] = { x, y: fingers[name] ? 0.34 : 0.52 };
    lm[mcp + 3] = { x, y: fingers[name] ? 0.22 : 0.56 };
  }
  lm[1] = { x: 0.42, y: 0.78 }; lm[2] = { x: 0.38, y: 0.68 };
  lm[3] = { x: thumbOut ? 0.24 : 0.40, y: 0.60 };
  lm[4] = pinch ? { x: lm[8].x, y: lm[8].y } : { x: thumbOut ? 0.14 : 0.44, y: thumbOut ? 0.52 : 0.62 };
  return lm;
}
eq("landmark three", CORE.classifyHandshape(handFixture({ index: 1, middle: 1, ring: 1, pinky: 0 }, false)).id, "Number_3");
eq("landmark four", CORE.classifyHandshape(handFixture({ index: 1, middle: 1, ring: 1, pinky: 1 }, false)).id, "Number_4");
eq("landmark call me", CORE.classifyHandshape(handFixture({ index: 0, middle: 0, ring: 0, pinky: 1 }, true)).id, "Call_Me");
eq("landmark ok", CORE.classifyHandshape(handFixture({ index: 1, middle: 1, ring: 1, pinky: 1 }, true, true)).id, "OK_Sign");
eq("landmark open palm is canned, not experimental",
  CORE.classifyHandshape(handFixture({ index: 1, middle: 1, ring: 1, pinky: 1 }, true)), null);
eq("landmark fist is canned, not experimental",
  CORE.classifyHandshape(handFixture({ index: 0, middle: 0, ring: 0, pinky: 0 }, false)), null);
eq("landmark victory is canned, not experimental",
  CORE.classifyHandshape(handFixture({ index: 1, middle: 1, ring: 0, pinky: 0 }, false)), null);
eq("landmark junk is null", CORE.classifyHandshape(null), null);
eq("landmark short array is null", CORE.classifyHandshape([{ x: 0, y: 0 }]), null);


// signing avatar (v1.4): sentence parsing
const av1 = CORE.parseAvatarSentence("שלום תודה", SIGNS.SIGNS);
eq("avatar hebrew two signs", av1.sequence.map(t => t.sign.he), ["שלום", "תודה"]);
eq("avatar full coverage", [av1.matched, av1.total], [2, 2]);
const av2 = CORE.parseAvatarSentence("תודה רבה", SIGNS.SIGNS);
eq("avatar toda raba is one sign", av2.sequence.map(t => t.sign.he), ["תודה"]);
eq("avatar intensifier skipped", av2.tokens[1].status, "skip");
const av3 = CORE.parseAvatarSentence("אני אוהב אותך", SIGNS.SIGNS);
eq("avatar love inflection", av3.sequence.map(t => t.sign.he), ["אני", "לאהוב"]);
eq("avatar pronoun sign kept", av3.tokens.map(t => t.status), ["sign", "sign", "skip"]);
const av4 = CORE.parseAvatarSentence("hello thank you", SIGNS.SIGNS);
eq("avatar english phrase match", av4.sequence.map(t => t.sign.he), ["שלום", "תודה"]);
const av5 = CORE.parseAvatarSentence("please help me", SIGNS.SIGNS);
check("avatar please help", av5.sequence.map(t => t.sign.he).slice(0, 2).join() === "בבקשה,לעזור");
const av6 = CORE.parseAvatarSentence("שלום מה שלומך", SIGNS.SIGNS);
eq("avatar unknown word honest", av6.tokens[2].status, "unknown");
eq("avatar unknown has no sign", av6.tokens[2].sign, null);
eq("avatar partial coverage", [av6.matched, av6.total], [2, 3]);
check("avatar coverage fraction", Math.abs(av6.coverage - 2 / 3) < 1e-9);
const av7 = CORE.parseAvatarSentence("excuse me, where is mother?", SIGNS.SIGNS);
eq("avatar excuse me phrase", av7.sequence.map(t => t.sign.he), ["סליחה", "איפה", "אמא"]);
const av8 = CORE.parseAvatarSentence("בבקשה תעזור לי", SIGNS.SIGNS);
eq("avatar hebrew variants", av8.sequence.map(t => t.sign.he), ["בבקשה", "לעזור", "לי"]);
eq("avatar empty sentence", CORE.parseAvatarSentence("   ", SIGNS.SIGNS).sequence, []);
eq("avatar junk input", CORE.parseAvatarSentence(42, SIGNS.SIGNS).total, 0);
eq("avatar no signs data", CORE.parseAvatarSentence("שלום", []).matched, 0);
const av9 = CORE.parseAvatarSentence("אני רוצה כלב", SIGNS.SIGNS);
eq("avatar new vocab dog", av9.matched, 3);
const av10 = CORE.parseAvatarSentence("הכלב בבית", SIGNS.SIGNS);
eq("avatar hebrew prefixes", av10.sequence.map(t => t.sign.he), ["כלב", "בית"]);
const av11 = CORE.parseAvatarSentence("i want a car", SIGNS.SIGNS);
eq("avatar english new vocab", [av11.matched, av11.total], [2, 2]);
const av12 = CORE.parseAvatarSentence("אמא איפה המכונית", SIGNS.SIGNS);
eq("avatar gloss variant match", av12.matched, 3);
const vocab = CORE.avatarVocabulary(SIGNS.SIGNS);
check("avatar vocab has hebrew", !!vocab["שלום"]);
check("avatar vocab has english", !!vocab["hello"]);
check("avatar vocab alias resolves", vocab["אוהב"] && vocab["אוהב"].he === "לאהוב");

// avatar poses from phonology
const byHe = {}; SIGNS.SIGNS.forEach(s => { byHe[s.he] = s; });
eq("pose toda one hand chin", [CORE.poseForSign(byHe["תודה"]).hands, CORE.poseForSign(byHe["תודה"]).location], [1, "chin"]);
eq("pose love two hands chest", [CORE.poseForSign(byHe["לאהוב"]).hands, CORE.poseForSign(byHe["לאהוב"]).location], [2, "chest"]);
eq("pose learn forehead", CORE.poseForSign(byHe["ללמוד"]).location, "forehead");
eq("pose water mouth thumb-fist", [CORE.poseForSign(byHe["מים"]).location, CORE.poseForSign(byHe["מים"]).handshape], ["mouth", "thumb-fist"]);
eq("pose pain circle repeat", [CORE.poseForSign(byHe["כאב"]).movement, CORE.poseForSign(byHe["כאב"]).repeat], ["circle", true]);
eq("pose touching is not chin", CORE.poseForSign(byHe["מצוין"]).location, "neutral");
for (const s of SIGNS.SIGNS) {
  const p = CORE.poseForSign(s);
  check("pose in stage " + s.he,
    p.left.x >= 30 && p.left.x <= 270 && p.right.x >= 30 && p.right.x <= 270 &&
    p.left.y >= 20 && p.left.y <= 300 && p.right.y >= 20 && p.right.y <= 300);
  const kf = CORE.avatarKeyframes(s);
  check("keyframes exist " + s.he, kf.frames.length >= 3);
  check("keyframes finite " + s.he, kf.frames.every(f =>
    isFinite(f.left.x) && isFinite(f.left.y) && isFinite(f.right.x) && isFinite(f.right.y)));
}
check("repeat adds frames",
  CORE.avatarKeyframes(byHe["שלום"]).frames.length > CORE.avatarKeyframes(byHe["תודה"]).frames.length);
eq("pose junk sign neutral", CORE.poseForSign(null).location, "neutral");

// avatar stepping
eq("step forward", CORE.avatarStep(0, 1, 3), 1);
eq("step clamps end", CORE.avatarStep(2, 1, 3), 2);
eq("step clamps start", CORE.avatarStep(0, -1, 3), 0);
eq("step empty", CORE.avatarStep(0, 1, 0), -1);
eq("version is v2.0.0", CORE.VERSION, "signbridge-v2.1.0");

// v1.6: library tab, robot avatar, modern black design (static checks)
const indexHtml = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const appJs = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const stylesCss = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
check("library view exists", indexHtml.includes('id="view-library"'));
check("library nav tab exists", indexHtml.includes('data-view="library"'));
check("no emergency header button", !indexHtml.includes('id="emergencyBtn"') && !appJs.includes("emergencyBtn"));
check("emergency in menu, no header button", indexHtml.includes('id="menuEmergency"') && !indexHtml.includes('id="emergencyBtn"'));
check("emergency view still exists", indexHtml.includes('id="view-emergency"'));
check("nav has exactly 4 tabs", (indexHtml.match(/class="nav-btn/g) || []).length === 4);
check("signs list lives in library", indexHtml.indexOf('id="signList"') > indexHtml.indexOf('id="view-library"'));
check("practice lives in library", indexHtml.indexOf('id="practiceBox"') > indexHtml.indexOf('id="view-library"'));
check("avatar view has no sign list", indexHtml.indexOf('id="signList"') > indexHtml.indexOf('id="view-avatar"') &&
  indexHtml.slice(indexHtml.indexOf('id="view-avatar"'), indexHtml.indexOf('id="view-library"')).indexOf('id="signList"') === -1);
check("old #learn link maps to library", appJs.includes('if (view === "learn") view = "library"'));
check("library card avatar button wired", appJs.includes("data-avatar-sign") && appJs.includes("avatarSignThis"));
check("robot avatar drawn", appJs.includes("robotShell") && appJs.includes("avatarIdleTick"));
check("modern black background", stylesCss.includes("--bg:#05070d") && stylesCss.includes("color-scheme:dark"));
check("962 signs in library data", SIGNS.SIGNS.length === 962);
check("all sign videos are clean vimeo urls", SIGNS.SIGNS.every(x => /^https:\/\/vimeo\.com\/\d+$/.test(x.video)));
check("20 sign categories", SIGNS.SIGN_CATEGORIES.length === 20);


// teachable recognition (v1.7): two hands, templates for all signs
function teachHand(cx, cy, spread = 1) {
  const lm = [];
  for (let i = 0; i < 21; i++) {
    const f = Math.floor((i - 1) / 4), j = (i - 1) % 4;
    lm.push(i === 0 ? { x: cx, y: cy } : { x: cx + (f - 1.5) * 0.035 * spread, y: cy - 0.05 - j * 0.035 });
  }
  lm[9] = { x: cx, y: cy - 0.16 };
  return lm;
}
function teachSeq(fn, n = 20) {
  return Array.from({ length: n }, (_, i) =>
    CORE.normalizeHandFrame(fn(i / (n - 1)), { mirrored: true }).vector);
}
const frameOne = CORE.normalizeHandFrame([teachHand(0.45, 0.6)], { mirrored: true });
eq("normalize one hand count", frameOne.hands, 1);
eq("normalize vector size", frameOne.vector.length, CORE.TEACH_VECTOR_SIZE);
eq("normalize presence one hand", frameOne.present, [true, false]);
const frameTwo = CORE.normalizeHandFrame([teachHand(0.3, 0.6), teachHand(0.7, 0.6)], { mirrored: true });
eq("normalize two hands count", frameTwo.hands, 2);
eq("normalize presence two hands", frameTwo.present, [true, true]);
eq("normalize junk hands", CORE.normalizeHandFrame("nope").hands, 0);
eq("normalize short hand ignored", CORE.normalizeHandFrame([[{ x: 0, y: 0 }]]).hands, 0);
// mirror invariance: same signer pose, mirrored preview vs raw, same vector
const rawHand = teachHand(0.35, 0.6);
const mirroredHand = rawHand.map(pt => ({ x: 1 - pt.x, y: pt.y }));
const vRaw = CORE.normalizeHandFrame([rawHand], { mirrored: false }).vector;
const vMir = CORE.normalizeHandFrame([mirroredHand], { mirrored: true }).vector;
check("mirror normalisation matches", CORE.teachFrameDistance(vRaw, vMir) < 0.02);
// scale/position robustness: bigger, shifted hand still close-ish in shape
const vBig = CORE.normalizeHandFrame([teachHand(0.5, 0.62, 1.4)], { mirrored: true }).vector;
check("frame distance finite", isFinite(CORE.teachFrameDistance(frameOne.vector, vBig)));
eq("frame distance junk", CORE.teachFrameDistance([1], [1, 2]), Infinity);
eq("resample fixed count", CORE.resampleSequence(teachSeq(t => [teachHand(0.45, 0.65 - 0.25 * t)]), 16).length, 16);
eq("resample empty", CORE.resampleSequence([], 16), []);
eq("resample single repeats", CORE.resampleSequence([[1, 2]], 4).length, 4);
// sequence matching: same sign close, reverse/static/two-hand far
const seqUp = teachSeq(t => [teachHand(0.45, 0.65 - 0.25 * t)]);
const seqUpAgain = teachSeq(t => [teachHand(0.52, 0.68 - 0.23 * t, 1.08)], 16);
const seqDown = teachSeq(t => [teachHand(0.45, 0.4 + 0.25 * t)]);
const seqStatic = teachSeq(() => [teachHand(0.45, 0.52)]);
const seqTwoHands = teachSeq(t => [teachHand(0.35 + 0.3 * t, 0.55), teachHand(0.65 - 0.1 * t, 0.55)]);
check("same sign sequence close", CORE.teachSequenceDistance(seqUp, seqUpAgain) < 0.15);
check("reverse sign far", CORE.teachSequenceDistance(seqUp, seqDown) > CORE.TEACH_MATCH_THRESHOLD);
check("static hand does not match moving sign well",
  CORE.teachSequenceDistance(seqUp, seqStatic) > CORE.teachSequenceDistance(seqUp, seqUpAgain) + 0.1);
check("two-hand sign far from one-hand", CORE.teachSequenceDistance(seqUp, seqTwoHands) > 0.35);
check("confidence high when close", CORE.teachConfidence(0.07) > 0.85);
check("confidence low when far", CORE.teachConfidence(0.55) < 0.3);
eq("confidence junk", CORE.teachConfidence("x"), 0);
// template store logic
const tplUp = { id: "sign1-1", signId: "sign1", he: "שלום", en: "Hello", handCount: 1, createdAt: 1, frames: seqUp };
const tplDown = { id: "sign2-1", signId: "sign2", he: "תודה", en: "Thank you", handCount: 1, createdAt: 2, frames: seqDown };
const tplTwo = { id: "sign9-1", signId: "sign9", he: "מים", en: "Water", handCount: 2, createdAt: 3, frames: seqTwoHands };
let templates = CORE.addTemplate([], tplUp);
templates = CORE.addTemplate(templates, tplDown);
templates = CORE.addTemplate(templates, tplTwo);
eq("templates stored", templates.length, 3);
eq("template frames resampled", templates[0].frames.length, CORE.TEACH_FRAME_COUNT);
eq("sanitize junk template", CORE.sanitizeTemplate({ signId: "x", frames: [] }), null);
eq("sanitize junk templates", CORE.sanitizeTemplates("nope"), []);
for (let i = 0; i < 7; i++) {
  templates = CORE.addTemplate(templates, { ...tplUp, id: "sign1-x" + i, createdAt: 10 + i });
}
eq("templates capped per sign",
  templates.filter(x => x.signId === "sign1").length, 5);
eq("trained summary signs", CORE.trainedSignSummary(templates).length, 3);
check("trained summary samples", CORE.trainedSignSummary(templates).find(x => x.signId === "sign1").samples === 5);
check("trained summary two hands", CORE.trainedSignSummary(templates).find(x => x.signId === "sign9").handCount === 2);
templates = CORE.removeTemplatesForSign(templates, "sign2");
check("remove templates for sign", !templates.some(x => x.signId === "sign2"));
// matching: accepted, top-3, unsure, threshold
const matchUp = CORE.matchTemplates(seqUpAgain, templates);
check("match accepted for taught sign", matchUp.accepted && matchUp.best.signId === "sign1");
check("match candidates top3", matchUp.candidates.length >= 1 && matchUp.candidates.length <= 3);
check("match candidates sorted", matchUp.candidates.every((c, i, a) => i === 0 || a[i - 1].distance <= c.distance));
const matchStatic = CORE.matchTemplates(seqStatic, templates);
check("static hand not confidently accepted as moving sign", !matchStatic.accepted || matchStatic.best.distance > 0.2);
eq("match no templates", CORE.matchTemplates(seqUp, []).accepted, false);
eq("match too few frames", CORE.matchTemplates(seqUp.slice(0, 3), templates).accepted, false);
// two-hand template matches two-hand signing, not one-hand
const matchTwo = CORE.matchTemplates(seqTwoHands, templates);
check("two-hand sign recognised", matchTwo.best.signId === "sign9");
// teach flow + quality
eq("teach quality full", CORE.teachSampleQuality(20, 20), 1);
eq("teach quality half", CORE.teachSampleQuality(10, 20), 0.5);
eq("teach quality junk", CORE.teachSampleQuality(5, 0), 0);
eq("teach flow select", CORE.teachFlowNext({ phase: "idle", samples: 0 }, "select").phase, "selected");
eq("teach flow record", CORE.teachFlowNext({ phase: "selected", samples: 0 }, "record").phase, "countdown");
eq("teach flow capturing", CORE.teachFlowNext({ phase: "countdown", samples: 0 }, "countdown-done").phase, "capturing");
eq("teach flow saved counts", CORE.teachFlowNext({ phase: "capturing", samples: 1 }, "capture-good"), { phase: "saved", samples: 2 });
eq("teach flow rejected", CORE.teachFlowNext({ phase: "capturing", samples: 1 }, "capture-bad").phase, "rejected");
eq("teach flow cancel", CORE.teachFlowNext({ phase: "capturing", samples: 1, signId: "sign1" }, "cancel").phase, "selected");
// stabilizer accepts trained ids, still rejects None
let tgs = { candidate: null, since: 0, confirmedId: null };
let tstep = CORE.nextGestureState(tgs, "trained:sign1", 1000); tgs = tstep.state;
tstep = CORE.nextGestureState(tgs, "trained:sign1", 1700);
check("trained sign confirms after hold", tstep.confirmed);
// v1.7 static checks: two hands + teach UI wired
check("recognizer configured for two hands", appJs.includes("numHands: 2"));
check("teach card exists", indexHtml.includes('id="teachCard"') && indexHtml.includes('id="teachSearch"'));
check("hand count badge exists", indexHtml.includes('id="handCountBadge"'));
check("teach templates stored in IndexedDB", appJs.includes("indexedDB.open") && appJs.includes("signbridge-teach"));
check("library card can teach sign", appJs.includes("data-teach-sign"));
check("both hands drawn", appJs.includes("list.slice(0, 2).forEach"));
check("version v2 in index (a)", indexHtml.includes("signbridge-v2.1.0"));


// dynamic two-hand motion gestures (v1.8): trajectory detectors with
// synthetic landmark-path fixtures, positives and near-miss negatives.
eq("20 dynamic gestures", CORE.DYNAMIC_GESTURES.length, 20);
eq("39 built-in gestures total", CORE.BUILTIN_GESTURE_COUNT, 39);
check("dynamic gestures labelled", CORE.DYNAMIC_GESTURES.every(g =>
  g.dynamic && g.he && g.en && g.meaningHe && g.meaningEn && g.howHe && g.howEn));
check("most dynamic gestures need two hands",
  CORE.DYNAMIC_GESTURES.filter(g => g.twoHands).length >= 10);
check("dynamic ids unique and distinct from static",
  new Set([...CORE.GESTURES, ...CORE.DYNAMIC_GESTURES].map(g => g.id)).size === 39);
eq("gestureInfo resolves dynamic", CORE.gestureInfo("Motion_Clap").he, "מחיאת כפיים");
eq("dynamicGestureInfo rejects static", CORE.dynamicGestureInfo("Thumb_Up"), null);

const mHand = (x, y, open = true, size = 0.12) => ({ x, y, open, size });
const mSeq = (n, fn, dt = 100) => Array.from({ length: n }, (_, i) =>
  ({ t: i * dt, hands: fn(i / (n - 1), i) }));
const dynId = frames => { const r = CORE.detectMotionGesture(frames); return r && r.id; };

// positives: one trajectory per detector
eq("clap detected", dynId(mSeq(21, t => {
  const d = 0.38 - 0.26 * Math.abs(Math.sin(t * Math.PI * 2));
  return [mHand(0.5 - d / 2, 0.5), mHand(0.5 + d / 2, 0.5)];
})), "Motion_Clap");
eq("wave detected", dynId(mSeq(21, t => [mHand(0.5 + 0.18 * Math.sin(t * Math.PI * 4), 0.35)])), "Motion_Wave");
eq("come here detected", dynId(mSeq(21, t =>
  [mHand(0.5, 0.55, true, 0.10 + 0.07 * Math.abs(Math.sin(t * Math.PI * 2)))])), "Motion_Come");
eq("stop push detected", dynId(mSeq(21, t =>
  [mHand(0.35, 0.5, true, 0.08 + 0.07 * t), mHand(0.65, 0.5, true, 0.08 + 0.07 * t)])), "Motion_StopPush");
eq("hands up detected", dynId(mSeq(16, t =>
  [mHand(0.35, 0.75 - 0.5 * t), mHand(0.65, 0.75 - 0.5 * t)])), "Motion_HandsUp");
eq("hands down detected", dynId(mSeq(16, t =>
  [mHand(0.35, 0.25 + 0.5 * t), mHand(0.65, 0.25 + 0.5 * t)])), "Motion_HandsDown");
eq("yes bob detected", dynId(mSeq(21, t => {
  const y = 0.5 + 0.09 * Math.sin(t * Math.PI * 4);
  return [mHand(0.38, y), mHand(0.62, y)];
})), "Motion_YesBob");
eq("no shake detected", dynId(mSeq(21, t => {
  const x = 0.5 + 0.12 * Math.sin(t * Math.PI * 4);
  return [mHand(x - 0.12, 0.5), mHand(x + 0.12, 0.5)];
})), "Motion_NoShake");
eq("hug detected", dynId(mSeq(16, t =>
  [mHand(0.15 + 0.32 * t, 0.45), mHand(0.85 - 0.32 * t, 0.45)])), "Motion_Hug");
eq("big detected", dynId(mSeq(16, t =>
  [mHand(0.42 - 0.3 * t, 0.5), mHand(0.58 + 0.3 * t, 0.5)])), "Motion_Big");
eq("small detected", dynId(mSeq(16, t =>
  [mHand(0.18 + 0.17 * t, 0.55), mHand(0.82 - 0.17 * t, 0.55)])), "Motion_Small");
eq("circle detected", dynId(mSeq(25, t => {
  const a = t * Math.PI * 2;
  return [mHand(0.5 + 0.16 * Math.cos(a), 0.5 + 0.16 * Math.sin(a)),
          mHand(0.5 - 0.16 * Math.cos(a), 0.5 - 0.16 * Math.sin(a))];
})), "Motion_Circle");
eq("circle reverse direction detected", dynId(mSeq(25, t => {
  const a = -t * Math.PI * 2;
  return [mHand(0.5 + 0.16 * Math.cos(a), 0.5 + 0.16 * Math.sin(a)),
          mHand(0.5 - 0.16 * Math.cos(a), 0.5 - 0.16 * Math.sin(a))];
})), "Motion_Circle");
check("dynamic scores are sane", (() => {
  const r = CORE.detectMotionGesture(mSeq(21, t => {
    const d = 0.38 - 0.26 * Math.abs(Math.sin(t * Math.PI * 2));
    return [mHand(0.5 - d / 2, 0.5), mHand(0.5 + d / 2, 0.5)];
  }));
  return r && r.score >= 0.55 && r.score <= 0.95 && r.hands === 2;
})());

// negatives: static, one hand where two are needed, wrong pattern
eq("static two hands is not motion", dynId(mSeq(21, () => [mHand(0.35, 0.5), mHand(0.65, 0.5)])), null);
eq("static one open palm is not motion", dynId(mSeq(21, () => [mHand(0.5, 0.4)])), null);
eq("one hand up is not hands-up", dynId(mSeq(16, t => [mHand(0.5, 0.75 - 0.5 * t)])), null);
eq("one hand moving in-out is not clap", dynId(mSeq(21, t =>
  [mHand(0.5 + 0.15 * Math.sin(t * Math.PI * 4), 0.5)])), "Motion_Wave");
eq("single sweep is not wave (no reversal)", dynId(mSeq(16, t => [mHand(0.3 + 0.4 * t, 0.35)])), null);
eq("closed fist waving is not wave", dynId(mSeq(21, t =>
  [mHand(0.5 + 0.18 * Math.sin(t * Math.PI * 4), 0.35, false)])), null);
eq("hands meeting once is not clap", dynId(mSeq(16, t =>
  [mHand(0.2 + 0.26 * t, 0.5), mHand(0.8 - 0.26 * t, 0.5)])), "Motion_Hug");
eq("small jitter is not motion", dynId(mSeq(21, t =>
  [mHand(0.35 + 0.01 * Math.sin(t * 40), 0.5), mHand(0.65, 0.5 + 0.01 * Math.cos(t * 40))])), null);
eq("too short window is not motion", dynId(mSeq(5, t =>
  [mHand(0.35, 0.75 - 0.5 * t), mHand(0.65, 0.75 - 0.5 * t)])), null);
eq("empty frames is not motion", dynId([]), null);
eq("junk frames is not motion", dynId([{ t: "x" }, null, 42]), null);
// both hands waving together is a shake, not a one-hand wave
eq("both hands side to side is no-shake not wave", dynId(mSeq(21, t => {
  const x = 0.5 + 0.12 * Math.sin(t * Math.PI * 4);
  return [mHand(x - 0.12, 0.5), mHand(x + 0.12, 0.5)];
})), "Motion_NoShake");

// motion frame extraction + live motion level
const lmHand = (wx, wy) => Array.from({ length: 21 }, (_, i) =>
  ({ x: wx + (i % 5) * 0.01, y: wy - Math.floor(i / 5) * 0.02 }));
const mf = CORE.motionFrame([lmHand(0.3, 0.6), lmHand(0.7, 0.6)], { mirrored: true, at: 123 });
eq("motionFrame keeps two hands", mf.hands.length, 2);
eq("motionFrame timestamp", mf.t, 123);
check("motionFrame mirror-corrects x", mf.hands[0].x > 0.6 && mf.hands[1].x < 0.4);
check("motionFrame size positive", mf.hands.every(h => h.size > 0));
eq("motionFrame junk hands dropped", CORE.motionFrame([null, [{ x: 1 }]], {}).hands.length, 0);
check("handMotionLevel moving > static",
  CORE.handMotionLevel(mSeq(21, t => [mHand(0.3 + 0.4 * t, 0.5)])) >
  CORE.handMotionLevel(mSeq(21, () => [mHand(0.5, 0.5)])) + 0.02);
eq("handMotionLevel static is zero", CORE.handMotionLevel(mSeq(21, () => [mHand(0.5, 0.5)])), 0);
eq("countReversals counts direction changes",
  CORE.countReversals([0, 1, 2, 1, 0, 1, 2], 0.5), 2);
eq("countReversals ignores jitter", CORE.countReversals([0, 0.1, 0, 0.1, 0], 0.5), 0);

// motion confirm guard: fires once, locked until it disappears
let ms = { lockedId: null, lockedAt: 0 };
let mstep = CORE.nextMotionState(ms, "Motion_Clap", 1000); ms = mstep.state;
check("motion confirms first time", mstep.confirmed);
mstep = CORE.nextMotionState(ms, "Motion_Clap", 1500); ms = mstep.state;
check("motion does not re-confirm while held in window", !mstep.confirmed);
mstep = CORE.nextMotionState(ms, null, 1600); ms = mstep.state;
mstep = CORE.nextMotionState(ms, "Motion_Clap", 1700); ms = mstep.state;
check("motion confirms again after disappearing", mstep.confirmed);
mstep = CORE.nextMotionState(ms, "Motion_Clap", 1700 + 2700);
check("motion confirms again after cooldown", mstep.confirmed);

// priority: taught > dynamic > static (still) > unsure; moving suppresses static
eq("priority trained wins", CORE.recognitionPriority(
  { trainedAccepted: true, dynamic: true, staticGesture: true, moving: true }), "trained");
eq("priority dynamic beats static mid-motion", CORE.recognitionPriority(
  { dynamic: true, staticGesture: true, moving: true }), "dynamic");
eq("priority static when still", CORE.recognitionPriority(
  { staticGesture: true, moving: false }), "static");
eq("priority moving suppresses static", CORE.recognitionPriority(
  { staticGesture: true, moving: true }), "moving");
eq("priority unsure shown not guessed", CORE.recognitionPriority(
  { trainedUnsure: true, staticGesture: true, moving: true }), "unsure");
eq("priority nothing", CORE.recognitionPriority({}), null);

// teach capture durations + two-hand quality gate
eq("teach capture short", CORE.teachCaptureMs(2200), 2200);
eq("teach capture long for motion signs", CORE.teachCaptureMs(3500), 3500);
eq("teach capture junk falls back", CORE.teachCaptureMs("banana"), 2200);
eq("teach capture string value", CORE.teachCaptureMs("3500"), 3500);
check("teach quality ok one-hand sign",
  CORE.teachQualityOk({ quality: 0.9, frames: 20, needsTwoHands: false, twoHandFraction: 0 }));
check("teach quality ok two-hand sign with two hands",
  CORE.teachQualityOk({ quality: 0.9, frames: 20, needsTwoHands: true, twoHandFraction: 0.8 }));
check("teach quality rejects two-hand sign seen with one hand",
  !CORE.teachQualityOk({ quality: 0.9, frames: 20, needsTwoHands: true, twoHandFraction: 0.2 }));
check("teach quality rejects low visibility",
  !CORE.teachQualityOk({ quality: 0.4, frames: 20, needsTwoHands: false, twoHandFraction: 1 }));
check("teach quality rejects too few frames",
  !CORE.teachQualityOk({ quality: 1, frames: 4, needsTwoHands: false, twoHandFraction: 1 }));

// v1.8 static checks: motion UI wired
check("motion live badge exists", indexHtml.includes('id="motionLiveBadge"'));
check("teach duration selector exists", indexHtml.includes('id="teachDuration"') &&
  indexHtml.includes('value="3500"'));
check("dynamic guide group wired", appJs.includes("dynamicGuideTitle") &&
  appJs.includes("CORE.DYNAMIC_GESTURES"));
check("motion detector wired in loop", appJs.includes("CORE.detectMotionGesture(g.motionBuffer, { sensitivity: g.sensitivity })"));
check("priority wired in loop", appJs.includes("CORE.recognitionPriority"));
check("version v2 in index (b)", indexHtml.includes("signbridge-v2.1.0"));
check("39 gestures in copy", appJs.includes("39 מחוות") && appJs.includes("39 built-in"));


/* v2 simplification + new features */
check("talk segments exist", indexHtml.includes('id="talkSegments"') && (indexHtml.match(/class="seg-btn/g)||[]).length===3);
check("menu sheet exists", indexHtml.includes('id="menuSheet"') && indexHtml.includes('id="menuSound"'));
check("onboarding exists", indexHtml.includes('id="onboarding"'));
check("quick replies container", indexHtml.includes('id="quickReplies"'));
eq("quick replies count", CORE.QUICK_REPLIES.length, 6);
check("export text", CORE.conversationExportText([{side:"deaf",text:"שלום"},{side:"hearing",text:"היי"}],"he").includes("אני: שלום"));
eq("sound rms silence", CORE.soundRms(new Float32Array([0,0,0])), 0);
check("loud detection", CORE.isLoudSound(0.3) && !CORE.isLoudSound(0.05));
check("secondary folds exist", (indexHtml.match(/<details/g)||[]).length>=8);

/* v2.1 camera: more signs, framing, sensitivity, fixes */
const shiftHand = (lm, dx, dy) => lm.map(pt => ({ x: pt.x + dx, y: pt.y + dy }));
const pointHand = (tipX, tipY) => {
  const lm = handFixture({ index: 1, middle: 0, ring: 0, pinky: 0 }, false);
  lm[6] = { x: 0.5 + (tipX - 0.5) * 0.45, y: 0.9 + (tipY - 0.9) * 0.45 };
  lm[8] = { x: tipX, y: tipY };
  return lm;
};
eq("point left", CORE.classifyHandshape(pointHand(0.05, 0.78)).id, "Point_Left");
eq("point right", CORE.classifyHandshape(pointHand(0.95, 0.78)).id, "Point_Right");
eq("point down", CORE.classifyHandshape(pointHand(0.5, 1.25)).id, "Point_Down");
eq("letter L", CORE.classifyHandshape(handFixture({ index: 1, middle: 0, ring: 0, pinky: 0 }, true)).id, "Letter_L");
eq("rock on", CORE.classifyHandshape(handFixture({ index: 1, middle: 0, ring: 0, pinky: 1 }, false)).id, "Rock_On");
const cHand = handFixture({ index: 0, middle: 0, ring: 0, pinky: 0 }, true);
[8, 12, 16, 20].forEach(i => { cHand[i] = { x: cHand[i].x, y: 0.46 }; });
cHand[4] = { x: 0.18, y: 0.52 };
eq("letter C cup", CORE.classifyHandshape(cHand).id, "Letter_C");
const openHand = () => handFixture({ index: 1, middle: 1, ring: 1, pinky: 1 }, true);
eq("prayer two hands", CORE.classifyTwoHandStatic(
  [shiftHand(openHand(), -0.04, 0), shiftHand(openHand(), 0.04, 0)]).id, "Prayer");
const heartA = openHand(), heartB = openHand();
heartA[8] = { x: 0.62, y: 0.3 }; heartB[8] = { x: 0.4, y: 0.3 };
heartA[4] = { x: 0.62, y: 0.55 }; heartB[4] = { x: 0.4, y: 0.55 };
eq("heart hands", CORE.classifyTwoHandStatic(
  [shiftHand(heartA, -0.12, 0), shiftHand(heartB, 0.12, 0)]).id, "Heart_Hands");
eq("two-hand static junk", CORE.classifyTwoHandStatic([openHand()]), null);
eq("two-hand far apart is null", CORE.classifyTwoHandStatic(
  [shiftHand(openHand(), -0.3, 0), shiftHand(openHand(), 0.3, 0)]), null);

// framing feedback
eq("framing dark", CORE.framingFeedback([openHand()], 0.05), "dark");
eq("framing no hands", CORE.framingFeedback([], 0.6), "no-hands");
eq("framing good", CORE.framingFeedback([shiftHand(openHand(), 0, -0.1)], 0.6), "good");
eq("framing edge", CORE.framingFeedback([shiftHand(openHand(), -0.45, 0)], 0.6), "edge");
const tinyHand = openHand().map(pt => ({ x: 0.5 + (pt.x - 0.5) * 0.15, y: 0.5 + (pt.y - 0.5) * 0.15 }));
eq("framing too far", CORE.framingFeedback([tinyHand], 0.6), "too-far");
const hugeHand = openHand().map(pt => ({ x: 0.5 + (pt.x - 0.5) * 1.6, y: 0.5 + (pt.y - 0.5) * 1.6 }));
eq("framing too close", CORE.framingFeedback([hugeHand], 0.6), "too-close");

// hand slot stability + smoothing
const slotPrev = [{ x: 0.3, y: 0.5 }, { x: 0.7, y: 0.5 }];
const swapped = CORE.assignHandSlots(slotPrev,
  [shiftHand(lmHand(0.68, 0.6), 0, 0), shiftHand(lmHand(0.28, 0.6), 0, 0)]);
check("hand slots un-swap", swapped[0][0].x < swapped[1][0].x);
const smoothed = CORE.smoothHandLandmarks([{ x: 0, y: 0 }], [{ x: 1, y: 1 }], 0.5);
eq("landmark smoothing midpoint", [smoothed[0].x, smoothed[0].y], [0.5, 0.5]);

// new motion signs
const mHand2 = (x, y, open = true, size = 0.12, extra = {}) =>
  Object.assign({ x, y, open, size, fingers: open ? 5 : 1, pinch: 1.2, thumb: false }, extra);
eq("thank you detected", dynId(mSeq(16, t =>
  [mHand2(0.5, 0.35 + 0.27 * t, true, 0.1 + 0.045 * t)])), "Motion_ThankYou");
eq("thank you closed fist is not thank-you", dynId(mSeq(16, t =>
  [mHand2(0.5, 0.35 + 0.27 * t, false, 0.1 + 0.045 * t)])), null);
eq("eat detected", dynId(mSeq(21, t =>
  [mHand2(0.5, 0.38 + 0.06 * Math.sin(t * Math.PI * 4), false, 0.11, { pinch: 0.3 })])), "Motion_Eat");
eq("eat without pinch is not eat", dynId(mSeq(21, t =>
  [mHand2(0.5, 0.38 + 0.06 * Math.sin(t * Math.PI * 4), false, 0.11, { pinch: 1.4 })])) !== "Motion_Eat", true);
eq("drink detected", dynId(mSeq(21, t => {
  const y = 0.68 - 0.3 * Math.sin(t * Math.PI);
  return [mHand2(0.5, y, false, 0.11, { thumb: true })];
})), "Motion_Drink");
eq("sleep detected", dynId(mSeq(16, t => {
  const mid = 0.5 + 0.26 * t;
  return [mHand2(mid - 0.06, 0.38), mHand2(mid + 0.06, 0.38)];
})), "Motion_Sleep");
eq("book detected", dynId(mSeq(16, t =>
  [mHand2(0.44 - 0.2 * t, 0.62), mHand2(0.56 + 0.2 * t, 0.62)])), "Motion_Book");
eq("help detected", dynId(mSeq(16, t =>
  [mHand2(0.44, 0.72 - 0.27 * t, false), mHand2(0.56, 0.74 - 0.27 * t)])), "Motion_Help");
eq("please circle detected", dynId(mSeq(25, t => {
  const a = t * Math.PI * 2;
  return [mHand2(0.5 + 0.09 * Math.cos(a), 0.55 + 0.09 * Math.sin(a))];
})), "Motion_Please");
eq("go push detected", dynId(mSeq(16, t =>
  [mHand2(0.5, 0.5, true, 0.08 + 0.07 * t)])), "Motion_Go");

// sensitivity: small wave needs high sensitivity
const smallWave = mSeq(21, t => [mHand2(0.5 + 0.095 * Math.sin(t * Math.PI * 4), 0.35)]);
eq("small wave missed at normal sensitivity", dynId(smallWave), null);
eq("small wave caught at high sensitivity",
  (CORE.detectMotionGesture(smallWave, { sensitivity: "high" }) || {}).id, "Motion_Wave");
// pause before the sign no longer dilutes detection (sub-windows)
const pauseThenClap = [
  ...mSeq(14, () => [mHand2(0.31, 0.5), mHand2(0.69, 0.5)]),
  ...mSeq(16, t => {
    const d = 0.38 - 0.26 * Math.abs(Math.sin(t * Math.PI * 2));
    return [mHand2(0.5 - d / 2, 0.5), mHand2(0.5 + d / 2, 0.5)];
  }).map(f => ({ t: f.t + 1400, hands: f.hands }))
];
eq("clap after pause detected", dynId(pauseThenClap), "Motion_Clap");
// strong static confirms even while moving a little
eq("priority strong static while moving", CORE.recognitionPriority(
  { staticGesture: true, staticScore: 0.9, moving: true }), "static");
eq("teach capture extra long", CORE.teachCaptureMs(4500), 4500);
// v2.1 UI wiring
check("framing badge exists", indexHtml.includes('id="framingBadge"'));
check("sensitivity control exists", indexHtml.includes('id="gestureSensitivity"'));
check("test mode exists", indexHtml.includes('id="gestureTestMode"') &&
  indexHtml.includes('id="gestureTestPanel"'));
check("sensitivity wired", appJs.includes("gestureSensitivity") &&
  appJs.includes("sensitivity: g.sensitivity"));
check("framing wired", appJs.includes("CORE.framingFeedback"));
check("two-hand static wired", appJs.includes("CORE.classifyTwoHandStatic"));
check("hand slots wired", appJs.includes("CORE.assignHandSlots"));
check("portrait camera constraints", appJs.includes("aspectRatio: { ideal: 0.75 }"));
check("version v2.1 in index", indexHtml.includes("signbridge-v2.1.0"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
