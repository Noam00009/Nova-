# Nova — an AI that lives entirely in your browser

**No keys, no servers of its own.** Nova is an AI chat app written
completely from scratch. There are no API keys and no AI services: its
brain (a neural network + hand-written knowledge) runs locally in your
browser and works offline. For questions it doesn't know, Nova can
research the web through free, no-key sources — Wikipedia and
DuckDuckGo — and check real weather through Open-Meteo, answering
with a source link.

> Live version: https://nova-ai-h7bb.onrender.com

## The look

Nova's interface is inspired by Muse's warm, friendly style: a cream
background, soft rounded shapes, a coral-to-violet gradient, and a
living animated orb at the top that breathes when idle, pulses faster
while Nova is thinking, bounces while it speaks, and shows a progress
ring while Nova v2 downloads. Nova keeps its own name and spark mark —
this is a style homage, not a copy of Muse's logo or artwork. There
are no emojis anywhere in the UI (an automated test enforces that),
and animations switch off if your device prefers reduced motion.

## The honest bit first

Nova is **not** Gemini or ChatGPT, and it doesn't pretend to be. Those
models have trillions of parameters and were trained on huge computer
clusters with a large fraction of the internet. Nova has about **19,000
parameters** and learns from a few kilobytes of sentences, on your device,
in a few seconds. It will not know yesterday's news, write your homework
essay, or reason like a big model — and when it doesn't know something,
it says so instead of making it up.

What Nova *is*: a real, working demonstration of how AI chat works under
the hood, built from code you can read, change and teach.

## How the brain works

Nova has two parts that work together (`brain.js`):

### 1. A tiny neural language model (written from scratch)

- **Architecture:** each of the previous 4 words becomes an *embedding*
  (a list of 16 numbers the network learns); the embeddings are
  concatenated, passed through a hidden layer of 48 neurons with a `tanh`
  activation, then a softmax output layer that gives a probability for
  every word in its vocabulary (~250 words) being next.
- **Training:** when you open the page, the network trains itself by
  *backpropagation* with the Adam optimiser on an embedded corpus of
  English sentences (science, everyday life, little stories). You can
  watch the training loss fall in the sidebar — that's the network
  getting better at predicting the next word. Training is chunked so the
  page stays responsive, and chat works immediately.
- **Generation:** to write a story or poem, Nova repeatedly predicts the
  next word and samples from the probabilities. A "creativity"
  (temperature) slider controls how adventurous it is. The output is
  playful and sometimes wobbly — that's what a 19k-parameter brain sounds
  like, and Nova labels it as neural-network output.

### 2. A hand-written knowledge & reasoning layer

This is what makes Nova feel useful day to day:

- Curated facts: capitals of ~60 countries, definitions (gravity, DNA,
  black holes, neural networks…), topic facts
- Intent matching: greetings, "who are you", "what can you do", jokes,
  feelings, help
- A safe maths parser (recursive descent — no `eval`, arbitrary code
  cannot run): `2+3*4`, `sqrt(144)`, `15% of 240`
- Date/time from your device clock, unit conversions (`10 km in miles`,
  `100 celsius to fahrenheit`)
- Conversation memory: "my name is …", "my favourite colour is …",
  "remember that my dog is Rex"

### 3. Web research (Wikipedia + DuckDuckGo)

Ask `search for Marie Curie`, `google black holes`, `look up the
Eiffel Tower` — or just ask a factual question Nova doesn't know, like
`Who was Nikola Tesla?` — and Nova looks it up and answers with a
"Researched on the web" label and a clickable source link.

**Why not Google itself?** Real Google Search results require Google's
Programmable Search API, which needs an API key and costs money beyond
a small free quota. Scraping Google's result pages breaks their terms
and gets blocked. Wikipedia's API and DuckDuckGo's Instant Answer API
are free, need no key, and allow browser requests — so Nova researches
there instead. Still $0, still no keys.

How it works: the question is cleaned into a topic ("Who was Marie
Curie?" > "Marie Curie"), then Nova scores Wikipedia's top candidate
articles instead of blindly taking the first hit — exact title matches
win, and for place questions ("Where is frankford?") place articles
beat teams/people/events ("Frankford, Philadelphia", not the
Frankford Yellow Jackets). A prominent place with a close spelling
gets a "Did you mean Frankfurt?" note. The answer leads with the
direct answer sentence plus at most a couple more — no walls of
text — with a source link. Short follow-ups ("the place", "the
other one", "tell me more") reuse the last research topic. If
Wikipedia has nothing relevant, DuckDuckGo's instant answer is the
fallback. If neither has a good match — common for small or new
apps, which often are not on Wikipedia yet — Nova says so honestly
("I searched Wikipedia and DuckDuckGo for ... but couldn't find a
good match") instead of handing the query to the tiny phone model
to invent an answer. Explicit search requests ("Can you search
trace v4 app", "find information about X") always research, even
with Nova v2 loaded.

### 4. Real weather (Open-Meteo)

Ask `What's the weather in Israel today`, `will it rain in Haifa
tomorrow`, `temperature in London`, or `forecast for Paris` and Nova
fetches live data from Open-Meteo (free, no API key, CORS-enabled):
geocoding for the place, then current conditions plus a 7-day daily
forecast. Answers are short and factual — current temperature and
conditions, high/low, wind, rain chance — with a "Weather data:
Open-Meteo" label and link. A country query uses its capital and
says so (Israel gets Jerusalem, Tel Aviv and Haifa). No place named
means Nova asks which city, unless you taught it "I live in ..." or
asked about a place earlier. Unknown places and network failures get
honest answers. Weather is live data, so it is **never** handed to
the tiny phone model to invent — that once produced a ramble about
being born in Israel instead of a forecast.

### The router

Weather first (live Open-Meteo data), conversation next, research
last. Explicit search requests research
> smalltalk ("What's up", "how are you", thanks, opinions, feelings)
gets a natural conversational reply and **never** touches Wikipedia
> built-in knowledge (exact, fast, offline) > creative, explanation,
advice, coding and general questions go to Nova v2 when loaded >
clearly factual entity lookups ("Who was Nikola Tesla?", "Where is
Frankfurt?", unknown capitals) are researched with sources > anything
else gets an honest Classic chat reply while the real brain loads —
never Wikipedia junk (a relevance guard discards pop-culture
mismatches like the SNL sketch that once answered "What's up"), and
never neural word salad dressed up as an answer.

## Nova v2 — a real open-weight model (auto-loads)

Nova Classic (above) is a hand-written toy. **Nova v2** is a real AI
model that **loads by itself when the page opens** — no button hunt.
Nova did **not** write or train these models; Nova is the app around
them. Weights download once from the Hugging Face CDN, are cached by
your browser, then run **entirely on your device** via
Transformers.js — no API key, $0, chat text never leaves the page
when v2 answers. Classic chat, maths, facts and research keep
working while it downloads; the header pill, orb ring and a slim
progress strip (with Cancel) show progress, and replies switch to
v2 with conversation history the moment it is ready.

**Model choice by device** (sizes verified via the HF hub API,
2026-12-19):

- **Phones: SmolLM2-135M-Instruct** (HuggingFaceTB, Apache-2.0) —
  q4f16 **~115 MB**, q8 ~134 MB. The previous 360M phone model
  (~275 MB) OOM-crashed iPhone Safari, so phones get the tiny
  model: weaker, but it loads. iOS always uses single-thread
  WASM (never WebGPU — new/fragile there), with generation capped
  at 160 tokens and 8 history messages to bound memory.
- **Desktop: Qwen2.5-0.5B-Instruct** (Qwen team, Apache-2.0) —
  q4f16 **~495 MB**, q8 ~524 MB. Qwen has no smaller usable quant
  (its q4 build is 786 MB, larger than q4f16), and it follows
  instructions and English prompts better where memory allows.

- **Opt-out, failure and crash-loop handling:** cancelling the
  download or turning v2 off stores an explicit opt-out. Before a
  load starts, Nova writes a timestamped marker to localStorage
  and clears it on success or handled failure. If the tab is
  OOM-killed mid-load, the marker survives; the next open finds
  it, records the failure, and opens safely in Classic mode with
  a manual Retry button — never a crash loop. Auto-load also
  waits for page idle + a visible tab, and Classic training does
  not run at the same time as the model load on phones.
- **Requirements:** WebGPU for good speed on desktop/Android.
  iOS deliberately uses single-thread CPU/WASM — slow but safe.
  Nova Classic keeps working regardless.
- **Routing:** smalltalk, facts and maths stay instant Classic;
  explicit search and factual lookups research with sources;
  everything else — chat, explanations, advice, coding, creative
  writing — goes to v2 once loaded, with the last ~8 turns as
  context. If v2 fails, Nova falls back to Classic.
- **Tiny-model guardrails:** the 135M phone model gets a two-sentence
  system prompt (long personas derail it into role-confused
  gibberish), temperature clamped to 0.65 max with a repetition
  penalty, and truncated history. Every v2 reply is sanity-checked;
  incoherent output gets one cooler retry with a bare prompt, then
  an honest Classic fallback — gibberish is never shown as an
  answer. Staying on 135M for phones is deliberate: the 360M model
  already OOM-crashed iPhone Safari once, and no crash-risk
  regression is worth a slightly smarter phone brain.
- **Honest limits vs Gemini:** 0.135–0.5B parameters vs Gemini's far
  larger scale. Text only and **English-only by design** — Hebrew
  is out of scope (owner's decision, 2026-12-19) and Nova does not
  claim to support it; Hebrew input gets a polite English note
  asking the user to ask in English. Slower, shallower reasoning,
  frozen knowledge, can hallucinate. A real model, not a Gemini
  equal.

### The Trace-jobs benchmark (`benchmark.html`)

Could v2 replace Gemini inside Trace? That is an empirical question,
so the benchmark page tests it: a built-in ~800-word circular-motion
lesson transcript, six tasks (summary, key concepts, 5 flashcards,
3-question quiz, Ask about friction, Ask about homework), streamed
outputs with timing, automated pass/fail checks (format, grounding,
no invented homework), and the Nova Classic extractive baseline for
comparison.

**Gemini comparison protocol (English-only):** run the same
transcript through Trace so Gemini produces the same six outputs,
score both 1–5 on accuracy, completeness, format, speed and cost.
Hebrew is out of scope by the owner's decision (2026-12-19) and is
not scored. **Replace Gemini only if** v2 passes the automated
checks, scores within ~1 point of Gemini on accuracy, completeness
and format in English, and runs acceptably on a normal phone. Until
then, Gemini stays in Trace and v2 is the free, private, instant
layer. This build does not modify Trace.


## JARVIS-style voice

Nova can speak its replies aloud in a refined British butler style —
calm, polite, a touch slower and lower than default — and (where the
browser supports it) listen via the microphone button.

**Honest note:** this is an *imitation of a style*, not the voice of
Paul Bettany and not Marvel film audio. Nothing is cloned or recorded;
Nova uses your browser's built-in speech synthesis and automatically
picks the best British male voice your device offers (Daniel, George,
Arthur, Ryan…). Sound quality therefore depends on your device:

- **iPhone/iPad:** the British "Daniel" voice is closest. For the
  enhanced version: Settings > Accessibility > Spoken Content >
  Voices > English > Daniel (Enhanced). Then reload Nova.
- **Mac:** System Settings > Accessibility > Spoken Content > System
  Voice > download Daniel (Enhanced).
- **Windows/Chrome:** look for "Microsoft Ryan" or "Google UK English
  Male".

Turn it on with the speaker button in the header or **Voice:
JARVIS-style** in the menu, tap **Hear the voice** for a preview
("Good afternoon. Nova at your service…"), and optionally enable
**Butler phrasing** for polite spoken openers ("Certainly.",
"Right away.") — the text on screen is never changed. Settings are
remembered on your device. Long answers are shortened when spoken
("The rest is on your screen"), and sending a new message or tapping
the stop button stops the voice.

Voice *input* uses the browser's speech recognition where available
(Chrome/desktop; iPhone Safari support is limited, so the mic button
may be disabled there — the keyboard microphone still works). Note:
some browsers send recognition audio to the browser vendor's service
to transcribe it; Nova itself receives only the text.

## Try asking

- `What can you do?`
- `What is gravity?` · `Capital of Japan`
- `What is 15% of 240?` · `sqrt(144) + 3^2`
- `10 km in miles`
- `My name is …` then `What is my name?`
- `Tell me a joke`
- `Write a story about the sea`
- `Search for Marie Curie` · `Who was Nikola Tesla?` (web research)
- `What's the weather in Israel today?` · `Will it rain in Haifa tomorrow?` (real weather)

## Run it

- **Easiest:** open `nova-standalone.html` — the whole app in one file.
  Works from your files, email it to a friend, no server needed.
  (Nova v2 in the standalone still downloads its library + model from
  the CDN when you tap load; Classic/research work as-is. The
  benchmark page is part of the hosted site.)
- **Or** open `index.html` (some browsers restrict local files; if the
  chat doesn't load, serve the folder): `npx serve .` or
  `python3 -m http.server` then visit the local address.

## Teach it more

- **More language:** add sentences to `CORPUS` in `brain.js`. Reuse words
  where you can — a smaller vocabulary trains faster and learns better.
  Words that appear only once are ignored by design.
- **More knowledge:** add entries to `CAPITALS`, `DEFINITIONS` or
  `TOPIC_FACTS` in `brain.js`. That's literally how you grow a small
  AI's knowledge by hand.
- After editing, rebuild the single file: `node build-standalone.mjs`
- Run the tests: `node tests.mjs`

## Files

| File | What it is |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Warm cream chat UI with animated orb, mobile-friendly, system fonts only |
| `brain.js` | Nova Classic: neural network + knowledge layer + router |
| `v2.js` | Nova v2: open-model loading (Transformers.js), device plan, benchmark tasks/checks |
| `voice.js` | JARVIS-style voice: British-butler voice picking, speech cleaning, settings, speech controller |
| `benchmark.html` / `benchmark.js` | Trace-jobs benchmark page |
| `app.js` | Chat interface, streaming effect, brain-status display |
| `nova-standalone.html` | Everything inlined into one shareable file |
| `build-standalone.mjs` | Regenerates the standalone file |
| `tests.mjs` | Headless tests (maths, knowledge, memory, training, mocked research + weather, allowed-hosts scan) |
| `render.yaml` | Render static-site config for free deployment |

## Deploy free

**Render (static site):** this repo includes `render.yaml`. In Render:
New > Static Site > connect this repo > it publishes the repo root, no
build command needed. Or use the Blueprint flow with `render.yaml`.

**GitHub Pages:** Settings > Pages > deploy from branch `main`, root
folder. Done.

## Privacy

Nova's brain runs entirely on your device: no analytics, no tracking,
no server of ours. The JARVIS-style voice speaks with your device's
own voices; microphone recognition, where the browser offers it, may
use the browser vendor's transcription service. Nova v2's model is downloaded once from Hugging
Face (the library from jsDelivr) and then runs locally — your chats
with v2 never leave the device. The other exception is web research — when you ask
Nova to search, or ask a factual question it doesn't know, the cleaned-up
topic is sent to Wikipedia (and possibly DuckDuckGo) so it can look
the answer up. Weather questions similarly send only the place name
to Open-Meteo. Nova tells you the first time research happens. Everything
else you type stays on your device, and conversation memory disappears
on reload.

## Ideas to grow Nova next

1. Bigger corpus + a second hidden layer (watch training time on phones)
2. Attention instead of concatenated embeddings — the core idea behind
   transformers, at toy scale
3. Save the trained weights to `localStorage` so it doesn't retrain
4. More knowledge: countries, elements, famous people (English only)
5. ~~Voice input/output with the browser's built-in speech APIs~~ — done: JARVIS-style voice (see above)
