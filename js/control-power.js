const stations = [
  { name: 'Primary', subject: 'Transformer primary', pair: 'H1 ↔ H2', x: 18, y: 32, normal: 120.1 },
  { name: 'Secondary', subject: 'Transformer secondary', pair: 'X1 ↔ X2', x: 45, y: 32, normal: 25.6 },
  { name: 'Fused output', subject: 'Downstream of the 3 A fuse', pair: 'Fused R ↔ C', x: 82, y: 51, normal: 25.5 },
  { name: 'Thermostat', subject: 'Thermostat circuit', pair: 'Remote thermostat R ↔ C', x: 60, y: 61, normal: 25.4 }
];
const cases = [
  { fault: 'transformer', firstDead: 1, repair: 'Fit matched transformer' },
  { fault: 'fuse', firstDead: 2, repair: 'Fit matched 3 A fuse' },
  { fault: 'wire', firstDead: 3, repair: 'Restore thermostat R conductor' }
];
const el = id => document.getElementById(id);
let caseNumber = 0;
let selected = 0;
let phase = 'inspect';
const readings = new Map();
const controls = [];
function selectStation(index) {
  selected = index;
  const station = stations[index];
  el('camera').style.transformOrigin = station.x + '% ' + station.y + '%';
  el('subject').textContent = station.subject;
  el('pair').textContent = station.pair;
  el('hint').textContent = index === 3 ? 'Remote reading from the thermostat end of the highlighted cable.' : 'Meter connected to the paired virtual test points.';
  el('display').textContent = readings.get(index) ?? '—';
  for (const [button, target] of controls) button.setAttribute('aria-pressed', String(index === target));
}
for (const [index, station] of stations.entries()) {
  for (const target of ['markers', 'stations']) {
    const button = document.createElement('button');
    button.textContent = target === 'markers' ? index + 1 : station.name;
    button.setAttribute('aria-label', (target === 'markers' ? 'Inspect ' : 'Select ') + station.name);
    if (target === 'markers') {
      button.className = 'marker';
      button.style.left = station.x + '%';
      button.style.top = station.y + '%';
    }
    button.onclick = () => selectStation(index);
    el(target).append(button);
    controls.push([button, index]);
  }
}
function recordReading() {
  const healthy = phase === 'verify' || phase === 'complete';
  const value = healthy || selected < cases[caseNumber].firstDead ? stations[selected].normal : 0;
  const formatted = value.toFixed(1);
  const previous = readings.get(selected);
  readings.set(selected, formatted);
  el('display').textContent = formatted;
  if (previous !== formatted) {
    if (!el('notes').dataset.started) {
      el('notes').replaceChildren();
      el('notes').dataset.started = 'true';
    }
    const item = document.createElement('li');
    item.textContent = (healthy ? 'After repair · ' : '') + stations[selected].name + ' · ' + formatted + ' V AC';
    el('notes').append(item);
  }
  if (phase === 'verify' && selected === 3) {
    phase = 'complete';
    el('status').textContent = 'Verified. Control power is restored and the thermostat display is on.';
    el('resolve').textContent = 'Repair verified';
  }
}
el('measure').onclick = recordReading;
el('zoom').onclick = () => {
  const active = el('camera').classList.toggle('zoom');
  el('zoom').setAttribute('aria-pressed', String(active));
  el('zoom').textContent = active ? 'Full view −' : 'Magnify +';
};
el('resolve').onclick = () => {
  const job = cases[caseNumber];
  if (phase === 'repair') {
    phase = 'verify';
    readings.clear();
    selectStation(3);
    el('status').textContent = 'Repair fitted in the isolated simulation. Power restored. Measure R–C at the thermostat to verify.';
    el('resolve').textContent = 'Awaiting verification';
    el('resolve').disabled = true;
    return;
  }
  if (!readings.has(job.firstDead) || !readings.has(job.firstDead - 1)) {
    el('status').textContent = 'Measure both sides of the point where voltage disappears.';
    return;
  }
  if (el('choice').value !== job.fault) {
    el('status').textContent = 'Recheck which station has voltage and which station loses it.';
    return;
  }
  phase = 'repair';
  el('choice').disabled = true;
  el('status').textContent = job.fault === 'fuse' ? 'Open fuse confirmed. The fixture handoff confirms the downstream short has been cleared.' : 'Diagnosis supported by your readings. The fixture is isolated for the repair.';
  el('resolve').textContent = job.repair;
};
el('next').onclick = () => {
  if (phase !== 'complete' && readings.size && !confirm('Start another call and clear these readings?')) return;
  caseNumber = (caseNumber + 1) % cases.length;
  phase = 'inspect';
  readings.clear();
  delete el('notes').dataset.started;
  el('notes').textContent = 'Select a station and take a reading.';
  el('choice').value = '';
  el('choice').disabled = el('resolve').disabled = false;
  el('resolve').textContent = 'Confirm diagnosis';
  el('status').textContent = 'New call. Trace the voltage loss and collect supporting measurements.';
  if (el('camera').classList.contains('zoom')) el('zoom').click();
  selectStation(0);
};
selectStation(0);
