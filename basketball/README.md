# HoopStats · סטטיסטיקות כדורסל

Basketball shooting stats with on-device camera ball tracking. $0, no API keys,
Hebrew-first RTL + English, modern black design, emoji-free.

- Camera: colour-based tracking of the orange ball (tap the ball to calibrate),
  hoop marker, trajectory shot detection (make/miss) with manual correction.
  Works best with an orange ball, good light, plain background. Nothing is uploaded.
- Stats: FG%, 2PT/3PT/free-throw split, streaks, shots per minute, court zone
  heatmap, session history, records, FG% trend. Data stays in localStorage.
- Modes: free shooting, free throws, around the world, 60-second challenge.
- `core.js` is pure logic (detection, trajectory, stats) with node tests in `tests.mjs`.

Version: hoopstats-v2.0.0
- v2: simplified Home (daily goal ring, one-tap start), minimal session screen,
  guided 4-step camera setup, drill library, weakness finder, weekly summary,
  shareable stats card, voice/haptic feedback, smoothed ball tracking with
  auto-sensitivity. Settings (name, voice, vibration, sensitivity, clear
  history) live behind the gear icon.
