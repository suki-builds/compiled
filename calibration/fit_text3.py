import numpy as np, math, json
from PIL import Image, ImageDraw, ImageFont
W,H,SS=175,130,6
target=np.load('target_soft.npy')
FW,FH=120*SS,60*SS     # flat text canvas in text frame; origin (left baseline of line 1) at (8,24)*SS
OX,OY=8*SS,24*SS
_cache={}
def flat(fp,size,lead,dx2,track):
    key=(fp,round(size,2),round(lead,3),round(dx2,2),round(track,3))
    if key in _cache: return _cache[key]
    f=ImageFont.truetype(fp,max(4,int(round(size*SS))))
    im=Image.new('L',(FW,FH),0); d=ImageDraw.Draw(im)
    for i,line in enumerate(['NOW OR','NEVER']):
        x=OX+(dx2*SS if i else 0); y=OY+(lead*size*SS if i else 0)
        for ch in line: d.text((x,y),ch,font=f,fill=255,anchor='ls'); x+=f.getlength(ch)+track*size*SS
    a=np.array(im); _cache.clear(); _cache[key]=a; return a
def render(fp,size,ang,bx,by,lead,dx2,track,amp,wl,ph):
    a=flat(fp,size,lead,dx2,track); out=np.zeros_like(a)
    us=(np.arange(FW)-OX)/SS
    shifts=np.round(amp*np.sin(2*math.pi*us/wl+ph)*SS).astype(int)
    for col in range(FW):
        s=shifts[col]
        if s>0: out[s:,col]=a[:-s,col]
        elif s<0: out[:s,col]=a[-s:,col]
        else: out[:,col]=a[:,col]
    im=Image.fromarray(out)
    t=math.radians(ang); c,s_=math.cos(t),math.sin(t)
    # forward: text (u,v) about origin -> rotate -> + (bx,by); inverse for transform
    tx,ty=bx*SS,by*SS
    coeffs=(c,s_,OX-c*tx-s_*ty,-s_,c,OY+s_*tx-c*ty)
    o=im.transform((W*SS,H*SS),Image.AFFINE,coeffs,resample=Image.BILINEAR)
    return np.array(o.resize((W,H),Image.BOX)).astype(float)/255
def score(fp,p): r=render(fp,*p); return np.minimum(r,target).sum()/np.maximum(r,target).sum()
names=['size','angle','x','y','leading','dx2','tracking','amp','wavelength','phase']
fonts={'Segoe UI Bold':r'C:\Windows\Fonts\segoeuib.ttf','Arial Bold':r'C:\Windows\Fonts\arialbd.ttf'}
res={}
for name,fp in fonts.items():
    bestall=(0,None)
    for ang0 in (-20,-15):
        for wl0 in (40,70,110):
            for ph0 in (0,math.pi/2,math.pi,3*math.pi/2):
                p=[18.6,ang0,50.0,77.0,0.95,0.0,0.03,2.0,wl0,ph0]
                st=[1.0,2.0,2.0,2.0,0.06,1.5,0.02,1.0,15.0,0.6]
                best=score(fp,p)
                for rnd in range(4):
                    imp=True
                    while imp:
                        imp=False
                        for i in range(len(p)):
                            for sg in (1,-1):
                                q=p.copy(); q[i]+=sg*st[i]
                                if i==8 and q[i]<15: continue
                                sc=score(fp,q)
                                if sc>best+1e-5: best,p,imp=sc,q,True
                    st=[x/2 for x in st]
                if best>bestall[0]: bestall=(best,p)
    res[name]=bestall
    print(f'{name:14} overlap {bestall[0]:.3f} '+' '.join(f'{n} {v:.2f}' for n,v in zip(names,bestall[1])),flush=True)
bn=max(res,key=lambda k:res[k][0]); fit=json.load(open('fit.json'))
fit['text_wave']={'font':bn,'overlap':res[bn][0],'params':dict(zip(names,res[bn][1]))}
json.dump(fit,open('fit.json','w'),indent=1)
np.save('best_render.npy',render(fonts[bn],*res[bn][1]))
