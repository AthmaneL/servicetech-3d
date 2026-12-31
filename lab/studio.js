import {directory,bindDirectory,suggestedTests} from './residential.js'
import {station,bindStation,leaveStation,gauges} from './academy.js'
import {library} from './core/docs.js'
import {equipment as catalog,serviceCalls as cases,faults,getEquipment,getCall} from './core/catalog.js'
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
// Keep dormant equipment in the engine so historical work remains readable.
const equipment=catalog.filter(eq=>eq.kind!=='cascade')
const serviceCalls=cases.filter(c=>equipment.some(eq=>eq.id===c.equipmentId))
const available=id=>serviceCalls.some(c=>c.id===id)
const allReports=read('reports',{})
const reports=Object.fromEntries(Object.entries(allReports).filter(([id])=>available(id)))
const record=read('passes',{})
// Never overwrite a paused job or worksheet when starting residential work.
const jobKey=read('run',null)?.s?.kind==='cascade'?'residential-run':'run'
const deskKey=read('desk',null)?.session?.equipmentClass==='chamber'?'residential-desk':'desk'
let run=read(jobKey,null),desk=read(deskKey,null)
const labels={calls:'Practice cases',parts:'Parts explorer',pt:'Pressure & temperature',calc:'Calculators',desk:'Field notebook',docs:'Reference library'}
export function guidedCases(){
 return serviceCalls.map(c=>({
   id:c.id,action:'studio:'+c.id,mode:'Academy',system:getEquipment(c.equipmentId).kind,
   title:c.title,complaint:c.complaint,complete:Object.hasOwn(record,c.id),
   active:run?.s.callId===c.id&&!run.done
 }))
}
export function studio(tab,show,photo){
  leaveStation(true)
  if(run && run.s.lockApplied===undefined){
    run.s={...engine.createSession({callId:run.s.callId}),...run.s}
    if(!run.s.disconnectClosed)run.s.capacitorDischarged=false
  }
  const open=(title,body)=>show('studio',title,home()+body,true)
  if(run&&!run.done&&run.log.length&&!run.s.measurements.length){
    run.s.measurements=run.log.map(x=>({location:x.name,value:x.value,instrument:x.name.endsWith(' VAC')?'Multimeter':'Legacy reading'}))
  }
  if(tab==='home'){
    const active=run&&!run.done
    const next=active?getCall(run.s.callId):serviceCalls.find(c=>!Object.hasOwn(record,c.id))||serviceCalls[0]
    return show('studio','Academy',`
    <small>Guided practice · ${Object.keys(record).filter(available).length} of ${serviceCalls.length} verified</small>
    <h3>${esc(next.title)}</h3><p>Take two readings, diagnose the fault, then verify your repair. Your residential call stays open separately.</p>
    ${b('studio:'+(active?'run':next.id),active?'Continue case':'Start case','play','primary wide')}
    ${b('studio:calls','Browse all cases','clipboard-list','secondary wide')}
    ${Object.keys(reports).length?b('studio:reports','Saved case reports','notebook-pen','link'):''}
    <h3>Hands-on practice</h3>
    ${b('demoSeq','<div><b>Sequence of operation</b><span>Watch startup, safety checks and shutdown</span></div>','play','call study wide')}
    ${b('practice','<div><b>Recovery &amp; charging</b><span>Fit hoses, purge, evacuate and weigh in a charge</span></div>','gauge','call study wide')}
    ${b('studio:SC-000206','<div><b>Furnace ignition</b><span>Watch the burners and measure flame signal</span></div>','flame','call study wide')}
    <h3>Reference &amp; tools</h3>
    <div class="grid">${[['parts','box','Terminals and faults'],['pt','gauge','Saturation, SH and SC'],['calc','zap','Power, capacitance and air'],['desk','notebook-pen','Record field checks'],['docs','book-open','Refrigerant data sources']].map(([id,ic,t])=>b('studio:'+id,'<div><b>'+labels[id]+'</b><span>'+t+'</span></div>',ic,'call study')).join('')}</div>`,true)
  }
  if(tab==='reports'){
    open('Saved case reports','<p>Latest verified attempt per case on this device.</p>'+Object.values(reports).sort((a,b)=>b.time-a.time).map(r=>'<details><summary>'+esc(r.id)+' · '+r.score.total+'/100 · '+esc(getCall(r.id).title)+'</summary>'+row('Completed',new Date(r.time).toLocaleDateString())+row('Diagnosis',esc(r.diagnosis))+r.readings.map(x=>row(esc(x.name),esc(x.value))).join('')+r.actions.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>').join('')+'<button class="secondary wide" id="saveCases">Download reports</button>')
    $('saveCases').onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(reports,null,2)],{type:'application/json'}))
      a.download='academy-cases.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    }
    return
  }
  if(tab==='docs'){
    open(labels.docs,'<p>Use the pressure and temperature tables to calculate saturation. Check the equipment documentation for charging targets.</p>'+b('studio:pt','Open P–T calculator','gauge','secondary wide')+library.filter(d=>d.id==='coolprop-pt').map(d=>'<details><summary>'+esc(d.title)+'</summary><p>'+esc(d.notes)+'</p>'+d.facts.map(x=>'<small>'+esc(x.status)+' · '+esc(x.page)+'</small><p>'+esc(x.claim)+' — '+esc(x.value)+'</p>').join('')+'<a class="secondary wide" rel="noopener noreferrer" target="_blank" href="'+esc(d.url)+'">'+esc(d.publisher)+' ↗</a></details>').join(''))
    return
  }
  if(tab==='calls'){
    open(labels.calls,directory(guidedCases()))
    bindDirectory()
    return
  }
  if(tab.startsWith('SC-')){
    if(!available(tab))return studio('calls',show,photo)
    if(run&&!run.done&&run.s.callId!==tab&&!confirm('Replace the active academy case?'))return
    if(!run||run.s.callId!==tab||run.done){
      const s=engine.createSession({callId:tab})
      run={s,log:[],message:s.kind==='furnace'?'Use Next event to step through ignition. Select µA for flame signal or Manometer for gas and draft.':'Select an instrument and record two different checks.',done:false}
    }
    tab='run'
  }
  if(tab==='run')return exercise(open,photo)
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
      ['Compression ratio',calc.compressionRatio,['Suction · psig','Discharge · psig'],[122,375]],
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
 return engine.tick({...s,disconnectClosed:false,lockApplied:true,tagApplied:true,provedDead:true,capacitorDischarged:true},1)
}
function exercise(open,photo){
 const eq=getEquipment(run.s.equipmentId),c=getCall(run.s.callId),f=run.s.kind==='furnace',cascade=run.s.kind==='cascade'
 const repairs=faults.filter(x=>x.equipmentId===eq.id)
 const save=()=>store(jobKey,run)
 const again=(message,anchor='academyMessage')=>{
   run.message=message;exercise(open,photo)
   $(anchor)?.scrollIntoView({block:'nearest'})
 }
 const s=run.s,on=s.disconnectClosed,fluids=cascade?pt.CASCADE_HIGH_STAGE:pt.RESIDENTIAL_REFRIGERANTS
 const safe=!on&&s.lockApplied&&s.tagApplied&&s.provedDead
 const meters=['VAC','Ω','A','°F',...(f?['Manometer','µA']:['Manifold']),...(cascade?['VDC']:f?[]:['µF'])]
 const title={A:'Clamp · A','°F':'Temperature · °F','µA':'Flame signal · µA',Manometer:'Manometer · in. w.c.',Manifold:'Digital manifold'}
 const history='<details><summary>Service log · '+run.log.length+' readings</summary>'+run.log.slice().reverse().map(x=>row(esc(x.name)+' · '+x.at+' s',esc(x.value))).join('')+s.actions.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>'
 leaveStation()
 save()
 if(run.done){
   const result=engine.scoreSession(s)
   open(c.id,'<h3>'+esc(c.title)+'</h3><div class="data" id="academyMessage">'+esc(run.message)+row('Score',result.total+' / 100')+Object.entries(result.categories).map(([k,v])=>row(k.replace(/[A-Z]/g,x=>' '+x.toLowerCase()),v)).join('')+'</div>'+history+b('studio:calls','Next case','arrow-right','wide primary'))
   return
 }
 const n=new Set(run.log.filter(x=>!x.proof).map(x=>x.name)).size
 const safety=on?'Open disconnect':!s.lockApplied?'Apply lock':!s.tagApplied?'Attach tag':!s.provedDead?'Select VAC · L1 to '+(f?'Neutral':'L2'):!s.capacitorDischarged?'Verify stored energy released':'Restore power'
 open(c.id,`<h3>${esc(c.title)}</h3><p>${esc(c.complaint)}</p>
 <div class="academyBay">${station(s,photo)}
 <div class="academyTools">
 <small>${esc(eq.name)} · Training only</small>
 <p role="status" id="academyMessage">${esc(run.message)}</p>
 ${suggestedTests(c.id)}
 ${select('instrument','1 · Measure',meters.map(k=>option(k,title[k]||k)).join(''))}
 <div class="grid" id="pick"></div><div id="probeRack"></div><div id="displayA"></div>
 <button class="primary wide" id="measure">Record measurement · ${n} distinct</button>
 <h3>2 · Isolate &amp; diagnose</h3>
 <button id="switch" class="secondary wide">${safety}</button>
 <div class="isolation">${[['Off',!on],['Lock',s.lockApplied],['Tag',s.tagApplied],['Zero V',s.provedDead],['Stored energy',s.capacitorDischarged]].map(([t,x])=>'<span class="'+(x?'lit':'')+'">'+t+'</span>').join('')}</div>
 <details id="repairPanel"><summary>Diagnosis &amp; repair</summary>
 ${select('cause','Root cause',option('','Choose a diagnosis')+repairs.map(x=>option(x.rootCause)).join(''))}
 ${select('remedy','Repair',option('','Choose an action')+repairs.map(x=>option(x.repairId,x.repairLabel)).join(''))}
 <button class="secondary wide" id="apply">Apply virtual repair</button></details>
 <h3>3 · Restore &amp; verify</h3>
 <button class="secondary wide" id="verifyCase">Verify operation</button>
 ${history}
 ${f?'':`<details><summary>Fixture · ${cascade?s.highStageRefrigerant+' / R-508B':s.refrigerant}</summary>${select('fluid',cascade?'High stage':'Matched refrigerant',fluids.map(x=>option(x)).join(''))}<p>Changing fixture restarts the exercise.</p></details>`}
 <p>Virtual lockout sequence only. Real equipment requires a qualified technician and a complete energy-control procedure.</p>
 </div></div>`)
 const message=t=>{$('academyMessage').textContent=t;$('academyMessage').scrollIntoView({block:'nearest'})}
 if($('fluid')){
   const key=cascade?'highStageRefrigerant':'refrigerant'
   $('fluid').value=s[key]
   $('fluid').onchange=()=>{
     if(run.log.length&&!confirm('Reset this exercise and its readings?')){$('fluid').value=run.s[key];return}
     run={s:engine.createSession({callId:c.id,[key]:$('fluid').value}),log:[],done:false}
     again('Matched fixture selected.')
   }
 }
 $('switch').onclick=()=>{
   const s=run.s
   if(on)run.s=engine.tick({...s,disconnectClosed:false,lockApplied:false,tagApplied:false,provedDead:false,capacitorDischarged:false},1)
   else if(!s.lockApplied)s.lockApplied=true
   else if(!s.tagApplied){
     s.tagApplied=true;run.instrument='VAC';run.pair=['L1','L2']
     return again('Lock and tag applied. Record the line voltage, then check stored energy.','measure')
   }
   else if(!s.provedDead){
     $('instrument').value='VAC';run.pair=['L1','L2'];pick()
     return message('Record the line voltage to verify isolation.')
   }else if(!s.capacitorDischarged)s.capacitorDischarged=true
   else Object.assign(s,{disconnectClosed:true,lockApplied:false,tagApplied:false,provedDead:false,capacitorDischarged:false})
   again(safety+' · '+(run.s.disconnectClosed?'Run the station and verify.':'Continue through the isolation checks.'),'switch')
 }
 function log(name,value,instrument,reading){
   const s=run.s
   const proof=reading&&engine.recordProveDead(s,run.instrument.toLowerCase(),$('red').value,$('black')?.value||'',reading)
   const isProof=!!proof?.provedDead&&!s.provedDead
   run.log.push({name,value,at:s.timeSec,proof:isProof})
   s.measurements.push({instrument,location:name,value,proof:isProof})
   if(isProof){
     run.s=proof
     return again('Zero voltage verified. Check stored energy.','switch')
   }
   again(value+' · '+(reading?.note||'Measurement recorded.'))
 }
 let refresh=()=>{}
 function pick(){
   const k=$('instrument').value
   run.instrument=k
   $('displayA').textContent='';$('probeRack').innerHTML=''
   if(k==='Manifold'){refresh=gauges(run,log);return}
   const single=k==='A'||k==='°F'||k==='Manometer'
   const terminals=eq.terminals.filter(t=>k==='VDC'?t.id.startsWith('SSR'):k==='µA'?t.id.startsWith('FS'):k==='µF'?['CAP-C','HERM','FAN'].includes(t.id):!t.id.startsWith('SSR')&&!t.id.startsWith('FS'))
   const list=k==='A'?eq.conductors:k==='°F'?Object.keys(engine.temperatures(run.s)).map(id=>({id})):k==='Manometer'?[{id:'inlet',label:'Gas inlet'},{id:'outlet',label:'Gas outlet'},{id:'draft',label:'Draft differential'}]:terminals
   $('pick').innerHTML=select('red',single?'Connection':'Red probe',choices(list))+(single?'':select('black','Black probe',choices(list)))
   if($('black'))$('black').selectedIndex=1
   const restore=run.pair
   for(const [i,id] of ['red','black'].entries())if($(id)&&list.some(x=>x.id===restore?.[i]))$(id).value=restore[i]
   let active='red'
   $('probeRack').innerHTML=list.map(t=>`<button data-terminal="${esc(t.id)}">${esc(single?t.label||t.id:t.id)}</button>`).join('')
   const read=()=>{
     const a=$('red').value,d=$('black')?.value,s=run.s
     if(a===d)return {display:'—',note:'Choose two different points.',valid:false}
     if(k==='VAC'&&[a,d].some(t=>/^(CAP-|HERM|FAN|COMP-)/.test(t)))return {display:'—',note:'Select an isolated component test.',valid:false}
     return k==='A'?engine.measureClamp(s,a):k==='°F'?engine.measureTemp(s,a):k==='Manometer'?engine.measureManometer(s,a):engine.measureMeter(s,({'Ω':'ohm','µF':'cap','µA':'ua'})[k]||k.toLowerCase(),a,d)
   }
   refresh=()=>{
     const r=read()
     const hint=k==='µA'?'Simulated series adapter across the flame-signal break. ':single?'':'Tap red first, then black. '
     $('displayA').innerHTML='<div class="benchRead">'+esc(r.display+' '+(r.unit||''))+'</div><div class="meterNote">'+esc(hint+r.note)+'</div>'
   }
   const update=()=>{
     run.pair=[$('red').value,$('black')?.value]
     for(const el of $('probeRack').children)el.className=el.dataset.terminal===run.pair[0]?'leadR':el.dataset.terminal===run.pair[1]?'leadB':''
     refresh()
   }
   for(const el of $('probeRack').children)el.onclick=()=>{
     $(active).value=el.dataset.terminal
     active=single||active==='black'?'red':'black'
     update()
   }
   $('red').onchange=update;if($('black'))$('black').onchange=update
   update()
   $('measure').onclick=()=>{
     const r=read()
     if(r.unsafe)run.s.unsafe.push(r.note)
     if(!r.valid){save();return message(r.note)}
     log(run.pair.filter(Boolean).sort().join(' – ')+' '+k,r.display+' '+r.unit,k==='A'?'Clamp meter':k==='Manometer'?k:k==='°F'?'Temperature':'Multimeter',r)
   }
 }
 $('instrument').value=meters.includes(run.instrument)?run.instrument:'VAC'
 $('instrument').onchange=()=>{run.pair=null;pick()};pick()
 for(const el of document.querySelectorAll('#suggested button'))el.onclick=()=>{
   $('instrument').value=el.dataset.meter
   run.pair=el.dataset.points?el.dataset.points.split(' '):null
   pick()
   $('measure').scrollIntoView({block:'nearest'})
 }
 $('cause').value=s.rootCause||''
 $('cause').onchange=()=>{run.s.rootCause=$('cause').value;save()}
 $('apply').onclick=()=>{
   if(!safe||!s.capacitorDischarged)return message('Complete the five isolation checks first.')
   if(n<2)return message('Record two different checks first.')
   const missing=engine.evidenceStatus(run.s).missing
   if(missing.length)return message(missing.join(' '))
   if(!$('remedy').value)return message('Choose a repair.')
   run.s.isolationLogged=true
   const result=engine.applyRepair(run.s,$('remedy').value)
   run.s=result.session
   again(result.session.cleared.length>s.cleared.length&&engine.activeFaults(run.s).length?'One fault corrected. Check the remaining fault before restoring power.':result.message)
 }
 $('verifyCase').onclick=()=>{
   const check=engine.verifyOperation(run.s)
   if(on&&check.ok){
     run.done=true;run.s.verified=true
     record[c.id]=run.s.timeSec;store('passes',record)
     reports[c.id]={id:c.id,time:Date.now(),score:engine.scoreSession(run.s),diagnosis:run.s.rootCause,readings:run.log,actions:run.s.actions}
     allReports[c.id]=reports[c.id];store('reports',allReports)
   }
   again(on?check.detail+(!check.ok&&!engine.activeFaults(run.s).length?(cascade?' Advance another five minutes and check again.':f?' Advance to the blower run stage.':' Advance time and check again.'):''):'Restore the station before verification.')
 }
 bindStation(run,save,()=>refresh())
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
 const save=()=>{store(deskKey,desk);notebook(open)}
 if(!desk){
   open('Field notebook',`<p>Practice with measurements you already have. This worksheet uses generic training assumptions. Follow equipment-specific service documentation for real work. Avoid personal information.</p>
   <form id="intake">${select('kind','Equipment',['Split AC','Gas furnace','Heat pump','Compressor'].map(x=>option(x)).join(''))}<label>Complaint<textarea required maxlength="350" id="complaint"></textarea></label><details><summary>Equipment details · optional</summary><div class="grid"><label>Model<input id="unitModel" maxlength="80"></label><label>Serial<input id="unitSerial" maxlength="80"></label><label>Refrigerant<input id="unitFluid" maxlength="40"></label><label>Alarm code<input id="unitAlarm" maxlength="40"></label></div></details>${submit('Start worksheet')}</form>`)
   $('intake').onsubmit=e=>{
     e.preventDefault()
     const intake={category:$('kind').value,model:$('unitModel').value,serial:$('unitSerial').value,freeText:'',complaint:$('complaint').value,refrigerant:$('unitFluid').value,alarm:$('unitAlarm').value}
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
 open('Field notebook',`<div class="data"><small>${esc(intake.category)}</small><h3>${esc(intake.complaint)}</h3><small>${esc([intake.model,intake.serial,intake.refrigerant,intake.alarm].filter(Boolean).join(" · "))}</small><p>${esc(z.lastExplanation)}</p></div>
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
