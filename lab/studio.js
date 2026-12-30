import {equipment,serviceCalls,faults,getEquipment,getCall} from './core/catalog.js'
import * as engine from './core/engine.js'
import * as pt from './core/refrigerant.js'
import * as calc from './core/calc.js'
import * as field from './core/field.js'
import {b,esc,row,$,icon} from './ui.js'

const option=(id,label=id)=>`<option value="${esc(id)}">${esc(label)}</option>`
const choices=list=>list.map(x=>option(x.id,x.label||x.name)).join('')
const select=(id,label,options)=>`<label>${label}<select id="${id}">${options}</select></label>`
const num=(id,label,value)=>`<label>${label}<input required type="number" step="any" inputmode="decimal" id="${id}" value="${value}"></label>`
const submit=label=>`<button class="primary wide">${label}</button>`
const home=()=>b('studio:home','Academy','arrow-left','link')
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('academy-'+k))||f}catch{return f}}
const store=(k,x)=>{try{localStorage.setItem('academy-'+k,JSON.stringify(x))}catch{}}
let run=read('run',null),record=read('passes',{}),desk=read('desk',null)
const labels={calls:'Practice cases',parts:'Parts explorer',pt:'Pressure & temperature',calc:'Calculators',desk:'Field notebook'}
export function studio(tab,show){
  const open=(title,body)=>show('studio',title,home()+body,true)
  if(tab==='home'){
    const active=run&&!run.done
    const next=active?getCall(run.s.callId):serviceCalls.find(c=>!Object.hasOwn(record,c.id))||serviceCalls[0]
    return show('studio','Academy',`
    <small>Guided practice · ${Object.keys(record).length} of ${serviceCalls.length} verified</small>
    <h3>${esc(next.title)}</h3><p>Take two readings, diagnose the fault, then verify your repair. Your residential call stays open separately.</p>
    ${b('studio:'+(active?'run':next.id),active?'Continue case':'Start case','play','primary wide')}
    ${b('studio:calls','Browse all cases','clipboard-list','secondary wide')}
    <h3>Hands-on practice</h3>
    ${b('practice','<div><b>Recovery &amp; charging</b><span>Fit hoses, purge, evacuate and weigh in a charge</span></div>','gauge','call study wide')}
    <h3>Reference &amp; tools</h3>
    <div class="grid">${[['parts','box','Terminals and faults'],['pt','gauge','Saturation, SH and SC'],['calc','zap','Power, capacitance and air'],['desk','notebook-pen','Record field checks']].map(([id,ic,t])=>b('studio:'+id,'<div><b>'+labels[id]+'</b><span>'+t+'</span></div>',ic,'call study')).join('')}</div>`,true)
  }
  if(tab==='calls'){
    open(labels.calls,'<p>Starting a new academy case replaces your active academy exercise. Completed results stay on this device.</p>'+equipment.map(eq=>'<h3>'+esc(eq.name)+'</h3><div class="grid">'+serviceCalls.filter(c=>c.equipmentId===eq.id).map(c=>b('studio:'+c.id,'<div><small>'+c.id+' · '+c.difficulty+'</small><b>'+esc(c.title)+'</b></div>',Object.hasOwn(record,c.id)?'circle-check':'clipboard-list','call')).join('')+'</div>').join(''))
    return
  }
  if(tab.startsWith('SC-')){
    if(run&&!run.done&&run.s.callId!==tab&&!confirm('Replace the active academy case?'))return
    if(!run||run.s.callId!==tab||run.done){
      const s=engine.createSession({callId:tab})
      run={s,log:[],message:'Select an instrument and collect two different checks.',done:false}
    }
    tab='run'
  }
  if(tab==='run')return exercise(open)
  if(tab==='parts'){
    open(labels.parts,`<div class="grid">${select('equip','Equipment',choices(equipment))}<label>Find a component<input id="partName" type="search" placeholder="Try valve or relay"></label></div><div id="list"></div>`)
    const filter=()=>{
      const eq=getEquipment($('equip').value)
      const results=eq.components.filter(part=>(part.name+' '+part.category+' '+part.summary).toLowerCase().includes($('partName').value.trim().toLowerCase()))
      $('list').innerHTML=results.map(part=>{
        const related=faults.filter(f=>f.equipmentId===eq.id&&f.componentId===part.id)
        return '<details><summary>'+esc(part.name)+'</summary><p>'+esc(part.summary)+'</p>'+row('Category',esc(part.category))+
          (part.terminals.length?row('Test points',esc(part.terminals.join(' · '))):'')+
          related.map(f=>'<p>'+esc(f.name)+'</p>'+serviceCalls.filter(c=>c.faultIds.includes(f.id)).map(c=>b('studio:'+c.id,'Practice '+c.id,'play','secondary wide')).join('')).join('')+'</details>'
      }).join('')||'<p>No match in this equipment.</p>'
    }
    $('equip').onchange=$('partName').oninput=filter;filter();return
  }
  if(tab==='pt'){
    open(labels.pt,`<form id="pt">${select('ref','Refrigerant',pt.REFRIGERANT_IDS.map(x=>option(x)).join(''))}<div class="grid">${num('low','Suction · psig',122)+num('suct','Suction line · °F',52)+num('high','Liquid · psig',375)+num('liq','Liquid line · °F',102)}</div>${submit('Calculate')}</form><div id="ptResult" aria-live="polite"></div>`)
    $('ref').value='R-410A'
    const update=()=>{
      const id=$('ref').value,rows=pt.chartRows(id)
      const side=(label,k,pressure,line)=>{
        const x=$(pressure).valueAsNumber,t=$(line).valueAsNumber,col=k+'Psig'
        const range=[rows[0][col],rows.at(-1)[col]]
        if(!Number.isFinite(t)||!(x>=range[0]&&x<=range[1]))return '<p>'+label+' requires a line temperature and pressure within '+range.join('–')+' psig.</p>'
        const sat=pt.saturationTempF(id,x,k),v=k==='dew'?t-sat:sat-t
        return row(k==='dew'?'Dew point':'Bubble point',sat.toFixed(2)+' °F')+row(label,v.toFixed(2)+' °F')+'<small>'+(k==='dew'?t+' − '+sat.toFixed(2):sat.toFixed(2)+' − '+t)+' °F</small>'
      }
      $('ptResult').innerHTML='<div class="data">'+side('Superheat','dew','low','suct')+side('Subcooling','bubble','high','liq')+'</div><p>'+esc(pt.refrigerantInfo(id).glideNote||'')+' Source · supplied CoolProp 8.2.0 tables, interpolated. Use the charging target specified for the equipment.</p><details><summary>Full P–T chart · °F / psig</summary>'+row('Temperature','Bubble / Dew')+rows.map(x=>row(x.tF+' °F',x.bubblePsig+' / '+x.dewPsig)).join('')+'</details>'
    }
    $('pt').oninput=update;$('pt').onsubmit=e=>{e.preventDefault();update()};update();return
  }
  if(tab==='calc'){
    const specs=[
      ['Resistance load',calc.ohmsLaw,['Voltage · V','Resistance · Ω'],[24,150]],
      ['Single-phase input',calc.singlePhasePower,['V','A','Power factor'],[240,12,.88]],
      ['Three-phase input',calc.threePhasePower,['V','A','Power factor'],[480,10,.9]],
      ['Voltage imbalance',calc.voltageImbalance,['AB · V','BC · V','CA · V'],[480,477,483]],
      ['Run capacitor',calc.capacitorTolerance,['Rated µF','Measured µF','Tolerance %'],[5,4.7,6]],
      ['Sensible cooling',calc.sensibleCapacity,['Airflow · CFM','Temperature drop · °F'],[1200,19]]
    ]
    open(labels.calc,select('formula','Calculation',specs.map(([name],i)=>option(i,name)).join(''))+'<form id="inputs"></form><div id="answer"></div>')
    const load=()=>{
      const [,fn,names,values]=specs[$('formula').value]
      $('inputs').innerHTML=names.map((name,i)=>num('n'+i,name,values[i])).join('')+submit('Calculate')
      const update=()=>{
        const args=names.map((n,i)=>$('n'+i).valueAsNumber)
        if(args.some((x,i)=>!(x>=0)||(!x&&(i===0||fn===calc.ohmsLaw))||(names[i]==='Power factor'&&x>1)||(names[i]==='Tolerance %'&&x>100))){
          $('answer').textContent='Check the values. Use a positive rating and a power factor between 0 and 1.';return
        }
        const r=fn(...args)
        $('answer').innerHTML='<div class="data"><small>'+esc(r.formula)+'</small><h3>'+esc(r.result)+'</h3><p>'+esc([...r.assumptions,...r.limitations].join(' · '))+'</p></div>'
      }
      $('inputs').oninput=update;$('inputs').onsubmit=e=>{e.preventDefault();update()};update()
    }
    $('formula').onchange=load;load();return
  }
  if(tab==='desk')return notebook(open)
}

export function advance(s,n){
 for(let i=0;i<n;i++)s=engine.tick(s,1)
 return s
}
export function disconnect(s){
 return engine.tick({...s,disconnectClosed:false,capacitorDischarged:true},1)
}
function exercise(open){
 const {s,log,done}=run,eq=getEquipment(s.equipmentId),c=getCall(s.callId)
 const on=s.disconnectClosed
 const again=(message)=>{run.message=message;exercise(open);$('academyMessage').scrollIntoView({block:'nearest'})}
 store('run',run)
 const temperatures=engine.temperatures(s)
 const meters=['VAC','Ω','A','°F',...(['heatpump','split'].includes(s.kind)?['µF']:[]),...(s.kind==='cascade'?['VDC']:[]),...(s.kind==='furnace'?[]:['psig'])]
 const fluids=s.kind==='cascade'?pt.CASCADE_HIGH_STAGE:pt.RESIDENTIAL_REFRIGERANTS
 const status=s.kind==='furnace'?s.furnaceStage:s.kind==='cascade'?s.chamberC.toFixed(1)+' °C / '+s.setpoint+' °C':s.mode+' · '+s.refrigerant
 const repairs=faults.filter(f=>f.equipmentId===eq.id)
 open(c.id,`<div class="data"><small>${esc(eq.name)}</small><h3>${esc(c.title)}</h3><p>${esc(c.complaint)}</p>
 ${row('Elapsed',s.timeSec+' s')+row(on?'Powered':'Isolated',esc(status))}
 ${s.kind==='cascade'?row('High / low stage',s.highStageRefrigerant+' / R-508B'):''}
 ${s.kind==='heatpump'?row('Defrost',s.defrost?'Active':'Idle')+row('Ice index',s.ice.toFixed(2)):''}</div>
 ${!done&&s.kind!=='furnace'?select('fluid',s.kind==='cascade'?'High-stage fixture':'Training fixture · matched refrigerant',fluids.map(x=>option(x)).join(''))+'<p>Changing fixture resets the exercise. These are separate simulated systems.</p>':''}
 <p role="status" id="academyMessage">${esc(run.message)}</p>
 ${done?b('studio:calls','Next exercise','arrow-right','wide primary'):`
 <div class="seg"><button id="switch">${on?'Isolate':'Restore'}</button><button id="step">+30 s</button><button id="fast">+5 min</button></div>
 <p>Isolation includes virtual zero-energy checks and capacitor discharge. Simulated terminals only.</p>
 ${select('instrument','Instrument',meters.map(x=>option(x)).join(''))}
 <div class="grid" id="pick"></div><button class="primary wide" id="measure">Record measurement</button>
 <details><summary>Repair & verification</summary><p>Record two different checks and isolate before repair. Some calls have multiple faults.</p>
 ${select('remedy','Action',repairs.map(f=>option(f.repairId,f.repairLabel)).join(''))}<button class="secondary wide" id="apply">Apply virtual repair</button></details>
 <button class="secondary wide" id="verifyCase">Verify operation</button>`}
 ${s.actions.length?'<details><summary>Service history</summary>'+s.actions.map(a=>'<p>'+esc(a)+'</p>').join('')+'</details>':''}
 <h3>Measurement log</h3>${log.slice().reverse().map(x=>row(esc(x.name)+' · '+x.at+' s',esc(x.value))).join('')}`)
 if(done)return
 if($('fluid')){
   const before=s.kind==='cascade'?s.highStageRefrigerant:s.refrigerant
   $('fluid').value=before
   $('fluid').onchange=()=>{
     if(log.length&&!confirm('Reset this exercise and its readings?')){$('fluid').value=before;return}
     const key=s.kind==='cascade'?'highStageRefrigerant':'refrigerant'
     run.s=engine.createSession({callId:c.id,[key]:$('fluid').value});run.log=[]
     again('Matched fixture selected.')
   }
 }
 $('switch').onclick=()=>{
   run.s=on?disconnect(s):{...s,disconnectClosed:true,capacitorDischarged:false}
   again(on?'Station isolated and discharged.':'Power restored. Advance time to observe operation.')
 }
 for(const [id,n] of [['step',30],['fast',300]])$(id).onclick=()=>{run.s=advance(s,n);again('Advanced '+n+' simulated seconds.')}
 const pick=()=>{
   const k=$('instrument').value
   const terminals=eq.terminals.filter(t=>k==='VDC'?t.id.startsWith('SSR'):!t.id.startsWith('SSR'))
   const options=choices(terminals)
   $('pick').innerHTML=k==='A'?select('red','Conductor',choices(eq.conductors)):k==='°F'?select('red','Sensor',Object.keys(temperatures).map(t=>option(t)).join('')):k==='psig'?select('red','Port',option('suction',s.kind==='cascade'?'Low-stage suction':'Suction')+option('liquid',s.kind==='cascade'?'High-stage liquid':'Liquid')):select('red','Red',options)+select('black','Black',options)
   if($('black'))$('black').selectedIndex=1
 }
 $('instrument').onchange=pick;pick()
 $('measure').onclick=()=>{
   const k=$('instrument').value,a=$('red').value,d=$('black')?.value
   if(a===d)return $('academyMessage').textContent='Select two different test points.'
   if(k==='VAC'&&['CAP-C','HERM','FAN','COMP-C','COMP-R','COMP-S'].some(t=>t===a||t===d))return $('academyMessage').textContent='Use the isolated capacitor or resistance tests for these terminals.'
   const r=k==='A'?engine.measureClamp(s,a):k==='°F'?engine.measureTemp(s,a):k==='psig'?engine.measureGauge(s,a):k==='Ω'?engine.measureResistance(s,a,d):k==='µF'?engine.measureCapacitance(s,a,d):engine.measureVoltage(s,a,d,k.toLowerCase())
   if(r.unsafe||r.valid===false)return $('academyMessage').textContent=r.note
   const value=k==='psig'?r.psig.toFixed(1)+' psig · '+r.refrigerant:r.display+' '+r.unit
   log.push({name:[a,d].filter(Boolean).sort().join(' – ')+' '+k,value,at:s.timeSec})
   again(value+' · '+(r.note||'Simulated service port'))
   $('instrument').value=k;pick()
 }
 $('apply').onclick=()=>{
   if(on||new Set(log.map(x=>x.name)).size<2)return again('Record two distinct checks and isolate the station first.')
   const result=engine.applyRepair(s,$('remedy').value)
   run.s=result.session;again(result.message)
 }
 $('verifyCase').onclick=()=>{
   const check=engine.verifyOperation(s)
   if(on&&check.ok){run.done=true;record[c.id]=s.timeSec;store('passes',record)}
   again(on?check.detail:'Restore the station before verification.')
 }
}

function fieldInput(f){
 const id='field-'+f.id
 if(f.unit.includes('/')||f.unit==='1 or 3'){
   const options=f.unit.split(/\/| or /)
   return select(id,esc(f.label),'<option value="">Choose…</option>'+options.map(x=>option(x)).join('')).replace('<select ','<select required ')
 }
 return '<label>'+esc(f.label)+' '+esc(f.unit)+'<input required '+(f.unit?'type="number" step="any"':'pattern=".*\\S.*"')+' maxlength="80" id="'+esc(id)+'"></label>'
}
function notebook(open){
 const save=()=>{store('desk',desk);notebook(open)}
 if(!desk){
   open('Field notebook',`<p>Practice with measurements you already have. This worksheet uses generic training assumptions. Follow equipment-specific service documentation for real work. Avoid personal information.</p>
   <form id="intake">${select('kind','Equipment',['Split AC','Gas furnace','Heat pump','Cascade chamber','Compressor'].map(x=>option(x)).join(''))}<label>Complaint<textarea required maxlength="350" id="complaint"></textarea></label>${submit('Start worksheet')}</form>`)
   $('intake').onsubmit=e=>{
     e.preventDefault()
     const intake={category:$('kind').value,model:'',serial:'',freeText:'',complaint:$('complaint').value,refrigerant:'',alarm:''}
     const session=field.startFieldSession({...intake,complaint:intake.category==='Compressor'?'compressor not starting':''})
     session.facts=['Complaint recorded: '+intake.complaint]
     desk={intake,session};save()
   }
   return
 }
 const {session:z,intake}=desk,t=z.currentTask
 const form=z.phase==='report'?'<p>Verification recorded · '+esc(z.verification)+'</p>':z.phase==='verify'?
   select('outcome','Original complaint resolved?',option('no','No')+option('yes','Yes'))+'<label>Verification notes<textarea required id="memoField"></textarea></label>'+submit('Check outcome'):
   !t?'<label>Document the simulated repair<textarea required id="memoField"></textarea></label>'+submit('Continue to verification'):
   `<small>${esc(t.instrument)}</small><h3>${esc(t.title)}</h3><p>${esc(t.inspect)} · ${esc(t.where)}</p><p>${esc(t.safety)}</p>
    ${t.fields.map(fieldInput).join('')}
    <p>${esc(t.expected)}</p>${submit('Record checks')}<button type="button" class="secondary wide" id="skip">Cannot perform</button>`
 open('Field notebook',`<div class="data"><small>${esc(intake.category)}</small><h3>${esc(intake.complaint)}</h3><p>${esc(z.lastExplanation)}</p></div>
 <form id="entry">${form}</form>
 <details><summary>Possible causes</summary>${z.hypotheses.map(h=>row(esc(h.label),esc(h.status))).join('')}</details>
 <details><summary>Measurements · ${z.measurements.length}</summary>${z.measurements.map(n=>row(esc(n.kind),esc(n.value+' '+n.unit))).join('')}</details>
 <button class="secondary wide" id="copyDesk">Download notes</button><button class="secondary wide" id="clearDesk">New worksheet</button>`)
 $('entry').onsubmit=e=>{
   e.preventDefault()
   if(z.phase==='verify')desk.session=field.submitVerification(z,$('outcome').value==='yes',$('memoField').value)
   else if(!t)desk.session=field.recordRepair(z,$('memoField').value)
   else desk.session=field.submitTask(z,intake,Object.fromEntries(t.fields.map(f=>[f.id,$('field-'+f.id).value])),false)
   save()
 }
 if($('skip'))$('skip').onclick=()=>{desk.session=field.submitTask(z,intake,{},true);save()}
 $('clearDesk').onclick=()=>{if(confirm('Replace this worksheet? Download your notes first to keep a copy.')){desk=null;save()}}
 $('copyDesk').onclick=()=>{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify(desk,null,2)],{type:'application/json'}))
   link.download='service-worksheet.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}
