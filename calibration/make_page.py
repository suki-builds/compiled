"""Build a calibration page: reference | recreation, overlay, difference, plus a JS optimiser.
usage: python make_page.py <name> <x0> <y0> <x1> <y1> <svg-body-template-file>
The template is JS that defines P (params) and draw(P) -> svg inner markup.
"""
import sys, base64, io
from PIL import Image
name, x0, y0, x1, y1, tpl = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
src = sys.argv[7] if len(sys.argv) > 7 else 'ref-bright.png'
im = Image.open(src).convert('RGB').crop((x0, y0, x1, y1))
w, h = im.size
b = io.BytesIO(); im.save(b, 'PNG'); data = base64.b64encode(b.getvalue()).decode()
js = open(tpl, encoding='utf-8').read()
sc = min(380 / w, 400 / h)
dw, dh = round(w*sc), round(h*sc)
html = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><title>calibration: {name}</title>
<style>body{{margin:0;background:#222;padding:8px;font:12px monospace;color:#999}} .row{{display:flex;gap:8px;margin-bottom:8px}}
.box{{width:{dw}px;height:{dh}px;position:relative;background:#0d0d0d}} .box img,.box svg{{position:absolute;left:0;top:0;width:{dw}px;height:{dh}px}}</style></head><body>
<div class="row"><div><p>reference</p><div class="box"><img id="ref" src="data:image/png;base64,{data}"></div></div>
<div><p>recreation</p><div class="box"><svg id="s" viewBox="0 0 {w} {h}"></svg></div></div></div>
<div class="row"><div><p>overlay (50%)</p><div class="box"><img id="o1"><img id="o2" style="opacity:.5"></div></div>
<div><p>difference (black = identical)</p><div class="box" style="background:#000"><img id="d1"><img id="d2" style="mix-blend-mode:difference"></div></div></div>
<script>
const W={w},H={h};
{js}
function svgText(P,scale){{return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W*scale+'" height="'+H*scale+'" viewBox="0 0 '+W+' '+H+'">'+draw(P)+'</svg>';}}
function show(){{document.getElementById('s').innerHTML=draw(P); const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgText(P,1));
 const r=document.getElementById('ref').src; o1.src=r;o2.src=u;d1.src=r;d2.src=u;}}
show();
async function optimise(keys,steps,region){{
  const S=3,cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const cx=cv.getContext('2d',{{willReadFrequently:true}});
  cx.drawImage(document.getElementById('ref'),0,0,W*S,H*S);const ref=cx.getImageData(0,0,W*S,H*S).data;
  const load=t=>new Promise(r=>{{const i=new Image();i.onload=()=>r(i);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t);}});
  const [rx0,ry0,rx1,ry1]=region||[0,0,W,H];
  async function err(p){{const im=await load(svgText(p,S));cx.clearRect(0,0,W*S,H*S);cx.drawImage(im,0,0);const a=cx.getImageData(0,0,W*S,H*S).data;let e=0;
    for(let y=ry0*S;y<ry1*S;y+=2)for(let x=rx0*S;x<rx1*S;x+=2){{const k=(y*W*S+x)*4;e+=Math.abs(a[k]-ref[k])+Math.abs(a[k+1]-ref[k+1])+Math.abs(a[k+2]-ref[k+2]);}}return e;}}
  let best={{...P}},be=await err(best);const e0=be;
  for(let round=0;round<4;round++){{let imp=true;while(imp){{imp=false;for(let i=0;i<keys.length;i++)for(const sg of [1,-1]){{const c={{...best}};c[keys[i]]=+(c[keys[i]]+sg*steps[i]).toFixed(4);const e=await err(c);if(e<be){{be=e;best=c;imp=true;}}}}}}steps=steps.map(s=>s/2);}}
  Object.assign(P,best);show();return {{start:e0,end:be,improvement:((1-be/e0)*100).toFixed(1)+'%',params:Object.fromEntries(keys.map(k=>[k,best[k]]))}};
}}
</script></body></html>'''
open(name + '.html', 'w', encoding='utf-8').write(html)
print('wrote', name + '.html', w, h)
