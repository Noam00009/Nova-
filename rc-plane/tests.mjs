import { VERSION, PLANE, BATTERIES, PARTS, SHOPPING, CUTTING, BUILD_STEPS, CHECKLIST, forces, takeoffSpeedKmh } from './core.js';
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log('FAIL', name); } };

ok(VERSION === 'rcplane-v1.0.0', 'version marker');
ok(PLANE.wingspanCm === 100 && PLANE.lengthCm === 75, 'dimensions');
ok(Math.abs(PLANE.wingAreaM2 - 0.2) < 1e-9, 'wing area');

// forces physics
const still = forces({ windKmh: 0, throttle: 0 });
ok(still.liftG === 0 && still.dragG === 0 && still.thrustG === 0, 'no wind no forces');
ok(still.weightG === 680, 'default weight');
ok(!still.flying, 'not flying at rest');
const cruise = forces({ windKmh: 45, throttle: 0.4 });
ok(cruise.liftG > 900 && cruise.liftG < 1400, 'lift at 45kmh sane ' + cruise.liftG);
ok(cruise.dragG > 50 && cruise.dragG < 200, 'drag at 45kmh sane ' + cruise.dragG);
ok(cruise.liftG > cruise.dragG * 5, 'lift >> drag');
ok(cruise.flying, 'flying at 45kmh');
const slow = forces({ windKmh: 20, throttle: 0 });
ok(!slow.flying, 'not flying at 20kmh');
const full = forces({ windKmh: 0, throttle: 1 });
ok(full.thrustG >= 900 && full.thrustG <= 1000, 'static thrust ~950g ' + full.thrustG);
ok(forces({ windKmh: 60, throttle: 1 }).thrustG < full.thrustG, 'thrust falls with speed');
ok(forces({ windKmh: 30, throttle: 0.8 }).thrustG > forces({ windKmh: 30, throttle: 0.3 }).thrustG, 'more throttle more thrust');
ok(forces({ windKmh: 50 }).liftG > forces({ windKmh: 30 }).liftG, 'more wind more lift');
ok(forces({ windKmh: -10, throttle: -1 }).liftG === 0, 'negative clamped');
ok(forces({ throttle: 5 }).thrustG <= 950, 'throttle clamped');

// takeoff speed
const to = takeoffSpeedKmh('3s1800');
ok(to > 25 && to < 45, 'takeoff speed sane ' + to);
ok(takeoffSpeedKmh('3s1300') < takeoffSpeedKmh('3s2200'), 'lighter battery takes off slower');
ok(forces({ windKmh: to, batteryId: '3s1800' }).flying, 'flying at takeoff speed');

// batteries
ok(BATTERIES.length === 3, '3 batteries');
ok(BATTERIES.every(b => b.weightG > 500 && b.flightMin > 0), 'battery data');
ok(forces({ batteryId: '3s1300' }).weightG === 630, '1300 weight');
ok(forces({ batteryId: 'nope' }).weightG === 680, 'unknown battery fallback');

// parts integrity
const ids = new Set(PARTS.map(p => p.id));
ok(ids.size === PARTS.length, 'unique part ids');
for (const need of ['wing','fuselage','battery','servos','esc','receiver','nosewheel','mainwheels','cg','prop','motor','tail','hatch'])
  ok(ids.has(need), 'part exists ' + need);
ok(PARTS.every(p => p.name && p.spec && p.size), 'part fields complete');
ok(SHOPPING.length >= 10 && CUTTING.length >= 7, 'lists filled');
ok(BUILD_STEPS.length >= 8 && CHECKLIST.length >= 5, 'steps filled');
ok(!JSON.stringify([PARTS, SHOPPING]).match(/[\u{1F300}-\u{1FAFF}]/u), 'no emojis in data');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
