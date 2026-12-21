# TutorFree · מורה חינם

A free private tutor for every child. First working version, built 2026-12-21.

- Subjects: maths, English, science, Java/computing. 12 short lessons, each with a simple
  explanation, an "explain another way" version, a worked example and practice questions
  with instant feedback and hints.
- Tutor chat: rule-based answers in Hebrew and English (fractions, percentages, equations,
  English tenses/vocabulary, photosynthesis, gravity, water cycle, Java variables/conditions/loops),
  safe arithmetic, percent-of and simple equation solving. It honestly says when it does not know.
- Adaptive quiz per subject: weak topics repeat more often. XP, streaks and progress are saved
  in `localStorage` on that device only. Parent report can be copied, shared or printed.
- Voice: read-aloud via `speechSynthesis`; microphone input where `SpeechRecognition` exists,
  with a graceful fallback message.
- Hebrew-first RTL with an English toggle. No API keys, no external assets, no build step.
  Works offline after first load via a service worker.

## Honest limits

This is a rule-based tutor, not a large AI model. It does not understand free-form questions
outside its topics, progress does not sync between devices, and there are no accounts.

## Run locally

Open `index.html` in a browser, or serve the folder with any static server.

## Tests

```sh
node tests.mjs
```

Version marker: `tutorfree-v1.0.0`
