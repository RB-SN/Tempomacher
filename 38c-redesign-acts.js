/* ---- actions of the redesign: day stories, priority A/B/C in one tap ---- */
Object.assign(ACT,{
  hdNav(el){ui.hday=clamp((ui.hday||0)+(+el.dataset.v),-6,6);render()},
  // A → B → C → A: A = own preparation plan (season highlight), B = into the running plan with a short taper (only before the main race,
  // else without plan), C = straight from training. Saved through the race form, so all its checks apply; on a problem the form opens.
  racePrio(el){const r=S.races.find(x=>x.id===el.dataset.v);if(!r)return;const nx={A:'B',B:'C',C:'A'}[prioOf(r)];
    ACT.raceEdit(el);const f=ui.rf;f.touched=true;
    if(nx==='A'){f.rel='high';f.plan='own'}else if(nx==='B'){f.rel='mid';const o=planOptions(f).find(x=>x.k==='taper');f.plan=o&&!o.dis?'taper':'none'}else{f.rel='low';f.plan='none'}
    ACT.raceSave();if(ui.rf)window.scrollTo(0,0)}
});
