import { advance, createSession, diagnose, faults, measure, record, repair, snapshot, start, steps, togglePanel, togglePlug, togglePower } from './furnace-engine.js';

const byId = id => document.getElementById(id);
const components = {
  valve: ['Gas valve', 33, 28, 'The gas valve receives its command after the igniter warm-up stage.'],
  inducer: ['Draft inducer', 58, 22, 'The inducer establishes draft before the control board attempts ignition.'],
  pressure: ['Draft proving switch', 71, 18, 'This switch reports draft proof to the control board. Its input must prove before warm-up.'],
  igniter: ['Hot-surface igniter', 32, 46, 'The igniter heats near the first burner. Disconnect its virtual plug and measure between H1 and H2.'],
  board: ['Control board', 65, 72, 'The board sequences the heat call. Review B1–N voltage during startup in the technician handoff.'],
  blower: ['Circulating blower', 39, 76, 'The blower starts after flame proof and moves heated air into the supply duct.']
};
const terminals = { H1: 'H1 · igniter', H2: 'H2 · igniter', B1: 'B1 · board', N: 'N · neutral' };
const faultIds = Object.keys(faults);
let callNumber = 0;
let session = createSession(faultIds[callNumber]);
let selected = null;
let cycleTimer;
let feedbackTimer;

function createButton(text, dataKey, value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.dataset[dataKey] = value;
  return button;
}

function addMarker(button, x, y) {
  button.style.left = x + '%';
  button.style.top = y + '%';
  byId('hotspots').append(button);
}

for (const [id, [name, x, y]] of Object.entries(components)) {
  const marker = createButton('+', 'component', id);
  marker.setAttribute('aria-label', name);
  addMarker(marker, x, y);
  byId('components').append(createButton(name, 'component', id));
}
addMarker(createButton('H1', 'terminal', 'H1'), 27, 57);
addMarker(createButton('H2', 'terminal', 'H2'), 37, 57);
for (const [key, label] of Object.entries(terminals)) {
  for (const lead of ['red', 'black']) byId(lead).add(new Option(label, key));
}
for (const [id, fault] of Object.entries(faults)) {
  byId('cause').add(new Option(fault.name, id));
  byId('part').add(new Option(fault.part, id));
}
const sequenceElements = steps.map(name => {
  const li = document.createElement('li');
  li.textContent = name;
  byId('sequence').append(li);
  return li;
});

function feedback(message) {
  const box = byId('feedback');
  box.hidden = false;
  box.textContent = message;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { box.hidden = true; }, 6000);
}

function reading() {
  return measure(session, byId('mode').value, byId('red').value, byId('black').value);
}

function render() {
  const fault = faults[session.fault];
  byId('power-state').textContent = session.power ? 'Power on' : 'Power isolated';
  byId('power-state').classList.toggle('isolated', !session.power);
  byId('power').textContent = session.power ? 'Isolate power' : 'Restore power';
  byId('power').disabled = session.running || session.open;
  byId('panel').textContent = session.open ? 'Install service panel' : 'Remove service panel';
  byId('panel').disabled = session.power || session.disconnected;
  byId('plug').textContent = session.disconnected ? 'Reconnect igniter plug' : 'Disconnect igniter plug';
  byId('plug').disabled = !session.open;
  byId('panel-cover').hidden = session.open;
  byId('hotspots').hidden = !session.open;
  byId('components').hidden = !session.open;
  byId('zoom').disabled = !session.open;
  byId('component-detail').textContent = session.open
    ? selected ? components[selected][3] : 'Select a component to inspect it.'
    : 'Isolate power and remove the service panel to inspect components.';
  byId('trace-state').textContent = session.disconnected ? 'Igniter plug disconnected.' : 'Igniter plug connected.';
  for (const button of document.querySelectorAll('[data-component]')) {
    button.setAttribute('aria-pressed', String(button.dataset.component === selected));
  }
  for (const button of document.querySelectorAll('[data-terminal]')) {
    button.disabled = !session.open;
    const terminal = button.dataset.terminal;
    const leads = ['red', 'black'].filter(lead => byId(lead).value === terminal);
    button.dataset.lead = leads.length === 2 ? 'both' : leads[0] || '';
    button.setAttribute('aria-pressed', String(leads.length > 0));
  }
  for (const [index, element] of sequenceElements.entries()) {
    const current = index === session.stage;
    element.dataset.state = current && session.running ? 'active'
      : current && session.observed && !session.verified ? 'stopped'
      : index <= session.stage ? 'done' : 'pending';
  }
  byId('code').textContent = session.running ? steps[session.stage] + '…'
    : session.verified ? 'Heating verified · flame proved and blower started.'
    : session.observed ? fault.flashes + ' flashes · ' + fault.code : 'Ready for a call for heat.';
  byId('led').dataset.state = !session.power ? 'off'
    : session.running || session.verified ? 'on' : session.observed ? 'fault' : 'off';
  byId('cycle').disabled = !session.power || session.running;
  byId('cycle').textContent = session.repaired ? 'Verify heating cycle' : 'Call for heat';
  for (const button of document.querySelectorAll('[data-snapshot]')) {
    button.disabled = !session.observed || session.repaired;
  }
  const value = reading();
  byId('meter').textContent = value.display || '—';
  byId('meter-hint').textContent = value.text;
  byId('record').disabled = !value.id;
  byId('diagnosis').querySelector('button').disabled = session.diagnosed;
  byId('repair').disabled = !session.diagnosed || !session.open || session.repaired;

  byId('evidence').replaceChildren(...session.evidence.map(entry => {
    const li = document.createElement('li');
    li.textContent = (entry.afterRepair && entry.id !== 'verified' ? 'After repair · ' : '') + entry.text;
    return li;
  }));
}

function setZoom(enabled) {
  byId('photo').classList.toggle('zoomed', enabled);
  byId('zoom').setAttribute('aria-pressed', String(enabled));
  byId('zoom').textContent = enabled ? 'Show full cabinet' : 'Inspect close-up';
}

function setView(view) {
  byId('cabinet-view').hidden = view !== 'cabinet';
  byId('circuit-view').hidden = view !== 'circuit';
  byId('zoom').hidden = view !== 'cabinet';
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
}

function log(value) {
  if (!value?.id) return;
  feedback(record(session, value) ? 'Added to the evidence log.' : 'This reading is already recorded.');
  render();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { component, terminal, view, snapshot: evidence } = button.dataset;
  if (view) setView(view);
  if (component) {
    selected = component;
    const [, x, y] = components[component];
    byId('photo').style.transformOrigin = x + '% ' + y + '%';
    render();
  }
  if (terminal) {
    const active = byId('probe');
    byId(active.value).value = terminal;
    active.value = active.value === 'red' ? 'black' : 'red';
    render();
  }
  if (evidence) log(snapshot(session, evidence));
});

byId('zoom').onclick = () => setZoom(byId('zoom').getAttribute('aria-pressed') === 'false');
byId('power').onclick = () => { togglePower(session); render(); };
byId('panel').onclick = () => {
  togglePanel(session);
  if (!session.open) {
    byId('red').value = '';
    byId('black').value = '';
    setZoom(false);
  }
  render();
};
byId('plug').onclick = () => { togglePlug(session); render(); };
byId('cycle').onclick = () => {
  if (!start(session)) return;
  render();
  cycleTimer = setInterval(() => {
    advance(session);
    if (!session.running) clearInterval(cycleTimer);
    render();
  }, 650);
};
for (const id of ['mode', 'red', 'black']) byId(id).onchange = render;
byId('record').onclick = () => log(reading());
byId('diagnosis').onsubmit = event => {
  event.preventDefault();
  feedback(diagnose(session, byId('cause').value, byId('reason').value));
  render();
};
byId('repair').onclick = () => {
  feedback(repair(session, byId('part').value));
  render();
};
byId('new-call').onclick = () => {
  if ((session.running || session.observed || session.evidence.length) && !session.verified &&
    !window.confirm('Start a new call and clear the current evidence?')) return;
  clearInterval(cycleTimer);
  callNumber = (callNumber + 1) % faultIds.length;
  session = createSession(faultIds[callNumber]);
  selected = null;
  byId('photo').style.transformOrigin = '';
  byId('feedback').hidden = true;
  for (const id of ['red', 'black', 'cause', 'reason', 'part']) byId(id).value = '';
  byId('mode').value = 'VAC';
  byId('probe').value = 'red';
  setZoom(false);
  setView('cabinet');
  render();
};

let tick = 0;
setInterval(() => {
  const led = byId('led');
  led.classList.toggle('lit', led.dataset.state === 'fault' && tick < faults[session.fault].flashes * 2 && tick % 2 === 0);
  tick = (tick + 1) % 12;
}, 255);

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
