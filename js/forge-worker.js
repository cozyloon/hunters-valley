// Runs the heavy making of patterns, bodies and sounds away from the main thread. What has been made once is kept (made.js), but only after loading: writing it down meanwhile cost the first visit some seconds.
import { jobs } from './jobs.js';
import { kept, keep } from './made.js';
const held = [];
onmessage = async ({ data: [id, name, args] }) => { if (id === 'store') { while (held.length) await keep(...held.pop()); postMessage(['stored']); return; } try { const k = name + JSON.stringify(args); let r = await kept(k); if (!r) { r = jobs[name](...args); held.push([k, r]); postMessage([id, r]); return; } const move = r.buffer ? [r.buffer] : Object.values(r).filter(v => v.buffer).map(v => v.buffer); postMessage([id, r], move); } catch (e) { postMessage([id, null, String(e.stack || e)]); } };
