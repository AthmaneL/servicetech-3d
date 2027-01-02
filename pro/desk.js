import {b,ib,icon,row,esc,clock} from '../lab/ui.js'
import {read,round,complaint,faults,pool,total,score,labels} from './system.js'
import {cycle} from '../lab/cycle.js'
export const ticket=(cmd,title,body,ic='chevron-right')=>b(cmd,'<div><strong>'+title+'</strong><span>'+body+'</span></div>'+icon(ic),'','ticket')
const style=(v,unit,label,extra='',c='')=>`<div class="sensor ${c}"><small>${label}</small><strong>${v==null?'—':v+' '+unit}</strong><span>${extra}</span></div>`
export const people=['Jordan Reyes','Morgan Ellis','Alex Brooks','Taylor Chen','Sam Rivera','Jamie Bell']
export const customer=s=>people[s.number%people.length]
export function address(s){return (s.number-5800)+' '+['Cedar Ln','Lake St','Willow Ct','Hill Rd','Birch St','Park Ave'][s.number%6]}
export const duration=t=>clock(t*1000)
export function referenceTools(s){
 return b('resume','Back to my job','arrow-left','primary wide')+
 b('reference:'+(s.heat?'heat':'cool'),'Replay startup','rotate-ccw','secondary wide')+
 b('stage','Next stage & pause','arrow-right','secondary wide')+
 b('reference:'+(s.heat?'cool':'heat'),s.heat?'Watch cooling':'Watch heating',s.heat?'snowflake':'flame','secondary wide')+
 b('notes','Reference readings · '+s.notes.length,'notebook-pen','secondary wide')+
 b('spec','Training targets','book-open','secondary wide')
}
export function lesson(s,p){
 const stage=s.heat?p.v.stage:p.stage
 const caption={
  call:'The thermostat closes R to W. The board checks the safety circuit.',
  inducer:'The inducer starts before gas can flow. Watch the draft switch.',
  prepurge:'Draft is proven. The inducer clears the combustion path.',
  igniter:'Current heats the igniter. Watch it change from dark to orange.',
  gas:'The gas valve opens. The flame sensor must prove ignition.',
  'heat-delay':'Flame is proven. The heat exchanger warms before the blower starts.',
  run:'The supply blower is moving air. Compare the temperature rise with the nameplate.',
  Starting:'Y energizes the contactor. Watch the low and high pressures separate.',
  Cooling:'Both fans are moving air. Use the manifold to compare saturation and line temperatures.'
 }[stage]
 const title={call:'Call for heat',inducer:'Inducer starts',prepurge:'Prepurge',igniter:'Igniter warming',gas:'Trial for ignition','heat-delay':'Blower delay',run:'Heating',shutdown:'Postpurge','fan-delay':'Blower off delay'}[stage]||p.stage
 return '<h1>'+title+'</h1><p>'+(caption||'Watch the thermostat request and the equipment response.')+'</p>'+
 (s.heat?row('Flame signal',round(p.signal||0)+' µA'):row('Low / high',p.low+' / '+p.high+' psig'))+row('Airflow',p.flow+' CFM')
}
export function order(s){
 if(s.demo)return '<div class="railTitle"><small class="accent">Healthy '+(s.heat?'furnace':'split AC')+'</small><span class="badge2">Reference</span></div><div id="lesson"></div>'+referenceTools(s)+'<div id="elapsed"></div><div id="roomRead"></div><div id="eventLog"></div>'
 const primary=complaint(s)
 return `<div class="railTitle"><small class="accent">Job #${s.number}</small><span class="badge2">${s.finished?'Free practice':s.exam?'Assessment':s.level}</span></div>
 <h1>${primary.title}</h1>
 ${s.finished?'<p>Report saved. Keep testing this unit or choose a new dispatch.</p>':''}
 <div class="hrow quiet"><span>${icon('map-pin',15)} ${address(s)}</span><span id="elapsed"></span></div>
 <div class="quoteBox"><strong>${icon('user-round',17)} &nbsp;${customer(s)}</strong><p>“${primary.complaint}”</p>${b('interview','Ask the customer','message-square-text')}</div>
 ${s.finished?b('report','Service report','file-text','primary wide'):b(s.rig||s.work?'continue':'repair',s.rig||s.work?'Resume service':s.fixed.length?'Verify or continue repair':'Diagnose & repair','wrench','primary wide')}
 <div class="buttons">${b('notes','Evidence · '+s.notes.length,'notebook-pen','secondary wide')+b('mentor','Coach','headset','secondary wide',s.exam&&!s.finished?'disabled':'')}</div>
 <div class="stationTitle">System details ${b('spec','Nameplate','book-open','quiet')}</div>
 ${row('Equipment',s.heat?'80% gas furnace':'3 ton split AC')+row('Refrigerant','R-410A · TXV')}
 <div id="roomRead"></div>
 ${b('power',s.power?'Isolate equipment':'Restore power',s.power?'lock':'lock-open','secondary wide',s.rig||s.work?'disabled':'')}
 <div class="stationTitle">Recent events ${b('trends','History','chart-line','quiet')}</div>
 <div id="eventLog"></div>
 <p class="quiet">Training model · illustrative readings and costs. Follow manufacturer instructions on actual equipment.</p>`
}
export const recorded=s=>s.notes.map(n=>`<div class="log"><small>${duration(n.t)} · ${n.revision!==s.fixed.length?'Before repair '+(n.revision+1):n.valid?'Valid sample':'Observation only'}</small><br><b>${labels[n.k]}</b><br>${esc(n.value)}${n.reason?'<p>'+esc(n.reason)+'</p>':''}</div>`).join('')||'<p>Log readings with the meter or other instruments. A reading taken before the system settles may require another sample.</p>'
export function interview(s){
 const id=s.original[0]
 const when=['charge','coil','restriction','leak','filter'].includes(id)?'It has been getting worse over the past few weeks.':'It started on the last day we needed the system.'
 const answers=[when,s.heat?'The thermostat has been on heat. I have not changed the settings.':'It is set to cool with the fan on auto. I tried lowering the setpoint.',
  s.original.includes('filter')?'I can’t remember the last time we changed the filter.':s.original.includes('over')?'Another technician added refrigerant recently.':'We had a checkup last spring.',
  s.original.includes('drain')?'I saw some water by the indoor unit.':s.original.includes('drop')?'Sometimes the outside unit comes back on by itself.':s.original.includes('blower')?'I noticed the registers went quiet.':'I haven’t noticed anything else.']
 return '<p>“'+complaint(s).complaint+'”</p>'+['When did this start?','How is the thermostat set?','Any recent maintenance?','Anything unusual?'].map((q,i)=>ticket('ask:'+i,q,s.asked?.includes(i)?answers[i]:'Ask '+customer(s).split(' ')[0],'message-square-text')).join('')
}
export function sensors(s,p,kind){
 const m=s.metered
 if(kind==='manifold'){
   const l=m.low&&m.blue,h=m.high&&m.red
   return `<div class="sensors">${style(l?p.low:null,'psig','Low · dew',l?round(s.low)+' °F saturation':'Connect low','cold')+style(h?p.high:null,'psig','High · bubble',h?round(s.high)+' °F saturation':'Connect high','hot')}
   ${style(l&&m.suction&&p.running?p.sh:null,'°F','Superheat',m.suction?'Line '+p.suction+' °F':'Fit suction probe')+style(h&&m.liquid&&p.running?p.sc:null,'°F','Subcooling',m.liquid?'Line '+p.liquid+' °F':'Fit liquid probe')}</div>
   ${p.running&&l&&m.suction?row('SH · line − dew',p.suction+' − '+round(s.low)+' = '+p.sh+' °F'):''}
   ${p.running&&h&&m.liquid?row('SC · bubble − line',round(s.high)+' − '+p.liquid+' = '+p.sc+' °F'):''}
   <div class="quiet">${!p.running?'Compressor stopped · no running SH/SC':!p.fan?'Outdoor airflow stopped':p.flow<1050||s.ice>.08?'Check airflow and frost before judging charge':p.stable?'Running sample · R-410A':'Stabilizing · '+Math.max(0,30-s.run)+' s'}</div>`
 }
 if(kind==='air'){
   return '<div class="sensors">'+style(m.return?p.ret.toFixed(2):null,'″','Return static')+style(m.supply?p.sup.toFixed(2):null,'″','Supply static')+style(m.return&&m.supply?(p.sup-p.ret).toFixed(2):null,'″','Total static','in. w.c.')+style(m.filter?p.loss.toFixed(2):null,'″','Filter drop')+style(m.hood?p.flow:null,'CFM','Blower')+style(m.hood?p.delivery:null,'CFM','Delivered')+'</div>'+row('Inducer tap',m.draft?p.values.draft:'—')
 }
 if(kind==='temp')return '<div class="sensors">'+style(m.retTemp?round(s.inside):null,'°F','Return')+style(m.supTemp&&p.flow?round(s.supply):null,'°F','Supply')+style(m.retTemp&&m.supTemp&&p.flow?Math.abs(p.delta):null,'°F','Air ΔT')+style(m.shell?round(s.temp):null,'°F','Compressor shell')+'</div>'+row('Drier in / out',m.drier?p.values.lines:'—')
 if(kind==='heat')return row('Board stage',p.stage)+row('Failed trials',String(s.furnace.ignitionTries))+row('Flame rod',p.values.signal)+row('Switch',p.v.pressureClosed?'Proven':'Open')+row('Igniter',p.v.igniter?'Energized':'Off')+row('Valve',p.v.gas?'Open':'Closed')+row('Blower',p.blower?'Running':'Off')
}
export function tool(s,kind){
 const m=s.metered
 const connect=(items)=>'<div class="pillrow">'+items.map(([key,title])=>b('connect:'+key,title,m[key]?'circle-check':'circle-dashed',m[key]?'active':'','aria-pressed="'+!!m[key]+'"')).join('')+'</div>'
 const save=(k,t,ok=true)=>b('save:'+k,'Log '+t,'plus','primary wide',ok?'':'disabled')
 if(kind==='manifold'){
   return `<small>Digital manifold · R-410A</small>
    <div class="gaugePanel"><div id="readings"></div>
    <div class="valves">${[['blue','Low','#1c72c0'],['red','High','#ca4940']].map(([key,title,c])=>`<button data-act="valve:${key}" aria-pressed="${!!m[key]}"><i style="--c:${c}"></i>${title} · ${m[key]?'sensing':'closed'}</button>`).join('')}</div></div>
    <p>Attach hoses, open each virtual sensor valve and fit both clamps. The two paths are independent and cannot cross-feed.</p>
    ${connect([['low','Suction hose'],['high','Liquid hose'],['suction','Suction clamp'],['liquid','Liquid clamp']])}
    ${save('gauges','manifold',m.low&&m.high&&m.red&&m.blue&&m.suction&&m.liquid)}
    ${b('calculate','R-410A calculator','table-properties','secondary wide')}
    ${b('cycle','Refrigerant path','waves','secondary wide')+b('trends','Trend readings','chart-line','secondary wide')}`
 }
 if(kind==='air')return '<small>Dual port manometer & flow hood</small><div id="readings"></div>'+connect([['return','Return'],['supply','Supply'],['filter','Filter taps'],['hood','Flow hood'],['draft','Draft tap']])+save('air','static & flow',m.return&&m.supply&&m.hood&&m.filter)+save('delivery','register flow',m.hood)+save('draft','draft',m.draft)+b('part:filter','Inspect filter','scan-search','secondary wide')
 if(kind==='temp')return '<small>Wireless temperature probes</small><div id="readings"></div>'+connect([['retTemp','Return air'],['supTemp','Supply air'],['shell','Shell'],['drier','Drier pair']])+save('split','air temperatures',m.retTemp&&m.supTemp)+save('lines','drier drop',m.drier)+b('part:leakTest','Electronic leak survey','radar','secondary wide')
 return '<small>Furnace control · live</small><div id="readings"></div>'+save('sequence','sequence')+save('signal','signal')+b('meter:igniter','Test igniter','zap','secondary wide')+b('air','Draft & static','wind','secondary wide')+b('restart','Restart heat cycle','refresh-cw','secondary wide')
}
export function history(s,p){
 const keys=[['Low side','psig','#56b7ff'],['High side','psig','#ff8772'],['Blower','CFM','#74e6ce'],['Compressor','A','#feb164'],['Supply','°F','#edb5fe'],['Frost index','%','#c8f1ff'],['Compressor shell','°F','#ffcf74']]
 const data=s.history
 return '<p>Last six simulated minutes · 3-second intervals. Each trace uses its own range.</p>'+keys.map(([label,unit,color],i)=>{
   const series=data.map(v=>v[i+1])
   const min=Math.min(...series),max=Math.max(...series)
   if(!series.length)return '<small>Sampling…</small>'
   const pts=series.map((y,j)=>[4+j*330/Math.max(1,series.length-1),max===min?26:47-40*(y-min)/(max-min)].join(',')).join(' ')
   return `<div class="hrow"><strong>${label}</strong><span style="color:${color}">${series.at(-1)} ${unit}</span></div><svg class="historyPlot" viewBox="0 0 340 56"><path stroke="#2b3943" d="M0 27H340"/><polyline fill="none" points="${pts}" stroke-width="2.4" stroke="${color}"/></svg><div class="quiet">Min ${min} · Max ${max}</div><br>`
 }).join('')+s.events.map(e=>row(duration(e.t),s.exam&&!s.finished?'State changed':e.text)).join('')
}
export function loop(p){
 return cycle(p,'')+row('Suction / liquid','<span id="lineTemps">'+(p.running?p.suction+' / '+p.liquid+' °F':'—')+'</span>')
}
export function dispatchMenu(s){
 return `<small>Residential · dispatch desk</small><p>Choose a customer complaint or draw a case with up to three concurrent faults. A new job replaces the current work order.</p>
 <div class="buttons">${b('season:cool','Cooling','snowflake','secondary')+b('season:heat','Heating','flame','secondary')}</div><div id="jobList"></div>`
}
export function jobList(heat){
 return ticket('reference:'+(heat?'heat':'cool'),'Watch a healthy '+(heat?'furnace':'air conditioner'),'Follow startup without replacing your current job.','play')+'<h3>'+(heat?'Heating':'Cooling')+' · random dispatch</h3>'+[[1,'Apprentice','One fault'],[2,'Technician','Two faults'],[3,'Master','Three faults'],[4,'Timed assessment','Two faults · 15 min · no coach']].map(([n,label,d])=>ticket('random:'+n,label,d,'shuffle')).join('')+'<h3>Choose a call</h3>'+pool(heat).map(k=>ticket('job:'+k,complaint({heat},k).title,complaint({heat},k).complaint)).join('')
}
export function repairPanel(s,p){
 return `<small>${s.fixed.length} repairs · ${s.notes.length} readings</small>
 ${s.fixed.map(k=>row(faults[k].repair,'$'+faults[k].cost)).join('')}
 ${s.fixed.length?'<h3>Performance check</h3><div id="proofRead"></div>'+(s.power?b('advance','Run 90 simulated seconds','timer','secondary wide')+b('verify','Verify & close call','shield-check','primary wide'):b('power','Restore power','circle-power','primary wide')):''}
 <details ${!s.fixed.length||s.candidate||s.question?'open':''}><summary>Propose a repair</summary>
 <p>${s.exam?'Choose a diagnosis based on your recorded readings.':'Choose a diagnosis to review the required readings.'} Isolate before work. Retest after each repair.</p>
 <label>Diagnosis<select id="cause"><option value="">Choose a fault</option>${pool(s.heat).filter(k=>!s.fixed.includes(k)).map(k=>'<option value="'+k+'">'+faults[k].cause+'</option>').join('')}</select></label>
 <div id="estimate"></div>
 <label>Why does the evidence support this diagnosis?<textarea id="reason" maxlength="500" placeholder="Record your reasoning…">${esc(s.question)}</textarea></label>
 ${b('power',s.power?'Open safety station':'Restore power',s.power?'lock':'lock-open','secondary wide')}
 ${b('fix','Start repair procedure','wrench','primary wide')}
 </details><h3>Recent evidence</h3>${recorded(s)}`
}
export function report(s,current=false){
 return `<small>Residential · work order #${s.number}</small><h1>${s.expired?'Time expired':'Performance verified'}</h1>
 <p>${address(s)} · ${customer(s)}</p>
 ${row('Score',score(s)+' / 100')+row('Time',duration(s.elapsed))+row('Safety blocks',s.blocks)+row('Incorrect decisions',s.errors)+row('Coach prompts',s.assists)}
 <h3>Estimate · illustrative USD</h3>${row('Diagnostic visit','$95')+s.fixed.map(k=>row(faults[k].repair,'$'+faults[k].cost)).join('')+row('Total','$'+total(s))}
 <h3>Technician notes</h3><p>${esc(s.summary||'No notes entered.')}</p>
 ${s.expired?'<p>Outstanding faults · '+s.ids.map(k=>faults[k].cause).join(', ')+'</p>':''}
 ${current?b('close','Keep testing this system','activity','secondary wide'):''}
 ${b('download','Export report','download','primary wide')+b('dispatch','Next dispatch','arrow-right','secondary wide')}
 ${s.serviceLog?'<details><summary>Service log · '+s.serviceLog.length+' steps</summary>'+s.serviceLog.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>':''}
 <h3>Measurements</h3>${recorded(s)}`
}
export function career(saved){
 const count=saved.filter(t=>!t.expired).length
 return '<small>On this device · training only</small><h1>'+(count>=12?'Master practice':count>=4?'Technician':'Apprentice')+'</h1>'+row('Verified jobs',String(count))+row('Next milestone',count>=12?'All levels reached':count>=4?'12 jobs':'4 jobs')+b('dispatch','Choose a service call','clipboard-list','primary wide')+saved.map((t,i)=>ticket('report:'+i,'#'+t.number+' · '+faults[t.original[0]].title,(t.expired?'Expired':'Verified')+' · '+score(t)+'/100 · '+duration(t.elapsed),'file-text')).join('')
}

// The calculator accepts independent practice readings, never evidence.
export function calculator(){
 return `<small>R-410A · Pressure and temperature</small>
 <p>Try 375 psig and a 102 °F liquid line, or enter a different sample.</p>
 <label>Calculation<select id="ptSide"><option value="bubble">Subcooling · liquid</option><option value="dew">Superheat · suction</option></select></label>
 <label>Pressure (psig)<input type="number" inputmode="decimal" id="ptPressure" value="375" step="any"></label>
 <label>Line temperature (°F)<input type="number" inputmode="decimal" id="ptLine" value="102" step="any"></label>
 <div id="ptResult" aria-live="polite"></div>
 <p>Practice only. Interpolated from the built-in CoolProp saturation table. Use the manifold to log simulated measurements.</p>
 ${b('manifold','Return to manifold','gauge','secondary wide')}`
}
