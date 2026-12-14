/* Compiled — renders 12 cards from a compiled.json (schema compiled/1). Everything runs in the browser; nothing is uploaded. */
'use strict';

/* ---------- palette ---------- */
const C={o:'#FF6B2C',b:'#3082F6',g:'#0DC992',y:'#FFD23F',p:'#EEA4FF',dim:'#383530'};
const ORDER=['o','b','g','p'];                                   // category order (brief 4)
const HEAT=['#191815','#13265A','#1C49B8','#2F7BFF','#7DB3FF'];   // electric blue ramp, card 05
const ROT=['o','b','g','y','p'];                                   // card 02: each month's active days get their own colour
const DARK={'#FF6B2C':'#B74000','#3082F6':'#0362D3','#0DC992':'#047654','#FFD23F':'#7C6301','#EEA4FF':'#904BA0','#383530':'#C1BDB4'};
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS_LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYNAMES=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const LIMIT={headline:46,comment:40,warning:41,blurb:120,persona:10};   // comment/warning: the text after '// ' or '⚠ '

/* ---------- helpers ---------- */
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Width-aware cut: in JetBrains Mono every Latin character is the same width; CJK and emoji fall back to wider fonts (~1.7x).
const WIDE=/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]|[\u{1F000}-\u{1FAFF}]|[\u{20000}-\u{3FFFD}]/u;
const cw=ch=>WIDE.test(ch)?1.7:1;
const cut=(s,n)=>{ const cs=[...String(s??'')]; if(cs.reduce((a,c)=>a+cw(c),0)<=n) return cs.join(''); let w=0,out=''; for(const c of cs){ if(w+cw(c)>n-1) break; w+=cw(c); out+=c; } return out.trimEnd()+'…'; };
const num=n=>Number(n).toLocaleString('en');
const pad=n=>String(n).padStart(2,'0');
const D=s=>new Date(s+'T00:00:00Z');
const iso=t=>new Date(t).toISOString().slice(0,10);
const fmtDay=s=>{ const d=D(s); return pad(d.getUTCDate())+' '+MONTHS[d.getUTCMonth()]; };
const daysBetween=(a,b)=>Math.round((D(b)-D(a))/864e5);
const stickerText=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9 ×.\-?#:!>_]/g,'').trim();  // only safe glyphs reach the SVG (no '<' or '&', so no markup)
const bigUnits=v=>v>=1e9?(v/1e9).toFixed(v<1e10?2:v<1e11?1:0)+'B':v>=1e6?(v/1e6).toFixed(v<1e7?2:1)+'M':num(v);

/* ---------- small builders ---------- */
const SPLITS=[[.22,.48,.30],[.15,.35,.20,.30],[.40,.25,.35],[.30,.18,.52]];
const pills=(w,col,split)=>{ if(w<=0) return ''; const sp=(split&&w>120)?split:[1];
  return sp.map((f,i)=>`<div class="pill" style="width:${Math.max(14,Math.round(w*f)-(sp.length>1?10:0))}px;background:${col};animation-delay:${.15+i*.08}s"></div>`).join(''); };
function barRows(data,{max,scale=820,hot=()=>true,lnFmt=k=>k}){
  return data.map(([k,v],i)=>{const h=hot(k,v);
    return `<div class="row" style="animation-delay:${i*.03}s"><span class="ln ${h?'hot':''}">${lnFmt(k)}</span><div class="bars">${pills(Math.round(v/max*scale),h?C.o:C.dim,SPLITS[i%4])}</div></div>`;}).join(''); }
function ranked(items,max,scale=520,fmt=num){
  // the label gets whatever room is left after its bar and count (Latin glyph at 28px = 16.8px)
  const room=(v)=>{ const bar=Math.max(14,Math.round(v/max*scale)); return Math.floor((1080-48-150-40-bar-16-8)/16.8)-String(fmt(v)).length-1; };
  return items.map(([name,v,c],i)=>`<div class="row" style="height:64px;animation-delay:${i*.04}s"><span class="ln hot">${pad(i+1)}</span><div class="bars">${pills(Math.round(v/max*scale),C[c]||C.dim,i===0?[.12,.55,.33]:null)}<span class="lab">${esc(cut(name,Math.min(28,room(v))))} <em>${fmt(v)}</em></span></div></div>`).join(''); }
const codeLines=(lines,h=56)=>lines.map((l,i)=>`<div class="row" style="height:${h}px;animation-delay:${i*.04}s"><span class="ln ${l?'hot':''}">${pad(i+1)}</span><span class="code">${l}</span></div>`).join('');
const sp=(cls,t)=>`<span class="${cls}">${t}</span>`;

/* ---------- stickers (js/stickers.js draws in a 300 box centred at 150) ---------- */
const STK=(svg,x,y,scale,id)=>`<div class="stk" data-id="${id}" data-x="${x}" data-y="${y}" style="left:${x}px;top:${y}px"><svg width="${300*scale}" height="${300*scale}" viewBox="0 0 300 300">${svg}</svg></div>`;
const S={
  compiled:y=>ring({x:150,y:150,r:86,fill:PAL.lilac,text:`COMPILED · ${y}`,mark:PAL.orange,weight:780,glossOpts:{shift:.05}}).svg,
  streak:n=>oval({x:150,y:150,w:168,fill:PAL.green,lines:[`${n}-DAY`,'STREAK'],tilt:-9,weight:800,capRatio:.1514,glossOpts:{shift:.12,strength:.8}}).svg,
  late:t=>ring({x:150,y:150,r:86,fill:PAL.blue,text:`LAST SEEN ${t}`,mark:PAL.yellow,weight:800,glossOpts:{shift:0}}).svg,
  thinking:()=>ring({x:150,y:150,r:86,fill:PAL.magenta,text:'STILL THINKING',mark:PAL.yellow,weight:780,glossOpts:{shift:.14}}).svg,
  strips:(lines,fill,tilt)=>strips({x:150,y:150,fill,lines,offsets:lines.map((_,i)=>[0,3,1,4][i%4]),cap:lines.length>3?20:22,tilt}),
  tier:lines=>cutout({x:72,y:96,cap:30,lines,tilt:4,id:'cut-tier',track:-.04}).svg,
  esc:n=>oval({x:150,y:150,w:168,fill:PAL.orange,lines:['ESC',`×${n}`],tilt:-12,weight:800,capRatio:.206,glossOpts:{shift:.1,strength:.8}}).svg,
  thx:n=>oval({x:150,y:150,w:168,fill:PAL.lilac,lines:['THX',`×${n}`],tilt:10,weight:800,capRatio:.2253,glossOpts:{shift:.16,strength:.8}}).svg,
  sparkle:()=>sparkle({x:150,y:150,b:60,fill:PAL.green,rot:6,gloss:{shift:.1}}),
  flower:()=>flower({x:150,y:150,R:60,accent:PAL.orange,rot:4}),
  burst:()=>lineBurst({x:150,y:150,R:52,rot:3}),
  donut:()=>donut({x:150,y:150,R:84,fill:PAL.orange,text:'WEEK AFTER WEEK · ',rot:-20,shift:.06}),
  tag:lines=>tag({x:150,y:150,fill:PAL.lilac,lines,cap:24,tilt:-6,dot:PAL.magenta,shift:.1}),
};
const TIERS=[[10e9,'Baby Vibecoder',['BABY','VIBE','CODER?']],[100e9,'Agent Handler',['AGENT','HANDLER']],[Infinity,'Agentic God',['AGENTIC','GOD','MODE']]];

/* ---------- the frame ---------- */
function frame(i,n,{file,dot,div=55,reveal=false,body,big,bigWord,head,blurb,warn,code,right,stickers=''}){
  const divY=Math.round(1920*div/100), bodyH=divY-123;
  let b=body; if(reveal) for(const [k,v] of Object.entries(DARK)) b=b.split(k).join(v);
  return `<section class="slide${reveal?' reveal':''}" data-file="${esc(file)}"><div class="gutter"></div>
  <div class="tabbar"><div class="num">${pad(i)}</div><div class="tab"><i style="background:${dot}"></i>${esc(file)}</div><div class="prog">${pad(i)}<span>/${n}</span></div></div>
  <div class="body" style="height:${bodyH}px">${b}</div>
  <div class="stat">${big!=null?`<div class="big ${bigWord?'word':''}">${big}</div>`:''}<div class="head">${head}</div>${blurb?`<div class="blurb">${blurb}</div>`:''}${warn?`<div class="warn">⚠ ${warn}</div>`:''}${code?`<div class="codeln">${code}</div>`:''}</div>
  <div class="status"><span class="sig">● compiled · sukipark.com/compiled</span><span class="r">${esc(right)}</span></div>${stickers}</section>`; }

/* ---------- derived numbers ---------- */
function derive(d){
  const s=d.stats||{}, x={};
  const per=s.promptsPerDay||{};
  x.year=d.year||(d.range?.to||'').slice(0,4)||new Date().getFullYear();
  x.from=d.range?.from||Object.keys(per).sort()[0]; x.to=d.range?.to||Object.keys(per).sort().slice(-1)[0];
  const months={}; for(const [k,v] of Object.entries(per)){ const m=k.slice(0,7); months[m]=(months[m]||0)+v; }
  x.months=months; const ranked=Object.entries(months).sort((a,b)=>b[1]-a[1]);
  x.peakMonth=ranked[0]?.[0]; x.monthsRanked=ranked;
  if(Array.isArray(s.hours)&&s.hours.length===24){ x.peakHour=s.hours.indexOf(Math.max(...s.hours)); const tot=s.hours.reduce((a,b)=>a+b,0)||1;
    x.dayShare=Math.round(s.hours.slice(9,18).reduce((a,b)=>a+b,0)/tot*100); }
  if(Array.isArray(s.weekHour)&&s.weekHour.length===7){ x.dayTotals=s.weekHour.map(r=>r.reduce((a,b)=>a+b,0)); x.peakDay=x.dayTotals.indexOf(Math.max(...x.dayTotals)); }
  // projects: order by total turns; first four get colours
  const proj={}; (s.chats||[]).forEach(c=>{ const p=c.project||'other'; proj[p]=(proj[p]||0)+(c.turns||1); });
  x.projects=Object.entries(proj).sort((a,b)=>b[1]-a[1]).map(([p])=>p);
  x.projColor=p=>{ const i=x.projects.indexOf(p); return i>=0&&i<4?ORDER[i]:'dim'; };
  const total=s.tokens?.total; x.tier=total!=null?TIERS.find(t=>total<t[0]):null;
  return x;
}
const words=(d,n)=>(d.words?.cards||{})[n]||{};
const prettyModel=id=>{ const m=/claude-([a-z]+)-(\d+)(?:-(\d+))?/.exec(id||''); if(!m) return id; return m[1][0].toUpperCase()+m[1].slice(1)+' '+m[2]+(m[3]?'.'+m[3]:''); };
const modelColor=id=>/sonnet/.test(id)?'o':/opus/.test(id)?'b':/haiku/.test(id)?'g':/fable/.test(id)?'p':'dim';
const KIND={shell:'o',files:'g',web:'b',browser:'p'}, KIND_CLS={shell:'k',files:'s',web:'f',browser:'t'};
const commitPrefix=(t,i)=>i===0?'init:':/bug|fix|error/i.test(t)?'fix:':/deck|script|newsletter|doc|readme|notes? for/i.test(t)?'docs:':/clean|tidy|remove/i.test(t)?'chore:':/github action|\bci\b|pipeline/i.test(t)?'ci:':/deploy|launch|site$/i.test(t)?'deploy:':/cron|daily|schedule/i.test(t)?'cron:':/design|template/i.test(t)?'design:':'feat:';
const hash=t=>{ let h=2166136261; for(const ch of t) h=Math.imul(h^ch.charCodeAt(0),16777619); return (h>>>0).toString(16).padStart(8,'0').slice(0,7); };

/* ---------- the 12 cards ----------
   Each builder returns a frame spec, or null when its data is missing (that card is hidden; brief 9). */
function buildCards(d){
  const s=d.stats||{}, x=derive(d), W=n=>words(d,n);
  const H=(n,fallback)=>esc(cut(W(n).headline||fallback,LIMIT.headline));
  const CM=(n,fallback)=>{ const c=W(n).comment??fallback; return c?esc('// '+cut(c,LIMIT.comment)):''; };
  const WARN=n=>W(n).warning?esc(cut(W(n).warning,LIMIT.warning)):'';
  const cards=[];

  // 01 README.md
  cards.push(()=>({file:'README.md',dot:C.y,body:codeLines([sp('c',`# ${x.year}, compiled`),'',`${sp('k','import')} { ${sp('f','year')} } ${sp('k','from')} ${sp('s','"~/.claude"')};`,'',
    `${sp('k','const')} ${sp('f','you')} = ${sp('k','await')} ${sp('f','year')}.${sp('f','review')}({`,`  from: ${sp('s',`"${fmtDay(x.from)}"`)},`,`  to:   ${sp('s',`"${fmtDay(x.to)}"`)},`,'});','',sp('c','// tap → to run')]),
    big:esc(x.year),head:H('01',`your year in Claude Code, compiled.`),code:CM('01',s.prompts!=null?`${num(s.prompts)} prompts. All minimums.`:''),right:'Ln 01, Col 01',
    stk:[{svg:S.compiled(x.year),x:547,y:428,sc:2.09}]}));

  // 02 streaks.ts — calendar
  cards.push(()=>{ const per=s.promptsPerDay; if(!per||s.activeDays==null) return null;
    const a=D(x.from), b=D(x.to), rows=[]; const streak=new Set();
    if(s.bestStreak?.from) for(let t=+D(s.bestStreak.from);t<=+D(s.bestStreak.to);t+=864e5) streak.add(iso(t));
    for(let y=a.getUTCFullYear(),m=a.getUTCMonth(); y<b.getUTCFullYear()||(y===b.getUTCFullYear()&&m<=b.getUTCMonth()); m===11?(y++,m=0):m++){
      const len=new Date(Date.UTC(y,m+1,0)).getUTCDate(), last=(y===b.getUTCFullYear()&&m===b.getUTCMonth())?b.getUTCDate():len; let cells='',act=0;
      for(let dd=1;dd<=31;dd++){ const key=`${y}-${pad(m+1)}-${pad(dd)}`, on=key in per; if(on) act++;
        cells+=`<i style="${dd>last?'opacity:0;':''}${on?`background:${C[ROT[rows.length%5]]};`:''}${on&&streak.has(key)?'outline:3px solid var(--cream);outline-offset:1px;':''}"></i>`; }
      rows.push(`<div class="row" style="height:64px;animation-delay:${rows.length*.05}s"><span class="ln ${act?'hot':''}">${MONTHS[m]}</span><div class="cal">${cells}</div></div>`); }
    const n=s.bestStreak?.days||0;
    return {file:'streaks.ts',dot:C.g,body:rows.slice(-12).join(''),big:num(s.activeDays),head:H('02','days you showed up.'),code:CM('02',n?`best run: ${n} days.`:''),right:`first: ${fmtDay(x.from)}`,
      stk:n>=5?[{svg:S.streak(n),x:433,y:845,sc:2.45}]:[]}; });

  // 03 weeks.ts — 19 most recent weeks, earlier ones folded into a comment
  cards.push(()=>{ const per=s.promptsPerDay; if(!per||!x.peakMonth) return null;
    const monday=t=>t-((new Date(t).getUTCDay()+6)%7)*864e5, W7=7*864e5;
    let start=monday(+D(x.to))-18*W7; const pmStart=monday(+D(x.peakMonth+'-01'));
    const pmEnd=Date.UTC(+x.peakMonth.slice(0,4),+x.peakMonth.slice(5),0);
    if(pmEnd<start) start=Math.max(monday(+D(x.from)),pmStart-W7);          // peak month entirely out of view: move the window to it
    const endW=start+19*W7; let max=1; const weeks=[];
    for(let w=0;w<19;w++){ const t0=start+w*7*864e5, days=[]; for(let i=0;i<7;i++){ const k=iso(t0+i*864e5); days.push([k,per[k]||0]); } max=Math.max(max,days.reduce((a,[,v])=>a+v,0)); weeks.push([t0,days]); }
    const k=782/max; const before=Object.entries(per).filter(([kk])=>D(kk)<start); const beforeN=before.reduce((a,[,v])=>a+v,0);
    let out=''; if(beforeN){ const ks=before.filter(([,v])=>v).map(([kk])=>kk).sort(), a0=ks[0], a1=ks[ks.length-1];
      const lab=a0.slice(0,7)===a1.slice(0,7)?MONTHS[D(a0).getUTCMonth()]:(D(a1).getUTCDate()>=28||a1.slice(0,7)!==iso(start).slice(0,7))?`${MONTHS[D(a0).getUTCMonth()]}–${MONTHS[D(a1).getUTCMonth()]}`:`${fmtDay(a0)}–${fmtDay(a1)}`;
      out+=`<div class="row"><span class="ln"></span><span class="code" style="font-size:28px;color:var(--mute)">// ${lab}: ${num(beforeN)} prompts</span></div>`; }
    const after=Object.entries(per).filter(([kk])=>+D(kk)>=endW&&per[kk]), afterN=after.reduce((a,[,v])=>a+v,0);
    weeks.forEach(([t0,days],w)=>{ let p='',hot=false; days.forEach(([kk,v],i)=>{ if(!v) return; const pk=kk.slice(0,7)===x.peakMonth; hot=hot||pk;
      p+=`<div class="pill" style="width:${Math.max(14,Math.round(v*k))}px;background:${pk?C.o:C.dim};animation-delay:${.1+i*.05}s"></div>`; });
      out+=`<div class="row" style="animation-delay:${w*.03}s"><span class="ln ${hot?'hot':''}">${fmtDay(iso(t0))}</span><div class="bars">${p}</div></div>`; });
    if(afterN){ const a0=after[0][0], a1=after[after.length-1][0]; const lab=a0.slice(0,7)===a1.slice(0,7)?MONTHS[D(a0).getUTCMonth()]:`${MONTHS[D(a0).getUTCMonth()]}–${MONTHS[D(a1).getUTCMonth()]}`;
      out+=`<div class="row"><span class="ln"></span><span class="code" style="font-size:28px;color:var(--mute)">// ${lab}: ${num(afterN)} more prompts</span></div>`; }
    const pm=+x.peakMonth.slice(5)-1, total=Object.values(x.months).reduce((a,b)=>a+b,0)||1, top2=x.monthsRanked.slice(0,2);
    const share=Math.round(top2.reduce((a,[,v])=>a+v,0)/total*100);
    return {file:'weeks.ts',dot:C.o,body:out,big:MONTHS[pm],bigWord:true,head:H('03',`your peak month. ${num(x.months[x.peakMonth])} prompts.`),code:CM('03',''),
      right:top2.length>1?`${MONTHS[+top2[0][0].slice(5)-1]} + ${MONTHS[+top2[1][0].slice(5)-1]} = ${share}%`:`${MONTHS[pm]} = ${share}%`,
      stk:[{svg:S.donut(),x:515,y:375,sc:2.14}]}; });

  // 04 when_you_worked.ts — hours
  cards.push(()=>{ const h=s.hours; if(!Array.isArray(h)||h.length!==24) return null;
    const late=/^0[0-4]:\d\d$/.test(s.latestNight||'')?s.latestNight:null;
    const c=W('04').comment??(late?`owl: ${late}`:''); const code=`const peak = "${pad(x.peakHour)}:00";`+(c?` // ${cut(c,18)}`:'');
    return {file:'when_you_worked.ts',dot:C.y,div:65,body:barRows(h.map((v,i)=>[i,v]),{max:Math.max(...h,1),scale:842,hot:k=>k>=9&&k<18,lnFmt:pad}),
      big:`${x.dayShare}%`,head:H('04','of your prompts landed between 9am and 6pm.'),code:esc(code),right:late?`Ln ${late.slice(0,2)}, Col ${late.slice(3)}`:`Ln ${pad(x.peakHour)}, Col 00`,
      stk:late?[{svg:S.late(late),x:552,y:52,sc:1.95}]:[]}; });

  // 05 prompts.ts — week × hour heatmap: 12 squares a day (2 hours each) on the same 64px lines as the other cards, day totals at the row ends
  cards.push(()=>{ const wh=s.weekHour; if(!Array.isArray(wh)||wh.length!==7||s.prompts==null) return null;
    const bins=wh.map(r=>Array.from({length:12},(_,i)=>(r[2*i]||0)+(r[2*i+1]||0))), top=Math.max(1,...bins.flat());
    const lvl=v=>v===0?0:Math.min(4,Math.max(1,Math.ceil(v/top*4)));          // relative to this person's busiest 2 hours
    const body=DAYNAMES.map((n,r)=>{ const hot=r===x.peakDay;
        return `<div class="row" style="height:64px;animation-delay:${r*.05}s"><span class="ln ${hot?'hot':''}">${n}</span><div class="heat">${bins[r].map(v=>`<i style="background:${HEAT[lvl(v)]}"></i>`).join('')}</div><span class="htot"${hot?` style="color:${HEAT[4]};font-weight:800"`:''}>${num(x.dayTotals[r])}</span></div>`; }).join('')
      +`<div class="row" style="height:64px"><span class="ln"></span><div class="axis">${Array.from({length:12},(_,i)=>`<span>${i%3===0?pad(2*i):''}</span>`).join('')}</div></div>`
      +`<div class="row" style="height:64px"><span class="ln"></span><span class="code" style="font-size:28px;color:var(--mute)">// each square = 2 hours · brighter = busier</span></div>`;
    const share=x.dayTotals[x.peakDay]/(s.prompts||1);
    return {file:'prompts.ts',dot:C.b,body,big:num(s.prompts),head:H('05',`prompts. ${DAYNAMES[x.peakDay]} was busiest.`),code:CM('05',''),right:`${DAYNAMES[x.peakDay]} ×${num(x.dayTotals[x.peakDay])}`,
      stk:share>=.22?[{svg:S.tag([['MONDAYS','TUESDAYS','WEDNESDAYS','THURSDAYS','FRIDAYS','SATURDAYS','SUNDAYS'][x.peakDay],'ONLY']),x:593,y:985,sc:1.6}]:[]}; });

  // 06 top_tools.sh
  cards.push(()=>{ const t=(s.tools||[]).slice().sort((a,b)=>b.count-a.count).slice(0,12); if(!t.length) return null;
    const total=s.toolCalls??t.reduce((a,b)=>a+b.count,0); const kinds=[...new Set(t.map(i=>i.kind).filter(k=>KIND[k]))];
    const sh=(s.shell||[]).slice().sort((a,b)=>b.count-a.count); const top=t[0];
    const lines=top.name==='Bash'?['>_ BASH',...sh.slice(0,2).map(c=>`${stickerText(c.command)} ×${c.count}`)]:[`${stickerText(top.name)}`,`×${num(top.count)}`];
    return {file:'top_tools.sh',dot:C.o,div:65,body:ranked(t.map(i=>[i.name,i.count,KIND[i.kind]||'dim']),t[0].count,480),big:num(total),head:H('06',`tool calls. ${top.name} led.`),
      code:kinds.map(k=>sp(KIND_CLS[k],k)).join(' · '),right:sh[0]?`$ ${sh[0].command} ×${num(sh[0].count)}`:`${top.name} ×${num(top.count)}`,
      stk:[{svg:S.strips(lines.map(stickerText),PAL.yellow,-6),x:507,y:524,sc:2.12}]}; });

  // 07 models.json
  cards.push(()=>{ const m=(s.models||[]).slice().sort((a,b)=>b.replies-a.replies); if(!m.length) return null;
    return {file:'models.json',dot:C.b,body:ranked(m.slice(0,9).map(i=>[i.id,i.replies,modelColor(i.id)]),m[0].replies,440),big:esc(prettyModel(m[0].id)),bigWord:true,
      head:H('07',`answered you most. ${m.length} model${m.length>1?'s':''} in all.`),code:CM('07',''),right:s.replies!=null?`${num(s.replies)} replies`:'',
      stk:(s.replies||0)>5000?[{svg:S.thinking(),x:525,y:255,sc:2.09}]:[]}; });

  // 08 on_repeat.mp3 — longest chats
  cards.push(()=>{ const c=(s.chats||[]).slice().sort((a,b)=>b.turns-a.turns); if(!c.length) return null; const top=c[0];
    const ws=stickerText(top.title).split(/\s+/).filter(Boolean); let slug=ws[0]||'CHAT'; for(const w of ws.slice(1)){ if((slug+'-'+w).length>14) break; slug+='-'+w; } slug=slug.slice(0,14);
    return {file:'on_repeat.mp3',dot:C.p,body:ranked(c.slice(0,8).map(i=>[i.title,i.turns,x.projColor(i.project)]),top.turns,440),big:num(top.turns),
      head:H('08','turns in one chat. Your song of the year.'),warn:WARN('08'),code:CM('08',''),right:'▶ on repeat',
      stk:top.turns>=100?[{svg:S.strips([slug,'V2','V47-FINAL',`V${top.turns}`],PAL.green,5),x:528,y:347,sc:1.9}]:[]}; });

  // 09 git log — chats as commits, oldest first
  cards.push(()=>{ const c=(s.chats||[]).filter(i=>i.created).slice().sort((a,b)=>a.created.localeCompare(b.created)); if(!c.length) return null;
    let list=c; if(list.length>16){ const step=(list.length-1)/15; list=Array.from({length:16},(_,i)=>c[Math.round(i*step)]); }
    const rows=list.map((i,n)=>[fmtDay(i.created),hash(i.title+i.created),x.projColor(i.project),commitPrefix(i.title,n),i.title]);
    rows.push([fmtDay(x.to),hash('HEAD'+x.to),'y','HEAD',`compiled: claude code ${x.year}`]);
    const body=`<div class="graph" style="height:${(rows.length-1)*56}px"></div>`+rows.map(([dd,h,col,p,m],i)=>{const head=p==='HEAD';
      return `<div class="commit" style="animation-delay:${i*.04}s"><span class="ln ${head?'hot':''}">${dd}</span><div class="msg"><i class="dot" style="background:${C[col]||C.dim}"></i><span class="h">${h}</span>${head?'<span class="head-tag">HEAD →</span>':`<span class="pre" style="color:${C[col]||C.dim}">${p}</span>`}<span>${esc(cut(m,34))}</span></div></div>`;}).join('');
    const legend=x.projects.slice(0,4).map((p,i)=>sp(['k','f','s','t'][i],esc(cut(p,14)))).join(' · ');
    return {file:'git log --'+x.year,dot:C.y,div:65,body,big:num(daysBetween(c[0].created,x.to)),head:H('09','days from init to HEAD.'),code:legend,right:`${rows.length} commits ↑`,
      stk:[{svg:S.sparkle(),x:538,y:1110,sc:2.0}]}; });

  // 10 weight_class.txt (reveal)
  cards.push(()=>{ const total=s.tokens?.total; if(total==null||!x.tier) return null; const you=total/1e6;
    const rows=[['agentic god · a year',120000,'p'],['leaderboard #1 · a year',67000,'b'],['you · the whole year',you,'o']];
    const cr=s.tokens.cacheRead, pct=cr?Math.round(cr/total*100):null;
    return {file:'weight_class.txt',dot:C.p,reveal:true,body:ranked(rows,Math.max(120000,you),440,v=>bigUnits(v*1e6)),big:esc(x.tier[1]),bigWord:true,
      head:H('10',`your weight class. ${bigUnits(total)} tokens, all in.`),warn:WARN('10'),code:CM('10',pct!=null?`${pct}% was Claude re-reading chats`:''),right:`tokens.total ${bigUnits(total)}`,
      stk:[{svg:S.tier(x.tier[2]),x:293,y:328,sc:2.25}]}; });

  // 11 you.d.ts (reveal)
  cards.push(()=>{ const per=(d.words?.persona||[]).map(l=>cut(l,LIMIT.persona)).slice(0,3); if(!per.length) return null;
    const top=(s.tools||[]).slice().sort((a,b)=>b.count-a.count)[0];
    const lines=[`${sp('k','type')} ${sp('f','You')} = {`,`  persona:   ${sp('s',`"${esc(per.join(' ').replace(/- /g,'-'))}"`)};`];
    if(x.peakHour!=null) lines.push(`  peakHour:  ${sp('n',x.peakHour)};`);
    if(top) lines.push(`  topTool:   ${sp('s',`"${esc(top.name)}"`)};`);
    if(s.interrupts!=null) lines.push(`  interrupts:${sp('n',' '+num(s.interrupts))};${s.interrupts>=10?'  '+sp('c','// "no, not like that"'):''}`);
    if(s.please!=null) lines.push(`  please:    ${sp('n',num(s.please))};`);
    if(s.thanks!=null) lines.push(`  thankYou:  ${sp('n',num(s.thanks))};   ${sp('c',s.thanks?'// appreciated.':'// noted.')}`);
    if(s.fillers?.total!=null){ const top=Object.entries(s.fillers.words||{}).sort((x,y)=>y[1]-x[1]).slice(0,2).map(([w,n])=>`${esc(w)} ×${num(n)}`).join(', ');
      lines.push(`  fillers:   ${sp('n',num(s.fillers.total))};   ${sp('c',s.fillers.total?`// ${top}`:'// decisive.')}`); }
    lines.push('};');
    const stk=[]; if((s.interrupts||0)>=10) stk.push({svg:S.esc(s.interrupts),x:25,y:461,sc:2.65}); if(s.thanks!=null) stk.push({svg:S.thx(s.thanks),x:431,y:341,sc:2.66});
    return {file:'you.d.ts',dot:C.p,reveal:true,body:codeLines(lines),big:per.map(esc).join('<br>'),bigWord:true,head:H('11','your coding personality.'),
      blurb:d.words?.personaBlurb?esc(cut(d.words.personaBlurb,LIMIT.blurb)):'',right:s.interrupts!=null?`Esc ×${s.interrupts}`:'',stk}; });

  // 12 compiled.json
  cards.push(()=>{ const kv=[]; const add=(k,v,str=true)=>{ if(v!=null&&v!=='') kv.push(`  ${sp('f',`"${k}"`)}:${' '.repeat(Math.max(1,12-k.length))}${str?sp('s',`"${esc(v)}"`):sp('n',esc(v))},`); };
    const m=(s.models||[]).slice().sort((a,b)=>b.replies-a.replies)[0], t=(s.tools||[]).slice().sort((a,b)=>b.count-a.count)[0];
    add('topModel',m&&prettyModel(m.id)); add('topTool',t&&t.name); add('prompts',s.prompts,false); add('activeDays',s.activeDays,false);
    add('peakMonth',x.peakMonth&&MONTHS[+x.peakMonth.slice(5)-1]); add('peakHour',x.peakHour!=null?pad(x.peakHour)+':00':null);
    add('tokens',s.tokens?.total!=null?bigUnits(s.tokens.total):null); add('weightClass',x.tier&&x.tier[1]);
    const per=(d.words?.persona||[]).join(' ').replace(/- /g,'-'); add('persona',per||null);
    return {file:'compiled.json',dot:C.y,body:codeLines(['{',...kv,`  ${sp('c','// all minimums: old chats auto-delete')}`,'}']),big:'EOF',head:H('12','that was your year.'),code:CM('12',`see you in ${+x.year+1}.`),right:'✓ build passed',
      stk:[{svg:S.flower(),x:515,y:-45,sc:2.5},{svg:S.burst(),x:493,y:863,sc:2.35}]}; });

  const out=[]; cards.forEach(f=>{ try{ const c=f(); if(c) out.push(c); }catch(e){ console.warn('card skipped',e); } });
  return out;
}

/* ---------- sticker landing: keep the hand-tuned spot when it is clear, otherwise the nearest clear spot, otherwise hide ---------- */
function placeStickers(slideEl){
  const cardR=card.getBoundingClientRect(), k=cardR.width/1080, rel=q=>[(q.left-cardR.left)/k,(q.top-cardR.top)/k,(q.right-cardR.left)/k,(q.bottom-cardR.top)/k];
  const blocks=[]; const w=document.createTreeWalker(slideEl,NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){ if(!n.textContent.trim()||n.parentElement.closest('.stk')) continue; const r=document.createRange(); r.selectNodeContents(n); for(const q of r.getClientRects()){ const b=rel(q); if(b[2]>b[0]) blocks.push(b); } }
  slideEl.querySelectorAll('.pill,.heat i,.cal i,.commit .dot,.head-tag').forEach(e=>{ const b=rel(e.getBoundingClientRect()); if(b[2]>b[0]) blocks.push(b); });
  const statTop=rel(slideEl.querySelector('.stat').getBoundingClientRect())[1];
  const GAP=28, M=12;
  slideEl.querySelectorAll('.stk').forEach(st=>{
    const v=st.querySelector('svg'), sc=+v.getAttribute('width')/300, inv=v.getScreenCTM().inverse(); let L=1e9,T=1e9,R=-1e9,B=-1e9;
    const add=(X,Y)=>{L=Math.min(L,X);R=Math.max(R,X);T=Math.min(T,Y);B=Math.max(B,Y);};
    v.querySelectorAll('circle,ellipse,rect,path,line,polygon,text').forEach(e=>{ if(e.closest('defs,clipPath,mask,filter')) return; const cs=getComputedStyle(e);
      if(e.tagName!=='text'&&cs.fill==='none'&&cs.stroke==='none') return; if(e.tagName==='rect'&&(e.getAttribute('fill')||'').startsWith('url')) return;
      const m=inv.multiply(e.getScreenCTM()), sw=cs.stroke!=='none'?parseFloat(cs.strokeWidth)/2||0:0, P=(px,py)=>add(m.a*px+m.c*py+m.e,m.b*px+m.d*py+m.f);
      if(e.tagName==='circle'||e.tagName==='ellipse'){ const cx=+e.getAttribute('cx')||0, cy=+e.getAttribute('cy')||0, rx=+(e.getAttribute('r')||e.getAttribute('rx'))+sw, ry=+(e.getAttribute('r')||e.getAttribute('ry'))+sw;
        for(let a=0;a<360;a+=6){ const t=a*Math.PI/180; P(cx+rx*Math.cos(t),cy+ry*Math.sin(t)); } }
      else if(e.tagName==='path'||e.tagName==='polygon'){ const len=e.getTotalLength(); for(let q=0;q<=120;q++){ const p=e.getPointAtLength(len*q/120); P(p.x,p.y); } }
      else { const b=e.getBBox(); [[b.x-sw,b.y-sw],[b.x+b.width+sw,b.y-sw],[b.x-sw,b.y+b.height+sw],[b.x+b.width+sw,b.y+b.height+sw]].forEach(([a,c])=>P(a,c)); } });
    if(L>R) return;
    const ox=L*sc, oy=T*sc, bw=(R-L)*sc, bh=(B-T)*sc, x0=+st.dataset.x, y0=+st.dataset.y;
    const clear=(x,y)=>{ const b=[x+ox,y+oy,x+ox+bw,y+oy+bh]; if(b[0]<M||b[2]>1080-M||b[1]<120+M||b[3]>1848-M) return false;
      if(b[1]<statTop&&b[3]>statTop) return false;                                   // never straddle the divider
      return !blocks.some(q=>b[0]-GAP<q[2]&&b[2]+GAP>q[0]&&b[1]-GAP<q[3]&&b[3]+GAP>q[1]); };
    let best=null; if(clear(x0,y0)) best=[x0,y0];
    else { let bd=1e9; for(let y=120-oy;y<1848-oy-bh;y+=20) for(let x=M-ox;x<1080-M-ox-bw;x+=20){ if(!clear(x,y)) continue; const dd=Math.hypot(x-x0,y-y0); if(dd<bd){bd=dd;best=[x,y];} } }
    if(!best){ st.remove(); return; }
    st.style.left=best[0]+'px'; st.style.top=best[1]+'px';
    const ix=bw*.2, iy=bh*.2;                                                         // the next sticker avoids this one's core; edges may kiss
    blocks.push([best[0]+ox+ix,best[1]+oy+iy,best[0]+ox+bw-ix,best[1]+oy+bh-iy]);
  });
}
