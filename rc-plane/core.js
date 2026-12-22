// RC Plane Wind Tunnel - core logic (rcplane-v1.0.0)
// Pure functions, tested in tests.mjs. No DOM here.
export const VERSION = 'rcplane-v1.0.0';

export const PLANE = {
  wingspanCm: 100, chordCm: 20, lengthCm: 75,
  wingAreaM2: 0.20, // 1.00 m x 0.20 m
  cgFromLeadingEdgeCm: 5.5,
  clCruise: 0.55, cdCruise: 0.055,
  rho: 1.225, g: 9.81,
};

export const BATTERIES = [
  { id: '3s1300', label: '3S 1300', mah: 1300, weightG: 630, flightMin: 6 },
  { id: '3s1800', label: '3S 1800', mah: 1800, weightG: 680, flightMin: 9 },
  { id: '3s2200', label: '3S 2200', mah: 2200, weightG: 730, flightMin: 12 },
];

export function forces({ windKmh = 0, throttle = 0, batteryId = '3s1800' } = {}) {
  const bat = BATTERIES.find(b => b.id === batteryId) || BATTERIES[1];
  const v = Math.max(0, windKmh) / 3.6; // m/s
  const q = 0.5 * PLANE.rho * v * v;
  const liftG = (q * PLANE.wingAreaM2 * PLANE.clCruise / PLANE.g) * 1000;
  const dragG = (q * PLANE.wingAreaM2 * PLANE.cdCruise / PLANE.g) * 1000;
  // 2212 1400KV + 9x4.7 on 3S: ~950 g static thrust, falls with airspeed.
  const t = Math.min(1, Math.max(0, throttle));
  const staticThrustG = 950 * Math.pow(t, 1.4);
  const thrustG = Math.max(0, staticThrustG * (1 - v / 28));
  const weightG = bat.weightG;
  return {
    liftG: Math.round(liftG), dragG: Math.round(dragG),
    thrustG: Math.round(thrustG), weightG,
    flying: liftG >= weightG,
    accelerating: thrustG > dragG,
    verdict: liftG >= weightG
      ? 'Lift beats weight - it flies'
      : 'Not enough lift yet - more wind or throttle',
  };
}

export function takeoffSpeedKmh(batteryId = '3s1800') {
  for (let kmh = 0; kmh <= 80; kmh += 0.5) {
    if (forces({ windKmh: kmh, batteryId }).flying) return kmh;
  }
  return null;
}

export const PARTS = [
  { id: 'wing', name: 'Wing', spec: '100 x 20 cm foam, 5 deg dihedral, carbon spar', size: '100 x 20 cm' },
  { id: 'fuselage', name: 'Fuselage', spec: '75 cm foam box, 9 cm wide, 11 cm tall', size: '75 x 9 x 11 cm' },
  { id: 'hatch', name: 'Battery hatch', spec: 'Top hatch over the battery bay, magnets or tape', size: '20 x 8 cm' },
  { id: 'motor', name: 'Motor', spec: '2212 1400KV brushless on plywood firewall', size: '28 mm' },
  { id: 'prop', name: 'Propeller', spec: '9x4.7, plus a spare', size: '9 inch' },
  { id: 'battery', name: '3S battery', spec: 'In the bay under the wing, velcro strap, slides for CG', size: 'bay 22 x 7 x 5 cm' },
  { id: 'esc', name: 'ESC 30A', spec: 'On the tray with airflow holes in the nose', size: '45 x 25 mm' },
  { id: 'receiver', name: 'Receiver', spec: '4+ channels, antennas away from the ESC', size: 'tray 8 x 6 cm' },
  { id: 'servos', name: 'Servos x4', spec: '9g: 2 in wing (ailerons), 2 in fuselage (elevator, rudder)', size: 'pockets 23 x 12 mm' },
  { id: 'tail', name: 'Tail', spec: 'Tailplane 34 x 12 cm, fin 16 cm tall', size: '34 x 12 cm' },
  { id: 'mainwheels', name: 'Main wheels', spec: '2x 65 mm just behind the CG', size: '65 mm' },
  { id: 'nosewheel', name: 'Nose wheel', spec: '50 mm, steerable, linked to rudder servo', size: '50 mm' },
  { id: 'cg', name: 'CG point', spec: 'Balance here: 5.5 cm behind wing leading edge', size: '5.5 cm' },
];

export const SHOPPING = [
  ['Motor', '2212 1400KV brushless'],
  ['ESC', '30A'],
  ['Propeller', '9x4.7 + spare'],
  ['Battery', '3S LiPo 1300-2200 mAh'],
  ['Servos', '4x 9g'],
  ['Foam board', '5 mm, 2 sheets'],
  ['Wheels', '2x 65 mm + 1x 50 mm'],
  ['Wire', 'Piano wire 2-3 mm for gear, 1 mm pushrods'],
  ['Spar', 'Carbon rod or wooden skewers'],
  ['Glue + tape', 'Hot glue, packing tape, velcro strap'],
  ['You have', 'Radio, receiver and LiPo charger'],
];

export const CUTTING = [
  ['Wing', '100 x 20 cm, two 50 cm halves, spar slot in the middle'],
  ['Fuselage sides', '2x 75 x 11 cm, taper to 6 cm at the tail'],
  ['Fuselage top/bottom', '75 x 9 cm, battery hatch 20 x 8 cm cut in the top'],
  ['Battery bay', 'Floor 22 x 7 cm under the wing, foam blocks front/back'],
  ['Servo pockets', 'Wing: 23 x 12 mm each side. Fuselage: tray behind the bay'],
  ['Tailplane', '34 x 12 cm with elevator hinge line'],
  ['Fin + rudder', '16 cm tall, 14 cm chord'],
  ['Firewall', 'Plywood 9 x 11 cm at the nose'],
];

export const BUILD_STEPS = [
  'Cut all foam pieces and tape the edges.',
  'Glue fuselage box, leave the top hatch open.',
  'Fit battery bay floor, velcro strap and foam blocks.',
  'Mount motor on firewall, fit ESC with airflow holes.',
  'Put receiver and 2 fuselage servos on the tray, run pushrods to tail.',
  'Build wing with spar, cut ailerons, fit 2 wing servos.',
  'Glue tail, check it is square with the wing.',
  'Fit landing gear: mains behind CG, steerable nose wheel.',
  'Balance at the CG point by sliding the battery.',
  'Check control directions, then first flight on a calm day.',
];

export const CHECKLIST = [
  'CG balances at 5.5 cm behind the leading edge',
  'Controls move the right way, small throws first',
  'Prop tight, spinning the right way, clear of fingers',
  'Battery strapped, hatch closed, range check done',
  'Calm wind, big open field, launch into the wind',
];
