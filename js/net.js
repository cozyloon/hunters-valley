// The two lines to the server: the gate, where teams meet and a hunt is found, and the hunt itself.
import { SERVER } from './config.js';
import { VERSION } from './rules/wire.js';
const to = p => (SERVER || location.origin).replace(/^http/, 'ws') + p;
/** who(): { name, who, load, key }. on: { team(m), pool(n), found({ room, token }), bye(why), voice(d) }. The line is opened only when it is needed. */
export function makeGate({ who, on }) {
  let ws = null, calm = 0, tries = 0, again = 0, want = null, team = null; const say = m => { if (ws && ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };
  function stop() { clearInterval(calm); clearTimeout(again); const w = ws; ws = null; team = null; if (w) { w.onclose = null; w.close(); } }
  function open(o) {
    stop(); want = o; let w; try { w = ws = new WebSocket(to('/api/gate')); } catch { on.bye('line'); return; } const slow = setTimeout(() => w.close(), 9000);
    w.onopen = () => { clearTimeout(slow); const { ready, ...h } = o; say({ t: 'hi', v: VERSION, ...who(), ...h }); if (ready) say({ t: 'ready', on: 1 }); calm = setInterval(() => say('ping'), 25e3); };
    w.onmessage = e => { if (w !== ws || e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'team') { tries = 0; team = m; on.team(m); } else if (m.t === 'pool') on.pool(m.n); else if (m.t === 'nobody') on.nobody(); else if (m.t === 'voice') on.voice(m.d); else if (m.t === 'found') { stop(); on.found(m); } else if (m.t === 'bye') { stop(); on.bye(m.why); } };
    w.onclose = () => { clearTimeout(slow); if (w !== ws) return; clearInterval(calm); ws = null; const t = team; if (++tries > 4) { team = null; on.bye('line'); return; } again = setTimeout(() => open({ ...want, ...(t && { mode: t.mode, side: t.side, team: t.pub ? t.home : t.code, mine: 1, ready: !!t.pub || t.seek >= 0 && t.mates.length < 2 }) }), 700 * tries); };
  }
  return { open, stop() { tries = 0; stop(); }, get on() { return !!ws; }, get team() { return team; }, set: (mode, side) => say({ t: 'set', mode, side }), load: () => say({ t: 'load', ...who() }), ready: v => say({ t: 'ready', on: v ? 1 : 0 }), out: () => say({ t: 'out' }), voice: d => say({ t: 'voice', d }) };
}
/** The line of one hunt. It comes back by itself for a minute. on: { text(m), up(), down(), dead(why) }. */
export function makeLine({ room, token, on }) {
  let ws = null, since = 0, over = false, calm = 0, again = 0, trips = []; /* how long the last few messages took there and back, in ms */ const ask = () => say({ t: 'ping', c: Math.round(performance.now()) }), say = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  function open() { let w; try { w = ws = new WebSocket(to('/api/hunt/' + room)); } catch { over = true; on.dead('line'); return; } w.binaryType = 'arraybuffer'; const slow = setTimeout(() => w.close(), 8000); w.onopen = () => { clearTimeout(slow); since = 0; say({ t: 'hi', v: VERSION, token }); on.up(); trips = []; ask(); calm = setInterval(ask, 2000); };
    w.onmessage = e => { if (w !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'bye') { over = true; on.dead(m.why); } else if (m.t === 'pong') { trips.push(performance.now() - m.c); if (trips.length > 3) trips.shift(); } else on.text(m); };
    w.onclose = () => { clearTimeout(slow); clearInterval(calm); if (w !== ws || over) return; ws = null; since ||= performance.now(); on.down(); if (performance.now() - since > 60e3) { over = true; on.dead('line'); return; } again = setTimeout(open, 1200); }; }
  open(); return { say, send: b => { if (ws && ws.readyState === 1) ws.send(b); }, get up() { return !!ws && ws.readyState === 1; }, /** The middle one of the last three, or -1. */ get ping() { return trips.length && this.up ? Math.max(1, Math.round([...trips].sort((a, b) => a - b)[trips.length >> 1])) : -1; }, close() { over = true; clearTimeout(again); clearInterval(calm); if (ws) ws.close(); ws = null; } };
}
