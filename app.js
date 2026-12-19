/*
 * Nova — app.js
 * The chat interface. All intelligence lives in brain.js; this file only
 * handles the screen: messages, streaming effect, suggestions, and the
 * "brain status" training display. The only network calls are Nova's
 * web research (Wikipedia/DuckDuckGo, no API keys) inside brain.js.
 */
(function () {
  'use strict';

  // Crash-loop guard FIRST, before anything heavy allocates: if a
  // previous tab died mid model-load (iOS OOM), a marker survives in
  // localStorage. Finding it records the failure, so this open stays
  // safely in Classic mode instead of auto-loading and crashing again.
  function bootStorage() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  var crashedLastLoad = !!(window.NovaV2 &&
    window.NovaV2.checkCrashMarker(bootStorage()));
  var isMobileDevice = /iPhone|iPad|iPod|Android/i.test(
    navigator.userAgent || '') ||
    (/Macintosh/i.test(navigator.userAgent || '') &&
      navigator.maxTouchPoints > 1);

  var brain = new window.NovaBrainLib.NovaBrain({ v2: window.NovaV2 || null });
  var chatEl = document.getElementById('chat');
  var inputEl = document.getElementById('input');
  var formEl = document.getElementById('composer');
  var sendBtn = document.getElementById('sendBtn');
  var suggestionsEl = document.getElementById('suggestions');
  var busy = false;

  /* ---------------- Inline SVG icons (no emojis, no CDN) ---------------- */
  function icon(paths, filled) {
    return '<svg viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var ICONS = {
    nova: icon('<path d="M11 3.5 12.6 8.4 17.5 10l-4.9 1.6L11 16.5 9.4 11.6 4.5 10l4.9-1.6Z" fill="currentColor" stroke="none"/><circle cx="18.2" cy="17.8" r="1.6" fill="currentColor" stroke="none"/>'),
    user: icon('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5"/>'),
    cloud: icon('<path d="M7 18h9.5a4 4 0 0 0 .8-7.9A6 6 0 0 0 5.6 12 3.6 3.6 0 0 0 7 18Z"/><circle cx="17.5" cy="6.5" r="2.2"/>'),
    globe: icon('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5Z"/>'),
    cpu: icon('<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10.2" y="10.2" width="3.6" height="3.6" rx="1"/><path d="M9.5 7V4M14.5 7V4M9.5 20v-3M14.5 20v-3M7 9.5H4M7 14.5H4M20 9.5h-3M20 14.5h-3"/>'),
    brain: icon('<path d="M9.5 4.5A3 3 0 0 0 6.8 7 3.4 3.4 0 0 0 5 10.2c0 .6.2 1.2.5 1.7A3.4 3.4 0 0 0 8 17.6c.5.2 1 .3 1.5.2V6.1c0-.9.1-1.5 0-1.6Z"/><path d="M14.5 4.5A3 3 0 0 1 17.2 7 3.4 3.4 0 0 1 19 10.2c0 .6-.2 1.2-.5 1.7A3.4 3.4 0 0 1 16 17.6c-.5.2-1 .3-1.5.2V6.1c0-.9-.1-1.5 0-1.6Z"/>'),
    book: icon('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7Z"/><path d="M5 19.5A1.5 1.5 0 0 1 6.5 18H19v3H6.5A1.5 1.5 0 0 1 5 19.5Z"/>'),
    link: icon('<path d="M10 14.5a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 1 0-6-6l-1.4 1.4"/><path d="M14 9.5a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 1 0 6 6l1.4-1.4"/>'),
    mic: icon('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>'),
    stop: icon('<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/>'),
    volume: icon('<path d="M4 10v4h3.5L12 18.5v-13L7.5 10H4Z"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/>'),
    volumeOff: icon('<path d="M4 10v4h3.5L12 18.5v-13L7.5 10H4Z"/><path d="m15.5 9.5 5 5m0-5-5 5"/>')
  };
  var SOURCE_LABELS = {
    neural: { icon: 'brain', text: 'Nova Classic neural network' },
    research: { icon: 'globe', text: 'Researched on the web' },
    weather: { icon: 'cloud', text: 'Weather data: Open-Meteo' },
    v2: { icon: 'cpu', text: 'Nova v2 · real AI on your device' },
    knowledge: { icon: 'book', text: 'Built-in knowledge' },
    chat: { icon: 'nova', text: 'Nova Classic' }
  };


  /* ---------------- Living orb (animated icon at the top) ----------------
     One state at a time, by priority: downloading > speaking > thinking
     > training > idle. CSS animates the orb from body[data-orb]. */
  var orbFlags = { training: true, thinking: false, speaking: false,
    downloading: false };
  function refreshOrb() {
    var state = orbFlags.downloading ? 'downloading'
      : orbFlags.speaking ? 'speaking'
      : orbFlags.thinking ? 'thinking'
      : orbFlags.training ? 'training' : 'idle';
    document.body.setAttribute('data-orb', state);
  }
  function setOrb(flag, on) {
    orbFlags[flag] = !!on;
    refreshOrb();
  }
  function setOrbProgress(fraction) {
    var orb = document.getElementById('topOrb');
    if (orb) {
      orb.style.setProperty('--orb-progress',
        String(Math.max(0, Math.min(1, fraction || 0))));
    }
  }
  function orbMarkup(cls) {
    return '<div class="orb-wrap ' + cls + '" aria-hidden="true">' +
      '<span class="orb-halo"></span>' +
      '<svg class="orb-ring" viewBox="0 0 56 56">' +
      '<circle class="ring-track" cx="28" cy="28" r="25"/>' +
      '<circle class="ring-progress" cx="28" cy="28" r="25"/></svg>' +
      '<span class="orb"></span>' +
      '<svg class="orb-spark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M11 3.5 12.6 8.4 17.5 10l-4.9 1.6L11 16.5 9.4 11.6 ' +
      '4.5 10l4.9-1.6Z" fill="currentColor"/>' +
      '<circle cx="18.2" cy="17.8" r="1.6" fill="currentColor"/></svg></div>';
  }

  /* ---------------- JARVIS-style voice ---------------- */
  var voice = window.NovaVoice
    ? window.NovaVoice.createVoiceController({
        onState: function (speaking) {
          document.body.classList.toggle('nova-speaking', speaking);
          setOrb('speaking', speaking);
          var stopBtn = document.getElementById('voiceStopBtn');
          if (stopBtn) stopBtn.hidden = !speaking;
          var avatars = chatEl.querySelectorAll('.msg.nova .avatar');
          if (avatars.length) {
            avatars[avatars.length - 1].classList.toggle('speaking', speaking);
          }
        }
      })
    : null;

  function syncVoiceUi() {
    if (!voice) return;
    var settings = voice.getSettings();
    var toggle = document.getElementById('voiceToggle');
    var butler = document.getElementById('butlerToggle');
    var headerBtn = document.getElementById('voiceHeaderBtn');
    if (toggle) toggle.checked = settings.voiceOn;
    if (butler) butler.checked = settings.butler;
    if (headerBtn) {
      headerBtn.innerHTML = settings.voiceOn ? ICONS.volume : ICONS.volumeOff;
      headerBtn.setAttribute('aria-pressed', String(settings.voiceOn));
      headerBtn.classList.toggle('voice-on', settings.voiceOn);
    }
    var status = document.getElementById('voiceStatus');
    if (status && voice.supported()) {
      var name = voice.voiceName();
      status.textContent = settings.voiceOn
        ? 'JARVIS-style voice is on' +
          (name ? ' — using your device’s “' + name + '” voice.' : '.') +
          ' A butler-style imitation, not the film voice.'
        : 'A refined British butler style, spoken by your device’s ' +
          'own voices — free, no API keys. It’s an imitation of the ' +
          'style, not the film voice. On iPhone, the British ' +
          '“Daniel” voice sounds closest (Settings, Accessibility, ' +
          'Spoken Content, Voices to download the enhanced version).';
    }
  }

  function wireVoice() {
    var toggle = document.getElementById('voiceToggle');
    var butler = document.getElementById('butlerToggle');
    var previewBtn = document.getElementById('voicePreviewBtn');
    var stopBtn = document.getElementById('voiceStopBtn');
    var headerBtn = document.getElementById('voiceHeaderBtn');
    if (!voice || !voice.supported()) {
      [toggle, butler, previewBtn, headerBtn].forEach(function (el) {
        if (el) el.disabled = true;
      });
      var status = document.getElementById('voiceStatus');
      if (status) {
        status.textContent = 'This browser doesn’t offer built-in ' +
          'speech, so the JARVIS-style voice can’t play here. ' +
          'Try Safari or Chrome.';
      }
      return;
    }
    toggle.addEventListener('change', function () {
      voice.setVoiceOn(toggle.checked);
      syncVoiceUi();
      if (toggle.checked) voice.preview(); // gesture unlocks iOS speech
    });
    butler.addEventListener('change', function () {
      voice.setButler(butler.checked);
      syncVoiceUi();
    });
    previewBtn.addEventListener('click', function () { voice.preview(); });
    stopBtn.addEventListener('click', function () { voice.stop(); });
    headerBtn.addEventListener('click', function () {
      var on = !voice.getSettings().voiceOn;
      voice.setVoiceOn(on);
      syncVoiceUi();
      if (on) voice.preview();
    });
    // Voices may arrive late; refresh the displayed voice name then.
    if (window.speechSynthesis &&
        typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoiceUi);
    }
    syncVoiceUi();
  }

  var SUGGESTIONS = [
    'What\'s up?',
    'What can you do?',
    'Explain gravity simply',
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
      orbMarkup('hero') +
      '<h1>Hello, I’m Nova.</h1>' +
      '<p>An AI whose brain lives in your browser — no keys, no servers. ' +
      'Chat with me, ask questions, or have me research a topic with sources.</p>' +
      '<div class="brain-card" id="brainCard">' +
      '<h2>' + ICONS.cpu + 'Nova’s real AI brain</h2>' +
      '<p id="brainCardText">My real AI brain is <strong>loading by ' +
      'itself</strong> right now — no button to hunt for. First time ' +
      'it downloads once (about 135 MB on phones, 500 MB on desktop, ' +
      'best on Wi-Fi), then it is cached and wakes up fast every ' +
      'visit. It runs entirely on your device, free, no API key. ' +
      'Chat away meanwhile: maths, facts and research already work, ' +
      'and the moment the brain is ready my answers get properly ' +
      'smart. Cancel any time and it will not auto-load again.</p>' +
      '<div class="progress" aria-hidden="true"><div class="progress-bar" id="brainCardBar"></div></div>' +
      '<button class="btn btn-accent" id="v2HeroBtn" type="button">' +
      'Cancel auto-load</button>' +
      '<p class="brain-card-status" id="brainCardStatus">Waking up my real AI brain…</p>' +
      '</div>';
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
    avatar.innerHTML = role === 'nova' ? ICONS.nova : ICONS.user;
    var bubble = document.createElement('div');
    bubble.className = 'bubble';
    var body = document.createElement('span');
    body.textContent = text;
    bubble.appendChild(body);
    if (source) {
      var label = SOURCE_LABELS[source] || SOURCE_LABELS.knowledge;
      var rowEl = document.createElement('span');
      rowEl.className = 'source-row';
      var tag = document.createElement('span');
      tag.className = 'source-tag';
      tag.setAttribute('data-source', source);
      tag.innerHTML = ICONS[label.icon];
      tag.appendChild(document.createTextNode(label.text));
      rowEl.appendChild(tag);
      bubble.appendChild(rowEl);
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
        a.innerHTML = ICONS.link;
        a.appendChild(document.createTextNode(src.title || src.url));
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
      '<div class="avatar" aria-hidden="true">' + ICONS.nova + '</div>' +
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
    if (voice) voice.stop(); // never talk over a new question
    busy = true;
    setOrb('thinking', true);
    sendBtn.disabled = true;
    suggestionsEl.innerHTML = '';
    addMessage('user', message);
    inputEl.value = '';
    autoGrow();

    var researching = !!window.NovaBrainLib.parseResearchIntent(message) ||
      (!window.NovaBrainLib.conversationalReply(message, {}) &&
       window.NovaBrainLib.isFactualQuestion(message));
    var v2Ready = !!(window.NovaV2 && window.NovaV2.isLoaded());
    var typing = addTyping(researching ? 'Researching the web…'
      : v2Ready ? 'Nova v2 is thinking…' : null);
    var streamBody = null;
    var onToken = function (piece, fullText) {
      // First v2 token: swap the typing indicator for a live bubble.
      if (!streamBody) {
        typing.remove();
        streamBody = addMessage('nova', '', 'v2', []);
      }
      streamBody.textContent = fullText;
      streamBody.classList.add('streaming-caret');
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
        setOrb('thinking', false);
        busy = false;
        sendBtn.disabled = false;
        inputEl.focus();
      };
      if (streamBody && reply.source === 'v2') {
        streamBody.classList.remove('streaming-caret');
        streamBody.textContent = reply.text;
        scrollToBottom();
        if (voice) voice.speakReply(reply.text);
        finish();
        return;
      }
      if (streamBody) streamBody.closest('.msg').remove();
      var body = addMessage('nova', '', reply.source, reply.sources);
      if (voice) voice.speakReply(reply.text);
      streamText(body, reply.text, function () {
        if (body._showSources) body._showSources();
        scrollToBottom();
        finish();
      });
    });
  }

  /* ---------------- Voice input (microphone) ---------------- */
  (function wireMic() {
    var micBtn = document.getElementById('micBtn');
    if (!micBtn) return;
    var Recognition = window.NovaVoice
      ? window.NovaVoice.recognitionConstructor(window) : null;
    if (!Recognition) {
      micBtn.disabled = true;
      micBtn.title = 'Voice input isn’t available in this browser ' +
        '(on iPhone, use the keyboard microphone instead)';
      micBtn.setAttribute('aria-label',
        'Voice input not available in this browser');
      return;
    }
    var recognition = null;
    var listening = false;
    micBtn.addEventListener('click', function () {
      if (listening && recognition) { recognition.stop(); return; }
      if (voice) voice.stop();
      recognition = new Recognition();
      recognition.lang = 'en-GB';
      recognition.interimResults = true;
      recognition.continuous = false;
      var finalText = '';
      recognition.onresult = function (event) {
        var interim = '';
        for (var i = event.resultIndex; i < event.results.length; i++) {
          var result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        inputEl.value = (finalText + interim).trim();
        autoGrow();
      };
      recognition.onend = function () {
        listening = false;
        micBtn.classList.remove('listening');
        micBtn.innerHTML = ICONS.mic;
        var text = inputEl.value.trim();
        if (finalText.trim() && text) sendMessage(text);
      };
      recognition.onerror = function () {
        listening = false;
        micBtn.classList.remove('listening');
        micBtn.innerHTML = ICONS.mic;
      };
      try {
        recognition.start();
        listening = true;
        micBtn.classList.add('listening');
        micBtn.innerHTML = ICONS.stop;
      } catch (e) { /* already running / permission race */ }
    });
  })();

  document.getElementById('micBtn').innerHTML = ICONS.mic;
  document.getElementById('voiceHeaderBtn').innerHTML = ICONS.volumeOff;
  wireVoice();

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
    if (voice) voice.stop();
    showWelcome();
    closeSidebar();
    inputEl.focus();
  });
  document.getElementById('clearBtn').addEventListener('click', function () {
    if (voice) voice.stop();
    showWelcome();
  });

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
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Label
    ctx.fillStyle = '#75634d';
    ctx.font = '19px sans-serif';
    ctx.fillText('training loss (lower is better)', 8, 22);
  }

  function updateStats(loss) {
    var model = brain.model;
    statsEl.innerHTML =
      '<b>' + model.parameterCount.toLocaleString() + '</b> parameters · ' +
      '<b>' + model.vocabSize + '</b> words known<br>' +
      (loss == null
        ? 'Training on a small book of sentences…'
        : 'Loss: <b>' + model.initialLoss.toFixed(2) + ' to ' + loss.toFixed(3) +
          '</b> (lower = predicting better)');
  }

  showWelcome();
  updateStats(null);

  // Classic training allocates its own memory. On phones, never run
  // it at the same time as the v2 model load — that combination is
  // what OOM-killed iPhone Safari. Mobile training waits until v2
  // has settled (loaded / failed / off / unsupported); desktop
  // trains immediately as before.
  var classicTrainingStarted = false;
  function startClassicTraining() {
    if (classicTrainingStarted) return;
    classicTrainingStarted = true;
    setOrb('training', true);
    statusEl.textContent = 'Training my brain…';
    brain.trainAsync(30, function (epoch, total, loss) {
      barEl.style.width = Math.round((epoch / total) * 100) + '%';
      lossHistory.push(loss);
      drawLoss();
      updateStats(loss);
      statusEl.textContent = 'Training… epoch ' + epoch + '/' + total;
    }).then(function () {
      setOrb('training', false);
      statusEl.textContent = 'Brain trained';
      dotEl.classList.add('ready');
      barEl.style.width = '100%';
    }).catch(function () {
      setOrb('training', false);
      statusEl.textContent = 'Training hiccup — knowledge still works';
    });
  }
  if (isMobileDevice) {
    setOrb('training', false);
    statusEl.textContent = 'Classic brain ready';
    // Safety net: if v2 wiring never settles, train after a minute.
    setTimeout(startClassicTraining, 60000);
  } else {
    startClassicTraining();
  }

  inputEl.focus();

  /* ---------------- Nova v2: the real AI brain ----------------
     The real brain auto-loads on page open by default — no button
     hunt. Cancelling or turning v2 off stores an opt-out; a failed
     load is recorded so Nova never retry-loops. Classic chat keeps
     working while the model downloads. */
  (function wireV2() {
    var btn = document.getElementById('v2LoadBtn');
    if (!btn || !window.NovaV2) return;
    var cancelBtn = document.getElementById('v2CancelBtn');
    var offBtn = document.getElementById('v2OffBtn');
    var statusEl2 = document.getElementById('v2Status');
    var statsEl2 = document.getElementById('v2Stats');
    var barEl2 = document.getElementById('v2Bar');
    var dotEl2 = document.getElementById('v2Dot');
    var pill = document.getElementById('modePill');
    var strip = document.getElementById('v2Strip');
    var stripBar = document.getElementById('v2StripBar');
    var stripText = document.getElementById('v2StripText');
    var stripCancel = document.getElementById('v2StripCancel');
    var planInfo = null;
    var loading = false;

    function storage() {
      try { return window.localStorage; } catch (e) { return null; }
    }
    function heroEls() {
      return {
        card: document.getElementById('brainCard'),
        btn: document.getElementById('v2HeroBtn'),
        bar: document.getElementById('brainCardBar'),
        status: document.getElementById('brainCardStatus'),
        text: document.getElementById('brainCardText')
      };
    }
    function setMode(state, detail) {
      // state: classic | loading | loaded | unsupported | failed | off
      if (pill) {
        pill.className = 'pill' +
          (state === 'loaded' ? ' v2-on' : state === 'loading' ? ' v2-loading' : '');
        pill.textContent = state === 'loaded'
          ? 'Nova v2 loaded · real AI on your device'
          : state === 'loading'
            ? 'Waking up real AI brain… ' + (detail || '')
            : state === 'unsupported'
              ? 'Classic mode · this device cannot run the real brain'
              : state === 'failed'
                ? 'Classic mode · real brain was too heavy for this browser'
                : state === 'off'
                  ? 'Classic mode · real brain auto-load is off'
                  : 'Classic mode';
      }
      if (strip) {
        strip.hidden = state !== 'loading';
        if (state === 'loading' && stripText) {
          stripText.textContent = 'Loading Nova’s real AI brain… ' +
            (detail || 'chat works meanwhile');
        }
      }
      var hero = heroEls();
      if (hero.card) hero.card.classList.toggle('loaded', state === 'loaded');
      if (hero.status) {
        hero.status.textContent = state === 'loaded'
          ? 'Nova v2 is loaded — I’m a real AI now. Ask me anything.'
          : state === 'loading'
            ? 'Loading my real AI brain… ' + (detail || 'keep this tab open, chat works meanwhile.')
            : state === 'unsupported'
              ? 'This device/browser cannot run the real brain, so Classic mode is answering. Try a computer with Chrome, or iOS 26+ Safari.'
              : state === 'failed'
                ? 'The real AI brain was too heavy for this browser, so Nova is in Classic mode. It will not auto-load again — tap retry to try the smaller phone brain.'
                : state === 'off'
                  ? 'Auto-load is off. Classic mode is answering.'
                  : 'Classic mode.';
      }
      if (hero.btn) {
        hero.btn.hidden = state === 'loaded';
        hero.btn.disabled = state === 'unsupported';
        hero.btn.textContent = state === 'loading'
          ? 'Cancel auto-load'
          : state === 'failed' ? 'Retry loading the real AI brain'
          : state === 'unsupported'
            ? 'Real AI brain not supported on this device'
            : 'Load Nova’s real AI brain now';
      }
      if (offBtn) offBtn.hidden = state !== 'loaded';
    }

    window.NovaV2.detectCaps().then(function (caps) {
      planInfo = window.NovaV2.planDevice(caps);
      statsEl2.textContent = planInfo.note +
        (planInfo.supported
          ? ' Download: ~' + planInfo.downloadMB + ' MB once, then cached. It auto-loads on open unless you cancel or turn it off.'
          : '');
      btn.textContent = 'Load Nova v2 now (~' + planInfo.downloadMB + ' MB)';
      if (!planInfo.supported) {
        btn.disabled = true;
        setMode('unsupported');
        startClassicTraining();
        return;
      }
      if (caps.mobile && planInfo.device === 'wasm') {
        statsEl2.textContent += ' On this phone, v2 will be slow ' +
          'on the CPU — the smaller phone model helps, and Classic ' +
          'chat keeps working while it loads.';
      }
      var pref = window.NovaV2.autoLoadState(storage());
      if (window.NovaV2.isLoaded()) {
        setMode('loaded');
      } else if (pref === 'off') {
        setMode('off');
        statusEl2.textContent =
          'Auto-load is off — Nova Classic is answering.';
        startClassicTraining();
      } else if (pref === 'failed') {
        // No retry loop: a previous load failed or the tab crashed
        // mid-load (crash marker found at boot). Page opens safely.
        setMode('failed');
        btn.hidden = false;
        btn.textContent = 'Retry loading Nova v2';
        statusEl2.textContent = crashedLastLoad
          ? 'The real AI brain was too heavy for this browser and ' +
            'the tab crashed last time, so Nova is in Classic mode ' +
            'and will not auto-load again. Tap retry to try the ' +
            'smaller phone brain.'
          : 'Nova v2 failed to load last time, so it will not ' +
            'auto-load. Tap retry to try again.';
        startClassicTraining();
      } else {
        // Fresh user or explicit on: the real brain wakes by itself,
        // but gently — a few seconds after the page is idle and
        // visible, never during first paint / Classic training.
        scheduleAutoLoad();
      }
    });

    function scheduleAutoLoad() {
      setMode('classic');
      statusEl2.textContent = 'Real AI brain will load in a few ' +
        'seconds — chat works meanwhile.';
      var fired = false;
      function fire() {
        if (fired) return;
        if (document.visibilityState === 'hidden') {
          // Wait until the tab is actually being looked at.
          document.addEventListener('visibilitychange', function once() {
            if (document.visibilityState === 'visible') {
              document.removeEventListener('visibilitychange', once);
              setTimeout(fire, 1500);
            }
          });
          return;
        }
        fired = true;
        loadV2(true);
      }
      if (window.requestIdleCallback) {
        window.requestIdleCallback(function () { setTimeout(fire, 2500); },
          { timeout: 6000 });
      } else {
        setTimeout(fire, 3000);
      }
    }

    function loadV2(auto) {
      if (loading || window.NovaV2.isLoaded()) return;
      loading = true;
      btn.hidden = true;
      cancelBtn.hidden = false;
      setOrbProgress(0);
      setOrb('downloading', true);
      dotEl2.className = 'dot training';
      statusEl2.textContent = 'Loading Nova’s real AI brain… ' +
        'chat keeps working meanwhile.';
      setMode('loading', '');
      window.NovaV2.loadModel(function (p) {
        if (p.totalMB > 0) {
          setOrbProgress(p.percent / 100);
          barEl2.style.width = p.percent.toFixed(1) + '%';
          var hero = heroEls();
          if (hero.bar) hero.bar.style.width = p.percent.toFixed(1) + '%';
          var detail = p.loadedMB.toFixed(0) + ' / ' +
            p.totalMB.toFixed(0) + ' MB (' + p.percent.toFixed(0) + '%)';
          statusEl2.textContent = 'Downloading… ' + detail;
          if (stripBar) stripBar.style.width = p.percent.toFixed(1) + '%';
          setMode('loading', detail);
        }
      }).then(function (plan) {
        loading = false;
        window.NovaV2.setAutoLoadPreference(storage(), true);
        setOrbProgress(1);
        setOrb('downloading', false);
        cancelBtn.hidden = true;
        btn.hidden = true;
        barEl2.style.width = '100%';
        dotEl2.className = 'dot ready';
        statusEl2.textContent = 'Nova v2 is loaded and answering.';
        statsEl2.textContent = 'Running on ' +
          (plan.device === 'webgpu' ? 'your GPU (WebGPU)' : 'your CPU (WASM — slow)') +
          '. Model: ' + plan.modelName + ' (Apache-2.0), cached in ' +
          'your browser and auto-loaded on future visits. Chat, ' +
          'explanations and creative work use v2; maths and known ' +
          'facts stay instant; research shows sources.';
        setMode('loaded');
        startClassicTraining();
        if (!auto) {
          addMessage('nova',
            'That’s better — my real AI brain is loaded (' +
            plan.modelName + ', running on your device). I’ll ' +
            'remember our conversation as we chat. Ask me anything.',
            'v2', []);
        }
      }).catch(function (err) {
        loading = false;
        setOrb('downloading', false);
        setOrbProgress(0);
        cancelBtn.hidden = true;
        if (/cancelled/.test(String(err && err.message))) {
          // Explicit cancel = opt out. Never auto-load again.
          window.NovaV2.setAutoLoadPreference(storage(), false);
          btn.hidden = false;
          statusEl2.textContent =
            'Auto-load cancelled — Nova Classic is answering. ' +
            'It will not auto-load again unless you load it manually.';
          setMode('off');
          startClassicTraining();
        } else {
          // Record failure so we do not retry-loop on every visit
          // (iOS memory limits make this a real failure mode).
          window.NovaV2.recordLoadFailure(storage());
          btn.hidden = false;
          btn.textContent = 'Retry loading Nova v2';
          dotEl2.className = 'dot';
          statusEl2.textContent = 'Could not load the real brain: ' +
            String(err && err.message || err) +
            ' Nova Classic still works, and Nova will not keep ' +
            'retrying by itself.';
          setMode('failed');
          startClassicTraining();
        }
      });
    }

    cancelBtn.addEventListener('click', function () {
      window.NovaV2.cancelLoad();
    });
    if (stripCancel) {
      stripCancel.addEventListener('click', function () {
        window.NovaV2.cancelLoad();
      });
    }
    btn.addEventListener('click', function () { loadV2(false); });
    if (offBtn) {
      offBtn.addEventListener('click', function () {
        window.NovaV2.setAutoLoadPreference(storage(), false);
        statusEl2.textContent =
          'Nova v2 will not auto-load next visit. It stays loaded ' +
          'for this session; reload the page for Classic mode.';
        offBtn.hidden = true;
      });
    }
    // Hero card button is re-created with the welcome screen: delegate.
    chatEl.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'v2HeroBtn') {
        if (loading) window.NovaV2.cancelLoad();
        else loadV2(false);
      }
    });
    // Keep hero card in sync when welcome is re-shown.
    var origShowWelcome = showWelcome;
    showWelcome = function () {
      origShowWelcome();
      var pref2 = window.NovaV2.autoLoadState(storage());
      setMode(window.NovaV2.isLoaded() ? 'loaded'
        : loading ? 'loading'
        : pref2 === 'failed' ? 'failed'
        : pref2 === 'off' ? 'off' : 'classic');
    };
  })();
})();
