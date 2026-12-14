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
// The cards come from the plugin's local copy (embedded data) or the sample; a broken embedded file says so in place of the cards.
function fail(msg){ $('stage').insertAdjacentHTML('beforeend',`<p class="fail">${msg}</p>`); }
function load(text){
  let d;
  try{ d=JSON.parse(text); }catch(e){ return fail('That isn’t a readable <code>compiled.json</code>. Run <code>/compiled</code> again and drop the new file.'); }
  if(!d||typeof d!=='object') return fail('That file is empty. Run <code>/compiled</code> again.');
  if(d.schema!=='compiled/1') return fail('This file comes from a different version of Compiled. Update the plugin, then run <code>/compiled</code> again.');
  if(!d.stats) return fail('Missing <code>stats</code>. Run <code>/compiled</code> again.');
  if(!buildCards(d).length) return fail('There’s nothing to show in that file yet. Run <code>/compiled</code> again after using Claude Code for a bit.');
  mine=true; $('label').textContent=d.name?`${d.name}’s year`:'Your year'; render(d);
}

/* ---------- Save card: the bare 1080x1920 card as PNG, fonts embedded ---------- */
let fontURL=null;
async function fontData(){ if(fontURL) return fontURL; const b=await (await fetch('fonts/JetBrainsMono-VariableFont_wght.ttf')).blob();
  fontURL=await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.readAsDataURL(b); }); return fontURL; }
// Draws card i as a 1080x1920 PNG with the font embedded (an SVG snapshot of the card, painted onto a canvas).
let exportCSS=null;
async function cardPNG(i){
  await document.fonts.ready;
  if(!exportCSS){ let css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
    if(/url\(fonts\//.test(css)){ const font=await fontData(); css=css.replace(/url\(fonts\/JetBrainsMono-VariableFont_wght\.ttf\)/g,`url(${font})`); }   // the local copy has the font inlined already
    exportCSS=css; }
  const sl=slides[i].cloneNode(true); sl.classList.add('on','export');
  const wrap=`<div xmlns="http://www.w3.org/1999/xhtml" class="card export" style="position:relative;left:0;top:0;transform:none;border-radius:0;box-shadow:none;font-family:'JetBrains Mono',monospace;color:#EDE6D6"><style>${exportCSS}</style>${new XMLSerializer().serializeToString(sl)}</div>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><foreignObject width="1080" height="1920">${wrap}</foreignObject></svg>`;
  const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); await img.decode();
  const cv=document.createElement('canvas'); cv.width=1080; cv.height=1920; cv.getContext('2d').drawImage(img,0,0);
  const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const slug=(slides[i].dataset.file||'card').split('.')[0].replace(/[^a-z0-9_]+/gi,'-').replace(/^-|-$/g,'');
  return new File([blob],`compiled-${year}-${pad(i+1)}-${slug}.png`,{type:'image/png'});
}
const download=(blob,name)=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); };
const busy=async(btn,label,work)=>{ const keep=btn.textContent; btn.disabled=true; btn.textContent=label;
  try{ btn.textContent=(await work(t=>btn.textContent=t))||'Done'; }catch(e){ console.error(e); btn.textContent='Couldn’t save'; }
  setTimeout(()=>{ btn.textContent=keep; btn.disabled=false; },1400); };

$('save').onclick=()=>busy($('save'),'Saving…',async()=>{ const f=await cardPNG(cur);
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})) await navigator.share({files:[f]}); else download(f,f.name); return 'Saved'; });

/* ---------- Save all: every card in one zip (stored, not compressed: PNGs are already compressed) ---------- */
const CRC=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
const crc32=b=>{ let c=0xFFFFFFFF; for(let i=0;i<b.length;i++) c=CRC[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
async function zip(files){
  const enc=new TextEncoder(), parts=[], central=[]; let off=0;
  const d=new Date(), dosTime=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1), dosDate=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  for(const f of files){
    const data=new Uint8Array(await f.arrayBuffer()), name=enc.encode(f.name), crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30)); [[0,0x04034b50,4],[4,20,2],[6,0,2],[8,0,2],[10,dosTime,2],[12,dosDate,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,name.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
    const c=new DataView(new ArrayBuffer(46)); [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0,2],[10,0,2],[12,dosTime,2],[14,dosDate,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,n])=>n===4?c.setUint32(o,v,true):c.setUint16(o,v,true));
    parts.push(h,name,data); central.push(c,name); off+=30+name.length+data.length;
  }
  const size=central.reduce((a,x)=>a+(x.byteLength??x.length),0), e=new DataView(new ArrayBuffer(22));
  [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,files.length,2],[10,files.length,2],[12,size,4],[16,off,4],[20,0,2]].forEach(([o,v,n])=>n===4?e.setUint32(o,v,true):e.setUint16(o,v,true));
  return new Blob([...parts,...central,e],{type:'application/zip'});
}
$('saveall').onclick=()=>busy($('saveall'),'Saving…',async(set)=>{ const files=[];
  for(let i=0;i<slides.length;i++){ set(`Saving ${i+1}/${slides.length}…`); files.push(await cardPNG(i)); }
  download(await zip(files),`compiled-${year}.zip`); return 'Saved'; });

/* ---------- Share: system share sheet where there is one; otherwise copy the image and open a pre-filled post ---------- */
const SHARE_TEXT='My year in Claude Code, compiled. Make yours: sukipark.com/compiled';
const POSTS={X:'https://x.com/intent/post?text=',LinkedIn:'https://www.linkedin.com/feed/?shareActive=true&text=',Bluesky:'https://bsky.app/intent/compose?text=',Threads:'https://www.threads.net/intent/post?text='};
$('sharemenu').innerHTML=`<button id="sh-native" hidden>Share this card…</button><button id="sh-copy">Copy image</button>`
  +Object.entries(POSTS).map(([n,u])=>`<a class="btn" href="${u+encodeURIComponent(SHARE_TEXT)+(n==='X'?'&via=Sukicurates':'')}" target="_blank" rel="noopener noreferrer">Post on ${n} ↗</a>`).join('')   // X adds "via @Sukicurates"
  +`<p class="sh-note">Copy the image, then paste it into your post. Nothing is shared until you post it.</p>`;
const menu=$('sharemenu'), toggle=open=>{ menu.hidden=!open; $('share').setAttribute('aria-expanded',open); };
$('share').onclick=e=>{ e.stopPropagation(); toggle(menu.hidden); };
addEventListener('click',e=>{ if(!menu.hidden&&!menu.contains(e.target)) toggle(false); });
addEventListener('keydown',e=>{ if(e.key==='Escape'&&!menu.hidden){ toggle(false); $('share').focus(); } });
if(navigator.canShare?.({files:[new File([''],'x.png',{type:'image/png'})]})) $('sh-native').hidden=false;
$('sh-native').onclick=()=>busy($('sh-native'),'Preparing…',async()=>{ const f=await cardPNG(cur); await navigator.share({files:[f],text:SHARE_TEXT}); return 'Shared'; });
$('sh-copy').onclick=()=>busy($('sh-copy'),'Copying…',async()=>{
  if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined') throw new Error('no clipboard');
  // pass a promise so Safari keeps the click's permission while the image is drawn
  await navigator.clipboard.write([new ClipboardItem({'image/png':cardPNG(cur).then(f=>f)})]); return 'Copied ✓'; });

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
