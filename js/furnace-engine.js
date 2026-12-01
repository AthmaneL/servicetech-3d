export const steps = ['Call for heat', 'Draft inducer', 'Draft proof', 'Igniter warm-up', 'Gas valve', 'Flame proof', 'Circulating blower'];

export const faults = {
  igniter: { stop: 3, flashes: 3, code: 'Flame did not prove', name: 'Hot-surface igniter', part: '120 V hot-surface igniter', required: ['igniter', 'output'] },
  pressure: { stop: 2, flashes: 2, code: 'Draft did not prove', name: 'Draft proving switch', part: 'Matched draft proving switch', required: ['draft', 'output'] },
  board: { stop: 3, flashes: 3, code: 'Flame did not prove', name: 'Ignition control board', part: 'Matched ignition control board', required: ['igniter', 'output'] }
};

export function createSession(fault) {
  if (!Object.hasOwn(faults, fault)) throw new RangeError('Unknown furnace fault');
  return { fault, power: true, open: false, disconnected: false, stage: -1, running: false, observed: false, diagnosed: false, repaired: false, verified: false, evidence: [] };
}

export function start(session) {
  if (!session.power || session.open || session.disconnected || session.running) return false;
  session.stage = 0;
  session.running = true;
  session.verified = false;
  return true;
}

export function advance(session) {
  if (!session.running) return;
  session.stage += 1;
  const stop = session.repaired ? steps.length - 1 : faults[session.fault].stop;
  if (session.stage !== stop) return;
  session.running = false;
  if (session.repaired) {
    session.verified = true;
    record(session, { id: 'verified', text: 'Post-repair heating cycle passed. Flame proved and blower started.' });
  } else {
    session.observed = true;
  }
}

export function togglePower(session) {
  if (session.running || (session.open && !session.power)) return;
  session.power = !session.power;
}

export function togglePanel(session) {
  if (session.power || (session.open && session.disconnected)) return;
  session.open = !session.open;
}

export function togglePlug(session) {
  if (!session.power && session.open) session.disconnected = !session.disconnected;
}

export function measure(session, mode, red, black) {
  if (mode === 'VAC') return { text: 'Use the startup handoff for live voltage evidence.' };
  if (session.power || !session.open) return { text: 'Isolate the virtual furnace and remove its panel.' };
  if (!session.disconnected) return { text: 'Disconnect the igniter plug to isolate the element.' };
  if (red === black || ![red, black].includes('H1') || ![red, black].includes('H2')) return { text: 'Place one probe on H1 and the other on H2.' };
  const display = session.fault === 'igniter' && !session.repaired ? 'OL' : '58 Ω';
  return { id: 'igniter', display, text: 'Igniter plug H1–H2 · ' + display };
}

export function snapshot(session, id) {
  if (!session.observed || session.repaired) return null;
  if (id === 'draft') return { id, text: session.fault === 'pressure'
    ? 'Draft reached −0.85 in. w.c. (fixture threshold −0.60). Switch output stayed open. Harness continuity was confirmed.'
    : 'The proving switch closed and the board received the draft input.' };
  if (id !== 'output') return null;
  const volts = {
    igniter: '120 VAC during commanded warm-up.',
    pressure: '0 VAC. Warm-up was inhibited because draft never proved.',
    board: '0 VAC at the board terminals during commanded warm-up. Board supply confirmed at 120 VAC.'
  };
  return { id, text: 'Board terminals B1–N · ' + volts[session.fault] };
}

export function record(session, reading) {
  if (!reading?.id || session.evidence.some(entry => entry.id === reading.id && entry.afterRepair === session.repaired)) return false;
  session.evidence.push({ ...reading, afterRepair: session.repaired });
  return true;
}

export function diagnose(session, cause, explanation) {
  if (session.diagnosed) return 'Diagnosis already accepted.';
  const fault = faults[session.fault];
  if (!session.observed || !fault.required.every(id => session.evidence.some(entry => entry.id === id && !entry.afterRepair))) return 'Observe a failed startup and record two supporting checks.';
  if (cause !== session.fault) return 'This component does not explain the startup and readings.';
  if (explanation.trim().length < 20) return 'Explain how the evidence supports the diagnosis (20 characters minimum).';
  session.diagnosed = true;
  return 'Diagnosis accepted. Choose the matching replacement.';
}

export function repair(session, part) {
  if (session.repaired) return 'Replacement already fitted.';
  if (!session.diagnosed || session.power || !session.open) return 'Confirm the diagnosis and open the isolated cabinet.';
  if (part !== session.fault) return 'This part does not match the diagnosis.';
  if (part === 'igniter' && !session.disconnected) return 'Disconnect the virtual igniter plug first.';
  session.repaired = true;
  return 'Replacement fitted. Restore the plug and panel, then verify a heating cycle.';
}
