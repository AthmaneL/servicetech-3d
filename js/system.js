import {circuit} from './circuit.js';
const el = id => document.getElementById(id);
const wire = {R:'#b83535',C:'#4771ad',W:'#fafafa'};
const jobs = ['wire','fuse','drop','supply'];
let job = 0, location = 'wall', lifted = false, setpoint = 68, heat = true, repaired = false, completed = false, active = 'red';
let probes = {red:null, black:null};
const evidence = new Set();

function terminal(parent, name, xy) {
  const button = document.createElement('button');
  button.textContent = name;
  button.style.setProperty('--wire', wire[name] || '#888');
  if (xy) {
    button.style.left = xy[0] + '%';
    button.style.top = xy[1] + '%';
  }
  button.onclick = () => {
    probes[active] = name;
    active = active === 'red' ? 'black' : 'red';
    render();
  };
  el(parent).append(button);
}
for (const [bank, labels] of Object.entries({left:['S','S','Y','Y2','G','C','U','U'],right:['L/A','O/B','AUX','E','W2','W','K','R','Rc']})) {
  for (const name of labels) {
    if (Object.hasOwn(wire,name)) terminal(bank,name);
    else {
      const span = document.createElement('span');
      span.className = 'unused';
      span.textContent = name;
      el(bank).append(span);
    }
  }
}
for (const [name,xy] of Object.entries({X1:[44,29],X2:[44,37],R:[59,60],C:[68,60],W:[78,60]})) terminal('pins',name,xy);

function conditions() {
  return circuit(repaired ? null : jobs[job], !lifted && heat && setpoint > 66);
}
function volts(node) {
  return conditions()[location][node];
}
function reading() {
  return Math.abs(volts(probes.red) - volts(probes.black)).toFixed(1);
}
function render() {
  const wall = location === 'wall';
  const {wallPower, requested, calling} = conditions();
  el('board').hidden = wall;
  el('wall').hidden = !wall;
  el('face').hidden = lifted;
  el('plate').hidden = !lifted;
  el('lift').hidden = !wall;
  el('lift').textContent = lifted ? 'Install faceplate' : 'Remove faceplate';
  el('model').textContent = wall ? 'HONEYWELL HOME / T6 PRO' : 'CARRIER COMFORT 80 / CONTROL CIRCUIT';
  el('lcd').classList.toggle('blank',!wallPower);
  el('target').textContent = 'Set ' + setpoint + '° · ' + (requested ? 'Heat on' : heat ? 'Heat' : 'Off');
  el('mode').textContent = heat ? 'Heat' : 'Off';
  for (const id of ['plus','minus','mode']) el(id).disabled = !wallPower;
  el('state').textContent = wall ? lifted ? 'Face removed · R, C and W connected' : wallPower ? 'Thermostat powered' : 'Thermostat display blank' : calling ? 'W input energized · heat requested' : requested ? 'Heat requested · relay did not pull in' : 'W input idle';
  for (const button of document.querySelectorAll('[data-location]')) button.setAttribute('aria-pressed',String(button.dataset.location === location));
  for (const lead of ['red','black']) {
    el(lead).textContent = (lead === 'red' ? 'Red' : 'Black') + ' · ' + (probes[lead] || 'unplaced');
    el(lead).setAttribute('aria-pressed',String(active === lead));
  }
  const connected = Boolean(probes.red && probes.black);
  el('meter').textContent = connected ? reading() + ' VAC' : '— VAC';
  el('guide').textContent = wall && !lifted ? 'Remove the thermostat face to reach the terminals.' : 'Tap a terminal to place the ' + active + ' probe.';
  el('save').disabled = !connected || completed;
  el('verify').disabled = !repaired || completed;
  el('fix').disabled = repaired;
}
function clearProbes() { probes = {red:null,black:null}; active = 'red'; }
for (const b of document.querySelectorAll('[data-location]')) b.onclick = () => { location = b.dataset.location; clearProbes(); render(); };
for (const lead of ['red','black']) el(lead).onclick = () => { active = lead; render(); };
el('lift').onclick = () => { lifted = !lifted; clearProbes(); render(); };
el('plus').onclick = () => { setpoint = Math.min(90,setpoint + 1); render(); };
el('minus').onclick = () => { setpoint = Math.max(50,setpoint - 1); render(); };
el('mode').onclick = () => { heat = !heat; render(); };
el('save').onclick = () => {
  const pair = [probes.red,probes.black].sort().join('–');
  const phase = repaired ? 'After repair' : 'As found';
  const load = conditions().requested ? 'Demand' : 'Idle';
  const key = [location,pair,reading(),load,phase].join('/');
  if (evidence.has(key)) return;
  evidence.add(key);
  const item = document.createElement('li');
  item.textContent = phase + ' · ' + load + ' · ' + (location === 'wall' ? 'Hallway' : 'Furnace') + ' · ' + pair + ' · ' + reading() + ' VAC';
  el('notes').append(item);
};
el('fix').onclick = () => {
  const finding = el('fault').value;
  const required = {
    wire: ['board/C–R/25.6/Idle','wall/C–R/0.0/Idle'],
    fuse: ['board/X1–X2/25.6/Idle','board/C–R/0.0/Idle'],
    supply: ['board/X1–X2/0.0/Idle','board/C–R/0.0/Idle'],
    drop: ['board/C–R/25.6/Idle','board/C–R/15.4/Demand','board/X1–X2/25.6/Demand']
  }[jobs[job]];
  if (!finding) el('feedback').textContent = 'Select a finding before authorizing repair.';
  else if (!required.every(key => evidence.has(key + '/As found'))) el('feedback').textContent = jobs[job] === 'drop'
    ? 'Compare furnace R–C with the thermostat off and calling. Check X1–X2 during demand.'
    : 'Trace X1–X2, furnace R–C and hallway R–C. Record both sides of the loss.';
  else if (finding !== jobs[job]) el('feedback').textContent = 'The selected fault does not explain your readings.';
  else {
    repaired = true;
    el('fault').disabled = true;
    clearProbes();
    el('feedback').textContent = 'Simulated repair complete. Install the face, request heat, then record W–C at the furnace.';
  }
  render();
};
el('verify').onclick = () => {
  completed = conditions().calling && evidence.has('board/C–W/25.6/Demand/After repair');
  el('feedback').textContent = completed ? 'Call complete. Thermostat power and furnace heat demand verified.' : 'Verify a current heat call and record W–C at the furnace.';
  if (completed) {
    el('summary').hidden = false;
    el('result').textContent = {
      wire:'The board had 25.6 V but the hallway had none. With common known good, this isolates the open R conductor.',
      fuse:'The secondary supplied 25.6 V while board R was dead. The simulated repair cleared the underlying short and replaced the open fuse.',
      drop:'The secondary held at 25.6 V. A resistive feed lost 10.2 V under load, leaving only 15.4 V at the relay. The unloaded test alone missed it.',
      supply:'No voltage across X1–X2 explains the dead board. The supply was restored. Secondary readings alone cannot distinguish loss of primary power from transformer failure.'
    }[jobs[job]];
  }
  render();
};
el('export').onclick = () => {
  const lines = ['ServiceTech | No heat | 66°F', el('fault').selectedOptions[0].textContent,
    ...Array.from(el('notes').children, li => li.textContent), el('result').textContent,
    'Verified control demand only. Ignition and heat delivery untested.'];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([lines.join('\n')], {type:'text/plain'}));
  link.download = 'service-call-' + (job+1) + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
};
el('next').onclick = () => {
  if (evidence.size && !completed && !confirm('Clear this work order and start another?')) return;
  job = (job + 1) % jobs.length;
  location = 'wall'; lifted = repaired = completed = false; setpoint = 68; heat = true;
  el('summary').hidden = true;
  el('fault').disabled = false;
  evidence.clear(); clearProbes(); el('notes').replaceChildren(); el('fault').value = '';
  el('feedback').textContent = 'New work order. Inspect the thermostat and trace its supply.';
  render();
};
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
