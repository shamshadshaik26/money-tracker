
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CURS=[['INR','₹ Indian rupee','en-IN'],['USD','$ US dollar','en-US'],['EUR','€ Euro','en-IE'],['GBP','£ British pound','en-GB'],['AED','AED Dirham','en-AE'],['SAR','SAR Riyal','en-SA'],['SGD','S$ Singapore dollar','en-SG'],['AUD','A$ Australian dollar','en-AU'],['CAD','C$ Canadian dollar','en-CA'],['JPY','¥ Japanese yen','en-US']];
const curCode=()=>{try{return items.get('cfg').currency||'INR'}catch(e){return 'INR'}};
const curLoc=()=>(CURS.find(c=>c[0]===curCode())||CURS[0])[2];
const nf=()=>new Intl.NumberFormat(curLoc(),{style:'currency',currency:curCode(),currencyDisplay:'narrowSymbol',maximumFractionDigits:0});
const cs=()=>{const p=nf().formatToParts(0).find(x=>x.type==='currency');return p?p.value:''};
const fmt=n=>{n=Math.round(+n||0);return (n<0?'-':'')+nf().format(Math.abs(n))};
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PAL=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'];
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const mlabel=m=>MN[+m.slice(5,7)-1]+' '+m.slice(0,4);
const nid=p=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const DEF={currency:'INR',theme:'auto',accent:'blue',places:['Bank savings','Fixed deposit','Mutual fund app','PPF / EPF','Cash and wallet'],cats:['Rent','Food','Travel','Shopping','Bills','Other'],rules:[]};
const HT=['Stock','Mutual fund','EPF','PPF','Fixed deposit','Gold','Other'];

const items=new Map();
const S={view:'home',mode:'month',m:today().slice(0,7),cmp:null,splitAmt:null};
const all=t=>[...items.values()].filter(x=>x.t===t);
const cfg=()=>Object.assign({},DEF,items.get('cfg')||{});
const catColor=c=>{const i=cfg().cats.indexOf(c);return PAL[(i<0?cfg().cats.length:i)%PAL.length]};

function setStat(t){const e=$('#stat');if(e)e.textContent=t}
const bridge=window.api||null;
let saveT=null,blocked=false;
function snapshot(){return JSON.stringify({app:'money-tracker',v:1,items:[...items.values()]})}
async function persistNow(){
  clearTimeout(saveT);saveT=null;if(blocked)return;
  try{if(bridge)await bridge.save(snapshot());else localStorage.setItem('money-tracker',snapshot());setStat(bridge?'Saved on this computer':'Saved in this browser')}
  catch(e){setStat('Could not save, try again')}
}
function schedule(){setStat('Saving…');clearTimeout(saveT);saveT=setTimeout(persistNow,250)}
async function put(obj){items.set(obj.id,obj);render();schedule()}
async function rm(id){items.delete(id);render();schedule()}
window.addEventListener('beforeunload',()=>{if(saveT)persistNow()});

/* ---------- calculations ---------- */
const txs=()=>all('tx');
function agg(prefix){
  const r={inc:0,sp:0,sv:0,cat:{}};
  for(const x of txs()){
    if(!x.date||!x.date.startsWith(prefix))continue;
    if(x.kind==='income')r.inc+=x.amt;
    else if(x.kind==='spend'){r.sp+=x.amt;r.cat[x.cat]=(r.cat[x.cat]||0)+x.amt}
    else if(x.kind==='save'&&!x.opening&&!x.out)r.sv+=x.amt;
  }
  return r;
}
const gsaved=id=>txs().filter(x=>x.kind==='save'&&x.goalId===id).reduce((a,x)=>a+x.amt,0);
function gplaces(id){const o={};for(const x of txs())if(x.kind==='save'&&x.goalId===id)o[x.place]=(o[x.place]||0)+x.amt;return o}
function unassigned(){let a=0;for(const x of txs()){if(x.kind==='income')a+=x.amt;else if(x.kind==='spend')a-=x.amt;else if(x.kind==='save'&&!x.opening&&!x.out)a-=x.amt}return a}
const goalsTotal=()=>all('goal').reduce((a,g)=>a+gsaved(g.id),0);
const holdTotal=()=>all('hold').reduce((a,h)=>a+(+h.value||0),0);
function monthsWithData(){const s=new Set([today().slice(0,7)]);for(const x of txs())if(x.date)s.add(x.date.slice(0,7));return [...s].sort().reverse()}
function monthsLeft(deadline){if(!deadline)return null;const n=new Date(),a=n.getFullYear()*12+n.getMonth(),b=+deadline.slice(0,4)*12+(+deadline.slice(5,7)-1);return Math.max(b-a,1)}
function alloc(amount){
  const c=cfg();let rem=amount;const out=[];
  for(const r of c.rules){
    const g=items.get(r.goalId);if(!g)continue;
    const have=gsaved(g.id),room=g.target?Math.max(g.target-have,0):Infinity;
    let take=r.type==='rest'?rem:Math.min(+r.amt||0,rem);
    take=Math.max(Math.min(take,room),0);rem-=take;out.push({r,g,take,full:room===0});
  }
  return {out,rem};
}

/* ---------- chart pieces ---------- */
function leg(c,t){return `<span class="sub" style="display:inline-flex;align-items:center;gap:6px"><span class="dot" style="background:${c}"></span>${esc(t)}</span>`}
function stack(parts){
  const tot=parts.reduce((a,p)=>a+p.v,0);if(tot<=0)return '';
  return `<div style="display:flex;gap:2px;border-radius:6px;overflow:hidden;margin-top:12px">${parts.filter(p=>p.v>0).map(p=>`<div title="${esc(p.n)}" style="width:${p.v/tot*100}%;height:26px;background:${p.c}"></div>`).join('')}</div><div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px">${parts.filter(p=>p.v>0).map(p=>leg(p.c,p.n+' '+fmt(p.v))).join('')}</div>`;
}
function donut(parts){
  const tot=parts.reduce((a,p)=>a+p.v,0);if(tot<=0)return '';
  const R=62,C=2*Math.PI*R;let off=0,arcs='';
  for(const p of parts){if(p.v<=0)continue;const L=p.v/tot*C;arcs+=`<circle cx="80" cy="80" r="${R}" fill="none" stroke="${p.c}" stroke-width="22" stroke-dasharray="${Math.max(L-2,0.5).toFixed(1)} ${(C-L+2).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 80 80)"/>`;off+=L}
  return `<svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Spending by category, total ${fmt(tot)}">${arcs}<text x="80" y="76" text-anchor="middle" font-size="12" fill="var(--sub)">Spent</text><text x="80" y="96" text-anchor="middle" font-size="16" font-weight="600" fill="var(--ink)">${fmt(tot)}</text></svg>`;
}
function bars(year){
  const d=[];let mx=0;
  for(let i=1;i<=12;i++){const a=agg(year+'-'+pad(i));d.push(a);mx=Math.max(mx,a.inc,a.sp)}
  if(mx<=0)return '<div class="empty">No data for this year yet.</div>';
  const H=150,k=H/mx;let s='';
  d.forEach((a,i)=>{
    const x=14+i*58,hs=a.sp*k,left=Math.max(a.inc-a.sp,0)*k,sel=S.mode==='month'&&S.m===year+'-'+pad(i+1);
    s+=`<rect x="${x}" y="${H+8-hs}" width="32" height="${hs}" rx="3" fill="var(--or)"/><rect x="${x}" y="${H+6-hs-left}" width="32" height="${left}" rx="3" fill="var(--gr)"/>`;
    s+=`<text x="${x+16}" y="${H+26}" text-anchor="middle" font-size="12" fill="${sel?'var(--ink)':'var(--sub)'}" font-weight="${sel?600:400}">${MN[i]}</text>`;
  });
  return `<svg viewBox="0 0 700 ${H+34}" width="100%" role="img" aria-label="Spent and left over for each month of ${year}">${s}</svg>`;
}
function line(pts){
  if(pts.length<2)return '<div class="empty">The trend appears once you have values for two or more months.</div>';
  const W=700,H=150,mx=Math.max(...pts.map(p=>p.v)),mn=Math.min(...pts.map(p=>p.v)),rg=(mx-mn)||1;
  const xy=pts.map((p,i)=>[20+i*(W-40)/(pts.length-1),H-10-(p.v-mn)/rg*(H-30)]);
  return `<svg viewBox="0 0 ${W} ${H+24}" width="100%" role="img" aria-label="Net worth by month from ${fmt(pts[0].v)} to ${fmt(pts[pts.length-1].v)}"><polyline points="${xy.map(a=>a.join(',')).join(' ')}" fill="none" stroke="#257de0" stroke-width="2.5" stroke-linejoin="round"/>${xy.map((a,i)=>`<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#257de0"/><text x="${a[0]}" y="${H+18}" text-anchor="middle" font-size="12" fill="var(--sub)">${pts[i].l}</text>`).join('')}</svg>`;
}
const tile=(l,v,s,c)=>`<div class="card tile"><div class="sub">${l}</div><div class="v ${c||''}">${v}</div><div class="sub" style="margin-top:2px">${s||''}</div></div>`;

/* ---------- views ---------- */
function vHome(){
  const yr=S.m.slice(0,4),pre=S.mode==='month'?S.m:yr,a=agg(pre),left=a.inc-a.sp;
  const rate=a.inc>0?Math.round(left/a.inc*100)+'%':'-';
  const label=S.mode==='month'?mlabel(S.m):yr;
  const cats=Object.entries(a.cat).sort((x,y)=>y[1]-x[1]);
  const list=txs().filter(x=>x.kind!=='save'&&x.date&&x.date.startsWith(pre)).sort((x,y)=>y.date.localeCompare(x.date)||y.id.localeCompare(x.id)).slice(0,40);
  const none=!txs().some(x=>x.kind==='income'||x.kind==='spend');
  return `<div class="hdr" style="margin-bottom:14px"><div class="chips"><span class="seg chips"><button class="btn ${S.mode==='month'?'on':''}" type="button" data-act="mode" data-v="month" aria-pressed="${S.mode==='month'}">Month</button><button class="btn ${S.mode==='year'?'on':''}" type="button" data-act="mode" data-v="year" aria-pressed="${S.mode==='year'}">Year</button></span></div>
  <div class="chips" style="align-items:center"><button class="btn" type="button" data-act="shift" data-v="-1" aria-label="Previous ${S.mode}">←</button><strong style="min-width:90px;text-align:center">${label}</strong><button class="btn" type="button" data-act="shift" data-v="1" aria-label="Next ${S.mode}">→</button></div></div>
  ${none?'<div class="card empty" style="margin-bottom:16px">Start by adding your income and spending with the + Add button. Everything below fills in from it.</div>':''}
  <div class="hero"><div><div class="hl">Left over in ${label}</div><div class="hv">${fmt(left)}</div><div class="hs">${rate!=='-'?rate+' of your income':'Add income to see your savings rate'}</div></div><div class="hstats"><div><span>Income</span><b>${fmt(a.inc)}</b></div><div><span>Spent</span><b>${fmt(a.sp)}</b></div><div><span>Moved to goals</span><b>${fmt(a.sv)}</b></div></div></div>
  <div class="row" style="margin-top:16px"><div class="card" style="flex:2 1 520px"><div class="hdr"><h2>Each month of ${yr}</h2><div class="chips" style="gap:14px">${leg('var(--or)','Spent')}${leg('var(--gr)','Left over')}</div></div><div style="margin-top:10px">${bars(yr)}</div></div>
  <div class="card" style="flex:1 1 300px"><h2>Where it went</h2>${cats.length?`<div class="chips" style="gap:16px;align-items:center;margin-top:10px"><div style="flex:none">${donut(cats.map(([n,v])=>({n,v,c:catColor(n)})))}</div><div style="flex:1 1 150px">${cats.map(([n,v])=>`<div class="li" style="padding:6px 0"><span class="dot" style="background:${catColor(n)}"></span><span style="flex:1">${esc(n)}</span><span class="sub">${Math.round(v/a.sp*100)}%</span><span style="min-width:72px;text-align:right">${fmt(v)}</span></div>`).join('')}</div></div>`:'<div class="empty">No spending in this period.</div>'}</div></div>
  <div class="card" style="margin-top:16px"><h2>Entries in ${label}</h2>${list.length?list.map(x=>`<div class="li"><span class="dot" style="background:${x.kind==='income'?'var(--gr)':catColor(x.cat)}"></span><div style="flex:1;min-width:0"><div>${esc(x.kind==='income'?(x.note||'Income'):x.cat)}</div><div class="sub">${esc(x.date)}${x.kind==='spend'&&x.note?' · '+esc(x.note):''}</div></div><div class="${x.kind==='income'?'gr':''}" style="font-variant-numeric:tabular-nums">${x.kind==='income'?'+':''}${fmt(x.amt)}</div><button class="btn sm danger" type="button" data-act="deltx" data-id="${esc(x.id)}" aria-label="Delete this entry">Delete</button></div>`).join(''):'<div class="empty">Nothing logged here yet.</div>'}</div>`;
}

function vCompare(){
  const ms=monthsWithData();
  if(!S.cmp){S.cmp=ms.slice(0,2).reverse()}
  S.cmp=S.cmp.filter(m=>ms.includes(m));
  const sel=[...S.cmp].sort();
  const chips=ms.slice().reverse().map(m=>`<button class="btn ${sel.includes(m)?'on':''}" type="button" data-act="cmp" data-v="${m}" aria-pressed="${sel.includes(m)}">${mlabel(m)}</button>`).join('');
  if(!sel.length)return `<div class="chips" role="group" aria-label="Choose months">${chips}</div><div class="card empty" style="margin-top:16px">Pick one or more months above.</div>`;
  const data=sel.map(m=>({m,a:agg(m)}));
  const tot=data.reduce((o,d)=>({inc:o.inc+d.a.inc,sp:o.sp+d.a.sp}),{inc:0,sp:0});
  const cats=[...new Set([...cfg().cats,...data.flatMap(d=>Object.keys(d.a.cat))])];
  const mx=Math.max(1,...data.flatMap(d=>cats.map(c=>d.a.cat[c]||0)));
  const rows=cats.map(c=>`<div style="padding:12px 0;border-top:1px solid var(--line)"><div style="font-weight:500;margin-bottom:6px">${esc(c)}</div>${data.map((d,i)=>{const v=d.a.cat[c]||0;return `<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><div style="width:${Math.max(v/mx*70,v?1:0)}%;height:14px;border-radius:3px;background:${PAL[i%PAL.length]}"></div><span class="sub">${fmt(v)}</span></div>`}).join('')}</div>`).join('');
  const comb={};data.forEach(d=>Object.entries(d.a.cat).forEach(([c,v])=>comb[c]=(comb[c]||0)+v));
  let chg='';
  if(data.length>=2){
    const f=data[0],l=data[data.length-1],ds=l.a.sp-f.a.sp,dl=(l.a.inc-l.a.sp)-(f.a.inc-f.a.sp);
    let big=null,bv=0;cats.forEach(c=>{const d=(l.a.cat[c]||0)-(f.a.cat[c]||0);if(Math.abs(d)>Math.abs(bv)){bv=d;big=c}});
    chg=`<div class="card"><h2>What changed</h2><p style="margin:8px 0 0;line-height:1.7">${mlabel(l.m)} vs ${mlabel(f.m)}: spent ${fmt(Math.abs(ds))} ${ds>=0?'more':'less'}, left over ${fmt(Math.abs(dl))} ${dl>=0?'more':'less'}.${big?`<br>Biggest category change: ${esc(big)} ${bv>=0?'up':'down'} ${fmt(Math.abs(bv))}.`:''}</p></div>`;
  }
  return `<div class="chips" role="group" aria-label="Choose months to compare">${chips}</div>
  <div class="row" style="margin-top:16px">${data.map((d,i)=>`<div class="card tile"><div class="sub" style="display:flex;align-items:center;gap:8px"><span class="dot" style="background:${PAL[i%PAL.length]}"></span>${mlabel(d.m)}</div><div class="v ${d.a.inc-d.a.sp>=0?'gr':'or'}">${fmt(d.a.inc-d.a.sp)}</div><div class="sub">left over · spent ${fmt(d.a.sp)} of ${fmt(d.a.inc)}</div></div>`).join('')}
  ${data.length>1?`<div class="card tile" style="border:2px solid var(--gr)"><div class="sub">${data.length} months together</div><div class="v ${tot.inc-tot.sp>=0?'gr':'or'}">${fmt(tot.inc-tot.sp)}</div><div class="sub">left over · spent ${fmt(tot.sp)} of ${fmt(tot.inc)}</div></div>`:''}</div>
  <div class="row" style="margin-top:16px"><div class="card" style="flex:2 1 520px"><div class="hdr"><h2>Spending by category</h2><div class="chips" style="gap:14px">${data.map((d,i)=>leg(PAL[i%PAL.length],mlabel(d.m))).join('')}</div></div>${rows}</div>
  <div style="flex:1 1 300px;display:flex;flex-direction:column;gap:16px"><div class="card"><h2>Spending together</h2>${stack(Object.entries(comb).sort((a,b)=>b[1]-a[1]).map(([n,v])=>({n,v,c:catColor(n)})))||'<div class="empty">No spending.</div>'}</div>${chg}</div></div>`;
}

function vGoals(){
  const c=cfg(),gs=all('goal').sort((a,b)=>(a.name||'').localeCompare(b.name||'')),un=unassigned();
  const cards=gs.map(g=>{
    const s=gsaved(g.id),p=g.target?Math.min(s/g.target*100,100):0,ml=monthsLeft(g.deadline);
    const need=g.target&&ml?Math.max(g.target-s,0)/ml:null;
    const rule=c.rules.find(r=>r.goalId===g.id),plan=rule&&rule.type==='fixed'?+rule.amt:null;
    let badge='';
    if(g.target&&s>=g.target)badge='<span class="badge ok">✓ Done</span>';
    else if(need!=null&&plan!=null)badge=plan>=need-1?'<span class="badge ok">✓ On track</span>':'<span class="badge bad">! Behind</span>';
    return `<div class="card" style="flex:1 1 320px"><div class="hdr"><h2>${esc(g.name)}</h2>${badge}</div>
    <div style="display:flex;align-items:baseline;gap:8px;margin-top:8px"><span style="font-size:24px;font-weight:600;font-variant-numeric:tabular-nums">${fmt(s)}</span><span class="sub">${g.target?'of '+fmt(g.target):'no target'}</span></div>
    ${g.target?`<div class="bar" style="margin-top:10px" role="img" aria-label="${Math.round(p)} percent saved"><i style="width:${p}%"></i></div>`:''}
    <div class="sub" style="margin-top:8px">${g.target?Math.round(p)+'% done':''}${g.deadline?' · by '+mlabel(g.deadline):''}${need!=null?' · needs '+fmt(need)+' a month':''}${plan!=null?' · plan '+fmt(plan):''}</div>
    <div class="chips" style="margin-top:12px"><button class="btn sm pri" type="button" data-act="money" data-id="${esc(g.id)}">Add or take out money</button><button class="btn sm" type="button" data-act="editgoal" data-id="${esc(g.id)}">Edit</button><button class="btn sm danger" type="button" data-act="delgoal" data-id="${esc(g.id)}">Delete</button></div></div>`}).join('');
  const places=[...new Set([...c.places,...gs.flatMap(g=>Object.keys(gplaces(g.id)))])];
  const colTot=places.map(p=>gs.reduce((a,g)=>a+(gplaces(g.id)[p]||0),0));
  const tbl=gs.length?`<div style="overflow-x:auto;margin-top:10px"><table style="min-width:520px"><caption class="sub" style="text-align:left;padding-bottom:6px">Each row is a goal, each column is a bank, app or account.</caption><thead><tr><th>Goal</th>${places.map(p=>`<th>${esc(p)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${gs.map(g=>{const gp=gplaces(g.id);return `<tr><td style="font-weight:500">${esc(g.name)}</td>${places.map(p=>`<td>${gp[p]?fmt(gp[p]):'-'}</td>`).join('')}<td style="font-weight:600">${fmt(gsaved(g.id))}</td></tr>`}).join('')}<tr><td style="font-weight:600;border:0">Total</td>${colTot.map(v=>`<td style="font-weight:600;border:0">${fmt(v)}</td>`).join('')}<td style="font-weight:600;border:0">${fmt(goalsTotal())}</td></tr></tbody></table></div>`:'';
  return `<div class="hdr" style="margin-bottom:14px"><div class="sub">What you are saving for, and where each goal\'s money sits.</div><button class="btn pri" type="button" data-act="newgoal">+ New goal</button></div>
  <div class="row">${tile('Total in goals',fmt(goalsTotal()),gs.length+' goals','gr')}${tile('Left over, not in a goal yet',fmt(Math.max(un,0)),un>0?'<button class="btn sm" type="button" data-act="gosplit">Split it with auto-split</button>':'All of your leftover money is assigned')}</div>
  ${gs.length?`<div class="row" style="margin-top:16px">${cards}</div>
  <div class="card" style="margin-top:16px"><h2>Where each goal is held</h2>${stack(places.map((p,i)=>({n:p,v:colTot[i],c:PAL[i%PAL.length]})))}${tbl}</div>`:'<div class="card empty" style="margin-top:16px">Make your first goal, such as an emergency fund or a trip. You can enter what you have already saved and where it is kept.</div>'}`;
}

function splitPreview(){
  const amt=+S.splitAmt||0,r=alloc(amt),c=cfg();
  if(!c.rules.length)return '<div class="empty">Add a rule first.</div>';
  return `<table><thead><tr><th>Goal</th><th>Gets</th><th>Goes to</th></tr></thead><tbody>${r.out.map(o=>`<tr><td>${esc(o.g.name)}${o.full?' <span class="sub">(full)</span>':''}</td><td style="font-weight:600">${fmt(o.take)}</td><td>${esc(o.r.place)}</td></tr>`).join('')}<tr><td class="sub" style="border:0">Not assigned</td><td style="border:0" class="${r.rem>0?'or':''}">${fmt(r.rem)}</td><td style="border:0"></td></tr></tbody></table><div class="chips" style="margin-top:14px"><button class="btn pri" type="button" data-act="applysplit"${amt>0?'':' disabled'}>Apply this split</button></div><p class="sub" style="margin:10px 0 0">This only updates your tracker. It does not move real money between your accounts.</p>`;
}
function vSplit(){
  const c=cfg(),gs=all('goal');
  if(S.splitAmt==null)S.splitAmt=Math.max(Math.round(unassigned()),0)||'';
  const free=gs.filter(g=>!c.rules.some(r=>r.goalId===g.id));
  const rows=c.rules.map((r,i)=>{const g=items.get(r.goalId);if(!g)return '';return `<div class="li" style="flex-wrap:wrap"><span class="badge" style="background:var(--ink);color:var(--bg)">${i+1}</span><div style="flex:1 1 150px;font-weight:600">${esc(g.name)}</div>
  <select data-chg="type" data-i="${i}" aria-label="Rule type for ${esc(g.name)}" style="min-height:44px;border-radius:10px;border:1px solid var(--btn);background:var(--bg);padding:0 8px"><option value="fixed"${r.type==='fixed'?' selected':''}>Fixed amount</option><option value="rest"${r.type==='rest'?' selected':''}>Everything left</option></select>
  ${r.type==='fixed'?`<input type="number" inputmode="decimal" min="0" value="${+r.amt||0}" data-chg="amt" data-i="${i}" aria-label="Amount for ${esc(g.name)}" style="width:110px;min-height:44px;border-radius:10px;border:1px solid var(--btn);background:var(--bg);padding:0 8px">`:''}
  <select data-chg="place" data-i="${i}" aria-label="Held in, for ${esc(g.name)}" style="min-height:44px;border-radius:10px;border:1px solid var(--btn);background:var(--bg);padding:0 8px">${c.places.map(p=>`<option${p===r.place?' selected':''}>${esc(p)}</option>`).join('')}</select>
  <button class="btn sm" type="button" data-act="rup" data-i="${i}" aria-label="Move up"${i?'':' disabled'}>↑</button><button class="btn sm" type="button" data-act="rdn" data-i="${i}" aria-label="Move down"${i<c.rules.length-1?'':' disabled'}>↓</button><button class="btn sm danger" type="button" data-act="rdel" data-i="${i}" aria-label="Remove rule">Remove</button></div>`}).join('');
  return `<div class="sub" style="margin-bottom:14px">Rules fill goal 1 first, then 2, and so on. A goal that reaches its target passes the extra to the next one.</div>
  <div class="card"><div class="hdr"><h2>Rules, in order</h2>${free.length?`<button class="btn" type="button" data-act="addrule">+ Add rule</button>`:''}</div>${rows||`<div class="empty">${gs.length?'No rules yet. Add one for each goal.':'Create a goal on the Goals tab first.'}</div>`}</div>
  <div class="card" style="margin-top:16px"><h2>Try a split</h2><label class="sub" for="samt" style="display:block;margin-top:10px">Amount to split (${cs()})</label><input id="samt" type="number" inputmode="decimal" min="0" value="${esc(S.splitAmt)}" style="width:100%;max-width:240px;min-height:44px;margin:4px 0 14px;border-radius:10px;border:1px solid var(--btn);background:var(--bg);padding:0 10px"><div id="prev">${splitPreview()}</div></div>`;
}

function vWealth(){
  const hs=all('hold').sort((a,b)=>(+b.value||0)-(+a.value||0)),ht=holdTotal(),gt=goalsTotal();
  const inv=hs.reduce((a,h)=>a+(+h.invested||0),0),withInv=hs.filter(h=>+h.invested>0),gain=withInv.reduce((a,h)=>a+(h.value-h.invested),0);
  const types=[...new Set(hs.map(h=>h.type))];
  const parts=[{n:'Savings in goals',v:gt,c:'#6B7280'},...types.map((t,i)=>({n:t,v:hs.filter(h=>h.type===t).reduce((a,h)=>a+(+h.value||0),0),c:PAL[i%PAL.length]}))];
  const pts=[];const now=new Date();
  for(let i=11;i>=0;i--){
    const d=new Date(now.getFullYear(),now.getMonth()-i+1,0),end=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    let v=txs().filter(x=>x.kind==='save'&&x.date<=end).reduce((a,x)=>a+x.amt,0),any=v!==0;
    for(const h of hs){const hh=(h.hist||[]).filter(e=>e.d<=end).sort((a,b)=>a.d.localeCompare(b.d));if(hh.length){v+=hh[hh.length-1].v;any=true}}
    if(any)pts.push({v,l:MN[d.getMonth()]});
  }
  return `<div class="hdr" style="margin-bottom:14px"><div class="sub">Type in the current value of your stocks, PF and other holdings. Update them when you like.</div><button class="btn pri" type="button" data-act="newhold">+ Add holding</button></div>
  <div class="row">${tile('Net worth',fmt(gt+ht),'goal savings plus holdings','gr')}${tile('Holdings',fmt(ht),hs.length+' items')}${tile('Gain or loss',withInv.length?fmt(gain):'-',withInv.length?'on holdings with an invested amount':'add an invested amount to see this',gain>=0?'gr':'or')}</div>
  <div class="row" style="margin-top:16px"><div class="card" style="flex:2 1 520px"><h2>Net worth by month</h2><div style="margin-top:10px">${line(pts)}</div></div><div class="card" style="flex:1 1 300px"><h2>What it is made of</h2>${stack(parts)||'<div class="empty">Nothing yet.</div>'}</div></div>
  <div class="card" style="margin-top:16px"><h2>Holdings</h2>${hs.length?hs.map(h=>{const g=+h.invested>0?h.value-h.invested:null;return `<div class="li" style="flex-wrap:wrap"><div style="flex:1 1 180px;min-width:0"><div style="font-weight:600">${esc(h.name)}</div><div class="sub">${esc(h.type)} · updated ${esc((h.hist&&h.hist.length?h.hist[h.hist.length-1].d:''))}</div></div><div style="text-align:right;font-variant-numeric:tabular-nums"><div style="font-weight:600">${fmt(h.value)}</div>${g!=null?`<div class="sub ${g>=0?'gr':'or'}">${g>=0?'+':''}${fmt(g)} on ${fmt(h.invested)}</div>`:''}</div><div class="chips"><button class="btn sm" type="button" data-act="updhold" data-id="${esc(h.id)}">Update value</button><button class="btn sm danger" type="button" data-act="delhold" data-id="${esc(h.id)}" aria-label="Delete ${esc(h.name)}">Delete</button></div></div>`}).join(''):'<div class="empty">No holdings yet. Add a stock, your EPF or PPF balance, or anything else you want to follow.</div>'}</div>`;
}

const ICONS={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',compare:'<path d="M5 21V10M12 21V4M19 21v-8"/>',goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',split:'<path d="M12 3v7M12 10l-6 7M12 10l6 7M6 17v4M18 17v4"/>',wealth:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const TITLES={home:'Overview',compare:'Compare months',goals:'Goals',split:'Auto-split',wealth:'Holdings and net worth'};
const THEMES=[['auto','Match system'],['light','Light'],['sand','Sand'],['ocean','Ocean'],['mint','Mint'],['dark','Dark'],['midnight','Midnight'],['forest','Forest']];
const ACCENTS=[['blue','#2563EB'],['teal','#0F766E'],['violet','#7C3AED'],['rose','#E11D48'],['amber','#B45309'],['green','#15803D']];
function applyTheme(){
  const c=cfg();let t=c.theme;
  if(t==='auto')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  document.documentElement.dataset.theme=t;document.documentElement.dataset.accent=c.accent;
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
function render(){
  applyTheme();
  const V=Object.keys(TITLES);
  $('#nav').innerHTML=V.map(k=>`<button type="button" class="navbtn" data-act="view" data-v="${k}"${S.view===k?' aria-current="page"':''}>${ico(k)}<span>${k==='home'?'Home':k==='compare'?'Compare':k==='goals'?'Goals':k==='split'?'Auto-split':'Holdings'}</span></button>`).join('');
  $('#title').textContent=TITLES[S.view];
  const f={home:vHome,compare:vCompare,goals:vGoals,split:vSplit,wealth:vWealth}[S.view];
  const fe=document.activeElement;
  if(fe&&fe.matches&&fe.matches('#main input')&&S.view==='split')return;
  $('#main').innerHTML=f();
}

/* ---------- modals ---------- */
function modal(title,body,onSubmit,okText){
  $('#modal').innerHTML=`<div class="ov" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form class="modal" id="mf"><h2>${esc(title)}</h2>${body}<div class="err" id="err" role="alert"></div><div class="chips" style="margin-top:8px"><button class="btn pri" type="submit">${esc(okText||'Save')}</button><button class="btn" type="button" data-act="close">Cancel</button></div></form></div>`;
  $('#mf').addEventListener('submit',async e=>{e.preventDefault();const fd=Object.fromEntries(new FormData(e.target));const r=await onSubmit(fd);if(r)$('#err').textContent=r;else closeModal()});
  const i=$('#mf input,#mf select');if(i)i.focus();
}
const closeModal=()=>{$('#modal').innerHTML=''};
const newable=(name,list,sel)=>`<select name="${name}" data-newable>${opts(list,sel)}<option value="__new__">+ Add new…</option></select><input name="${name}_new" class="field" maxlength="30" placeholder="Type the new name" style="display:none" aria-label="New name">`;
async function resolveNew(f,name,key){
  let v=f[name];if(v!=='__new__')return v;
  v=(f[name+'_new']||'').trim();if(!v)return null;
  const c=cfg();if(!c[key].includes(v))await put(Object.assign({},c,{id:'cfg',t:'cfg',[key]:[...c[key],v]}));
  return v;
}
const opts=(a,sel)=>a.map(x=>`<option${x===sel?' selected':''}>${esc(x)}</option>`).join('');
const num=v=>{const n=parseFloat(String(v).replace(/,/g,''));return isFinite(n)?n:NaN};

function addTx(){
  const c=cfg();
  modal('Add an entry',`<label>Type<select name="kind" id="kk"><option value="spend">Spending</option><option value="income">Income</option></select></label>
  <label>Amount (${cs()})<input name="amt" type="number" inputmode="decimal" min="0" step="any" required></label>
  <label id="catl">Category${newable('cat',c.cats)}</label>
  <label>Date<input name="date" type="date" value="${today()}" required></label>
  <label>Note (optional)<input name="note" maxlength="80"></label>`,
  async f=>{const a=num(f.amt);if(!(a>0))return 'Enter an amount above zero.';if(!f.date)return 'Pick a date.';
    const cat=f.kind==='spend'?await resolveNew(f,'cat','cats'):'';if(f.kind==='spend'&&!cat)return 'Type a name for the new category.';
    await put({id:nid('tx'),t:'tx',kind:f.kind,amt:a,cat:cat,date:f.date,note:f.note||''});
    S.m=f.date.slice(0,7);},'Add');
  $('#kk').addEventListener('change',e=>{$('#catl').style.display=e.target.value==='spend'?'':'none'});
}
function goalForm(g){
  const c=cfg();
  modal(g?'Edit goal':'New goal',`<label>Name<input name="name" maxlength="40" required value="${esc(g&&g.name)}"></label>
  <label>Target (${cs()}), optional<input name="target" type="number" inputmode="decimal" min="0" step="any" value="${g&&g.target||''}"></label>
  <label>Finish by, optional<input name="deadline" type="month" value="${esc(g&&g.deadline)}"></label>
  ${g?'':`<label>Already saved (${cs()})<input name="start" type="number" inputmode="decimal" min="0" step="any" value="0"></label><label>Held in${newable('place',c.places)}</label>`}`,
  async f=>{if(!f.name.trim())return 'Give the goal a name.';let pl=f.place;if(!g&&num(f.start)>0){pl=await resolveNew(f,'place','places');if(!pl)return 'Type a name for the new place.'}const t=f.target?num(f.target):0;if(f.target&&!(t>=0))return 'Target must be a number.';
    const id=g?g.id:nid('goal');await put(Object.assign({},g||{},{id,t:'goal',name:f.name.trim(),target:t||0,deadline:f.deadline||''}));
    const s=num(f.start);if(!g&&s>0)await put({id:nid('tx'),t:'tx',kind:'save',goalId:id,amt:s,place:pl,date:today(),opening:true,note:'Starting amount'});});
}
function moneyForm(id){
  const g=items.get(id),c=cfg();
  modal('Money in '+g.name,`<label>Action<select name="dir"><option value="in">Add money</option><option value="out">Take money out</option></select></label>
  <label>Amount (${cs()})<input name="amt" type="number" inputmode="decimal" min="0" step="any" required></label>
  <label>Held in${newable('place',c.places)}</label><label>Date<input name="date" type="date" value="${today()}" required></label>
  <p class="sub" style="margin:10px 0 0">Taking money out only lowers this goal. Log the spending separately if you want it counted as spending.</p>`,
  async f=>{const a=num(f.amt);if(!(a>0))return 'Enter an amount above zero.';const pl=await resolveNew(f,'place','places');if(!pl)return 'Type a name for the new place.';
    await put({id:nid('tx'),t:'tx',kind:'save',goalId:id,amt:f.dir==='out'?-a:a,place:pl,date:f.date,out:f.dir==='out'||undefined,note:f.dir==='out'?'Taken out':'Added'});},'Save');
}
function holdForm(h,upd){
  if(upd)return modal('Update '+h.name,`<label>Current value (${cs()})<input name="value" type="number" inputmode="decimal" min="0" step="any" required value="${h.value}"></label>${h.invested?`<label>Amount invested (${cs()})<input name="invested" type="number" inputmode="decimal" min="0" step="any" value="${h.invested}"></label>`:''}`,
    async f=>{const v=num(f.value);if(!(v>=0))return 'Enter the current value.';const hist=(h.hist||[]).filter(e=>e.d!==today());hist.push({d:today(),v});
      await put(Object.assign({},h,{value:v,invested:f.invested!=null?(num(f.invested)||0):h.invested,hist:hist.slice(-60)}));});
  modal('Add a holding',`<label>Name<input name="name" maxlength="40" required placeholder="For example, Reliance shares or EPF"></label>
  <label>Type<select name="type">${opts(HT)}</select></label>
  <label>Current value (${cs()})<input name="value" type="number" inputmode="decimal" min="0" step="any" required></label>
  <label>Amount invested (${cs()}), optional<input name="invested" type="number" inputmode="decimal" min="0" step="any"></label>`,
  async f=>{const v=num(f.value);if(!f.name.trim())return 'Give it a name.';if(!(v>=0))return 'Enter the current value.';
    await put({id:nid('hold'),t:'hold',name:f.name.trim(),type:f.type,value:v,invested:num(f.invested)||0,hist:[{d:today(),v}]});});
}
function ruleForm(){
  const c=cfg(),free=all('goal').filter(g=>!c.rules.some(r=>r.goalId===g.id));
  modal('Add a rule',`<label>Goal<select name="g">${free.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label>
  <label>Rule<select name="type"><option value="fixed">Fixed amount</option><option value="rest">Everything left</option></select></label>
  <label>Amount (${cs()}), for fixed<input name="amt" type="number" inputmode="decimal" min="0" step="any"></label>
  <label>Held in${newable('place',c.places)}</label>`,
  async f=>{if(f.type==='fixed'&&!(num(f.amt)>0))return 'Enter an amount for a fixed rule.';const pl=await resolveNew(f,'place','places');if(!pl)return 'Type a name for the new place.';
    const c2=cfg();await put(Object.assign({},c2,{id:'cfg',t:'cfg',rules:[...c2.rules,{goalId:f.g,type:f.type,amt:num(f.amt)||0,place:pl}]}));});
}
async function setRules(rules){const c=cfg();await put(Object.assign({},c,{id:'cfg',t:'cfg',rules}))}
const lrow=v=>`<div class="lrow"><input class="field" value="${esc(v)}" data-old="${esc(v)}" maxlength="30" aria-label="Name"><button type="button" class="btn sm danger" data-act="delrow">Remove</button></div>`;
const editor=(id,title,arr,add)=>`<div class="sub" style="margin-top:14px">${title}</div><div id="${id}">${arr.map(lrow).join('')}</div><button class="btn sm" type="button" data-act="addrow" data-for="${id}" style="margin-top:8px">+ ${add}</button>`;
const rowsOf=sel=>[...document.querySelectorAll(sel+' .lrow input')].map(i=>({old:i.dataset.old||'',nw:i.value.trim()}));
function readList(rs){const list=[],ren={};for(const r of rs){if(!r.nw||list.includes(r.nw))continue;list.push(r.nw);if(r.old&&r.old!==r.nw)ren[r.old]=r.nw}return {list,ren}}
function settings(){
  const c=cfg();
  modal('Settings and backup',`<label style="display:block;margin-top:12px">Currency<select name="currency">${CURS.map(([k,n])=>`<option value="${k}"${c.currency===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <div class="sub" style="margin-top:4px">Changes the symbol only. Your numbers are not converted.</div>
  <div class="sub" style="margin-top:12px">Theme</div>
  <div class="themes" role="group" aria-label="Theme">${THEMES.map(([k,n])=>`<button type="button" class="swatch" data-act="theme" data-v="${k}" aria-pressed="${c.theme===k}"><i data-t="${k}"></i>${n}</button>`).join('')}</div>
  <div class="sub" style="margin-top:12px">Accent colour</div>
  <div class="chips" style="margin-top:6px" role="group" aria-label="Accent colour">${ACCENTS.map(([k,h])=>`<button type="button" class="acc" data-act="accent" data-v="${k}" aria-pressed="${c.accent===k}" aria-label="${k}" style="background:${h}"></button>`).join('')}</div>
  ${editor('ed-cats','Spending categories',c.cats,'Add category')}
  ${editor('ed-places','Places where money is held (bank, app, account)',c.places,'Add place')}
  <div class="sub" style="margin-top:6px">Renaming a name also updates your past entries. Removing one keeps past entries as they are.</div>
  <div class="sub" style="margin-top:16px">Backup. Your data lives in one file on this computer. Save a copy now and then, and restore it on a new computer.</div>
  <div class="chips" style="margin-top:8px"><button class="btn sm" type="button" data-act="dl">Back up now</button><button class="btn sm" type="button" data-act="import">Restore from backup</button>${bridge?'<button class="btn sm" type="button" data-act="folder">Show data file</button>':''}</div>
  <div class="sub" style="margin-top:16px">Money Tracker. MIT licence. Copyright 2026 Shamshad Shaik.</div>`,
  async f=>{
    const C=readList(rowsOf('#ed-cats')),P=readList(rowsOf('#ed-places'));
    if(!C.list.length||!P.list.length)return 'Keep at least one category and one place.';
    for(const x of txs()){const y=Object.assign({},x);let ch=false;if(x.cat&&C.ren[x.cat]){y.cat=C.ren[x.cat];ch=true}if(x.place&&P.ren[x.place]){y.place=P.ren[x.place];ch=true}if(ch)items.set(y.id,y)}
    const c2=cfg(),rules=c2.rules.map(r=>P.ren[r.place]?Object.assign({},r,{place:P.ren[r.place]}):r);
    await put(Object.assign({},c2,{id:'cfg',t:'cfg',cats:C.list,places:P.list,rules,currency:f.currency||c2.currency}));
  },'Save');
}
const backupDoc=snapshot;
function doImport(){
  modal('Restore from backup',`<p class="sub" style="margin:8px 0 0">Choose a backup file you saved earlier. Nothing changes until you press Restore.</p><label>Backup file<input type="file" id="bf" accept=".json,application/json"></label><label>Or paste its text<textarea name="txt" rows="3"></textarea></label>
  <label>How to restore<select name="how"><option value="merge">Merge with what is here now</option><option value="replace">Replace everything with the backup</option></select></label>`,
  async f=>{let d;try{d=JSON.parse(f.txt||'')}catch(e){return 'Choose a file or paste a valid backup.'}
    if(!d||d.app!=='money-tracker'||!Array.isArray(d.items))return 'That is not a backup from this app.';
    const ok=d.items.filter(o=>o&&typeof o.id==='string'&&/^[A-Za-z0-9_.~:@+-]{1,100}$/.test(o.id)&&typeof o.t==='string');
    if(f.how==='replace')items.clear();
    ok.forEach(o=>items.set(o.id,o));blocked=false;render();await persistNow();setStat('Restored '+ok.length+' entries');},'Restore');
  $('#bf').addEventListener('change',async e=>{const fl=e.target.files[0];if(fl){const t=await fl.text();document.querySelector('#mf textarea[name=txt]').value=t}});
}

/* ---------- events ---------- */
const A={
  view:d=>{S.view=d.v;render()},
  mode:d=>{S.mode=d.v;render()},
  shift:d=>{const k=+d.v;if(S.mode==='month'){let y=+S.m.slice(0,4),m=+S.m.slice(5,7)+k;if(m>12){m=1;y++}if(m<1){m=12;y--}S.m=y+'-'+pad(m)}else S.m=(+S.m.slice(0,4)+k)+S.m.slice(4);render()},
  cmp:d=>{const s=new Set(S.cmp||[]);s.has(d.v)?s.delete(d.v):s.add(d.v);S.cmp=[...s];render()},
  addtx:addTx,settings,close:closeModal,import:doImport,
  
  newgoal:()=>goalForm(),editgoal:d=>goalForm(items.get(d.id)),
  
  money:d=>moneyForm(d.id),
  gosplit:()=>{S.splitAmt=Math.max(Math.round(unassigned()),0);S.view='split';render()},
  addrule:ruleForm,
  rup:d=>{const r=[...cfg().rules],i=+d.i;if(i>0){[r[i-1],r[i]]=[r[i],r[i-1]];setRules(r)}},
  rdn:d=>{const r=[...cfg().rules],i=+d.i;if(i<r.length-1){[r[i+1],r[i]]=[r[i],r[i+1]];setRules(r)}},
  rdel:d=>{const r=[...cfg().rules];r.splice(+d.i,1);setRules(r)},
  applysplit:async()=>{const amt=+S.splitAmt||0;if(!(amt>0))return;const r=alloc(amt);for(const o of r.out)if(o.take>0)await put({id:nid('tx'),t:'tx',kind:'save',goalId:o.g.id,amt:o.take,place:o.r.place,date:today(),note:'Auto-split'});S.splitAmt='';setStat('Split applied');S.view='goals';render()},
  newhold:()=>holdForm(),updhold:d=>holdForm(items.get(d.id),true),
  dl:async()=>{
    const name='money-backup-'+today()+'.json';
    if(bridge){const p=await bridge.exportBackup(snapshot(),name);setStat(p?'Backup saved':'Backup cancelled');return}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setStat('Backup downloaded');
  },
  folder:()=>bridge&&bridge.showDataFile(),
  addrow:d=>{const box=document.getElementById(d.for);box.insertAdjacentHTML('beforeend',lrow(''));box.lastElementChild.querySelector('input').focus()},
  delrow:(d,b)=>{b.closest('.lrow').remove()},
  theme:async d=>{await put(Object.assign({},cfg(),{id:'cfg',t:'cfg',theme:d.v}));document.querySelectorAll('[data-act=theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===d.v))},
  accent:async d=>{await put(Object.assign({},cfg(),{id:'cfg',t:'cfg',accent:d.v}));document.querySelectorAll('[data-act=accent]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===d.v))}
};
/* inline confirm: the sandbox ignores confirm() */
let pending=null;
function ask(msg,fn){
  $('#modal').innerHTML=`<div class="ov" role="alertdialog" aria-modal="true" aria-label="${esc(msg)}"><div class="modal"><h2>${esc(msg)}</h2><div class="chips" style="margin-top:16px"><button class="btn pri" type="button" data-act="yes">Yes, do it</button><button class="btn" type="button" data-act="close">Cancel</button></div></div></div>`;
  pending=fn;
}
A.yes=async()=>{const f=pending;pending=null;closeModal();if(f)await f()};
A.deltx=(d=>ask('Delete this entry?',()=>rm(d.id)));
A.delhold=(d=>ask('Delete this holding?',()=>rm(d.id)));
A.delgoal=(d=>ask('Delete this goal and its money history?',async()=>{for(const x of txs())if(x.goalId===d.id)await rm(x.id);await setRules(cfg().rules.filter(r=>r.goalId!==d.id));await rm(d.id)}));

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&A[b.dataset.act]){e.preventDefault();A[b.dataset.act](b.dataset,b)}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&'newable' in t.dataset){const n=t.nextElementSibling;n.style.display=t.value==='__new__'?'':'none';if(t.value==='__new__')n.focus()}});
document.addEventListener('change',async e=>{
  const t=e.target;if(!t.dataset||!t.dataset.chg)return;
  const r=cfg().rules.map(x=>Object.assign({},x)),i=+t.dataset.i,k=t.dataset.chg;
  r[i][k]=k==='amt'?(num(t.value)||0):t.value;await setRules(r);
});
document.addEventListener('input',e=>{if(e.target.id==='samt'){S.splitAmt=e.target.value;const p=$('#prev');if(p)p.innerHTML=splitPreview()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

/* ---------- start ---------- */
(async()=>{
  let txt=null;
  try{txt=bridge?await bridge.load():localStorage.getItem('money-tracker')}catch(e){}
  if(txt){try{const d=JSON.parse(txt);(d.items||[]).forEach(o=>{if(o&&o.id)items.set(o.id,o)})}catch(e){blocked=true;setStat('Data file unreadable: restore a backup')}}
  render();
  if(!blocked)setStat(bridge?'Saved on this computer':'Saved in this browser');
})();
