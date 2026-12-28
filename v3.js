const presets={
 'Borst':['Incline dumbbell press','Dumbbell bench press','Machine chest press','Cable fly','Pec deck','Push-up','Incline bench press','Decline press'],
 'Biceps':['Hammer curl','Preacher curl','Cable curl','Dumbbell curl','EZ-bar curl','Incline dumbbell curl','Concentration curl'],
 'Triceps':['Rope pushdown','Overhead cable extension','Triceps dip','Skull crusher','Single-arm pushdown','Close-grip bench press'],
 'Rug':['Deadlift','Pull-up','Assisted pull-up','Barbell row','Dumbbell row','T-bar row','Straight-arm pulldown','Face pull','Back extension','Wide-grip lat pulldown'],
 'Benen':['Squat','Goblet squat','Leg extension','Romanian deadlift','Bulgarian split squat','Lunge','Standing calf raise','Seated calf raise','Hip thrust','Hack squat','Hip abduction','Hip adduction','Seated leg curl'],
 'Schouders':['Dumbbell lateral raise','Cable lateral raise','Dumbbell shoulder press','Arnold press','Reverse pec deck','Rear delt fly','Front raise','Upright row','Military press','Cable rear delt fly'],
 'Buik':['Cable crunch','Ab crunch machine','Hanging knee raise','Leg raise','Russian twist','Dead bug','Bicycle crunch','Side plank'],
 'Cardio':['Crosstrainer','Hometrainer','Roeimachine','Stair climber','Wandelen','Hardlopen','Spinning']
};
function initV3(){
 for(const [muscle,names] of Object.entries(presets))for(const name of names)if(!state.exercises.some(e=>e.name.toLowerCase()===name.toLowerCase()))state.exercises.push({id:uid(),name,muscle,sets:3,reps:12,weight:0,rest:90,notes:'',photo:''});
 save();
}
function fourWeeks(){
 const start=new Date();start.setDate(start.getDate()-(start.getDay()+6)%7-7+monthOffset*28);
 const dates=Array.from({length:28},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d});
 return '<div class="week-controls"><button data-action="monthPrev">‹</button><strong>'+dates[0].toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+' – '+dates[27].toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+'</strong><button data-action="monthNext">›</button></div><div class="month-grid">'+[1,2,3,4,5,6,0].map(i=>'<small class="muted" style="text-align:center">'+days[i]+'</small>').join('')+dates.map(d=>{const done=state.history.some(w=>dateKey(new Date(w.date))===dateKey(d)),planned=state.schedule.some(p=>p.day===d.getDay());return '<div class="day '+(done?'done ':planned?'planned ':'')+(dateKey(d)===dateKey(new Date())?'current':'')+'"><strong>'+d.getDate()+'</strong><i></i></div>'}).join('')+'</div>';
}
function exportWeek(){
 const dates=weekDates();
 const events=[];
 const stamp=x=>x.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const escapeCal=x=>String(x).replace(/\\/g,'\\\\').replace(/[,;]/g,'\\$&').replace(/[\r\n]/g,' ');
 for(const d of dates)for(const p of state.schedule.filter(p=>p.day===d.getDay())){
   const start=new Date(d);start.setHours(18,0,0,0);const end=new Date(start.getTime()+3600000);
   events.push('BEGIN:VEVENT','UID:'+p.id+'-'+dateKey(d)+'@nextrep','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+escapeCal(p.name),'DESCRIPTION:'+escapeCal(p.ids.map(byId).filter(Boolean).map(e=>e.name).join(', ')),'END:VEVENT');
 }
 if(!events.length){toast('Er zijn geen trainingen voor deze week.');return}
 const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NEXTREP//Fitness//NL',...events,'END:VCALENDAR'].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar'}));a.download='nextrep-week.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function displayMuscle(m){return m==='Borst'?'Chest':m}
function groupedLibrary(query=''){
 const words=query.toLowerCase();
 return muscles.map(m=>{const entries=state.exercises.filter(e=>e.muscle===m&&(e.name+' '+e.muscle+' '+displayMuscle(m)).toLowerCase().includes(words));return entries.length?'<h2 class="section-head">'+displayMuscle(m)+'</h2>'+entries.map(e=>'<div class="card row" style="padding:12px">'+thumb(e)+'<div class="spacer"><h3>'+esc(e.name)+'</h3><small class="muted">'+e.sets+' × '+e.reps+' · '+(e.rest??state.rest)+'s rust</small></div><button class="mini" data-action="addToPlan:'+e.id+'" aria-label="Toevoegen aan training">+</button><button class="mini photo-button" data-action="editExercise:'+e.id+'" aria-label="Oefening en machinefoto bewerken">'+uiIcon('camera')+'</button><button class="mini" data-action="editExercise:'+e.id+'">Bewerk</button></div>').join(''):''}).join('')||'<p class="empty">Geen oefeningen gevonden.</p>';
}
function addToPlan(id){
 if(!state.schedule.length){planEditor();return}
 formModal('Toevoegen aan training',state.schedule.map(p=>'<label class="check"><input type="checkbox" name="plans" value="'+p.id+'" '+(p.ids.includes(id)?'checked':'')+'>'+esc(fullDays[p.day]+' · '+p.name)+'</label>').join(''),fd=>{const selected=fd.getAll('plans');state.schedule.forEach(p=>{if(selected.includes(p.id)&&!p.ids.includes(id))p.ids.push(id);if(!selected.includes(p.id))p.ids=p.ids.filter(x=>x!==id)})});
}
function smartPlan(id){
 const p=state.schedule.find(p=>p.id===id)||{id:uid(),day:1,name:'',ids:[]};
 let ordered=[...p.ids];
 const related=id?state.schedule.filter(x=>x.name===p.name&&JSON.stringify(x.ids)===JSON.stringify(p.ids)):[p];
 const selectedDays=related.map(x=>x.day);
 modal('<div class="modal-top"><button class="mini" data-action="close">Annuleer</button><h2>'+(id?'Samenstellen':'Nieuwe training')+'</h2><button form="planForm" class="mini accent" type="submit">Bewaar</button></div><form id="planForm"><label>Naam<input name="name" value="'+esc(p.name)+'" placeholder="Chest & Biceps" required></label><h3>Trainingsdagen</h3>'+dayPicker(selectedDays)+'<h3>Gekozen oefeningen</h3><div id="selectedExercises"></div><h3 style="margin-top:20px">Oefeningen toevoegen</h3><label>Zoek<input id="planSearch" placeholder="Bijv. Bench press"></label><label>Spiergroep<select id="planMuscle"><option value="">Alle spiergroepen</option>'+muscles.map(m=>'<option value="'+m+'">'+displayMuscle(m)+'</option>').join('')+'</select></label><div id="planLibrary"></div></form>'+(id?'<button class="danger" style="width:100%;margin-top:12px" data-action="deletePlan:'+id+'">Training verwijderen</button>':''));
 const form=$('#planForm');
 function update(){
  $('#selectedExercises').innerHTML=ordered.map((id,i)=>{const e=byId(id);return e?'<div class="exercise-row"><div class="spacer"><h3>'+esc(e.name)+'</h3><small class="muted">'+e.sets+' × '+e.reps+' · '+(e.rest??state.rest)+'s</small></div><button type="button" class="mini" data-move="'+i+':-1" aria-label="Omhoog" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="mini" data-move="'+i+':1" aria-label="Omlaag" '+(i===ordered.length-1?'disabled':'')+'>↓</button><button type="button" class="mini" data-remove="'+id+'">×</button></div>':''}).join('')||'<p class="muted">Kies hieronder je eerste oefening.</p>';
  const query=$('#planSearch').value.toLowerCase(),muscle=$('#planMuscle').value;
  $('#planLibrary').innerHTML=state.exercises.filter(e=>!ordered.includes(e.id)&&(!muscle||e.muscle===muscle)&&(e.name+' '+e.muscle).toLowerCase().includes(query)).map(e=>'<button type="button" class="exercise-choice" data-add="'+e.id+'"><span>'+esc(e.name)+'</span><span class="accent">+</span></button>').join('')||'<p class="muted">Geen beschikbare oefeningen.</p>';
 }
 form.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.add)ordered.push(b.dataset.add);else if(b.dataset.remove)ordered=ordered.filter(x=>x!==b.dataset.remove);else if(b.dataset.move){const [i,step]=b.dataset.move.split(':').map(Number);[ordered[i],ordered[i+step]]=[ordered[i+step],ordered[i]]}else return;update()});
 $('#planSearch').addEventListener('input',update);$('#planMuscle').addEventListener('change',update);
 form.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(form);const chosen=fd.getAll('days').map(Number);if(!chosen.length){toast('Kies minstens één dag.');return}const name=fd.get('name').trim();state.schedule=state.schedule.filter(x=>!related.some(r=>r.id===x.id));for(const day of chosen){const existing=related.find(x=>x.day===day);state.schedule.push({id:existing?.id||uid(),day,name,ids:[...ordered]})}state.goal=new Set(state.schedule.map(x=>x.day)).size||1;save();close();render()});
 update();
}
function installV3(){
 initV3();
 monthView=fourWeeks;exerciseList=groupedLibrary;planEditor=smartPlan;
 const oldToday=newToday;newToday=function(){return oldToday().replace('</div><div class="section-head','<button class="secondary" style="width:100%;margin-top:12px" data-action="calendarWeek">Week toevoegen aan agenda</button></div><div class="section-head')};
 const baseSchedule=schedule;schedule=function(){return baseSchedule().replace('<h1>SCHEMA.</h1>','<h1>SCHEMA.</h1><button class="secondary" style="width:100%;margin-bottom:12px" data-action="calendarWeek">Week toevoegen aan agenda</button>')};
 document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const [action,id]=b.dataset.action.split(':');if(action==='calendarWeek')exportWeek();if(action==='addToPlan')addToPlan(id)},true);
 document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
 document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
}
