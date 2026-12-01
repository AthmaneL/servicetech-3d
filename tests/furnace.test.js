import assert from 'node:assert/strict';
import test from 'node:test';
import { advance, createSession, diagnose, faults, measure, record, repair, snapshot, start, steps, togglePanel, togglePlug, togglePower } from '../js/furnace-engine.js';

for (const id of Object.keys(faults)) {
  test(id + ': evidence, repair, and verification', () => {
    const s = createSession(id);
    togglePanel(s);
    assert.equal(s.open, false);
    assert.equal(snapshot(s, 'output'), null);
    assert.equal(start(s), true);
    togglePower(s);
    assert.equal(s.power, true);
    while (s.running) advance(s);
    assert.equal(s.stage, faults[id].stop);
    assert.equal(s.observed, true);
    assert.match(diagnose(s, id, 'The readings isolate the failed component.'), /record two/);
    record(s, snapshot(s, 'draft'));
    record(s, snapshot(s, 'output'));
    assert.equal(record(s, snapshot(s, 'output')), false);
    togglePower(s);
    togglePanel(s);
    assert.equal(s.open, true);
    assert.equal(start(s), false);
    assert.equal(measure(s, 'OHM', 'H1', 'H2').id, undefined);
    togglePlug(s);
    assert.equal(measure(s, 'OHM', 'H1', 'H1').id, undefined);
    assert.equal(measure(s, 'OHM', 'H2', 'H1').display, id === 'igniter' ? 'OL' : '58 Ω');
    record(s, measure(s, 'OHM', 'H1', 'H2'));
    const wrong = Object.keys(faults).find(key => key !== id);
    assert.match(diagnose(s, wrong, 'This is the wrong part for the measured readings.'), /does not explain/);
    assert.match(diagnose(s, id, 'The readings isolate the failed component.'), /accepted/);
    assert.match(repair(s, wrong), /does not match/);
    assert.match(repair(s, id), /fitted/);
    assert.equal(measure(s, 'OHM', 'H1', 'H2').display, '58 Ω');
    togglePanel(s);
    togglePower(s);
    assert.equal(s.open, true);
    assert.equal(s.power, false);
    togglePlug(s);
    togglePanel(s);
    togglePower(s);
    assert.equal(start(s), true);
    while (s.running) advance(s);
    assert.equal(s.stage, steps.length - 1);
    assert.equal(s.verified, true);
    assert.equal(s.evidence.at(-1).id, 'verified');
  });
}
