# SignBridge · גשר תקשורת

A free communication bridge between deaf and hearing people. Hebrew-first RTL with an English toggle, plus a small set of common Arabic phrases.

**Honest scope (v1.5):** this is a text / speech / captions bridge with a camera that recognises 11 hand gestures (7 MediaPipe canned gestures plus 4 experimental landmark handshapes: three, four, OK, call-me) on the device itself (Google MediaPipe GestureRecognizer, WASM + model loaded from CDN on first use, inference local), plus sign photos/short clips, real Israeli Sign Language signs from ISL-LEX, and a signing avatar that translates speech/text into those signs. It does **not** recognise full Israeli Sign Language sentences — that needs a trained ISL model, and big companies (for example Rylo, formerly Nagish) work on it. Signs are not invented: each one comes from the ISL-LEX database and links to its source video. Camera video never leaves the device.

## What it does

- **I speak** — phrase board by situation (greetings, shop, clinic, emergency, school, transport, feelings). Tap a phrase: it shows huge and speaks aloud. Type anything, save custom phrases.
- **Captions** — the hearing person speaks into the mic (where the browser supports speech recognition) and words appear huge; typing fallback everywhere, caption history, font-size control.
- **Chat** — the whole conversation from both sides, clearable.
- **Camera** — front/back camera with a face-and-hands framing guide, sign photo capture (share/download), sign clips up to 10 seconds (preview/share/download), an experimental movement flash, and **sign recognition**: 11 hand gestures (thumb up/down, open palm, victory, pointing up, fist, I-love-you, plus experimental three, four, OK and call-me from hand landmarks) recognised on-device in real time with hand-landmark overlay, confidence, spoken word and conversation entry after a short stable hold. Permission, no-camera and insecure-context errors are explained in Hebrew and English. The camera and recognition stop when you leave the tab.
- **Emergency** — one-tap huge card (I am deaf, please write, call my contact), editable name/contact stored only on the device, flashing border option, speak-aloud, call button.
- **Attention** — flash screen + vibrate where supported.
- **Avatar** — the opposite direction: talk (mic where supported) or type a sentence and an animated avatar performs it sign by sign from the 962-sign ISL vocabulary, with sign chips, coverage ("2 / 3 words"), honest unknown-word markers (never invented signs), play/pause/replay, slow speed, step prev/next, a link to the real sign video, and the sentence added to the conversation. Avatar poses are a stylised approximation derived from ISL-LEX phonology summaries (hands, handshape, location, movement). The Learn content lives in this tab below the avatar.
- **Learn** (inside the Avatar tab) — 962 signs in Israeli Sign Language (ISL / שפת הסימנים הישראלית) across greetings, needs, people, school, feelings, time/place, animals, food, transport, home, nature, body, actions, describing, questions, holidays, work, clothes, play and more, rendered in pages of 60 with search, each with a simple how-to summary and a link to the real sign video; sign practice quiz and flashcards with score/streak saved on the device; practise-with-camera button on every sign; searchable common phrases in Hebrew/English and a small Arabic phrase set.
- **Signs source** — ISL-LEX, University of Haifa (961 ISL signs with videos and phonological descriptions), CC BY-NC 4.0: https://sites.google.com/view/isl-lex · interface https://asl-lex.github.io/isl-lex/index.html. No video or image is copied into this app; cards link out to the ISL-LEX reference videos on Vimeo. How-to text summarises ISL-LEX phonology fields in simple words and does not replace watching the video or learning from deaf signers.

No API keys, no accounts. The only external assets are the MediaPipe recognition library/model, loaded from CDN the first time recognition is turned on; everything else works offline after first load. Progress and details live in `localStorage` on that device only. Works offline after first load (service worker).

## Run / test

Open `index.html` in a browser, or serve the folder with any static server.

```bash
node tests.mjs
```
