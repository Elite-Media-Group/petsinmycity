(() => {
'use strict';
const $ = id => document.getElementById(id);
const tool = $('planner').dataset.tool, key = 'pimc-plan-v1-'+tool;
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const today = new Date();
const localDate = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const localTime = () => {const d=new Date();return localDate(d)+'T'+d.toTimeString().slice(0,5)};
const blank = () => ({pet:'',records:[],checks:{},extra:[]});
let plans, pets=[], idx=0, p, editing=-1;
try {plans=JSON.parse(localStorage.getItem(key))}catch{}
try {pets=JSON.parse(localStorage.getItem('pimc-my-pets-v1'))?.pets||[]}catch{}
if(!Array.isArray(plans)||!plans.length) plans=[blank()];
function save(){
 try{
   localStorage.setItem(key,JSON.stringify(plans));
   $('save').textContent='Saved in this browser only · No automatic alerts';
 }catch{$('save').textContent='Storage unavailable. Print a copy before leaving this page.'}
}
function menu(){
 $('plans').innerHTML=plans.map((q,i)=>'<option value="'+i+'">'+esc(q.pet||'Plan '+(i+1))+'</option>').join('');
 $('plans').value=idx;
}
function field(k,title,type='text',options=''){
 const attrs=' data-key="'+k+'" id="f-'+k+'" '+options;
 let control;
 if(Array.isArray(type)) control='<select'+attrs+'>'+type.map(v=>'<option'+(p[k]===v?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
 else if(type==='notes') control='<textarea maxlength="3000"'+attrs+'>'+esc(p[k])+'</textarea>';
 else control='<input type="'+type+'" maxlength="160"'+attrs+' value="'+esc(p[k])+'">';
 return '<label>'+title+control+'</label>';
}
const group=(...items)=>'<div class="grid">'+items.join('')+'</div>';
const box=(title,body,cls='')=>'<section class="'+cls+'"><h2>'+title+'</h2>'+body+'</section>';
const med=tool==='medication-tracker', cost=tool==='pet-cost-calculator', senior=tool==='senior-pet-planner', travel=tool==='travel-checklist';
const costs=[
 ['Monthly expenses',['Food & treats','Litter & supplies','Insurance premiums','Grooming','Walking & daycare','Routine medications','Other monthly costs']],
 ['Annual expenses',['Vet visits & tests','Licenses','Boarding & travel','Other annual costs']],
 ['One-time purchases',['Adoption or purchase','Crate, bed & equipment','Initial appointments','Other setup costs']]
];
function budget(){
 return '<section class="totals" aria-live="polite" id="totals"></section><p>Enter your own amounts in US dollars. Leave unused fields blank. Include each bill only once.</p>'+
 costs.map(([title,labels],i)=>box(title,group(...labels.map((label,j)=>field('c'+i+j,label+' ($)','number','min="0" max="99999999" step="0.01" inputmode="decimal" placeholder="0.00"'))))).join('')+
 box('How the totals work','Monthly average includes one twelfth of annual bills. The first year also includes setup costs. Later years assume the same recurring expenses.');
}
function calculate(){
 if([...$('work').querySelectorAll('input[type=number]')].some(el=>!el.validity.valid)){
 $('totals').textContent='Use positive amounts or zero, with up to two decimal places.';return}
 const [m,a,s]=costs.map(([,rows],i)=>rows.reduce((sum,_,j)=>sum+Math.round(Number(p['c'+i+j]||0)*100),0));
 const currency=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
 $('totals').innerHTML=group(...[['Monthly average',m+a/12],['First year',12*m+a+s],['Recurring year',12*m+a],['One-time total',s]].map(([label,n])=>'<div>'+label+'<b>'+currency(n)+'</b></div>'));
}
const fields=med?['drug','dose','schedule','due','status','actual','note']:['date','mobility','appetite','sleep','note'];
const labels=med?['Medication','Label instructions','Schedule','Scheduled','Status','Given at','Notes']:['Date','Movement','Food & water','Sleep & behavior','Notes'];
function draft(){
 const body=med?group(field('drug','Medication name','text','required'),field('dose','Dose and route as prescribed','text','required'),field('schedule','Schedule from the label'),field('due','Scheduled date and time','datetime-local','required'),field('status','Dose status',['Planned','Given','Skipped']),field('actual','Actual time given','datetime-local')):group(field('date','Journal date','date','required'),field('mobility','Walking, stairs & play'),field('appetite','Eating & drinking'),field('sleep','Sleep & behavior'));
 return box(med?'Track a dose':'Add a daily observation',body+field('note',med?'Caregiver notes':'Other changes or questions','notes')+
 '<div class="bar"><button id="record">'+(editing>=0?'Save changes':med?'Add dose':'Save observation')+'</button>'+(editing>=0?'<button id="cancel">Cancel edit</button>':'')+'</div><p id="error" role="alert"></p>','draft');
}
function history(){
 return box(med?'Dose log':'Observation history',p.records.map((r,i)=>({r,i})).sort((a,b)=>(b.r.due||b.r.date).localeCompare(a.r.due||a.r.date)).map(({r,i})=>
 '<div class="record">'+fields.map((k,j)=>r[k]?'<strong>'+labels[j]+'</strong> · '+esc(['due','actual'].includes(k)?r[k].replace('T',' '):r[k])+'\n':'').join('')+
 '<button data-edit="'+i+'">Edit</button><button class="remove" data-remove="'+i+'">Remove</button></div>').join('')||'<p>No entries yet.</p>');
}
function record(){
 const inputs=Array.from($('work').querySelectorAll('.draft [data-key]'));
 if(inputs.some(el=>!el.reportValidity())) return;
 const r=Object.fromEntries(inputs.map(el=>[el.dataset.key,el.value.trim()]));
 let error='';
 if(med){
 if(!r.drug||!r.dose) error='Enter the medication and prescribed directions.';
 if(r.status==='Given'&&(!r.actual||r.actual>localTime())) error='Enter the actual time given, no later than now.';
 if(r.status!=='Given')r.actual='';
 if(p.records.some((x,i)=>i!==editing&&x.drug.toLowerCase()===r.drug.toLowerCase()&&x.due===r.due))error='This medication already has an entry for that time. Edit it below.';
 }else if(!r.mobility&&!r.appetite&&!r.sleep&&!r.note)error='Add at least one observation.';
 if(error){$('error').textContent=error;return}
 if(editing<0)p.records.push(r);else p.records[editing]=r;
 if(med){p.status='Planned';p.due='';p.actual='';p.note=''}else fields.forEach(k=>delete p[k]);
 delete p.editing;editing=-1;save();render();$('record').focus();
}
function tasks(){
 if(travel){
 const groups=[
 ['Before leaving',['Confirm pet policies and fees with lodging','Check destination rules and document deadlines','Save the nearest emergency vet and contact details','Check ID tag and microchip contact information']],
 ['Packing list',['Pack food, water and bowls','Bring leash, waste bags or litter supplies','Pack prescribed medication and written directions','Bring a recent photo, records and familiar bedding']]
 ];
 if(p.mode==='Flight')groups.push(['Flying',['Reserve a pet spot with the airline','Confirm carrier dimensions and check-in location','Check airline paperwork and connection rules']]);
 else groups.push(['By car',['Fit the travel crate or restraint','Map rest stops and pet-friendly overnight stops','Pack cleanup supplies']]);
 if(p.region==='International')groups.unshift(['Border requirements',['Check import and return requirements with official authorities','Arrange required certificates and endorsements','Confirm transit country requirements']]);
 return groups;
 }
 if(senior)return [
 ['Comfort at home',['Review access to favorite sleeping spots','Check traction on floors and steps','Check access to water, food and toilet areas']],
 ['Prepare for the visit',['List all medications and supplements','Write down changes and when they started','Bring photos or videos of new behavior','Ask the vet about comfort, diet and a follow-up plan']]];
 return [
 ['Before arrival',['Choose a veterinarian and arrange a first visit','Prepare a quiet sleeping area','Secure cords, cleaning products and small objects','Confirm current food and feeding routine','Set up a collar, ID tag and leash']],
 ['First day',['Collect adoption and health records','Show your puppy the sleeping and toilet areas','Agree who handles meals and potty breaks','Introduce household members calmly']],
 ['First week',['Review vaccination and parasite prevention plans with the vet','Discuss safe social experiences with your vet','Confirm microchip registration details','Practice short reward-based training sessions']],
 ['First month',['Review the daily routine','Check collar and harness fit','Schedule the next veterinary visit','Review costs in the pet budget calculator']]];
}
function checklist(){
 let rows=tasks();
 if(p.extra.length)rows.push(['My tasks',p.extra]);
 const all=rows.flatMap(r=>r[1]);
 const done=all.filter(label=>p.checks[label]===true).length;
 $('tasks').innerHTML='<strong role="status">'+done+' of '+all.length+' completed</strong><progress aria-label="Checklist progress" value="'+done+'" max="'+all.length+'"></progress>'+
 rows.map(([title,list])=>box(title,list.map(label=>'<label class="check"><input type="checkbox" data-task="'+esc(label)+'" '+(p.checks[label]===true?'checked':'')+'>'+esc(label)+'</label>'+(title==='My tasks'?'<button class="remove" data-drop="'+esc(label)+'">Remove task</button>':'')).join(''))).join('');
}
function schedule(){
 const el=$('timing');if(!el)return;
 if(travel&&p.returnDate&&p.start&&p.returnDate<p.start){el.textContent='Return must be on or after departure.';return}
 if(!p.start){el.textContent='';return}
 const delta=(Date.parse(p.start)-Date.parse(localDate(new Date())))/86400000;
 if(!Number.isFinite(delta)){el.textContent='';return}
 el.textContent=travel?(delta>0?delta+' days until departure':delta===0?'Departure day':'Departure date has passed'):(delta>0?delta+' days until homecoming':'Day '+(1-delta)+' at home');
 if(travel&&p.returnDate)el.textContent+=' · '+(1+(Date.parse(p.returnDate)-Date.parse(p.start))/86400000)+' calendar days';
}
function plan(){
 const details=travel?group(field('destination','Destination'),field('start','Departure','date'),field('returnDate','Return','date'),field('mode','Travel method',['Car','Flight']),field('region','Destination type',['Domestic','International']))+'<p>Requirements vary by destination. <a href="https://www.aphis.usda.gov/pet-travel" target="_blank" rel="noopener">Check USDA pet travel rules ↗</a></p>':
 senior?group(field('vet','Veterinary practice'),field('visit','Next visit','datetime-local'))+field('questions','Questions for the appointment','notes')+'<p>This journal cannot assess illness. Contact a veterinarian for concerns. <a href="/tools/emergency-finder/">Find emergency care</a></p>':
 group(field('start','Homecoming date','date'),field('visit','First vet visit','datetime-local'),field('vet','Veterinary practice'),field('owner','Primary caregiver'))+field('routine','Daily routine · meals, toilet breaks, play and rest','notes')+'<a href="/tools/pet-cost-calculator/">Plan puppy expenses →</a>';
 return box(travel?'Trip details':senior?'Veterinary visit':'Welcome home',details+'<p id="timing" role="status"></p>')+
 (senior?draft()+history():'')+'<div id="tasks"></div><div class="bar"><label>Custom task<input id="newTask" maxlength="150"></label><button id="task">Add task</button></div>'+field('notes',travel?'Reservations, contacts and packing notes':'Care plan notes','notes');
}
function actual(){
 if(!med)return;
 const el=$('f-actual');
 el.disabled=p.status!=='Given';el.required=!el.disabled;
 if(el.disabled){el.value='';p.actual=''}
}
function render(){
 p=plans[idx];editing=p.editing??-1;menu();
 if(senior&&!p.date)p.date=localDate(new Date());
 $('work').innerHTML=field('pet','Pet or plan name','text','list="petNames" placeholder="Enter a name or choose from My Pets"')+
 '<datalist id="petNames">'+pets.filter(x=>x?.name).map(x=>'<option value="'+esc(x.name)+'"></option>').join('')+'</datalist>'+
 (cost?budget():med?'<p>Copy your veterinarian’s directions. This log does not calculate doses or decide what to do about a missed dose. Check with your vet if unsure. Record times in your local time zone.</p>'+draft()+history():plan());
 if(cost)calculate();else if(med)actual();else{schedule();checklist()}
}
$('work').oninput=e=>{
 const el=e.target,k=el.dataset.key;
 if(!k)return;
 p[k]=el.value;
 if(k==='pet')menu();
 if(k==='status')actual();
 if(cost)calculate();
 if(k==='mode'||k==='region')checklist();
 if(k==='start'||k==='returnDate')schedule();
 save();
};
$('work').onchange=e=>{
 const label=e.target.dataset.task;
 if(!label)return;
 p.checks[label]=e.target.checked;save();
 const list=tasks().flatMap(x=>x[1]).concat(p.extra);
 const n=list.filter(x=>p.checks[x]===true).length;
 $('tasks').querySelector('strong').textContent=n+' of '+list.length+' completed';
 $('tasks').querySelector('progress').value=n;
};
$('work').onclick=e=>{
 const el=e.target, {edit,remove,drop}=el.dataset;
 if(el.id==='record'){record();return}
 if(el.id==='task'){
 const label=$('newTask').value.trim();
 if(!label||label in Object.prototype||tasks().flatMap(x=>x[1]).concat(p.extra).includes(label)){ $('newTask').setCustomValidity('Add a unique task.');$('newTask').reportValidity();return}
 p.extra.push(label);$('newTask').value='';save();checklist();return;
 }
 if(drop){p.extra=p.extra.filter(x=>x!==drop);delete p.checks[drop];save();checklist();return}
 if(edit!==undefined){editing=p.editing=Number(edit);Object.assign(p,p.records[editing]);render();$('f-'+fields[0]).focus();return}
 if(el.id==='cancel'){delete p.editing;editing=-1;fields.forEach(k=>delete p[k]);save();render();return}
 if(remove!==undefined&&confirm('Remove this log entry?')){p.records.splice(Number(remove),1);delete p.editing;editing=-1;fields.forEach(k=>delete p[k]);save();render()}
};
$('work').addEventListener('input',e=>e.target.setCustomValidity(''));
$('plans').onchange=e=>{idx=Number(e.target.value);editing=-1;render()};
$('add').onclick=()=>{idx=plans.push(blank())-1;editing=-1;save();render();$('f-pet').focus()};
$('clear').onclick=()=>{if(confirm('Delete this plan and its history from this browser?')){plans.splice(idx,1);if(!plans.length)plans.push(blank());idx=0;editing=-1;save();render()}};
window.addEventListener('beforeprint',()=>{
 document.querySelectorAll('#work .paper').forEach(n=>n.remove());
 document.querySelectorAll('#work [data-key]').forEach(el=>{
 const span=document.createElement('span');span.className='paper';span.textContent=el.value||'—';el.after(span);
 });
});
$('print').onclick=()=>window.print();
render();save();
})();