# Makes the pictures of a hunter with a real body, all in one: skin, face, cloth, leather, brass. Needs numpy and Pillow.
# python tools/body/pictures.py <folder with the Rocketbox .tga files> art/people/banda   (or another hunter)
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
BARE=O.endswith('banda'); WHO=O.replace('\\','/').split('/')[-1]
SKIN={'banda':'#6b4a37','siripala':'#75553f','kusuma':'#836149','dias':'#8c6b52','appuhamy':'#664a38','valli':'#5d4433'}[WHO]; HEAD={'banda':'m022','siripala':'m204','kusuma':'f020','dias':'m176','appuhamy':'m009','valli':'f152'}[WHO]
SK=hx(SKIN); HER=WHO in('kusuma','valli'); NEW=WHO not in('banda','siripala'); BODY='f013' if HER else 'm021'
BROW={'kusuma':(175,225,470,575),'dias':(165,215,470,580),'appuhamy':(175,215,470,580),'valli':(195,242,470,575)}.get(WHO)
from PIL import ImageFilter as IF
def thin(m,k=7): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(IF.MinFilter(k)))>127
def lum(c): return c@np.array([.2126,.7152,.0722],np.float32)
def brown(c,mean,flat=0,mask=None):
    r=c/mean; l=lum(c)/lum(mean); r=l[...,None]+(r-l[...,None])*.45
    if flat: m=mask.astype(np.float32); b=blur(l*m,38)/np.maximum(blur(m,38),.02); r=r/np.maximum(b,.3)[...,None]**flat
    return SK*r
body=lin(L(BODY+'_body_color')); bm=thin(body.sum(-1)>.02); 
if HER: # her trousers, vest and shoes are not skin
    Y0,X0=np.mgrid[0:1024,0:1024]; dress=((Y0>530)&((X0<332)|(X0>690)))|((X0>335)&(X0<685)&((Y0<270)|(Y0>560)))|((Y0<305)&(np.minimum(X0,1023-X0)<335)&(np.minimum(X0,1023-X0)>215-.45*np.maximum(Y0-123,0))); wear=body*1; bm&=~dress; mean=np.median(body[370:470,80:330][bm[370:470,80:330]],0)
else: mean=np.median(body[330:560,400:620][bm[330:560,400:620]],0)
B=brown(body,mean,.85,bm); B=np.where(bm[...,None],SK*(np.maximum(B,0)/SK)**1.12,0); B=fill(B,bm)
head=lin(L(HEAD+'_head_color')); hm=head.sum(-1)>.004; patch=head[590:680,440:600] if BARE else head[170:215,450:575] if not BROW else head[BROW[0]:BROW[1],BROW[2]:BROW[3]]; hmean=np.median(patch.reshape(-1,3),0)
H=brown(head,hmean*{'banda':1,'siripala':.66,'kusuma':.92,'dias':1.18,'appuhamy':.78,'valli':.74}[WHO]); 
yy,xx=np.mgrid[0:1024,0:1024]; eye=((xx>125)&(xx<285)&(yy>640)&(yy<820)) if BARE else ((xx>205)&(xx<365)&(yy>855)); teeth=(xx<(200 if BARE else 232))&(yy>600)&~eye; H=np.where(eye[...,None],head*.62,np.where(teeth[...,None],head*.5,H)); H=fill(H,thin(hm,5))
if NEW:
    if WHO=='valli': gold=(yy<105)&(head[...,2]*2.5<head[...,0])&(lum(head)>.05); H[blur(gold.astype(np.float32),2)>.2]=hx('#100d0c')
    e=np.clip((23-np.hypot(xx-268,yy-954))/3,0,1)[...,None]; H=H*(1-e)+np.clip(lum(head)*.55,0,.09)[...,None]*np.array([1.15,.62,.36])*e; H[eye]*=.85  # brown eyes
    if WHO in('kusuma','valli','dias'): k=blur(np.clip((.045-lum(H))/.03,0,1)*(~eye)*(~teeth),2); H=H*(1-.55*k[...,None])  # black hair
    if WHO=='dias': # shaved, but for the moustache
        jaw=blur(((yy>370)&(yy<560)&(xx>300)&(xx<720)).astype(np.float32),14); jaw*=1-blur(((yy>385)&(yy<436)&(xx>462)&(xx<562)).astype(np.float32),5); t=np.clip(lum(H)/lum(SK),.3,1.4)[...,None]; H=H*(1-jaw[...,None])+SK*(.86+.14*blur(t[...,0],3)[...,None])*jaw[...,None]*.93
    if WHO=='appuhamy': # lines of sixty years in the sun, a white beard
        w=blur((((yy>395)&(yy<590)&(xx>300)&(xx<725))*(np.ptp(head,axis=-1)<.13)).astype(np.float32),2); g=np.clip(lum(head)/np.maximum(blur(lum(head),14),.02),.4,1.9); H=H*(1-w[...,None])+np.array([.30,.285,.25])*(w*g)[...,None]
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
if WHO=='siripala': # hair grows thin at the top of the brow, and some of it is grey
    fr=noise(1024,1024,1.1,9); g=np.clip((128-yy+26*noise(1024,1024,5,2)+16*fr)/34,0,1)*((xx>330)&(xx<700)&(yy<190)); H=H*(1-.93*g[...,None])+hx('#17120f')*.9*g[...,None]
    back=np.clip((.02-lum(H))/.012,0,1)*(((xx<370)|(xx>655))&(yy<470)); H=H+(back*np.clip(1+.6*noise(1024,1024,.9,14)+.5*noise(1024,1024,3,30),.1,3))[...,None]*hx('#17120f')*.75
    beard=(lum(H)<.03)&(yy>400)&(yy<560)&(xx>290)&(xx<720); H=H+(beard*np.clip(noise(1024,1024,.8,5)-1.3,0,1.5)*.014)[...,None]; A[:1024,1024:]=H
S,Sh=cloth(1024,1024,'#3f5148',[(512,3,'#26342f',.5)],.75); 
y,x=np.mgrid[0:1024,0:1024]
for a,b,col,al in ((800,806,'#b79a56',.7),(815,880,'#5a2219',.8),(889,895,'#b79a56',.7),(905,911,'#22302b',.7)): m=(((y>=a)&(y<b))[...,None]*al*(.75+.25*np.clip(noise(1024,1024,3,3),-1,1))[...,None]).astype(np.float32); S=S*(1-m)+hx(col)*(.5+.5*lum(S)[...,None]/lum(hx('#3f5148')))*m
if not BARE: S,Sh=cloth(1024,1024,'#5d3227',[(128,5,'#2c1612',.6),(128,2,'#8a6a45',.3)],.85)
S*=1.18; A[1024:,:1024]=np.clip(S,0,1)
C,Ch=cloth(512,512,'#a07c38',[(512,26,'#5b2418',.85)],.15); A[1024:1536,1024:1536]=C
if not BARE: # a shirt that has seen graves, and a waistcoat of coarse wool
    C,Ch=cloth(512,512,'#b3a582',[(16,1,'#8a7c5e',.35)],.5); C=C*(1-.25*np.clip(noise(512,512,30,40),0,2)[...,None]*np.array([.6,.8,1])); C[:,:7]*=.72; C[:,505:]*=.72; A[1024:1536,1024:1536]=np.clip(C,0,1)
n=noise(512,512,2,2); n2=noise(512,512,22,22); scr=noise(512,512,.7,14); lea=hx('#3d2617')*(1+.16*n+.24*n2+.10*np.clip(scr,0,3))[...,None]; A[1024:1536,1536:]=np.clip(lea,0.004,1)
if not BARE:
    Y,X=np.mgrid[0:512,0:512]; V,Vh=cloth(512,512,'#4a3a2a',[(20,2,'#2f2419',.5)],.35)
    for u0 in (.17,.83): # a pocket on either side
        a=u0*512; k=(abs(X-a)<34)&(abs(Y-330-(X-a)*(.12 if u0<.5 else -.12))<5); V[k]*=.45; Vh=Vh-k*1.5
    V[:,(X[0]>253)&(X[0]<258)]*=.6; n=Vh*.8; n2=noise(512,512,6,24)*.6; A[1024:1536,1536:]=np.clip(V,.003,1)
    hr=noise(512,512,.9,60); hr2=noise(512,512,2.5,90); K=hx('#17120f')*(1+.45*hr+.35*hr2)[...,None]; K+=(np.clip(noise(512,512,.7,50)-1.7,0,2)*.05)[...,None]; A[1536:,1536:]=np.clip(K,.002,1)
br=hx('#a57d38')*(1+.18*noise(256,256,14,14)+.05*noise(256,256,1,1))[...,None]; A[1536:1792,1024:1280]=np.clip(br,0,1)
sk=B[340:560,430:600]; sk=np.asarray(Image.fromarray((np.clip(srgb(sk),0,1)*255).astype(np.uint8)).resize((256,256))).astype(np.float32)/255; sk=lin(sk); d=sk-blur(sk,20); A[1536:1792,1280:1536]=np.clip(SK*(1)+d,0,1)
if NEW:
    def box(k,c,h=None):
        x0,y0,n={'sarong':(0,1024,1024),'cloth':(1024,1024,512),'leather':(1536,1024,512),'q1':(1536,1536,256),'q2':(1792,1536,256),'q3':(1536,1792,256),'q4':(1792,1792,256)}[k]; A[y0:y0+n,x0:x0+n]=np.clip(c,.002,1); LAY.append((x0,y0,n,h if h is not None else lum(c)*6))
    LAY=[]; hide=lambda c,n=256:hx(c)*(1+.2*noise(n,n,2,2)+.25*noise(n,n,16,16)+.12*np.clip(noise(n,n,.7,12),0,3))[...,None]
    hairs=lambda c,g:hx(c)*(1+.45*noise(256,256,.8,40)+.3*noise(256,256,2.2,60))[...,None]+(np.clip(noise(256,256,.7,40)-g,0,2)*.06)[...,None]
    if WHO=='kusuma':
        c,h=cloth(1024,1024,'#6b6f52',[(64,1,'#4c5039',.3)],.5); box('sarong',c*(1-.2*np.clip(noise(1024,1024,50,60),0,2))[...,None],h); box('q2',hide('#3a2718')); c,h=cloth(256,256,'#9a3a24',[(64,5,'#c79a5a',.45)],.1); box('q3',c,h); box('q4',hairs('#120e0d',2.6))
    if WHO=='dias':
        c,h=cloth(1024,1024,'#2f3644',[],.45); c=c*1.25; box('sarong',c,h); c,h=cloth(512,512,'#cbbd9a',[],.2); box('cloth',c,h); c,h=cloth(512,512,'#2b2a2c',[(24,1,'#45434a',.35)],.8); box('leather',c*1.2,h); c,h=cloth(256,256,'#262b36',[],.1); box('q1',c*1.2,h); box('q2',hide('#1d1613')); box('q4',hairs('#2a201a',2.4)*1.3)
    if WHO=='appuhamy':
        c,h=cloth(1024,1024,'#6f6a55',[(256,40,'#4b4a3c',.55),(256,3,'#a08a5a',.5)],.85); box('sarong',c,h); c,h=cloth(512,512,'#8d7f63',[],.3); box('cloth',c,h); c,h=cloth(512,512,'#5b4a33',[(18,1,'#3e3222',.3)],.4); box('leather',c*(1-.22*np.clip(noise(512,512,26,34),0,2))[...,None],h); box('q1',hide('#6b5334')*(1-.35*np.clip(noise(256,256,20,20),0,1.5))[...,None]); box('q2',hide('#2f2015')); box('q4',np.array([.27,.25,.215])*(1+.2*noise(256,256,.8,40)+.1*noise(256,256,3,60))[...,None])
    if WHO=='valli':
        c,h=cloth(1024,1024,'#54412f',[(128,14,'#3a2c20',.5)],.85); box('sarong',c,h); c,h=cloth(512,512,'#7c2f2a',[(32,2,'#58201d',.4)],.35); box('cloth',c,h); c,h=cloth(512,512,'#3b3026',[(20,2,'#271f18',.5)],.35); box('leather',c,h)
        Y1,X1=np.mgrid[0:256,0:256]; w=.72+.2*np.sign(np.sin(X1*np.pi/3)*np.sin(Y1*np.pi/3))*np.abs(np.sin(X1*np.pi/3)); box('q1',hx('#8a7448')*1.15*(w*(1+.12*noise(256,256,8,8)+.1*noise(256,256,.6,6)))[...,None],w*2); box('q2',hide('#33241a')); box('q4',hairs('#100d0c',2.8))
    if HER: # trousers and boots, in the places of the model's own
        l=lum(wear); base=hx('#4f4433' if WHO=='kusuma' else '#33241a'); m=thin((wear.sum(-1)>.002)&dress,3); leg=(Y0>530)&((X0<332)|(X0>690)); f=blur(l,1.2)/np.maximum(blur(l,45),.004); T=np.where(leg[...,None],base*np.clip(.35+.65*f,.3,1.6)[...,None]*(1+.12*noise(1024,1024,5,5)+.12*noise(1024,1024,30,40))[...,None],hx('#3a2718' if WHO=='kusuma' else '#33241a')*np.clip(.75+.25*f,.5,1.3)[...,None]*(1+.2*noise(1024,1024,12,12))[...,None]); d2=blur(dress.astype(np.float32),1)>.5; A[:1024,:1024][d2]=np.clip(T,.002,1)[d2]
Image.fromarray((np.clip(srgb(A),0,1)*255+.5).astype(np.uint8)).save(f'{O}.webp',quality=84,method=6)
# relief
N=np.zeros((2048,2048,3),np.float32); N[...]=(.5,.5,1)
def rel(h,k): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; v=np.stack([-gx,gy,np.ones_like(h)],-1); return v/np.linalg.norm(v,axis=-1,keepdims=True)*.5+.5
N[:1024,:1024]=fill(L(BODY+'_body_normal'),bm); N[:1024,1024:]=L(HEAD+'_head_normal'); N[1024:,:1024]=rel(Sh+.6*noise(1024,1024,10,26),.35); N[1024:1536,1024:1536]=rel(Ch+.6*noise(512,512,8,20),.35); N[1024:1536,1536:]=rel(n*.5+n2,.35)
if NEW:
    N[1536:,1536:]=(.5,.5,1)
    for x0,y0,n0,h in LAY: N[y0:y0+n0,x0:x0+n0]=rel(h+.45*noise(n0,n0,n0/60,n0/24),.35)
elif not BARE: N[1536:,1536:]=rel(hr+hr2,.3)
Image.fromarray((np.clip(N,0,1)*255+.5).astype(np.uint8)).save(f'{O}-relief.webp',quality=86,method=6)
im=Image.open(f'{O}.webp'); im.resize((1024,1024),Image.LANCZOS).save(f'{O}-s.webp',quality=82,method=6); Image.open(f'{O}-relief.webp').resize((1024,1024),Image.LANCZOS).save(f'{O}-relief-s.webp',quality=84,method=6)
print('neck means',srgb(mean),srgb(hmean))
