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

## Update: detail pass (v3d4)

- Store detail: ceiling light grid, track spotlights, vents, sprinklers, rotating
  security cameras with blinking LEDs, alarm strobes, skirting, wall/floor seams,
  door handles and OPEN sign, window blinds, counter props (register, card reader,
  phone, clipboard, coffee, magnifying lamp, CCTV monitor), gift boxes, shopping
  bags, queue rope, bench, umbrella stand, sign stand, window mannequin busts,
  centre turntable diamond, working wall clock, certificates, brand plaques,
  fire extinguisher, first-aid sign, safe keypad/dial/bolts, dust motes.
- Cases: interior LED strips, price tags, ring cushions, earring cards, watch
  stands, loose gems, extra necklace busts, contact blob shadows.
- People/weapons: suit lapels/buttons/pocket square, hair strands, fingers,
  duffel zip/logo/stitching, weapon trigger guards/serrations/sling/shell holder;
  NPC dresses, handbags, glasses, hats, briefcase, guard radio/belt gear,
  assistant name tag; idle phone-check, counter-polishing and radio-check poses.
- Effects/HUD: persistent glass shards and bullet holes, shell casings that rest
  on the floor, loot popups with sparkle trails, camera breathing sway, weapon
  icons, ammo pips, duffel fill bar, timer bar and objective checklist.
- Outside: kerb, pavement seams, street lamp, manhole, rooftop beacons and a
  passing car. Small extras are quality-gated (Ultra/High) for phone performance.

## Update: key-art characters (v3d5)

- All characters rebuilt in a painted key-art style with original designs:
  realistic proportions, tapered torsos, jaw-shaped heads, procedural painted
  face textures (eyes, brows, nose shading, lips, stubble/beard, makeup),
  shaped hair (slicked, buzz, bun, bob, long, bald, cap) and fabric-textured
  clothing with seams, collars, cuffs and fingered hands.
- Start-screen character selector with three original protagonists: The
  Professional (charcoal pinstripe suit, open-collar shirt), The Varsity
  (green varsity jacket with original letter patch, buzz cut) and The Drifter
  (denim jacket with shearling collar, beard). Duffel bag and weapons carry over.
- NPCs restyled to match: varsity and denim customers, dresses, assistant
  blouse, guard uniform. Rim light and a warm face light so faces read;
  menu frames the hero waist-up with a two-handed pistol pose.


## Characters (v3d8)

People are clothed rigged glTF models with faces and hair, screenshot-verified
headlessly before shipping (Xbot/Michelle/Soldier were rejected visually:
faceless mannequin, cartoon dancer, armour). Cast: Pit Boss (player suit),
Student in a Hoodie (player, hoodie recoloured green), Young Director
(player denim + beard, megaphone hidden), High Roller, Man Walking,
Poker Pro, Front Desk Clerk (assistant) and Casino Security Officer (guard).
Models by Polyfork (https://polyfork.dev), CC BY 4.0, loaded from their CDN;
each ships Idle/Walk/Run clips on a Mixamo-named skeleton. If the model CDN
is unreachable, the game falls back to the built-in primitive characters.

## Realism pass (v3d9)

- Post-processing: MSAA composer, selective UnrealBloom for jewellery/neon
  glints (Ultra/High, off on Balanced), filmic colour grade (contrast,
  saturation, warm highlights, vignette) with ACES tone mapping.
- Player Professional now wears a burgundy patterned suit matching the
  reference composition, with tan duffel; character materials get max
  anisotropy and richer environment reflections.
- Darker charcoal stone floor with denser speckle, burgundy runner, clearer
  glass, richer cabinet clearcoat, stronger spot/sun contrast with softer
  shadows.
- Camera: lower over-shoulder framing, portrait FOV widened, recoil kick,
  duffel sway; HUD toast/prompt smaller, landscape layout tuned.
- Screenshot-verified headlessly (portrait + landscape) before shipping;
  FPS auto-degrade Ultra -> High -> Balanced unchanged.

## Character studio (v=char1) — store deleted, character first

The store scene, NPCs and gameplay HUD are deleted. The site is now a
character studio: neutral cyclorama backdrop, key/fill/rim studio lighting,
ground shadow, orbit drag + pinch/scroll zoom, close-up and turntable
toggles, pistol and duffel toggles, and Idle/Walk/Run/Aim animation buttons
(procedural world-space bone aiming).

Characters are realistic rigged humans from the Microsoft Rocketbox avatar
library (MIT licence, Copyright (c) 2020 Microsoft; keep the notice when
redistributing), GLB conversions served by models.codelove.in:
The Professional = Business Male 01 (black suit recoloured deep burgundy in
the body texture, red tie kept), The Varsity = Male Adult 10 (red track
jacket), The Drifter = Male Adult 12 (denim jacket). Candidates were
screenshot-viewed front close-up before choosing; Polyfork low-poly cast
rejected as too blocky. Rocketbox mocap clips use a different bone-axis
convention than these GLB conversions, so animation is procedural for now.

## Full game rebuilt (v=gta1) — whole area like the reference

The store is back, rebuilt around the Rocketbox cast. Original assets only;
layout, palette, camera and mood match the reference composition (burgundy
suit protagonist, U-shaped glass counters, dark cabinets, blue necklace
busts, back-wall lit niches with blue vases, grey stone floor, burgundy
runner, white chairs, marble columns, grey minimap, cash top-right).

- Store: glass entrance doors/windows with street outside, 9 smashable
  curved-U display cases (velvet trays, necklace busts, ring cushions,
  watches, diamond clusters, bracelets, LED strips, price tags), back
  cabinetry with register/card reader/gift boxes, panelled walls, ceiling
  coffers with light panels, queue ropes, plants, wall clock, certificates,
  safe, fire extinguisher, rotating security cameras, EXIT sign.
- Lighting/post: soft daylight sun through the storefront, warm spotlights
  over counters, niche lights, ACES tone mapping, UnrealBloom (Ultra/High),
  filmic colour grade, procedural PBR-style textures (stone, carpet, wall
  panels, dark wood, marble, ceiling, street), contact shadows.
- People: Rocketbox player (3 selectable) + 6 Rocketbox NPCs (4 customers,
  assistant behind the back counter, navy-suited guard). Procedural
  heading-aware bone animation: idle/walk/run/aim, panic flee, hands-up,
  crouch, assistant duck, guard confront/back-off. Speech bubbles.
- Gameplay: third-person joystick/WASD, drag camera, aim/fire, 3 weapons
  (pistol/rifle/shotgun), glass shatter + shards, collect $40,000, alarm +
  wanted stars + strobes/siren, 2-minute lockdown timer, escape door,
  minimap, synth sounds, pause/restart, quality tiers with FPS auto-degrade.


## Cops + shootable people (v=gta2)

- Police waves: the alarm (first shot / smashed case) brings sirens and a
  first wave of 2 officers through the front doors after a few seconds;
  clearing a wave or stalling brings bigger waves (up to 5 alive). Officers
  are Rocketbox models recoloured navy with peaked caps, tactical vests,
  badges, belts, radios and flashing red/blue shoulder lights.
- Cop AI: enter through the entrance, run to cover points by the counters
  and columns, crouch/aim, fire 3-round bursts with distance/movement-based
  accuracy, reposition when line of sight is blocked or the player is far,
  shout warnings, flinch when hit, and fall when down.
- Shootable people: customers, assistant, guard and cops all have health
  (weapon damage: pistol 34, rifle 23, shotgun 14 per pellet; headshots
  double). Hit markers (red on a down), pale impact puffs (no gore), flinch
  reactions, panic speech, procedural collapse that stays down.
- Player health bar (regenerates to 80 after 5s without damage), red damage
  flash + camera shake, death by police ends the run. Wanted stars now go
  to five, rising with loot, smashed cases and violence; HUD shows police
  count and wave; minimap shows flashing red/blue cop dots.
- Sounds: approaching sirens, radio chirps, cop gunshots, hit ticks, hurt
  thuds. Quality tiers and FPS auto-degrade unchanged.

## Update: v=gta3 crisp rendering + Vice-style sunset

- Fixed iPhone pixelation: phones default to High, DPR caps 2/1.85/1.6 with a
  hard 1.5x floor, MSAA post-processing, gentle auto-degrade steps (bloom,
  then DPR, then shadows) with recovery when frame rate improves.
- Alarm strobes softened so faces keep natural skin colour; falling bodies
  choose a landing direction clear of counters.
- Vice-style sunset pass (original assets): pink/cyan split-tone grade, sunset
  skyline with palm silhouettes and neon signs outside the storefront, neon
  case trim, chrome/gloss reflections, neon HUD accents.
