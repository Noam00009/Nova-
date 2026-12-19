/*
 * Nova — app.js
 * The chat interface. All intelligence lives in brain.js; this file only
 * handles the screen: messages, streaming effect, suggestions, and the
 * "brain status" training display. The only network calls are Nova's
 * web research (Wikipedia/DuckDuckGo, no API keys) inside brain.js.
 */
(function () {
  'use strict';

  var brain = new window.NovaBrainLib.NovaBrain({ v2: window.NovaV2 || null });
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
        ? '🧠 Nova Classic neural network'
        : source === 'research'
          ? '🌐 researched on the web'
          : source === 'v2'
            ? '✨ Nova v2 · Qwen2.5-0.5B on your device'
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
    var v2Ready = !!(window.NovaV2 && window.NovaV2.isLoaded());
    var typing = addTyping(researching ? '🌐 Researching…'
      : v2Ready ? '✨ Nova v2 thinking…' : null);
    var streamBody = null;
    var onToken = function (piece, fullText) {
      // First v2 token: swap the typing indicator for a live bubble.
      if (!streamBody) {
        typing.remove();
        streamBody = addMessage('nova', '', 'v2', []);
      }
      streamBody.textContent = fullText;
      scrollToBottom();
    };
    var minDelay = new Promise(function (resolve) {
      setTimeout(resolve, 350 + Math.random() * 350);
    });
    var replyPromise = brain.replyAsync(message, { onToken: onToken })
      .catch(function () {
        return {
          text: 'Oops — something in my brain hiccuped. Try asking in a different way.',
          source: 'knowledge'
        };
      });
    Promise.all([minDelay, replyPromise]).then(function (results) {
      var reply = results[1];
      if (typing.parentNode) typing.remove();
      var finish = function () {
        busy = false;
        sendBtn.disabled = false;
        inputEl.focus();
      };
      if (streamBody && reply.source === 'v2') {
        streamBody.textContent = reply.text;
        scrollToBottom();
        finish();
        return;
      }
      if (streamBody) streamBody.closest('.msg').remove();
      var body = addMessage('nova', '', reply.source, reply.sources);
      streamText(body, reply.text, function () {
        if (body._showSources) body._showSources();
        scrollToBottom();
        finish();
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

  /* ---------------- Nova v2 model loading ---------------- */
  (function wireV2() {
    var btn = document.getElementById('v2LoadBtn');
    if (!btn || !window.NovaV2) return;
    var cancelBtn = document.getElementById('v2CancelBtn');
    var statusEl2 = document.getElementById('v2Status');
    var statsEl2 = document.getElementById('v2Stats');
    var barEl2 = document.getElementById('v2Bar');
    var dotEl2 = document.getElementById('v2Dot');

    window.NovaV2.detectCaps().then(function (caps) {
      var plan = window.NovaV2.planDevice(caps);
      statsEl2.textContent = plan.note +
        (plan.supported
          ? ' Download: ~' + plan.downloadMB + ' MB once, then cached.'
          : '');
      if (!plan.supported) btn.disabled = true;
      if (caps.mobile && plan.device === 'wasm') {
        statsEl2.textContent += ' On this phone, v2 will probably be ' +
          'very slow or crash the tab — a computer with WebGPU is ' +
          'the best place to try it first.';
      }
    });

    cancelBtn.addEventListener('click', function () {
      window.NovaV2.cancelLoad();
      statusEl2.textContent = 'Download cancelled — Nova Classic is answering.';
      btn.hidden = false;
      cancelBtn.hidden = true;
      barEl2.style.width = '0%';
    });

    btn.addEventListener('click', function () {
      btn.hidden = true;
      cancelBtn.hidden = false;
      dotEl2.className = 'dot training';
      statusEl2.textContent = 'Downloading the model… keep this tab open.';
      window.NovaV2.loadModel(function (p) {
        if (p.totalMB > 0) {
          barEl2.style.width = p.percent.toFixed(1) + '%';
          statusEl2.textContent = 'Downloading… ' +
            p.loadedMB.toFixed(0) + ' / ' + p.totalMB.toFixed(0) +
            ' MB (' + p.percent.toFixed(0) + '%)';
        }
      }).then(function (plan) {
        cancelBtn.hidden = true;
        barEl2.style.width = '100%';
        dotEl2.className = 'dot ready';
        statusEl2.textContent = '✨ Nova v2 is loaded and answering.';
        statsEl2.textContent = 'Running on ' +
          (plan.device === 'webgpu' ? 'your GPU (WebGPU)' : 'your CPU (WASM — slow)') +
          '. Model: Qwen2.5-0.5B-Instruct (Apache-2.0), cached in ' +
          'your browser. Facts/maths/research still use the instant ' +
          'layers; general chat now uses v2.';
        addMessage('nova',
          '✨ Nova v2 is loaded — a real open-weight AI model ' +
          '(Qwen2.5-0.5B-Instruct) is now running on your device. ' +
          'Ask me anything, or open the Trace-jobs benchmark in the ' +
          'menu to test me against Gemini\'s jobs.', 'v2', []);
      }).catch(function (err) {
        cancelBtn.hidden = true;
        if (!/cancelled/.test(String(err && err.message))) {
          btn.hidden = false;
          btn.textContent = '✨ Try loading Nova v2 again';
          dotEl2.className = 'dot';
          statusEl2.textContent = 'Could not load v2: ' +
            String(err && err.message || err) +
            ' Nova Classic still works.';
        }
      });
    });
  })();
})();
