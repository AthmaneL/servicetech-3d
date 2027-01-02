// All component positions are in the same 400-unit cabinet coordinate system.
const blue='#6ac7ff',hot='#ff9d56',ok='#6df0ba',white='#f4f7fb',idle='#9daebf',red='#ff736d'
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const label=(x,y,t,c=white,size=13,align='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="600" text-anchor="${align}">${t}</text>`
const box=(x,y,w,h,fill,stroke='none',r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const dot=(x,y,r,fill,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`
const line=(d,c,w=2,cls='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" class="${cls}"/>`
function route(d,on,c=ok,w=3){
 return line(d,'#080e17',w+3)+line(d,on?c:'#43505e',w)+(on?line(d,'white',w*.53,'travelling'):'')
}
const air=(x,y,end,c=blue)=>line(`M${x} ${y}V${end}`,c,5,'air-stream')+`<path d="M${x-7} ${end+7}l7 -10 7 10" fill="${c}"/>`
function rotor(x,y,r,on,drum=false){
 return `<g transform="translate(${x} ${y}) scale(${r/40})">${dot(0,0,42,'#18222c','#8e9ba9')}${dot(0,0,37,'#060c14',on?ok:'#34465a')}
 <g class="${on?'wheel-turn':''}">${many(drum?19:6,i=>`<path transform="rotate(${i*360/(drum?19:6)})" d="${drum?'M-1 -18L-4 -34H2L3 -18Z':'M0 -5 Q-28 -21 -13 -33 Q6 -39 5 -28 Q0 -22 5 -5Z'}" fill="url(#alum)" stroke="#a9c8dc" stroke-width=".5"/>`)}
 ${dot(0,0,10,'url(#alum)')}${dot(0,0,5,'#283442')}${dot(0,26,2.5,hot)}</g></g>`
}
const defs=`<defs>
 <linearGradient id="alum"><stop stop-color="#415364"/><stop offset=".34" stop-color="#b7c2cd"/><stop offset=".54" stop-color="#667787"/><stop offset="1" stop-color="#324353"/></linearGradient>
 <linearGradient id="steelWall" x2="0%" y2="100%"><stop stop-color="#354454"/><stop offset="1" stop-color="#18222e"/></linearGradient>
 <linearGradient id="burn" x2="0%" y2="100%"><stop stop-color="#2b72ff" stop-opacity="0"/><stop offset=".72" stop-color="#1387ff"/><stop offset="1" stop-color="#abffff"/></linearGradient>
 <pattern id="ribs" width="4" height="8" patternUnits="userSpaceOnUse"><path d="M0 0V8" stroke="#778897" stroke-width="2"/></pattern>
 </defs>`
function thermostat(v){
 const demand=v.call,enabled=v.power!==false,heat=v.type==='furnace'
 const ask=heat?'W':v.reverse&&!v.defrost?'Y G O':'Y + G'
 return box(9,11,113,65,'url(#alum)')+box(13,15,105,57,'#101922')+
 label(65,34,'Thermostat',idle,13)+label(65,58,enabled?demand?ask:'Satisfied':'No power',enabled?demand?hot:white:red,17)+
 route('M34 115 V76',enabled,'#ff6661')+route('M95 76 V115',demand,heat?white:'#ffce42')+
 label(23,101,'R','#ff8780')+label(108,101,heat?'W':'Y',demand?white:idle)+
 box(9,115,113,92,'#12352f','#528277')+label(65,136,'Control board')+
 many(5,i=>{
  const t='RGYWC'[i],on=enabled&&[true,!heat&&demand,!heat&&demand,heat&&demand,false][i]
  return dot(24+21*i,176,7,on?['#ff7469',ok,'#ffe685',white,blue][i]:'#102124','#adbfaf')+label(24+21*i,197,t,white,11)
 })+box(18,145,55,15,'#0a181d','#53746c',2)+many(6,i=>box(21+i*9,148,4,9,'#517570','none',0))+
 dot(103,153,5,v.blocked?red:enabled?ok:'#253b3a')+dot(87,153,4,demand?hot:'#253b3a')
}
function heat(v){
 const {inducer,pressureClosed:proof,flame,gas,blower,igniter,limit}=v
 const warm=flame||v.warm
 let out=box(153,27,233,336,'url(#steelWall)','#98a8ba',8)+box(160,34,219,322,'#131d28','#475868')+
    box(184,0,61,66,'url(#alum)','none',0)+box(259,0,100,36,'#1f2b37','#6d8090',0)+
    label(214,17,'Flue',white,12)+label(309,18,'Supply',warm?hot:blue,13)
 if(blower)out+=air(267,108,32,warm?hot:blue)+air(354,108,32,warm?hot:blue)
 out+=box(167,111,205,91,'#09111be8','#536372')+
    many(4,i=>{
      const x=193+i*51,d=`M${x} 196 V175 q0 -10 -10 -10 q-12 0 -12 -12 V137 q0 -12 12 -12 H${x+13}`
      return line(d,'#04090f',19)+line(d,warm?'#aa5530':'#677887',14)+line(d,warm?'#ffb36c':'#97abbd',5)+(flame?line(d,white,2.7,'travelling'):'')
    })+box(205,134,129,24,'#101823')+label(269,151,'Heat exchanger',warm?hot:white)
 if(inducer)out+=air(214,64,28,idle)
 out+=rotor(214,74,30,inducer)+label(310,60,'Inducer',inducer?ok:idle,14)+label(310,80,inducer?'Running':'Off',inducer?ok:idle,13)
 out+=route('M122 124 H136 V73 H182',inducer)+route('M181 87 H147 V237 H111',inducer,blue,2)
 // Normally open differential pressure switch.
 out+=box(9,220,103,54,'#15222f',proof?ok:'#536677')+label(60,237,'Draft switch',white,12)+
   line(proof?'M27 256H94':'M27 256L48 256L74 245M76 256H94',proof?ok:idle,3)+dot(46,256,4,white)+dot(76,256,4,white)+route('M31 220 V207',proof)
 out+=route('M122 145 H142 V205 H179',igniter,hot)+line('M170 220v-16l8 -4 -8 -4 8 -4',igniter?'#ff9b25':'#778693',5,igniter?'heaterGlow':'')
 out+=route('M122 157 H132 V298 H110',gas)+box(9,283,102,43,'#212d39',gas?hot:'#536677')+label(60,300,'Gas valve',white,13)+label(60,318,gas?'OPEN':'CLOSED',gas?hot:idle,11)
 out+=route('M110 311 H146 V245 H348',gas,hot,6)
 out+=many(4,i=>{
   const x=193+i*51
   return route(`M${x} 244 V225`,gas,hot,5)+box(x-10,217,20,17,'url(#alum)','#c5cfda',2)+
   (flame?`<g transform="translate(${x} 217)"><path class="blueFire" style="animation-delay:-${i*43}ms" d="M-10 0 Q-14 -17 -3 -43 L2 -31 L7 -40 Q15 -14 10 0Z" fill="url(#burn)"/><path d="M-7 0L-1 -19L6 0" fill="#60dfff"/></g>`:'')
 })
 if(blower)out+=many(3,i=>line(`M${218+51*i} 232v-54`,blue,3,'air-stream')+line(`M${218+51*i} 172v-59`,warm?hot:blue,3,'air-stream'))
 out+=line('M365 226v-21h-16',flame?ok:idle,3)+dot(349,205,3,flame?white:idle)
 const signal=v.signal||0
 out+=box(9,335,103,50,'#0d1923',signal?signal<1?red:ok:'#36495d')+label(60,352,'Flame signal',idle,12)+label(60,375,signal.toFixed(1)+' µA',signal?signal<1?red:ok:white,17)
 out+=label(265,265,limit?'Limit open':flame?'Burners lit':igniter?'Igniter heating':'Burners off',limit?red:flame?blue:igniter?hot:idle)
 out+=line('M162 273H376','#566574',3)+route('M122 191 H127 V350 H238',blower)+
   rotor(275,314,35,blower,true)+label(202,308,'Blower',blower?ok:idle)+label(202,327,blower?'Running':'Off',blower?ok:idle,12)+
   box(318,282,47,66,'url(#ribs)')+label(200,381,'Return air',blue)
 if(blower)out+=line('M355 378V346H322 Q299 346 299 320',blue,5,'air-stream')+line('M275 300V277',blue,5,'air-stream')+line('M257 378H355',blue,3,'air-stream')
 return out
}
function coil(x,y,w,h,c,active){
 return box(x,y,w,h,'url(#ribs)','#8498ae')+many(5,i=>line(`M${x+6} ${y+7+i*(h-14)/4}h${w-12}`,active?c:'#72564a',4))
}
function cooling(v){
 const {call,closed,compressor,fan,blower,reverse,defrost,locked}=v
 const pump=v.type==='pump',heating=pump&&!reverse,indoor=heating?hot:blue,outdoor=heating?blue:hot
 let out=box(152,22,231,155,'url(#steelWall)','#8494a4')+label(266,15,'Indoor unit')+
   rotor(204,86,35,blower,true)+label(204,146,'Blower',blower?ok:idle)+
   coil(261,44,98,76,indoor,compressor)+label(309,146,compressor?(heating?'Heating':'Cooling'):'Indoor coil',compressor?indoor:idle)
 if(blower)out+=many(3,i=>line(`M242 ${60+i*24}H369`,compressor?indoor:idle,4,'air-stream'))
 out+=route('M122 151 H138 V88 H166',blower,ok)+route('M60 207 V238',call,'#ffd657')+
   box(10,238,111,94,'#192530','#73859b')+label(65,256,'Contactor')+
   many(2,i=>{
    const x=35+i*58,c=i?'#9eafc2':'#f15d55'
    return dot(x,270,5,c)+dot(x,301,5,c)+line(closed?`M${x} 270V301`:`M${x} 270l14 20`,closed?ok:idle,4)
   })+label(65,322,closed?'CLOSED':'OPEN',closed?ok:idle,11)+
   box(152,229,231,139,'url(#steelWall)','#8494a4')+label(268,384,'Outdoor unit')+
   route('M121 282 H168',closed,red,4)+route('M121 299 H136 V360 H367 V304 H349',closed,red)+
   box(171,252,62,74,'url(#alum)','#bec8ce',20)+box(176,264,52,50,'#101820')+
   `<g class="${compressor?'piston':''}">${line('M201 282v21',idle,7)}${box(180,276,44,11,'url(#alum)')}</g>`+
   label(203,344,locked?'Locked':'Compressor',locked?red:compressor?ok:idle,12)+coil(261,247,100,81,outdoor,compressor)+rotor(311,287,31,fan)+label(311,345,'Outdoor fan',fan?ok:idle,12)
 if(fan)out+=many(3,i=>air(284+i*28,248,211,outdoor))
 out+=route(heating?'M201 252V194H274V121':'M274 121 V194 H201 V252',compressor,heating?hot:blue,5)+
   route(heating?'M349 121 V247':'M349 247 V121',compressor,'#f3b24b',4)+route(heating?'M261 291H232':'M232 291H261',compressor,outdoor,4)+
   box(177,182,103,25,'#121923','#637585')+label(228,199,pump?reverse?'O energized':'O off':'Suction line',pump&&reverse?ok:white,12)+
   box(333,178,32,22,'#804319','#ffc46d',4)+label(349,193,'TXV',white,11)
 if(pump)out+=box(10,341,112,41,'#101820',reverse?ok:'#405263')+label(66,357,'Reversing valve',idle,12)+label(66,375,defrost?'Defrost':heating?'Heat mode':'Cool mode',defrost?blue:hot)
 return out
}
export function cutaway(v){
 return `<svg class="cutaway" viewBox="0 0 400 394" role="img" aria-label="Residential ${v.type} cutaway" data-running="${['inducer','igniter','gas','flame','blower','fan','compressor'].filter(k=>v[k]).join(' ')}">${defs}${thermostat(v)}${v.type==='furnace'?heat(v):cooling(v)}</svg>`
}

// Replay compresses the warm-up into one event. The live station samples the
// same color curve at the fraction of the board's warm-up interval elapsed.
export function hotSurface(v,duration=0){
 const heating=v.igniter&&v.stage==='igniter'
 const cooling=!v.igniter&&(v.ember>0||duration&&v.stage==='heat-delay')
 const progress=v.igniter?v.igniterHeat:cooling?v.ember??1:0
 const length=duration?(cooling?1100:duration*.91):(cooling?8000:17000)/(v.heatRate||1)
 const run=(heating||cooling)&&(duration||v.heatRate)
 const offset=duration&&run?0:cooling?1-progress:progress
 const timing=`--heat-time:${length}ms;--heat-delay:-${offset*length}ms;--heat-mode:${run?'running':'paused'}`
 // The tip of the blade heats first. The mounting tab and ceramic insulator stay cold.
 return `<g class="element${cooling?' cooling':''}" style="${timing}">
 <path d="M-2 12 Q-4 18 -3 23 M3 12 Q8 20 6 24" fill="none" stroke="#d6cdba" stroke-width="2"/>
 <path d="M-4 1V-32l1.6-2h5l1.6 2V1Z" fill="#18181a" stroke="#77787b" stroke-width=".6"/>
 <path d="M-3 0V-32h5V0" fill="#363438"/>
 <g class="bloom" opacity="0">
 <ellipse cx="0" cy="-23" rx="31" ry="37" fill="url(#radiance)"/>
 <rect x="-4" y="-33.5" width="8" height="30" rx="1.6" fill="url(#elementFire)"/>
 <path d="M-2 -11V-30H2V-11" stroke="#ff650c" stroke-width="8" filter="url(#hsiDiffusion)" fill="none"/>
 </g>
 <path class="hsi" d="M-1.85 -10V-30Q0 -33 1.85 -30V-10" fill="none" stroke="#363237" stroke-width="3.1" stroke-linejoin="round"/>
 <path d="M-4 0V-33H4V0Z" fill="url(#hsiFoot)"/>
 ${many(9,i=>line('M-3 '+(-30+i*2.5)+'h6','#431c1055',.25))}
 ${v.stage==='igniter-fail'?line('M-4 -17l3 1 2 -2 3 1','#090807',1.3):''}
 <rect x="-7" y="-1" width="14" height="17" rx="1.7" stroke="#655f56" stroke-width=".6" fill="url(#insulator)"/>
 <path d="M-7 2H7M-7 4H7" stroke="#665f5466" stroke-width=".65"/>
 <rect x="-13" y="8" width="26" height="3.6" rx=".65" fill="url(#hsiBracket)" stroke="#26252a" stroke-width=".4"/>
 ${dot(-10,9.8,1.1,'#302f2f')+dot(10,9.8,1.1,'#302f2f')}</g>`
}
export const radiance=`<radialGradient id="radiance">
 <stop stop-color="#ffb04a" stop-opacity=".83"/><stop offset=".34" stop-color="#ff6613" stop-opacity=".4"/><stop offset="1" stop-color="#ff4100" stop-opacity="0"/></radialGradient>
 <linearGradient id="elementFire" x2="0" y2="1"><stop stop-color="#ffb644"/><stop offset=".55" stop-color="#ff7c13"/><stop offset="1" stop-color="#811302" stop-opacity="0"/></linearGradient>
 <linearGradient id="hsiFoot" x2="0" y2="1"><stop stop-color="#7b2003" stop-opacity="0"/><stop offset=".46" stop-color="#8b2308" stop-opacity=".08"/><stop offset=".75" stop-color="#5b180b" stop-opacity=".67"/><stop offset="1" stop-color="#1e2025"/></linearGradient>
 <linearGradient id="insulator"><stop stop-color="#867b69"/><stop offset=".25" stop-color="#eadfca"/><stop offset=".6" stop-color="#f6efda"/><stop offset="1" stop-color="#a59a84"/></linearGradient>
 <linearGradient id="hsiBracket" x2="0" y2="1"><stop stop-color="#fbfbf3"/><stop offset=".43" stop-color="#858382"/><stop offset="1" stop-color="#474444"/></linearGradient>
 <filter id="hsiDiffusion" x="-350%" y="-90%" width="800%" height="300%"><feGaussianBlur stdDeviation="3.2"/></filter>`
function controlFace(v){
 const on=v.power!==false,request=v.call,mode=v.mode??(v.type==='split'?'Cool':'Heat')
 const target=v.target??(mode==='Cool'?72:70),room=v.room??(request?mode==='Cool'?78:64:target)
 return `<g transform="translate(17 22)">
 ${box(3,6,163,118,'#0004','none',17)+box(0,4,163,116,'#a39e95','none',17)+box(0,0,163,115,'#f7f5ef','#e4e0d6',17)}
 ${label(80,18,'ServiceTech','#505457',13)}
 ${box(12,25,108,77,'#52534e')+box(15,28,102,71,on?'#c8d8bc':'#99a093')}
 ${on?label(38,44,'Inside','#283126',13)+label(44,76,room+'°','#1f2b20',33)+label(92,44,'Set','#273423',13)+label(94,67,target+'°','#273423',19)+label(65,92,request?mode+' on':mode==='Off'?'Off':'Standby','#273423',14):v.offline?label(66,68,v.offline,'#30392b',18):''}
 ${[0,1].map(i=>box(126,25+i*41,28,35,'#e6e4dd','#c8c3be',8)+label(140,48+i*41,i?'▼':'▲','#464744',14)).join('')}</g>`
}
function furnacePhoto(v,duration){
 const lit=v.gas&&v.flame
 const zoom=['igniter','gas','igniter-fail'].includes(v.stage)||v.ember>0
 const status=[['Inducer',v.inducer],['Draft proven',v.pressureClosed],['Igniter',v.igniter],['Gas valve',v.gas],['Burners',lit],['Blower',v.blower]]
 return controlFace(v)+
 `<defs>${radiance}</defs>
 ${v.inducer?rotor(342,90,29,true,true):''}
 ${v.blower?rotor(477,485,55,true,true)+many(2,i=>air(383+i*183,545,410)):''}
 ${lit?many(4,i=>`<g transform="translate(${[291,369,448,527][i]} 260)">
 <g class="blueFire" style="animation-delay:-${i*59}ms"><path d="M-14 0 Q-16 -24 -26 -55 Q-4 -39 -3 -60 Q8 -40 23 -53 Q14 -17 14 0Z" fill="url(#burn)"/>
 <ellipse rx="14" ry="8" fill="#2272ff" stroke="#86faff" stroke-width="2"/>
 ${many(6,j=>`<path d="M${j*4-12} 0q2 -${30+j%3*7} 4 0" fill="#82eaff"/>`)}</g></g>`):''}
 <g transform="translate(260 261) rotate(32)">${hotSurface(v,duration)}</g>
 ${v.gas?dot(409,356,9,ok,'#143f35'):''}
 ${v.power!==false?dot(313,467,4,ok):''}
 ${zoom?`${line('M175 230 H221 L272 239','#f3dcbc',1.6)}
 <defs><clipPath id="igniterLens"><rect x="14" y="160" width="168" height="135" rx="12"/></clipPath></defs>
 ${box(12,158,172,164,'#151b20','#757c83',12)}
 <g clip-path="url(#igniterLens)">
 ${dot(151,181,91,'#292726','#6e6761',12)+dot(151,181,64,'#141616','#3f3935',9)}
 ${many(18,i=>`<path transform="rotate(${i*20} 151 181)" d="M151 234v12" stroke="#756b60" stroke-width="2"/>`)}
 <g transform="translate(80 264) rotate(19) scale(2.55)">${hotSurface(v,duration)}</g></g>
 ${label(98,314,'Igniter · 2.5×',white,16)}`:''}
 ${box(12,337,178,248,'#111823ef','#65717d',13)}
 ${status.map(([t,on],i)=>dot(33,365+33*i,6,on?ok:'#515969')+label(50,372+33*i,t,on?white:idle,19,'start')).join('')}
 ${line('M26 547H176','#465364')+label(100,573,lit?(v.signal??0).toFixed(1)+' µA':'No flame',lit?v.signal<1?red:ok:idle,19)}`
}
function condenserPhoto(v,photo){
 const heat=v.type==='pump'&&!v.reverse
 return `<image href="${photo}" width="600" height="400"/>
 ${v.fan?`<g transform="translate(160 57) scale(1 .174)">${rotor(0,0,96,true)}</g>${many(3,i=>air(107+i*51,40,11,heat?blue:hot))}`:''}
 ${line('M278 86V53 M280 69H518 M518 53V86','#242a30',3)}
 ${box(326,52,144,33,'#18222c')+label(398,75,'3 ft minimum',white,19)}
 ${box(340,134,116,32,'#19222a')+label(398,156,'Power whip',white,18)+line('M398 166v19','#18222c',3)}
 ${box(278,220,217,31,'#101920')+label(386,242,heat?'Insulated vapor line':'Insulated suction',blue,19)}
 ${box(360,304,145,31,'#101920')+label(432,326,'Liquid line','#ffb16a',19)}
 ${v.compressor?line(heat?'M252 271L555 280':'M555 280L252 271',heat?hot:blue,4,'travelling')+line(heat?'M555 292L252 289':'M252 289L555 292',hot,3,'travelling'):''}
 <g transform="translate(0 410)">${controlFace(v)}</g>
 ${[['Contactor',v.closed],['Compressor',v.compressor],['Outdoor fan',v.fan],['Indoor blower',v.blower]].map(([t,on],i)=>{
 const x=200+i%2*195,y=437+Math.floor(i/2)*64
 return box(x,y,181,52,'#1d2b38')+dot(x+18,y+26,6,on?ok:'#66717d')+label(x+34,y+33,t,on?white:idle,19,'start')
 }).join('')}
 ${label(300,583,v.type==='pump'?v.defrost?'Defrost · reversing valve energized':'Heat pump · heating':'Split system · cooling',idle,19)}`
}
export function equipment(v,duration=0,photo='lab/out.webp'){
 const furnace=v.type==='furnace'
 return `<svg class="cutaway installed ${furnace?'cabinet':'condenser'}" viewBox="0 0 600 600" role="img" aria-label="Residential ${v.type} equipment" data-running="${['inducer','igniter','gas','flame','blower','fan','compressor'].filter(k=>v[k]).join(' ')}">${defs}${furnace?furnacePhoto(v,duration):condenserPhoto(v,photo)}</svg>`
}
