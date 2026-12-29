// The game's own server on Cloudflare. The game's files are served by Cloudflare without running this.
import { DurableObject } from 'cloudflare:workers';
import { makeGoogle } from './google.js';
import { makeAccounts, answer, PATHS } from './accounts.js';
import { hostCrowd } from './crowd.js';
import { GOOGLE } from '../js/config.js';

const now = () => Date.now(), google = makeGoogle({ client: GOOGLE, now });
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname; if (path === '/api/up') return Response.json({ ok: true }); if (path === '/api/here') return req.headers.get('Upgrade') === 'websocket' ? env.CROWD.get(env.CROWD.idFromName('all')).fetch(req) : new Response('Not found', { status: 404 }); if (!PATHS.includes(path) || req.method !== 'POST') return new Response('Not found', { status: 404 });
    if (+(req.headers.get('content-length') || 0) > 8000) return new Response('Too much', { status: 413 }); return Response.json(await answer(path, await req.text(), env.ACCOUNTS.get(env.ACCOUNTS.idFromName('all')), google));
  },
};
/** One object that keeps every account. */
export class Accounts extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.a = makeAccounts({ sql: ctx.storage.sql, now, bytes: n => crypto.getRandomValues(new Uint8Array(n)) }); }
  signin(g, n, r) { return this.a.signin(g, n, r); }
  signout(k) { return this.a.signout(k); }
  me(k) { return this.a.me(k); }
  name(k, n) { return this.a.name(k, n); }
  hunt(k, h) { return this.a.hunt(k, h); }
  forget(k) { return this.a.forget(k); }
}

/** Everybody who has the game open, for the number in the menu. The lines are "hibernatable": while nothing changes, they cost nothing. */
const known = new WeakMap(), line = ws => { let l = known.get(ws); if (!l) { const a = ws.deserializeAttachment() || {}; l = { ws, who: a.who, send: d => ws.send(d), close: (c, w) => { try { ws.close(c, w); } catch { /* already closed */ } }, keep: who => ws.serializeAttachment({ who }) }; known.set(ws, l); } return l; };
export class Crowd extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); this.host = hostCrowd({ now, lines: () => ctx.getWebSockets().map(line), beat: l => +(ctx.getWebSocketAutoResponseTimestamp(l.ws) || 0), later: ms => { ctx.storage.setAlarm(Date.now() + ms); } }); }
  fetch() { const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a }); }
  webSocketMessage(ws, d) { return this.host.message(line(ws), d); }
  webSocketClose(ws) { this.host.closed(line(ws)); }
  webSocketError(ws) { this.host.closed(line(ws)); }
  alarm() { this.host.again(); }
}
