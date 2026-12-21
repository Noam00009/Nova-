import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const DATA = require("./data.js");
const CORE = require("./core.js");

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
eq("version marker", CORE.VERSION, "signbridge-v1.1.0");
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
