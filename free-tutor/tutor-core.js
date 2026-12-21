/* TutorFree core logic: safe arithmetic, rule-based tutor answers, quiz helpers.
   Pure functions, no DOM. Works in browser (window.TutorCore) and Node (module.exports).
   Honest scope: this is a rule-based tutor, not a large AI model. */
(function (global) {
  'use strict';

  /* ---------- Safe arithmetic (recursive descent, no eval) ---------- */
  function tokenize(expr) {
    var tokens = [], i = 0, c;
    while (i < expr.length) {
      c = expr[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (/[0-9.]/.test(c)) {
        var num = '';
        while (i < expr.length && /[0-9.]/.test(expr[i])) { num += expr[i++]; }
        if ((num.match(/\./g) || []).length > 1) throw new Error('bad number');
        tokens.push({ t: 'num', v: parseFloat(num) });
        continue;
      }
      if ('+-*/()'.indexOf(c) >= 0) { tokens.push({ t: c }); i++; continue; }
      throw new Error('bad char ' + c);
    }
    return tokens;
  }

  function evaluateArithmetic(expr) {
    if (typeof expr !== 'string') throw new Error('not a string');
    var clean = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').replace(/−/g, '-');
    if (!/^[0-9+\-*/().\s]+$/.test(clean)) throw new Error('unsupported characters');
    var tokens = tokenize(clean), pos = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }
    function parseExpr() {
      var v = parseTerm();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        var op = next().t, rhs = parseTerm();
        v = op === '+' ? v + rhs : v - rhs;
      }
      return v;
    }
    function parseTerm() {
      var v = parseFactor();
      while (peek() && (peek().t === '*' || peek().t === '/')) {
        var op = next().t, rhs = parseFactor();
        if (op === '/' && rhs === 0) throw new Error('division by zero');
        v = op === '*' ? v * rhs : v / rhs;
      }
      return v;
    }
    function parseFactor() {
      var tok = next();
      if (!tok) throw new Error('unexpected end');
      if (tok.t === '-') return -parseFactor();
      if (tok.t === '+') return parseFactor();
      if (tok.t === 'num') return tok.v;
      if (tok.t === '(') {
        var v = parseExpr();
        var close = next();
        if (!close || close.t !== ')') throw new Error('missing )');
        return v;
      }
      throw new Error('unexpected token');
    }
    var result = parseExpr();
    if (pos !== tokens.length) throw new Error('trailing tokens');
    if (!isFinite(result)) throw new Error('not finite');
    return Math.round(result * 1e10) / 1e10;
  }

  function extractArithmetic(text) {
    var m = String(text).match(/-?\d[\d\s.+\-*/()×÷−]*\d\)?|-?\d/);
    if (!m) return null;
    var expr = m[0].trim();
    if (!/[+\-*/×÷]/.test(expr.replace(/^-/, ''))) return null;
    return expr;
  }

  /* ---------- Rule-based tutor topics ---------- */
  var TOPICS = [
    { id: 'fractions', lesson: 'math-fractions',
      keys: ['fraction', 'שבר', 'שברים', 'מונה', 'מכנה', 'numerator', 'denominator'],
      he: 'שבר הוא חלק משלם. המספר למעלה (מונה) אומר כמה חלקים לקחנו, והמספר למטה (מכנה) אומר לכמה חלקים חילקנו את השלם. למשל 3/4: חילקנו ל-4 חלקים שווים ולקחנו 3. כדי לחבר שברים עם מכנה שונה, קודם מוצאים מכנה משותף.',
      en: 'A fraction is part of a whole. The top number (numerator) says how many parts we took, the bottom number (denominator) says into how many equal parts we cut the whole. For 3/4: cut into 4, take 3. To add fractions with different denominators, first find a common denominator.' },
    { id: 'percentages', lesson: 'math-percentages',
      keys: ['percent', 'אחוז', 'אחוזים', '%'],
      he: 'אחוז הוא חלק מתוך 100. כדי למצוא כמה זה 20% מ-50: הופכים את האחוז לשבר 20/100, מצמצמים ל-1/5, ואז 50 חלקי 5 שווה 10. טריק מהיר: 10% זה פשוט לחלק ב-10.',
      en: 'A percent is a part out of 100. To find 20% of 50: write 20/100, simplify to 1/5, then 50 divided by 5 is 10. Quick trick: 10% is just dividing by 10.' },
    { id: 'equations', lesson: 'math-equations',
      keys: ['equation', 'משוואה', 'משוואות', 'נעלם', 'solve for x', 'x =', 'x='],
      he: 'במשוואה המטרה היא להשאיר את x לבד בצד אחד. עושים את אותה פעולה על שני הצדדים. למשל x + 5 = 12: מחסרים 5 משני הצדדים ומקבלים x = 7. תמיד בודקים בסוף בהצבה.',
      en: 'In an equation the goal is to leave x alone on one side. Do the same operation to both sides. For x + 5 = 12: subtract 5 from both sides and get x = 7. Always check by substituting back.' },
    { id: 'present-simple', lesson: 'english-present',
      keys: ['present simple', 'הווה פשוט', 'present tense'],
      he: 'Present Simple משתמשים להרגלים ועובדות: I play, you play, we play, they play. אבל עם he/she/it מוסיפים s לפועל: He plays, She reads. מילות זמן: always, usually, every day.',
      en: 'Use Present Simple for habits and facts: I play, you play, we play, they play. With he/she/it add s to the verb: He plays, She reads. Time words: always, usually, every day.' },
    { id: 'past-simple', lesson: 'english-past',
      keys: ['past simple', 'עבר פשוט', 'past tense'],
      he: 'Past Simple מספר על משהו שנגמר בעבר. לרוב הפעלים מוסיפים ed: play → played, watch → watched. יש פעלים חריגים שחייבים לזכור: go → went, see → saw, have → had.',
      en: 'Past Simple talks about finished past actions. Most verbs add ed: play → played, watch → watched. Some are irregular and must be memorised: go → went, see → saw, have → had.' },
    { id: 'photosynthesis', lesson: 'science-photosynthesis',
      keys: ['photosynthesis', 'פוטוסינתזה', 'פוטוסינטזה'],
      he: 'פוטוסינתזה היא הדרך שבה צמח מייצר אוכל. הצמח לוקח מים מהאדמה, פחמן דו-חמצני מהאוויר ואור מהשמש, ומייצר סוכר (אוכל) וחמצן שאנחנו נושמים. זה קורה בעלים, בחומר הירוק שנקרא כלורופיל.',
      en: 'Photosynthesis is how a plant makes its food. The plant takes water from the soil, carbon dioxide from the air and light from the sun, and makes sugar (food) plus the oxygen we breathe. It happens in leaves, in the green material called chlorophyll.' },
    { id: 'gravity', lesson: 'science-gravity',
      keys: ['gravity', 'כבידה', 'גרביטציה', 'נופל', 'fall down'],
      he: 'כבידה היא כוח שמושך דברים זה לזה. כדור הארץ גדול מאוד, אז הוא מושך אותנו למטה, ולכן דברים נופלים לרצפה ולא עפים לחלל. על הירח הכבידה חלשה יותר, אז קופצים שם גבוה יותר.',
      en: 'Gravity is a force that pulls things towards each other. Earth is huge, so it pulls us down, which is why things fall to the floor instead of floating away. The Moon has weaker gravity, so you can jump higher there.' },
    { id: 'water-cycle', lesson: 'science-water',
      keys: ['water cycle', 'מחזור המים', 'אידוי', 'evaporation', 'rain', 'גשם'],
      he: 'מחזור המים: השמש מחממת מים בים ובאגמים, הם מתאדים ועולים למעלה, מתקררים והופכים לעננים, ואז יורדים כגשם וחוזרים לים. ככה אותם מים מסתובבים שוב ושוב.',
      en: 'The water cycle: the sun heats water in seas and lakes, it evaporates and rises, cools into clouds, then falls as rain and returns to the sea. The same water goes round and round.' },
    { id: 'java-loops', lesson: 'java-loops',
      keys: ['loop', 'לולאה', 'לולאות', 'while', 'for loop'],
      he: 'לולאה חוזרת על קוד כמה פעמים. ב-Java, לולאת for מתאימה כשידוע כמה פעמים חוזרים: for (int i = 0; i < 5; i++) { } רצה 5 פעמים. לולאת while מתאימה כשחוזרים עד שתנאי משתנה, למשל עד שהמשתמש מכניס -1.',
      en: 'A loop repeats code. In Java, a for loop fits when you know how many repeats: for (int i = 0; i < 5; i++) { } runs 5 times. A while loop fits when you repeat until a condition changes, for example until the user enters -1.' },
    { id: 'java-variables', lesson: 'java-variables',
      keys: ['variable', 'משתנה', 'משתנים', 'int ', 'double ', 'string '],
      he: 'משתנה הוא קופסה עם שם ששומרת ערך. ב-Java כותבים את הסוג ואז את השם: int age = 15; למספר שלם, double price = 9.5; למספר עם נקודה, String name = "Noam"; לטקסט. שימו לב: String מתחיל באות גדולה.',
      en: 'A variable is a named box that stores a value. In Java write the type then the name: int age = 15; for a whole number, double price = 9.5; for a decimal, String name = "Noam"; for text. Note: String starts with a capital letter.' },
    { id: 'java-conditions', lesson: 'java-conditions',
      keys: ['if ', 'תנאי', 'תנאים', 'condition', 'else'],
      he: 'תנאי if בודק אם משהו נכון, ורק אז מריץ את הקוד שבתוכו. למשל: if (age >= 18) { } . אם התנאי לא נכון, אפשר להוסיף else לקוד אחר. שימו לב: להשוואה משתמשים ב-== ולא ב-= אחד.',
      en: 'An if condition checks whether something is true, and only then runs the code inside: if (age >= 18) { } . Add else for the other case. Careful: comparison uses == , not a single =.' },
    { id: 'vocabulary', lesson: 'english-vocab',
      keys: ['vocabulary', 'אוצר מילים', 'מילים באנגלית', 'words in english'],
      he: 'טיפ לאוצר מילים: ללמוד 5 מילים ביום בתוך משפט, לא לבד. למשל library = ספרייה: I read in the library. חזרה אחרי יום, אחרי שבוע ואחרי חודש עוזרת לזכור לתמיד.',
      en: 'Vocabulary tip: learn 5 words a day inside a sentence, not alone. For example library: I read in the library. Review after a day, a week and a month to remember for good.' }
  ];

  function answerQuestion(rawText, lang) {
    var text = String(rawText || '').trim();
    var lower = text.toLowerCase();
    lang = lang === 'en' ? 'en' : 'he';
    if (!text) {
      return { kind: 'empty', lesson: null,
        text: lang === 'he' ? 'כתבו שאלה, למשל: מה זה שבר? או 12 * 8' : 'Type a question, for example: what is a fraction? or 12 * 8' };
    }
    // Percent-of pattern: "20% of 50" / "20 אחוז מ-50" / "כמה זה 20% מ50"
    var pm = lower.match(/(\d+(?:\.\d+)?)\s*(?:%|אחוז(?:ים)?)\s*(?:of|מ-?|מתוך)\s*(\d+(?:\.\d+)?)/);
    if (pm) {
      var pct = parseFloat(pm[1]), base = parseFloat(pm[2]);
      var val = Math.round((pct / 100) * base * 1e10) / 1e10;
      return { kind: 'percent', lesson: 'math-percentages', value: val,
        text: lang === 'he'
          ? pct + '% מ-' + base + ' שווה ' + val + '. הדרך: ' + pct + '/100 × ' + base + ' = ' + val + '.'
          : pct + '% of ' + base + ' is ' + val + '. Method: ' + pct + '/100 × ' + base + ' = ' + val + '.' };
    }
    // Simple linear equation x + a = b / x - a = b / a x = b
    var em = lower.replace(/\s+/g, '').match(/^x([+\-])(\d+(?:\.\d+)?)=(\d+(?:\.\d+)?)$/);
    if (em) {
      var a = parseFloat(em[2]), b = parseFloat(em[3]);
      var x = em[1] === '+' ? b - a : b + a;
      return { kind: 'equation', lesson: 'math-equations', value: x,
        text: lang === 'he'
          ? 'x = ' + x + '. עושים את הפעולה ההפוכה על שני הצדדים כדי להשאיר את x לבד, ואז בודקים בהצבה.'
          : 'x = ' + x + '. Do the opposite operation on both sides to leave x alone, then check by substituting.' };
    }
    // Keyword topics (before arithmetic so "what is gravity" is not maths)
    for (var i = 0; i < TOPICS.length; i++) {
      var topic = TOPICS[i];
      for (var j = 0; j < topic.keys.length; j++) {
        if (lower.indexOf(topic.keys[j]) >= 0) {
          return { kind: 'topic', topic: topic.id, lesson: topic.lesson, text: topic[lang] };
        }
      }
    }
    // Arithmetic
    var expr = extractArithmetic(text);
    if (expr) {
      try {
        var result = evaluateArithmetic(expr);
        return { kind: 'arithmetic', lesson: null, value: result,
          text: expr.replace(/\*/g, '×').replace(/\//g, '÷') + ' = ' + result };
      } catch (e) {
        return { kind: 'error', lesson: null,
          text: lang === 'he' ? 'לא הצלחתי לחשב את זה. נסו לכתוב תרגיל פשוט, למשל 12 * 8 + 5.' : 'I could not calculate that. Try a simple exercise, for example 12 * 8 + 5.' };
      }
    }
    // Honest unknown
    return { kind: 'unknown', lesson: null,
      text: lang === 'he'
        ? 'אני לא יודע את זה עדיין. אני מורה פשוט בגרסה ראשונה, לא בינה מלאכותית גדולה. נסו לשאול על שברים, אחוזים, משוואות, פוטוסינתזה, כבידה, לולאות ב-Java, או תרגיל חשבון. אפשר גם לפתוח שיעור מהרשימה.'
        : 'I do not know that yet. I am a simple first-version tutor, not a big AI model. Try asking about fractions, percentages, equations, photosynthesis, gravity, Java loops, or an arithmetic exercise. You can also open a lesson from the list.' };
  }

  /* ---------- Quiz helpers ---------- */
  // Build a quiz: weak topics (more mistakes) are weighted higher.
  // rng is injectable for tests; defaults to Math.random.
  function buildQuiz(questions, mistakes, count, rng) {
    rng = rng || Math.random;
    mistakes = mistakes || {};
    var pool = questions.map(function (q, idx) {
      return { q: q, idx: idx, weight: 1 + 2 * (mistakes[q.topic] || 0) };
    });
    var picked = [];
    while (picked.length < Math.min(count, pool.length) && pool.length) {
      var total = pool.reduce(function (s, p) { return s + p.weight; }, 0);
      var r = rng() * total, chosen = 0;
      for (var i = 0; i < pool.length; i++) {
        r -= pool[i].weight;
        if (r <= 0) { chosen = i; break; }
      }
      picked.push(pool.splice(chosen, 1)[0].q);
    }
    return picked;
  }

  function scoreQuiz(answers) {
    // answers: [{correct: bool, topic: string}]
    var correct = answers.filter(function (a) { return a.correct; }).length;
    var weak = {};
    answers.forEach(function (a) { if (!a.correct) weak[a.topic] = (weak[a.topic] || 0) + 1; });
    return {
      total: answers.length,
      correct: correct,
      accuracy: answers.length ? Math.round((correct / answers.length) * 100) : 0,
      xp: correct * 10,
      weakTopics: Object.keys(weak).sort(function (x, y) { return weak[y] - weak[x]; })
    };
  }

  function nextStreak(lastDateStr, todayStr, currentStreak) {
    if (!lastDateStr) return 1;
    if (lastDateStr === todayStr) return Math.max(1, currentStreak || 1);
    var last = new Date(lastDateStr + 'T00:00:00');
    var today = new Date(todayStr + 'T00:00:00');
    var diffDays = Math.round((today - last) / 86400000);
    if (diffDays === 1) return (currentStreak || 0) + 1;
    return 1;
  }

  var api = {
    evaluateArithmetic: evaluateArithmetic,
    extractArithmetic: extractArithmetic,
    answerQuestion: answerQuestion,
    buildQuiz: buildQuiz,
    scoreQuiz: scoreQuiz,
    nextStreak: nextStreak,
    TOPICS: TOPICS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TutorCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
