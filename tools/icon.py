# Makes the browser icons from the 1080 x 1080 picture of Mahasohona. Run in the game's folder: python tools/icon.py <picture>
# Small sizes are cropped closer, with a darker background and stronger eyes and teeth, or nothing could be seen in a tab.
import io,struct,sys
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
SRC=sys.argv[1]
A=np.asarray(Image.open(SRC).convert('RGB')).astype(float)/255
Y,X=np.mgrid[0:1080,0:1080]
def ell(cx,cy,rx,ry,soft): d=np.hypot((X-cx)/rx,(Y-cy)/ry); return np.clip((1+soft-d)/soft,0,1)[...,None]
def small(eye):
    g=A*(0.25+0.75*ell(570,470,330,330,.35))          # background falls away
    face=np.clip((g-.06)*1.45,0,1)**.95
    face*=1-.75*ell(730,500,38,60,.6)*(A.mean(2,keepdims=True)>.45)*(Y>462)[...,None]  # bright rim under the right eye
    face=np.minimum(face,.5); face*=.25+.75*np.clip((Y-200)/170,0,1)[...,None]
    im=face*np.array([1.12,.92,.72])
    for cx,cy in((462,377),(728,414)):
        halo=np.exp(-(((X-cx)/(80*eye))**2+((Y-cy)/(55*eye))**2))[...,None]
        im+=halo*np.array([.26,.08,.0]); c=ell(cx,cy,50*eye,31*eye,.25); im=im*(1-c)+c*np.array([1,.80,.28])
    tooth=lambda cx,y0,y1,w:(np.clip((w*np.clip((y1-Y)/(y1-y0),0,1)-abs(X-cx))/6+.5,0,1)*(Y>y0)*(Y<y1))[...,None]; t=tooth(480,585,725,34*eye)+tooth(680,605,730,34*eye); t=np.clip(t,0,1); im=im*(1-t*.8)+t*.8*np.array([.95,.86,.66])
    return Image.fromarray((np.clip(im,0,1)*255).astype('uint8'))
def rnd(i,r):
    s=i.size[0]; m=Image.new('L',(s*8,s*8)); ImageDraw.Draw(m).rounded_rectangle((0,0,s*8-1,s*8-1),r*s*8,fill=255); i=i.convert('RGBA'); i.putalpha(m.resize((s,s),Image.LANCZOS)); return i
C=(255,170,905,820)
def icon(s):
    if s>=128: return Image.fromarray((A*255).astype('uint8')).crop((120,100,970,950)).resize((s,s),Image.LANCZOS)
    i=small({16:1.45,32:1.2,48:1.05,64:1}.get(s,1)).crop(C).resize((s,s),Image.LANCZOS)
    return i.filter(ImageFilter.UnsharpMask(.6,60,0))
R=''
def png(i): b=io.BytesIO(); i.save(b,'PNG',optimize=True); return b.getvalue()
def put(p,b): open(R+p,'wb').write(b); print(p,len(b))
def q(i): return i.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG)
put('art/icon/tab.png',png(rnd(icon(64),.16))); put('art/icon/192.png',png(rnd(icon(192),.16))); put('art/icon/512.png',png(q(rnd(icon(512),.16)))); put('art/icon/apple.png',png(icon(180)))
L=[(n,png(rnd(icon(n),.16))) for n in(16,32,48)]; at=6+16*3; h=struct.pack('<HHH',0,1,3)
for n,d in L: h+=struct.pack('<BBBBHHII',n,n,0,0,1,32,len(d),at); at+=len(d)
put('favicon.ico',h+b''.join(d for _,d in L))
