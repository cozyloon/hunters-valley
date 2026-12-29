// Shares the heavy work of loading between the processor's cores. Where workers are not allowed it is done here instead.
import { THREE } from './gfx.js';
import { jobs } from './jobs.js';

const size = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), queue = [], going = new Map(); let pool = null, broken = false, id = 0;
const here = j => { going.delete(j.id); setTimeout(() => { try { j.ok(jobs[j.name](...j.args)); } catch (e) { j.no(e); } }, 0); };
function start() { pool = []; for (let i = 0; i < size; i++) { let w; try { w = new Worker(new URL('./forge-worker.js', import.meta.url), { type: 'module' }); } catch { broken = true; break; } w.onmessage = ({ data: [n, r, err] }) => { const j = going.get(n); w.job = null; if (j) { going.delete(n); err ? here(j) : j.ok(r); } next(); }; w.onerror = () => { broken = true; if (w.job) { const j = w.job; w.job = null; here(j); } next(); }; pool.push(w); } }
function next() { if (broken) { while (queue.length) here(queue.shift()); return; } for (const w of pool) if (!w.job && queue.length) { const j = w.job = queue.shift(); going.set(j.id, j); w.postMessage([j.id, j.name, j.args]); } }
export const forge = (name, ...args) => new Promise((ok, no) => { if (!pool) start(); queue.push({ id: id++, name, args, ok, no }); next(); });
export function endForge() { for (const w of pool || []) w.terminate(); pool = null; }

/** Puts made arrays into a geometry that is already in use. */
export function fill(g, r) { const f = (n, a, k) => a && g.setAttribute(n, new THREE.BufferAttribute(a, k)); f('position', r.P, 3); f('normal', r.N, 3); f('color', r.C, 3); f('aM', r.S, 1); f('skinIndex', r.SI, 4); f('skinWeight', r.SW, 4); g.setIndex(new THREE.BufferAttribute(r.I, 1)); return g; }
