/*
 * Nova — app.js
 * The chat interface. All intelligence lives in brain.js; this file only
 * handles the screen: messages, streaming effect, suggestions, and the
 * "brain status" training display. The only network calls are Nova's
 * web research (Wikipedia/DuckDuckGo, no API keys) inside brain.js.
 */
(function () {
  'use strict';

  var brain = new window.NovaBrainLib.NovaBrain();
  var chatEl = document.getElementById('chat');
  var inputEl = document.getElementById('input');
  var formEl = document.getElementById('composer');
  var sendBtn = document.getElementById('sendBtn');
  var suggestionsEl = document.getElementById('suggestions');
  var busy = false;

  var SUGGESTIONS = [
    'What can you do?',
    'What is gravity?',
    'Capital of Japan',
    'What is 15% of 240?',
    'Search for Marie Curie',
    'Tell me a joke',
    'Write a story about the sea',
    '10 km in miles',
    'My name is…'
  ];

  /* ---------------- Welcome + suggestions ---------------- */
  function showWelcome() {
    chatEl.innerHTML = '';
    var welcome = document.createElement('div');
    welcome.className = 'welcome';
    welcome.innerHTML =
      '<div class="star" aria-hidden="true">✦</div>' +
      '<h1>Hello, I’m Nova.</h1>' +
      '<p>A tiny AI whose brain lives in your browser — no keys, no servers. ' +
      'My little neural network is training on your device right now, and ' +
      'for questions I don\'t know I can research Wikipedia and DuckDuckGo. ' +
      'Ask me something, or tap a suggestion below.</p>';
    chatEl.appendChild(welcome);
    renderSuggestions();
  }

  function renderSuggestions() {
    suggestionsEl.innerHTML = '';
    SUGGESTIONS.forEach(function (text) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = text;
      chip.addEventListener('click', function () {
        if (text === 'My name is…') {
          inputEl.value = 'My name is ';
          inputEl.focus();
          autoGrow();
        } else {
          sendMessage(text);
        }
      });
      suggestionsEl.appendChild(chip);
    });
  }

  /* ---------------- Messages ---------------- */
  function addMessage(role, text, source, sources) {
    var welcome = chatEl.querySelector('.welcome');
    if (welcome) welcome.remove();

    var row = document.createElement('div');
    row.className = 'msg ' + role;
    var avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = role === 'nova' ? '✦' : '🧑';
    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    var body = document.createElement('span');
    body.textContent = text;
    bubble.appendChild(body);
    if (source) {
      var tag = document.createElement('span');
      tag.className = 'source-tag';
      tag.textContent = source === 'neural'
        ? '🧠 neural network'
        : source === 'research'
          ? '🌐 researched on the web'
          : '📚 built-in knowledge';
      bubble.appendChild(document.createElement('br'));
      bubble.appendChild(tag);
    }
    // Source links for research answers. Built with DOM APIs and
    // textContent (never innerHTML with remote data), and only
    // http/https URLs from our research sources are allowed.
    var linksEl = null;
    if (sources && sources.length) {
      linksEl = document.createElement('div');
      linksEl.className = 'source-links';
      linksEl.hidden = true;
      sources.forEach(function (src) {
        if (!src || !/^https?:\/\//i.test(String(src.url || ''))) return;
        var a = document.createElement('a');
        a.href = src.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = '🔗 ' + (src.title || src.url);
        linksEl.appendChild(a);
      });
      if (linksEl.childNodes.length) bubble.appendChild(linksEl);
      else linksEl = null;
    }
    body._showSources = function () { if (linksEl) linksEl.hidden = false; };
    row.appendChild(avatar);
    row.appendChild(bubble);
    chatEl.appendChild(row);
    scrollToBottom();
    return body;
  }

  function addTyping(label) {
    var row = document.createElement('div');
    row.className = 'msg nova';
    row.innerHTML =
      '<div class="avatar" aria-hidden="true">✦</div>' +
      '<div class="bubble">' +
      (label ? '<span class="typing-label"></span> ' : '') +
      '<span class="typing"><span></span><span></span><span></span></span></div>';
    if (label) row.querySelector('.typing-label').textContent = label;
    chatEl.appendChild(row);
    scrollToBottom();
    return row;
  }

  function scrollToBottom() {
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  // Reveal Nova's reply word by word, like the big chat apps do.
  function streamText(el, text, done) {
    var words = text.split(/(\s+)/);
    var i = 0;
    el.textContent = '';
    (function step() {
      // Reveal a few tokens per frame so long answers stay snappy.
      for (var n = 0; n < 3 && i < words.length; n++, i++) {
        el.textContent += words[i];
      }
      scrollToBottom();
      if (i < words.length) setTimeout(step, 24);
      else if (done) done();
    })();
  }

  function sendMessage(text) {
    var message = String(text || '').trim();
    if (!message || busy) return;
    busy = true;
    sendBtn.disabled = true;
    suggestionsEl.innerHTML = '';
    addMessage('user', message);
    inputEl.value = '';
    autoGrow();

    var researching = !!window.NovaBrainLib.parseResearchIntent(message);
    var typing = addTyping(researching ? '🌐 Researching…' : null);
    // A short "thinking" pause feels natural for local replies; research
    // replies wait for Wikipedia/DuckDuckGo with the typing indicator up.
    var minDelay = new Promise(function (resolve) {
      setTimeout(resolve, 450 + Math.random() * 400);
    });
    var replyPromise = brain.replyAsync(message).catch(function () {
      return {
        text: 'Oops — something in my little brain hiccuped. Try asking in a different way.',
        source: 'knowledge'
      };
    });
    Promise.all([minDelay, replyPromise]).then(function (results) {
      var reply = results[1];
      typing.remove();
      var body = addMessage('nova', '', reply.source, reply.sources);
      streamText(body, reply.text, function () {
        if (body._showSources) body._showSources();
        scrollToBottom();
        busy = false;
        sendBtn.disabled = false;
        inputEl.focus();
      });
    });
  }

  /* ---------------- Composer ---------------- */
  function autoGrow() {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + 'px';
  }
  inputEl.addEventListener('input', autoGrow);
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputEl.value);
    }
  });
  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    sendMessage(inputEl.value);
  });

  document.getElementById('newChatBtn').addEventListener('click', function () {
    showWelcome();
    closeSidebar();
    inputEl.focus();
  });
  document.getElementById('clearBtn').addEventListener('click', showWelcome);

  document.getElementById('tempSlider').addEventListener('input', function (e) {
    brain.temperature = parseFloat(e.target.value);
  });

  /* ---------------- Sidebar (mobile) ---------------- */
  var sidebar = document.getElementById('sidebar');
  var scrim = document.getElementById('scrim');
  function closeSidebar() {
    sidebar.classList.remove('open');
    scrim.hidden = true;
  }
  document.getElementById('menuBtn').addEventListener('click', function () {
    sidebar.classList.add('open');
    scrim.hidden = false;
  });
  scrim.addEventListener('click', closeSidebar);

  /* ---------------- Brain status / training ---------------- */
  var statusEl = document.getElementById('brainStatus');
  var dotEl = document.getElementById('brainDot');
  var barEl = document.getElementById('trainBar');
  var statsEl = document.getElementById('brainStats');
  var lossHistory = [];

  function drawLoss() {
    var canvas = document.getElementById('lossCanvas');
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (lossHistory.length < 2) return;
    var max = Math.max.apply(null, lossHistory);
    var min = Math.min.apply(null, lossHistory);
    var range = Math.max(max - min, 0.001);
    ctx.beginPath();
    lossHistory.forEach(function (loss, i) {
      var x = (i / (lossHistory.length - 1)) * (w - 8) + 4;
      var y = h - 5 - ((loss - min) / range) * (h - 12);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#7c9bff';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Label
    ctx.fillStyle = '#a7b0d4';
    ctx.font = '10px sans-serif';
    ctx.fillText('training loss ↓', 4, 11);
  }

  function updateStats(loss) {
    var model = brain.model;
    statsEl.innerHTML =
      '<b>' + model.parameterCount.toLocaleString() + '</b> parameters · ' +
      '<b>' + model.vocabSize + '</b> words known<br>' +
      (loss == null
        ? 'Training on a small book of sentences…'
        : 'Loss: <b>' + model.initialLoss.toFixed(2) + ' → ' + loss.toFixed(3) +
          '</b> (lower = predicting better)');
  }

  showWelcome();
  updateStats(null);
  statusEl.textContent = 'Training my brain…';

  // Train in the background; chat (knowledge layer) works immediately.
  brain.trainAsync(30, function (epoch, total, loss) {
    barEl.style.width = Math.round((epoch / total) * 100) + '%';
    lossHistory.push(loss);
    drawLoss();
    updateStats(loss);
    statusEl.textContent = 'Training… epoch ' + epoch + '/' + total;
  }).then(function () {
    statusEl.textContent = 'Brain trained ✓';
    dotEl.classList.add('ready');
    barEl.style.width = '100%';
  }).catch(function () {
    statusEl.textContent = 'Training hiccup — knowledge still works';
  });

  inputEl.focus();
})();
