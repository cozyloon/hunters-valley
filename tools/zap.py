# Usage: python -I tools/zap.py <thunder_01.ogg of rubberduck's 100 CC0 SFX #2> art/sound/rec
# Small electric crackles, cut from the crack of recorded thunder: faster, only the high part, in short uneven bursts.
import subprocess,sys,numpy as np
src,out=sys.argv[1:3];R=32000;rng=np.random.default_rng(8)
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def fast(a,r): return np.interp(np.arange(0,len(a)-1,r),np.arange(len(a)),a)
def band(a,lo,hi):
    S=np.fft.rfft(a);f=np.fft.rfftfreq(len(a),1/R);return np.fft.irfft(S/np.sqrt(1+(f/hi)**8)/np.sqrt(1+(lo/np.maximum(f,1))**6),len(a))
b=band(fast(a,3.1),700,7500);loud=np.convolve(b*b,np.ones(800)/800,'same');b=b/np.sqrt(loud+loud.max()*1e-4);b=np.clip(b/3,-1.2,1.2)
for k in range(4):
    n=int(R*rng.uniform(.34,.52));d=np.zeros(n);t=0.004
    while t<n/R-.05:
        w=int(R*rng.uniform(.004,.026));i=int(t*R);s=int(rng.integers(0,len(b)-w));e=np.exp(-np.arange(w)/(w*.32));m=min(w,n-i);d[i:i+m]+=(b[s:s+w]*e*rng.uniform(.25,1)*np.exp(-t*3.2))[:m];t+=rng.exponential(.021)+.003
    d*=.85/abs(d).max();S=np.abs(np.fft.rfft(d))**2;f=np.fft.rfftfreq(n,1/R);print(k,round(n/R,2),'centroid',int((S*f).sum()/S.sum()),'rms',round(float(np.sqrt((d*d).mean())),3))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',f'{out}/zap{k}.mp3'],input=d.astype(np.float32).tobytes())
