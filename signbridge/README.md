# SignBridge · גשר תקשורת

A free communication bridge between deaf and hearing people. Hebrew-first RTL with an English toggle, plus a small set of common Arabic phrases.

**Honest scope (v1.1):** this is a text / speech / captions bridge with a camera for sign photos and short clips. It does **not** recognise sign language from the camera — that is very hard AI, and big companies (for example Rylo, formerly Nagish) work on it. Real sign videos must come from the deaf community, so the app does not fake sign illustrations. Camera video never leaves the device.

## What it does

- **I speak** — phrase board by situation (greetings, shop, clinic, emergency, school, transport, feelings). Tap a phrase: it shows huge and speaks aloud. Type anything, save custom phrases.
- **Captions** — the hearing person speaks into the mic (where the browser supports speech recognition) and words appear huge; typing fallback everywhere, caption history, font-size control.
- **Chat** — the whole conversation from both sides, clearable.
- **Camera** — front/back camera with a face-and-hands framing guide, sign photo capture (share/download), sign clips up to 10 seconds (preview/share/download), and an experimental movement flash. Permission, no-camera and insecure-context errors are explained in Hebrew and English. The camera stops when you leave the tab. It frames and records signs; it does not recognise them.
- **Emergency** — one-tap huge card (I am deaf, please write, call my contact), editable name/contact stored only on the device, flashing border option, speak-aloud, call button.
- **Attention** — flash screen + vibrate where supported.
- **Learn** — searchable common phrases in Hebrew/English, small Arabic phrase set, honest note about sign videos.

No API keys, no accounts, no external assets. Progress and details live in `localStorage` on that device only. Works offline after first load (service worker).

## Run / test

Open `index.html` in a browser, or serve the folder with any static server.

```bash
node tests.mjs
```
