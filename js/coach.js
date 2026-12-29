// The practice hunt: one thing at a time, and each goes on as soon as it has been done.
const STEPS = [
  { k: 'look', key: 'Look around with the mouse', touch: 'Drag on the right half of the screen to look around', done: (m, o) => (o.turn += Math.abs(o.yaw - m.yaw) % 6) > 2.2 },
  { k: 'walk', key: 'Walk with W A S D', touch: 'Walk with your left thumb', done: (m, o) => (o.way += Math.min(1, Math.hypot(m.x - o.x, m.z - o.z))) > 6 },
  { k: 'run', key: 'Hold Shift to run. It uses up your breath', touch: 'Push your left thumb far up to run. It uses up your breath', done: (m, o, dt) => (o.ran += m.sprint ? dt : 0) > 1.2 },
  { k: 'low', key: 'Press C to crouch. Nobody hears you then', touch: 'Tap the arrow down to crouch. Nobody hears you then', done: m => m.low > 0.9 },
  { k: 'sight', key: 'Hold E: Demon Sight. The blue light is a trace', touch: 'Tap the eye: Demon Sight. The blue light is a trace', done: (m, o, dt) => (o.saw += m.sight > 0.9 ? dt : 0) > 0.8 },
  { k: 'blade', key: 'Press 3 for the knife. You run faster with it', touch: 'Tap the two arrows until you hold the knife. You run faster with it', done: m => m.slot === 2 },
  { k: 'kill', key: 'Put one of the dead to rest. 1 is the gun, the right button aims, R loads', touch: 'Put one of the dead to rest. The circle aims, the red button fires', done: m => m.kills > 0 },
  { k: 'trace', key: 'Go to the blue light and hold F to search the trace', touch: 'Go to the blue light and hold the button in the middle to search the trace', done: (m, o, dt, S) => S.found > 0 },
  { k: 'map', key: 'Press M for the map. The dark part is ruled out', touch: 'Tap the map. The dark part is ruled out', done: (m, o, dt, S, map) => map },
];
export const SEED = 7;
/** box: where it is written. over(): told a little after the last step. */
export function makeCoach({ box, sound, over }) {
  const text = box.querySelector('b'), at = box.querySelector('i'); let n = -1, o = null, good = 0, end = 0;
  const show = touch => { const s = STEPS[n]; text.textContent = s ? s[touch ? 'touch' : 'key'] : 'Well done. In a real hunt you search three traces, kill the demon, banish it and carry the bounty out'; at.textContent = s ? `${n + 1} / ${STEPS.length}` : ''; box.classList.toggle('good', !s); };
  return {
    get on() { return n >= 0; }, get step() { return STEPS[n]?.k || ''; },
    start(m, touch) { n = 0; good = end = 0; o = { yaw: m.yaw, x: m.x, z: m.z, turn: 0, way: 0, ran: 0, saw: 0 }; box.hidden = false; show(touch); },
    stop() { n = -1; box.hidden = true; },
    /** Once for every picture. In practice nobody dies: the bars fill again. */
    watch(m, S, dt, map, touch) {
      if (n < 0) return; if (m.alive && m.hp < 70) { m.bars = m.caps.map(v => v); m.bleed = 0; } if (n >= STEPS.length) { if ((end += dt) > 7) { this.stop(); over(); } return; }
      if (good > 0) { if ((good -= dt) <= 0) { n++; o.turn = o.way = o.ran = o.saw = 0; show(touch); } } else if (STEPS[n].done(m, o, dt, S, map)) { good = 0.7; box.classList.add('good'); sound.play('pick', { v: 0.45, rate: 1.2 }); } else show(touch); o.yaw = m.yaw; o.x = m.x; o.z = m.z;
    },
  };
}
