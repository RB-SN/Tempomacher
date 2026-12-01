/* ---- realistic prediction for long races (from 15 km): the performance index gives the potential; volume, long runs,
   decoupling and race experience decide how much of it reaches the finish of a half marathon or marathon ----
   Penalty in % of the time. Between 10 and 21.1 km it grows from 0 to the half-marathon values, up to the marathon values at 42.2 km. */
function realParams(d){const s=clamp((d-21.0975)/(42.195-21.0975),0,1),k=clamp((d-10)/(21.0975-10),0,1);
  return{k,volT:Math.round(50+20*s),volM:3+4*s,longKm:Math.round(16+12*s),longM:2+2*s,decM:1+s,expM:.5+s}}
// end: date the windows end (today, or race day with the planned sessions until then)
function realReady(d,end){const P=realParams(d),t=today();if(!P.k||d<15)return{pen:0,miss:[],P};
  const runs=allRuns().filter(l=>l.done&&l.date<=t&&logKm(l)>0&&!(l.s&&l.s.type==='alt')).map(l=>({date:l.date,km:logKm(l),dec:l.dec,type:logType(l)}));
  if(end>t)(S.plan.weeks||[]).forEach(w=>w.days.forEach((s,i)=>{const dd=addD(w.monday,i);if(s&&dd>t&&dd<end&&!['rest','alt','race'].includes(s.type)&&!s.optional&&s.km)runs.push({date:dd,km:s.km,plan:true})}));
  const vb=end>t?addD(end,-14):end,va=addD(vb,-42),la=addD(vb,-70);
  const wk=Math.round(runs.filter(x=>x.date>va&&x.date<=vb).reduce((a,x)=>a+x.km,0)/6);
  const L=runs.filter(x=>x.date>la&&x.date<end),n=Math.min(3,L.reduce((a,x)=>a+(x.km>=P.longKm-.2?1:x.km>=P.longKm*.85?.5:0),0));
  const D=runs.filter(x=>!x.plan&&x.date>addD(t,-70)&&x.dec!=null&&x.km>=P.longKm*.6).map(x=>x.dec).sort((a,b)=>a-b),med=D.length?D[Math.floor(D.length/2)]:null;
  const exp=(S.pbs||[]).some(b=>b.dist>=d*.9)||(S.races||[]).some(r=>r.res&&r.res.sec&&r.dist>=d*.9);
  const far=end>t&&daysBetween(t,end)>56;
  const vol=P.volM*clamp((P.volT-wk)/P.volT,0,1),lng=P.longM*(1-n/3),dec=med==null?0:(med>8?P.decM:med>5?P.decM/2:0)*(far?.5:1),ex=exp?0:P.expM;
  const pen=P.k*(vol+lng+dec+ex),miss=[];
  if(vol>.3)miss.push(T(`Umfang Ø ${wk} km pro Woche (trägt ab etwa ${P.volT} km)`,`volume avg. ${wk} km per week (carries from about ${P.volT} km)`));
  if(n<3){const m=Math.ceil(3-n);miss.push(T(`noch ${m} ${m===1?'langer Lauf':'lange Läufe'} ab ${P.longKm} km`,`${m} more long ${m===1?'run':'runs'} of ${P.longKm} km or more`))}
  if(dec>0)miss.push(T(`Decoupling der langen Läufe ${fk(med)} % (stabil unter 5 %)`,`decoupling of long runs ${fk(med)} % (stable below 5 %)`));
  if(ex>0)miss.push(T(`noch kein Rennen über ${d>40?'die Marathondistanz':d>20?'die Halbmarathondistanz':'diese Distanz'}`,`no race over ${d>40?'the marathon distance':d>20?'the half-marathon distance':'this distance'} yet`));
  return{pen:Math.round(pen*10)/10,miss,wk,n,med,P}}
// potential, realistic today and (with a race date) realistic on race day if the plan is followed
function predReal(d,raceDate,vd){const pot=predict(vd!=null?vd:ctxFor(S).vd,d);if(!showPred(d))return null;const now=realReady(d,today()),o={pot,now:Math.round(pot*(1+now.pen/100)),miss:now.miss,pen:now.pen};
  if(raceDate&&raceDate>today()){const r=realReady(d,raceDate);o.race=Math.round(pot*(1+r.pen/100));o.penRace=r.pen}else o.race=o.now;return o}
// prediction text: realistic first, potential next to it when they differ
function predTxt(d,raceDate){const p=predReal(d,raceDate);if(!p)return'';if(p.now-p.pot<20)return`${T('Prognose','Prediction')} <b>${fmtTime(p.pot)}</b>`;
  return`${T('Realistisch','Realistic')} <b>${fmtTime(p.now)}</b> · ${T('Potenzial','potential')} ${fmtTime(p.pot)}`}
// goal card: potential, realistic today and what is still missing for the distance
function realHint(r,k){if(!r||r.dist<15||k.now-k.pot<20&&!k.miss.length)return'';
  return`<p class="hint" style="margin:0">${T(`Potenzial ${fmtTime(k.pot)} (Leistungsindex) · heute realistisch ${fmtTime(k.now)} · am Renntag, wenn du den Plan durchziehst, ${fmtTime(k.pr)}.`,`Potential ${fmtTime(k.pot)} (performance index) · realistic today ${fmtTime(k.now)} · on race day if you follow the plan ${fmtTime(k.pr)}.`)}${k.miss.length?' '+T('Noch offen: ','Still open: ')+k.miss.join(' · ')+'.':''}</p>`}
// goal card: potential, realistic today and what is still missing for the distance
function realHint(r,k){if(!r||r.dist<15||k.now-k.pot<20&&!k.miss.length)return'';
  return`<p class="hint" style="margin:0">${T(`Potenzial ${fmtTime(k.pot)} (Leistungsindex) · heute realistisch ${fmtTime(k.now)} · am Renntag, wenn du den Plan durchziehst, ${fmtTime(k.pr)}.`,`Potential ${fmtTime(k.pot)} (performance index) · realistic today ${fmtTime(k.now)} · on race day if you follow the plan ${fmtTime(k.pr)}.`)}${k.miss.length?' '+T('Noch offen: ','Still open: ')+k.miss.join(' · ')+'.':''}</p>`}
function realNote(){return`<p class="hint" style="margin:6px 0 0">${T('Die Zeiten zeigen das Potenzial aus dem Leistungsindex. Ab 15 km kommt «realistisch» dazu: korrigiert nach Wochenumfang, langen Läufen, Decoupling und Rennerfahrung auf der Distanz.','The times show the potential from the performance index. From 15 km, «realistic» is added: corrected for weekly volume, long runs, decoupling and race experience over the distance.')}</p>`}
