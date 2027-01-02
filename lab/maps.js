import {cycle} from './cycle.js'
import {plant,heatCall,pairs,isolated,names} from './plant.js'
import {b} from './ui.js'

const checks={
 fuseV:['Fuse test pads','Intact ≈ 0 VAC','Check F1 and F2 to C first. An open fuse with supply and a return path drops the full control voltage.'],
 fuseOhm:['3 A fuse','Intact ≈ 0.2 Ω','Isolate both feeds and lift the fuse clear of the circuit. An open link reads OL.'],
 cableRC:['Thermostat cable','Separate wires read OL','Isolate, then disconnect the cable at both ends. Inspect the entry and compare R–C with the other wire pairs.'],
 source:['Transformer','25.6 VAC powered','Measure X1 to common upstream of the float.'],
 float:['Drain safety','Closed ≈ 0 VAC · open ≈ 25.6 VAC','Check across X1 and R, then inspect the pan. Never bypass a water safety.'],
 green:['G fan input','25.6 VAC on fan request','Select the board to request G independently of cooling.'],
 blowerCap:['PSC blower','10 µF ±6% isolated','Measure B1–B2 separately from the outdoor capacitor.'],
 control:['Furnace board','25.6 VAC with power on','Start at the source. If R–C is dead, troubleshoot control power before tracing a request.'],
 demand:['Furnace board','25.6 VAC on cooling demand','Compare Y–C here with A1–A2 outdoors during the same call. Cycle demand to catch an intermittent drop.'],
 heat:['Furnace board','25.6 VAC on heat demand','W confirms the call. It cannot prove ignition. Follow the heat sequence next.'],
 coilV:['Outdoor contactor','25.6 VAC on cooling demand','K1 needs 20 VAC to pull in. With full voltage but open contacts, check the isolated winding.'],
 ohm:['Outdoor contactor','15–20 Ω isolated','OL indicates an open winding. A resistance test cannot show voltage loss under load.'],
 line:['Contactor input','240 VAC with power on','Check the incoming supply before judging the contactor.'],
 load:['Contactor output','240 VAC with K1 closed','If supply is present but output is missing, check A1–A2 and contact closure.'],
 amps:['Compressor branch','Compare with 16 A RLA','Clamp only COMP. Current varies with load. Zero current with voltage present can indicate an open protector.'],
 fanA:['Outdoor fan branch','0.8 A running · 1.2 A FLA','Clamp only FAN. Check rotation and capacitor condition as well as current.'],
 cap:['Dual capacitor','4.70–5.30 µF isolated','Measure the fan section. The capacitor common terminal is separate from the 24 V common.'],
 herm:['Dual capacitor','42.3–47.7 µF isolated','Check the compressor section against 45 µF ±6%.'],
 draft:['Inducer pressure tap','Closes at −0.90 in. w.c. or below','Compare measured draft with switch status. Never bypass a safety.','air'],
 hsi:['Cold igniter','40–90 Ω isolated','Check H1–H2 only after isolation. An open element cannot heat even if commanded.'],
 sequence:['Burner assembly','Flame proof before blower','Replay the heat call. Identify the last successful step before checking individual parts.','sequence'],
 air:['Return and supply taps','1,200 CFM · total ≤0.50 in. w.c.','Subtract return static from supply. Compare filter loss with 0.15 in. w.c. before judging charge.','air'],
 split:['Return and supply probes','Cooling 16–22°F · heat 35–55°F','Compare both temperatures under demand. A large split with weak airflow can mean poor delivery.','temp'],
 gauges:['Outdoor service ports','SH and SC each 8–12°F','Connect both ports and line probes. Compare suction temperature with evaporating saturation and liquid temperature with condensing saturation.','gauges'],
 lines:['Across liquid drier','Temperature loss below 2°F','Check upstream and downstream temperatures for a localized drop.','temp']
}
export const mapState={page:'control',key:'control'}
const groups={feed:['R/G','source','float','control','green','blowerCap'],control:['24 V','control','demand','coilV','ohm','heat'],power:['240 V','line','load','amps','fanA','cap','herm'],heat:['Heat','heat','draft','hsi','sequence','split'],flow:['Flow','gauges','lines','air','split']}
export function selectMap(page){mapState.page=page;mapState.key=groups[page][1]}
export function route(key){
 const mode=Object.keys(pairs).find(m=>pairs[m][key])
 return mode?{mode,points:mode==='A'?[]:pairs[mode][key].split(' ')}:{tool:checks[key][3]}
}
export function wiring(s,p=plant(s)){
 const {page,key}=mapState
 const pro=Array.isArray(s.ids)
 const [location,target,tip]=checks[key],{mode}=route(key)
 const points=pro&&key==='float'?'X1 F1':pairs[mode]?.[key]
 const pin=(x,y,k,label)=>`<button class="mapPin ${key===k?'picked':''}" data-act="point:${k}" style="left:${x/3.2}%;top:${y/2.5}%" aria-pressed="${key===k}">${label}</button>`
 const sw=(x,y,on)=>`<path d="M${x} ${y} l32 ${on?0:-19}"/><circle cx="${x}" cy="${y}" r="3"/><circle cx="${x+32}" cy="${y}" r="3"/>`
 const maps={
 feed:pro?[`<path d="M28 45H82M114 45H164M206 45H285V130H216M139 130H33"/>
 ${sw(82,45,p.fault!=='drain')}
 <rect x="162" y="34" width="46" height="22"/><path d="M164 45q5 -10 10 0t11 0t11 0t10 0"/>
 <text x="96" y="16">FLOAT</text><text x="185" y="16">3 A</text>
 <text x="165" y="117">THERMOSTAT</text><path d="M166 130H191" stroke-dasharray="4 4"/>`,
 pin(33,45,'source','X1–C')+pin(89,82,'float','X1–F1')+pin(186,82,'fuseV','F1–F2')+pin(282,45,'control','R–C')+pin(43,130,'green','G–C')+pin(174,149,'cableRC','Cable Ω')+pin(80,211,'blowerCap','B1–B2 µF')+pin(229,211,'fuseOhm','Fuse Ω'),
 'X1 → float → F1 → 3 A fuse → F2 → R. C is common. G requests the blower. The Ω tests use disconnected components.']:
 [`<path d="M42 40H106M138 40H260V112H190"/>
 ${sw(106,40,p.fault!=='drain')}
 <text x="132" y="14">FLOAT</text><text x="42" y="88">FAN RELAY</text>
 <text x="198" y="103">THERMOSTAT</text>
 <path d="M42 112H154" stroke-dasharray="4 4"/>`,
 pin(44,40,'source','X1–C')+pin(130,67,'float','X1–R')+pin(257,40,'control','R–C')+pin(187,112,'green','G–C')+pin(144,211,'blowerCap','B1–B2 µF'),
 'R feed path · transformer X1 → float → R. G requests the PSC blower. C is the measurement reference. B1–B2 is a separate isolated capacitor test.'],

 control:[`<path d="M22 211V30H133q6 -21 12 0t12 0t12 0t12 0H298V211 M22 108H49M81 108H212 M258 108H298 M22 211H49M81 211H298"/>
 ${sw(49,108,p.cool)}${sw(49,211,p.heating)}
 <circle cx="235" cy="108" r="23"/><path d="M235 131V151" stroke-dasharray="3 4"/>
 <text x="235" y="112">K1</text><text x="65" y="76">COOL</text><text x="65" y="178">HEAT</text>
 <text x="22" y="19">R</text><text x="298" y="19">C</text><text x="151" y="17">24 V</text>
 <rect x="213" y="196" width="48" height="30"/><text x="237" y="215">IFC</text>`,
 pin(83,30,'control','R–C')+pin(132,108,'demand','Y–C')+pin(235,61,'coilV','A1–A2')+pin(235,158,'ohm','K1 Ω')+pin(132,211,'heat','W–C'),
 'X1 feeds R through the drain float. See R/G. R feeds the thermostat. C is common. K1 is the outdoor contactor coil. IFC is the furnace controller.'],
 power:[`<path d="M42 20H121 M199 20H278 M42 20V49 M42 81V178H278V81 M278 49V20 M42 123H278" />
 <g transform="translate(42 49) rotate(90)">${sw(0,0,p.closed)}</g><g transform="translate(278 49) rotate(90)">${sw(0,0,p.closed)}</g>
 <path d="M42 65H278" stroke-dasharray="3 6"/><text x="160" y="53">K1</text>
 <text x="15" y="24">L1</text><text x="305" y="24">L2</text><text x="15" y="99">T1</text><text x="305" y="99">T2</text>
 <circle cx="215" cy="123" r="18"/><circle cx="215" cy="178" r="18"/><text x="215" y="127">CP</text><text x="215" y="182">FM</text>
 <path d="M42 207H278" stroke-dasharray="2 5"/>`,
 pin(160,20,'line','L1–L2')+pin(160,84,'load','T1–T2')+pin(112,123,'amps','COMP A')+pin(112,178,'fanA','FAN A')+pin(86,229,'herm','COM–HERM')+pin(235,229,'cap','COM–FAN'),
 'K1 switches both legs. CP and FM are parallel loads. Dashed line marks mechanical linkage. Separate capacitor tests below. Start windings and protectors omitted.'],
 heat:[`<path d="M81 39H243V125H81V210H243"/><text x="160" y="32">→</text><text x="255" y="85">↓</text><text x="160" y="117">←</text><text x="160" y="202">→</text><text x="243" y="65">Inducer proof</text><text x="81" y="151">Flame proof</text><text x="243" y="236">Blower</text>`,
 pin(81,39,'heat','W–C')+pin(243,39,'draft','Draft')+pin(243,125,'hsi','H1–H2')+pin(81,125,'sequence','Sequence')+pin(243,210,'split','Air rise'),
 'Heat sequence in operating order. The controller must prove draft before ignition and monitor flame and limits.'],
 flow:['','','The compressor raises vapor pressure. The condenser rejects heat and produces liquid. The TXV drops pressure, then the evaporator absorbs heat as the mixture boils.']
 }
 const [drawing,pins,caption]=maps[page]
 const inactive=!s.power&&!isolated(key)&&mode
 return `<div class="seg">${Object.entries(groups).map(([id,[label]])=>b('map:'+id,label,'',id===page?'on':'')).join('')}</div>
 <small>${s.power?p.call?s.mode+' demand':'Standby':'Isolated'} · select a test</small>
 ${page==="flow"?cycle(p,key):`<div class="map"><svg viewBox="0 0 320 250" aria-hidden="true">${drawing}</svg>${pins}</div>`}
 <p>${caption}</p>
 <div class="bank"><small>${location}</small><h3>${names[key]}</h3><strong>${target}</strong><p>${pro&&key==='float'?'Check X1 to F1 across the float. Inspect the pan and never bypass the safety.':tip}</p>
 ${isolated(key)&&s.power?b('power','Isolate before testing','lock','primary wide'):b('trace:'+key,mode==='A'?'Place clamp':mode?'Measure '+points.replace(' ','–')+' · '+mode:'Open test','crosshair','primary wide')}
 ${inactive?'<p>Power isolated. Live voltage and current will read zero.</p>':''}</div>
 <div class="seg">${b('schematic:Off','Off','',s.mode==='Off'?'on':'')+b('schematic:Run',heatCall(s.id)?'Request heat':'Request cooling','',p.call?'on':'')}</div>
 ${b('power',s.power?'Power isolation':'Restore power','circle-power','wide secondary')}
 <p>Functional training diagrams for this fixture only. Targets assume normal operation. Use OEM drawings for actual service.</p>`
}
