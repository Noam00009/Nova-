/*
 * Nova v2 — a real open-weight AI model running in the browser.
 *
 * Nova v2 auto-loads a real open-weight model on page open (unless
 * the user cancelled/turned it off, or a previous load failed).
 * Nova did NOT write or train these models — Nova is the app around
 * them. Weights download once from the Hugging Face CDN, are cached
 * by the browser, then run entirely on the user's device via
 * Transformers.js (WebGPU when available, WASM CPU fallback). No API
 * keys, no inference server: chat text never leaves the device.
 *
 * Model choice (sizes verified via HF hub API, 2026-12-19):
 *   Phones: SmolLM2-135M-Instruct (HuggingFaceTB, Apache-2.0) —
 *     q4f16 112 MB / q8 131 MB. The earlier 360M phone model
 *     (275 MB) OOM-crashed iPhone Safari ("A problem repeatedly
 *     occurred"), so phones get the tiny model: weaker, but it
 *     loads and chats instead of killing the tab. English-only
 *     by design (Hebrew is out of scope). iOS uses single-thread
 *     WASM (safest backend;
 *     iOS WebGPU is new/fragile), capped generation + context.
 *   Desktop: Qwen2.5-0.5B-Instruct (Qwen team, Apache-2.0) —
 *     q4f16 483 MB / q8 512 MB. Qwen has no smaller usable quant
 *     (its q4 build is 786 MB, larger than q4f16), and it follows
 *     instructions / English prompts better where memory allows.
 * plus a few MB of tokenizer/config files.
 *
 * Crash-loop guard: before a load starts we write a timestamped
 * marker to localStorage and clear it on success or handled
 * failure. If a later page boot finds the marker still there, the
 * previous tab died mid-load (OOM): we record the failure and do
 * NOT auto-load again, so the page always opens in Classic mode
 * with a manual Retry button instead of crash-looping.
 */
(function (global) {
  'use strict';

  var MODELS = {
    mobile: {
      id: 'HuggingFaceTB/SmolLM2-135M-Instruct',
      name: 'SmolLM2-135M-Instruct', licence: 'Apache-2.0',
      downloadMB: { q4f16: 115, q8: 134 }
    },
    desktop: {
      id: 'onnx-community/Qwen2.5-0.5B-Instruct',
      name: 'Qwen2.5-0.5B-Instruct', licence: 'Apache-2.0',
      downloadMB: { q4f16: 495, q8: 524 }
    }
  };
  var MODEL_ID = MODELS.desktop.id;
  var MODEL_NAME = MODELS.desktop.name;
  var MODEL_LICENCE = 'Apache-2.0';
  var LIBRARY_URL =
    'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm';
  var DOWNLOAD_MB = MODELS.desktop.downloadMB;
  function systemPromptFor(modelName) {
    // Tiny phone models (SmolLM2-135M) choke on long system prompts:
    // a 110-word persona eats their attention and produces
    // role-confused gibberish ("You're my assistant..."). Keep the
    // phone prompt to two short sentences.
    if (modelName && /SmolLM2-135M/i.test(modelName)) {
      return 'You are Nova, a friendly AI assistant (' + modelName +
        '). Always reply in English. Answer directly, briefly ' +
        'and clearly. If you do not know, say so. Never invent facts.';
    }
    return 'You are Nova, a friendly AI assistant running entirely ' +
      'inside the user\'s browser (your model is the open-weight ' +
      (modelName || MODEL_NAME) + '). Chat like a person: warm, ' +
      'natural and concise, not like an encyclopedia. Remember the ' +
      'conversation so far and answer follow-ups in context. Be ' +
      'honest about uncertainty: if you do not know something, say ' +
      'so instead of inventing facts. You are not human, and you ' +
      'are not Gemini, ChatGPT or Muse — never claim to be. You ' +
      'have no internet access in this mode and your knowledge may ' +
      'be out of date; for current facts, suggest the user ask ' +
      'Nova to search, which researches Wikipedia with sources. ' +
      'Always reply in English: Nova is English-only by design, ' +
      'so if the user writes in Hebrew or another language, ' +
      'politely ask them to ask in English instead.';
  }

  var SYSTEM_PROMPT = systemPromptFor(MODEL_NAME);

  /* ---------------------------------------------------------------- *
   * Device detection (pure logic, unit-tested)
   * caps: { webgpu: bool, shaderF16: bool, wasm: bool, mobile: bool }
   * ---------------------------------------------------------------- */
  function planDevice(caps) {
    caps = caps || {};
    var ios = !!caps.ios;
    var mobile = !!caps.mobile || ios;
    var model = mobile ? MODELS.mobile : MODELS.desktop;
    // Memory caps: phones (especially iOS) get short generations and
    // short context so the KV cache cannot balloon and OOM the tab.
    var base = {
      modelId: model.id, modelName: model.name,
      modelLicence: model.licence, mobile: mobile, ios: ios,
      maxNewTokens: ios ? 160 : mobile ? 224 : 320,
      historyMessages: ios ? 8 : mobile ? 12 : 16,
      wasmThreads: ios ? 1 : null
    };
    function plan(extra) {
      Object.keys(base).forEach(function (k) { extra[k] = base[k]; });
      return extra;
    }
    // iOS: WebGPU in Safari is new and fragile, and a 275 MB model
    // already OOM-crashed an iPhone tab. Safest path wins over speed:
    // tiny model, single-thread WASM, q8. Never WebGPU on iOS.
    if (ios) {
      if (!caps.wasm) {
        return plan({
          supported: false, device: null, dtype: null, downloadMB: 0,
          speed: 'none',
          note: 'This browser cannot run the v2 model (no WASM). ' +
            'Nova Classic and web research still work.'
        });
      }
      return plan({
        supported: true, device: 'wasm', dtype: 'q8',
        downloadMB: model.downloadMB.q8, speed: 'slow',
        note: 'iPhone/iPad detected — using the tiny ' + model.name +
          ' on the safest backend (single-thread CPU/WASM) so the ' +
          'tab does not run out of memory. Slower and simpler than ' +
          'desktop, but it loads. Nova Classic still works either way.'
      });
    }
    if (caps.webgpu && caps.shaderF16) {
      return plan({
        supported: true, device: 'webgpu', dtype: 'q4f16',
        downloadMB: model.downloadMB.q4f16, speed: 'fast',
        note: 'WebGPU detected — ' + model.name +
          ' will run on your GPU.'
      });
    }
    if (caps.webgpu) {
      return plan({
        supported: true, device: 'webgpu', dtype: 'q8',
        downloadMB: model.downloadMB.q8, speed: 'medium',
        note: 'WebGPU detected (no fp16 shaders) — using the q8 ' +
          'build of ' + model.name + '.'
      });
    }
    if (caps.wasm) {
      return plan({
        supported: true, device: 'wasm', dtype: 'q8',
        downloadMB: model.downloadMB.q8, speed: 'slow',
        note: 'No WebGPU in this browser — ' + model.name +
          ' will run on the CPU (WASM). Expect it to be slow. ' +
          'Nova Classic still works either way.'
      });
    }
    return plan({
      supported: false, device: null, dtype: null, downloadMB: 0,
      speed: 'none',
      note: 'This browser cannot run the v2 model (no WebGPU or WASM). ' +
        'Nova Classic and web research still work.'
    });
  }

  // Probe the real browser. Returns caps for planDevice().
  function detectCaps() {
    var ua = (typeof navigator !== 'undefined' &&
      navigator.userAgent) || '';
    // iPadOS 13+ reports a Mac UA; touch points give it away.
    var ios = /iPhone|iPad|iPod/i.test(ua) ||
      (/Macintosh/i.test(ua) && typeof navigator !== 'undefined' &&
        navigator.maxTouchPoints > 1);
    var caps = {
      webgpu: false, shaderF16: false,
      wasm: typeof WebAssembly !== 'undefined',
      ios: ios,
      mobile: ios || /Android/i.test(ua)
    };
    // Do not even probe WebGPU on iOS: planDevice never uses it
    // there, and touching it only adds crash surface.
    if (ios || typeof navigator === 'undefined' || !navigator.gpu) {
      return Promise.resolve(caps);
    }
    return navigator.gpu.requestAdapter().then(function (adapter) {
      if (adapter) {
        caps.webgpu = true;
        try {
          caps.shaderF16 = !!(adapter.features &&
            adapter.features.has && adapter.features.has('shader-f16'));
        } catch (e) { /* features unavailable */ }
      }
      return caps;
    }).catch(function () { return caps; });
  }


  /* ---------------------------------------------------------------- *
   * Auto-load preference (pure logic, unit-tested with fake storage)
   * Once the user downloads v2, remember it: on return visits the
   * cached model loads automatically. Turning v2 off (or cancelling
   * the first download) stores 'off' so Nova never nags or surprises.
   * ---------------------------------------------------------------- */
  var PREF_KEY = 'nova-v2-autoload';
  // States: 'on' (explicit), 'off' (user cancelled/turned off),
  // 'failed' (last auto-load failed — do not retry-loop), null (fresh
  // user). Fresh users default to auto-load ON: the real brain should
  // just wake up, not hide behind a button.
  function autoLoadState(storage) {
    try {
      if (!storage) return null;
      var v = storage.getItem(PREF_KEY);
      return (v === 'on' || v === 'off' || v === 'failed') ? v : null;
    } catch (e) { return null; }
  }
  function shouldAutoLoad(storage) {
    var state = autoLoadState(storage);
    return state === 'on' || state === null;
  }
  function setAutoLoadPreference(storage, on) {
    try {
      if (storage) storage.setItem(PREF_KEY, on ? 'on' : 'off');
    } catch (e) { /* private mode etc. — preference just won't stick */ }
    return !!on;
  }
  function recordLoadFailure(storage) {
    try {
      if (storage) storage.setItem(PREF_KEY, 'failed');
    } catch (e) { /* ignore */ }
    return 'failed';
  }

  /* Crash-loop guard. A tab killed by OOM mid-load never runs its
   * catch handler, so 'failed' is never recorded and the next open
   * auto-loads and crashes again. The marker breaks that loop:
   * written synchronously before loading, cleared on success or
   * handled failure/cancel. Found at boot => previous tab died. */
  var LOAD_MARKER_KEY = 'nova-v2-loading';
  function beginLoadAttempt(storage, now) {
    try {
      if (storage) {
        storage.setItem(LOAD_MARKER_KEY, JSON.stringify({
          startedAt: typeof now === 'number' ? now : Date.now()
        }));
      }
    } catch (e) { /* ignore */ }
  }
  function clearLoadAttempt(storage) {
    try {
      if (storage) storage.removeItem(LOAD_MARKER_KEY);
    } catch (e) { /* ignore */ }
  }
  function readLoadMarker(storage) {
    try {
      if (!storage) return null;
      var raw = storage.getItem(LOAD_MARKER_KEY);
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return { startedAt: 0 }; }
    } catch (e) { return null; }
  }
  // Call once at page boot, BEFORE any auto-load decision.
  // Returns true if a previous load died with the tab (crash/OOM):
  // the marker is cleared and failure recorded, so shouldAutoLoad()
  // is false and the page opens safely in Classic mode.
  function checkCrashMarker(storage) {
    if (!readLoadMarker(storage)) return false;
    clearLoadAttempt(storage);
    recordLoadFailure(storage);
    return true;
  }
  function defaultStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) { return null; }
  }

  /* ---------------------------------------------------------------- *
   * Model loading + generation (browser only; mocked in tests)
   * ---------------------------------------------------------------- */
  var state = {
    status: 'idle', // idle | loading | ready | error | cancelled
    generator: null,
    plan: null,
    loadToken: 0
  };

  function isLoaded() { return state.status === 'ready' && !!state.generator; }
  function getStatus() { return state.status; }
  function getPlan() { return state.plan; }

  // onProgress({file, loadedMB, totalMB, percent, status})
  function loadModel(onProgress, storage) {
    if (isLoaded()) return Promise.resolve(state.plan);
    var store = storage === undefined ? defaultStorage() : storage;
    var token = ++state.loadToken;
    state.status = 'loading';
    state.storage = store;
    // Synchronous, before any allocation: if the tab is OOM-killed
    // during load, this marker survives and stops the crash loop.
    beginLoadAttempt(store);
    return detectCaps().then(function (caps) {
      var plan = planDevice(caps);
      state.plan = plan;
      if (!plan.supported) {
        state.status = 'error';
        throw new Error(plan.note);
      }
      return import(LIBRARY_URL).then(function (lib) {
        if (lib.env) {
          lib.env.allowLocalModels = false;
          // Model weights come from the Hugging Face CDN (no key needed).
          lib.env.remoteHost = 'https://huggingface.co/';
          // iOS: single WASM thread. Multi-threaded WASM multiplies
          // memory arenas and is a known iOS Safari crash trigger.
          if (plan.wasmThreads && lib.env.backends &&
              lib.env.backends.onnx && lib.env.backends.onnx.wasm) {
            lib.env.backends.onnx.wasm.numThreads = plan.wasmThreads;
            lib.env.backends.onnx.wasm.proxy = false;
          }
        }
        var fileProgress = {};
        return lib.pipeline('text-generation', plan.modelId || MODEL_ID, {
          device: plan.device,
          dtype: plan.dtype,
          progress_callback: function (p) {
            if (token !== state.loadToken || !onProgress) return;
            if (p && p.file && typeof p.loaded === 'number') {
              fileProgress[p.file] = { loaded: p.loaded, total: p.total || 0 };
            }
            var loaded = 0, total = 0;
            Object.keys(fileProgress).forEach(function (f) {
              loaded += fileProgress[f].loaded;
              total += fileProgress[f].total;
            });
            onProgress({
              status: p && p.status,
              file: p && p.file,
              loadedMB: loaded / 1048576,
              totalMB: total / 1048576,
              percent: total > 0 ? Math.min(100, (loaded / total) * 100) : 0
            });
          }
        }).then(function (generator) {
          if (token !== state.loadToken) {
            // Cancelled while loading: discard the model.
            if (generator && generator.dispose) generator.dispose();
            throw new Error('cancelled');
          }
          state.generator = generator;
          state.lib = lib;
          state.status = 'ready';
          clearLoadAttempt(store);
          return plan;
        });
      });
    }).catch(function (err) {
      // Handled failure/cancel: the tab survived, so clear the
      // crash marker. (An OOM kill never reaches here — that is
      // exactly what the marker is for.)
      if (token === state.loadToken) clearLoadAttempt(store);
      if (token === state.loadToken && state.status === 'loading') {
        state.status = /cancelled/.test(String(err && err.message))
          ? 'cancelled' : 'error';
      }
      throw err;
    });
  }

  function cancelLoad() {
    // Transformers.js cannot abort an in-flight download; cancelling
    // stops Nova waiting for it and discards the model when it arrives.
    // Already-downloaded bytes stay in the browser cache, so a later
    // attempt resumes faster.
    state.loadToken++;
    if (state.status === 'loading') state.status = 'cancelled';
    // User cancelled while the tab is alive: not a crash.
    clearLoadAttempt(state.storage || defaultStorage());
  }

  /* Sampling settings. A 135M model sampled at temperature 0.7-1.2
   * (the creativity slider goes to 1.2) derails into gibberish, so
   * phones are clamped hard regardless of the slider. Repetition
   * penalty stops the loop-forever failure mode tiny models love. */
  function generationParams(plan, temperature) {
    var mobile = !!(plan && plan.mobile);
    var temp = temperature == null ? (mobile ? 0.6 : 0.7) : temperature;
    if (mobile) temp = Math.min(temp, 0.65);
    return {
      temperature: Math.max(0.05, temp),
      top_p: mobile ? 0.85 : 0.9,
      top_k: mobile ? 40 : 50,
      repetition_penalty: mobile ? 1.15 : 1.1,
      do_sample: temp > 0.05
    };
  }

  /* Output sanity guard. Tiny models sometimes emit role-confused
   * gibberish (real example from an iPhone: "I'm running 4479, I'm
   * so ready for a chat. You're my assistant, and I'm here to help
   * you..."). Detect the clear failure shapes so the caller can
   * retry once cooler, then fall back honestly instead of showing
   * nonsense. Deliberately conservative: normal short or creative
   * replies pass. */
  function isCoherentReply(text, userText) {
    var body = String(text || '').trim();
    if (body.length < 2) return false;
    var words = body.split(/\s+/).filter(Boolean);
    if (words.length < 2 && !/^(yes|no|ok|okay|sure)[.!]?$/i.test(body)) {
      return false;
    }
    // Leaked chat-template / special tokens.
    if (/<\|(?:im_start|im_end|endoftext)\|>/.test(body)) return false;
    // Role confusion: the model thinks the user is the assistant.
    if (/\byou(?:'re| are) my assistant\b/i.test(body)) return false;
    if (/\bi(?:'m| am) (?:the )?user\b/i.test(body)) return false;
    if (/^(?:user|assistant|system)\s*:/i.test(body)) return false;
    // Random-number derailment at the start ("I'm running 4479, ...").
    if (/^(?:i'?m|i am|it'?s|this is)\s+\w*\s*\d{3,}\b/i.test(body) &&
        !/\d/.test(String(userText || ''))) return false;
    if (/^\d{4,}\b/.test(body) && !/\d/.test(String(userText || ''))) {
      return false;
    }
    // Repetition loop: same sentence 3+ times, or very low word
    // variety over a long reply.
    var sentences = body.toLowerCase().split(/[.!?]+/)
      .map(function (s) { return s.trim(); }).filter(Boolean);
    var counts = {};
    for (var i = 0; i < sentences.length; i++) {
      counts[sentences[i]] = (counts[sentences[i]] || 0) + 1;
      if (counts[sentences[i]] >= 3) return false;
    }
    // Rambling life-story derailment (weather screenshot: "we were
    // all born in Israel 6 years ago... everything goes white").
    if (/\bwe were all born\b/i.test(body) ||
        /\bborn in [a-z ]{2,30} \d+ years ago\b/i.test(body) ||
        /\bwhen i was (?:a )?(?:child|kid|young|little)\b/i.test(body) ||
        /\bmy childhood\b/i.test(body)) {
      if (!/\b(?:childhood|born|when you were|your life|story)\b/i
          .test(String(userText || ''))) return false;
    }
    // Long ramble in reply to a short factual question: tiny models
    // filling space instead of answering. Creative/long requests
    // are exempt.
    var userWords = String(userText || '').trim().split(/\s+/)
      .filter(Boolean);
    var wantsLong = /\b(?:story|poem|essay|letter|in detail|detailed|list|steps|explain|describe|write|continue)\b/i
      .test(String(userText || ''));
    if (words.length > 120 && userWords.length <= 12 && !wantsLong) {
      return false;
    }
    if (words.length >= 40) {
      var unique = {};
      words.forEach(function (w) { unique[w.toLowerCase()] = 1; });
      if (Object.keys(unique).length / words.length < 0.3) return false;
    }
    return true;
  }

  // generate(messages, {temperature, maxNewTokens, onToken})
  //   -> Promise<{text, tokens, seconds, tokensPerSecond}>
  function generate(messages, options) {
    options = options || {};
    if (!isLoaded()) return Promise.reject(new Error('v2 model not loaded'));
    var lib = state.lib;
    var started = Date.now();
    var chunks = 0;
    var streamed = '';
    var streamer = null;
    if (lib && lib.TextStreamer && state.generator.tokenizer) {
      streamer = new lib.TextStreamer(state.generator.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function: function (piece) {
          chunks++;
          streamed += piece;
          if (options.onToken) options.onToken(piece, streamed);
        }
      });
    }
    // Phone memory cap wins over whatever the caller asked for.
    var cap = state.plan && state.plan.maxNewTokens;
    var maxNew = options.maxNewTokens || cap || 320;
    if (cap) maxNew = Math.min(maxNew, cap);
    var sampling = generationParams(state.plan, options.temperature);
    // Messages array => Transformers.js applies the tokenizer's
    // chat template (ChatML <|im_start|>role ... <|im_end|> for
    // both SmolLM2 and Qwen2.5, verified against the HF
    // tokenizer_config). Roles must be system/user/assistant only.
    return state.generator(messages, {
      max_new_tokens: maxNew,
      temperature: sampling.temperature,
      top_p: sampling.top_p,
      top_k: sampling.top_k,
      repetition_penalty: sampling.repetition_penalty,
      do_sample: sampling.do_sample,
      streamer: streamer || undefined
    }).then(function (output) {
      var text = streamed.trim();
      if (!text && output && output[0]) {
        var gt = output[0].generated_text;
        if (Array.isArray(gt) && gt.length) {
          text = String(gt[gt.length - 1].content || '').trim();
        } else if (typeof gt === 'string') {
          text = gt.trim();
        }
      }
      // Cut anything after an end-of-turn / next-turn marker the
      // model may have generated past its reply.
      text = text.split(/<\|(?:im_end|im_start|endoftext)\|>/)[0]
        .replace(/\n\s*(?:user|assistant|system)\s*:[\s\S]*$/i, '')
        .trim();
      var seconds = Math.max(0.001, (Date.now() - started) / 1000);
      // Streamer chunks are close to tokens; fall back to word count.
      var tokens = chunks || text.split(/\s+/).filter(Boolean).length;
      return {
        text: text,
        tokens: tokens,
        seconds: seconds,
        tokensPerSecond: tokens / seconds
      };
    });
  }

  function chatMessages(history, userText) {
    var messages = [{ role: 'system', content: systemPromptFor(state.plan && state.plan.modelName) }];
    var keep = (state.plan && state.plan.historyMessages) || 16;
    var mobile = !!(state.plan && state.plan.mobile);
    (history || [])
      .filter(function (m) {
        return m && (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' && m.content.trim();
      })
      .slice(-keep).forEach(function (m) {
        var content = m.content;
        // Long research dumps in history swamp a tiny model's
        // context and derail it; keep only the gist on phones.
        if (mobile && content.length > 300) {
          content = content.slice(0, 300).replace(/\s+\S*$/, '') + '...';
        }
        messages.push({ role: m.role, content: content });
      });
    messages.push({ role: 'user', content: userText });
    return messages;
  }

  /* ---------------------------------------------------------------- *
   * Trace-jobs benchmark: transcript, prompts, parsers, checks
   * ---------------------------------------------------------------- */
  var SAMPLE_TRANSCRIPT = [
    'Teacher: Good morning everyone. Today we are going to talk about ' +
    'circular motion, which is the movement of an object along a circular ' +
    'path. Think about a ball tied to a string that you swing around your ' +
    'head, or a car going around a roundabout. In both cases the object ' +
    'keeps changing direction, even if its speed stays the same.',
    'Teacher: The first important idea is centripetal acceleration. ' +
    'Centripetal means centre-seeking. When an object moves in a circle ' +
    'at constant speed, it is still accelerating, because acceleration is ' +
    'any change in velocity, and velocity includes direction. The ' +
    'acceleration always points towards the centre of the circle. We ' +
    'calculate it with the formula a equals v squared divided by r, where ' +
    'v is the speed in metres per second and r is the radius of the ' +
    'circle in metres.',
    'Student: If the acceleration points to the centre, why does it feel ' +
    'like I am being pushed outwards in a car turning a corner?',
    'Teacher: Great question. That outward feeling is not a real force ' +
    'pushing you out. Your body wants to keep moving in a straight line, ' +
    'because of inertia, while the car turns underneath you. The seat ' +
    'and the door push you inwards, towards the centre of the turn, and ' +
    'that inward push is what changes your direction.',
    'Teacher: The second idea is centripetal force. By Newton\'s second ' +
    'law, force equals mass times acceleration, so the centripetal force ' +
    'is F equals m v squared divided by r. Something has to provide this ' +
    'force. For the ball on a string, the tension in the string provides ' +
    'it. For a satellite orbiting Earth, gravity provides it. And for a ' +
    'car turning on a flat road, friction between the tyres and the road ' +
    'provides the centripetal force.',
    'Teacher: This is why friction matters so much for driving. If the ' +
    'road is icy, there is very little friction, so the tyres cannot ' +
    'provide enough centripetal force, and the car slides straight ' +
    'instead of turning. That is also why racing drivers slow down ' +
    'before a tight corner: the required force grows with the square of ' +
    'the speed, so doubling your speed needs four times the friction.',
    'Student: Does a bigger circle need more force or less force?',
    'Teacher: Less, if the speed is the same. Look at the formula: F ' +
    'equals m v squared over r, so a larger radius r makes the force ' +
    'smaller. A gentle, wide curve is easier than a tight, sharp turn. ' +
    'But if you increase the speed, the force grows quickly because v is ' +
    'squared.',
    'Teacher: Let us do an example together. A car of mass 1000 ' +
    'kilograms travels at 10 metres per second around a roundabout with ' +
    'a radius of 20 metres. The centripetal acceleration is v squared ' +
    'over r, which is 100 divided by 20, so 5 metres per second squared. ' +
    'The force is mass times acceleration: 1000 times 5, which is 5000 ' +
    'newtons. That force must come from friction between the tyres and ' +
    'the road.',
    'Teacher: One more idea before we finish: the period. The period, ' +
    'written as capital T, is the time for one complete revolution. If ' +
    'an object goes around once every 2 seconds, its period is 2 ' +
    'seconds. The speed is the circumference divided by the period, so v ' +
    'equals 2 pi r divided by T. You can combine that with the ' +
    'acceleration formula if a question gives you the period instead of ' +
    'the speed.',
    'Teacher: To summarise today: objects in circular motion accelerate ' +
    'towards the centre, the acceleration is v squared over r, the ' +
    'centripetal force is m v squared over r, and that force is provided ' +
    'by something real like tension, gravity or friction. There is no ' +
    'outward force throwing you out of the circle; that feeling is ' +
    'inertia.',
    'Teacher: For homework, please do questions 3, 4 and 5 on page 112 ' +
    'of the textbook, and write a short paragraph explaining why a car ' +
    'is more likely to skid on an icy road when turning. Bring it on ' +
    'Thursday. That is all for today, well done everyone.'
  ].join('\n\n');

  var BENCHMARK_TASKS = [
    {
      id: 'summary', title: 'Summary',
      instruction: 'Write a summary of this lesson transcript in at most ' +
        '120 words. Mention the main ideas and the formulas. Do not add ' +
        'information that is not in the transcript.'
    },
    {
      id: 'concepts', title: 'Key concepts',
      instruction: 'List the key concepts from this lesson transcript as ' +
        'a numbered list. Each item: the concept name, then a one-' +
        'sentence explanation based only on the transcript.'
    },
    {
      id: 'flashcards', title: 'Flashcards (5)',
      instruction: 'Create exactly 5 flashcards from this lesson ' +
        'transcript. Use exactly this format for each card, nothing else:\n' +
        'Q: <question>\nA: <answer>'
    },
    {
      id: 'quiz', title: 'Quiz (3 questions)',
      instruction: 'Create a quiz of exactly 3 questions from this ' +
        'lesson transcript. Number each question. After each question, ' +
        'write the correct answer on its own line starting with ' +
        '"Answer:". Base everything only on the transcript.'
    },
    {
      id: 'ask-friction', title: 'Ask: friction',
      instruction: 'Answer this question using ONLY the lesson ' +
        'transcript below. If the transcript does not say, reply ' +
        '"The transcript does not say."\nQuestion: What did the ' +
        'teacher say about friction?'
    },
    {
      id: 'ask-homework', title: 'Ask: homework',
      instruction: 'Answer this question using ONLY the lesson ' +
        'transcript below. If the transcript does not say, reply ' +
        '"The transcript does not say."\nQuestion: What homework ' +
        'was given?'
    }
  ];

  function buildBenchmarkMessages(task, transcript) {
    return [
      {
        role: 'system',
        content: 'You are Trace, an app that turns recorded lessons into ' +
          'study material. Follow the instruction exactly and use only ' +
          'the transcript provided. Do not invent facts.'
      },
      {
        role: 'user',
        content: task.instruction + '\n\n--- TRANSCRIPT ---\n' +
          (transcript || SAMPLE_TRANSCRIPT) + '\n--- END ---'
      }
    ];
  }

  function parseFlashcards(text) {
    var cards = [];
    var re = /Q:\s*(.+?)\s*\n\s*A:\s*([^\n]+(?:\n(?!\s*Q:)[^\n]+)*)/g;
    var m;
    while ((m = re.exec(String(text || ''))) !== null) {
      cards.push({ q: m[1].trim(), a: m[2].trim() });
    }
    return cards;
  }

  function parseQuiz(text) {
    var body = String(text || '');
    var answers = body.match(/^\s*Answer:\s*(.+)$/gim) || [];
    var questions = body.match(/^\s*(?:\d+[.)]|Q\d*[:.)])\s+.+\?/gim) || [];
    return {
      questionCount: questions.length,
      answerCount: answers.length,
      answers: answers.map(function (a) {
        return a.replace(/^\s*Answer:\s*/i, '').trim();
      })
    };
  }

  // Automated checks per task. Returns [{name, pass, detail}]
  function checkBenchmarkOutput(taskId, text) {
    var body = String(text || '').trim();
    var checks = [{
      name: 'Non-empty output',
      pass: body.length >= 20,
      detail: body.length + ' characters'
    }];
    var lower = body.toLowerCase();
    if (taskId === 'summary') {
      checks.push({
        name: 'Mentions centripetal force/acceleration',
        pass: /centripetal/.test(lower), detail: ''
      });
      checks.push({
        name: 'Mentions a formula (v²/r or v squared)',
        pass: /v\s*(?:\^?\s*2|²|squared)/.test(lower), detail: ''
      });
      checks.push({
        name: 'Reasonable length (≤ 220 words)',
        pass: body.split(/\s+/).length <= 220,
        detail: body.split(/\s+/).length + ' words'
      });
    } else if (taskId === 'concepts') {
      var items = body.match(/^\s*(?:\d+[.)]|[-•*])\s+.+$/gm) || [];
      checks.push({
        name: 'At least 4 list items', pass: items.length >= 4,
        detail: items.length + ' items'
      });
      checks.push({
        name: 'Covers friction or tension/gravity as force provider',
        pass: /friction|tension|gravity/.test(lower), detail: ''
      });
    } else if (taskId === 'flashcards') {
      var cards = parseFlashcards(body);
      checks.push({
        name: 'Exactly 5 flashcards in Q:/A: format',
        pass: cards.length === 5, detail: cards.length + ' cards parsed'
      });
      checks.push({
        name: 'Every card has a real answer',
        pass: cards.length > 0 &&
          cards.every(function (c) { return c.a.length >= 3; }),
        detail: ''
      });
    } else if (taskId === 'quiz') {
      var quiz = parseQuiz(body);
      checks.push({
        name: '3 questions', pass: quiz.questionCount === 3,
        detail: quiz.questionCount + ' questions parsed'
      });
      checks.push({
        name: '3 answers given', pass: quiz.answerCount === 3,
        detail: quiz.answerCount + ' answers parsed'
      });
    } else if (taskId === 'ask-friction') {
      checks.push({
        name: 'Mentions friction providing centripetal force',
        pass: /friction/.test(lower) && /centripetal|turn/.test(lower),
        detail: ''
      });
      checks.push({
        name: 'Mentions ice/skidding or speed-squared risk',
        pass: /ic|skid|slide|square/.test(lower), detail: ''
      });
    } else if (taskId === 'ask-homework') {
      checks.push({
        name: 'Mentions questions 3, 4 and 5 / page 112',
        pass: /112/.test(body) || /questions?\s*3/.test(lower),
        detail: ''
      });
      checks.push({
        name: 'Mentions Thursday or the icy-road paragraph',
        pass: /thursday|paragraph|icy/.test(lower), detail: ''
      });
      checks.push({
        name: 'No invented homework (no other page numbers)',
        pass: !/page\s*(?!112\b)\d+/i.test(body), detail: ''
      });
    }
    return checks;
  }

  function scoreBenchmark(results) {
    // results: [{taskId, text}] -> {passed, total, perTask}
    var passed = 0, total = 0, perTask = {};
    (results || []).forEach(function (r) {
      var checks = checkBenchmarkOutput(r.taskId, r.text);
      var p = checks.filter(function (c) { return c.pass; }).length;
      perTask[r.taskId] = { passed: p, total: checks.length, checks: checks };
      passed += p; total += checks.length;
    });
    return { passed: passed, total: total, perTask: perTask };
  }

  /* Nova Classic extractive baseline on the same tasks (no model):
   * keyword sentence extraction. Deliberately simple — it shows what
   * the tiny brain can and cannot do without a real model. */
  function classicBaseline(taskId, transcript) {
    var text = transcript || SAMPLE_TRANSCRIPT;
    var sentences = text.replace(/\s+/g, ' ')
      .match(/[^.!?]+[.!?]+/g) || [];
    var find = function (re, n) {
      return sentences.filter(function (s) { return re.test(s); })
        .slice(0, n || 3).join(' ').trim();
    };
    switch (taskId) {
      case 'summary':
        return find(/centripetal|formula|summarise/i, 4) ||
          sentences.slice(0, 3).join(' ');
      case 'concepts':
        return '1. Centripetal acceleration — ' +
          (find(/centripetal acceleration/i, 1) || 'not found') +
          '\n2. Centripetal force — ' +
          (find(/centripetal force is/i, 1) || 'not found') +
          '\n3. Friction — ' + (find(/friction/i, 1) || 'not found') +
          '\n4. Period — ' + (find(/period/i, 1) || 'not found');
      case 'flashcards':
        return 'Nova Classic cannot write flashcards — it can only ' +
          'quote sentences. (Baseline: unable.)';
      case 'quiz':
        return 'Nova Classic cannot write a quiz with answers. ' +
          '(Baseline: unable.)';
      case 'ask-friction':
        return find(/friction/i, 3);
      case 'ask-homework':
        return find(/homework/i, 2);
      default:
        return '';
    }
  }

  var api = {
    MODEL_ID: MODEL_ID,
    MODEL_NAME: MODEL_NAME,
    MODEL_LICENCE: MODEL_LICENCE,
    LIBRARY_URL: LIBRARY_URL,
    DOWNLOAD_MB: DOWNLOAD_MB,
    MODELS: MODELS,
    systemPromptFor: systemPromptFor,
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    planDevice: planDevice,
    detectCaps: detectCaps,
    loadModel: loadModel,
    cancelLoad: cancelLoad,
    generate: generate,
    generationParams: generationParams,
    isCoherentReply: isCoherentReply,
    chatMessages: chatMessages,
    PREF_KEY: PREF_KEY,
    shouldAutoLoad: shouldAutoLoad,
    autoLoadState: autoLoadState,
    setAutoLoadPreference: setAutoLoadPreference,
    recordLoadFailure: recordLoadFailure,
    LOAD_MARKER_KEY: LOAD_MARKER_KEY,
    beginLoadAttempt: beginLoadAttempt,
    clearLoadAttempt: clearLoadAttempt,
    readLoadMarker: readLoadMarker,
    checkCrashMarker: checkCrashMarker,
    isLoaded: isLoaded,
    getStatus: getStatus,
    getPlan: getPlan,
    SAMPLE_TRANSCRIPT: SAMPLE_TRANSCRIPT,
    BENCHMARK_TASKS: BENCHMARK_TASKS,
    buildBenchmarkMessages: buildBenchmarkMessages,
    parseFlashcards: parseFlashcards,
    parseQuiz: parseQuiz,
    checkBenchmarkOutput: checkBenchmarkOutput,
    scoreBenchmark: scoreBenchmark,
    classicBaseline: classicBaseline,
    // Test hook: inject a fake generator without downloading anything.
    _setGeneratorForTests: function (fn, lib) {
      state.generator = fn;
      state.lib = lib || {};
      state.status = fn ? 'ready' : 'idle';
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.NovaV2 = api;
})(typeof window !== 'undefined' ? window : globalThis);
