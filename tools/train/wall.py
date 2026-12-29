# The page under the stage is the same tunnel: a dark tiled wall that repeats, far out of the light.
import numpy as np, os; from PIL import Image, ImageFilter
r=np.random.default_rng(4);W,H=1020,1020;tw,th=68,34
def n(k,s):   # noise that tiles
    a=r.random((k,k));a=np.concatenate([a]*3,0);a=np.concatenate([a]*3,1);i=Image.fromarray((a*255).astype(np.uint8)).resize((W*3,H*3),Image.BICUBIC).filter(ImageFilter.GaussianBlur(s));return np.asarray(i,np.float32)[H:2*H,W:2*W]/255
y,x=np.mgrid[0:H,0:W];row=y//th;xx=x+(row%2)*tw//2;col=(xx//tw)%(W//tw);fx,fy=xx%tw,y%th
t=r.random((H//th,W//tw));v=20+np.where(t[row,col]>.62,-2.2,0)+np.where(t[row,col]>.9,-4.5,0)
g=(fx<2)|(fy<2);v=np.where(g,v*.62,v);v=np.where(((fx==2)|(fy==2))&~g,v*1.22,v)
b=n(7,14);d=n(60,2);s=np.clip((b*.7+d*.3-.53)*14,0,1);v=v*(1-s*.34);st=n(120,1);v+= (st-.5)*2.4
c=np.stack([v*.94,v*1.0,v*1.02],-1);Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../site/ink/wall.webp'),quality=72,method=6)
