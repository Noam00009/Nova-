/* TutorFree UI. Rule-based tutor, progress in localStorage on this device only. */
(function () {
  'use strict';
  var Core = window.TutorCore, Data = window.TutorData;
  var STORE_KEY = 'tutorfree-v1';

  var STR = {
    he: {
      brand: 'מורה חינם', sub: 'מורה פרטי חינם לכל ילד',
      heroTitle: 'מורה פרטי חינם, לכל ילד.', heroText: 'שיעורים קצרים, תרגול חכם ומורה שעונה לשאלות. בלי כסף, בלי הרשמה, בעברית ובאנגלית.',
      xp: 'נקודות', streak: 'ימים ברצף', lessonsDone: 'שיעורים הושלמו',
      subjects: 'בחרו מקצוע', lessons: 'שיעורים', questions: 'שאלות תרגול',
      explain: 'הסבר פשוט', another: 'הסבר בדרך אחרת', example: 'דוגמה פתורה',
      practice: 'עכשיו תרגול', hint: 'רמז', correct: 'נכון מאוד.', wrong: 'לא בדיוק. התשובה הנכונה מסומנת בירוק.',
      listen: 'הקשיבו להסבר', startQuiz: 'מבחן קצר במקצוע', back: 'חזרה',
      navHome: 'בית', navLearn: 'לימוד', navQuiz: 'מבחן', navTutor: 'מורה', navProgress: 'התקדמות',
      quizTitle: 'מבחן קצר', quizPick: 'בחרו מקצוע. שאלות בנושאים חלשים יחזרו יותר.',
      question: 'שאלה', of: 'מתוך', next: 'הבא', finish: 'סיום',
      quizDone: 'סיימתם את המבחן', accuracy: 'דיוק', earned: 'נקודות שנצברו',
      weak: 'נושאים לחיזוק', noWeak: 'אין נושאים חלשים. כל הכבוד.',
      again: 'מבחן נוסף', tutorTitle: 'שאלו את המורה',
      tutorIntro: 'שלום, אני המורה שלכם. שאלו אותי על שברים, אחוזים, משוואות, אנגלית, מדעים או Java. אפשר גם תרגיל חשבון.',
      askPlaceholder: 'כתבו שאלה...', send: 'שליחה', mic: 'דיבור',
      micUnsupported: 'הדפדפן הזה לא תומך בדיבור למיקרופון. אפשר להקליד את השאלה.',
      openLesson: 'פתחו את השיעור', honest: 'גרסה ראשונה: מורה מבוסס כללים, לא בינה מלאכותית גדולה. הוא יגיד ביושר כשאינו יודע.',
      progressTitle: 'ההתקדמות שלי', parentReport: 'דוח להורים',
      practised: 'מקצועות שתורגלו', totalAnswers: 'תשובות', overallAccuracy: 'דיוק כללי',
      copyReport: 'העתקת הדוח', shareReport: 'שיתוף הדוח', printReport: 'הדפסה',
      copied: 'הדוח הועתק.', deviceOnly: 'ההתקדמות נשמרת במכשיר הזה בלבד.',
      completed: 'הושלם', markDone: 'סיימתי את השיעור', lessonDoneMsg: 'השיעור סומן כהושלם. קיבלתם 20 נקודות.',
      chips: ['מה זה שבר?', 'כמה זה 20% מ-50?', '12 * 8', 'מה זה פוטוסינתזה?', 'איך עובדת לולאה ב-Java?'],
      reportIntro: 'דוח התקדמות - מורה חינם'
    },
    en: {
      brand: 'TutorFree', sub: 'A free private tutor for every child',
      heroTitle: 'A free private tutor, for every child.', heroText: 'Short lessons, smart practice and a tutor that answers questions. No money, no sign-up, in Hebrew and English.',
      xp: 'XP', streak: 'day streak', lessonsDone: 'lessons done',
      subjects: 'Choose a subject', lessons: 'lessons', questions: 'practice questions',
      explain: 'Simple explanation', another: 'Explain another way', example: 'Worked example',
      practice: 'Now practise', hint: 'Hint', correct: 'Exactly right.', wrong: 'Not quite. The correct answer is marked green.',
      listen: 'Listen to the explanation', startQuiz: 'Short quiz in this subject', back: 'Back',
      navHome: 'Home', navLearn: 'Learn', navQuiz: 'Quiz', navTutor: 'Tutor', navProgress: 'Progress',
      quizTitle: 'Short quiz', quizPick: 'Choose a subject. Weak topics will come back more often.',
      question: 'Question', of: 'of', next: 'Next', finish: 'Finish',
      quizDone: 'Quiz finished', accuracy: 'Accuracy', earned: 'XP earned',
      weak: 'Topics to strengthen', noWeak: 'No weak topics. Well done.',
      again: 'Another quiz', tutorTitle: 'Ask the tutor',
      tutorIntro: 'Hello, I am your tutor. Ask me about fractions, percentages, equations, English, science or Java. Arithmetic works too.',
      askPlaceholder: 'Type a question...', send: 'Send', mic: 'Speak',
      micUnsupported: 'This browser does not support microphone input. You can type the question.',
      openLesson: 'Open the lesson', honest: 'First version: a rule-based tutor, not a big AI model. It will honestly say when it does not know.',
      progressTitle: 'My progress', parentReport: 'Parent report',
      practised: 'Subjects practised', totalAnswers: 'Answers', overallAccuracy: 'Overall accuracy',
      copyReport: 'Copy report', shareReport: 'Share report', printReport: 'Print',
      copied: 'Report copied.', deviceOnly: 'Progress is saved on this device only.',
      completed: 'Done', markDone: 'I finished this lesson', lessonDoneMsg: 'Lesson marked done. You earned 20 XP.',
      chips: ['What is a fraction?', 'What is 20% of 50?', '12 * 8', 'What is photosynthesis?', 'How does a Java loop work?'],
      reportIntro: 'Progress report - TutorFree'
    }
  };

  function defaultState() {
    return { lang: 'he', xp: 0, streak: 0, lastDay: null, completed: {}, mistakes: {},
      stats: {}, totalAnswers: 0, totalCorrect: 0 };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw), d = defaultState();
      Object.keys(d).forEach(function (k) { if (s[k] === undefined) s[k] = d[k]; });
      return s;
    } catch (e) { return defaultState(); }
  }
  var state = loadState();
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function touchStreak() {
    state.streak = Core.nextStreak(state.lastDay, todayStr(), state.streak);
    state.lastDay = todayStr();
  }
  function L(pair) { return pair[state.lang === 'en' ? 1 : 0]; }
  function S() { return STR[state.lang]; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function subjectById(id) { return Data.SUBJECTS.filter(function (s) { return s.id === id; })[0]; }
  function lessonById(id) { return Data.LESSONS.filter(function (l) { return l.id === id; })[0]; }
  function lessonsOf(subjectId) { return Data.LESSONS.filter(function (l) { return l.subject === subjectId; }); }
  function subjectProgress(subjectId) {
    var ls = lessonsOf(subjectId);
    var done = ls.filter(function (l) { return state.completed[l.id]; }).length;
    return { done: done, total: ls.length, pct: ls.length ? Math.round(done / ls.length * 100) : 0 };
  }
  function recordAnswer(question, correct) {
    touchStreak();
    state.totalAnswers++;
    if (correct) { state.totalCorrect++; state.xp += 10; }
    else state.mistakes[question.topic] = (state.mistakes[question.topic] || 0) + 1;
    var st = state.stats[question.subject] || { answers: 0, correct: 0 };
    st.answers++; if (correct) st.correct++;
    state.stats[question.subject] = st;
    save(); renderChrome();
  }

  var app = document.getElementById('app');
  var view = { name: 'home', subject: null, lesson: null };
  var quiz = null;
  var chat = [];

  function icon(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  var NAV = [
    { name: 'home', key: 'navHome', icon: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
    { name: 'learn', key: 'navLearn', icon: 'M4 19V5a2 2 0 012-2h14v16H6a2 2 0 00-2 2zm0 0a2 2 0 002 2h14' },
    { name: 'quiz', key: 'navQuiz', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9' },
    { name: 'tutor', key: 'navTutor', icon: 'M21 12a8 8 0 01-8 8H4l2-3a8 8 0 1115-5z' },
    { name: 'progress', key: 'navProgress', icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2' }
  ];

  function renderChrome() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'he' ? 'rtl' : 'ltr';
    document.getElementById('brandName').textContent = S().brand;
    document.getElementById('brandSub').textContent = S().sub;
    document.getElementById('xpPill').textContent = state.xp + ' XP';
    document.getElementById('langBtn').textContent = state.lang === 'he' ? 'EN' : 'עברית';
    var nav = document.getElementById('bottomNav');
    nav.innerHTML = NAV.map(function (n) {
      var active = view.name === n.name || (n.name === 'learn' && (view.name === 'subject' || view.name === 'lesson'));
      return '<button type="button" class="nav-btn' + (active ? ' active' : '') + '" data-nav="' + n.name + '">' +
        icon(n.icon) + '<span>' + esc(S()[n.key]) + '</span></button>';
    }).join('');
    nav.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { go(btn.getAttribute('data-nav')); });
    });
  }

  function go(name, arg) {
    view = { name: name, subject: null, lesson: null };
    if (name === 'subject') { view.subject = arg; }
    if (name === 'lesson') { view.lesson = arg; }
    if (name === 'quiz' && arg) startQuiz(arg);
    if (name !== 'quiz') quiz = null;
    render();
    window.scrollTo(0, 0);
  }

  function subjectCards() {
    return '<div class="subject-grid">' + Data.SUBJECTS.map(function (sub) {
      var p = subjectProgress(sub.id);
      return '<button type="button" class="subject-card" data-subject="' + sub.id + '">' +
        '<span class="subject-icon" style="background:' + sub.color + '">' + icon(sub.icon) + '</span>' +
        '<b>' + esc(L(sub.name)) + '</b><span>' + esc(L(sub.desc)) + '</span>' +
        '<span class="progressbar"><i style="width:' + p.pct + '%"></i></span>' +
        '<span style="margin-top:8px">' + p.done + '/' + p.total + ' ' + esc(S().lessons) + '</span></button>';
    }).join('') + '</div>';
  }
  function bindSubjectCards() {
    app.querySelectorAll('[data-subject]').forEach(function (el) {
      el.addEventListener('click', function () { go('subject', el.getAttribute('data-subject')); });
    });
  }

  function renderHome() {
    var doneCount = Object.keys(state.completed).length;
    app.innerHTML =
      '<section class="hero"><h1>' + esc(S().heroTitle) + '</h1><p>' + esc(S().heroText) + '</p></section>' +
      '<div class="stats-row">' +
      '<div class="stat"><b>' + state.xp + '</b><span>' + esc(S().xp) + '</span></div>' +
      '<div class="stat"><b>' + state.streak + '</b><span>' + esc(S().streak) + '</span></div>' +
      '<div class="stat"><b>' + doneCount + '/' + Data.LESSONS.length + '</b><span>' + esc(S().lessonsDone) + '</span></div></div>' +
      '<h2 class="section">' + esc(S().subjects) + '</h2>' + subjectCards() +
      '<p class="note" style="margin-top:18px">' + esc(S().honest) + ' ' + esc(S().deviceOnly) + '</p>';
    bindSubjectCards();
  }

  function renderLearn() {
    app.innerHTML = '<h2 class="section" style="margin-top:4px">' + esc(S().subjects) + '</h2>' + subjectCards();
    bindSubjectCards();
  }

  function renderSubject() {
    var sub = subjectById(view.subject);
    var rows = lessonsOf(sub.id).map(function (lesson) {
      return '<button type="button" class="lesson-row" data-lesson="' + lesson.id + '">' +
        '<span><b>' + esc(L(lesson.title)) + '</b><br><span class="meta">' +
        lesson.questions.length + ' ' + esc(S().questions) + '</span></span>' +
        (state.completed[lesson.id] ? '<span class="done-badge">' + esc(S().completed) + '</span>' : '') +
        '</button>';
    }).join('');
    app.innerHTML =
      '<button type="button" class="back-btn" id="backBtn">‹ ' + esc(S().back) + '</button>' +
      '<section class="hero"><h1>' + esc(L(sub.name)) + '</h1><p>' + esc(L(sub.desc)) + '</p></section>' +
      rows +
      '<div class="btn-row"><button type="button" class="btn" id="quizBtn">' + esc(S().startQuiz) + '</button></div>';
    document.getElementById('backBtn').addEventListener('click', function () { go('learn'); });
    document.getElementById('quizBtn').addEventListener('click', function () { go('quiz', sub.id); });
    app.querySelectorAll('[data-lesson]').forEach(function (el) {
      el.addEventListener('click', function () { go('lesson', el.getAttribute('data-lesson')); });
    });
  }

  function questionBlock(q, idx, prefix) {
    return '<div class="card"><h3>' + esc(L(q.q)) + '</h3><div class="choices">' +
      q.choices.map(function (choice, ci) {
        return '<button type="button" class="choice" data-' + prefix + '-q="' + idx + '" data-choice="' + ci + '">' + esc(choice) + '</button>';
      }).join('') + '</div>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-hint="' + prefix + '-' + idx + '">' + esc(S().hint) + '</button></div>' +
      '<div class="feedback" id="fb-' + prefix + '-' + idx + '"></div></div>';
  }
  function bindQuestion(q, idx, prefix, onAnswered) {
    var answered = false;
    app.querySelectorAll('[data-' + prefix + '-q="' + idx + '"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var chosen = parseInt(btn.getAttribute('data-choice'), 10);
        var correct = chosen === q.answer;
        app.querySelectorAll('[data-' + prefix + '-q="' + idx + '"]').forEach(function (b, bi) {
          if (bi === q.answer) b.classList.add('correct');
          else if (bi === chosen) b.classList.add('wrong');
          b.disabled = true;
        });
        var fb = document.getElementById('fb-' + prefix + '-' + idx);
        fb.className = 'feedback show ' + (correct ? 'good' : 'bad');
        fb.textContent = (correct ? S().correct : S().wrong) + ' ' + L(q.hint);
        recordAnswer(q, correct);
        if (onAnswered) onAnswered(correct);
      });
    });
    var hintBtn = app.querySelector('[data-hint="' + prefix + '-' + idx + '"]');
    if (hintBtn) hintBtn.addEventListener('click', function () {
      var fb = document.getElementById('fb-' + prefix + '-' + idx);
      fb.className = 'feedback show good';
      fb.textContent = S().hint + ': ' + L(q.hint);
    });
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = state.lang === 'he' ? 'he-IL' : 'en-GB';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function renderLesson() {
    var lesson = lessonById(view.lesson);
    var sub = subjectById(lesson.subject);
    app.innerHTML =
      '<button type="button" class="back-btn" id="backBtn">‹ ' + esc(S().back) + '</button>' +
      '<section class="hero"><h1>' + esc(L(lesson.title)) + '</h1><p>' + esc(L(sub.name)) + '</p></section>' +
      '<div class="card"><h3>' + esc(S().explain) + '</h3><p>' + esc(L(lesson.explain)) + '</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" id="listenBtn">' + esc(S().listen) + '</button></div></div>' +
      '<div class="card"><h3>' + esc(S().another) + '</h3><p>' + esc(L(lesson.another)) + '</p></div>' +
      '<div class="card"><h3>' + esc(S().example) + '</h3><p>' + esc(L(lesson.example)) + '</p></div>' +
      '<h2 class="section">' + esc(S().practice) + '</h2>' +
      lesson.questions.map(function (q, i) { return questionBlock(q, i, 'lesson'); }).join('') +
      '<div class="btn-row"><button type="button" class="btn" id="doneBtn">' + esc(S().markDone) + '</button>' +
      '<button type="button" class="btn secondary" id="quizBtn">' + esc(S().startQuiz) + '</button></div>' +
      '<p class="note" id="doneMsg" style="margin-top:10px"></p>';
    document.getElementById('backBtn').addEventListener('click', function () { go('subject', lesson.subject); });
    document.getElementById('listenBtn').addEventListener('click', function () {
      speak(L(lesson.title) + '. ' + L(lesson.explain) + ' ' + L(lesson.example));
    });
    document.getElementById('quizBtn').addEventListener('click', function () { go('quiz', lesson.subject); });
    document.getElementById('doneBtn').addEventListener('click', function () {
      if (!state.completed[lesson.id]) {
        state.completed[lesson.id] = true;
        state.xp += 20; touchStreak(); save(); renderChrome();
      }
      document.getElementById('doneMsg').textContent = S().lessonDoneMsg;
    });
    lesson.questions.forEach(function (q, i) { bindQuestion(q, i, 'lesson'); });
  }

  function startQuiz(subjectId) {
    var pool = [];
    lessonsOf(subjectId).forEach(function (l) { pool = pool.concat(l.questions); });
    quiz = { subject: subjectId, questions: Core.buildQuiz(pool, state.mistakes, 5),
      index: 0, answers: [], answeredCurrent: false };
  }
  function renderQuiz() {
    if (!quiz) {
      app.innerHTML = '<section class="hero"><h1>' + esc(S().quizTitle) + '</h1><p>' + esc(S().quizPick) + '</p></section>' +
        '<div class="subject-grid">' + Data.SUBJECTS.map(function (sub) {
          return '<button type="button" class="subject-card" data-quiz-subject="' + sub.id + '">' +
            '<span class="subject-icon" style="background:' + sub.color + '">' + icon(sub.icon) + '</span>' +
            '<b>' + esc(L(sub.name)) + '</b><span>5 ' + esc(S().questions) + '</span></button>';
        }).join('') + '</div>';
      app.querySelectorAll('[data-quiz-subject]').forEach(function (el) {
        el.addEventListener('click', function () { go('quiz', el.getAttribute('data-quiz-subject')); });
      });
      return;
    }
    if (quiz.index >= quiz.questions.length) {
      var result = Core.scoreQuiz(quiz.answers);
      var weakNames = result.weakTopics.map(function (id) {
        var l = lessonById(id); return l ? L(l.title) : id;
      });
      app.innerHTML =
        '<section class="hero"><h1>' + esc(S().quizDone) + '</h1></section>' +
        '<div class="stats-row">' +
        '<div class="stat"><b>' + result.correct + '/' + result.total + '</b><span>' + esc(S().question) + '</span></div>' +
        '<div class="stat"><b>' + result.accuracy + '%</b><span>' + esc(S().accuracy) + '</span></div>' +
        '<div class="stat"><b>+' + result.xp + '</b><span>' + esc(S().earned) + '</span></div></div>' +
        '<div class="card"><h3>' + esc(S().weak) + '</h3>' +
        (weakNames.length
          ? '<ul class="weak-list">' + weakNames.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>'
          : '<p>' + esc(S().noWeak) + '</p>') + '</div>' +
        '<div class="btn-row"><button type="button" class="btn" id="againBtn">' + esc(S().again) + '</button>' +
        '<button type="button" class="btn secondary" id="progressBtn">' + esc(S().navProgress) + '</button></div>';
      document.getElementById('againBtn').addEventListener('click', function () { go('quiz'); });
      document.getElementById('progressBtn').addEventListener('click', function () { go('progress'); });
      return;
    }
    var q = quiz.questions[quiz.index];
    var pct = Math.round(quiz.index / quiz.questions.length * 100);
    app.innerHTML =
      '<div class="quiz-top"><span>' + esc(S().question) + ' ' + (quiz.index + 1) + ' ' + esc(S().of) + ' ' + quiz.questions.length + '</span>' +
      '<span>' + esc(L(subjectById(quiz.subject).name)) + '</span></div>' +
      '<div class="progressbar" style="margin-bottom:16px"><i style="width:' + pct + '%"></i></div>' +
      questionBlock(q, 0, 'quiz') +
      '<div class="btn-row"><button type="button" class="btn" id="nextBtn" disabled>' +
      esc(quiz.index === quiz.questions.length - 1 ? S().finish : S().next) + '</button></div>';
    bindQuestion(q, 0, 'quiz', function (correct) {
      quiz.answers.push({ correct: correct, topic: q.topic });
      document.getElementById('nextBtn').disabled = false;
    });
    document.getElementById('nextBtn').addEventListener('click', function () {
      quiz.index++; render();
    });
  }

  function renderTutor() {
    if (!chat.length) chat.push({ from: 'tutor', text: S().tutorIntro, lesson: null });
    app.innerHTML =
      '<section class="hero"><h1>' + esc(S().tutorTitle) + '</h1><p>' + esc(S().honest) + '</p></section>' +
      '<div class="chips">' + S().chips.map(function (c) {
        return '<button type="button" class="chip" data-chip="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<div class="chat" id="chatBox">' + chat.map(function (m, i) {
        var lessonBtn = m.lesson
          ? '<div class="btn-row"><button type="button" class="btn secondary small" data-open-lesson="' + m.lesson + '">' + esc(S().openLesson) + '</button></div>'
          : '';
        return '<div class="bubble ' + m.from + '">' + esc(m.text) + lessonBtn + '</div>';
      }).join('') + '</div>' +
      '<div class="ask-row">' +
      '<input class="ask-input" id="askInput" type="text" placeholder="' + esc(S().askPlaceholder) + '" autocomplete="off">' +
      '<button type="button" class="icon-btn" id="micBtn" aria-label="' + esc(S().mic) + '">' +
      icon('M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3') + '</button>' +
      '<button type="button" class="icon-btn primary" id="sendBtn" aria-label="' + esc(S().send) + '">' +
      icon(state.lang === 'he' ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6') + '</button></div>' +
      '<p class="note" id="micNote" style="margin-top:10px"></p>';
    var input = document.getElementById('askInput');
    function ask(text) {
      text = String(text || '').trim();
      if (!text) return;
      chat.push({ from: 'me', text: text, lesson: null });
      var answer = Core.answerQuestion(text, state.lang);
      chat.push({ from: 'tutor', text: answer.text, lesson: answer.lesson });
      touchStreak(); save();
      render();
      var box = document.getElementById('chatBox');
      if (box) box.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    document.getElementById('sendBtn').addEventListener('click', function () { ask(input.value); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(input.value); });
    app.querySelectorAll('[data-chip]').forEach(function (el) {
      el.addEventListener('click', function () { ask(el.getAttribute('data-chip')); });
    });
    app.querySelectorAll('[data-open-lesson]').forEach(function (el) {
      el.addEventListener('click', function () { go('lesson', el.getAttribute('data-open-lesson')); });
    });
    document.getElementById('micBtn').addEventListener('click', function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        document.getElementById('micNote').textContent = S().micUnsupported;
        return;
      }
      try {
        var rec = new SR();
        rec.lang = state.lang === 'he' ? 'he-IL' : 'en-GB';
        rec.interimResults = false;
        rec.onresult = function (e) { ask(e.results[0][0].transcript); };
        rec.onerror = function () {
          document.getElementById('micNote').textContent = S().micUnsupported;
        };
        rec.start();
      } catch (e) {
        document.getElementById('micNote').textContent = S().micUnsupported;
      }
    });
  }

  function weakTopicNames() {
    return Object.keys(state.mistakes)
      .sort(function (a, b) { return state.mistakes[b] - state.mistakes[a]; })
      .slice(0, 5)
      .map(function (id) { var l = lessonById(id); return l ? L(l.title) : id; });
  }
  function reportText() {
    var lines = [S().reportIntro, ''];
    lines.push(S().xp + ': ' + state.xp);
    lines.push(S().streak + ': ' + state.streak);
    lines.push(S().lessonsDone + ': ' + Object.keys(state.completed).length + '/' + Data.LESSONS.length);
    lines.push(S().totalAnswers + ': ' + state.totalAnswers);
    lines.push(S().overallAccuracy + ': ' +
      (state.totalAnswers ? Math.round(state.totalCorrect / state.totalAnswers * 100) : 0) + '%');
    lines.push('');
    lines.push(S().practised + ':');
    var any = false;
    Data.SUBJECTS.forEach(function (sub) {
      var st = state.stats[sub.id];
      if (st && st.answers) {
        any = true;
        lines.push('- ' + L(sub.name) + ': ' + st.correct + '/' + st.answers +
          ' (' + Math.round(st.correct / st.answers * 100) + '%)');
      }
    });
    if (!any) lines.push('-');
    lines.push('');
    var weak = weakTopicNames();
    lines.push(S().weak + ': ' + (weak.length ? weak.join(', ') : S().noWeak));
    return lines.join('\n');
  }

  function renderProgress() {
    var acc = state.totalAnswers ? Math.round(state.totalCorrect / state.totalAnswers * 100) : 0;
    var weak = weakTopicNames();
    app.innerHTML =
      '<section class="hero"><h1>' + esc(S().progressTitle) + '</h1><p>' + esc(S().deviceOnly) + '</p></section>' +
      '<div class="stats-row">' +
      '<div class="stat"><b>' + state.xp + '</b><span>' + esc(S().xp) + '</span></div>' +
      '<div class="stat"><b>' + state.streak + '</b><span>' + esc(S().streak) + '</span></div>' +
      '<div class="stat"><b>' + acc + '%</b><span>' + esc(S().overallAccuracy) + '</span></div></div>' +
      Data.SUBJECTS.map(function (sub) {
        var p = subjectProgress(sub.id);
        var st = state.stats[sub.id] || { answers: 0, correct: 0 };
        return '<div class="card"><h3>' + esc(L(sub.name)) + '</h3><p>' +
          p.done + '/' + p.total + ' ' + esc(S().lessons) + ' · ' +
          st.correct + '/' + st.answers + ' ' + esc(S().totalAnswers) + '</p>' +
          '<div class="progressbar"><i style="width:' + p.pct + '%"></i></div></div>';
      }).join('') +
      '<div class="card"><h3>' + esc(S().weak) + '</h3>' +
      (weak.length
        ? '<ul class="weak-list">' + weak.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>'
        : '<p>' + esc(S().noWeak) + '</p>') + '</div>' +
      '<h2 class="section">' + esc(S().parentReport) + '</h2>' +
      '<div class="report-text" id="reportText">' + esc(reportText()) + '</div>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn small" id="copyBtn">' + esc(S().copyReport) + '</button>' +
      '<button type="button" class="btn secondary small" id="shareBtn">' + esc(S().shareReport) + '</button>' +
      '<button type="button" class="btn secondary small" id="printBtn">' + esc(S().printReport) + '</button></div>' +
      '<p class="note" id="copyMsg" style="margin-top:10px"></p>';
    document.getElementById('copyBtn').addEventListener('click', function () {
      var text = reportText();
      function done() { document.getElementById('copyMsg').textContent = S().copied; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else done();
    });
    document.getElementById('shareBtn').addEventListener('click', function () {
      var text = reportText();
      if (navigator.share) navigator.share({ title: S().parentReport, text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text);
    });
    document.getElementById('printBtn').addEventListener('click', function () { window.print(); });
  }

  function render() {
    renderChrome();
    if (view.name === 'home') renderHome();
    else if (view.name === 'learn') renderLearn();
    else if (view.name === 'subject') renderSubject();
    else if (view.name === 'lesson') renderLesson();
    else if (view.name === 'quiz') renderQuiz();
    else if (view.name === 'tutor') renderTutor();
    else if (view.name === 'progress') renderProgress();
    else renderHome();
  }

  document.getElementById('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'he' ? 'en' : 'he';
    chat = [];
    save(); render();
  });

  // Deep links for screenshots and sharing: #lesson/math-fractions, #quiz/math, #tutor, #progress
  function applyHash() {
    var hash = (location.hash || '').replace(/^#/, '');
    if (!hash) return false;
    var parts = hash.split('/');
    if (parts[0] === 'lesson' && lessonById(parts[1])) { go('lesson', parts[1]); return true; }
    if (parts[0] === 'subject' && subjectById(parts[1])) { go('subject', parts[1]); return true; }
    if (parts[0] === 'quiz' && subjectById(parts[1])) { go('quiz', parts[1]); return true; }
    if (['home', 'learn', 'quiz', 'tutor', 'progress'].indexOf(parts[0]) >= 0) { go(parts[0]); return true; }
    return false;
  }

  // Demo seed for screenshots only: ?demo=1 fills sample progress and chat.
  if (/[?&]demo=1/.test(location.search)) {
    state.xp = Math.max(state.xp, 130);
    state.streak = Math.max(state.streak, 3);
    state.completed['math-fractions'] = true;
    state.completed['english-present'] = true;
    state.totalAnswers = Math.max(state.totalAnswers, 14);
    state.totalCorrect = Math.max(state.totalCorrect, 11);
    state.stats.math = { answers: 8, correct: 6 };
    state.stats.english = { answers: 6, correct: 5 };
    state.mistakes['math-percentages'] = 2;
    chat = [
      { from: 'tutor', text: S().tutorIntro, lesson: null },
      { from: 'me', text: state.lang === 'he' ? 'כמה זה 20% מ-50?' : 'What is 20% of 50?', lesson: null },
      { from: 'tutor', text: Core.answerQuestion('20% of 50', state.lang).text, lesson: 'math-percentages' }
    ];
    save();
  }

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  if (!applyHash()) render();
})();
