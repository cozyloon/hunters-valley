// Runs the heavy making of patterns, bodies and sounds away from the main thread.
import { jobs } from './jobs.js';
onmessage = ({ data: [id, name, args] }) => { try { const r = jobs[name](...args), move = r.buffer ? [r.buffer] : Object.values(r).filter(v => v.buffer).map(v => v.buffer); postMessage([id, r], move); } catch (e) { postMessage([id, null, String(e.stack || e)]); } };
