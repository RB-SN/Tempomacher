/* ---- design «colour block + stories» (4.7.0): the kind of session colours the screen; one day per card, swipe through the week ----
   green easy · amber threshold · violet intervals · salmon long · grey rest · blue cross-training · coral race */
function catOf(s){if(!s||s.type==='rest')return'R';const t=s.type;if(t==='alt')return'A';if(t==='race')return'X';if(t==='long')return'L';
  if(['tempo','cruise','mpace','mptest'].includes(t))return'T';if(['vo2','reps','rp','fartlek','hills','test'].includes(t))return'I';return'E'}
const CATN=()=>({E:T('Locker','Easy'),T:T('Schwelle','Threshold'),I:T('Intervall','Intervals'),L:T('Lang','Long'),R:T('Ruhe','Rest'),A:T('Alternativ','Cross-training'),X:T('Wettkampf','Race')});
const catVars=k=>`--cb:var(--c${k}b);--cf:var(--c${k}f)`;
// the session of a day as the app shows it: done → the logged session, from today on → the adapted one
function daySess(d){const l=S.logs[d],t=today();if(l&&l.s)return l.s;if(d<S.plan.startMonday)return null;return d>=t?effective(d).s:planSession(d)}
function storyCard(){const t=today(),P=S.pause;if(t<S.plan.startMonday||P&&P.from<=t&&P.to>=t)return todayTile();
  const off=clamp(ui.hday||0,-6,6),d=addD(t,off),s=daySess(d),l=S.logs[d],done=!!(l&&l.done),k=catOf(s),cw=monday(d);
  const segs=[...Array(7)].map((_,i)=>{const x=addD(cw,i);return`<i class="${x<d?'p':x===d?'on':''}"></i>`}).join('');
  const nav=v=>{const x=addD(d,v);return`<button class="sc-nav" data-act="hdNav" data-v="${v}" aria-label="${v<0?T('Vorheriger Tag','Previous day'):T('Nächster Tag','Next day')}" ${Math.abs(off+v)>6?'disabled':''}>${v<0?'‹ ':''}${DOWS[dow(x)]}${v>0?' ›':''}</button>`};
  const when=(d===t?T('Heute','Today')+' · ':'')+fdate(d);
  let body='';
  if(!s||s.type==='rest')body=`<div class="sc-t">${T('Ruhetag','Rest day')}</div><div class="sc-s">${T('Erholung ist Training: Hier passt sich der Körper an.','Recovery is training: this is when your body adapts.')}</div>`;
  else{const dur=s.type==='alt'?(s.dur||45)+' min':fk(s.km)+' km'+(s.km&&ctxFor(S).pc.E?` · ${T('ca.','approx.')} ${fmtDur(Math.round(s.km*mid2(ctxFor(S).pc.E)/60))}`:'');
    const parts=s.type==='alt'?[]:structParts(s).filter(p=>!/^(Puls|Heart rate)/i.test(p.t)),f=!done&&d>=t?focusPoint(d,s):null;
    body=`<div class="sc-t">${esc(s.title)}</div><div class="sc-s">${dur}</div>
      ${parts.length?`<div class="sc-parts">${parts.map(p=>`<div class="sc-p${p.k==='m'?' m':''}"><span>${esc(p.t)}</span>${p.m?`<b>${p.m}</b>`:''}</div>`).join('')}</div>`:''}
      ${f?`<div class="sc-f"><b>${d===t?T('Fokus heute','Focus today'):T('Fokus','Focus')}</b>${esc(f)}</div>`:''}`}
  const fb=done&&l.s?fbFull(l,d):null;
  const foot=done?`<button class="sc-done" data-act="openDay" data-d="${d}">✓ ${T('Erledigt','Done')}${logKm(l)?' · '+fk(logKm(l))+' km':''}${l.pace?' · '+pace(l.pace):''}${fb&&fb.score!=null?` · ${T('Bewertung','Score')} ${fb.score}/10`:''} ›</button>`
    :s&&s.type!=='rest'?`<button class="sc-go" data-act="openDay" data-d="${d}">${d<t?T('Nachtragen','Log it'):d===t?T('Los geht’s','Let’s go'):T('Details','Details')}</button>`:'';
  return`<div class="story">${''}<div class="sc-bar">${nav(-1)}<div class="sc-segs" aria-hidden="true">${segs}</div>${nav(1)}</div>
    <div class="sc c${k}" style="${catVars(k)}"><div class="sc-h"><span>${when}</span><span class="sc-tag">${CATN()[k]}</span></div>${body}${foot}</div>
    ${d===t&&s&&s.type!=='rest'&&!done?wxLine(s):''}</div>`}
const fmtDur=m=>m>=60?`${Math.floor(m/60)}:${pad(m%60)} h`:`${m} min`;
// a week as a coloured band: width = kilometres, colour = kind of session; tap a day to open it
function weekBand(w){const t=today(),D=w.days.map((s,i)=>{const d=addD(w.monday,i);return{s:daySess(d)||s,d}});
  return`<div class="wband" role="group" aria-label="${T('Woche als Band','Week as a band')}">${D.map(({s,d})=>{const k=catOf(s),km=s&&s.type!=='rest'?(s.type==='alt'?(s.dur||45)/6:s.km||4):0,l=S.logs[d];
    return`<button class="wb c${k}${d===t?' now':''}${l&&l.done?' ok':''}" style="${catVars(k)};flex-grow:${Math.max(1.3,km)}" data-act="openDay" data-d="${d}" aria-label="${DOWS[dow(d)]}: ${s&&s.type!=='rest'?esc(s.title):T('Ruhetag','Rest day')}"><span>${DOWS[dow(d)]}</span></button>`}).join('')}</div>`}
// the year as one wall: one stone per kilometre, 50 per row, months alternating light and dark, this week in coral
function yearWall(){const t=today(),y=t.slice(0,4),cw=monday(t),runs=allRuns().filter(l=>l.done&&!isAlt(l)&&l.date.slice(0,4)===y&&l.date<=t).sort((a,b)=>a.date<b.date?-1:1);
  const st=[];runs.forEach(l=>{const n=Math.round(logKm(l)),m=+l.date.slice(5,7),c=l.date>=cw?'n':m%2?'a':'b';for(let i=0;i<n;i++)st.push(c)});
  const tot=Math.round(runs.reduce((a,l)=>a+logKm(l),0)),wk=runs.length?Math.max(1,Math.ceil((daysBetween(runs[0].date,t)+1)/7)):1;if(!tot)return'';
  // built from the bottom: row 1 left → right, row 2 right → left, and so on (like laying bricks); on opening the page stone by stone
  const W=6,H=5,G=1,rows=Math.ceil(st.length/50),anim=!ui.wallBuilt,step=Math.min(14,2600/Math.max(1,st.length));ui.wallBuilt=true;
  const cells=st.map((c,i)=>{const r=Math.floor(i/50),k=i%50,col=r%2?49-k:k,x=col*(W+G)+(r%2?(W+G)/2:0),y=(rows-1-r)*(H+G);
    return`<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="1" class="ws-${c}${anim?' wsa':''}"${anim?` style="animation-delay:${Math.round(i*step)}ms"`:''}/>`}).join('');
  return`<div class="ywall"><div class="yw-h"><span class="yw-k">${T('Kilometer-Mauer','Kilometre wall')} ${y}</span><button class="link" data-act="goVol">${T('Wochen ›','Weeks ›')}</button></div>
    <div class="yw-n">${tot.toLocaleString('de-CH')}<small> km</small></div><div class="yw-s">Ø ${Math.round(tot/wk)} ${T('km pro Woche','km per week')}</div>
    <svg class="yw-svg" viewBox="0 0 ${50*(W+G)+(W+G)/2} ${Math.max(1,rows)*(H+G)}" role="img" aria-label="${T(`Kilometer-Mauer ${y}: ${tot} km, ein Stein pro Kilometer, 50 pro Reihe`,`Kilometre wall ${y}: ${tot} km, one stone per kilometre, 50 per row`)}">${cells}</svg>
    <div class="yw-l"><span>${T('1 Stein = 1 km · 50 pro Reihe','1 stone = 1 km · 50 per row')}</span><span><i class="ws-n"></i>${T('diese Woche','this week')}</span></div></div>`}
