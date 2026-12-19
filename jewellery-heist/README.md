# Jewellery Heist 3D

Original real-time 3D browser mini game: a jewellery store, a character, three
weapons, glass cases and a getaway. Built with Three.js (WebGL) loaded from a
CDN; every model and texture is generated in code. No film or game assets.

Live: https://jewellery-heist.onrender.com

## Play

Smash the display cases, collect at least $40,000 of jewellery, and escape
through the glowing exit door before the 2-minute lockdown timer ends.
Shooting triggers the alarm and your wanted stars rise.

- Phone: left joystick walks, drag the right side to look and aim, hold FIRE.
- Desktop: WASD/arrows walk, hold and drag the mouse to aim, click to shoot,
  1/2/3 or Q switch weapon, R reload, P pause.
- Graphics: High resolution (sharper, real floor reflections, bigger shadows)
  or Balanced (faster). The game drops to Balanced automatically if the frame
  rate struggles.

The store is empty: nobody gets hurt, only glass.


## Update: NPCs + Ultra graphics

- 6 NPCs: 4 customers browsing, a shop assistant behind the counter, and a security guard patrolling the door. On alarm, customers flee to corners and put their hands up, the assistant ducks, and the guard approaches shouting; aiming at him makes him back off with hands up. Nobody can be hurt.
- Ultra quality mode: up to 3x device pixel ratio, 4096 shadow map, 2048 mirror floor, max anisotropic filtering, denser sparkles, with FPS auto-degrade Ultra -> High -> Balanced.
- Higher-resolution procedural textures (1024 marble/wall, 2048 sunset/neon), wood/carpet/velvet textures with bump, clearcoat glass and counters, columns, ceiling coffers, and a street outside with palms, buildings and a parked sports car. Glow sprites fake bloom (real post-processing bloom is too costly on phones).
