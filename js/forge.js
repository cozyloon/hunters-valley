// Shares the heavy work of loading between the processor's cores. Where workers are not allowed it is done here instead.
import { THREE } from './gfx.js';
import { jobs } from './jobs.js';

const size = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), queue = [], late = [], going = new Map(); let pool = null, broken = false, id = 0;
const here = j => { going.delete(j.id); setTimeout(() => { try { j.ok(jobs[j.name](...j.args)); } catch (e) { j.no(e); } }, 0); };
function start() { pool = []; for (let i = 0; i < size; i++) { let w; try { w = new Worker(new URL('./forge-worker.js', import.meta.url), { type: 'module' }); } catch { broken = true; break; } w.onmessage = ({ data: [n, r, err] }) => { if (n === 'stored') return; const j = going.get(n); w.job = null; if (j) { going.delete(n); err || !r ? here(j) : j.ok(r); } next(); }; w.onerror = () => { broken = true; if (w.job) { const j = w.job; w.job = null; here(j); } next(); }; pool.push(w); } }
function next() { if (broken) { while (queue.length || late.length) here(queue.shift() || late.shift()); return; } for (const w of pool) if (!w.job && (queue.length || late.length)) { const j = w.job = queue.shift() || late.shift(); going.set(j.id, j); w.postMessage([j.id, j.name, j.args]); } }
const ask = L => (name, ...args) => new Promise((ok, no) => { if (!pool) start(); L.push({ id: id++, name, args, ok, no }); next(); });
/** later: what the menu can do without waits behind everything else. */
export const forge = ask(queue), later = ask(late);
/** The menu is there: what it needed is written down now, so that even a short first visit helps the next one. */
export function saveForge() { for (const w of pool || []) w.postMessage(['store']); }
/** Loading is over: the workers write down what they have made, and go. */
export function endForge() { for (const w of pool || []) { w.onmessage = ({ data: [k] }) => { if (k === 'stored') w.terminate(); }; w.onerror = () => w.terminate(); w.postMessage(['store']); setTimeout(() => w.terminate(), 60000); } pool = null; }

/** Puts made arrays into a geometry that is already in use. */
export function fill(g, r) { const f = (n, a, k) => a && g.setAttribute(n, new THREE.BufferAttribute(a, k)); f('position', r.P, 3); f('normal', r.N, 3); f('color', r.C, 3); f('aM', r.S, 1); f('skinIndex', r.SI, 4); f('skinWeight', r.SW, 4); g.setIndex(new THREE.BufferAttribute(r.I, 1)); return g; }
