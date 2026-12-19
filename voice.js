/*
 * Nova — voice.js
 * A JARVIS-*style* voice for Nova: refined British butler delivery using
 * the browser's built-in speech synthesis. Free, no API keys, works with
 * the voices already on the device.
 *
 * Honest note: this is an imitation of a style (calm, polite, British),
 * NOT the voice of Paul Bettany or any film audio. No recordings are
 * used or cloned — the sound depends entirely on the voices your
 * browser/device provides (on iPhone, the British "Daniel" voice is
 * the closest match).
 *
 * The pure helpers (voice scoring, text cleaning, greetings, settings)
 * are exported for Node tests; the controller wraps speechSynthesis.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'nova.voice.settings.v1';
  var MAX_SPEAK_CHARS = 600;
  // Calm butler delivery: a touch slower and lower than default.
  var VOICE_RATE = 0.96;
  var VOICE_PITCH = 0.88;

  // Names of typically-male British voices across iOS/macOS/Windows/
  // Android/Chrome. Used only to *score* the device's own voices.
  var MALE_BRITISH_NAMES = [
    'daniel', 'george', 'arthur', 'ryan', 'brian', 'christopher',
    'eric', 'guy', 'roger', 'steffan', 'thomas', 'oliver', 'harry',
    'jack', 'alfie', 'charlie', 'james', 'william', 'henry'
  ];
  var FEMALE_NAMES = [
    'serena', 'kate', 'stephanie', 'martha', 'fiona', 'moira',
    'samantha', 'zira', 'hazel', 'susan', 'catherine', 'linda',
    'heera', 'priya', 'veena', 'karen', 'tessa', 'amelie', 'alice'
  ];

  function normaliseLang(lang) {
    return String(lang || '').toLowerCase().replace(/_/g, '-');
  }

  /*
   * Score a speechSynthesis voice for JARVIS-style delivery.
   * Higher is better. en-GB male >> en-GB >> English male >> English.
   */
  function scoreVoice(voice) {
    if (!voice) return -Infinity;
    var name = String(voice.name || '').toLowerCase();
    var lang = normaliseLang(voice.lang);
    var score = 0;

    var isGB = lang === 'en-gb' || lang.indexOf('en-gb-') === 0;
    var isEnglish = lang === 'en' || lang.indexOf('en-') === 0;
    if (isGB) score += 100;
    else if (isEnglish) score += 40;
    else score -= 60; // Nova speaks English; other languages sound wrong.

    var maleName = MALE_BRITISH_NAMES.some(function (n) {
      return name.indexOf(n) !== -1;
    });
    var femaleName = FEMALE_NAMES.some(function (n) {
      return name.indexOf(n) !== -1;
    });
    if (/\bmale\b/.test(name) && !/\bfemale\b/.test(name)) score += 35;
    if (maleName) score += 35;
    if (femaleName || /\bfemale\b/.test(name)) score -= 35;

    // Quality hints in the voice name.
    if (/enhanced|premium|natural|neural/.test(name)) score += 12;
    if (/compact/.test(name)) score -= 8;
    // On-device voices start instantly and work offline.
    if (voice.localService) score += 4;
    if (voice.default) score += 1;
    return score;
  }

  function pickVoice(voices) {
    if (!voices || !voices.length) return null;
    var best = null;
    var bestScore = -Infinity;
    voices.forEach(function (voice) {
      var s = scoreVoice(voice);
      if (s > bestScore) { bestScore = s; best = voice; }
    });
    return best;
  }

  /*
   * Turn a chat reply into something pleasant to hear: strip markdown,
   * emoji, labels, URLs and code, expand a few symbols, and cap the
   * length so Nova doesn't read an essay aloud.
   */
  function cleanForSpeech(text, maxChars) {
    var limit = maxChars || MAX_SPEAK_CHARS;
    var out = String(text == null ? '' : text);

    // Drop fenced/inline code and URLs (nobody wants those read out).
    out = out.replace(/```[\s\S]*?```/g, ' ');
    out = out.replace(/`([^`]*)`/g, '$1');
    out = out.replace(/https?:\/\/\S+/gi, ' ');
    out = out.replace(/\bwww\.\S+/gi, ' ');
    // Markdown images/links keep their label text only.
    out = out.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
    out = out.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    // Headings, emphasis, list bullets, blockquotes, tables.
    out = out.replace(/^#{1,6}\s+/gm, '');
    out = out.replace(/(\*\*|__)(.*?)\1/g, '$2');
    out = out.replace(/(\*|_)(.*?)\1/g, '$2');
    out = out.replace(/^\s*[-*+•]\s+/gm, '');
    out = out.replace(/^\s*\d+[.)]\s+/gm, '');
    out = out.replace(/^\s*>\s?/gm, '');
    out = out.replace(/\|/g, ', ');
    // Nova's own source labels / parenthetical stage directions.
    out = out.replace(/🌐\s*From (Wikipedia|DuckDuckGo):?/gi, '');
    out = out.replace(/\((?:That came from|[^)]*your question was sent there[^)]*)\)/gi, ' ');
    // Emoji and pictographs (keep letters, numbers, basic punctuation).
    out = out.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ');
    out = out.replace(/[✦✨🧠📚🌐🔗🎙️▶⏹]/g, ' ');
    // Symbols that read badly.
    out = out.replace(/&/g, ' and ')
             .replace(/%/g, ' percent')
             .replace(/°C\b/g, ' degrees Celsius')
             .replace(/°F\b/g, ' degrees Fahrenheit')
             .replace(/\s*[—–]\s*/g, ', ')
             .replace(/\.{3,}/g, '. ');
    out = out.replace(/\s+/g, ' ').trim();

    if (out.length > limit) {
      var cut = out.slice(0, limit);
      // Prefer ending at a sentence, else at a word boundary.
      var sentenceEnd = Math.max(cut.lastIndexOf('. '),
        cut.lastIndexOf('! '), cut.lastIndexOf('? '));
      if (sentenceEnd > limit * 0.4) cut = cut.slice(0, sentenceEnd + 1);
      else cut = cut.slice(0, cut.lastIndexOf(' ')) + '.';
      out = cut.trim() + ' The rest is on your screen.';
    }
    return out;
  }

  function greetingForHour(hour) {
    var h = Number(hour);
    if (isNaN(h)) h = 12;
    if (h < 5) return 'Good evening';
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }

  function previewLine(date) {
    var d = date instanceof Date ? date : new Date();
    return greetingForHour(d.getHours()) +
      '. Nova at your service. How may I assist you today?';
  }

  /*
   * Optional butler phrasing for the *spoken* delivery only. The text
   * on screen is never changed, and factual content is untouched —
   * we only add a polite opener to short replies.
   */
  var BUTLER_OPENERS = ['Certainly.', 'Right away.', 'Of course.'];
  function butlerWrap(text, seed) {
    var clean = String(text || '').trim();
    if (!clean) return clean;
    if (clean.length > 240) return clean; // long answers speak as-is
    if (/^(certainly|right away|of course|good (morning|afternoon|evening))/i.test(clean)) {
      return clean;
    }
    var i = Math.abs(Number(seed) || 0) % BUTLER_OPENERS.length;
    return BUTLER_OPENERS[i] + ' ' + clean;
  }

  /* ---------------- Settings (persisted) ---------------- */
  var DEFAULT_SETTINGS = { voiceOn: false, butler: false };

  function loadSettings(storage) {
    var settings = {
      voiceOn: DEFAULT_SETTINGS.voiceOn,
      butler: DEFAULT_SETTINGS.butler
    };
    try {
      if (!storage) return settings;
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return settings;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        settings.voiceOn = !!parsed.voiceOn;
        settings.butler = !!parsed.butler;
      }
    } catch (e) { /* private mode etc. — defaults are fine */ }
    return settings;
  }

  function saveSettings(storage, settings) {
    try {
      if (!storage) return false;
      storage.setItem(STORAGE_KEY, JSON.stringify({
        voiceOn: !!(settings && settings.voiceOn),
        butler: !!(settings && settings.butler)
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------------- Speech recognition support ---------------- */
  function recognitionConstructor(env) {
    var root = env || global;
    return root.SpeechRecognition || root.webkitSpeechRecognition || null;
  }
  function recognitionSupported(env) {
    return !!recognitionConstructor(env);
  }

  /* ---------------- Controller ---------------- */
  /*
   * Wraps speechSynthesis. Dependencies are injectable for tests:
   *   createVoiceController({ synth, createUtterance, storage, onState })
   * onState(speaking:boolean, voiceName:string|null)
   */
  function createVoiceController(deps) {
    deps = deps || {};
    var synth = deps.synth !== undefined ? deps.synth
      : (global.speechSynthesis || null);
    var createUtterance = deps.createUtterance || function (text) {
      return new global.SpeechSynthesisUtterance(text);
    };
    var storage = deps.storage !== undefined ? deps.storage
      : (function () {
          try { return global.localStorage || null; }
          catch (e) { return null; }
        })();
    var onState = deps.onState || function () {};
    var settings = loadSettings(storage);
    var speaking = false;
    var speakCount = 0;
    var cachedVoice = null;

    function supported() { return !!synth; }

    function refreshVoice() {
      if (!synth || !synth.getVoices) return null;
      cachedVoice = pickVoice(synth.getVoices());
      return cachedVoice;
    }
    // Voices often load asynchronously (notably iOS Safari/Chrome).
    if (synth && typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoice);
    } else if (synth) {
      synth.onvoiceschanged = refreshVoice;
    }
    refreshVoice();

    function setSpeaking(value) {
      speaking = !!value;
      onState(speaking, cachedVoice ? cachedVoice.name : null);
    }

    function stop() {
      if (synth && synth.cancel) synth.cancel();
      if (speaking) setSpeaking(false);
    }

    function speak(text, opts) {
      opts = opts || {};
      if (!synth) return false;
      var spoken = cleanForSpeech(text);
      if (!spoken) return false;
      if (settings.butler && !opts.noButler) {
        spoken = butlerWrap(spoken, speakCount);
      }
      speakCount++;
      // iOS Safari: cancel first, and resume() inside the user-gesture
      // call chain or speech may silently never start.
      if (synth.cancel) synth.cancel();
      if (synth.resume) { try { synth.resume(); } catch (e) {} }
      if (!cachedVoice) refreshVoice();

      var utterance = createUtterance(spoken);
      if (cachedVoice) utterance.voice = cachedVoice;
      utterance.lang = cachedVoice && cachedVoice.lang
        ? cachedVoice.lang : 'en-GB';
      utterance.rate = VOICE_RATE;
      utterance.pitch = VOICE_PITCH;
      utterance.onstart = function () { setSpeaking(true); };
      utterance.onend = function () { setSpeaking(false); };
      utterance.onerror = function () { setSpeaking(false); };
      setSpeaking(true);
      synth.speak(utterance);
      return true;
    }

    function speakReply(text) {
      if (!settings.voiceOn) return false;
      return speak(text);
    }

    function preview() {
      // Preview works even before the toggle is switched on, and the
      // tap itself is the user gesture iOS needs to unlock speech.
      return speak(previewLine(), { noButler: true });
    }

    function setVoiceOn(on) {
      settings.voiceOn = !!on;
      saveSettings(storage, settings);
      if (!settings.voiceOn) stop();
      return settings.voiceOn;
    }
    function setButler(on) {
      settings.butler = !!on;
      saveSettings(storage, settings);
      return settings.butler;
    }

    return {
      supported: supported,
      speak: speak,
      speakReply: speakReply,
      preview: preview,
      stop: stop,
      isSpeaking: function () { return speaking; },
      getSettings: function () {
        return { voiceOn: settings.voiceOn, butler: settings.butler };
      },
      setVoiceOn: setVoiceOn,
      setButler: setButler,
      voiceName: function () {
        if (!cachedVoice) refreshVoice();
        return cachedVoice ? cachedVoice.name : null;
      },
      refreshVoice: refreshVoice
    };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_SPEAK_CHARS: MAX_SPEAK_CHARS,
    VOICE_RATE: VOICE_RATE,
    VOICE_PITCH: VOICE_PITCH,
    scoreVoice: scoreVoice,
    pickVoice: pickVoice,
    cleanForSpeech: cleanForSpeech,
    greetingForHour: greetingForHour,
    previewLine: previewLine,
    butlerWrap: butlerWrap,
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    recognitionConstructor: recognitionConstructor,
    recognitionSupported: recognitionSupported,
    createVoiceController: createVoiceController
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.NovaVoice = api;
})(typeof window !== 'undefined' ? window : globalThis);
