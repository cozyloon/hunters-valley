// Makes the story lines once, as files. Run it yourself, with your own key; the game never calls ElevenLabs.
//   ELEVENLABS_KEY=… VOICE=<voice id> MODEL=<model id> LANG_=si node tools/speak.mjs [riri.start …]
// With no names it lists what is missing and makes nothing. "all" makes every missing line.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
const at = new URL('../data/story.json', import.meta.url), out = new URL('../art/sound/say/', import.meta.url);
const story = JSON.parse(await readFile(at, 'utf8')), { ELEVENLABS_KEY: key, VOICE: voice, MODEL: model, LANG_: lang = 'si' } = process.env;
const lines = Object.entries(story).filter(([k]) => k !== 'voiced').flatMap(([k, o]) => Object.entries(o).map(([n, t]) => [`${k}.${n}`, t[lang]]));
const there = n => access(new URL(`${n}.mp3`, out)).then(() => true, () => false), want = process.argv.slice(2);
if (!want.length) { let sum = 0; for (const [n, t] of lines) if (!await there(n)) { sum += t.length; console.log(n, t); } console.log(sum, 'letters to pay for'); process.exit(0); }
if (!key || !voice || !model) { console.error('ELEVENLABS_KEY, VOICE and MODEL are needed'); process.exit(1); }
await mkdir(out, { recursive: true });
for (const [n, text] of lines) {
  if (!(want.includes(n) || want.includes('all') && !await there(n))) continue;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: model }) });
  if (!r.ok) { console.error(n, r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  await writeFile(new URL(`${n}.mp3`, out), Buffer.from(await r.arrayBuffer()));
  if (!story.voiced.includes(n)) story.voiced.push(n);
  await writeFile(at, JSON.stringify(story, null, 1) + '\n'); console.log('made', n);
}
