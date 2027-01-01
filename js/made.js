// Keeps what loading has made (bodies, patterns, sounds) in this browser, so that the next visit starts much sooner. If the browser refuses, it is simply made again.
/** Raise this whenever a file named in tests/made.test.mjs changes, or players would keep seeing the old shapes. */
export const MADE = 4;
let base = null;
const open = () => base ||= new Promise(ok => {
  const no = setTimeout(() => ok(null), 2500), end = v => { clearTimeout(no); ok(v); };
  try {
    const r = indexedDB.open('sohon-made', MADE); r.onupgradeneeded = () => { const d = r.result; for (const n of [...d.objectStoreNames]) d.deleteObjectStore(n); d.createObjectStore('made'); };
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); base = Promise.resolve(null); }; end(d); }; r.onerror = r.onblocked = () => end(null);
  } catch { end(null); }
});
export async function kept(k) { const d = await open(); if (!d) return null; return new Promise(ok => { try { const r = d.transaction('made').objectStore('made').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch { ok(null); } }); }
/** Is done when it is really written. */
export async function keep(k, v) { const d = await open(); if (d) await new Promise(ok => { try { const t = d.transaction('made', 'readwrite'); t.oncomplete = t.onerror = t.onabort = ok; t.objectStore('made').put(v, k); } catch { ok(); /* no room left */ } }); }
