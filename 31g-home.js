/* ---- overview v3, «one question per screen»: today (with «how are you?»), the week as a strip, the race and news as two chips.
   Reviews, hints and the outlook live behind «News»; numbers and tiles in «Progress». ---- */
// things that want attention (each card returns '' when there is nothing)
function newsItems(){const op=openSessions().length;
  return[painFlag(),adaptMini(),rwBanner(),weekReview(),blockNudge(),shoeNudge(),bakNudge(),
    op?`<button class="nudge" data-act="tab" data-v="train"><b>${op} ${op===1?T('Einheit','session'):T('Einheiten','sessions')} ${T('noch nicht erfasst','not logged yet')}</b><span>${T('nachtragen ›','log now ›')}</span></button>`:''].filter(x=>x&&x.trim())}
function newsHTML(){const it=newsItems(),out=outlookHTML();
  return`<h2 class="d" style="font-size:26px;margin:4px 44px 12px 0">${T('Neuigkeiten','News')}</h2><div class="stack" style="gap:12px">${it.length?it.join(''):`<p class="muted" style="margin:0">${T('Nichts Neues. Alles läuft nach Plan.','Nothing new. Everything is on track.')}</p>`}
    ${out?`<div class="label" style="margin-top:6px">${T('Ausblick','Outlook')}</div>${out}`:''}
    ${sampleFn?fold('coach','chat','var(--c4)',T('Frag den Coach','Ask the coach'),T('Persönliche Einschätzung zu deiner Woche','Personal take on your week'),coachCard()):''}</div>`}
// race as one chip: days to go, realistic prediction, goal course as a colour
function raceChip(){const t=today(),m=mainRace(S);if(!m||m.date<t)return'';const k=courseOf(m),p=showPred(m.dist)?predReal(m.dist,m.date):null,d=daysBetween(t,m.date);
  return`<button class="hchip${k?' c-'+k.st:''}" data-act="tab" data-v="races"><span class="hci">⚑</span><span><b>${esc(m.name)}</b> · ${d===0?T('heute','today'):d+T(' T.',' d')}${p?' · '+(p.now-p.pot>=20?T('realistisch ','realistic '):T('Prognose ','prediction '))+fmtTime(p.now):''}${k?` · <em>${k.txt}</em>`:''}</span></button>`}
function newsChip(){const n=newsItems().length;return`<button class="hchip${n?' hot':''}" data-act="newsOpen"><span class="hci">${n?n:'›'}</span><span>${n?(n===1?T('Neuigkeit','news item'):T('Neuigkeiten','news')):T('Ausblick & Rückblick','Outlook & review')}</span></button>`}
// the card for today: session + «how are you?» + optional morning check
function todayBlock3(){const t=today(),P=S.pause,paused=P&&P.from<=t&&P.to>=t,tile=storyCard();if(!tile)return'';
  if(t<S.plan.startMonday||paused)return tile;const ci=S.checkins[t];
  const ck=ci?(ci.ready!=null?`<div class="tdci rdy" style="--rc:${readyCol(ci.ready)}"><span class="rdot">${ci.ready}</span><span><b>${readyLbl(ci.ready)}</b> · ${readyTxt(ci.ready)}</span><button class="link" data-act="redoCheckin">${T('Ändern','Change')}</button></div>`:`<div class="tdci">${ciDone(ci)}</div>`)
    :`<details class="tdci cid" ${ui.ciOpen?'open':''}><summary><span><b>${T('Morgen-Check','Morning check')}</b> <span class="hint">${T('optional · Schlaf, Beine, Ruhepuls','optional · sleep, legs, resting HR')}</span></span><span class="chev">${CHEV}</span></summary>${ciForm(true)}</details>`;
  return`<div class="tdw">${tile}<div class="tdci tdfeel">${feelRow()}${ck.replace(/^<(div|details) class="tdci/,'<$1 class="tdsub')}</div></div>`}
function weekStrip3(){const t=today(),cw=monday(t),wkP=planWeek(cw),wDone=Math.round(weekDoneKm(cw)),wPlan=wkP?Math.round(wkP.km):0;
  return`<div class="wk3">${weekLane(cw,`<button class="lane-km lane-mon" data-act="goPlan">${T('Diese Woche','This week')}</button><button class="lane-km" data-act="goVol"><b>${wDone}</b>${wPlan?` / ${wPlan}`:''} km</button>`)}${wPlan?`<div class="wbar"><i style="width:${Math.min(100,wDone/wPlan*100).toFixed(0)}%"></i></div>`:''}
    <div class="wk3a"><button class="link" data-act="wkOpenAct" data-v="${cw}">${T('Woche anpassen','Adjust the week')}</button><button class="link" data-act="goPlan">${T('Trainingsplan ›','Training plan ›')}</button></div></div>`}
function homeV3(top){const t=today(),s0=t>=S.plan.startMonday?effective(t).s:null;
  return`<div class="hm hm3">${top}${healthNote()}${introCard()}
    ${todayBlock3()}
    ${weekStrip3()}
    <div class="hchips">${raceChip()}${newsChip()}</div>
    ${S.profile.home?'':`<button class="link" style="align-self:flex-start" data-act="yearOpen">${T('Wohnort eintragen für den Städtevergleich ›','Add your home town for the city comparison ›')}</button>`}
  </div>${s0&&s0.type!=='rest'&&!S.logs[t]?'':fabHTML()}`}
