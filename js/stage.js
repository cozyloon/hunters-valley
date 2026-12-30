// The renderer and the place: loading, quality, screen size, and getting the picture back if the graphics chip drops it.
import { THREE, U } from './gfx.js';
import { TIERS, ORDER, guess, governor } from './quality.js';
import { makeSurfaces } from './surfaces.js';
import { makeSky } from './sky.js';
import { makePlace } from './place.js';
import { makePost } from './post.js';

export async function makeStage(canvas, { want = 'auto', yard, space, progress = () => {}, onTier = () => {}, early = () => {} }) {
  const rest = () => new Promise(r => setTimeout(r, 0)), renderer = new THREE.WebGLRenderer({ canvas, antialias: want === 'low' || matchMedia('(pointer:coarse)').matches, powerPreference: 'high-performance', stencil: false });
  let auto = !TIERS[want], q = { ...TIERS[auto ? guess(renderer.getContext()) : want] }; const built = q; renderer.toneMapping = q.post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.045, 420); let lens = 62;
  progress(0.05); await rest(); let n = 0; const painted = makeSurfaces(q, Math.min(8, renderer.capabilities.getMaxAnisotropy()), () => progress(0.05 + ++n * 0.06)); early(scene, q); const T = await painted; U.uNoise.value = T.noise;
  const sky = makeSky(scene, renderer, q); renderer.toneMappingExposure = sky.exposure; progress(0.5); await rest(); const place = makePlace(scene, yard, space, T, q); { const s = performance.now(); while (place.around(1.2, 29, 60) && performance.now() - s < 9000) { progress(0.5 + 0.12 * Math.min(1, (performance.now() - s) / 4000)); await rest(); } } progress(0.62); await rest();
  let post = null; const need = () => { if (q.post && !post) { post = makePost(renderer, q); post.C.exposure.value = sky.exposure; } else if (post) post.setQuality(q); }; need();
  let W = 1, H = 1, px = 1; const info = { calls: 0, tris: 0 }, gov = governor(what => { if (what === 'scale') { size(); return true; } const i = ORDER.indexOf(q.name); if (i <= 0) return false; setTier(ORDER[i - 1]); onTier(q.name); return true; });
  let still = false, odd = false; function fov() { camera.fov = W > H || still ? lens : Math.min(92, lens * 1.25); camera.updateProjectionMatrix(); }
  function size() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); W = w; H = h; px = Math.min(devicePixelRatio || 1, q.pr, Math.sqrt(q.maxPx / (w * h))) * gov.scale; renderer.setPixelRatio(px); renderer.setSize(w, h, false); if (post) post.resize(w * px, h * px); camera.aspect = w / h; fov(); }
  function setTier(name) { const was = q; q = { ...TIERS[name] }; renderer.toneMapping = q.post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; if (was.shadow !== q.shadow) sky.setShadow(q); need(); if (was.post !== q.post) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); size(); }
  size(); sky.bake(); let lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; sky.restore(); size(); });
  return { renderer, scene, camera, place, sky, gov, info, built, get post() { return post; }, get q() { return q; }, get auto() { return auto; }, get lost() { return lost || renderer.getContext().isContextLost(); }, get size() { return [Math.round(W * px), Math.round(H * px)]; }, resize: size,
    zoom(v, s = false) { if (Math.abs(v - lens) > 0.01 || s !== still) { lens = v; still = s; camera.near = v < 24 ? 0.4 : 0.045; fov(); } },
    choose(name) { auto = !TIERS[name]; gov.set(1); gov.reset(); setTier(auto ? guess(renderer.getContext()) : name); },
    /** Build every shader before the first picture. If the chip lets go meanwhile, nothing would ever answer, so that ends the wait too. */
    async warm() { if (lost || renderer.getContext().isContextLost()) return; const gone = new Promise(r => canvas.addEventListener('webglcontextlost', r, { once: true })); renderer.setRenderTarget(q.post ? post.target : null); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await Promise.race([gone, Promise.all([p, q.post ? post.warm() : 0])]); },
    /** Gives the graphics chip a body before anybody sees it, or the game would stand still when it first comes into view. */
    async prime(g, m) { if (lost || renderer.getContext().isContextLost()) return; for (const t of [m.map, m.normalMap]) if (t) renderer.initTexture(t); const o = new THREE.SkinnedMesh(g, m), one = new THREE.Bone(); o.add(one); o.bind(new THREE.Skeleton([one])); o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(o.position, 1); if (o.morphTargetInfluences) o.morphTargetInfluences[0] = 0.5; renderer.setRenderTarget(q.post ? post.target : null); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(null); await Promise.race([p, new Promise(r => setTimeout(r, 6000))]); if (!lost) { o.castShadow = true; o.frustumCulled = false; o.position.y = -900; o.scale.setScalar(0.001); scene.add(o); renderer.shadowMap.needsUpdate = true; this.render(); scene.remove(o); } /* drawn once where nobody sees it */ o.skeleton.dispose(); },
    render() { if (lost) return; renderer.info.reset(); renderer.shadowMap.autoUpdate = q.name === 'high' || !!(odd = !odd); /* shadows every second picture is enough on weaker devices */ if (q.post) post.render(scene, camera); else { renderer.setRenderTarget(null); renderer.render(scene, camera); } info.calls = renderer.info.render.calls; info.tris = renderer.info.render.triangles; } };
}
