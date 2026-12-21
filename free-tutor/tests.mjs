import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Core = require('./tutor-core.js');
const Data = require('./data.js');

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error('FAIL:', name); }
}
function eq(name, a, b) { check(name + ' (' + a + ' === ' + b + ')', a === b); }

// Arithmetic
eq('12*8', Core.evaluateArithmetic('12 * 8'), 96);
eq('precedence', Core.evaluateArithmetic('2 + 3 * 4'), 14);
eq('parentheses', Core.evaluateArithmetic('(2 + 3) * 4'), 20);
eq('division', Core.evaluateArithmetic('10 / 4'), 2.5);
eq('negative', Core.evaluateArithmetic('-5 + 3'), -2);
let threw = false;
try { Core.evaluateArithmetic('1 / 0'); } catch { threw = true; }
check('division by zero throws', threw);
threw = false;
try { Core.evaluateArithmetic('alert(1)'); } catch { threw = true; }
check('code injection rejected', threw);

// Tutor answers
let a = Core.answerQuestion('כמה זה 20% מ-50?', 'he');
eq('percent he value', a.value, 10);
eq('percent lesson', a.lesson, 'math-percentages');
a = Core.answerQuestion('What is 25% of 80?', 'en');
eq('percent en value', a.value, 20);
a = Core.answerQuestion('12 * 8', 'he');
eq('arithmetic answer', a.value, 96);
a = Core.answerQuestion('מה זה שבר?', 'he');
eq('fraction topic', a.topic, 'fractions');
check('fraction answer mentions מונה', a.text.includes('מונה'));
a = Core.answerQuestion('what is photosynthesis?', 'en');
eq('photosynthesis topic', a.topic, 'photosynthesis');
a = Core.answerQuestion('איך עובדת לולאה ב-Java?', 'he');
eq('java loop topic', a.topic, 'java-loops');
a = Core.answerQuestion('x + 5 = 12', 'en');
eq('equation x', a.value, 7);
a = Core.answerQuestion('who won the football match yesterday in Brazil?', 'en');
eq('unknown is honest', a.kind, 'unknown');
check('unknown admits limits', a.text.includes('do not know'));
a = Core.answerQuestion('', 'he');
eq('empty handled', a.kind, 'empty');

// Quiz building and scoring
const pool = Data.LESSONS.flatMap(l => l.questions);
eq('lesson count', Data.LESSONS.length, 12);
eq('subject count', Data.SUBJECTS.length, 4);
check('every lesson has 3 questions', Data.LESSONS.every(l => l.questions.length === 3));
check('every question has valid answer index',
  pool.every(q => q.answer >= 0 && q.answer < q.choices.length));
check('every lesson bilingual',
  Data.LESSONS.every(l => l.title[0] && l.title[1] && l.explain[0] && l.explain[1] && l.another[0] && l.example[0]));

let seed = 42;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const quiz = Core.buildQuiz(pool, { 'math-percentages': 5 }, 5, rng);
eq('quiz length', quiz.length, 5);
check('quiz questions unique', new Set(quiz).size === 5);
const score = Core.scoreQuiz([
  { correct: true, topic: 'a' }, { correct: false, topic: 'b' },
  { correct: false, topic: 'b' }, { correct: true, topic: 'c' }
]);
eq('score correct', score.correct, 2);
eq('score accuracy', score.accuracy, 50);
eq('score xp', score.xp, 20);
eq('weak topic first', score.weakTopics[0], 'b');

// Streaks
eq('streak first day', Core.nextStreak(null, '2026-12-21', 0), 1);
eq('streak same day', Core.nextStreak('2026-12-21', '2026-12-21', 3), 3);
eq('streak next day', Core.nextStreak('2026-12-20', '2026-12-21', 3), 4);
eq('streak broken', Core.nextStreak('2026-12-18', '2026-12-21', 3), 1);

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
