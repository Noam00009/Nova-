/*
 * Nova — tests.mjs
 * Run with: node tests.mjs
 * Loads brain.js headlessly (it has a Node export guard) and checks the
 * maths, knowledge, memory, neural training, and that the code contains
 * no network calls or API keys.
 */
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const { NovaBrain, evaluateMath } = require(join(here, 'brain.js'));

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name} ${detail}`);
  }
}

console.log('Maths evaluator');
check('2 + 3 * 4 = 14 (order of operations)', evaluateMath('2+3*4') === 14);
check('(2 + 3) * 4 = 20 (brackets)', evaluateMath('(2+3)*4') === 20);
check('2 ^ 10 = 1024 (power)', evaluateMath('2^10') === 1024);
check('sqrt(144) = 12', evaluateMath('sqrt(144)') === 12);
check('10 / 4 = 2.5', evaluateMath('10/4') === 2.5);
check('division by zero throws', (() => {
  try { evaluateMath('1/0'); return false; } catch { return true; }
})());
check('arbitrary code is rejected', (() => {
  try { evaluateMath('process.exit(1)'); return false; } catch { return true; }
})());

console.log('Knowledge layer');
const brain = new NovaBrain();
check('capital of France is Paris',
  /Paris/.test(brain.reply('What is the capital of France?').text));
check('capital of Japan is Tokyo',
  /Tokyo/.test(brain.reply('capital of Japan').text));
check('greeting works',
  /Nova/.test(brain.reply('hello').text));
check('who are you is honest (no Gemini claim)',
  /tiny/i.test(brain.reply('who are you?').text) &&
  !/I am Gemini/i.test(brain.reply('who are you?').text));
check('what is gravity answered from knowledge',
  brain.reply('what is gravity?').source === 'knowledge');
check('percentage maths via chat',
  /36/.test(brain.reply('what is 15% of 240').text));
check('unit conversion 10 km in miles',
  /6\.21/.test(brain.reply('10 km in miles').text));
check('temperature conversion',
  /212/.test(brain.reply('100 celsius to fahrenheit').text));
check('joke works', brain.reply('tell me a joke').text.length > 10);
check('unknown question admits limits (no hallucination)',
  /don.t know/i.test(brain.reply('Who won the football match yesterday?').text));

console.log('Conversation memory');
brain.reply('My name is Noam');
check('remembers the user name',
  /Noam/.test(brain.reply('What is my name?').text));
brain.reply('remember that my dog is Rex');
check('remembers a taught fact',
  /Rex/.test(brain.reply('what is my dog').text));

console.log('Neural language model');
const model = brain.model;
check('vocabulary built', model.vocabSize > 100, `vocab=${model.vocabSize}`);
check('parameter count is small but real',
  model.parameterCount > 5000 && model.parameterCount < 200000,
  `params=${model.parameterCount}`);
const lossBefore = model.trainEpoch();
const lossAfter = model.train(14);
check('training reduces loss', lossAfter < lossBefore,
  `${lossBefore.toFixed(3)} -> ${lossAfter.toFixed(3)}`);
const generated = model.generate('the little robot');
check('generation produces non-empty text',
  typeof generated === 'string' && generated.trim().length > 3,
  JSON.stringify(generated));
const story = brain.reply('write a story about the sea');
check('creative request uses neural network', story.source === 'neural');

console.log('No network / no keys (source scan)');
const sources = ['brain.js', 'app.js', 'index.html', 'styles.css']
  .map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
check('no fetch() calls', !/\bfetch\s*\(/.test(sources));
check('no XMLHttpRequest', !/XMLHttpRequest/.test(sources));
check('no WebSocket', !/WebSocket/.test(sources));
check('no API key patterns',
  !/(api[_-]?key|apikey|sk-[a-z0-9]|AIza|Bearer\s)/i.test(
    // The UI honestly says "no API keys" — that phrase is fine.
    sources.replace(/no API keys/gi, '')));
check('no external URLs (http/https) in app code',
  !/https?:\/\//.test(sources.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')));

console.log('Standalone single file');
const standalonePath = join(here, 'nova-standalone.html');
check('nova-standalone.html exists', existsSync(standalonePath));
if (existsSync(standalonePath)) {
  const standalone = readFileSync(standalonePath, 'utf8');
  check('standalone is non-trivial size', statSync(standalonePath).size > 30000,
    `${statSync(standalonePath).size} bytes`);
  check('standalone inlines the brain', standalone.includes('TinyLanguageModel'));
  check('standalone inlines the CSS', standalone.includes('.composer'));
  check('standalone has no external script/style references',
    !/<script[^>]+src=/.test(standalone) && !/<link[^>]+stylesheet/.test(standalone));
  check('standalone has no external URLs',
    !/https?:\/\//.test(standalone.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
