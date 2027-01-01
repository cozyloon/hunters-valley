// The game's own server on Cloudflare. The game's files are served by Cloudflare without running this.
import { DurableObject } from 'cloudflare:workers';
import { makeGoogle } from './google.js';
import { makeAccounts, answer, PATHS } from './accounts.js';
import { hostCrowd } from './crowd.js';
import { hostChat } from './chat.js';
import { GOOGLE } from '../js/config.js';
import { hostGate } from './gate.js';
import { makeRoom, TICK } from './room.js';
import { near } from './near.js';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt } from '../js/rules/hunt.js';
import { ROUNDS } from '../js/rules/weather.js';
import D from '../data/hunt.json';
import P from '../data/shop.json';

const now = () => Date.now(), google = makeGoogle({ client: GOOGLE, now });
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname; if (path === '/api/up') return Response.json({ ok: true }); if (env.CALM) try { if (!(await env.CALM.limit({ key: req.headers.get('CF-Connecting-IP') || '' })).success) return new Response('Too many', { status: 429 }); } catch { /* the counter is only a help */ } if (path === '/api/gate' || /^\/api\/hunt\/[2-9A-Z]{10}$/.test(path)) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('Not found', { status: 404 }); const room = path.slice(10); if (room) return env.HUNT.get(env.HUNT.idFromName(room)).fetch(req); const q = new Request(req); q.headers.set('x-near', near(req.cf)); return env.GATE.get(env.GATE.idFromName('all')).fetch(q); } if (path === '/api/here') return req.headers.get('Upgrade') === 'websocket' ? env.CROWD.get(env.CROWD.idFromName('all')).fetch(req) : new Response('Not found', { status: 404 }); if (!PATHS.includes(path) || req.method !== 'POST') return new Response('Not found', { status: 404 });
    if (+(req.headers.get('content-length') || 0) > 16000) return new Response('Too much', { status: 413 }); return Response.json(await answer(path, await req.text(), env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all')), google));
  },
};
/** One object that keeps every account. */
export class Accounts extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.a = makeAccounts({ sql: ctx.storage.sql, now, bytes: n => crypto.getRandomValues(new Uint8Array(n)), P }); }
  purse(k, s, d, b) { return this.a.purse(k, s, d, b); }
  settle(id, r) { return this.a.settle(id, r); }
  entry(k, i) { return this.a.entry(k, i); }
  signin(g, n, r) { return this.a.signin(g, n, r); }
  signout(k) { return this.a.signout(k); }
  me(k) { return this.a.me(k); }
  rename(k, n) { return this.a.rename(k, n); }
  hunt(k, h) { return this.a.hunt(k, h); }
  called(k) { return this.a.called(k); }
  async forget(k) { const h = await this.a.called(k), r = await this.a.forget(k); if (h && r.ok) try { await this.env.CROWD.get(this.env.CROWD.idFromName('all')).erase(h.id); } catch { /* the chat forgets by itself within a day */ } return r; }
}

/** Everybody who has the game open, for the number in the menu. The lines are "hibernatable": while nothing changes, they cost nothing. */
const known = new WeakMap(), line = ws => { let l = known.get(ws); if (!l) { const a = ws.deserializeAttachment() || {}; l = { ws, who: a.who, send: d => ws.send(d), close: (c, w) => { try { ws.close(c, w); } catch { /* already closed */ } }, keep: who => ws.serializeAttachment({ who }) }; known.set(ws, l); } return l; };
export class Crowd extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); const book = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all'));
    this.chat = hostChat({ now, lines: () => ctx.getWebSockets().map(line).filter(l => l.who && l.who.chat && !l.gone), acct: k => book.called(k), mark: async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), b => b.toString(16).padStart(2, '0')).join(''), load: () => ctx.storage.get('chat'), store: s => ctx.storage.put('chat', s) });
    this.host = hostCrowd({ now, chat: this.chat, lines: () => ctx.getWebSockets().map(line), beat: l => +(ctx.getWebSocketAutoResponseTimestamp(l.ws) || 0), later: ms => { ctx.storage.setAlarm(Date.now() + ms); } });
  }
  erase(id) { return this.chat.erase(id); }
  fetch() { const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a }); }
  webSocketMessage(ws, d) { return this.host.message(line(ws), d); }
  webSocketClose(ws) { this.host.closed(line(ws)); }
  webSocketError(ws) { this.host.closed(line(ws)); }
  alarm() { this.host.again(); }
}

/** Teams and the search. Its lines are hibernatable too: waiting costs nothing. */
const guests = new WeakMap(), guest = (ws, ctx) => { let l = guests.get(ws); if (!l) { l = { ws, near: ctx.getTags(ws)[0] || '', who: ws.deserializeAttachment() || null, send: d => ws.send(d), close: (c, w) => { try { ws.close(c, w); } catch { /* already closed */ } }, keep: who => ws.serializeAttachment(who) }; guests.set(ws, l); } return l; };
export class Gate extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); const book = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all')); this.host = hostGate({ now, P, bytes: n => crypto.getRandomValues(new Uint8Array(n)), lines: () => ctx.getWebSockets().map(ws => guest(ws, ctx)), beat: l => +(ctx.getWebSocketAutoResponseTimestamp(l.ws) || 0), later: ms => { ctx.storage.setAlarm(Date.now() + ms); }, acct: (k, i) => book.entry(k, i), turn: async (k, n) => (n === undefined ? await ctx.storage.get('sky:' + k) || 0 : ctx.storage.put('sky:' + k, n % ROUNDS)), open: (c, spec, at) => env.HUNT.get(env.HUNT.idFromName(c), at ? { locationHint: at } : {}).open(spec) /* the first call decides where the hunt runs, for good */ }); }
  fetch(req) { const [a, b] = Object.values(new WebSocketPair()), at = req.headers.get('x-near'); this.ctx.acceptWebSocket(b, at ? [at] : []); return new Response(null, { status: 101, webSocket: a }); }
  webSocketMessage(ws, d) { return this.host.message(guest(ws, this.ctx), d); }
  webSocketClose(ws) { return this.host.closed(guest(ws, this.ctx)); }
  webSocketError(ws) { return this.host.closed(guest(ws, this.ctx)); }
  alarm() { return this.host.again(); }
}

/** One hunt. It lives only while it is played: nothing is stored, and if the server has to restart, nobody loses anything. */
let land = null; const valley = () => { if (!land) { const yard = makeValley(); land = { yard, space: makeSpace(yard) }; } return land; };
export class Hunt extends DurableObject {
  lines = []; room = null; timer = 0; sent = 0; got = 0;
  open(spec) { if (this.room) return false; const { yard, space } = valley(), book = this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName('all')); this.lines = spec.seats.map(() => null); this.room = makeRoom({ spec, D, P, yard, now, hunt: s => makeHunt({ yard, space, D, seed: s.seed, mode: s.mode }), on: { send: (i, m) => { const w = this.lines[i]; if (w) try { const d = JSON.stringify(m); this.sent += d.length; w.send(d); } catch { /* it has just closed */ } }, shut: (i, why) => { const w = this.lines[i]; this.lines[i] = null; if (w) try { w.close(1000, why); } catch { /* already closed */ } }, pay: (i, r) => (r.acct ? book.settle(r.acct, r) : null) } }); this.timer = setInterval(() => this.beat(), TICK); return true; }
  beat() { const r = this.room; try { r.tick(); } catch (e) { console.log('hunt', String(e && e.stack || e)); this.end('server'); return; } if (r.dead) this.end('over'); }
  end(why) { clearInterval(this.timer); console.log(JSON.stringify({ hunt: why, seconds: Math.round(this.room ? this.room.seconds : 0), players: this.lines.length, messages: this.got, kilobytes: Math.round(this.sent / 1024) })); for (const w of this.lines) if (w) try { if (why === 'server') w.send(JSON.stringify({ t: 'bye', why })); w.close(1000, why); } catch { /* already closed */ } this.room = null; this.lines = []; }
  fetch() {
    const [a, b] = Object.values(new WebSocketPair()); b.accept(); b.binaryType = 'arraybuffer'; /* otherwise the keys arrive as a Blob */ let seat = -1, from = 0, n = 0; const R = () => this.room;
    b.addEventListener('message', e => {
      this.got++; const t = now(); if (t - from > 1000) { from = t; n = 0; } if (++n > 60) { b.close(1008, 'flood'); return; } if (!R()) { b.send(JSON.stringify({ t: 'bye', why: 'none' })); b.close(1000, 'none'); return; }
      if (typeof e.data !== 'string') { if (seat >= 0 && this.lines[seat] === b && e.data.byteLength < 600) R().input(seat, e.data); return; } if (e.data.length > 6000) return; let m = null; try { m = JSON.parse(e.data); } catch { return; } if (!m) return;
      if (seat < 0) { if (m.t !== 'hi') return; const s = R().join(m); if (typeof s !== 'number') { b.send(JSON.stringify({ t: 'bye', why: s })); b.close(1000, s); return; } seat = s; this.lines[s] = b; R().greet(s); } else if (this.lines[seat] === b) R().text(seat, m);
    });
    const gone = () => { if (seat >= 0 && this.lines[seat] === b) { this.lines[seat] = null; if (R()) R().drop(seat); } seat = -2; }; b.addEventListener('close', gone); b.addEventListener('error', gone); return new Response(null, { status: 101, webSocket: a });
  }
}
