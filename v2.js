let weekOffset=0, selectedDay=new Date().getDay(),monthOffset=0, chartId='';
function currentRest(){return state.active?.exercises[state.active.index]?.rest??state.rest}
function split(selected){
  const groups=[['Chest & Biceps',['Borst','Biceps']],['Rug & Triceps',['Rug','Triceps']],['Benen',['Benen']],['Schouders',['Schouders']]];
  return selected.map((day,i)=>{const [name,group]=groups[i%groups.length];const existing=state.schedule.find(p=>p.name===name);return {...existing,id:existing?.id||uid(),day,name,ids:existing?.ids||state.exercises.filter(e=>group.includes(e.muscle)).map(e=>e.id)}});
}
function syncDays(count){
  const selected=state.schedule.map(p=>p.day).filter((d,i,a)=>a.indexOf(d)===i);
  for(const d of [1,2,4,6,3,5,0])if(selected.length<count&&!selected.includes(d))selected.push(d);
  return selected.slice(0,count).sort((a,b)=>(a+6)%7-(b+6)%7);
}
function initV2(){
  if(!state.v2){
    for(const e of seed)if(!state.exercises.some(x=>x.name===e.name))state.exercises.push(e);
    if(state.name==='Ramon')state.name='Demy';
    const old=state.schedule.every(p=>['Push','Pull','Legs'].includes(p.name));
    if(old){state.goal=4;state.schedule=split([1,2,4,6]);}
    state.exercises.forEach(e=>{if(e.muscle==='Core')e.muscle='Buik';e.rest??=state.rest});
    state.v2=true;save();
  }
  const oldKey=sessionStorage.getItem('geminiKey');if(oldKey&&!localStorage.getItem('geminiKey'))localStorage.setItem('geminiKey',oldKey);
}
function weekDates(){const start=new Date();start.setDate(start.getDate()-(start.getDay()+6)%7+weekOffset*7);return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d})}
function weekControls(){const dates=weekDates();return '<div class="week-controls"><button data-action="weekPrev">‹</button><strong>'+dates[0].toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+' – '+dates[6].toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+'</strong><button data-action="weekNext">›</button></div>'}
function newWeekHTML(){return '<div class="week" id="swipeWeek">'+weekDates().map(d=>{const done=state.history.some(w=>dateKey(new Date(w.date))===dateKey(d)),planned=state.schedule.some(p=>p.day===d.getDay());return '<button class="day '+(selectedDay===d.getDay()?'current ':'')+(planned?'planned ':'')+(done?'done':'')+'" data-action="selectDay:'+d.getDay()+'">'+days[d.getDay()]+'<strong>'+d.getDate()+'</strong><i></i></button>'}).join('')+'</div>'}
function newToday(){
  const dates=weekDates(),count=state.history.filter(w=>dates.some(d=>dateKey(d)===dateKey(new Date(w.date)))).length,planned=state.schedule.filter(p=>p.day===selectedDay);
  return '<div class="eyebrow">'+new Date().toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'})+'</div><h1>LET\'S GO,<br>'+esc(state.name.toUpperCase())+'.</h1><div class="card"><div class="row between"><button class="current-week" data-action="currentWeek">Deze week</button></div>'+weekControls()+newWeekHTML()+'<div class="bar"><span style="width:'+Math.min(100,count/state.goal*100)+'%"></span></div></div><div class="section-head row between"><h2>'+fullDays[selectedDay]+'</h2><span class="pill">'+(planned.length?'Training':'Rustdag')+'</span></div>'+(state.active?'<div class="card">'+primary('Training hervatten','resume','play')+'</div>':'')+(planned.length?'':'<p class="muted">Geen training gepland.</p>')+planned.map(p=>'<div class="card hero"><h2>'+esc(p.name.toUpperCase())+'</h2>'+rows(p)+primary('Start training','start:'+p.id,'play')+'</div>').join('');
}
function monthView(){
  const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+monthOffset);
  const blanks=(d.getDay()+6)%7,daysCount=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  let html='<div class="week-controls"><button data-action="monthPrev">‹</button><strong>'+d.toLocaleDateString('nl-NL',{month:'long',year:'numeric'})+'</strong><button data-action="monthNext">›</button></div><div class="month-grid">'+[1,2,3,4,5,6,0].map(i=>'<small class="muted" style="text-align:center">'+days[i]+'</small>').join('')+'<span></span>'.repeat(blanks);
  for(let i=1;i<=daysCount;i++){const day=new Date(d.getFullYear(),d.getMonth(),i),done=state.history.some(w=>dateKey(new Date(w.date))===dateKey(day)),planned=state.schedule.some(p=>p.day===day.getDay());html+='<div class="day '+(done?'done ':planned?'planned ':'')+(dateKey(day)===dateKey(new Date())?'current':'')+'"><strong>'+i+'</strong><i></i></div>'}
  return html+'</div><div class="calendar-legend"><span>🔴 Gepland</span><span>🟢 Voltooid</span></div>';
}
function progress(){
  const recorded=state.exercises.filter(e=>allLifts().some(l=>l.id===e.id));
  const e=recorded.find(e=>e.id===chartId)||recorded[0];
  const chart=e?state.history.filter(w=>w.lifts.some(l=>l.id===e.id)).slice(-12).map(w=>({date:new Date(w.date),weight:Math.max(...w.lifts.filter(l=>l.id===e.id).map(l=>l.weight))})):[];
  const max=Math.max(1,...chart.map(p=>p.weight));
  return '<div class="eyebrow">Jouw ontwikkeling</div><h1>VOORTGANG.</h1><div class="card"><h2>Trainingskalender</h2>'+monthView()+'</div><div class="card"><h2>Gewicht per oefening</h2>'+(!e?'<p class="empty">Registreer een training om je gewichten te zien.</p>':'<label>Oefening<select id="chartExercise">'+recorded.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===e.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><div class="chart">'+chart.map(p=>'<div class="chart-col"><span class="chart-value">'+fmt(p.weight)+' kg</span><div class="chart-bar" style="height:'+Math.max(3,120*p.weight/max)+'px"></div><span class="chart-date">'+p.date.toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+'</span></div>').join('')+'</div><small class="muted">Hoogste gewicht per training</small>')+'</div><h2 class="section-head">Trainingshistorie</h2>'+[...state.history].reverse().map(w=>'<div class="card"><div class="row between"><h3>'+esc(w.name)+'</h3><small>'+new Date(w.date).toLocaleDateString('nl-NL')+'</small></div>'+w.lifts.map((l,i)=>'<div class="exercise-row"><div class="spacer">'+esc(l.name)+'<br><small class="muted">'+fmt(l.weight)+' kg × '+l.reps+'</small></div><button class="mini" data-action="historyCorrect:'+w.id+':'+i+'">Corrigeer</button></div>').join('')+'</div>').join('');
}
function chooseDays(){
  formModal('Trainingsdagen',fullDays.map((name,i)=>'<label class="check"><input name="days" type="checkbox" value="'+i+'" '+(state.schedule.some(p=>p.day===i)?'checked':'')+'>'+name+'</label>').join(''),fd=>{const selected=fd.getAll('days').map(Number).sort((a,b)=>(a+6)%7-(b+6)%7);if(!selected.length){toast('Kies minstens één dag');return}state.schedule=split(selected);state.goal=selected.length});
}
function adjustLift(l){formModal('Set corrigeren','<label>Gewicht (kg)<input name="weight" type="number" step="0.25" min="0" value="'+l.weight+'" required></label><label>Reps<input name="reps" type="number" min="1" max="200" value="'+l.reps+'" required></label>',fd=>{l.weight=+fd.get('weight');l.reps=+fd.get('reps')})}
function chooseExercise(extra){
  const available=state.exercises.filter(e=>!extra||e.muscle===extra);
  if(!available.length){toast('Voeg eerst een oefening voor '+extra+' toe.');return}
  formModal(extra?'Extra '+extra:'Oefening vervangen','<label>Oefening<select name="exercise">'+available.map(e=>'<option value="'+e.id+'">'+esc(e.name)+' — '+esc(e.muscle)+'</option>').join('')+'</select></label>',fd=>{const a=state.active,e=structuredClone(byId(fd.get('exercise')));if(extra){const at=Math.min(a.index+1,a.exercises.length);a.exercises.splice(at,0,e);if(a.index===a.exercises.length-1){a.weight=suggested(e);a.reps=e.reps}}else{a.exercises[a.index]=e;a.weight=suggested(e);a.reps=e.reps}});
}
function calendarExport(p){
  const d=new Date();d.setDate(d.getDate()+((p.day-d.getDay()+7)%7));d.setHours(18,0,0,0);
  const stamp=x=>x.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const end=new Date(d.getTime()+3600000);
  const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NEXTREP//Fitness//NL','BEGIN:VEVENT','UID:'+p.id+'@nextrep','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(d),'DTEND:'+stamp(end),'RRULE:FREQ=WEEKLY','SUMMARY:'+p.name.replace(/[\r\n]/g,' '),'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));a.download='nextrep-training.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Open het agendabestand om je training toe te voegen.');
}
async function aiWeight(){
  const a=state.active,e=a.exercises[a.index],key=localStorage.getItem('geminiKey');if(!key){settings();return}
  const recent=state.history.filter(w=>w.lifts.some(l=>l.id===e.id)).slice(-8).map(w=>({date:w.date,sets:w.lifts.filter(l=>l.id===e.id)}));
  modal('<h2>AI-gewichtssuggestie</h2><p>Gemini analyseert je recente sets…</p><button class="secondary" data-action="close">Sluiten</button>');
  try{
    const model=localStorage.getItem('geminiModel')||'gemini-2.5-flash';
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:'Geef een conservatief voorstel voor volgende gewicht in kg, op basis van reps, sets en eerdere resultaten. Gebruik de moeilijkheidsbeoordeling (Makkelijk, Gemiddeld, Zwaar) van de sets. Bij Zwaar of onvoldoende informatie geen verhoging. Antwoord uitsluitend JSON met weight, reason (Nederlands). Oefening: '+JSON.stringify({name:e.name,sets:e.sets,reps:e.reps,minReps:e.minReps,step:e.step,profile:state.profile,weight:a.weight,recent,current:a.lifts.filter(l=>l.id===e.id)})}]}],generationConfig:{responseMimeType:'application/json'}})});
    if(!response.ok)throw Error('Gemini status '+response.status);
    const result=await response.json(),answer=JSON.parse(result.candidates[0].content.parts[0].text);
    if(!Number.isFinite(answer.weight)||answer.weight<0)throw Error('Ongeldig gewicht');
    formModal('AI-gewichtssuggestie','<p>'+esc(answer.reason)+'</p><label>Voorgesteld gewicht (kg)<input name="weight" type="number" min="0" step="0.25" value="'+answer.weight+'" required></label>',fd=>{a.weight=+fd.get('weight')});
  }catch(error){modal('<h2>AI niet beschikbaar</h2><p>'+esc(error.message)+'</p><button class="secondary" data-action="close">Sluiten</button>')}
}
function installV2(){
  const baseRender=render;render=function(){baseRender();if(route()==='today')$('#app').innerHTML=newToday();$('#chartExercise')?.addEventListener('change',e=>{chartId=e.target.value;render()});$('#trainingRest')?.addEventListener('change',e=>{const value=+e.target.value;if(value>=10&&value<=600){const exercise=state.active.exercises[state.active.index];exercise.rest=value;const saved=byId(exercise.id);if(saved)saved.rest=value;save();render()}});let x;const swipe=$('#swipeWeek');swipe?.addEventListener('touchstart',e=>{x=e.touches[0].clientX},{passive:true});swipe?.addEventListener('touchend',e=>{if(x!==undefined&&Math.abs(e.changedTouches[0].clientX-x)>45){weekOffset+=e.changedTouches[0].clientX<x?1:-1;render()}},{passive:true})};
  const baseSettings=settings;settings=function(){baseSettings();const editor=$('#editor');editor.querySelector('[name=goal]').max=7;editor.addEventListener('submit',()=>{if(state.goal!==state.schedule.length){state.schedule=split(syncDays(state.goal));save();render()}},{once:true});};
  document.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(!b)return;const [action,id,index]=b.dataset.action.split(':');switch(action){
    case 'weekPrev':weekOffset--;render();break;case 'weekNext':weekOffset++;render();break;case 'selectDay':selectedDay=+id;render();break;
    case 'monthPrev':monthOffset--;render();break;case 'monthNext':monthOffset++;render();break;case 'chooseDays':chooseDays();break;
    case 'calendar':{const p=state.schedule.find(p=>p.id===id);if(p)calendarExport(p);break}
    case 'correct':adjustLift(state.active.lifts[+id]);break;case 'historyCorrect':{const w=state.history.find(w=>w.id===id);if(w?.lifts[+index])adjustLift(w.lifts[+index]);break}
    case 'replaceExercise':chooseExercise();break;case 'extra':chooseExercise(id);break;case 'aiWeight':aiWeight();break;
    case 'aiWeek':case 'aiPlan':case 'aiWeights':{const prompts={aiWeek:'Analyseer mijn afgelopen week en geef concrete verbeterpunten.',aiPlan:'Maak een persoonlijk vierdaags trainingsschema met chest en biceps, rug en triceps, benen en schouders; optioneel cardio of buik.',aiWeights:'Analyseer mijn recente sets per oefening en adviseer of en hoeveel gewicht ik volgende keer kan verhogen.'};const form=$('#chatForm');if(form){form.elements.question.value=prompts[action];form.requestSubmit()}break}
  }},true);
}
