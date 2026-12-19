// The timer owns progress. No ticking animation clock or competing timers.
function expression(m, afterFocus){
  const done=m.phase==='finished';
  if(m.rest||done|| (afterFocus&&m.phase==='ready')){
    return {pose:'sleep',grey:0,red:-19,scale:.91,tall:.865,drop:3.3,brightness:1.04,saturation:1.42,halo:.36};
  }
  if(m.phase==='ready'){
    return {pose:'idle',grey:0,red:0,scale:1,tall:1,drop:0,brightness:1,saturation:1,halo:.29};
  }
  const p=Math.min(1,Math.max(0,m.progress));
  const fatigue=Math.max(0,(p-.14)/.86);
  return {pose:p>.82?'tired':'lit',grey:.93*fatigue,red:-9*(1-p),
    scale:1.16-.28*p,tall:1.046-.245*p,drop:4.7*p-.1,brightness:1.16-.35*p,
    saturation:1.64-.6*p,halo:.94-.87*p};
}
let recovering=false;
function animateEmber(m,previousModel){
    if(m.phase==='finished'||m.rest)recovering=true;
    if(!m.rest&&m.phase==='running')recovering=false;
    const state=expression(m,recovering);
    const el=$('mascot');
    el.dataset.pose=state.pose;
    el.classList.toggle('still',m.phase==='paused');
    el.style.setProperty('--flame-filter','saturate('+state.saturation+') hue-rotate('+state.red+'deg) grayscale('+state.grey+') brightness('+state.brightness+')');
    el.style.setProperty('--shape','translateY('+state.drop+'%) scale('+state.scale+','+state.tall+')');
    el.style.setProperty('--heat',state.halo);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const flare=!m.rest&&m.phase==='running'&&previousModel?.phase!=='paused'&&previousModel?.phase!=='running';
        const exhale=!m.rest&&m.phase==='finished'&&previousModel?.phase!=='finished';
        if(flare||exhale){
            $('soul').getAnimations().forEach(a=>a.cancel());
            $('soul').animate(flare?
              [{transform:'scale(1)'},{transform:'scale(.89,.94)',offset:.24},{transform:'scale(1.09,1.02)',offset:.69},{transform:'scale(1)'}]:
              [{transform:'scale(1)'},{transform:'scale(1.09,1.05)',offset:.35},{transform:'translateY(2%) scale(.96,.92)',offset:.78},{transform:'scale(1)'}],
              {duration:flare?900:2600,easing:'ease-in-out'});
        }
    }
}
if(typeof module!=='undefined')module.exports={expression};
