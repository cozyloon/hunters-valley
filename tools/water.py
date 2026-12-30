# Usage: python -I tools/water.py <folder of rubberduck's 40 CC0 water sounds> art/sound/rec
# Steps through knee-deep water: the leg pushes in (deep, soft), the water closes behind it, then drips and small waves.
import subprocess,sys,numpy as np
src,out=sys.argv[1:3];R=32000;rng=np.random.default_rng(5)
def rd(n):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{src}/{n}.ogg','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def band(a,lo,hi):
    S=np.fft.rfft(a);f=np.fft.rfftfreq(len(a),1/R);return np.fft.irfft(S/np.sqrt(1+(f/hi)**6)*(1/np.sqrt(1+(lo/np.maximum(f,1))**6)),len(a))
def pitch(a,r): return np.interp(np.arange(0,len(a)-1,r),np.arange(len(a)),a)
def cut(a):
    i=np.argmax(abs(a)>.03);return a[i:]
def nor(a): return a/np.sqrt(np.max(np.convolve(a*a,np.ones(1600)/1600,'same'))+1e-9)
def env(n,up,hold,down):
    t=np.arange(n)/R;return np.clip(t/up,0,1)**1.3*np.exp(-np.maximum(0,t-hold)/down)
def put(d,a,at,g):
    i=int(at*R);n=min(len(a),len(d)-i);d[i:i+n]+=a[:n]*g
E1=['splash_13','splash_02','splash_15','splash_08','splash_06','splash_11'];E2=['splash_12','splash_14','splash_13','splash_03','splash_12','splash_14'];L=[rd('loop_water_01'),rd('loop_water_02')]
for k in range(6):
    d=np.zeros(int(R*1.15));v=rng.uniform(.93,1.07)
    a=nor(band(pitch(cut(rd(E1[k])),.62*v),120,2300));put(d,a*env(len(a),.035,.16,.16),0,.75)          # the leg goes in
    w=L[k%2];n=int(R*1.0);i=rng.integers(0,len(w)-n);s=nor(band(pitch(w[i:i+n],.8*v),180,3000));put(d,s*env(len(s),.12,.34,.17),.04,.62)   # water moves along it
    p=band(rng.normal(size=int(R*.6)),70,330);p=nor(p);put(d,p*env(len(p),.05,.10,.09),0,.38)                 # its weight
    a=nor(band(pitch(cut(rd(E2[k])),.8*v),300,3800));put(d,a*env(len(a),.02,.12,.14),.40+rng.uniform(-.04,.05),.26)     # the other leg comes out and drips
    n=int(.08*R);d[-n:]*=np.linspace(1,0,n);d=np.tanh(d*1.0);r=np.sqrt(np.max(np.convolve(d*d,np.ones(1600)/1600,'same')));d*=min(.29/r,.92/abs(d).max())
    S=np.abs(np.fft.rfft(d))**2;f=np.fft.rfftfreq(len(d),1/R);print(k,'peak',round(abs(d).max(),2),'centroid',int((S*f).sum()/S.sum()),' '.join(str(int(x*100)) for x in np.sqrt(np.convolve(d*d,np.ones(640)/640,'same'))[::1600]))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',f'{out}/wade{k}.mp3'],input=d.astype(np.float32).tobytes())
