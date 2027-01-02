import {measured} from '../lab/plant.js'
import {labels} from './system.js'

const colors={R:'#e54337',G:'#39bc76',Y:'#ffca37',W:'#e1e5e9',C:'#448cf6'}
const wires=Object.keys(colors)
const ends=Object.fromEntries(wires.map((k,i)=>[k,[12+19*i,78]]))
const metal=`<defs>
 <linearGradient id="nickel" x2=".6" y2="1"><stop stop-color="#67747b"/><stop offset=".4" stop-color="#f1f6fa"/><stop offset=".65" stop-color="#bcc7c9"/><stop offset="1" stop-color="#637076"/></linearGradient>
 <linearGradient id="shell" x2="0" y2="1"><stop stop-color="#f6cdff"/><stop offset=".16" stop-color="#ab66cd"/><stop offset=".9" stop-color="#542274"/><stop offset="1" stop-color="#ae75cd"/></linearGradient>
 <linearGradient id="cu" x2="0" y2="1"><stop stop-color="#8e4324"/><stop offset=".4" stop-color="#ffd490"/><stop offset=".8" stop-color="#c27442"/><stop offset="1" stop-color="#73422c"/></linearGradient>
</defs>`
const screw=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="8" fill="url(#nickel)" stroke="#262832"/><path d="M-5 0H5M0-5V5" stroke="#34383a" stroke-width="2"/></g>`
function blade(broken){
 return `<g aria-label="${broken?'Split':'Intact'} fuse link" data-link="${broken?'open':'closed'}">
 <rect x="-65" y="-30" width="130" height="65" rx="6" fill="#090414" opacity=".55"/>
 <rect x="-64" y="-33" width="128" height="64" rx="6" fill="url(#shell)" stroke="#d397f8"/>
 <path d="M-58-30H58M-58 26H58" stroke="#e5cdff" stroke-width="2" opacity=".45"/>
 <rect x="-36" y="-17" width="72" height="39" rx="3" fill="#331243"/>
 <path d="M-45 1H-21L-15-8H-7L-4-2${broken?' M5 6':' L1 6H5'}H13L19 1H45" stroke="url(#nickel)" stroke-width="5" fill="none"/>
 ${broken?'<circle cx="-4" cy="-2" r="2.2" fill="#ffc4a1"/><circle cx="5" cy="6" r="2.2" fill="#ffc4a1"/>':''}
 <text x="0" y="-20">3 A</text></g>`
}
function board(broken,lifted,drain){
 if(lifted)return {pins:{F1:[30,66],F2:[70,66]},panel:`<svg viewBox="0 0 300 300">${metal}
 <rect width="300" height="300" fill="#232c33"/><text x="150" y="28">3 A · REMOVED</text>
 <g transform="translate(150 103) scale(1.33)">
 ${[-45,45].map(x=>`<path d="M${x-10} 21v54l5 5h10l5-5V21Z" fill="url(#nickel)"/>`).join('')}
 ${blade(broken)}</g><text x="150" y="270">BLADE TO BLADE · Ω</text></svg>`}
 return {pins:{X1:[12,25],F1:[53,25],F2:[83,25],...ends},panel:`<svg viewBox="0 0 300 300">
 ${metal}<rect width="300" height="300" fill="#115040"/>
 ${[0,1,2,3].map(i=>`<path d="M${10+i*6} 110v${68-i*7}h${222-i*14}l20 20v20M${287-i*6} 104v${72-i*6}" stroke="#3b8063" stroke-width="3" fill="none"/>`).join('')}
 ${screw(14,14)+screw(286,14)}
 <text x="85" y="24">DRAIN FLOAT</text><text x="204" y="24">FUSE</text>
 <path d="M36 75H68 M105 75H159 M249 75H281V134H36V234" fill="none" stroke="#ff6853" stroke-width="5"/>
 <path d="M68 75L105 ${drain?52:75}" stroke="#ddd" stroke-width="4"/>${screw(68,75)+screw(105,75)}
 <g transform="translate(204 75)">${blade(broken)}</g>
 <text x="75" y="112">24 V XFMR</text>
 <rect x="51" y="150" width="192" height="29" rx="4" fill="#0c3f31"/>
 <text x="147" y="169">THERMOSTAT · 24 VAC</text>
 <rect x="5" y="192" width="290" height="72" rx="6" fill="#20292a"/>
 ${wires.map((k,i)=>`<g transform="translate(${36+i*57})"><rect x="-24" y="196" width="48" height="63" rx="3" fill="#525959"/><path d="M0 300V254" stroke="${colors[k]}" stroke-width="11"/><rect x="-20" y="198" width="40" height="6" fill="${colors[k]}"/></g>`).join('')}</svg>`}
}
function harness(short,m){
 const copper='<path d="M116 91Q150 109 185 95" stroke="url(#cu)" stroke-width="7"/><path d="M117 112Q150 95 184 113" stroke="url(#cu)" stroke-width="7"/>'
 const stroke=(d,c)=>`<path d="${d}" stroke="#090d13" stroke-width="15"/><path d="${d}" stroke="${c}" stroke-width="12"/><path d="${d}" stroke="white" opacity=".24" transform="translate(0 -3)" stroke-width="2"/>`
 return {pins:ends,panel:`<svg viewBox="0 0 300 300" data-insulation="${short?'damaged':'intact'}">
 ${metal}<rect width="300" height="300" fill="#242f38"/>
 <text x="150" y="23">CABINET ENTRY · 5×</text>
 <rect x="10" y="35" width="280" height="112" rx="12" fill="url(#nickel)"/>
 <rect x="24" y="48" width="252" height="85" rx="30" fill="#17191e" stroke="#535c65" stroke-width="6"/>
 <g fill="none">
 ${wires.slice(1,4).map((k,i)=>stroke('M24 '+(60+i*12)+'Q150 '+(54+i*10)+' 276 '+(60+i*11),colors[k])).join('')}
 ${short?stroke('M24 98Q80 99 117 91M183 95L276 97',colors.R)+stroke('M24 114L118 112M183 113L276 116',colors.C)+copper:
 stroke('M24 98Q150 92 276 97',colors.R)+stroke('M24 114Q150 111 276 116',colors.C)}
 </g>
 ${[20,280].map(x=>`<rect x="${x-10}" y="46" width="20" height="90" rx="8" fill="url(#nickel)"/>${screw(x,57)+screw(x,125)}`).join('')}
 <text x="150" y="176">${m.statFree?'STAT FREE':'STAT ATTACHED'} · ${m.boardFree?'BOARD FREE':'BOARD ATTACHED'}</text>
 ${wires.map((k,i)=>`<g transform="translate(${36+57*i})">
 <rect x="-6" y="199" width="12" height="50" rx="3" fill="url(#cu)"/>
 <path d="M0 238Q0 270 ${114-i*57} 300" stroke="${colors[k]}" stroke-width="13" fill="none"/>
 ${m.boardFree?'':'<rect x="-22" y="191" width="44" height="64" rx="5" fill="#535c65"/>'+screw(0,202)}</g>`).join('')}</svg>`}
}
export function controlFixture(s,m){
 if(!['board','cable'].includes(m.type)||m.mode==='A')return
 const cable=m.type==='cable',fault=s.ids.includes('fuse')
 const action=(key,label,on)=>`<button type="button" class="secondary" data-fixture="${key}" aria-pressed="${!!on}">${label}</button>`
 const actions=cable? s.power?'Inspect only · isolate for Ω':
   action('boardFree',m.boardFree?'Board free ✓':'Disconnect board',m.boardFree)+action('statFree',m.statFree?'Stat free ✓':'Disconnect stat',m.statFree):
   (s.power?'':action('lifted',m.lifted?'Refit 3 A fuse':'Lift 3 A fuse',m.lifted))+action('cable','Inspect cable',false)
 return {...(cable?harness(fault,m):board(fault,m.lifted,s.ids.includes('drain'))),actions,labels,
   advice:cable?'On the isolated rig, disconnect both ends. Test between conductors. An intact cable reads OL between different wires. The rig reconnects when you leave.':'X1 → float → F1 → 3 A fuse → F2 → R. Use C as reference. For Ω, isolate and lift the fuse. The rig refits it when you leave.',
   measure(mode,pair){
     const [a,b]=pair
     if(!a||!b||!['VAC','Ω'].includes(mode))return
     if(cable){
       if(!m.boardFree||!m.statFree||mode!=='Ω')return
       return 'cable'+[a,b].sort((x,y)=>wires.indexOf(x)-wires.indexOf(y)).join('')
     }
     if(mode==='Ω'&&!m.lifted||mode!=='Ω'&&m.lifted)return
     const id=[a,b].sort().join()
     if(id==='F1,X1')return 'float'
     if(id==='R,X1')return 'feedV'
     return measured(mode,pair)
   },
   hint:mode=>cable?mode!=='Ω'?'Use Ω on the isolated cable.':!m.statFree||!m.boardFree?'Disconnect both ends before testing wire pairs.':'':m.lifted&&mode!=='Ω'?'Select Ω for the removed fuse.':!m.lifted&&mode==='Ω'?'Lift the fuse or disconnect the cable before testing.':''
 }
}
