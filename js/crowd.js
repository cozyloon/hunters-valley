// How many hunters have the game open right now. One quiet line to the server, opened again when it breaks.
import { SERVER } from './config.js';
const K = 'sohon.line', id = (() => { const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); try { let v = localStorage.getItem(K); if (!/^[0-9a-f]{32}$/.test(v || '')) localStorage.setItem(K, v = fresh()); return v; } catch { return fresh(); } })();
/** on(count) with { online, seeking }, or null while there is no line. */
/** chat: () => whether this page wants the chat. other(m): what the server says about it. */
export function makeCrowd(on, chat = () => false, other = () => {}) {
  let ws = null, calm = 0, again = 0, wait = 2e3, tries = 0; const say = m => { if (!ws || ws.readyState !== 1) return false; ws.send(typeof m === 'string' ? m : JSON.stringify(m)); return true; };
  function stop() { clearInterval(calm); clearTimeout(again); const w = ws; ws = null; if (w) w.close(); }
  function start() {
    stop(); if (document.hidden) return; let w; try { w = ws = new WebSocket((SERVER || location.origin).replace(/^http/, 'ws') + '/api/here'); } catch { return; } w.onopen = () => { wait = 2e3; tries = 0; say({ id, chat: chat() ? 1 : 0 }); calm = setInterval(() => say('ping'), 20e3); }; w.onmessage = e => { if (w === ws) { let m = null; try { m = JSON.parse(e.data); } catch { return; /* "pong" */ } if (m.online !== undefined) on(m); else other(m); } };
    w.onclose = () => { if (w !== ws) return; clearInterval(calm); ws = null; on(null); if (++tries > 8) return; again = setTimeout(start, wait * (0.7 + Math.random() * 0.6)); wait = Math.min(60e3, wait * 2); };
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(again); again = setTimeout(() => { if (document.hidden) { stop(); on(null); } }, 60e3); } else if (!ws) { tries = 0; start(); } }); addEventListener('online', () => { if (!ws) { tries = 0; start(); } }); return { start, stop, say, /** The chat was switched on or off in the settings. */ again() { say({ id, chat: chat() ? 1 : 0 }); } };
}
