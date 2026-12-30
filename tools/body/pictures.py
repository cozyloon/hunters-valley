# Makes the pictures of a hunter with a real body, all in one: skin, face, cloth, leather, brass. Needs numpy and Pillow.
# python tools/body/pictures.py <folder with the Rocketbox .tga files> art/people/banda
import sys, numpy as np
from PIL import Image, ImageFilter
I=sys.argv[1]; O=sys.argv[2]; rng=np.random.default_rng(4)
L=lambda n:np.asarray(Image.open(f'{I}/{n}.tga').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
hx=lambda h:lin(np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255)
def blur(a,r):
    from numpy.fft import rfft2,irfft2
    h,w=a.shape[:2]; y=np.fft.fftfreq(h)[:,None]; x=np.fft.rfftfreq(w)[None]; g=np.exp(-2*(np.pi*r)**2*(x*x+y*y)); a3=a if a.ndim==3 else a[...,None]
    o=np.stack([irfft2(rfft2(a3[...,k])*g,(h,w)) for k in range(a3.shape[2])],-1); return o if a.ndim==3 else o[...,0]
def fill(a,mask):
    out=a.copy(); m=mask.astype(np.float32); done=mask.copy()
    for r in (3,12,48,160):
        w=blur(m,r); f=blur(a*m[...,None],r)/np.maximum(w,1e-6)[...,None]; t=(~done)&(w>.02); out[t]=f[t]; done|=t
    return out
SK=hx('#6b4a37')
from PIL import ImageFilter as IF
def thin(m,k=7): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(IF.MinFilter(k)))>127
def lum(c): return c@np.array([.2126,.7152,.0722],np.float32)
def brown(c,mean,flat=0,mask=None):
    r=c/mean; l=lum(c)/lum(mean); r=l[...,None]+(r-l[...,None])*.45
    if flat: m=mask.astype(np.float32); b=blur(l*m,38)/np.maximum(blur(m,38),.02); r=r/np.maximum(b,.3)[...,None]**flat
    return SK*r
body=lin(L('m021_body_color')); bm=thin(body.sum(-1)>.02); mean=np.median(body[330:560,400:620][bm[330:560,400:620]],0)
B=brown(body,mean,.85,bm); B=np.where(bm[...,None],SK*(np.maximum(B,0)/SK)**1.12,0); B=fill(B,bm)
head=lin(L('m022_head_color')); hm=head.sum(-1)>.004; patch=head[590:680,440:600]; hmean=np.median(patch.reshape(-1,3),0)
H=brown(head,hmean); 
yy,xx=np.mgrid[0:1024,0:1024]; eye=((xx>125)&(xx<285)&(yy>640)&(yy<820)); teeth=(xx<200)&(yy>600)&~eye; H=np.where(eye[...,None],head*.62,np.where(teeth[...,None],head*.5,H)); H=fill(H,thin(hm,5))
A=np.zeros((2048,2048,3),np.float32); A[:1024,:1024]=B; A[:1024,1024:]=H
def noise(h,w,sx,sy): 
    n=rng.standard_normal((h,w)).astype(np.float32); from numpy.fft import rfft2,irfft2
    y=np.fft.fftfreq(h)[:,None]; x=np.fft.rfftfreq(w)[None]; n=irfft2(rfft2(n)*np.exp(-2*np.pi**2*((x*sx)**2+(y*sy)**2)),(h,w)); return n/n.std()
def cloth(h,w,base,checks,dirt):
    y,x=np.mgrid[0:h,0:w]; weave=.5+.25*np.sin(x*np.pi*.5)*np.sign(np.sin(y*np.pi*.5)); c=np.ones((h,w,3),np.float32)*hx(base)
    for (every,wide,col,al) in checks:
        for g in (x,y): m=((g%every)<wide)[...,None]*al; c=c*(1-m)+hx(col)*m
    sl=1+.10*noise(h,w,.6,9)+.10*noise(h,w,9,.6); st=noise(h,w,46,60); fine=noise(h,w,7,7); wear=np.clip(.5+.35*st+.2*fine,0,1.3)[...,None]
    low=np.clip((y/h-.72)/.28,0,1)[...,None]*dirt; mud=hx('#4b3a28')*(1+.2*fine[...,None]); c=c*(.78+.35*weave)[...,None]*sl[...,None]*(.68+.42*wear); m=np.clip(low*(.7+.5*st[...,None]),0,.85); c=c*(1-m)+mud*m
    return np.clip(c,0,1), weave*.8+.25*fine
S,Sh=cloth(1024,1024,'#3f5148',[(512,3,'#26342f',.5)],.75); 
y,x=np.mgrid[0:1024,0:1024]
for a,b,col,al in ((800,806,'#b79a56',.7),(815,880,'#5a2219',.8),(889,895,'#b79a56',.7),(905,911,'#22302b',.7)): m=(((y>=a)&(y<b))[...,None]*al*(.75+.25*np.clip(noise(1024,1024,3,3),-1,1))[...,None]).astype(np.float32); S=S*(1-m)+hx(col)*(.5+.5*lum(S)[...,None]/lum(hx('#3f5148')))*m
S*=1.18; A[1024:,:1024]=np.clip(S,0,1)
C,Ch=cloth(512,512,'#a07c38',[(512,26,'#5b2418',.85)],.15); A[1024:1536,1024:1536]=C
n=noise(512,512,2,2); n2=noise(512,512,22,22); scr=noise(512,512,.7,14); lea=hx('#3d2617')*(1+.16*n+.24*n2+.10*np.clip(scr,0,3))[...,None]; A[1024:1536,1536:]=np.clip(lea,0.004,1)
br=hx('#a57d38')*(1+.18*noise(256,256,14,14)+.05*noise(256,256,1,1))[...,None]; A[1536:1792,1024:1280]=np.clip(br,0,1)
sk=B[340:560,430:600]; sk=np.asarray(Image.fromarray((np.clip(srgb(sk),0,1)*255).astype(np.uint8)).resize((256,256))).astype(np.float32)/255; sk=lin(sk); d=sk-blur(sk,20); A[1536:1792,1280:1536]=np.clip(SK*(1)+d,0,1)
Image.fromarray((np.clip(srgb(A),0,1)*255+.5).astype(np.uint8)).save(f'{O}.webp',quality=84,method=6)
# relief
N=np.zeros((2048,2048,3),np.float32); N[...]=(.5,.5,1)
def rel(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; v=np.stack([-gx,gy,np.ones_like(h)],-1); return v/np.linalg.norm(v,axis=-1,keepdims=True)*.5+.5
N[:1024,:1024]=fill(L('m021_body_normal'),bm); N[:1024,1024:]=L('m022_head_normal'); N[1024:,:1024]=rel(Sh+.6*noise(1024,1024,10,26),.35); N[1024:1536,1024:1536]=rel(Ch+.6*noise(512,512,8,20),.35); N[1024:1536,1536:]=rel(n*.5+n2,.35)
Image.fromarray((np.clip(N,0,1)*255+.5).astype(np.uint8)).save(f'{O}-relief.webp',quality=86,method=6)
im=Image.open(f'{O}.webp'); im.resize((1024,1024),Image.LANCZOS).save(f'{O}-s.webp',quality=82,method=6); Image.open(f'{O}-relief.webp').resize((1024,1024),Image.LANCZOS).save(f'{O}-relief-s.webp',quality=84,method=6)
print('neck means',srgb(mean),srgb(hmean))
