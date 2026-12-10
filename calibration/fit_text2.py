import numpy as np, math, json
from PIL import Image, ImageDraw, ImageFont
W,H,SS=175,130,6
target=np.load('target_soft.npy')
def render(fp,size,ang,skew,bx,by,lead,dx2,track):
    f=ImageFont.truetype(fp,max(4,int(round(size*SS))))
    big=Image.new('L',(W*SS,H*SS),0); d=ImageDraw.Draw(big)
    ox,oy=W*SS//2,H*SS//2
    for i,line in enumerate(['NOW OR','NEVER']):
        x=ox+(dx2*SS if i else 0); y=oy+(lead*size*SS if i else 0)
        for ch in line:
            d.text((x,y),ch,font=f,fill=255,anchor='ls'); x+=f.getlength(ch)+track*size*SS
    # forward map: text frame (u,v) about origin -> shear u+=k*v -> rotate by ang -> translate to (bx,by)
    t=math.radians(ang); k=math.tan(math.radians(skew))
    a,b,c,d_=math.cos(t),-math.sin(t),math.sin(t),math.cos(t)
    M=np.array([[a,a*k+b],[c,c*k+d_]]); Mi=np.linalg.inv(M)
    # output pixel (X,Y) -> source = Mi*((X,Y)-(bx,by)*SS) + (ox,oy)
    tx,ty=bx*SS,by*SS
    coeffs=(Mi[0,0],Mi[0,1],ox-Mi[0,0]*tx-Mi[0,1]*ty, Mi[1,0],Mi[1,1],oy-Mi[1,0]*tx-Mi[1,1]*ty)
    out=big.transform((W*SS,H*SS),Image.AFFINE,coeffs,resample=Image.BILINEAR)
    return np.array(out.resize((W,H),Image.BOX)).astype(float)/255
def score(fp,p): r=render(fp,*p); return np.minimum(r,target).sum()/np.maximum(r,target).sum()
fonts={'Arial Bold':r'C:\Windows\Fonts\arialbd.ttf','Segoe UI Bold':r'C:\Windows\Fonts\segoeuib.ttf','Arial Narrow Bold':r'C:\Windows\Fonts\ARIALNB.TTF'}
names=['size','angle','skew','x','y','leading','dx2','tracking']
out={}
for name,fp in fonts.items():
    bestall=(0,None)
    for size0 in (16,18,20):
        for skew0 in (-15,-8,0):
            p=[size0,-20.0,skew0,52.0,72.0,0.95,0.0,0.0]; steps=[1.5,2.0,4.0,3.0,3.0,0.08,2.0,0.03]
            best=score(fp,p)
            for rnd in range(5):
                imp=True
                while imp:
                    imp=False
                    for i in range(len(p)):
                        for s in (1,-1):
                            q=p.copy(); q[i]+=s*steps[i]; sc=score(fp,q)
                            if sc>best+1e-5: best,p,imp=sc,q,True
                steps=[s/2 for s in steps]
            if best>bestall[0]: bestall=(best,p)
    out[name]=bestall
    print(f'{name:18} overlap {bestall[0]:.3f} '+' '.join(f'{n} {v:.2f}' for n,v in zip(names,bestall[1])),flush=True)
bn=max(out,key=lambda k:out[k][0]); fit=json.load(open('fit.json'))
fit['text']={'font':bn,'overlap':out[bn][0],'params':dict(zip(names,out[bn][1]))}; fit['all_fonts']={k:v[0] for k,v in out.items()}
json.dump(fit,open('fit.json','w'),indent=1); print('best',bn)
