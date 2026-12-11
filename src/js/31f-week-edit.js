/* ---- adjust the week: drag every day, rest days included; live check for two hard days in a row; one-tap proposal;
   «Can't today»: the app rearranges the rest of the week itself (the most important session is kept, a less important one is dropped) ---- */
const sessPrio=s=>!s||s.type==='rest'?0:s.type==='race'?9:s.type==='test'||s.type==='mptest'?8:s.type==='long'?6:s.quality?5:s.optional?1:s.type==='alt'?1:3;
const restLike=s=>!s||s.type==='rest';
// days of the week that may move: from today on, not logged, no race
function wkMovable(mon){const t=today();return[0,1,2,3,4,5,6].map(i=>{const d=addD(mon,i),s=planSession(d);return{d,i,s,lock:d<t||!!S.logs[d]||!!(s&&s.type==='race')}})}
// conflicts of an arrangement: a hard day next to another hard day (also across the week borders)
function wkConflicts(mon,arr){const at=i=>{if(i>=0&&i<7)return arr[i];const d=addD(mon,i),l=S.logs[d];return l&&l.done?l.s:planSession(d)},bad=new Set();
  for(let i=0;i<7;i++){if(!isHard(arr[i]))continue;if(isHard(at(i-1))||isHard(at(i+1)))bad.add(i)}return bad}
// proposal: the conflict-free arrangement closest to the draft (fewest days changed), important sessions kept
function wkPropose(mon,arr,locked){const free=[...Array(7).keys()].filter(i=>!locked[i]),items=free.map(i=>arr[i]);let best=null;
  const perm=(a,k=0)=>{if(k===a.length){const o=arr.slice();free.forEach((i,j)=>o[i]=a[j]);const c=wkConflicts(mon,o).size,ch=free.filter((i,j)=>a[j]!==arr[i]).length,sc=c*100+ch;if(!best||sc<best.sc)best={sc,o,c};return}
    for(let i=k;i<a.length;i++){[a[k],a[i]]=[a[i],a[k]];perm(a,k+1);[a[k],a[i]]=[a[i],a[k]]}};
  if(free.length<=7)perm(items.slice());return best&&best.c===0?best.o:null}
function wkOpen(mon){const D=wkMovable(mon);ui.wk={mon,arr:D.map(x=>x.s||null),lock:D.map(x=>x.lock),orig:D.map(x=>x.s||null),pick:null,drop:[]};ui.sheet={kind:'week'};renderSheet()}
function wkMove(from,to){const W0=ui.wk;if(from===to||W0.lock[from]||W0.lock[to])return;const a=W0.arr;[a[from],a[to]]=[a[to],a[from]];W0.pick=null;renderSheet()}
// «can't today»: today becomes a rest day, its session moves to a later free day; if there is none, the least important session gives way
function wkCantToday(){const W0=ui.wk,t=today(),ti=daysBetween(W0.mon,t);if(ti<0||ti>6||W0.lock[ti]||restLike(W0.arr[ti]))return;
  const a=W0.arr,later=[...Array(7).keys()].filter(i=>i>ti&&!W0.lock[i]);if(!later.length){W0.drop.push(ti);a[ti]=null;renderSheet();return}
  const rest=later.filter(i=>restLike(a[i]));
  if(rest.length){let best=null;for(const r of rest){const o=a.slice();o[r]=o[ti];o[ti]=null;const p=wkPropose(W0.mon,o,W0.lock.map((l,i)=>l||i===ti))||o,c=wkConflicts(W0.mon,p).size,sc=c*100+[...Array(7).keys()].filter(i=>p[i]!==a[i]).length;if(!best||sc<best.sc)best={sc,p}}W0.arr=best.p}
  else{const lo=later.reduce((m,i)=>sessPrio(a[i])<sessPrio(a[m])?i:m,later[0]);
    if(sessPrio(a[lo])>=sessPrio(a[ti])){a[ti]=null;W0.drop.push(ti)}else{W0.drop.push(lo);a[lo]=a[ti];a[ti]=null;const p=wkPropose(W0.mon,a,W0.lock.map((l,i)=>l||i===ti));if(p)W0.arr=p}}
  renderSheet()}
// save: the arrangement becomes swaps (re-applied after every rebuild) plus dropped days
function wkSave(){const W0=ui.wk,cur=W0.orig.slice(),sw=[];
  for(let i=0;i<7;i++){if(W0.drop.includes(i)&&!W0.arr[i])continue;if(cur[i]===W0.arr[i])continue;const j=cur.findIndex((x,k)=>k>i&&x===W0.arr[i]);if(j<0)continue;sw.push({a:addD(W0.mon,i),b:addD(W0.mon,j)});[cur[i],cur[j]]=[cur[j],cur[i]]}
  sw.forEach(x=>swapDays(x.a,x.b));S.swaps=(S.swaps||[]).concat(sw);
  const dr=[...Array(7).keys()].filter(i=>!W0.arr[i]&&cur[i]&&!restLike(cur[i])).map(i=>addD(W0.mon,i));
  if(dr.length){S.drops=(S.drops||[]).concat(dr.map(d=>({d,at:Date.now()})));applyDrops()}
  save();ui.wk=null;ui.sheet=null;render();toast(T('Woche angepasst','Week adjusted'))}
function applyDrops(){const cur=monday(today());S.drops=(S.drops||[]).filter(x=>x.d>=cur);S.drops.forEach(x=>{const w=planWeek(x.d);if(!w)return;const s=w.days[dow(x.d)];if(s&&s.type!=='rest'&&s.type!=='race'){w.days[dow(x.d)]=restS(T('Ruhetag (Woche angepasst)','Rest day (week adjusted)'),s.title);reKm(w)}})}
function weekEditHTML(){const W0=ui.wk;if(!W0)return'';const bad=wkConflicts(W0.mon,W0.arr),t=today(),ti=daysBetween(W0.mon,t),prop=bad.size?wkPropose(W0.mon,W0.arr,W0.lock):null;
  const row=(s,i)=>{const d=addD(W0.mon,i),lk=W0.lock[i],z=s&&s.type!=='rest'?`<i class="zd" style="background:${zoneCol(s)}"></i>`:'<i class="zd"></i>',lg=S.logs[d];
    return`<div class="wkr${bad.has(i)?' bad':''}${lk?' lk':''}${W0.pick===i?' pk':''}" data-i="${i}">${lk?`<span class="wkg">${lg&&lg.done?'✓':''}</span>`:`<button type="button" class="wkg" data-act="wkTap" data-v="${i}" aria-label="${T('Ziehen oder antippen zum Tauschen','Drag or tap to swap')}">⋮⋮</button>`}
      <span class="wkd">${DOWS[i]}<b>${pd(d).getDate()}</b></span><span class="wkt">${z}${s&&s.type!=='rest'?esc(s.title):`<span class="muted">${T('Ruhetag','Rest day')}</span>`}${d===t?` <span class="pill n">${T('heute','today')}</span>`:''}</span><span class="wkk">${s&&s.km&&s.type!=='rest'?fk(s.km)+' km':''}</span></div>`};
  return`<h2 class="d" style="font-size:26px;margin:4px 0 4px">${T('Woche anpassen','Adjust the week')}</h2>
  <p class="hint" style="margin:0 0 12px">${T('Tage ziehen oder zwei Tage nacheinander antippen, um sie zu tauschen. Ruhetage lassen sich auch verschieben.','Drag days, or tap two days one after the other to swap them. Rest days can be moved too.')}</p>
  <div class="wkl" id="wkl">${W0.arr.map(row).join('')}</div>
  ${bad.size?`<div class="adj warn" style="margin:10px 0 0">${T('Zwei harte Tage hintereinander (rot). Besser einen lockeren Tag oder Ruhetag dazwischen.','Two hard days in a row (red). Better an easy or rest day in between.')}${prop?` <button class="link" data-act="wkProp">${T('Vorschlag übernehmen','Use the proposal')}</button>`:''}</div>`:''}
  ${W0.drop.length?`<p class="hint" style="margin:8px 0 0">${T('Fällt diese Woche weg: ','Dropped this week: ')}${W0.drop.map(i=>DOWS[i]).join(', ')}. ${T('Verpasstes nicht nachholen.','Do not make up missed sessions.')}</p>`:''}
  <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px">${ti>=0&&ti<=6&&!W0.lock[ti]&&!restLike(W0.arr[ti])?`<button class="btn small ghost" data-act="wkCant">${T('Heute geht nicht','Can\'t today')}</button>`:''}<span style="flex:1"></span><button class="btn ghost" data-act="closeSheet">${T('Abbrechen','Cancel')}</button><button class="btn primary" data-act="wkSaveAct">${T('Fertig','Done')}</button></div>`}
// drag with finger or mouse on the grip
(function(){let drag=null;
  document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('.wkr:not(.lk) .wkg');if(!g||!ui.wk)return;const r=g.closest('.wkr');drag={i:+r.dataset.i,y:e.clientY,el:r,moved:false};r.setPointerCapture&&g.setPointerCapture(e.pointerId)});
  document.addEventListener('pointermove',e=>{if(!drag)return;const dy=e.clientY-drag.y;if(Math.abs(dy)>6){drag.moved=true;drag.el.classList.add('drg');drag.el.style.transform=`translateY(${dy}px)`;e.preventDefault()}},{passive:false});
  document.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;d.el.style.transform='';d.el.classList.remove('drg');if(!d.moved)return;d.el.style.visibility='hidden';const o=document.elementFromPoint(e.clientX,e.clientY);d.el.style.visibility='';
    const tr=o&&o.closest&&o.closest('.wkr');if(tr&&!tr.classList.contains('lk')){ui.wk.skipTap=Date.now();wkMove(d.i,+tr.dataset.i)}});
})();
const zoneCol=s=>`var(--${s.type==='race'?'hot':s.type==='alt'?'z1':(s.zone||'Z2').toLowerCase()})`;
const wkBtn=w=>{const cur=monday(today());return w.monday>=cur&&w.monday<=addD(cur,7)?`<div class="wk-act"><button class="btn small ghost" data-act="wkOpenAct" data-v="${w.monday}">${T('Woche anpassen','Adjust the week')}</button></div>`:''};
