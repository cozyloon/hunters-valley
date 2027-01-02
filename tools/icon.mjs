// The former icon, the wooden mask. Since 2027-01-02 the icons show Mahasohona: tools/icon.py. Running this brings the mask back.
// Makes the browser icons from art/icon/icon.svg. Run: node tools/icon.mjs <playwright-core index.mjs>
import { readFile, writeFile } from 'node:fs/promises'; import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.argv[2])), root = new URL('../', import.meta.url), svg = await readFile(new URL('art/icon/icon.svg', root), 'utf8'), b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage();
/** full: to the very corners, for systems that cut the shape themselves. */
const draw = async (n, full) => { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${full ? svg.replace('rx="13"', '') : svg}`); return p.screenshot({ omitBackground: true }); };
for (const [name, n, full] of [['apple', 180, true], ['192', 192], ['512', 512]]) await writeFile(new URL(`art/icon/${name}.png`, root), await draw(n, full));
const L = []; for (const n of [16, 32, 48]) L.push([n, await draw(n)]); await b.close();
const h = Buffer.alloc(6 + 16 * L.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(L.length, 4); let at = h.length; L.forEach(([n, d], i) => { const o = 6 + 16 * i; h[o] = h[o + 1] = n; h.writeUInt16LE(1, o + 4); h.writeUInt16LE(32, o + 6); h.writeUInt32LE(d.length, o + 8); h.writeUInt32LE(at, o + 12); at += d.length; });
await writeFile(new URL('favicon.ico', root), Buffer.concat([h, ...L.map(q => q[1])]));
