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
eq("version marker", CORE.VERSION, "signbridge-v1.6.1");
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
eq("11 gestures", CORE.GESTURES.length, 11);
check("experimental gestures labelled", CORE.GESTURES.filter(g => g.experimental).length === 4);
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
// losing the hand resets, same gesture can confirm again
step = CORE.nextGestureState(gs, null, 5800); gs = step.state;
check("hand lost resets candidate", gs.candidate === null && gs.confirmedId === null);
step = CORE.nextGestureState(gs, "Open_Palm", 5900); gs = step.state;
step = CORE.nextGestureState(gs, "Open_Palm", 6500); gs = step.state;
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
eq("version is v1.6.1", CORE.VERSION, "signbridge-v1.6.1");

// v1.6: library tab, robot avatar, modern black design (static checks)
const indexHtml = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const appJs = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const stylesCss = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
check("library view exists", indexHtml.includes('id="view-library"'));
check("library nav tab exists", indexHtml.includes('data-view="library"'));
check("no emergency header button", !indexHtml.includes('id="emergencyBtn"') && !appJs.includes("emergencyBtn"));
check("quiet emergency link exists", indexHtml.includes('id="emergencyLink"') && appJs.includes('$("emergencyLink")'));
check("emergency view still exists", indexHtml.includes('id="view-emergency"'));
check("nav has exactly 6 tabs", (indexHtml.match(/class="nav-btn/g) || []).length === 6);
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
