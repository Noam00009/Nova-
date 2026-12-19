/*
 * Nova v2 — a real open-weight AI model running in the browser.
 *
 * The model is Qwen2.5-0.5B-Instruct by Alibaba Cloud's Qwen team,
 * released under the Apache-2.0 licence. Nova did NOT write or train
 * this model — Nova is the app around it. The ONNX build
 * (onnx-community/Qwen2.5-0.5B-Instruct) is downloaded once from the
 * Hugging Face CDN, cached by the browser, and then runs entirely on
 * the user's device via Transformers.js (WebGPU when available, WASM
 * CPU fallback). No API keys, no inference server: chat text never
 * leaves the device when v2 answers.
 *
 * Sizes verified against the Hugging Face hub API on 2026-12-19:
 *   onnx/model_q4f16.onnx  ~483 MB  (WebGPU + shader-f16)
 *   onnx/model_quantized.onnx (q8) ~512 MB (WASM / no f16)
 * plus ~12 MB of tokenizer/config files.
 */
(function (global) {
  'use strict';

  var MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
  var MODEL_NAME = 'Qwen2.5-0.5B-Instruct';
  var MODEL_LICENCE = 'Apache-2.0';
  var LIBRARY_URL =
    'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm';
  var DOWNLOAD_MB = { q4f16: 495, q8: 524 }; // weights + tokenizer, approx

  var SYSTEM_PROMPT =
    'You are Nova, a friendly AI assistant running entirely inside the ' +
    'user\'s browser (your model is the open-weight Qwen2.5-0.5B-Instruct). ' +
    'Chat like a person: warm, natural and concise, not like an ' +
    'encyclopedia. Remember the conversation so far and answer ' +
    'follow-ups in context. Be honest about uncertainty: if you do ' +
    'not know something, say so instead of inventing facts. You are ' +
    'not human, and you are not Gemini, ChatGPT or Muse — never claim ' +
    'to be. You have no internet access in this mode and your ' +
    'knowledge may be out of date; for current facts, suggest the ' +
    'user ask Nova to search, which researches Wikipedia with sources.';

  /* ---------------------------------------------------------------- *
   * Device detection (pure logic, unit-tested)
   * caps: { webgpu: bool, shaderF16: bool, wasm: bool, mobile: bool }
   * ---------------------------------------------------------------- */
  function planDevice(caps) {
    caps = caps || {};
    if (caps.webgpu && caps.shaderF16) {
      return {
        supported: true, device: 'webgpu', dtype: 'q4f16',
        downloadMB: DOWNLOAD_MB.q4f16, speed: 'fast',
        note: 'WebGPU detected — the model will run on your GPU.'
      };
    }
    if (caps.webgpu) {
      return {
        supported: true, device: 'webgpu', dtype: 'q8',
        downloadMB: DOWNLOAD_MB.q8, speed: 'medium',
        note: 'WebGPU detected (no fp16 shaders) — using the q8 build.'
      };
    }
    if (caps.wasm) {
      return {
        supported: true, device: 'wasm', dtype: 'q8',
        downloadMB: DOWNLOAD_MB.q8, speed: 'slow',
        note: 'No WebGPU in this browser — the model will run on the ' +
          'CPU (WASM). Expect it to be slow, and on a phone it may ' +
          'run out of memory. Nova Classic still works either way.'
      };
    }
    return {
      supported: false, device: null, dtype: null, downloadMB: 0,
      speed: 'none',
      note: 'This browser cannot run the v2 model (no WebGPU or WASM). ' +
        'Nova Classic and web research still work.'
    };
  }

  // Probe the real browser. Returns caps for planDevice().
  function detectCaps() {
    var caps = {
      webgpu: false, shaderF16: false,
      wasm: typeof WebAssembly !== 'undefined',
      mobile: typeof navigator !== 'undefined' &&
        /iPhone|iPad|Android/i.test(navigator.userAgent || '')
    };
    if (typeof navigator === 'undefined' || !navigator.gpu) {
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
  function shouldAutoLoad(storage) {
    try {
      return !!storage && storage.getItem(PREF_KEY) === 'on';
    } catch (e) { return false; }
  }
  function setAutoLoadPreference(storage, on) {
    try {
      if (storage) storage.setItem(PREF_KEY, on ? 'on' : 'off');
    } catch (e) { /* private mode etc. — preference just won't stick */ }
    return !!on;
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
  function loadModel(onProgress) {
    if (isLoaded()) return Promise.resolve(state.plan);
    var token = ++state.loadToken;
    state.status = 'loading';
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
        }
        var fileProgress = {};
        return lib.pipeline('text-generation', MODEL_ID, {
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
          return plan;
        });
      });
    }).catch(function (err) {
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
    var temperature = options.temperature == null ? 0.7 : options.temperature;
    return state.generator(messages, {
      max_new_tokens: options.maxNewTokens || 320,
      temperature: Math.max(0.05, temperature),
      top_p: 0.9,
      do_sample: temperature > 0.05,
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
    var messages = [{ role: 'system', content: SYSTEM_PROMPT }];
    (history || []).slice(-16).forEach(function (m) {
      messages.push({ role: m.role, content: m.content });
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
    SYSTEM_PROMPT: SYSTEM_PROMPT,
    planDevice: planDevice,
    detectCaps: detectCaps,
    loadModel: loadModel,
    cancelLoad: cancelLoad,
    generate: generate,
    chatMessages: chatMessages,
    PREF_KEY: PREF_KEY,
    shouldAutoLoad: shouldAutoLoad,
    setAutoLoadPreference: setAutoLoadPreference,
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
