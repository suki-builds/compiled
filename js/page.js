/* Compiled — page controller: demo, Make yours, file loading, tap-through, Save card. */
'use strict';
const card=document.getElementById('card'), story=document.getElementById('story'), $=id=>document.getElementById(id);
let slides=[], bi=[], cur=0, mine=false, year='';

// ?bare&card=N shows one card and nothing else (used to embed live cards on the landing page)
const Q=new URLSearchParams(location.search), BARE=Q.has('bare');
if(BARE){ document.documentElement.classList.add('bare'); document.body.classList.add('bare'); }
function fit(){ const s=BARE?Math.min(innerWidth/1080,innerHeight/1920):Math.min((innerWidth-24)/1080,(innerHeight-124)/1920); card.style.transform=`translate(-50%,-50%) scale(${s})`; }
function show(i){ cur=Math.max(0,Math.min(slides.length-1,i)); slides.forEach((s,k)=>s.classList.toggle('on',k===cur)); bi.forEach((b,k)=>b.className=k<cur?'done':k===cur?'now':''); }
function go(d){ if(cur+d<0||cur+d>=slides.length) return; show(cur+d); $('hint').style.opacity=0; try{localStorage.setItem('compiled-hint','1');}catch(e){} }

async function render(data){
  card.querySelectorAll('.slide').forEach(s=>s.remove());
  year=String(data.year||(data.range?.to||'').slice(0,4)||'');
  const specs=buildCards(data);
  card.insertAdjacentHTML('beforeend',specs.map((s,i)=>frame(i+1,specs.length,{...s,stickers:(s.stk||[]).map((t,j)=>STK(t.svg,t.x,t.y,t.sc,j)).join('')})).join(''));
  slides=[...card.querySelectorAll('.slide')];
  story.innerHTML=slides.map(()=>'<i><b></b></i>').join(''); bi=[...story.children];
  fit(); await document.fonts.ready;
  slides.forEach(s=>{ s.querySelectorAll('.big').forEach(b=>{ const w=b.scrollWidth; if(w>842) b.style.fontSize=parseFloat(getComputedStyle(b).fontSize)*842/w+'px'; }); placeStickers(s); });
  show(0);
}

/* ---------- loading a visitor's file (brief 9) ---------- */
function fail(msg){ const e=$('err'); e.innerHTML=msg; e.classList.add('on'); }
function load(text){
  $('err').classList.remove('on'); let d;
  try{ d=JSON.parse(text); }catch(e){ return fail('That isn’t a readable <code>compiled.json</code>. Run <code>/compiled</code> again and drop the new file.'); }
  if(!d||typeof d!=='object') return fail('That file is empty. Run <code>/compiled</code> again.');
  if(d.schema!=='compiled/1') return fail('This file comes from a different version of Compiled. Update the plugin, then run <code>/compiled</code> again.');
  if(!d.stats) return fail('Missing <code>stats</code>. Run <code>/compiled</code> again.');
  if(!buildCards(d).length) return fail('There’s nothing to show in that file yet. Run <code>/compiled</code> again after using Claude Code for a bit.');
  mine=true; $('label').textContent=d.name?`${d.name}’s year`:'Your year'; $('another').hidden=false; document.body.classList.remove('empty'); render(d);
}
const readFile=f=>f&&f.text().then(load);
$('make').onclick=()=>{ document.body.classList.add('empty'); $('drop').focus(); };
$('another').onclick=$('make').onclick;
$('back').onclick=()=>{ document.body.classList.remove('empty'); if(mine) return; };
$('drop').onclick=()=>$('file').click();
$('drop').onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); $('file').click(); } };
$('file').onchange=e=>readFile(e.target.files[0]);
['dragover','dragenter'].forEach(t=>$('drop').addEventListener(t,e=>{ e.preventDefault(); $('drop').classList.add('over'); }));
['dragleave','drop'].forEach(t=>$('drop').addEventListener(t,()=>$('drop').classList.remove('over')));
$('drop').addEventListener('drop',e=>{ e.preventDefault(); readFile(e.dataTransfer.files[0]); });
addEventListener('paste',e=>{ if(!document.body.classList.contains('empty')) return; const t=e.clipboardData.getData('text'); if(t) load(t); });

/* ---------- Save card: the bare 1080x1920 card as PNG, fonts embedded ---------- */
let fontURL=null;
async function fontData(){ if(fontURL) return fontURL; const b=await (await fetch('fonts/JetBrainsMono-VariableFont_wght.ttf')).blob();
  fontURL=await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.readAsDataURL(b); }); return fontURL; }
async function savePNG(){
  const btn=$('save'); btn.disabled=true; btn.textContent='Saving…';
  try{
    await document.fonts.ready;
    let css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
    if(/url\(fonts\//.test(css)){ const font=await fontData(); css=css.replace(/url\(fonts\/JetBrainsMono-VariableFont_wght\.ttf\)/g,`url(${font})`); }   // the local copy has the font inlined already
    const sl=slides[cur].cloneNode(true); sl.classList.add('on','export');
    const wrap=`<div xmlns="http://www.w3.org/1999/xhtml" class="card export" style="position:relative;left:0;top:0;transform:none;border-radius:0;box-shadow:none;font-family:'JetBrains Mono',monospace;color:#EDE6D6"><style>${css}</style>${new XMLSerializer().serializeToString(sl)}</div>`;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><foreignObject width="1080" height="1920">${wrap}</foreignObject></svg>`;
    const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); await img.decode();
    const cv=document.createElement('canvas'); cv.width=1080; cv.height=1920; cv.getContext('2d').drawImage(img,0,0);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
    const slug=(slides[cur].dataset.file||'card').split('.')[0].replace(/[^a-z0-9_]+/gi,'-').replace(/^-|-$/g,'');
    const name=`compiled-${year}-${pad(cur+1)}-${slug}.png`, f=new File([blob],name,{type:'image/png'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})) await navigator.share({files:[f]});
    else { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }
    btn.textContent='Saved';
  }catch(e){ console.error(e); btn.textContent='Couldn’t save'; }
  setTimeout(()=>{ btn.textContent='Save card'; btn.disabled=false; },1400);
}
$('save').onclick=savePNG;

/* ---------- navigation ---------- */
$('prev').onclick=()=>go(-1); $('next').onclick=()=>go(1);
addEventListener('keydown',e=>{ if(document.body.classList.contains('empty')) return; if(e.key==='ArrowRight') go(1); else if(e.key==='ArrowLeft') go(-1); });
let tx=null; card.addEventListener('touchstart',e=>{ tx=e.touches[0].clientX; },{passive:true});
card.addEventListener('touchend',e=>{ if(tx==null) return; const dx=e.changedTouches[0].clientX-tx; if(Math.abs(dx)>40) go(dx<0?1:-1); tx=null; });
addEventListener('resize',fit);
try{ if(localStorage.getItem('compiled-hint')) $('hint').style.opacity=0; }catch(e){}

/* ---------- start: your own file (local copy made by /compiled), or the sample ---------- */
const embedded=document.getElementById('compiled-data');
if(embedded&&embedded.textContent.trim()!=='null'){ document.body.classList.add('local'); load(embedded.textContent); }
else fetch('demo.json').then(r=>r.json()).then(async d=>{ await render(d); if(BARE) show((+Q.get('card')||1)-1);
  if(location.hash==='#all'){ document.body.classList.add('all');
    const st=$('stage'); slides.forEach(s=>{ const m=document.createElement('div'); m.className='mini'; const c=document.createElement('div'); c.className='card'; const k=s.cloneNode(true); k.classList.add('on'); c.append(k); m.append(c); st.append(m); }); } });
