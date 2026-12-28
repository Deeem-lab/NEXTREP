const effortOptions=['Makkelijk','Gemiddeld','Zwaar'];
function effortCard(active,exercise){
 const lifts=active.lifts.filter(l=>l.id===exercise.id),rating=lifts.find(l=>l.effort)?.effort;
 return '<div class="card" id="effortCard"><h2>Hoe voelde het?</h2><p class="muted" style="margin:8px 0 15px">Dit helpt je coach bij je volgende gewicht.</p><div class="effort-options">'+effortOptions.map(value=>'<button class="effort '+(value===rating?'chosen':'')+'" aria-pressed="'+(value===rating)+'" data-action="effort:'+value+'">'+value+'</button>').join('')+'</div></div>';
}
function installEffort(){
 document.addEventListener('click',event=>{const button=event.target.closest('[data-action^="effort:"]');if(!button||!state.active)return;const value=button.dataset.action.split(':')[1];if(!effortOptions.includes(value))return;const exercise=state.active.exercises[state.active.index];state.active.lifts.filter(l=>l.id===exercise?.id).forEach(l=>{l.effort=value});save();render()},true);
}
