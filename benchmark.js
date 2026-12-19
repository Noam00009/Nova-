/* Nova v2 — Trace-jobs benchmark page logic. */
(function () {
  'use strict';
  var V2 = window.NovaV2;
  var loadBtn = document.getElementById('benchLoadBtn');
  var cancelBtn = document.getElementById('benchCancelBtn');
  var runBtn = document.getElementById('benchRunBtn');
  var statusEl = document.getElementById('benchStatus');
  var deviceEl = document.getElementById('benchDevice');
  var barEl = document.getElementById('benchBar');
  var resultsEl = document.getElementById('benchResults');
  var scoreEl = document.getElementById('benchScore');
  document.getElementById('benchTranscript').textContent =
    V2.SAMPLE_TRANSCRIPT;

  /* Living orb state (CSS animates from body[data-orb]) */
  function setOrb(state, fraction) {
    document.body.setAttribute('data-orb', state);
    var orb = document.getElementById('benchOrb');
    if (orb && fraction != null) {
      orb.style.setProperty('--orb-progress',
        String(Math.max(0, Math.min(1, fraction))));
    }
  }

  function storage() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  // Crash-loop guard first: a marker left by a tab that died
  // mid-load records failure, so this page opens safely and does
  // not auto-load into another crash.
  var crashedLastLoad = V2.checkCrashMarker(storage());
  V2.detectCaps().then(function (caps) {
    var plan = V2.planDevice(caps);
    deviceEl.textContent = plan.note + (plan.supported
      ? ' Download: ~' + plan.downloadMB + ' MB once, then cached.'
      : '');
    if (!plan.supported) {
      loadBtn.disabled = true;
      statusEl.textContent = 'This device cannot run the v2 model. ' +
        'Nova Classic baseline results are still shown per task.';
      return;
    }
    if (caps.mobile && plan.device === 'wasm') {
      deviceEl.textContent += ' On this phone v2 will be slow on ' +
        'the CPU; the smaller phone model helps.';
    }
    var pref = V2.autoLoadState(storage());
    if (pref === 'off') {
      statusEl.textContent = 'Auto-load is off (you cancelled or ' +
        'turned it off in chat). Load manually to run the benchmark.';
    } else if (pref === 'failed') {
      statusEl.textContent = crashedLastLoad
        ? 'The real AI brain was too heavy for this browser and ' +
          'the tab crashed last time, so it will not auto-load. ' +
          'Tap retry to try the smaller phone brain.'
        : 'Nova v2 failed to load last time, so it will not ' +
          'auto-load. Tap load to retry.';
      loadBtn.textContent = 'Retry loading Nova v2';
    } else if (!V2.isLoaded()) {
      // Gentle auto-load: idle + visible only, never first paint.
      var fire = function () {
        if (document.visibilityState === 'hidden') {
          document.addEventListener('visibilitychange', function once() {
            if (document.visibilityState === 'visible') {
              document.removeEventListener('visibilitychange', once);
              setTimeout(fire, 1500);
            }
          });
          return;
        }
        loadModel();
      };
      if (window.requestIdleCallback) {
        window.requestIdleCallback(function () { setTimeout(fire, 2500); },
          { timeout: 6000 });
      } else {
        setTimeout(fire, 3000);
      }
    }
  });

  cancelBtn.addEventListener('click', function () {
    setOrb('idle', 0);
    V2.setAutoLoadPreference(storage(), false);
    V2.cancelLoad();
    statusEl.textContent = 'Download cancelled.';
    loadBtn.hidden = false;
    cancelBtn.hidden = true;
    barEl.style.width = '0%';
  });

  function loadModel() {
    loadBtn.hidden = true;
    cancelBtn.hidden = false;
    statusEl.textContent = 'Downloading the model… keep this tab open.';
    setOrb('downloading', 0);
    V2.loadModel(function (p) {
      if (p.totalMB > 0) {
        setOrb('downloading', p.percent / 100);
        barEl.style.width = p.percent.toFixed(1) + '%';
        statusEl.textContent = 'Downloading… ' + p.loadedMB.toFixed(0) +
          ' / ' + p.totalMB.toFixed(0) + ' MB (' +
          p.percent.toFixed(0) + '%)';
      }
    }).then(function (plan) {
      setOrb('idle', 1);
      cancelBtn.hidden = true;
      barEl.style.width = '100%';
      V2.setAutoLoadPreference(storage(), true);
      statusEl.textContent = 'Nova v2 loaded (' + plan.modelName + ') on ' +
        (plan.device === 'webgpu' ? 'your GPU (WebGPU)' : 'your CPU (WASM)') +
        '. Now run the benchmark.';
      runBtn.disabled = false;
    }).catch(function (err) {
      setOrb('idle', 0);
      cancelBtn.hidden = true;
      if (/cancelled/.test(String(err && err.message))) {
        statusEl.textContent = 'Auto-load cancelled — it will not ' +
          'auto-load again unless you load it manually.';
        loadBtn.hidden = false;
      } else {
        V2.recordLoadFailure(storage());
        loadBtn.hidden = false;
        loadBtn.textContent = 'Retry loading Nova v2';
        statusEl.textContent = 'Could not load v2: ' +
          String(err && err.message || err) +
          ' Nova will not keep retrying by itself.';
      }
    });
  }
  loadBtn.addEventListener('click', loadModel);

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  runBtn.addEventListener('click', function () {
    runBtn.disabled = true;
    setOrb('thinking');
    resultsEl.innerHTML = '';
    scoreEl.textContent = 'Running… each task streams below as the ' +
      'model writes it. On a phone CPU this can take minutes.';
    var results = [];
    var chain = Promise.resolve();

    V2.BENCHMARK_TASKS.forEach(function (task) {
      chain = chain.then(function () {
        var card = el('article', 'bench-task');
        card.appendChild(el('h3', null, task.title));
        var meta = el('p', 'bench-meta', 'Nova v2 is writing…');
        var out = el('pre', 'bench-output', '');
        var checksEl = el('ul', 'bench-checks');
        var classic = el('details', 'bench-classic');
        classic.appendChild(el('summary', null,
          'Nova Classic baseline (tiny extractive brain)'));
        classic.appendChild(el('pre', 'bench-output classic',
          V2.classicBaseline(task.id)));
        card.appendChild(meta);
        card.appendChild(out);
        card.appendChild(checksEl);
        card.appendChild(classic);
        resultsEl.appendChild(card);
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        var started = Date.now();
        return V2.generate(V2.buildBenchmarkMessages(task), {
          temperature: 0.3, // benchmark = careful, not creative
          maxNewTokens: 420, // plan cap applies on phones (memory)
          onToken: function (piece, full) { out.textContent = full; }
        }).then(function (result) {
          out.textContent = result.text;
          var secs = ((Date.now() - started) / 1000).toFixed(1);
          meta.textContent = 'Nova v2 · ' + secs + 's · ~' +
            result.tokensPerSecond.toFixed(1) + ' tokens/sec';
          results.push({ taskId: task.id, text: result.text });
          V2.checkBenchmarkOutput(task.id, result.text)
            .forEach(function (check) {
              var li = el('li', check.pass ? 'pass' : 'fail');
              var badge = el('span', 'check-icon');
              badge.setAttribute('aria-label', check.pass ? 'Passed' : 'Failed');
              badge.innerHTML = check.pass
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
                : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
              li.appendChild(badge);
              li.appendChild(document.createTextNode(check.name +
                (check.detail ? ' (' + check.detail + ')' : '')));
              checksEl.appendChild(li);
            });
        }).catch(function (err) {
          meta.textContent = 'Failed: ' + String(err && err.message || err);
          results.push({ taskId: task.id, text: '' });
        });
      });
    });

    chain.then(function () {
      var score = V2.scoreBenchmark(results);
      var classicScore = V2.scoreBenchmark(
        V2.BENCHMARK_TASKS.map(function (t) {
          return { taskId: t.id, text: V2.classicBaseline(t.id) };
        }));
      var verdict = score.passed === score.total
        ? 'All automated checks passed — now do the Gemini ' +
          'side-by-side below before deciding anything.'
        : score.passed >= Math.ceil(score.total * 0.75)
          ? 'Most checks passed. Read the outputs critically and do ' +
            'the Gemini side-by-side before deciding.'
          : 'Too many checks failed — v2 is not ready to replace ' +
            'Gemini. Keep Gemini; use v2 as the free instant layer.';
      scoreEl.textContent = 'Scorecard: Nova v2 passed ' + score.passed +
        ' / ' + score.total + ' automated checks (Nova Classic ' +
        'baseline: ' + classicScore.passed + ' / ' + classicScore.total +
        '). ' + verdict;
      setOrb('idle');
      runBtn.disabled = false;
      runBtn.textContent = 'Run the benchmark again';
    });
  });
})();
