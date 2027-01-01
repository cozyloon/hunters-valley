// The loading film (art/load.mp4), made with the game itself: node tools/film/film.mjs <folder> <shot 1-6> [times in seconds, or all]
// Needs playwright-core, Chrome, and the game at http://127.0.0.1:8120 (npm run plain). What happens in each shot is in shots.js. Then:
// ffmpeg -framerate 24 -pattern_type glob -i '<folder>/*.jpg' -vf "scale=1280:720:flags=lanczos,eq=contrast=1.14:brightness=-0.022,hqdn3d=1.2:1.2:4:4,format=yuv420p" -c:v libx264 -preset veryslow -crf 30.5 -movflags +faststart art/load.mp4
// The order of the shots is 1 2 5 3 6 4 (rename the pictures, or give ffmpeg a list). art/load.webp is the first picture.
import fs from 'node:fs'; import { chromium } from 'playwright-core'; setTimeout(()=>{console.log('TIME UP');process.exit(1)},115000).unref();
const [,,out,shot,times='all']=process.argv; fs.mkdirSync(out,{recursive:true}); const SRC=fs.readFileSync(new URL('./shots.js',import.meta.url),'utf8');
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--mute-audio']}),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,700)));
let n=0;await p.exposeFunction('keep',(name,d)=>{fs.writeFileSync(`${out}/${name}.jpg`,Buffer.from(d,'base64'));n++});
await p.goto('http://127.0.0.1:8120/?sky=film&q=high&seed=3&boss=mahasohona');await p.waitForFunction(()=>window.sd&&document.body.dataset.screen==='title',null,{timeout:60000});await p.waitForFunction(()=>sd.weight,null,{timeout:30000});
console.log(await p.evaluate(async([src,shot,times])=>{const f=new Function('shot','times','return (async()=>{'+src+'})()');return await f(+shot,times)},[SRC,shot,times]),n);process.exit(0)
