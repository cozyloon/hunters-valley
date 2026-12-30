# Makes the one picture that all the dead share: two bodies, four faces, cloth, hair. Light and nearly without colour, because every kind of the dead has its own colours in its shape.
# python tools/body/dead.py <folder with the Rocketbox .tga files> art/people/dead        Needs numpy and Pillow.
import sys, numpy as np
from PIL import Image, ImageFilter
from numpy.fft import rfft2, irfft2
I,O=sys.argv[1:3]; rng=np.random.default_rng(9)
L=lambda n,s=1024:np.asarray(Image.open(f'{I}/{n}.tga').convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
hx=lambda h:lin(np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255); lum=lambda c:c@np.array([.2126,.7152,.0722],np.float32)
def gauss(a,sy,sx):
    h,w=a.shape[:2]; y=np.fft.fftfreq(h)[:,None]; x=np.fft.rfftfreq(w)[None]; g=np.exp(-2*np.pi**2*((x*sx)**2+(y*sy)**2)); return irfft2(rfft2(a)*g,(h,w)) if a.ndim==2 else np.stack([irfft2(rfft2(a[...,k])*g,(h,w)) for k in range(a.shape[2])],-1)
blur=lambda a,r:gauss(a,r,r)
def noise(h,w,sx,sy): n=gauss(rng.standard_normal((h,w)).astype(np.float32),sy,sx); return n/n.std()
thin=lambda m,k:np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(k)))>127
def fill(a,mask):
    out=a.copy(); m=mask.astype(np.float32); done=mask.copy()
    for r in (3,12,48,160): w=blur(m,r); f=blur(a*m[...,None],r)/np.maximum(w,1e-6)[...,None]; t=(~done)&(w>.02); out[t]=f[t]; done|=t
    return out
SK=hx('#b7a58c'); Y,X=np.mgrid[0:1024,0:1024]
def rot(n,c,amount=1): # skin that has lain in the earth: pale and dark patches, blood settled, small spots
    a=noise(n,n,n/22,n/22); b=noise(n,n,n/60,n/60); s=np.clip(noise(n,n,n/300,n/300)-1.7,0,2); c=c*(1+.16*a+.13*b)[...,None]; k=np.clip(a*.5+b*.4-.35,0,1)[...,None]*amount; c=c*(1-k*np.array([.38,.5,.42])); g=np.clip(-a*.5+.3*b-.4,0,1)[...,None]; c=c*(1-g*np.array([.3,.08,.25])); return c*(1-.5*np.clip(s,0,1))[...,None]
def skin(c,mean,mask,flat): r=lum(c)/lum(mean); m=mask.astype(np.float32); b=blur(r*m,30)/np.maximum(blur(m,30),.02); r=r/np.maximum(b,.25)**flat; t=np.clip(c/np.maximum(lum(c),.003)[...,None]/(mean/lum(mean)),.6,1.7); return SK*(np.maximum(r,0)**1.3)[...,None]*(1+(t-1)*.45)
A=np.zeros((2048,2048,3),np.float32); N=np.zeros((2048,2048,3),np.float32); N[...]=(.5,.5,1)
for i,n in enumerate(('m021','f013')):
    c=lin(L(n+'_body_color')); m=thin(c.sum(-1)>.02,7)
    if i==0: shorts=((Y<150)&((X<300)|(X>715))); m&=~shorts; mean=np.median(c[330:560,400:620][m[330:560,400:620]],0)
    else: m&=~(((Y>530)&((X<332)|(X>690)))|((X>335)&(X<685)&((Y<270)|(Y>560)))|((Y<305)&(np.minimum(X,1023-X)<335)&(np.minimum(X,1023-X)>215-.45*np.maximum(Y-123,0)))|((X>400)&(X<620)&(Y>240))); m=thin(m&(lum(c)>.12),9); mean=np.median(c[370:470,80:330][m[370:470,80:330]],0)
    A[:1024,1024*i:1024*(i+1)]=rot(1024,fill(np.where(m[...,None],skin(c,mean,m,.7),0),m)); N[:1024,1024*i:1024*(i+1)]=fill(L(n+'_body_normal'),m)
for i,(n,p) in enumerate((('m009',(175,215,470,580)),('m176',(165,215,470,580)),('f020',(175,225,470,575)),('f152',(195,242,470,575)))):
    c=lin(L(n+'_head_color')); m=thin(c.sum(-1)>.004,5); mean=np.median(c[p[0]:p[1],p[2]:p[3]].reshape(-1,3),0); h=rot(1024,skin(c,mean,m,0),.8)
    # shadows of a starved face: round the eyes, under the cheekbones, the lips dark and drawn back
    ey={'m009':285,'m176':288,'f020':290,'f152':290}[n]; dx=np.abs(X-512); e=np.exp(-(((dx-78)/56)**2)-((Y-ey)/34)**2); ck=np.exp(-(((dx-128)/40)**2)-((Y-ey-95)/50)**2); lip=np.exp(-((dx/70)**2)-((Y-{'m009':412,'m176':412,'f020':415,'f152':372}[n])/20)**2); h=h*(1-.80*np.clip(e*1.2,0,1)[...,None]*np.array([.9,1,1]))*(1-.45*ck)[...,None]*(1-.6*lip[...,None]*np.array([.75,1,1]))
    drip=np.clip(noise(1024,1024,5,60)-.6,0,1)*np.exp(-((dx/85)**2))*np.clip((Y-400)/40,0,1)*np.clip((640-Y)/120,0,1); h=h*(1-.85*drip[...,None]*np.array([.7,1,1]))
    if n=='m009': b=np.clip((np.ptp(c,axis=-1)<.13)*(Y>380)*(Y<600)*(dx<220),0,1).astype(np.float32); h=h*(1-.45*blur(b,3))[...,None] # the beard is full of earth
    t=(X<205)&(Y>590); h=np.where(t[...,None],c*np.array([.8,.72,.5]),h); h=fill(h,m)
    r=np.hypot(X-268,Y-954); o=(X>180)&(X<380)&(Y>845); v=np.clip(noise(1024,1024,1.2,9)-.9,0,1); eye=np.array([.20,.15,.11])*(1-.5*np.clip((r-30)/60,0,1))[...,None]*(1-v[...,None]*np.array([.2,.7,.7])); k=np.clip((25-r)/5,0,1)[...,None]; eye=eye*(1-k)+np.array([.95,.95,.95])*k*(.75+.25*np.cos(np.arctan2(Y-954,X-268)*19)[...,None]*np.clip(r/20,0,1)[...,None]); q=np.clip((7-r)/3,0,1)[...,None]; eye=eye*(1-.75*q); h=np.where(o[...,None],eye,h)
    im=Image.fromarray((np.clip(srgb(h),0,1)*255+.5).astype(np.uint8)).resize((512,512),Image.LANCZOS); A[1024:1536,512*i:512*(i+1)]=lin(np.asarray(im).astype(np.float32)/255); nn=np.where(m[...,None],L(n+'_head_normal'),(.5,.5,1)); N[1024:1536,512*i:512*(i+1)]=np.asarray(Image.fromarray((nn*255).astype(np.uint8)).resize((512,512),Image.LANCZOS))/255
def rel(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; v=np.stack([-gx,gy,np.ones_like(h)],-1); return v/np.linalg.norm(v,axis=-1,keepdims=True)*.5+.5
CL=hx('#c9c0ae')
def put(x0,y0,n,c,h,k=.35): A[y0:y0+n,x0:x0+n]=np.clip(c,.002,1); N[y0:y0+n,x0:x0+n]=rel(h,k)
def cloth(n,dirt,lines=()):
    y,x=np.mgrid[0:n,0:n]; w=.5+.25*np.sin(x*np.pi*.5)*np.sign(np.sin(y*np.pi*.5)); st=noise(n,n,n/16,n/12); f=noise(n,n,n/90,n/90); th=noise(n,n,.6,14)+noise(n,n,14,.6); c=np.ones((n,n,3),np.float32)*CL*((.8+.3*w)*(1+.09*th)*(.86+.13*st+.09*f))[...,None]
    for e,wd,k in lines: c=c*(1-k*((x%e)<wd)[...,None])
    m=np.clip((y/n-.45)/.5+.3*st,0,1)*dirt+np.clip(st-.9,0,1)*.5; c=c*(1-np.clip(m,0,.8)[...,None]*np.array([.62,.72,.82])); s=np.clip(noise(n,n,n/20,n/7)+.5*noise(n,n,n/90,n/60)-1.5,0,.8); c=c*(1-.7*s[...,None]*np.array([.62,1,1])) # earth from below, old blood
    return c,w*.7+.35*f+.5*noise(n,n,n/60,n/16)
put(0,1536,512,*cloth(512,.9,((64,7,.35),(64,2,.5)))); put(512,1536,512,*cloth(512,.55)); put(1024,1792,256,*cloth(256,.8,((32,1,.4),)))
hr=noise(256,256,.9,50)+.7*noise(256,256,2.4,70); put(1024,1536,256,hx('#8a7c70')*(1+.4*hr)[...,None],hr,.3)
A[1536:1792,1280:1536]=rot(256,np.ones((256,256,3),np.float32)*SK*(1+.06*noise(256,256,1.5,1.5))[...,None]); A[1792:,1280:1536]=1
for s,e in ((2048,''),(1024,'-s')):
    for a,n,q in ((np.clip(srgb(A),0,1),'',82),(np.clip(N,0,1),'-relief',84)):
        im=Image.fromarray((a*255+.5).astype(np.uint8)); (im if s==2048 else im.resize((s,s),Image.LANCZOS)).save(f'{O}{n}{e}.webp',quality=q,method=6)
