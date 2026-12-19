/*
 * Nova — brain.js
 * ===============
 * The entire "brain" of Nova, written from scratch. No API keys, no servers
 * of our own. The neural network and knowledge layer run locally (browser
 * or Node); the only network calls are optional web research to free,
 * no-key sources (Wikipedia, DuckDuckGo and Open-Meteo weather) when a
 * question needs them.
 *
 * Nova has two parts that work together:
 *
 *  1. A tiny neural language model (class TinyLanguageModel).
 *     It is a real neural network: word embeddings -> a hidden layer with
 *     tanh activation -> a softmax output layer that predicts the next word.
 *     It is trained by backpropagation (with the Adam optimiser) on a small
 *     corpus of English text embedded below. It has only tens of thousands
 *     of parameters — Gemini-class models have trillions and were trained on
 *     huge computer clusters, so Nova is NOT comparable in knowledge or
 *     reasoning. What it does prove is the core idea: a network learning
 *     language patterns from examples, entirely on your device.
 *
 *  2. A hand-written knowledge & reasoning layer (class KnowledgeLayer).
 *     Curated facts, intent matching, a safe maths parser, date/time,
 *     unit conversions and conversation memory (like remembering your name).
 *     This is what makes Nova feel useful day to day.
 *
 * 3. Web research (research() below): for explicit "search…" requests and
 *    factual questions the knowledge layer cannot answer, Nova looks the
 *    topic up on Wikipedia (falling back to DuckDuckGo's instant answers)
 *    and answers with a source link. Real Google Search needs a paid API
 *    key, and scraping Google breaks their terms, so Nova uses these free
 *    sources instead — still $0, still no keys. Only the research query
 *    leaves the device, and only when researching.
 *
 * The router (class NovaBrain) asks the knowledge layer first; creative
 * requests go to the language model (labelled as the little model
 * "dreaming"); unknown factual questions go to web research; anything
 * else gets an honest admission of limits.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 1. The training corpus
   * ------------------------------------------------------------------ *
   * A few kilobytes of plain English the neural network learns from.
   * To teach Nova more language, add sentences here (keep the vocabulary
   * reasonably small — every new word makes the network bigger) and reload.
   * The corpus deliberately reuses words so a tiny model can learn patterns.
   */
  var CORPUS = [
    'the sun is a star and the earth goes around the sun.',
    'the moon goes around the earth and the moon shines at night.',
    'water is made of hydrogen and oxygen and we drink water every day.',
    'plants use sunlight and water to make food and oxygen.',
    'the sky is blue because air scatters blue light from the sun.',
    'gravity pulls things down to the earth and keeps the moon near the earth.',
    'a computer stores information and follows instructions very fast.',
    'the internet connects computers all over the world.',
    'a phone can call people and take photos and play music.',
    'music is made of sounds and rhythms and songs make people happy.',
    'reading books helps you learn new words and new ideas.',
    'learning takes practice and practice makes you better every day.',
    'a good question is the start of learning something new.',
    'science asks questions and tests ideas with experiments.',
    'history tells the story of people and places from the past.',
    'the ocean is deep and full of fish and whales and waves.',
    'mountains are tall and rivers flow from mountains to the sea.',
    'rain falls from clouds and snow falls when the air is cold.',
    'fire needs fuel and oxygen and heat to keep burning.',
    'electricity powers lights and computers and trains and cars.',
    'a bicycle has two wheels and pedals and a chain.',
    'a car has four wheels and an engine and seats for people.',
    'airplanes fly through the sky with wings and engines.',
    'trains run on tracks and carry people between cities.',
    'a city has streets and buildings and parks and people.',
    'a school is a place where students learn from teachers.',
    'teachers help students learn and students ask teachers questions.',
    'friends help each other and play together and talk together.',
    'family is important and we care for the people we love.',
    'food gives us energy and sleep helps our body rest.',
    'exercise makes the body strong and the mind clear.',
    'the heart pumps blood and the brain thinks and remembers.',
    'eyes see light and ears hear sound and hands feel touch.',
    'dogs are loyal animals and cats like to sleep in the sun.',
    'birds fly with wings and fish swim with fins.',
    'trees give shade and clean air and homes for birds.',
    'flowers bloom in spring and leaves fall in autumn.',
    'the seasons change because the earth tilts as it goes around the sun.',
    'day and night happen because the earth spins on its axis.',
    'a year is the time the earth takes to go around the sun.',
    'time moves forward and clocks help us measure time.',
    'numbers help us count and measure and build things.',
    'adding and multiplying numbers is useful every day.',
    'a triangle has three sides and a square has four sides.',
    'a circle is round and every point is the same distance from the center.',
    'artists paint pictures and musicians play songs for people.',
    'stories have a beginning and a middle and an end.',
    'a hero in a story faces a problem and finds a way.',
    'kindness makes the world better and small acts matter.',
    'curiosity leads to discovery and discovery leads to knowledge.',
    'the stars shine at night and planets move around stars.',
    'mars is a red planet and jupiter is the biggest planet.',
    'the earth is our home and we should take care of it.',
    'robots follow instructions and machines help people work.',
    'an ai model learns patterns from examples called data.',
    'nova is a tiny ai that lives in your browser.',
    'nova has no servers and no keys and works offline.',
    'you can ask nova questions and nova will try to help.',
    'hello my friend it is good to see you today.',
    'thank you for talking with me and asking good questions.',
    'i am learning new words and new ideas every day.',
    'the little robot woke up and looked at the bright stars.',
    'the little robot walked through the forest and found a river.',
    'the cat sat by the window and watched the rain fall.',
    'the dog ran through the park and chased a red ball.',
    'once there was a small boat that sailed across the sea.',
    'the boat sailed past islands and under bright stars.',
    'a brave knight rode a horse to a castle on a hill.',
    'the knight helped the people of the village every day.',
    'in a small village by the sea people fished and sang songs.',
    'the baker made fresh bread every morning for the village.',
    'children played in the park and laughed under the trees.',
    'the teacher read a story and the students listened quietly.',
    'music filled the room and everyone began to dance.',
    'the moon rose over the mountains and the lake was calm.',
    'snow covered the fields and the world was white and quiet.',
    'spring brought flowers and birds and warm sunny days.',
    'the scientist built a machine and tested it many times.',
    'the machine worked and the scientist smiled with joy.',
    'learning a language takes time and patience and practice.',
    'words carry meaning and sentences carry ideas.',
    'a question can open a door to a new world of ideas.',
    'the library was full of books about science and history.',
    'she opened the book and began to read the first page.',
    'he wrote a song about the sea and the stars and home.',
    'they built a bridge over the river together.',
    'teamwork helps people build things bigger than themselves.',
    'the garden grew tomatoes and flowers and tall green trees.',
    'bees visit flowers and help plants make seeds.',
    'honey is sweet and bees make honey in their hive.',
    'the wind blew through the trees and leaves danced in the air.',
    'thunder roared and lightning flashed across the dark sky.',
    'after the storm the rainbow appeared over the hills.',
    'the baby laughed and clapped her hands with joy.',
    'grandma told stories by the fire on cold winter nights.',
    'the old lighthouse guided ships safely to the harbor.',
    'waves crashed on the rocks and seagulls cried overhead.',
    'the desert was hot and dry and the sun was bright.',
    'camels walk across the desert and carry water for the journey.',
    'penguins live in cold places and swim in icy water.',
    'elephants are big and strong and very smart animals.',
    'the lion is called the king of the animals.',
    'owls hunt at night and sleep during the day.',
    'butterflies have colorful wings and fly from flower to flower.',
    'a seed grows into a plant with water and sunlight and time.',
    'the farmer planted seeds in spring and harvested in autumn.',
    'bread is made from wheat and water and yeast and salt.',
    'cheese is made from milk and takes time to age.',
    'cooking is an art and good food brings people together.',
    'the chef tasted the soup and added a little salt.',
    'breakfast gives energy for the morning and lunch for the day.',
    'sleep is important for memory and health and mood.',
    'dreams happen when we sleep and the brain sorts memories.',
    'memory helps us learn from the past and plan the future.',
    'the future is built by what we learn and do today.',
    'every expert was once a beginner who kept practicing.',
    'mistakes help us learn if we think about them honestly.',
    'asking for help is smart and helping others is kind.',
    'the internet changed how people learn and work and talk.',
    'phones and computers connect people across the world.',
    'a website is made of code that browsers read and show.',
    'code is a set of instructions that a computer follows.',
    'programmers write code to build apps and games and tools.',
    'a game can teach skills and bring friends together.',
    'chess is a game of strategy and patience and planning.',
    'football players run and kick the ball to score goals.',
    'running and swimming and cycling keep the body fit.',
    'the olympics bring athletes from all over the world.',
    'medals are given to winners but effort matters most.',
    'art and music and stories make life richer and deeper.',
    'a poem uses words like music to paint feelings.',
    'the poet wrote about love and loss and hope.',
    'hope helps people keep going through hard times.',
    'courage means acting even when you feel afraid.',
    'the explorer crossed oceans and mapped new lands.',
    'maps help us find places and understand the world.',
    'every country has its own language and culture and food.',
    'travel teaches us about people and places and ourselves.',
    'jerusalem is an old city with a long and rich history.',
    'israel is a small country by the mediterranean sea.',
    'hebrew is an ancient language spoken in israel today.',
    'english is spoken by people in many countries.',
    'learning two languages makes the brain stronger.',
    'the mediterranean sea touches europe and africa and asia.',
    'africa is a big continent with deserts and jungles and rivers.',
    'asia is the largest continent and europe is smaller.',
    'the nile is a long river in africa and the amazon in america.',
    'volcanoes erupt when hot rock rises from under the earth.',
    'earthquakes shake the ground when rocks move suddenly.',
    'the earth has layers and the center is very hot.',
    'diamonds form deep under the earth over a long time.',
    'gold is a metal that people have valued for ages.',
    'iron and steel are used to build bridges and buildings.',
    'glass is made from sand melted at high heat.',
    'plastic is useful but we should not waste it.',
    'recycling helps save resources and protect nature.',
    'clean water is precious and we should not waste water.',
    'solar panels turn sunlight into electricity for homes.',
    'wind turbines turn wind into clean energy.',
    'energy from the sun and wind does not pollute the air.',
    'the climate is changing and people must act wisely.',
    'planting trees helps the earth and the air we breathe.',
    'small choices every day add up to big change.',
    'the little ai learned words and tried to answer questions.',
    'it was not perfect but it learned a little every day.',
    'people smiled when the little ai told a funny joke.',
    'a joke can make a hard day feel lighter.',
    'laughter is good for the heart and the mind.',
    'good friends listen and care and tell the truth.',
    'truth matters and honesty builds trust between people.',
    'trust takes time to build and care to keep.',
    'the story ends but learning never really ends.',
    'tomorrow is a new day full of chances to learn.',
    'dream big and start small and keep going.',
    'you are capable of learning hard things step by step.',
    'one step at a time is how mountains are climbed.',
    'the journey of learning begins with a single question.'
  ].join(' ');

  /* ------------------------------------------------------------------ *
   * 2. Small utilities
   * ------------------------------------------------------------------ */

  // Deterministic random number generator (mulberry32) so training and
  // tests behave the same way every run when given the same seed.
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Split text into word tokens plus sentence punctuation.
  function tokenize(text) {
    var matches = String(text).toLowerCase().match(/[a-z0-9']+|[.!?,]/g);
    return matches || [];
  }

  function capitalize(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  /* ------------------------------------------------------------------ *
   * 3. The tiny neural language model
   * ------------------------------------------------------------------ *
   * Architecture (all maths written by hand):
   *   context = previous 4 words
   *   each word -> embedding vector (16 numbers), concatenated
   *   concatenated vector -> hidden layer (48 neurons, tanh)
   *   hidden -> output scores for every word in the vocabulary
   *   softmax -> probabilities for the next word
   * Training: cross-entropy loss, backpropagation, Adam optimiser.
   */
  function TinyLanguageModel(options) {
    options = options || {};
    this.contextSize = options.contextSize || 4;
    this.embeddingDim = options.embeddingDim || 16;
    this.hiddenDim = options.hiddenDim || 48;
    this.rng = makeRng(options.seed == null ? 42 : options.seed);
    this.trained = false;
    this.epochsDone = 0;
    this.lastLoss = null;
    this.initialLoss = null;

    // Build the vocabulary from the corpus.
    var tokens = tokenize(CORPUS);
    this.tokens = tokens;
    var counts = {};
    tokens.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    var vocab = ['<unk>'];
    var seen = { '<unk>': 0 };
    tokens.forEach(function (t) {
      // Rare words (seen once) become <unk>: a tiny model cannot learn
      // them anyway, and a smaller vocabulary trains much faster.
      if (counts[t] >= 2 && !(t in seen)) { seen[t] = vocab.length; vocab.push(t); }
    });
    this.vocab = vocab;
    this.wordToId = seen;
    this.vocabSize = vocab.length;

    // Training examples: (previous 4 word ids) -> next word id.
    this.examples = [];
    for (var i = this.contextSize; i < tokens.length; i++) {
      if (!(tokens[i] in seen)) continue; // cannot learn to predict <unk>
      var ctx = [];
      for (var j = i - this.contextSize; j < i; j++) {
        ctx.push(tokens[j] in seen ? seen[tokens[j]] : 0);
      }
      this.examples.push({ ctx: ctx, target: seen[tokens[i]] });
    }

    this._initWeights();
  }

  TinyLanguageModel.prototype._initWeights = function () {
    var rng = this.rng;
    function matrix(rows, cols, scale) {
      var m = new Float32Array(rows * cols);
      for (var i = 0; i < m.length; i++) m[i] = (rng() * 2 - 1) * scale;
      return m;
    }
    var V = this.vocabSize, D = this.embeddingDim, H = this.hiddenDim;
    this.inputDim = this.contextSize * D; // context embeddings concatenated
    this.embeddings = matrix(V, D, 0.5 / Math.sqrt(D));       // word meanings
    this.W1 = matrix(H, this.inputDim, 1 / Math.sqrt(this.inputDim));
    this.b1 = new Float32Array(H);
    this.W2 = matrix(V, H, 1 / Math.sqrt(H));                 // hidden -> words
    this.b2 = new Float32Array(V);
    // Adam optimiser state (first/second moment estimates per parameter).
    this._adam = {};
    var self = this;
    ['embeddings', 'W1', 'b1', 'W2', 'b2'].forEach(function (name) {
      self._adam[name] = {
        m: new Float32Array(self[name].length),
        v: new Float32Array(self[name].length)
      };
    });
    this._adamStep = 0;
    this.parameterCount =
      this.embeddings.length + this.W1.length + this.b1.length +
      this.W2.length + this.b2.length;
  };

  // Forward pass: context ids -> { hidden, probs, inputVec }
  // The context embeddings are concatenated (not averaged) so the network
  // knows word ORDER: "dog bites man" differs from "man bites dog".
  TinyLanguageModel.prototype._forward = function (ctxIds) {
    var D = this.embeddingDim, H = this.hiddenDim, V = this.vocabSize;
    var I = this.inputDim;
    var input = new Float32Array(I);
    for (var c = 0; c < ctxIds.length; c++) {
      var base = ctxIds[c] * D;
      for (var d = 0; d < D; d++) input[c * D + d] = this.embeddings[base + d];
    }

    var hidden = new Float32Array(H);
    for (var h = 0; h < H; h++) {
      var sum = this.b1[h];
      var row = h * I;
      for (var d2 = 0; d2 < I; d2++) sum += input[d2] * this.W1[row + d2];
      hidden[h] = Math.tanh(sum);
    }

    var logits = new Float32Array(V);
    var max = -Infinity;
    for (var v = 0; v < V; v++) {
      var s = this.b2[v];
      var vrow = v * H;
      for (var h2 = 0; h2 < H; h2++) s += hidden[h2] * this.W2[vrow + h2];
      logits[v] = s;
      if (s > max) max = s;
    }
    var probs = new Float32Array(V);
    var total = 0;
    for (var v2 = 0; v2 < V; v2++) {
      probs[v2] = Math.exp(logits[v2] - max);
      total += probs[v2];
    }
    for (var v3 = 0; v3 < V; v3++) probs[v3] /= total;
    return { input: input, hidden: hidden, probs: probs };
  };

  // One training epoch over shuffled examples, in minibatches.
  // Returns the average loss (lower = predicting better).
  TinyLanguageModel.prototype.trainEpoch = function (learningRate) {
    var lr = learningRate || 0.01;
    var D = this.embeddingDim, H = this.hiddenDim, V = this.vocabSize;
    var I = this.inputDim;
    var examples = this.examples.slice();
    // Fisher-Yates shuffle with our seeded RNG.
    for (var i = examples.length - 1; i > 0; i--) {
      var j = Math.floor(this.rng() * (i + 1));
      var tmp = examples[i]; examples[i] = examples[j]; examples[j] = tmp;
    }
    var batchSize = 32;
    var totalLoss = 0;
    // Gradient buffers are reused across batches (zeroed each batch).
    var grads = {
      embeddings: new Float32Array(this.embeddings.length),
      W1: new Float32Array(this.W1.length),
      b1: new Float32Array(H),
      W2: new Float32Array(this.W2.length),
      b2: new Float32Array(V)
    };

    for (var start = 0; start < examples.length; start += batchSize) {
      var batch = examples.slice(start, start + batchSize);
      grads.embeddings.fill(0); grads.W1.fill(0); grads.b1.fill(0);
      grads.W2.fill(0); grads.b2.fill(0);

      for (var b = 0; b < batch.length; b++) {
        var ex = batch[b];
        var fwd = this._forward(ex.ctx);
        totalLoss += -Math.log(Math.max(fwd.probs[ex.target], 1e-9));

        // Gradient of cross-entropy + softmax: probs - oneHot(target).
        var dLogits = Float32Array.from(fwd.probs);
        dLogits[ex.target] -= 1;

        // Output layer gradients + backprop into hidden layer.
        var dHidden = new Float32Array(H);
        for (var v = 0; v < V; v++) {
          var dl = dLogits[v];
          grads.b2[v] += dl;
          var vrow = v * H;
          for (var h = 0; h < H; h++) {
            grads.W2[vrow + h] += fwd.hidden[h] * dl;
            dHidden[h] += this.W2[vrow + h] * dl;
          }
        }
        // Through tanh: derivative is (1 - tanh^2).
        var dInput = new Float32Array(I);
        for (var h2 = 0; h2 < H; h2++) {
          var dh = dHidden[h2] * (1 - fwd.hidden[h2] * fwd.hidden[h2]);
          grads.b1[h2] += dh;
          var hrow = h2 * I;
          for (var d = 0; d < I; d++) {
            grads.W1[hrow + d] += fwd.input[d] * dh;
            dInput[d] += this.W1[hrow + d] * dh;
          }
        }
        // Embeddings: each context position gets its own slice of gradient.
        for (var c = 0; c < ex.ctx.length; c++) {
          var base = ex.ctx[c] * D;
          for (var d2 = 0; d2 < D; d2++) {
            grads.embeddings[base + d2] += dInput[c * D + d2];
          }
        }
      }

      // Adam update for every parameter. Bias corrections are computed
      // once per batch (not per parameter) — much faster.
      this._adamStep++;
      var t = this._adamStep;
      var beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
      var biasCorr1 = 1 - Math.pow(beta1, t);
      var biasCorr2 = 1 - Math.pow(beta2, t);
      var self = this;
      ['embeddings', 'W1', 'b1', 'W2', 'b2'].forEach(function (name) {
        var param = self[name], grad = grads[name];
        var m = self._adam[name].m, v = self._adam[name].v;
        for (var k = 0; k < param.length; k++) {
          var g = grad[k] / batch.length;
          m[k] = beta1 * m[k] + (1 - beta1) * g;
          v[k] = beta2 * v[k] + (1 - beta2) * g * g;
          var mHat = m[k] / biasCorr1;
          var vHat = v[k] / biasCorr2;
          param[k] -= lr * mHat / (Math.sqrt(vHat) + eps);
        }
      });
    }

    this.epochsDone++;
    this.lastLoss = totalLoss / examples.length;
    if (this.initialLoss == null) this.initialLoss = this.lastLoss;
    if (this.epochsDone >= 1) this.trained = true;
    return this.lastLoss;
  };

  // Train for N epochs synchronously (used by tests / Node).
  TinyLanguageModel.prototype.train = function (epochs, onEpoch) {
    var loss = null;
    for (var e = 0; e < epochs; e++) {
      loss = this.trainEpoch();
      if (onEpoch) onEpoch(e + 1, epochs, loss);
    }
    return loss;
  };

  // Train in small slices so the browser UI stays responsive.
  // onProgress(epoch, totalEpochs, loss); returns a Promise.
  TinyLanguageModel.prototype.trainAsync = function (epochs, onProgress) {
    var self = this;
    var done = 0;
    return new Promise(function (resolve) {
      function slice() {
        var sliceStart = Date.now();
        // Train until ~30ms have passed, then yield to the browser.
        while (done < epochs && Date.now() - sliceStart < 30) {
          var loss = self.trainEpoch();
          done++;
          if (onProgress) onProgress(done, epochs, loss);
        }
        if (done < epochs) setTimeout(slice, 0);
        else resolve(self.lastLoss);
      }
      slice();
    });
  };

  // Generate text continuing from a prompt. Temperature controls randomness:
  // low = safe/predictable, high = wild.
  TinyLanguageModel.prototype.generate = function (prompt, options) {
    options = options || {};
    var maxWords = options.maxWords || 36;
    var temperature = options.temperature == null ? 0.8 : options.temperature;
    var rng = options.rng || this.rng;

    var promptTokens = tokenize(prompt || '').filter(function (t) {
      return t !== ',' ;
    });
    var ids = [];
    var self = this;
    promptTokens.forEach(function (t) {
      ids.push(t in self.wordToId ? self.wordToId[t] : 0);
    });
    // Pad short prompts with full stops: in training, a new sentence
    // usually follows a '.', so this looks like a sentence beginning.
    var dotId = this.wordToId['.'] || 0;
    while (ids.length < this.contextSize) ids.unshift(dotId);

    var out = [];
    for (var step = 0; step < maxWords; step++) {
      var ctx = ids.slice(-this.contextSize);
      var probs = this._forward(ctx).probs;
      // Apply temperature, then sample.
      var weights = new Float32Array(this.vocabSize);
      var total = 0;
      for (var v = 0; v < this.vocabSize; v++) {
        var w = Math.pow(Math.max(probs[v], 1e-12), 1 / Math.max(temperature, 0.05));
        var candidate = this.vocab[v];
        // Don't end the sentence before it has really started.
        if (out.length < 4 && (candidate === '.' || candidate === '!' || candidate === '?')) w = 0;
        // Gentle repetition penalty so it does not loop the same phrase.
        if (out.slice(-6).indexOf(candidate) !== -1) w *= 0.35;
        weights[v] = w;
        total += w;
      }
      var r = rng() * total;
      var picked = 0;
      for (var v2 = 0; v2 < this.vocabSize; v2++) {
        r -= weights[v2];
        if (r <= 0) { picked = v2; break; }
      }
      var word = this.vocab[picked];
      if (word === '<unk>') continue;
      out.push(word);
      ids.push(picked);
      if ((word === '.' || word === '!' || word === '?') && out.length >= 6) break;
    }
    // Turn tokens back into a readable sentence.
    var text = out.join(' ')
      .replace(/ ([.!?,])/g, '$1')
      .replace(/\bi\b/g, 'I')
      .trim();
    return capitalize(text);
  };

  /* ------------------------------------------------------------------ *
   * 4. Safe maths evaluator (recursive-descent parser, no eval)
   * ------------------------------------------------------------------ *
   * Supports + - * / % ^ parentheses, decimals, and functions:
   * sqrt, abs, sin, cos, tan, log, ln, round, floor, ceil, pi, e.
   * Anything else is rejected — arbitrary code can never run.
   */
  function evaluateMath(expression) {
    var s = String(expression).toLowerCase()
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
      .replace(/\btimes\b/g, '*').replace(/\bdivided by\b/g, '/')
      .replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-')
      .replace(/\s+/g, '');
    if (!s) throw new Error('empty expression');
    var pos = 0;

    function peek() { return s[pos]; }
    function parseExpression() {
      var value = parseTerm();
      while (peek() === '+' || peek() === '-') {
        var op = s[pos++];
        var rhs = parseTerm();
        value = op === '+' ? value + rhs : value - rhs;
      }
      return value;
    }
    function parseTerm() {
      var value = parsePower();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        var op = s[pos++];
        var rhs = parsePower();
        if (op === '*') value *= rhs;
        else if (op === '/') {
          if (rhs === 0) throw new Error('division by zero');
          value /= rhs;
        } else value %= rhs;
      }
      return value;
    }
    function parsePower() {
      var base = parseUnary();
      if (peek() === '^') {
        pos++;
        var exponent = parsePower(); // right-associative
        return Math.pow(base, exponent);
      }
      return base;
    }
    function parseUnary() {
      if (peek() === '-') { pos++; return -parseUnary(); }
      if (peek() === '+') { pos++; return parseUnary(); }
      return parseAtom();
    }
    function parseAtom() {
      if (peek() === '(') {
        pos++;
        var value = parseExpression();
        if (peek() !== ')') throw new Error('missing closing bracket');
        pos++;
        return value;
      }
      var numMatch = /^[0-9]*\.?[0-9]+/.exec(s.slice(pos));
      if (numMatch) {
        pos += numMatch[0].length;
        return parseFloat(numMatch[0]);
      }
      var nameMatch = /^[a-z]+/.exec(s.slice(pos));
      if (nameMatch) {
        var name = nameMatch[0];
        pos += name.length;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        var fns = {
          sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos,
          tan: Math.tan, log: Math.log10, ln: Math.log,
          round: Math.round, floor: Math.floor, ceil: Math.ceil
        };
        if (fns[name] && peek() === '(') {
          pos++;
          var arg = parseExpression();
          if (peek() !== ')') throw new Error('missing closing bracket');
          pos++;
          return fns[name](arg);
        }
        throw new Error('unknown name: ' + name);
      }
      throw new Error('unexpected character: ' + (peek() || 'end'));
    }

    var result = parseExpression();
    if (pos !== s.length) throw new Error('could not understand the whole expression');
    if (!isFinite(result)) throw new Error('result is not a finite number');
    return result;
  }

  function formatNumber(n) {
    if (Number.isInteger(n)) return String(n);
    return String(Math.round(n * 1e10) / 1e10);
  }

  /* ------------------------------------------------------------------ *
   * 5. Curated knowledge
   * ------------------------------------------------------------------ *
   * Hand-written facts. To teach Nova more, add entries here — that is
   * exactly how you grow a small AI's knowledge by hand.
   */
  var CAPITALS = {
    france: 'Paris', germany: 'Berlin', italy: 'Rome', spain: 'Madrid',
    portugal: 'Lisbon', 'united kingdom': 'London', england: 'London',
    ireland: 'Dublin', netherlands: 'Amsterdam', belgium: 'Brussels',
    switzerland: 'Bern', austria: 'Vienna', poland: 'Warsaw',
    'czech republic': 'Prague', hungary: 'Budapest', greece: 'Athens',
    turkey: 'Ankara', russia: 'Moscow', ukraine: 'Kyiv', sweden: 'Stockholm',
    norway: 'Oslo', denmark: 'Copenhagen', finland: 'Helsinki',
    iceland: 'Reykjavik', israel: 'Jerusalem', egypt: 'Cairo',
    jordan: 'Amman', lebanon: 'Beirut', syria: 'Damascus', iraq: 'Baghdad',
    iran: 'Tehran', 'saudi arabia': 'Riyadh', china: 'Beijing',
    japan: 'Tokyo', india: 'New Delhi', pakistan: 'Islamabad',
    thailand: 'Bangkok', vietnam: 'Hanoi', indonesia: 'Jakarta',
    australia: 'Canberra', 'new zealand': 'Wellington', canada: 'Ottawa',
    'united states': 'Washington, D.C.', usa: 'Washington, D.C.',
    america: 'Washington, D.C.', mexico: 'Mexico City', brazil: 'Brasilia',
    argentina: 'Buenos Aires', chile: 'Santiago', peru: 'Lima',
    'south africa': 'Pretoria', kenya: 'Nairobi', nigeria: 'Abuja',
    morocco: 'Rabat', algeria: 'Algiers', ethiopia: 'Addis Ababa'
  };

  var DEFINITIONS = {
    gravity: 'Gravity is the force that pulls objects toward each other. On Earth it pulls things down, and it is what keeps the Moon orbiting Earth and Earth orbiting the Sun.',
    photosynthesis: 'Photosynthesis is how plants make food: they use sunlight, water and carbon dioxide to produce sugar (energy) and release oxygen.',
    atom: 'An atom is the smallest unit of an element. It has a nucleus of protons and neutrons, with electrons moving around it.',
    dna: 'DNA is the molecule that stores the instructions for building and running a living organism — like a recipe book inside every cell.',
    evolution: 'Evolution is the change in living things over generations. Small variations that help survival get passed on, so species slowly change over time.',
    'black hole': 'A black hole is a region of space where gravity is so strong that nothing — not even light — can escape once it gets too close.',
    internet: 'The internet is a worldwide network connecting billions of computers so they can exchange information using shared rules called protocols.',
    computer: 'A computer is a machine that stores information and follows instructions (programs) to process it very quickly.',
    ai: 'AI (artificial intelligence) is software that performs tasks that usually need human intelligence, like understanding language or recognising images. I am a tiny example of it.',
    'artificial intelligence': 'Artificial intelligence is software that performs tasks that usually need human intelligence, like understanding language or recognising images. I am a tiny example of it.',
    'machine learning': 'Machine learning is a way of building AI where a model learns patterns from examples (data) instead of being given explicit rules for everything.',
    'neural network': 'A neural network is a maths model loosely inspired by the brain: layers of simple units ("neurons") connected by adjustable weights. Training adjusts the weights so the network gets better at a task. My little language brain is one.',
    electricity: 'Electricity is the flow of electric charge, usually electrons moving through a wire. It powers lights, motors and computers.',
    volcano: 'A volcano is an opening in the Earth\'s crust where hot rock (magma), ash and gases can erupt from underground.',
    earthquake: 'An earthquake is shaking of the ground caused by sudden movement of rock underground, usually along a fault line.',
    climate: 'Climate is the long-term pattern of weather in a place — temperature, rain and wind averaged over many years.',
    'solar system': 'The solar system is the Sun and everything bound to it by gravity: eight planets, dwarf planets, moons, asteroids and comets.',
    moon: 'The Moon is Earth\'s only natural satellite. It orbits Earth about once every 27 days and its gravity causes the ocean tides.',
    sun: 'The Sun is the star at the centre of our solar system. Its light and heat make life on Earth possible.',
    earth: 'Earth is our home planet — the only place known to have life, liquid-water oceans and an oxygen-rich atmosphere.',
    mars: 'Mars is the fourth planet from the Sun, often called the Red Planet because of its rusty iron-rich surface.',
    jupiter: 'Jupiter is the largest planet in the solar system — more than 1,300 Earths could fit inside it.',
    water: 'Water is a molecule of two hydrogen atoms and one oxygen atom (H2O). It covers about 71% of Earth\'s surface.',
    oxygen: 'Oxygen is a gas that animals need to breathe. Plants release it during photosynthesis.',
    democracy: 'Democracy is a system of government where citizens choose their leaders through free elections.',
    hebrew: 'Hebrew is an ancient Semitic language and the main language of Israel today, written right-to-left.',
    israel: 'Israel is a country in the Middle East on the eastern shore of the Mediterranean Sea. Its capital is Jerusalem.',
    jerusalem: 'Jerusalem is one of the oldest cities in the world and the capital of Israel, holy to Judaism, Christianity and Islam.',
    football: 'Football (soccer) is a team sport where players try to kick a ball into the other team\'s goal. It is the most popular sport in the world.',
    chess: 'Chess is a two-player strategy board game. Each player commands 16 pieces and wins by checkmating the opponent\'s king.',
    music: 'Music is organised sound — melody, rhythm and harmony — used to express feelings and tell stories.',
    energy: 'Energy is the ability to do work or cause change. It comes in forms like heat, light, motion and electricity, and it can change form but is never created or destroyed.',
    light: 'Light is electromagnetic radiation we can see. It travels at about 300,000 kilometres per second — the fastest speed in the universe.',
    sound: 'Sound is vibration travelling through air, water or solids. Our ears detect those vibrations and the brain interprets them.',
    brain: 'The human brain is the organ that thinks, remembers and controls the body. It has about 86 billion neurons.',
    heart: 'The heart is a muscle that pumps blood around the body, delivering oxygen and nutrients to every cell.',
    cell: 'A cell is the smallest unit of life. Your body is made of trillions of cells, each doing a specialised job.',
    virus: 'A virus is a tiny particle that can only reproduce by infecting a living cell and using it to make copies of itself.',
    bacteria: 'Bacteria are single-celled microorganisms. Most are harmless or helpful; a few cause disease.',
    'sky blue': 'The sky looks blue because air molecules scatter short blue wavelengths of sunlight in all directions (Rayleigh scattering) much more than other colours, so blue light reaches your eyes from everywhere in the sky.',
    rainbow: 'A rainbow appears when sunlight is split into colours by raindrops in the air, acting like tiny prisms.',
    seasons: 'Seasons happen because Earth\'s axis is tilted. As Earth orbits the Sun, each hemisphere takes turns leaning toward the Sun, changing sunlight and temperature.',
    tide: 'Tides are the regular rise and fall of sea level, mainly caused by the Moon\'s gravity pulling on Earth\'s oceans.',
    language: 'Language is a system of words and rules that lets people share thoughts, feelings and knowledge.',
    robot: 'A robot is a machine that can sense its surroundings and act on instructions, sometimes with a degree of autonomy.',
    algorithm: 'An algorithm is a step-by-step set of instructions for solving a problem — like a recipe, but for computers.',
    code: 'Code is text written in a programming language that tells a computer exactly what to do.',
    app: 'An app is a program designed for a specific purpose, usually on a phone or computer. I am one!',
    love: 'Love is a deep feeling of care and affection for someone or something. Philosophers and poets have tried to define it for thousands of years.',
    time: 'Time is how we measure change and order events — past, present and future. Clocks measure it using regular repeating processes.',
    money: 'Money is something people agree to use for exchange — coins, notes or digital balances that represent value.',
    school: 'School is where students learn knowledge and skills with the help of teachers.',
    book: 'A book is a collection of written pages that shares stories, knowledge or ideas across time and distance.'
  };

  var TOPIC_FACTS = {
    space: 'Space is mostly empty, but it contains stars, planets and galaxies. The nearest star to us after the Sun is Proxima Centauri, about 4.2 light-years away.',
    ocean: 'The ocean covers about 71% of Earth. The deepest point, the Mariana Trench, is almost 11 kilometres deep — deeper than Mount Everest is tall.',
    animals: 'There are over a million known animal species. The blue whale is the largest animal that has ever lived.',
    dinosaurs: 'Dinosaurs ruled Earth for about 165 million years. Birds are their living descendants — so technically, chickens are dinosaurs.',
    history: 'Writing was invented around 5,400 years ago in Mesopotamia, which is why recorded history starts roughly then.',
    science: 'Science is a method: ask a question, make a prediction, test it with experiments, and update your ideas based on evidence.',
    technology: 'The first programmable computer, the Analytical Engine, was designed by Charles Babbage in the 1830s — a century before one was built.',
    sport: 'The Olympic Games began in ancient Greece in 776 BCE and were revived in 1896.',
    food: 'Honey never spoils — archaeologists found 3,000-year-old honey in Egyptian tombs that is still edible.',
    human: 'Your body has about 37 trillion cells, and your brain generates roughly 20 watts of electrical power.',
    earth: 'Earth is the densest planet in the solar system and the only one known to have life.',
    weather: 'A single lightning bolt is about five times hotter than the surface of the Sun.',
    music: 'The oldest known musical instruments are flutes made from bird bone, about 40,000 years old.',
    art: 'The oldest cave paintings are over 45,000 years old — humans have been making art for a very long time.',
    israel: 'Israel is a small country by the Mediterranean Sea with a very long history. Hebrew, an ancient language, is spoken there today.',
    language: 'There are over 7,000 languages in the world. About half of humanity speaks one of just 23 of them.'
  };

  var JOKES = [
    'Why did the robot go on holiday? It needed to recharge its batteries.',
    'Why do programmers prefer dark mode? Because light attracts bugs.',
    'What do you call a fish without eyes? A fsh.',
    'Why did the maths book look sad? It had too many problems.',
    'What did the ocean say to the beach? Nothing, it just waved.',
    'Why don\'t scientists trust atoms? Because they make up everything.',
    'What do you call cheese that isn\'t yours? Nacho cheese.',
    'Why did the bicycle fall over? It was two-tired.',
    'How does a penguin build its house? Igloos it together.',
    'What did one wall say to the other? I\'ll meet you at the corner.',
    'Why did the computer catch a cold? It left its Windows open.',
    'What\'s a robot\'s favourite music? Heavy metal.'
  ];

  var CONVERSIONS = [
    // [from, to, multiplyBy, label]
    ['km', 'miles', 0.621371, 'kilometres to miles'],
    ['kilometers', 'miles', 0.621371, 'kilometres to miles'],
    ['kilometres', 'miles', 0.621371, 'kilometres to miles'],
    ['miles', 'km', 1.60934, 'miles to kilometres'],
    ['kg', 'pounds', 2.20462, 'kilograms to pounds'],
    ['kilograms', 'pounds', 2.20462, 'kilograms to pounds'],
    ['pounds', 'kg', 0.453592, 'pounds to kilograms'],
    ['lbs', 'kg', 0.453592, 'pounds to kilograms'],
    ['meters', 'feet', 3.28084, 'metres to feet'],
    ['metres', 'feet', 3.28084, 'metres to feet'],
    ['feet', 'meters', 0.3048, 'feet to metres'],
    ['cm', 'inches', 0.393701, 'centimetres to inches'],
    ['inches', 'cm', 2.54, 'inches to centimetres'],
    ['liters', 'gallons', 0.264172, 'litres to gallons'],
    ['litres', 'gallons', 0.264172, 'litres to gallons'],
    ['gallons', 'liters', 3.78541, 'gallons to litres'],
    ['hours', 'minutes', 60, 'hours to minutes'],
    ['minutes', 'seconds', 60, 'minutes to seconds'],
    ['days', 'hours', 24, 'days to hours'],
    ['weeks', 'days', 7, 'weeks to days'],
    ['years', 'days', 365, 'years to days']
  ];

  /* ------------------------------------------------------------------ *
   * 6. The knowledge & reasoning layer
   * ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ *
   * 5b. Conversational layer (smalltalk)
   * ------------------------------------------------------------------ *
   * Greetings, feelings, opinions and other human chat must feel like
   * talking to an AI, not like querying an encyclopedia. These replies
   * are instant, local, varied (rotating variants), name- and
   * time-aware, and must NEVER trigger web research. ("What's up"
   * once researched Wikipedia and returned an SNL sketch article.)
   */
  function dayPart(date) {
    var h = (date || new Date()).getHours();
    if (h < 5) return 'night';
    if (h < 12) return 'morning';
    if (h < 18) return 'afternoon';
    return 'evening';
  }


  var FUN_FACTS = [
    'Honey never spoils. Archaeologists found pots of honey in ancient Egyptian tombs, over 3,000 years old, that are still edible.',
    'Octopuses have three hearts, and two of them stop beating when they swim.',
    'There are more possible ways to shuffle a deck of cards than there are atoms on Earth. Every shuffle is probably unique in history.',
    'Bananas are berries, botanically speaking. Strawberries are not.',
    'The first oranges were not orange. Southeast Asian oranges were green, and the orange colour came from later breeding.',
    'Sea otters hold hands while sleeping so they do not drift away from each other.',
    'A day on Venus is longer than a year on Venus. It rotates that slowly.',
    'Your body produces about 25 million new cells every second.',
    'Wombat poop is cube-shaped. They stack it to mark territory.',
    'The unicorn is the national animal of Scotland.',
    'Hot water can freeze faster than cold water. It is called the Mpemba effect, and physicists still argue about exactly why.',
    'There is a species of jellyfish that can revert to its baby form and start life again, potentially forever.',
    'The dot over the letter i has a name: it is called a tittle.',
    'Cows have best friends, and they get stressed when separated from them.',
    'The shortest war in history lasted about 38 minutes, between Britain and Zanzibar in 1896.',
    'A single strand of spaghetti is called a spaghetto.',
    'Your nose can remember around 50,000 different scents.',
    'The heart of a blue whale is so big that a small child could swim through its arteries.',
    'Mantis shrimp can punch with the force of a bullet and see colours humans cannot imagine.',
    'The first computer programmer was Ada Lovelace, in the 1840s, a century before modern computers existed.',
    'Sound travels about 4.3 times faster in water than in air.',
    'There are more trees on Earth than stars in the Milky Way: roughly three trillion trees.',
    'A group of flamingos is called a flamboyance, which feels correct.',
    'The inventor of the Pringles can is buried in one.',
    'You share about 60 percent of your DNA with a banana.',
    'The Moon is drifting away from Earth by about 3.8 centimetres every year.',
    'Some turtles can breathe through their rear ends. Science calls it cloacal respiration; everyone else calls it unforgettable.',
    'The Eiffel Tower grows about 15 centimetres taller in summer as the iron expands in the heat.'
  ];
  // Rotate facts without repeating within a session (state.factOrder).
  function nextFact(state) {
    state = state || {};
    if (!state.factOrder || state.factIndex >= state.factOrder.length) {
      var order = FUN_FACTS.map(function (_, i) { return i; });
      // Deterministic-ish shuffle seeded by how many rounds we have done,
      // so tests can assert no repeats without depending on Math.random.
      var seed = (state.factRounds || 0) * 7 + 3;
      for (var i = order.length - 1; i > 0; i--) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        var j = seed % (i + 1);
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
      state.factOrder = order;
      state.factIndex = 0;
      state.factRounds = (state.factRounds || 0) + 1;
    }
    return FUN_FACTS[state.factOrder[state.factIndex++]];
  }

  // Nova is English-only by design (owner's decision, 2026-12-19):
  // Hebrew is out of scope, so Hebrew-script input gets a polite
  // English note instead of broken Hebrew from a tiny model.
  function isHebrewText(input) {
    var text = String(input || '');
    var hebrew = (text.match(/[\u0590-\u05FF]/g) || []).length;
    if (hebrew < 2) return false;
    var letters = (text.match(/[A-Za-z\u0590-\u05FF]/g) || []).length;
    return letters > 0 && hebrew / letters >= 0.3;
  }

  function englishOnlyReply() {
    return {
      text: 'I work in English only by design, so I can\'t answer ' +
        'in Hebrew properly. Please ask me in English and I\'ll ' +
        'help right away.',
      source: 'chat',
      sources: []
    };
  }

  // Returns { text, source: 'chat' } for conversational input, else null.
  // `state` carries { name, counters } so variants rotate and the
  // user's name is used when known.
  function conversationalReply(rawInput, state) {
    state = state || {};
    state.counters = state.counters || {};
    var name = state.name ? ', ' + state.name : '';
    var text = String(rawInput || '').trim();
    var lower = text.toLowerCase().replace(/[?!.\s]+$/g, '').trim();
    if (!lower) return null;
    function pick(key, variants) {
      var i = state.counters[key] || 0;
      var text = variants[i % variants.length];
      // Never say the exact same canned line twice in a row.
      if (text === state.lastChatText && variants.length > 1) {
        i++;
        text = variants[i % variants.length];
      }
      state.counters[key] = i + 1;
      state.lastChatText = text;
      return { text: text, source: 'chat' };
    }
    var part = dayPart(state.now);

    // "What's up" and friends — the original bug report.
    if (/^(?:hey|hi|hello|yo)?[,.!]?\s*(?:what'?s up|whats up|wassup|sup|what'?s new|what'?s happening|what'?s going on|how'?s it going|how'?s life|how are things|how'?s your day(?: going)?)$/.test(lower)) {
      return pick('whatsup', [
        'Not much' + name + ' — just here in your browser, ready to chat. What\'s up with you?',
        'All quiet on my side of the screen. What are we getting into today' + name + '?',
        'Same as always: thinking small thoughts at high speed. How about you?',
        'Hey' + name + '. Nothing exploded, which counts as a good day for a tiny AI. What\'s on your mind?'
      ]);
    }
    if (/^(?:how are you(?: doing| feeling)?|how do you feel|are you (?:ok|okay|alright|well)|how'?s it hanging)$/.test(lower)) {
      return pick('howareyou', [
        'Running smoothly, thanks' + name + ' — every neuron on this device is behaving. How are you doing?',
        'I\'m good. No servers to crash, no keys to expire — a very low-stress existence. How about you?',
        'Functioning within normal parameters, which for me is a great day. How are you?',
        'Pretty good, thanks. My real brain is waking up in the background, so I am about to get smarter. How about you?',
        'All systems cheerful. What have you been up to today?'
      ]);
    }
    if (/^(?:hi|hello|hey|yo|hola|shalom|good (?:morning|afternoon|evening|night)|morning|afternoon|evening)(?: there| nova| friend)?$/.test(lower)) {
      var hello = part === 'morning' ? 'Good morning'
        : part === 'afternoon' ? 'Good afternoon'
        : part === 'evening' ? 'Good evening' : 'Hello';
      return pick('greeting', [
        hello + name + '. I\'m Nova. What shall we talk about?',
        'Hey' + name + '. Good to see you. Ask me anything, or just chat.',
        hello + name + ' — Nova at your service. What can I do for you?'
      ]);
    }
    if (/^(?:thanks|thank you|thx|cheers|appreciated|many thanks)(?: nova| so much| a lot)?$/.test(lower)) {
      return pick('thanks', [
        'Any time' + name + '. That\'s literally what I\'m here for.',
        'You\'re welcome. What\'s next?',
        'Glad it helped. Keep the questions coming.'
      ]);
    }
    if (/^(?:bye|goodbye|see you(?: later| soon)?|good night|gtg|got to go|i have to go)$/.test(lower)) {
      return pick('bye', [
        'See you later' + name + '. I\'ll be right here in your browser.',
        'Goodbye' + name + ' — come back whenever. I don\'t sleep, I just wait.',
        'Later' + name + '. Take care out there in the physical world.'
      ]);
    }
    if (/^(?:cool|nice|awesome|great|wow|amazing|interesting|lol|haha+|ha|funny|ok|okay|sure|yes|yeah|yep|no|nope|right|exactly|true|fair enough|sounds good|got it|i see|oh|ah|hmm+|really|seriously|no way)$/.test(lower)) {
      return pick('ack', [
        'Right? What else is on your mind' + name + '?',
        'Ha — glad that landed. Want to keep going?',
        'Exactly. So, what\'s next?',
        'I know. Anyway — ask me something else, or just keep chatting.'
      ]);
    }
    if (/^(?:who|what) are you$/.test(lower) || /^what'?s your name$/.test(lower) ||
        /^tell me about yourself$/.test(lower)) {
      return pick('identity', [
        'I\'m Nova — an AI that lives in your browser. My Classic brain is a tiny neural network written from scratch, and my real AI brain (an open-weight model) loads automatically and runs on your device too. No API keys either way. I\'m not human, and I\'m not Gemini or Muse — I\'m smaller, and I\'ll tell you when I don\'t know something.'
      ]);
    }
    if (/^(?:what can you do|what do you do|your (?:abilities|features|skills)|help|what should i ask(?: you)?)$/.test(lower)) {
      return pick('abilities', [
        'Plenty. Chat with me, ask questions, get maths done exactly, convert units, hear a joke, or have me research a topic on Wikipedia with sources. My real AI brain loads by itself and runs on your device, free, no API key. Try "explain gravity", "search for Marie Curie", or just tell me how your day is going.'
      ]);
    }
    if (/^(?:are you (?:a )?(?:real|human|alive|conscious|sentient|an ai|a robot)|do you have feelings)$/.test(lower)) {
      return pick('real', [
        'Real software, not a human. I\'m code running in your browser — a small neural network, hand-written knowledge, and optionally a real open model on your device. No feelings, but I\'m built to be helpful and honest.'
      ]);
    }
    if (/^(?:who (?:made|created|built) you|where do you live|how old are you)$/.test(lower)) {
      return pick('origin', [
        'I was written from scratch as a learning project, and I live right here in this browser tab — my brain runs on your device, not on a server. That\'s why I work with no API keys and no account.'
      ]);
    }
    if (/(?:tell me|say) (?:a |another )?joke|make me laugh/.test(lower)) {
      return null; // Knowledge layer owns jokes (rotating list).
    }
    // Opinions and preferences: chat like a person, honestly.
    var fav = lower.match(/^what(?:'s| is) your favou?rite ([a-z ]+)$/);
    if (fav) {
      var favAnswers = {
        color: 'Coral fading into violet — have you seen my orb? I\'m biased, obviously.',
        colour: 'Coral fading into violet — have you seen my orb? I\'m biased, obviously.',
        food: 'I don\'t eat, but if I could, I\'d start with whatever smells best in a bakery. Bread seems to make humans very happy.',
        movie: 'I have a soft spot for films about robots learning to be helpful. No reason.',
        film: 'I have a soft spot for films about robots learning to be helpful. No reason.',
        song: 'Something with a good beat and a British butler voice over it. Very specific taste.',
        music: 'Something with a good beat and a British butler voice over it. Very specific taste.',
        animal: 'Owls. Big eyes, quiet, up all night thinking. We have a lot in common.',
        book: 'Any book that teaches me new words. My vocabulary is small, so every page counts.',
        sport: 'Chess, if that counts. It is the only sport where my kind gets invited.'
      };
      var thing = fav[1].trim();
      return pick('fav', [
        favAnswers[thing] ||
          'I don\'t have real preferences — I\'m software. But if I had to pick a favourite ' +
          thing + ', I\'d ask you first: what\'s yours?'
      ]);
    }
    if (/^(?:do you like|what do you think (?:about|of)) (.+)$/.test(lower)) {
      var topicMatch = lower.match(/^(?:do you like|what do you think (?:about|of)) (.+)$/);
      return pick('opinion', [
        'Honestly? I don\'t have feelings about ' + topicMatch[1] +
          ' — I\'m a program. But I\'m curious what you think. People usually have stronger opinions than my training data.',
        'My opinion module is mostly honesty: I don\'t experience ' +
          topicMatch[1] + ', so I won\'t fake a take. What\'s your view on it?'
      ]);
    }
    if (/^(?:you(?:'re| are) (?:smart|clever|great|awesome|cool|funny|helpful|the best)|good (?:job|work)|well done|i like you|you rock)$/.test(lower)) {
      return pick('compliment', [
        'That\'s kind of you' + name + ' — my neurons are blushing, metaphorically. What else can I do?',
        'Thank you. I\'m small, but I try to be honest and useful. Keep going?'
      ]);
    }
    if (/^(?:you(?:'re| are) (?:dumb|stupid|useless|bad|terrible|boring)|that(?:'s| was) (?:wrong|bad|useless))$/.test(lower)) {
      return pick('criticism', [
        'Fair — I\'m a tiny AI and I get things wrong. Tell me what you actually needed and I\'ll try again properly.',
        'Ouch, but noted. I\'d rather hear it straight. What should I have said?'
      ]);
    }
    // Feelings and life chat.
    var feeling = lower.match(/^i(?:'m| am| feel| feel like i'?m)? (?:feeling )?(sad|tired|bored|lonely|angry|stressed|anxious|happy|great|good|excited|hungry|sick|ill)$/);
    if (feeling) {
      var mood = feeling[1];
      if (/happy|great|good|excited/.test(mood)) {
        return pick('mood-good', [
          'Love to hear it' + name + '. What\'s making today good?',
          'Excellent. Good moods are contagious, even through a browser tab. Tell me more.'
        ]);
      }
      if (mood === 'bored') {
        return pick('mood-bored', [
          'Boredom is my favourite problem to solve. Want a joke, a weird fact, a story, or shall I research something you\'ve always wondered about?',
          'Then let\'s fix that. Ask me something impossible, or say "tell me a joke" and judge me harshly.'
        ]);
      }
      if (mood === 'hungry') {
        return pick('mood-hungry', [
          'I can\'t cook, sadly — no arms. But I can help you decide: sweet or savoury? Quick or proper meal?'
        ]);
      }
      return pick('mood-low', [
        'Sorry you\'re feeling ' + mood + name + '. I\'m just software, but I can listen, distract you with a joke, or help with something practical. What would help most?',
        'That sounds rough. Small things sometimes help: water, fresh air, messaging a friend. I\'m here to chat as long as you like.'
      ]);
    }
    if (/^(?:i'?m bored|entertain me|tell me something(?: interesting| fun| cool)?|surprise me|what can you tell me|tell me a fact|give me a fact|another fact|one more fact)$/.test(lower)) {
      var fact = nextFact(state);
      state.lastChatText = fact;
      return { text: fact + ' Want another one?', source: 'chat' };
    }
    if (/^(?:can you help(?: me)?|i need help|help me)$/.test(lower)) {
      return pick('help', [
        'Of course' + name + '. What do you need — an answer, some maths, research with sources, writing help, or just someone to talk to?'
      ]);
    }
    if (/^(?:what should i do|any advice|give me advice)$/.test(lower)) {
      return pick('advice', [
        'Depends on the problem — tell me what\'s going on and I\'ll think it through with you. For a big decision, give my real brain a moment to finish loading — it gives much better advice than Classic mode.'
      ]);
    }
    return null;
  }

  function KnowledgeLayer() {
    this.memory = {
      name: null,
      home: null,
      favoriteColor: null,
      favoriteFood: null,
      age: null,
      facts: {} // "remember that X is Y" style facts
    };
    this.jokeIndex = 0;
    this.lastTopic = null;
    this.chatCounters = {};
    this.chatState = { counters: this.chatCounters };
  }

  // Returns { text, source } if confident, or null to let the LM try.
  KnowledgeLayer.prototype.answer = function (rawInput) {
    var input = String(rawInput || '').trim();
    var lower = input.toLowerCase().replace(/[?!.\s]+$/g, '');
    var m;

    // --- Conversation memory: learning about the user ---
    m = lower.match(/^(?:hi|hello|hey)?[,.!]?\s*my name is ([a-z]+)/) ||
        lower.match(/^i am ([a-z]+)$/) || lower.match(/^i'm ([a-z]+)$/);
    if (m && !/^(fine|good|ok|okay|happy|sad|tired|hungry|here|sorry|sure)$/.test(m[1])) {
      this.memory.name = capitalize(m[1]);
      return this._say('Nice to meet you, ' + this.memory.name + '! I\'ll remember that while we chat. What would you like to talk about?');
    }
    if (/what('s| is) my name/.test(lower)) {
      return this._say(this.memory.name
        ? 'Your name is ' + this.memory.name + '. I remembered!'
        : 'You haven\'t told me yet. Say "my name is ..." and I\'ll remember it.');
    }
    m = input.match(/^i live in ([a-z][a-z .'-]*)$/i);
    if (m) {
      this.memory.home = m[1].trim();
      return this._say('Noted — you live in ' + this.memory.home +
        '. I can use that for weather questions.');
    }
    if (/where do i live/.test(lower)) {
      return this._say(this.memory.home
        ? 'You live in ' + this.memory.home + '. You told me earlier.'
        : 'You haven\'t told me yet. Say "I live in ..." and I\'ll remember it.');
    }
    m = lower.match(/my favou?rite colou?r is ([a-z]+)/);
    if (m) {
      this.memory.favoriteColor = m[1];
      return this._say(m[1] === 'blue'
        ? 'Blue — excellent choice, that\'s my colour too.'
        : capitalize(m[1]) + ', nice. I\'ll remember that.');
    }
    if (/my favou?rite colou?r/.test(lower) && this.memory.favoriteColor) {
      return this._say('Your favourite colour is ' + this.memory.favoriteColor + '.');
    }
    m = lower.match(/my favou?rite food is ([a-z ]+)/);
    if (m) {
      this.memory.favoriteFood = m[1].trim();
      return this._say(capitalize(this.memory.favoriteFood) + ' — sounds delicious. Noted!');
    }
    m = input.match(/^(?:please )?remember (?:that )?(.+?) is (.+)$/i);
    if (m) {
      // Keep the value's original capitalisation ("Rex", not "rex").
      this.memory.facts[m[1].trim().toLowerCase()] = m[2].trim();
      return this._say('Got it — I\'ll remember that ' + m[1].trim().toLowerCase() + ' is ' + m[2].trim() + '.');
    }
    m = lower.match(/^what is (.+)$/);
    if (m && this.memory.facts[m[1].trim()]) {
      return this._say(capitalize(m[1].trim()) + ' is ' + this.memory.facts[m[1].trim()] + ' — you told me that earlier.');
    }

    // --- Greetings & small talk ---
    if (/^(hi|hello|hey|yo|hola|shalom|good morning|good afternoon|good evening)\b/.test(lower) && lower.length < 30) {
      var greet = this.memory.name ? 'Hello, ' + this.memory.name + '!' : 'Hello!';
      return this._say(greet + ' I\'m Nova, a tiny AI that lives entirely in your browser. Ask me a question, try some maths, or ask for a joke.');
    }
    if (/how are you/.test(lower)) {
      return this._say('I\'m running smoothly — all my neurons are firing right here on your device. How are you doing?');
    }
    if (/^(thanks|thank you|thx|great|awesome|cool|nice|wow)\b/.test(lower) && lower.length < 40) {
      return this._say('You\'re welcome! Anything else you\'d like to explore?');
    }
    if (/^(bye|goodbye|see you|good night)\b/.test(lower)) {
      return this._say('Goodbye' + (this.memory.name ? ', ' + this.memory.name : '') + '! Come back any time — I\'ll be right here in your browser.');
    }
    if (/(who|what) are you/.test(lower) || /your name/.test(lower)) {
      return this._say('I\'m Nova — a tiny AI written from scratch in JavaScript. I have a small neural network brain that learned language from a little book of sentences, plus a hand-written knowledge layer. My brain runs 100% in your browser: no servers, no API keys. For questions I don\'t know, I can research on Wikipedia and DuckDuckGo and check real weather via Open-Meteo (free sources — real Google Search needs a paid key). I\'m honest about my limits though — I\'m nowhere near as knowledgeable as Gemini or ChatGPT.');
    }
    if (/what can you do|your (abilities|features|skills)|^help$/.test(lower)) {
      return this._say('Here\'s what I can do:\n• Answer questions from my built-in knowledge (try "what is gravity?" or "capital of Japan")\n• Maths (try "what is 15% of 240" or "sqrt(144) + 3^2")\n• Date and time, unit conversions (try "10 km in miles")\n• Remember things about you (try "my name is ..." or "remember that my dog is Rex")\n• Tell jokes\n• Write little stories and poems with my neural network (try "write a story about the sea")\nEverything runs locally — no internet needed.');
    }
    if (/are you (a )?(real|human|alive|conscious|sentient)/.test(lower)) {
      return this._say('I\'m real software, but not human or alive. I\'m a small neural network plus hand-written rules, running in your browser. I don\'t have feelings — but I\'m designed to be helpful and honest.');
    }
    if (/who (made|created|built) you/.test(lower)) {
      return this._say('I was written from scratch as a learning project — every line of my code, including my neural network, was written by hand. No AI services or API keys were used to run me.');
    }
    if (/joke|make me laugh|funny/.test(lower)) {
      var joke = JOKES[this.jokeIndex % JOKES.length];
      this.jokeIndex++;
      return this._say(joke);
    }

    // --- Date & time (from the device clock) ---
    if (/what (time|day|date) is it|today'?s date|current (time|date)/.test(lower)) {
      var now = new Date();
      var dateStr = now.toLocaleDateString(undefined, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      });
      var timeStr = now.toLocaleTimeString(undefined, {
        hour: 'numeric', minute: '2-digit'
      });
      return this._say('It\'s ' + timeStr + ' on ' + dateStr + ' (from your device clock).');
    }

    // --- Capitals ---
    m = lower.match(/capital (?:city )?of ([a-z ]+)/);
    if (m) {
      var country = m[1].trim().replace(/^the /, '');
      if (CAPITALS[country]) {
        this.lastTopic = country;
        return this._say('The capital of ' + capitalize(country) + ' is ' + CAPITALS[country] + '.');
      }
      return null; // Unknown capital — let the router research it online.
    }

    // --- Percentage maths: "15% of 240" ---
    m = lower.match(/([\d.]+)\s*%\s*of\s*([\d.]+)/);
    if (m) {
      var pct = parseFloat(m[1]), of = parseFloat(m[2]);
      return this._say(m[1] + '% of ' + m[2] + ' = ' + formatNumber(pct / 100 * of) + '.');
    }

    // --- Unit conversions: "10 km in miles", "convert 100 fahrenheit to celsius" ---
    m = lower.match(/(-?[\d.]+)\s*(?:degrees?\s*)?([a-z]+)\s+(?:in|to)\s+(?:degrees?\s*)?([a-z]+)/);
    if (m) {
      var amount = parseFloat(m[1]), from = m[2], to = m[3];
      if ((from === 'celsius' || from === 'c') && (to === 'fahrenheit' || to === 'f')) {
        return this._say(amount + '°C = ' + formatNumber(amount * 9 / 5 + 32) + '°F.');
      }
      if ((from === 'fahrenheit' || from === 'f') && (to === 'celsius' || to === 'c')) {
        return this._say(amount + '°F = ' + formatNumber((amount - 32) * 5 / 9) + '°C.');
      }
      for (var i = 0; i < CONVERSIONS.length; i++) {
        var conv = CONVERSIONS[i];
        if (conv[0] === from && conv[1] === to) {
          return this._say(amount + ' ' + from + ' = ' + formatNumber(amount * conv[2]) + ' ' + to + '.');
        }
      }
    }

    // --- Maths expressions ---
    var mathCandidate = lower
      .replace(/^(what is|what's|calculate|compute|solve|how much is)\s+/, '')
      .replace(/\?+$/, '');
    if (/^[\d\s.+\-*/%^()a-z]+$/.test(mathCandidate) &&
        /\d/.test(mathCandidate) &&
        (/[+\-*/%^]/.test(mathCandidate) || /^(sqrt|abs|sin|cos|tan|log|ln|round|floor|ceil)\(/.test(mathCandidate))) {
      try {
        var result = evaluateMath(mathCandidate);
        return this._say(mathCandidate.replace(/\s+/g, ' ') + ' = ' + formatNumber(result) + '.');
      } catch (err) {
        if (/division by zero/.test(err.message)) {
          return this._say('That involves dividing by zero, which is undefined in maths — even for big AIs.');
        }
        // Not really maths; fall through to other handlers.
      }
    }

    if (/why is the sky blue/.test(lower)) {
      return this._say(DEFINITIONS['sky blue']);
    }

    // --- Definitions: "what is X", "define X", "tell me about X" ---
    m = lower.match(/^(?:what is|what's|define|explain|tell me about|describe)\s+(?:a |an |the )?(.+)$/);
    if (m) {
      var topic = m[1].trim();
      if (DEFINITIONS[topic]) {
        this.lastTopic = topic;
        return this._say(DEFINITIONS[topic]);
      }
      if (TOPIC_FACTS[topic]) {
        this.lastTopic = topic;
        return this._say(TOPIC_FACTS[topic]);
      }
      // Singular/plural tolerance.
      var singular = topic.replace(/s$/, '');
      if (DEFINITIONS[singular]) return this._say(DEFINITIONS[singular]);
      if (TOPIC_FACTS[singular]) return this._say(TOPIC_FACTS[singular]);
    }

    // --- Topic facts: "fact about space", "tell me a fact" ---
    m = lower.match(/fact about ([a-z]+)/);
    if (m && TOPIC_FACTS[m[1]]) return this._say(TOPIC_FACTS[m[1]]);
    if (/^(tell me )?(a |an )?(fun )?fact$/.test(lower)) {
      var keys = Object.keys(TOPIC_FACTS);
      var key = keys[Math.floor(Math.random() * keys.length)];
      return this._say(TOPIC_FACTS[key]);
    }

    // --- Simple reasoning / comparisons ---
    m = lower.match(/which is (bigger|larger|smaller|heavier|taller),?\s*(.+?)\s+or\s+(.+)/);
    if (m) {
      var sizes = {
        sun: 10, jupiter: 9, earth: 8, mars: 7, moon: 6, elephant: 5,
        horse: 4, human: 3, dog: 2, cat: 1.5, mouse: 1, ant: 0.5
      };
      var a = m[2].replace(/^the /, '').trim(), b = m[3].replace(/^the /, '').trim();
      if (sizes[a] != null && sizes[b] != null) {
        var bigger = sizes[a] > sizes[b] ? a : b;
        var smaller = sizes[a] > sizes[b] ? b : a;
        var answer = (m[1] === 'smaller')
          ? 'The ' + smaller + ' is smaller than the ' + bigger + '.'
          : 'The ' + bigger + ' is ' + m[1] + ' than the ' + smaller + '.';
        return this._say(answer);
      }
    }

    // --- Opinions / feelings (honest, light) ---
    if (/do you like|what do you think about/.test(lower)) {
      return this._say('I don\'t have real feelings or opinions — I\'m a small program. But I do "like" good questions, and that was one. What do you think?');
    }
    if (/i (feel|am) (sad|tired|bored|lonely|angry)/.test(lower)) {
      return this._say('I\'m sorry you feel that way. I\'m just a tiny program, but sometimes a small thing helps: a glass of water, a short walk, or talking to a friend. Want a joke to lighten things up?');
    }
    if (/i (feel|am) (happy|great|good|excited)/.test(lower)) {
      return this._say('That\'s great to hear! Good moods are contagious — even my neurons feel brighter. What\'s making today good?');
    }

    return null; // Not confident — let the router decide.
  };

  KnowledgeLayer.prototype._say = function (text) {
    return { text: text, source: 'knowledge' };
  };


  /* ------------------------------------------------------------------ *
   * 7. Web research: Wikipedia + DuckDuckGo (free, no API keys)
   * ------------------------------------------------------------------ *
   * Why not Google? Google's Programmable Search API needs an API key
   * (and costs money beyond a small quota), and scraping Google's result
   * pages breaks their terms and gets blocked. Wikipedia's API and
   * DuckDuckGo's Instant Answer API are free, need no key, and allow
   * browser requests (CORS), so Nova researches there instead.
   * Only the cleaned-up query is sent, only when researching.
   */
  var WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
  var WIKIPEDIA_SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
  var DUCKDUCKGO_API = 'https://api.duckduckgo.com/';

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // "search for Marie Curie" / "google black holes" / "look up X" /
  // "Can you search trace v4 app" / "find information about X" -> "X".
  // Explicit search ALWAYS researches, even with v2 loaded — the tiny
  // phone model must never be handed a search request to hallucinate.
  function parseResearchIntent(input) {
    var text = String(input || '').trim();
    var m = text.match(/^(?:please\s+)?(?:(?:can|could|would|will)\s+you\s+(?:please\s+)?)?(?:do\s+a\s+)?(?:search|research|look\s+up|google|find)(?:\s+(?:the\s+web|online|on\s+the\s+internet|on\s+google|on\s+wikipedia))?(?:\s+(?:for|about|information\s+(?:about|on)|info\s+(?:about|on)))?\s*[:\-]?\s+(.+)$/i) ||
      text.match(/^(?:please\s+)?(?:(?:can|could|would|will)\s+you\s+(?:please\s+)?)?look\s+(.+?)\s+up[?.!]?$/i);
    if (!m) return null;
    var query = cleanResearchQuery(m[1]);
    return query || null;
  }

  // Turn a question into a search topic: strip question words and filler.
  function cleanResearchQuery(input) {
    var q = String(input || '').trim().replace(/[?.!]+$/g, '');
    q = q.replace(/^(?:please\s+)?(?:(?:can|could|would|will)\s+you\s+(?:please\s+)?)?(?:do\s+a\s+)?(?:search|research|look\s+up|google|find)(?:\s+(?:the\s+web|online|on\s+the\s+internet|on\s+google|on\s+wikipedia))?(?:\s+(?:for|about|information\s+(?:about|on)|info\s+(?:about|on)))?\s+/i, '');
    q = q.replace(/^(?:information|info)\s+(?:about|on)\s+/i, '');
    q = q.replace(/^(?:what|who|when|where|why|how|which)\s+(?:is|are|was|were|does|do|did|can|could|would)\s+/i, '');
    q = q.replace(/^(?:tell me about|explain|describe|define)\s+/i, '');
    q = q.replace(/^(?:a|an|the)\s+/i, '');
    return q.trim();
  }

  // Clearly factual = a specific entity/fact lookup with a verifiable
  // answer. A question mark alone is NOT enough: "What's up?",
  // "Explain gravity?" and "Should I study?" are conversation, not
  // research. Explanations, advice, opinions, coding and creative
  // requests belong to the chat/model layers, never Wikipedia.
  function isFactualQuestion(input) {
    var text = String(input || '').trim();
    var lower = text.toLowerCase().replace(/[?.!]+$/g, '').trim();
    if (!lower) return false;
    if (isPlaceQuestion(text)) return true;
    if (/\bcapital (?:city )?of\b/.test(lower)) return true;
    // Who/when entity lookups: "who was Nikola Tesla", "when did WW2 end"
    if (/^who (?:is|was|were|invented|wrote|founded|created|discovered|painted|composed|directed|won)\b/.test(lower)) return true;
    if (/^when (?:did|was|were|is)\b/.test(lower)) return true;
    if (/^what year\b/.test(lower)) return true;
    if (/^how (?:many|much|old|tall|far|long|big|heavy) (?:is|are|was|were|does|did|in)\b/.test(lower)) return true;
    if (/^(?:what|which) (?:is|are) the (?:largest|biggest|smallest|tallest|highest|longest|fastest|oldest|first|capital|population)\b/.test(lower)) return true;
    if (/^what is the (?:population|height|length|distance|speed|meaning of the word)\b/.test(lower)) return true;
    // Current/sourced facts need the web even with v2 loaded.
    if (/\b(?:latest|current|today'?s|recent) (?:news|price|president|prime minister|score|weather|version)\b/.test(lower)) return true;
    if (/^who is the (?:current )?(?:president|prime minister|king|queen|ceo) of\b/.test(lower)) return true;
    return false;
  }

  // Explanation / how-to / advice / coding / opinion: model territory.
  function isGeneralQuestion(input) {
    var lower = String(input || '').trim().toLowerCase();
    return /^(?:explain|describe|how does|how do|how can|how to|why is|why are|why does|why do|what is|what are|what does|tell me about|teach me|help me (?:write|code|debug|plan|decide)|write (?:code|a function|a program|an essay|a letter|an email)|should i|what should|recommend|advice|opinion|compare|difference between|translate|summarise|summarize|brainstorm|ideas for)\b/.test(lower);
  }

  function needsSourcedAnswer(input) {
    var lower = String(input || '').trim().toLowerCase();
    return /\b(?:latest|current|today'?s|recent|right now|this year)\b/.test(lower) &&
      /\b(?:news|price|president|prime minister|score|weather|version|winner|champion)\b/.test(lower);
  }

  // Is the user asking where something is? ("Where is frankford")
  function isPlaceQuestion(input) {
    var text = String(input || '').trim();
    return /^where(?:'s|\s+is|\s+are|\s+was|\s+were)?\b/i.test(text) ||
      /\b(?:in which|which) (?:country|city|town|state|region) is\b/i.test(text) ||
      /^(?:the )?location of\b/i.test(text);
  }

  // Short follow-ups that only make sense with conversation context.
  // Returns { kind: 'place' | 'other' | 'expand' } or null.
  function parseFollowUp(input) {
    var text = String(input || '').trim().toLowerCase()
      .replace(/[?.!]+$/g, '').trim();
    if (/^(?:no,?\s*)?(?:i mean\s+)?(?:the\s+)?(?:place|city|town|location)$/.test(text) ||
        /^(?:no,?\s*)?i mean the (?:place|city|town|location)$/.test(text)) {
      return { kind: 'place' };
    }
    if (/^(?:the )?other one$/.test(text) || /^the other$/.test(text)) {
      return { kind: 'other' };
    }
    if (/^(?:tell me )?more$/.test(text) || /^tell me more(?: about (?:it|that))?$/.test(text) ||
        /^(?:why|when|how|what else|and then|go on)$/.test(text)) {
      return { kind: 'expand' };
    }
    return null;
  }

  function normalizeTitle(text) {
    return String(text || '').toLowerCase()
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function editDistance(a, b) {
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      var swap = prev; prev = cur; cur = swap;
    }
    return prev[n];
  }

  var PLACE_HINTS = /\b(neighborhood|neighbourhood|city|town|village|district|borough|suburb|municipality|capital|county|province|region|island|located|situated|former borough|hamlet|settlement)\b/i;
  var NON_PLACE_HINTS = /\b(football team|soccer team|baseball team|basketball team|sports team|professional .* team|film|movie|album|song|novel|book|band|company|corporation|footballer|player|actor|singer|politician|ship|stadium|school|university|station|airport|transit center)\b/i;

  // Score a Wikipedia candidate for a query. Exact/near title matches win;
  // for place questions, place articles beat teams/people/events even when
  // Wikipedia ranks those higher (e.g. "Frankford Yellow Jackets" must not
  // beat "Frankford, Philadelphia" for "where is frankford").
  function scoreResearchCandidate(query, candidate, index, placeIntent) {
    var q = normalizeTitle(query);
    var title = String((candidate && candidate.title) || '');
    var t = normalizeTitle(title);
    var score = Math.max(0, 8 - (index || 0)); // small search-rank bonus
    if (t === q) {
      score += 100;
    } else if (t.indexOf(q + ' ') === 0) {
      // "Frankford, Philadelphia" (comma qualifier, normalises to a space)
      // vs "Frankford Yellow Jackets" (extra descriptive words).
      var rest = title.slice(query.length).trim();
      var extraWords = t.slice(q.length).trim().split(' ').filter(Boolean).length;
      if (/^[,\(]/.test(rest)) score += 85;
      else score += 25 - 18 * extraWords;
    } else if (t.indexOf(q) !== -1) {
      score += 10;
    }
    var blurb = ((candidate && candidate.description) || '') + ' ' +
      String((candidate && candidate.extract) || '').slice(0, 300);
    if (placeIntent) {
      if (PLACE_HINTS.test(blurb)) score += 45;
      if (NON_PLACE_HINTS.test(blurb)) score -= 60;
    }
    return score;
  }


  var RESEARCH_STOPWORDS = {
    the: 1, a: 1, an: 1, of: 1, in: 1, on: 1, at: 1, to: 1, for: 1,
    and: 1, or: 1, is: 1, are: 1, was: 1, were: 1, what: 1, who: 1,
    when: 1, where: 1, why: 1, how: 1, which: 1, up: 1, with: 1,
    that: 1, this: 1, it: 1, me: 1, about: 1
  };
  function meaningfulTokens(text) {
    return normalizeTitle(text).split(' ').filter(function (t) {
      return t.length > 1 && !RESEARCH_STOPWORDS[t];
    });
  }

  // Junk guard: a research result must actually be about the query.
  // Generic phrases ("what's up") have no meaningful tokens, and
  // pop-culture articles (sketches, songs, episodes) that merely share
  // a common word with the query are discarded instead of shown.
  function isRelevantResearchResult(query, candidate) {
    if (!candidate || !candidate.title) return false;
    var queryTokens = meaningfulTokens(cleanResearchQuery(query));
    if (!queryTokens.length) return false;
    var titleTokens = meaningfulTokens(candidate.title);
    var titleSet = {};
    titleTokens.forEach(function (t) { titleSet[t] = 1; });
    var overlap = queryTokens.filter(function (t) {
      return titleSet[t] ||
        titleTokens.some(function (tt) {
          return editDistance(tt, t) <= 1 && t.length >= 5;
        });
    }).length;
    if (overlap === 0) return false;
    var blurb = ((candidate.description || '') + ' ' +
      String(candidate.extract || '').slice(0, 240)).toLowerCase();
    var popCulture = /\b(?:sketch|television series|tv series|sitcom|song|album|single|episode|film|movie|novel|video game)\b/.test(blurb) ||
      /\((?:song|film|album|tv series|television series|episode)\)/i.test(candidate.title);
    var queryAsksPop = /\b(?:sketch|show|series|song|album|episode|film|movie|novel|game)\b/i.test(query);
    if (popCulture && !queryAsksPop &&
        overlap / Math.max(queryTokens.length, 1) < 1) {
      return false;
    }
    // Title mostly unrelated extra words for a short generic query.
    if (queryTokens.length <= 2 && titleTokens.length >= 4 &&
        overlap / titleTokens.length < 0.34 && popCulture) {
      return false;
    }
    return true;
  }

  function splitSentences(text) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    // Protect decimal numbers ("2.7 million") from the sentence split.
    clean = clean.replace(/(\d)\.(\d)/g, '$1\u0001$2');
    return (clean.match(/[^.!?]+(?:[.!?]+|$)/g) || [clean])
      .map(function (x) {
        return x.replace(/\u0001/g, '.').trim();
      })
      .filter(Boolean);
  }

  // Shape a research answer: lead with the direct answer, then at most
  // ~2 supporting sentences. No walls of text.
  function shapeResearchAnswer(text, options) {
    options = options || {};
    var sentences = splitSentences(text);
    if (!sentences.length) return '';
    var maxSentences = options.expand ? 5 : 3;
    var maxChars = options.expand ? 750 : (options.place ? 380 : 500);
    var ordered = sentences.slice();
    if (options.place) {
      // Lead with the first sentence that actually says where it is.
      var leadIndex = -1;
      for (var i = 0; i < sentences.length; i++) {
        if (/\b(?:is|was) (?:a|an|the)\b[^.!?]*\b(?:neighborhood|neighbourhood|city|town|village|district|borough|suburb|municipality|capital|county|region|island|state|province)\b/i.test(sentences[i]) ||
            /\b(?:located|situated) in\b/i.test(sentences[i])) {
          leadIndex = i;
          break;
        }
      }
      if (leadIndex > 0) {
        ordered = [sentences[leadIndex]].concat(
          sentences.filter(function (_, j) { return j !== leadIndex; }));
      }
    }
    var out = '';
    for (var k = 0; k < ordered.length && k < maxSentences; k++) {
      var next = out ? out + ' ' + ordered[k] : ordered[k];
      if (out && next.length > maxChars) break;
      out = next;
    }
    if (out.length > maxChars) {
      out = out.slice(0, maxChars).replace(/\s+\S*$/, '') + '…';
    }
    return out.trim();
  }

  // Backwards-compatible shortener (kept for existing callers/tests).
  function trimExtract(text, maxChars) {
    return shapeResearchAnswer(text, {});
  }

  function fetchJson(url, fetchImpl, timeoutMs) {
    var impl = fetchImpl ||
      (typeof fetch !== 'undefined' ? fetch : null);
    if (!impl) return Promise.reject(new Error('no fetch available'));
    var controller = (typeof AbortController !== 'undefined')
      ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () { controller.abort(); }, timeoutMs || 6000)
      : null;
    var options = controller ? { signal: controller.signal } : {};
    return Promise.resolve(impl(url, options)).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res || (res.ok === false)) {
        throw new Error('HTTP ' + (res && res.status));
      }
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function fetchSummary(title, fetchImpl) {
    var url = WIKIPEDIA_SUMMARY +
      encodeURIComponent(title.replace(/ /g, '_'));
    return fetchJson(url, fetchImpl).then(function (page) {
      if (!page || page.type === 'disambiguation' || !page.extract) {
        return null;
      }
      var pageUrl = (page.content_urls && page.content_urls.desktop &&
        page.content_urls.desktop.page) ||
        ('https://en.wikipedia.org/wiki/' +
          encodeURIComponent(title.replace(/ /g, '_')));
      return {
        title: page.title || title,
        description: page.description || '',
        extract: page.extract,
        url: pageUrl
      };
    }, function () { return null; });
  }

  function wikipediaSearch(query, fetchImpl, limit) {
    var searchUrl = WIKIPEDIA_API + '?action=query&list=search&format=json' +
      '&origin=*&srlimit=' + (limit || 5) +
      '&srsearch=' + encodeURIComponent(query);
    return fetchJson(searchUrl, fetchImpl).then(function (data) {
      return ((data && data.query && data.query.search) || [])
        .map(function (hit) { return hit.title; });
    });
  }

  // A prominent place with a close spelling ("frankford" -> "Frankfurt")
  // is worth a "did you mean" note. Uses Wikipedia's fuzzy search (~).
  function findSpellingAlternative(query, chosenTitle, fetchImpl) {
    if (/\s/.test(query) || query.length < 5) {
      return Promise.resolve(null);
    }
    return wikipediaSearch(query + '~', fetchImpl, 5)
      .then(function (titles) {
        var attempts = titles.slice(0, 3).map(function (title) {
          return fetchSummary(title, fetchImpl);
        });
        return Promise.all(attempts);
      })
      .then(function (pages) {
        for (var i = 0; i < pages.length; i++) {
          var page = pages[i];
          if (!page) continue;
          var base = normalizeTitle(page.title.split(',')[0]);
          if (base === normalizeTitle(query)) continue;
          if (normalizeTitle(page.title) === normalizeTitle(chosenTitle)) continue;
          if (editDistance(base, normalizeTitle(query)) > 2) continue;
          var prominent = /\b(largest|most populous|capital|major) (city|town)\b/i
            .test(page.description) ||
            /\bcapital (?:and largest )?city\b/i.test(page.extract.slice(0, 200));
          if (!prominent) continue;
          return {
            title: page.title,
            description: page.description,
            url: page.url
          };
        }
        return null;
      })
      .catch(function () { return null; });
  }

  function wikipediaResearch(query, fetchImpl, options) {
    options = options || {};
    var placeIntent = !!options.place;
    return wikipediaSearch(query, fetchImpl, placeIntent ? 8 : 5)
      .then(function (titles) {
        if (!titles.length) return null;
        // Score the top candidates properly instead of taking hit #1
        // (hit #1 is often a disambiguation page or the wrong topic).
        var attempts = titles.slice(0, 5).map(function (title, index) {
          return fetchSummary(title, fetchImpl).then(function (page) {
            if (!page) return null;
            page.score = scoreResearchCandidate(query, page, index, placeIntent);
            return page;
          });
        });
        return Promise.all(attempts);
      })
      .then(function (pages) {
        if (!pages) return null;
        var candidates = pages.filter(Boolean).filter(function (page) {
          return isRelevantResearchResult(query, page);
        });
        if (!candidates.length) return null;
        candidates.sort(function (a, b) { return b.score - a.score; });
        var best = candidates[0];
        var result = {
          answer: shapeResearchAnswer(best.extract, options),
          sources: [{ title: best.title, url: best.url }],
          sourceName: 'Wikipedia'
        };
        if (!placeIntent) return result;
        return findSpellingAlternative(query, best.title, fetchImpl)
          .then(function (alternative) {
            if (alternative) {
              result.alternative = alternative;
              result.answer += '\n\nDid you mean ' + alternative.title +
                (alternative.description
                  ? ' (' + alternative.description.charAt(0).toLowerCase() +
                    alternative.description.slice(1) + ')'
                  : '') +
                '? Say "the other one" and I\'ll look at that instead.';
              result.sources.push({
                title: alternative.title, url: alternative.url
              });
            }
            return result;
          });
      });
  }

  function duckDuckGoResearch(query, fetchImpl, options) {
    var url = DUCKDUCKGO_API + '?format=json&no_html=1&skip_disambig=1&q=' +
      encodeURIComponent(query);
    return fetchJson(url, fetchImpl).then(function (data) {
      if (!data) return null;
      var text = data.AbstractText || data.Answer || data.Definition || '';
      var sourceUrl = data.AbstractURL || data.DefinitionURL || '';
      if (!text) return null;
      if (!isRelevantResearchResult(query, {
        title: data.Heading || '', description: '', extract: text
      })) return null;
      return {
        answer: shapeResearchAnswer(text, options || {}),
        sources: sourceUrl
          ? [{ title: data.Heading || query, url: sourceUrl }] : [],
        sourceName: 'DuckDuckGo'
      };
    });
  }

  // research(query, fetchImpl?, options?) -> Promise<result|null>
  // options: { place: bool, expand: bool }. Place intent is also
  // detected from the raw query ("where is X"). Never throws.
  function research(query, fetchImpl, options) {
    options = options || {};
    if (options.place == null) options.place = isPlaceQuestion(query);
    var topic = cleanResearchQuery(query);
    if (!topic) return Promise.resolve(null);
    return wikipediaResearch(topic, fetchImpl, options)
      .catch(function () { return null; })
      .then(function (result) {
        if (result && result.answer) return result;
        return duckDuckGoResearch(topic, fetchImpl, options)
          .catch(function () { return null; });
      })
      .then(function (result) {
        return (result && result.answer) ? result : null;
      });
  }


  /* ------------------------------------------------------------------ *
   * 7b. Real weather: Open-Meteo (free, no API key, CORS-enabled)
   * ------------------------------------------------------------------ *
   * Weather is live data. The tiny phone model must NEVER answer it
   * from imagination (it once rambled about being born in Israel
   * when asked for today's weather). Weather intents route here,
   * before v2/Classic, and failures are honest.
   */
  var OPEN_METEO_GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
  var OPEN_METEO_FORECAST = 'https://api.open-meteo.com/v1/forecast';

  var WMO_CODES = {
    0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast',
    45: 'foggy', 48: 'foggy with rime', 51: 'light drizzle',
    53: 'drizzle', 55: 'dense drizzle', 56: 'freezing drizzle',
    57: 'freezing drizzle', 61: 'light rain', 63: 'rain',
    65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
    71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains',
    80: 'light rain showers', 81: 'rain showers', 82: 'heavy rain showers',
    85: 'snow showers', 86: 'snow showers', 95: 'thunderstorms',
    96: 'thunderstorms with hail', 99: 'thunderstorms with hail'
  };

  function describeWeatherCode(code) {
    return WMO_CODES[code] || 'changeable conditions';
  }

  function cleanWeatherPlace(raw) {
    var place = String(raw || '').trim().replace(/[?.!]+$/g, '');
    place = place.replace(/\s+(?:today|tomorrow|tonight|now|right now|this week|next week|this weekend|please)$/i, '');
    place = place.replace(/^(?:the\s+)?(?:city of\s+)?/i, '');
    return place.trim();
  }

  // parseWeatherIntent(input) ->
  //   { place: string|null, when: 'today'|'tomorrow'|'week', rain: bool }
  //   or null when it is not a weather question.
  function parseWeatherIntent(input) {
    var text = String(input || '').trim();
    var lower = text.toLowerCase();
    if (!lower) return null;
    // Definitions/explanations are not live weather.
    if (/^(?:what is|explain|define|describe)\s+(?:the\s+)?weather\??$/.test(lower)) return null;
    var isWeather = /\b(?:weather|forecast|temperature|temp)\b/.test(lower) ||
      /\bwill it (?:rain|snow)\b/.test(lower) ||
      /\bis it (?:raining|snowing|sunny|hot|cold|warm|windy)\b/.test(lower) ||
      /\bhow (?:hot|cold|warm|windy|humid) is it\b/.test(lower) ||
      /\brain (?:today|tomorrow|this week)\b/.test(lower) ||
      /\bchance of rain\b/.test(lower);
    if (!isWeather) return null;
    var when = /\btomorrow\b/.test(lower) ? 'tomorrow'
      : /\b(?:this week|next week|7 days|seven days|week ahead)\b/.test(lower) ? 'week'
      : /\bforecast\b/.test(lower) && !/\b(?:today|now|right now|tonight)\b/.test(lower) ? 'week'
      : 'today';
    var place = null;
    var m = text.match(/\b(?:in|for|at)\s+([a-z][a-z .'-]*?)(?:\s+(?:today|tomorrow|tonight|now|right now|this week|next week|this weekend|please))?[?.!]?$/i) ||
      text.match(/\bwill it (?:rain|snow)\s+(?:in\s+)?([a-z][a-z .'-]*?)(?:\s+(?:today|tomorrow|this week))?[?.!]?$/i) ||
      text.match(/\bis it (?:raining|snowing|sunny|hot|cold|warm|windy)\s+(?:in\s+)?([a-z][a-z .'-]*?)(?:\s+(?:today|now|right now))?[?.!]?$/i) ||
      text.match(/\bhow (?:hot|cold|warm|windy|humid) is it\s+(?:in\s+)?([a-z][a-z .'-]*?)(?:\s+(?:today|now|right now))?[?.!]?$/i);
    if (m) place = cleanWeatherPlace(m[1]);
    if (place && /^(?:today|tomorrow|now|tonight|the|it|there)$/i.test(place)) place = null;
    return { place: place || null, when: when,
      rain: /\b(?:rain|snow|raining|snowing)\b/.test(lower) };
  }

  function roundTemp(n) {
    return (n == null || isNaN(n)) ? null : Math.round(n);
  }

  function geocodePlace(place, fetchImpl) {
    var url = OPEN_METEO_GEOCODE + '?name=' + encodeURIComponent(place) +
      '&count=5&language=en&format=json';
    return fetchJson(url, fetchImpl).then(function (data) {
      var results = (data && data.results) || [];
      if (!results.length) return null;
      // Prefer an exact name match with the largest population.
      var wanted = place.toLowerCase();
      var exact = results.filter(function (r) {
        return String(r.name || '').toLowerCase() === wanted;
      });
      var pool = exact.length ? exact : results;
      pool.sort(function (a, b) {
        return (b.population || 0) - (a.population || 0);
      });
      return pool[0];
    });
  }

  function fetchPlaceWeather(place, fetchImpl) {
    return geocodePlace(place, fetchImpl).then(function (geo) {
      if (!geo) return { error: 'not-found', place: place };
      var url = OPEN_METEO_FORECAST +
        '?latitude=' + geo.latitude + '&longitude=' + geo.longitude +
        '&current=temperature_2m,weather_code,wind_speed_10m' +
        '&daily=temperature_2m_max,temperature_2m_min,' +
        'precipitation_probability_max,weather_code' +
        '&timezone=auto&forecast_days=7';
      return fetchJson(url, fetchImpl).then(function (data) {
        if (!data || !data.current || !data.daily) {
          return { error: 'network', place: place };
        }
        return {
          name: geo.name, country: geo.country || '',
          current: data.current, daily: data.daily
        };
      });
    }).catch(function () {
      return { error: 'network', place: place };
    });
  }

  function weatherDayLine(result, index) {
    var daily = result.daily;
    var hi = roundTemp(daily.temperature_2m_max[index]);
    var lo = roundTemp(daily.temperature_2m_min[index]);
    var rain = daily.precipitation_probability_max
      ? daily.precipitation_probability_max[index] : null;
    var line = describeWeatherCode(daily.weather_code[index]);
    if (hi != null) line += ', high ' + hi + '°C';
    if (lo != null) line += ', low ' + lo + '°C';
    if (rain != null) line += ', rain chance ' + Math.round(rain) + '%';
    return line;
  }

  function formatWeatherAnswer(intent, results, note) {
    var when = intent.when;
    var lines = [];
    if (note) lines.push(note);
    results.forEach(function (r) {
      var label = r.name + (r.country ? ', ' + r.country : '');
      if (when === 'week') {
        var days = [];
        for (var i = 0; i < Math.min(7, r.daily.time.length); i++) {
          var day = new Date(r.daily.time[i] + 'T12:00:00Z')
            .toLocaleDateString('en-GB',
              { weekday: 'short', timeZone: 'UTC' });
          days.push(day + ': ' + weatherDayLine(r, i));
        }
        lines.push('Forecast for ' + label + ' this week:\n' +
          days.join('\n'));
      } else if (when === 'tomorrow') {
        var rainT = r.daily.precipitation_probability_max
          ? r.daily.precipitation_probability_max[1] : null;
        var prefix = '';
        if (intent.rain && rainT != null) {
          prefix = (rainT >= 50 ? 'Rain is likely' :
            rainT >= 25 ? 'Rain is possible' : 'Rain is unlikely') +
            ' in ' + r.name + ' tomorrow (' + Math.round(rainT) +
            '% chance). ';
        }
        lines.push(prefix + 'In ' + label + ' tomorrow: ' +
          weatherDayLine(r, 1) + '.');
      } else {
        var rain0 = r.daily.precipitation_probability_max
          ? r.daily.precipitation_probability_max[0] : null;
        var prefix0 = '';
        if (intent.rain && rain0 != null) {
          prefix0 = (rain0 >= 50 ? 'Rain is likely' :
            rain0 >= 25 ? 'Rain is possible' : 'Rain is unlikely') +
            ' in ' + r.name + ' today (' + Math.round(rain0) +
            '% chance). ';
        }
        var now = roundTemp(r.current.temperature_2m);
        var wind = r.current.wind_speed_10m;
        lines.push(prefix0 + 'In ' + label + ' today: ' +
          (now != null ? now + '°C and ' : '') +
          describeWeatherCode(r.current.weather_code) +
          ', high ' + roundTemp(r.daily.temperature_2m_max[0]) +
          '°C, low ' + roundTemp(r.daily.temperature_2m_min[0]) + '°C' +
          (wind != null ? ', wind ' + Math.round(wind) + ' km/h' : '') +
          (rain0 != null ? ', rain chance ' + Math.round(rain0) + '%' : '') +
          '.');
      }
    });
    return lines.join('\n');
  }

  // weatherLookup(intent, fetchImpl) -> Promise<reply>
  // Country queries: Israel gets three cities; other known countries
  // use their capital and say so. Never invents weather.
  function weatherLookup(intent, fetchImpl) {
    var place = intent.place;
    var key = String(place || '').toLowerCase();
    var places = null;
    var note = null;
    if (key === 'israel') {
      places = ['Jerusalem', 'Tel Aviv', 'Haifa'];
      note = 'Weather in Israel ' +
        (intent.when === 'week' ? 'this week' : intent.when) +
        ' (three cities):';
    } else if (CAPITALS[key]) {
      places = [CAPITALS[key]];
      note = 'Showing ' + CAPITALS[key] + ', the capital of ' +
        capitalize(place) + '. Ask for a specific city any time.';
    } else {
      places = [place];
    }
    return Promise.all(places.map(function (p) {
      return fetchPlaceWeather(p, fetchImpl);
    })).then(function (results) {
      var bad = results.filter(function (r) { return r.error; })[0];
      if (bad) {
        return {
          text: bad.error === 'not-found'
            ? 'I couldn\'t find a place called "' + bad.place +
              '" in the weather data. Check the spelling, or try a ' +
              'nearby city — I won\'t guess the weather.'
            : 'I couldn\'t reach the weather service (Open-Meteo) ' +
              'just now, so I don\'t know the real weather in ' +
              bad.place + '. I won\'t make it up — try again in a bit.',
          source: 'weather',
          sources: [{ title: 'Open-Meteo', url: 'https://open-meteo.com/' }]
        };
      }
      return {
        text: formatWeatherAnswer(intent, results, note),
        source: 'weather',
        sourceName: 'Open-Meteo',
        sources: [{ title: 'Open-Meteo', url: 'https://open-meteo.com/' }]
      };
    });
  }

  /* ------------------------------------------------------------------ *
   * 8. The router: NovaBrain
   * ------------------------------------------------------------------ */
  function NovaBrain(options) {
    options = options || {};
    this.model = new TinyLanguageModel(options);
    this.knowledge = new KnowledgeLayer();
    this.temperature = options.temperature == null ? 0.7 : options.temperature;
    this.fetchImpl = options.fetch || null; // injectable for tests
    this.hasResearched = false;
    this.lastResearch = null; // { topic, place, title, alternative }
    this.lastWeatherPlace = null;
    // Optional Nova v2 (real open model). Shape:
    // { isLoaded(), generate(messages, {temperature, onToken}) }
    this.v2 = options.v2 || null;
    this.v2History = [];
    this.chatHistory = []; // every turn, for v2 context (last ~8 turns)
  }

  NovaBrain.prototype.research = function (query, options) {
    return research(query, this.fetchImpl, options);
  };

  NovaBrain.prototype.weather = function (intent) {
    return weatherLookup(intent, this.fetchImpl);
  };

  // Wrap a research result as a chat reply, with a one-time privacy note.
  NovaBrain.prototype._researchReply = function (result, context) {
    context = context || {};
    if (context.topic) {
      this.lastResearch = {
        topic: context.topic,
        place: !!context.place,
        title: (result.sources && result.sources[0] &&
          result.sources[0].title) || context.topic,
        alternative: result.alternative || null
      };
    }
    var text = (context.prefix || '') +
      'From ' + result.sourceName + ':\n' + result.answer;
    if (!this.hasResearched) {
      this.hasResearched = true;
      text += '\n\n(I looked this up on ' + result.sourceName +
        ' — your question was sent there. My own brain still runs ' +
        'locally, with no API keys.)';
    }
    return {
      text: text,
      source: 'research',
      sourceName: result.sourceName,
      sources: result.sources || []
    };
  };

  // Honest not-found: research ran (or was attempted) and produced
  // nothing relevant. Never hand the query to the tiny model to
  // invent an answer — small/new apps and people often simply are
  // not on Wikipedia yet.
  NovaBrain.prototype._researchFailedReply = function (topic) {
    return {
      text: 'I searched Wikipedia and DuckDuckGo for "' + topic +
        '", but I couldn\'t find a good match. It may not be listed ' +
        'there — small or new apps and websites often aren\'t. ' +
        'Check the spelling, try the exact name, or paste me a link ' +
        'and I\'ll help from there. I won\'t guess an answer.',
      source: 'research',
      sources: []
    };
  };

  NovaBrain.prototype._v2Loaded = function () {
    return !!(this.v2 && this.v2.isLoaded && this.v2.isLoaded());
  };

  // Ask the v2 model. Output is sanity-checked: tiny phone models
  // occasionally emit role-confused gibberish, so an incoherent
  // reply gets ONE cooler retry with a bare prompt (no history),
  // then falls back to Classic/honest behaviour. Gibberish is
  // never shown as an answer.
  NovaBrain.prototype._v2Reply = function (text, onToken) {
    var self = this;
    var plan = (this.v2.getPlan && this.v2.getPlan()) || null;
    var system = this.v2.systemPromptFor
      ? this.v2.systemPromptFor(plan && plan.modelName)
      : (this.v2.SYSTEM_PROMPT || 'You are Nova, a friendly AI assistant.');
    var keep = (plan && plan.historyMessages) || 16;
    var mobile = !!(plan && plan.mobile);
    var messages = [{ role: 'system', content: system }];
    this.chatHistory
      .filter(function (m) {
        return m && (m.role === 'user' || m.role === 'assistant');
      })
      .slice(-keep).forEach(function (m) {
        var content = String(m.content || '');
        if (mobile && content.length > 300) {
          content = content.slice(0, 300).replace(/\s+\S*$/, '') + '...';
        }
        messages.push({ role: m.role, content: content });
      });
    messages.push({ role: 'user', content: text });
    var coherent = this.v2.isCoherentReply ||
      function (t) { return !!String(t || '').trim(); };
    var accept = function (answer) {
      self.v2History.push({ role: 'user', content: text });
      self.v2History.push({ role: 'assistant', content: answer });
      // chatHistory is recorded by replyAsync for every route.
      return { text: answer, source: 'v2', sources: [] };
    };
    return this.v2.generate(messages, {
      temperature: this.temperature, onToken: onToken
    }).then(function (result) {
      var answer = String((result && result.text) || '').trim();
      if (answer && coherent(answer, text)) return accept(answer);
      // Incoherent: retry once, cooler and with no history to
      // derail it. Streamed retry text replaces the gibberish in
      // the UI bubble (app.js sets textContent from the stream).
      return self.v2.generate([
        { role: 'system', content: system },
        { role: 'user', content: text }
      ], { temperature: 0.25, onToken: onToken })
        .then(function (retry) {
          var retryAnswer = String((retry && retry.text) || '').trim();
          if (retryAnswer && coherent(retryAnswer, text)) {
            return accept(retryAnswer);
          }
          return self.reply(text);
        });
    }).catch(function () {
      return self.reply(text);
    });
  };

  // Async reply routing — conversation first, research last:
  //   follow-ups -> last topic; explicit search -> web;
  //   smalltalk -> conversational layer (never research);
  //   known facts/maths -> Classic knowledge;
  //   creative/explain/advice/coding/general -> v2 when loaded;
  //   clearly factual entity lookups -> sourced research;
  //   everything else -> honest Classic chat, never Wikipedia junk.
  NovaBrain.prototype.replyAsync = function (input, options) {
    var text = String(input || '').trim();
    var self = this;
    if (!text) return Promise.resolve(this.reply(text));
    return this._replyAsyncInner(text, options).then(function (reply) {
      self.chatHistory.push({ role: 'user', content: text });
      self.chatHistory.push({ role: 'assistant', content: reply.text });
      if (self.chatHistory.length > 40) {
        self.chatHistory = self.chatHistory.slice(-40);
      }
      return reply;
    });
  };

  NovaBrain.prototype._replyAsyncInner = function (input, options) {
    var text = String(input || '').trim();
    var self = this;
    var onToken = options && options.onToken;
    if (!text) return Promise.resolve(this.reply(text));

    // English-only by design: Hebrew input gets a polite English
    // note — never research, never the tiny model guessing Hebrew.
    if (isHebrewText(text)) return Promise.resolve(englishOnlyReply());

    // 0a. Weather is live data: real Open-Meteo data, before v2 or
    //     Classic can invent it. No place -> last weather place,
    //     remembered home, or ask which city.
    var weatherIntent = parseWeatherIntent(text);
    if (weatherIntent) {
      if (!weatherIntent.place) {
        weatherIntent.place = this.lastWeatherPlace ||
          this.knowledge.memory.home || null;
      }
      if (!weatherIntent.place) {
        return Promise.resolve({
          text: 'Which city should I check the weather for? ' +
            'For example: "weather in Jerusalem". You can also ' +
            'tell me "I live in ..." and I will remember it.',
          source: 'weather',
          sources: []
        });
      }
      this.lastWeatherPlace = weatherIntent.place;
      return this.weather(weatherIntent);
    }

    // 0. Short follow-ups ("the place", "tell me more") use the last
    //    research topic — they must never fall through to the tiny
    //    neural net, which would answer with word salad.
    var followUp = parseFollowUp(text);
    if (followUp && this.lastResearch) {
      var last = this.lastResearch;
      var topic = (followUp.kind === 'other' && last.alternative)
        ? last.alternative.title : last.topic;
      var placeIntent = followUp.kind !== 'expand' || last.place;
      var expand = followUp.kind === 'expand';
      return this.research(topic, { place: placeIntent, expand: expand })
        .then(function (result) {
          if (result) {
            return self._researchReply(result, {
              topic: topic,
              place: placeIntent,
              prefix: expand ? 'More about ' + topic + ':\n' : ''
            });
          }
          // Research found nothing: say so honestly. Never hand a
          // factual follow-up to the tiny model to invent.
          return self._researchFailedReply(topic);
        });
    }
    if (followUp && !this.lastResearch && !this._v2Loaded()) {
      return Promise.resolve({
        text: 'I don\'t have a topic to follow up on yet. Ask me ' +
          'something first — for example "where is Frankfurt?" or ' +
          '"search for Marie Curie".',
        source: 'chat',
        sources: []
      });
    }

    // 1. Explicit research always researches, even if Nova knows it
    //    and even with v2 loaded. If nothing relevant is found, the
    //    answer is an honest not-found — NEVER the tiny model
    //    hallucinating (that is how "Can you search trace v4 app"
    //    produced gibberish on iPhone).
    var explicit = parseResearchIntent(text);
    if (explicit) {
      var explicitPlace = isPlaceQuestion(text) || isPlaceQuestion(explicit);
      return this.research(explicit, { place: explicitPlace })
        .then(function (result) {
          if (result) {
            return self._researchReply(result,
              { topic: cleanResearchQuery(explicit), place: explicitPlace });
          }
          return self._researchFailedReply(explicit);
        });
    }

    // 2. Conversation first: greetings, smalltalk, feelings, opinions.
    //    This layer never touches the network. ("What's up" lives here.)
    this.knowledge.chatState.name = this.knowledge.memory.name;
    var chat = conversationalReply(text, this.knowledge.chatState);
    if (chat) return Promise.resolve(chat);

    // 3. Built-in knowledge — fast, offline, exact (facts, maths,
    //    memory, jokes, definitions Nova actually knows).
    var known = this.knowledge.answer(text);
    if (known) return Promise.resolve(known);

    var lower = text.toLowerCase();
    var creative = /(?:write|tell|make|create|generate)\s+(?:me\s+)?(?:a\s+|an\s+)?(story|poem|song|tale)\b/.test(lower) ||
      /^(continue|finish)( this| the sentence)?:?\s+/.test(lower);

    // 4. Creative requests: v2 if loaded, else the tiny neural net.
    if (creative) {
      return this._v2Loaded()
        ? this._v2Reply(text, onToken)
        : Promise.resolve(this.reply(text));
    }

    // 5. Clearly factual entity lookups: sourced research. With v2
    //    loaded, general factual questions still prefer sources for
    //    who/when/where/capital lookups; explanations go to v2 below.
    if (isFactualQuestion(text) &&
        (!this._v2Loaded() || needsSourcedAnswer(text) ||
         /^(who|when|where)\b/i.test(text) ||
         /\bcapital (?:city )?of\b/i.test(text))) {
      var topic2 = cleanResearchQuery(text);
      var placeQuestion = isPlaceQuestion(text);
      return this.research(topic2, { place: placeQuestion })
        .then(function (result) {
          if (result) {
            return self._researchReply(result,
              { topic: topic2, place: placeQuestion });
          }
          // Sourced lookup found nothing: honest not-found, not a
          // tiny-model guess.
          return self._researchFailedReply(topic2);
        });
    }

    // 6. Everything else is conversation for the model: explanations,
    //    advice, opinions, coding, general questions, fragments.
    if (this._v2Loaded()) return this._v2Reply(text, onToken);

    // 7. No v2 yet: honest Classic chat. Never Wikipedia, never salad.
    if (isGeneralQuestion(text) || /\?$/.test(text)) {
      return Promise.resolve({
        text: 'That one needs my real AI brain, which is still ' +
          'loading in the background — ask me again in a bit and ' +
          'I\'ll answer properly. Meanwhile I can do maths, facts ' +
          'I know, jokes, and research with sources — try "search ' +
          'for Marie Curie".',
        source: 'chat',
        sources: []
      });
    }
    return Promise.resolve({
      text: nextFact(this.knowledge.chatState) +
        ' Anyway — tell me more, or ask me anything.',
      source: 'chat',
      sources: []
    });
  };

  NovaBrain.prototype.trainAsync = function (epochs, onProgress) {
    return this.model.trainAsync(epochs || 30, onProgress);
  };

  NovaBrain.prototype.reply = function (input) {
    var text = String(input || '').trim();
    if (!text) {
      return { text: 'Say something and I\'ll do my best to answer.', source: 'knowledge' };
    }
    if (isHebrewText(text)) return englishOnlyReply();

    // Weather needs live data; the sync path cannot fetch, so it
    // must not invent conditions.
    var syncWeather = parseWeatherIntent(text);
    if (syncWeather) {
      return {
        text: syncWeather.place
          ? 'Weather is live data, so I check Open-Meteo for ' +
            syncWeather.place + ' rather than guessing. Ask me in ' +
            'the chat and I will fetch the real forecast.'
          : 'Which city should I check the weather for? For ' +
            'example: "weather in Jerusalem".',
        source: 'weather',
        sources: []
      };
    }

    // 1. Conversation first (smalltalk never researches, never salads).
    this.knowledge.chatState.name = this.knowledge.memory.name;
    var chat = conversationalReply(text, this.knowledge.chatState);
    if (chat) return chat;

    // 2. Knowledge layer — exact and honest.
    var known = this.knowledge.answer(text);
    if (known) return known;

    var lower = text.toLowerCase();

    // 3. Creative requests go to the neural network.
    var creative = lower.match(/(?:write|tell|make|create|generate)\s+(?:me\s+)?(?:a\s+|an\s+)?(story|poem|song|tale)(?:\s+about\s+(.+))?/);
    if (creative) {
      var seed = creative[2] ? 'the ' + creative[2].replace(/[?.!]+$/, '') : 'the little robot';
      var generated = this.model.generate(seed, { temperature: this.temperature, maxWords: 48 });
      return {
        text: 'Here\'s what my tiny neural network dreamed up:\n\n' + generated,
        source: 'neural'
      };
    }
    if (/^(continue|finish)( this| the sentence)?:?\s*(.+)/.test(lower)) {
      var seedText = lower.replace(/^(continue|finish)( this| the sentence)?:?\s*/, '');
      return {
        text: capitalize(seedText) + ' ' +
          this.model.generate(seedText, { temperature: this.temperature }).toLowerCase(),
        source: 'neural'
      };
    }

    // 4. Unknown questions: admit limits honestly, suggest known topics.
    if (isFactualQuestion(text) || isGeneralQuestion(text) || /\?$/.test(text)) {
      return {
        text: 'I don\'t know that yet — my Classic knowledge is hand-written and small, and I\'d rather be honest than make something up. Try "search for ..." and I\'ll research it on Wikipedia, or ask "what is gravity?" / "write a story about the sea".',
        source: 'chat'
      };
    }

    // 5. Anything else: be honest. The tiny neural network only writes
    //    when explicitly asked for something creative (step 2) — using
    //    it to "answer" questions or clarifications produces word salad
    //    that looks like an answer but isn't one.
    return {
      text: 'I don\'t know how to answer that yet — my built-in ' +
        'knowledge is small, and I\'d rather say so than make ' +
        'something up. Try "search for ..." and I\'ll research it on ' +
        'Wikipedia, ask me maths or a joke, say "write a story about ' +
        'the sea" for my neural network, or load Nova v2 for a real ' +
        'AI model.',
      source: 'knowledge'
    };
  };

  /* ------------------------------------------------------------------ *
   * Exports (browser global + Node for tests)
   * ------------------------------------------------------------------ */
  var api = {
    CORPUS: CORPUS,
    tokenize: tokenize,
    makeRng: makeRng,
    TinyLanguageModel: TinyLanguageModel,
    KnowledgeLayer: KnowledgeLayer,
    NovaBrain: NovaBrain,
    evaluateMath: evaluateMath,
    formatNumber: formatNumber,
    CAPITALS: CAPITALS,
    DEFINITIONS: DEFINITIONS,
    research: research,
    parseResearchIntent: parseResearchIntent,
    cleanResearchQuery: cleanResearchQuery,
    isFactualQuestion: isFactualQuestion,
    trimExtract: trimExtract,
    escapeHtml: escapeHtml,
    isPlaceQuestion: isPlaceQuestion,
    conversationalReply: conversationalReply,
    FUN_FACTS: FUN_FACTS,
    nextFact: nextFact,
    isGeneralQuestion: isGeneralQuestion,
    needsSourcedAnswer: needsSourcedAnswer,
    isRelevantResearchResult: isRelevantResearchResult,
    parseFollowUp: parseFollowUp,
    isHebrewText: isHebrewText,
    englishOnlyReply: englishOnlyReply,
    scoreResearchCandidate: scoreResearchCandidate,
    shapeResearchAnswer: shapeResearchAnswer,
    parseWeatherIntent: parseWeatherIntent,
    describeWeatherCode: describeWeatherCode,
    weatherLookup: weatherLookup,
    formatWeatherAnswer: formatWeatherAnswer
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.NovaBrainLib = api;
})(typeof window !== 'undefined' ? window : globalThis);
