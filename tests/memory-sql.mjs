// The same small database interface that Cloudflare gives, in memory.
import { DatabaseSync } from 'node:sqlite';
export function memorySql() { const d = new DatabaseSync(':memory:'); return { exec(q, ...v) { const s = d.prepare(q); if (/^\s*SELECT/i.test(q)) { const r = s.all(...v); return { toArray: () => r }; } s.run(...v); return { toArray: () => [] }; } }; }
