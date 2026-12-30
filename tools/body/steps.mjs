// Makes js/steps.js from the recorded Rocketbox movements. node tools/body/steps.mjs <folder with m_walk_neutral_01.max.fbx and m_run_neutral_01.max.fbx> js/steps.js
import fs from 'node:fs';
globalThis.window ??= globalThis; globalThis.self ??= globalThis; globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
const THREE = await import('three'); const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js'); const D=process.argv[2],V=()=>new THREE.Vector3(),out={};
for(const [k,f] of [['walk','m_walk_neutral_01'],['run','m_run_neutral_01']]){
 const b=fs.readFileSync(`${D}/${f}.max.fbx`),o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''),c=o.animations[0],mx=new THREE.AnimationMixer(o);mx.clipAction(c).play();const B={};o.traverse(x=>B[x.name.replace('Bip01_','')]=x);const N=32,R=[];
 const get=n=>B[n].getWorldPosition(V()).multiplyScalar(.01),dirOf=(a,b)=>get(b).sub(get(a));
 for(let i=0;i<=N;i++){mx.setTime(Math.min(c.duration-1e-4,c.duration*i/N));o.updateMatrixWorld(true);const h=get('Pelvis'),w=dirOf('R_Thigh','L_Thigh').normalize(),up=dirOf('Spine','Neck').normalize(),sh=dirOf('R_UpperArm','L_UpperArm').normalize();const r={hip:h.toArray(),hy:Math.atan2(-w.z,w.x),hr:Math.asin(w.y),lean:Math.atan2(up.z,up.y),sy:Math.atan2(-sh.z,sh.x),sr:Math.asin(sh.y)};
  for(const s of ['L','R']){const a=get(s+'_Foot'),t=get(s+'_Toe0').sub(a),kn=get(s+'_Calf');r[s]=[a.x-h.x,a.y,a.z-h.z,Math.atan2(-t.y,t.z),kn.z-h.z]}R.push(r)}
 // how fast the ground passes under the standing foot
 let sp=[];for(let i=0;i<N;i++)for(const s of ['L','R'])if(R[i][s][1]<Math.min(...R.map(q=>q[s][1]))+.025&&R[i+1][s][1]<Math.min(...R.map(q=>q[s][1]))+.025)sp.push(-(R[i+1][s][2]-R[i][s][2])/(c.duration/N));sp.sort((a,b)=>a-b);const v=sp[sp.length>>1];
 const root=[R[0].hip,R[N].hip];console.log(k,'sec',c.duration.toFixed(2),'root moves',root[1].map((x,i)=>(x-root[0][i]).toFixed(2)).join(),'ground speed',v.toFixed(2),'cycle',(v*c.duration).toFixed(2));
 console.log(R.filter((_,i)=>i%4===0).map(r=>[r.hip[1],r.hy,r.hr,r.lean,r.sy,...r.L,...r.R].map(x=>x.toFixed(2)).join(' ')).join('\n'));
 out[k]={sec:c.duration,cycle:v*c.duration,R};}


{ const r=x=>+x.toFixed(3),o={};
for(const [k,off] of [['walk',.63],['run',.75]]){const R=out[k].R.slice(0,32),mean=f=>R.reduce((a,q)=>a+f(q),0)/32,low=Math.min(...R.flatMap(q=>[q.L[1],q.R[1]])),mh=mean(q=>q.hip[1]),ml=mean(q=>q.lean),mz=mean(q=>(q.L[2]+q.R[2])/2);
 const at=(i,f)=>{const t=((i/32-.25+off)%1+1)%1*32,a=Math.floor(t)%32,u=t-Math.floor(t);return f(R[a])*(1-u)+f(R[(a+1)%32])*u};
 o[k]={cycle:r(out[k].cycle),T:Array.from({length:32},(_,i)=>[at(i,q=>q.hip[1]-mh),at(i,q=>q.hy),at(i,q=>q.hr-mean(q=>q.hr)),at(i,q=>q.sy-mean(q=>q.sy)),at(i,q=>q.lean-ml),...['L','R'].flatMap(s=>[at(i,q=>q[s][2]-mz),at(i,q=>q[s][1]-low),at(i,q=>q[s][3]-.65),at(i,q=>q[s][0])])].map(r))}}
for(const k in o){const T=o[k].T,c=o[k].cycle/32;for(const q of [5,9]){const on=T.map(r=>r[q+1]<.035),z=T.map(r=>r[q]);let s=0;while(!(on[s]&&!on[(s+31)%32]))s++;let n=0;while(on[(s+n)%32])n++;let m=0;for(let i=0;i<n;i++)m+=z[(s+i)%32]/n;const line=i=>m-(i-(n-1)/2)*c,d0=line(0)-z[s],d1=line(n-1)-z[(s+n-1)%32];for(let i=0;i<32;i++){const j=(s+i)%32;if(i<n)T[j][q]=r(line(i));else{const u=(i-n+1)/(32-n+1),e=u*u*(3-2*u);T[j][q]=r(z[j]+d1*(1-e)+d0*e)}}console.log(k,q,'stands',n,'of 32, moved by at most',Math.max(Math.abs(d0),Math.abs(d1)).toFixed(3))}}
fs.writeFileSync(process.argv[3],'// Recorded steps, from Microsoft Rocketbox (MIT). Each row: hips up, turn, roll, shoulders turn, lean; then for each foot: forward, up, tilt, side.\nexport const STEPS = '+JSON.stringify(o)+';\n');
 }
