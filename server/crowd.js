// How many players have the game open, told to all of them as it changes. Every page keeps one line open; an open line that is quiet costs nothing.
const idOf = x => (/^[0-9a-f]{32}$/.test(x || '') ? x : ''); // a random number of the browser's own, kept only while the line is open
const QUIET = 50e3 /* pages say "ping" every 20 seconds: after this long without one, a line is dead */, GATHER = 300;

/** lines(): all open lines. beat(line): when it last said "ping", or 0. later(ms): calls again() after that time. */
export function hostCrowd({ now, lines, beat = l => l.beat || 0, later = () => {}, chat = null }) {
  let timer = 0, due = false; const here = () => lines().filter(l => l.who && !l.gone);
  function count() { const by = new Map(); for (const l of here()) by.set(l.who.id, by.get(l.who.id) || l.who.seeks); return { online: by.size, seeking: [...by.values()].filter(Boolean).length }; }
  /** What happens within a moment is told once. */
  function tell() { if (!timer) timer = setTimeout(() => { timer = 0; const m = JSON.stringify(count()); for (const l of here()) if (l.told !== m) { l.told = m; try { l.send(m); } catch { l.gone = true; } } watch(); }, GATHER); }
  /** Lines that broke without a word are looked for, but only while somebody else would see it. */
  function watch() { if (!due && here().length > 1) { due = true; later(30e3); } }
  return {
    count, async message(l, d) {
      if (typeof d !== 'string' || d.length > 1200) return; if (d === 'ping') { l.beat = now(); return; } let m = null; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return; if (chat && l.who && l.who.chat && !l.gone && (m.say !== undefined || m.call || m.report !== undefined)) return chat.message(l, m); const id = l.who ? l.who.id : idOf(m && m.id), seeks = !!m.seeks, talks = !!m.chat; if (!id || l.gone || l.who && l.who.seeks === seeks && !!l.who.chat === talks) return; const fresh = talks && !(l.who && l.who.chat);
      l.who = { id, seeks, ...(talks && { chat: 1 }), at: l.who ? l.who.at : now() }; if (l.keep) l.keep(l.who); tell(); if (fresh && chat) return chat.greet(l);
    },
    closed(l) { if (l.gone) return; l.gone = true; tell(); },
    again() { due = false; for (const l of here()) if (now() - Math.max(l.who.at, beat(l)) > QUIET) { l.gone = true; l.close(1001, 'quiet'); tell(); } watch(); },
  };
}
