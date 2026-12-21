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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
