const movementTips={
 'bench press':'Zet je voeten stabiel op de grond en trek je schouderbladen licht naar achteren. Laat het gewicht gecontroleerd zakken en duw omhoog. Houd je polsen recht.',
 'lat pulldown':'Zit stabiel met de bovenbenen onder de kussens. Trek de stang richting je bovenborst en laat gecontroleerd terugveren. Vermijd achterover zwaaien.',
 'leg press':'Stel de stoel zo in dat je rug en heupen steun houden. Plaats je voeten stabiel op de plaat. Laat de knieën gecontroleerd buigen en strek zonder ze hard op slot te zetten.',
 'squat':'Houd je voeten stabiel en je romp aangespannen. Buig je heupen en knieën gecontroleerd, met knieën in de richting van je tenen. Kom gecontroleerd omhoog.',
 'deadlift':'Plaats het gewicht dicht bij je lichaam. Buig vanuit je heupen, span je romp aan en houd je rug in een natuurlijke houding. Strek je heupen en knieën samen.',
 'curl':'Houd je bovenarmen stabiel en buig de ellebogen gecontroleerd. Laat het gewicht rustig zakken. Vermijd zwaaien vanuit de rug.',
 'row':'Houd je romp stabiel en trek je ellebogen naar achteren. Laat de schouderbladen gecontroleerd naar voren bewegen bij het teruggaan.',
 'shoulder press':'Zit of sta stevig met je romp aangespannen. Druk het gewicht gecontroleerd boven je hoofd en laat het rustig zakken zonder je rug overdreven te hollen.',
 'lateral raise':'Houd je ellebogen licht gebogen en til je armen gecontroleerd op tot ongeveer schouderhoogte. Vermijd zwaaien.',
 'triceps pushdown':'Houd je bovenarmen dicht bij je romp. Strek de ellebogen gecontroleerd en laat het gewicht langzaam terugkomen.',
 'plank':'Steun op je onderarmen en tenen. Houd je romp in een rechte lijn, adem rustig en voorkom dat je heupen doorzakken.'
};
function instructionFor(e){
 const name=e.name.toLowerCase();
 const found=Object.entries(movementTips).find(([key])=>name.includes(key));
 if(found)return found[1];
 if(e.muscle==='Cardio')return 'Stel het apparaat in op een comfortabel tempo. Begin rustig, bouw geleidelijk op en houd een tempo aan dat je kunt volhouden.';
 if(e.muscle==='Buik')return 'Houd je romp aangespannen en beweeg gecontroleerd. Adem rustig, vermijd trekken aan je nek en stop als je techniek verslechtert.';
 return 'Stel de machine en zitting passend in. Begin met een beheersbaar gewicht, houd een stabiele houding aan en beweeg gecontroleerd binnen een comfortabel bewegingsbereik. Vraag de sportschool om uitleg bij een onbekende oefening.';
}
function profileEditor(){
 const p=state.profile||{};
 formModal('Trainingsprofiel','<label>Leeftijd (optioneel)<input type="number" min="10" max="100" name="age" value="'+esc(p.age||'')+'"></label><label>Ervaring<select name="experience">'+['Beginner','Enige ervaring','Gevorderd'].map(x=>'<option '+(p.experience===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Trainingsdoel<select name="goal">'+['Algemene fitheid','Spiermassa','Sterker worden','Conditie'].map(x=>'<option '+(p.goal===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Trainingstijd (minuten)<input type="number" name="minutes" min="15" max="180" value="'+(p.minutes||60)+'" required></label><label>Apparatuur en voorkeuren<textarea name="preferences">'+esc(p.preferences||'')+'</textarea></label><label>Relevante beperkingen (optioneel)<textarea name="limitations">'+esc(p.limitations||'')+'</textarea></label>',fd=>{state.profile=Object.fromEntries(fd.entries());state.profile.minutes=+fd.get('minutes')});
}
function cardioCard(a,e){
 return '<div class="card"><h2>Cardio registreren</h2><label>Minuten<input id="cardioMinutes" type="number" min="1" max="300" value="15"></label><label>Afstand (km, optioneel)<input id="cardioDistance" type="number" min="0" step="0.1" value="0"></label><label>Snelheid (km/u, optioneel)<input id="cardioSpeed" type="number" min="0" step="0.1" value="0"></label><button class="primary" data-action="logCardio">Cardio afronden</button></div>';
}
async function generateProfilePlan(requestedDays=null,fromProfile=false){
 const key=localStorage.getItem('geminiKey');if(!key){pendingPlanDays=requestedDays;pendingPlanFromProfile=fromProfile;connectionEditor();return}
 modal('<h2>AI maakt je schema</h2><p>Je profiel, trainingsdagen en beschikbare oefeningen worden geanalyseerd.</p><button class="secondary" data-action="close">Sluiten</button>');
 try{
  const model=localStorage.getItem('geminiModel')||'gemini-2.5-flash';
  const context={profile:state.profile,days:requestedDays?requestedDays.map(day=>({day})):state.schedule.map(p=>({day:p.day,name:p.name})),exercises:state.exercises.map(e=>({id:e.id,name:e.name,muscle:e.muscle})),history:state.history.slice(-4)};
  const prompt='Maak een trainingsschema voor de bestaande trainingsdagen en spiergroepen. Gebruik alleen bestaande oefening-ID’s. Houd rekening met ervaring, herstel, beschikbare tijd (een flexibele richtlijn, geen harde limiet) en leeftijd. Begin voorzichtig. Geef uitsluitend JSON in de vorm {"plans":[{"day":1,"name":"Chest & Biceps","ids":["id"]}],"reason":"korte uitleg"}. Context: '+JSON.stringify(context);
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json'}})});
  if(!response.ok)throw Error('Gemini status '+response.status);
  const data=await response.json(),result=JSON.parse(data.candidates[0].content.parts[0].text);
  if(!Array.isArray(result.plans)||!result.plans.length)throw Error('Ongeldig voorstel');
  const plans=result.plans.map(p=>({id:state.schedule.find(x=>x.day===p.day)?.id||uid(),day:Number(p.day),name:String(p.name||''),ids:[...new Set(Array.isArray(p.ids)?p.ids.filter(id=>byId(id)):[])]})).filter(p=>Number.isInteger(p.day)&&p.day>=0&&p.day<=6&&p.name&&p.ids.length);
  if(!plans.length||plans.length!==result.plans.length||new Set(plans.map(p=>p.day)).size!==plans.length||(requestedDays&&(plans.length!==requestedDays.length||plans.some(p=>!requestedDays.includes(p.day)))))throw Error('Het voorstel bevat ongeldige trainingsdagen of oefeningen.');
  modal('<h2>AI-schemavoorstel</h2><p>'+esc(result.reason||'')+'</p>'+plans.map(p=>'<div class="card"><h3>'+esc(fullDays[p.day]+' · '+p.name)+'</h3>'+rows(p)+'</div>').join('')+'<div class="stack"><button class="primary" id="approvePlan">Goedkeuren en bewaren</button><button class="secondary" id="retryPlan">Opnieuw genereren</button><button class="secondary" id="rejectPlan">Afkeuren</button></div>');
  $('#approvePlan').onclick=()=>{state.schedule=plans;state.goal=new Set(plans.map(p=>p.day)).size;save();close();render();if(fromProfile)settings()};
  $('#retryPlan').onclick=()=>generateProfilePlan(requestedDays,fromProfile);
  $('#rejectPlan').onclick=()=>{close();if(fromProfile)settings()};
 }catch(error){modal('<h2>Schema niet beschikbaar</h2><p>'+esc(error.message)+'</p><div class="stack"><button class="primary" id="retryPlan">Opnieuw genereren</button><button class="secondary" id="rejectPlan">Afkeuren</button></div>');$('#retryPlan').onclick=()=>generateProfilePlan(requestedDays,fromProfile);$('#rejectPlan').onclick=()=>{close();if(fromProfile)settings()}}
}
function installCoaching(){
 state.profile??={experience:'Beginner',goal:'Algemene fitheid',minutes:60};
 state.exercises.forEach(e=>{e.minReps??=Math.max(1,e.reps-4);e.step??=2.5});save();
 const baseRender=render;render=function(){baseRender();const a=state.active;const e=a?.exercises[a.index];if(route()==='training'&&e?.muscle==='Cardio'){const form=$('#setForm');form?.closest('.card')?.remove();const completed=a.lifts.filter(l=>l.id===e.id);if(completed.length){const button=document.querySelector('[data-action=logCardio]');if(button){button.disabled=true;button.textContent='Cardio geregistreerd'}const next=document.querySelector('[data-action=next]');if(next)next.textContent='Volgende oefening'}}};
 const baseSettings=settings;settings=function(){baseSettings();$('#editor').insertAdjacentHTML('beforebegin','<button class="secondary" style="width:100%" data-action="profile">Trainingsprofiel</button>')};
 const baseCoach=coach;coach=function(){return baseCoach().replace('<h1>JOUW COACH.</h1>','<h1>JOUW COACH.</h1><div class="card"><div class="row between"><div><h3>Trainingsprofiel</h3><small class="muted">'+esc(state.profile.experience||'Beginner')+' · '+esc(state.profile.goal||'Algemene fitheid')+'</small></div><button class="mini" data-action="profile">Bewerk</button></div></div>')};
 document.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(!b)return;switch(b.dataset.action){
  case 'profile':profileEditor();break;
  case 'aiApplyPlan':generateProfilePlan();break;
  case 'aiRecovery':{const f=$('#chatForm');if(f){f.elements.question.value='Analyseer mijn afgelopen trainingen en geef voorzichtig hersteladvies voor de komende trainingsdagen. Houd rekening met mijn trainingsprofiel en ervaren zwaarte.';f.requestSubmit()}break}
  case 'logCardio':{const a=state.active,e=a.exercises[a.index],minutes=+$('#cardioMinutes').value,distance=+$('#cardioDistance').value,speed=+$('#cardioSpeed').value;if(minutes<1||minutes>300||distance<0||speed<0){toast('Controleer de cardiogegevens');break}if(a.lifts.some(l=>l.id===e.id&&l.minutes))break;a.lifts.push({id:e.id,name:e.name,muscle:e.muscle,weight:0,reps:0,minutes,distance,speed});save();toast('Cardio geregistreerd');render();break}
 }},true);
}
