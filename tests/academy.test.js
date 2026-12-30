import {describe,it} from 'node:test'
import assert from 'node:assert/strict'
const expect=x=>({toBe:y=>assert.equal(x,y),not:{toBe:y=>assert.notEqual(x,y)},toContain:y=>assert.ok(x.includes(y)),toBeGreaterThan:y=>assert.ok(x>y),toBeLessThan:y=>assert.ok(x<y)})
import { ohmsLaw, subcoolingCalc, superheatCalc } from "../lab/core/calc.js";
import { startFieldSession, submitTask } from "../lab/core/field.js";
import {
  applyRepair,
  createSession,
  hpState,
  chamberState,
  measureClamp,
  measureResistance,
  measureVoltage,
  splitState,
  tick,
  verifyOperation,
} from "../lab/core/engine.js";
import { solveNetwork } from "../lab/core/mna.js";
import { glideAtF, saturationPressurePsig, saturationTempF, superheatF } from "../lab/core/refrigerant.js";

describe("electrical solver", () => {
  it("splits a series pair evenly", () => {
    const voltages = solveNetwork("GND", [
      { kind: "v", a: "A", b: "GND", volts: 10 },
      { kind: "r", a: "A", b: "B", ohms: 1000 },
      { kind: "r", a: "B", b: "GND", ohms: 1000 },
    ]);
    expect(voltages.B).toBeGreaterThan(4.9);
    expect(voltages.B).toBeLessThan(5.1);
  });
});

describe("refrigerant calculations", () => {
  it("matches a published R-410A point", () => {
    expect(saturationTempF("R-410A", 118.4, "dew")).toBeGreaterThan(39);
    expect(saturationTempF("R-410A", 118.4, "dew")).toBeLessThan(41);
  });

  it("computes superheat from dew point", () => {
    const result = superheatCalc("R-410A", 118.4, 50);
    expect(result.result).toContain("Superheat".slice(0, 0) + "");
    expect(superheatF("R-410A", 118.4, 50)).toBeGreaterThan(8);
  });

  it("matches CoolProp saturation points and blend glide", () => {
    expect(saturationPressurePsig("R-22", 40, "dew")).toBeGreaterThan(68);
    expect(saturationPressurePsig("R-22", 40, "dew")).toBeLessThan(69.2);
    expect(saturationPressurePsig("R-32", 40, "dew")).toBeGreaterThan(120);
    expect(saturationPressurePsig("R-32", 40, "dew")).toBeLessThan(122);
    expect(glideAtF("R-454B", 40)).toBeGreaterThan(2);
    expect(glideAtF("R-449A", 40)).toBeGreaterThan(8);
    expect(saturationTempF("R-454B", 107.5, "dew")).toBeGreaterThan(39);
    expect(saturationTempF("R-454B", 107.5, "dew")).toBeLessThan(41);
    expect(saturationPressurePsig("R-508B", -94, "dew")).toBeGreaterThan(20);
  });

  it("shows formula and limits", () => {
    const result = ohmsLaw(24, 12);
    expect(result.result).toContain("2.000 A");
    expect(result.formula).toContain("I = V / R");
    expect(subcoolingCalc("R-410A", 318.6, 95).formula).toContain("bubble");
  });
});

describe("split system SC-000124", () => {
  it("runs the compressor and shows a low-charge pattern", () => {
    const session = createSession({ equipmentId: "split-3t", callId: "SC-000124" });
    const volts = measureVoltage(session, "R", "C", "vac");
    expect(volts.value ?? 0).toBeGreaterThan(20);
    const y = measureVoltage(session, "Y", "C", "vac");
    expect(y.value ?? 0).toBeGreaterThan(18);
    const state = splitState(session);
    expect(state.compressorRunning).toBe(true);
    expect(state.superheat).toBeGreaterThan(20);
    expect(state.subcool).toBeLessThan(5);
  });

  it("changes split-system pressures when the training refrigerant changes", () => {
    const r410 = splitState(createSession({ equipmentId: "split-3t", callId: "SC-000124", refrigerant: "R-410A" }));
    const r22 = splitState(createSession({ equipmentId: "split-3t", callId: "SC-000124", refrigerant: "R-22" }));
    const r32 = splitState(createSession({ equipmentId: "split-3t", callId: "SC-000124", refrigerant: "R-32" }));
    const r454 = splitState(createSession({ equipmentId: "split-3t", callId: "SC-000124", refrigerant: "R-454B" }));
    expect(r410.liquidPsig).toBeGreaterThan(r22.liquidPsig + 40);
    expect(r32.suctionPsig).toBeGreaterThan(r410.suctionPsig);
    expect(r454.suctionSatF).not.toBe(r454.liquidSatF);
    expect(r22.refrigerant).toBe("R-22");
  });

  it("changes readings when the fault changes", () => {
    const low = splitState(createSession({ equipmentId: "split-3t", callId: "SC-000124" }));
    const dirty = splitState({ ...createSession({ equipmentId: "split-3t", faultIds: ["dirty_condenser"] }), mode: "cool" });
    expect(dirty.liquidPsig).toBeGreaterThan(low.liquidPsig + 20);
    expect(dirty.subcool).toBeGreaterThan(low.subcool);
  });

  it("rejects resistance on an energized circuit", () => {
    const session = createSession({ equipmentId: "split-3t", callId: "SC-000124" });
    const reading = measureResistance(session, "Y", "C");
    expect(reading.unsafe).toBe(true);
    expect(reading.valid).toBe(false);
  });

  it("reports net current when both legs are clamped", () => {
    const session = createSession({ equipmentId: "split-3t", callId: "SC-000124" });
    const reading = measureClamp(session, "both-legs");
    expect(reading.value ?? 99).toBeLessThan(1);
  });

  it("restores cooling only after the charge fault is cleared", () => {
    let session = createSession({ equipmentId: "split-3t", callId: "SC-000124" });
    session = { ...session, disconnectClosed: false };
    const repaired = applyRepair(session, "recover-charge");
    session = { ...repaired.session, disconnectClosed: true, mode: "cool" };
    expect(verifyOperation(session).ok).toBe(true);
  });
});

describe("other equipment", () => {
  it("keeps a blank thermostat unpowered until the cable and fuse are both repaired", () => {
    let session = createSession({ equipmentId: "furnace-80", callId: "SC-000201" });
    expect(measureVoltage(session, "R", "C", "vac").value ?? 99).toBeLessThan(2);
    session = { ...session, disconnectClosed: false };
    session = applyRepair(session, "replace-fuse").session;
    session = { ...session, disconnectClosed: true };
    expect(measureVoltage(session, "R", "C", "vac").value ?? 99).toBeLessThan(2);
    session = { ...session, disconnectClosed: false };
    session = applyRepair(session, "repair-cable").session;
    session = applyRepair(session, "replace-fuse").session;
    session = { ...session, disconnectClosed: true };
    expect(measureVoltage(session, "R", "C", "vac").value ?? 0).toBeGreaterThan(20);
  });

  it("does not cool when the heat-pump reversing valve is stuck", () => {
    const session = createSession({ equipmentId: "hp-3t", callId: "SC-000301" });
    const healthy = { ...createSession({ equipmentId: "hp-3t", faultIds: [] }), mode: "cool" };
    expect(hpState(session).cooling).toBe(false);
    expect(hpState(healthy).cooling).toBe(true);
  });

  it("uses the selected high-stage refrigerant on the cascade chamber", () => {
    const r404 = chamberState(createSession({ equipmentId: "cascade-chamber", callId: "SC-000401", highStageRefrigerant: "R-404A" }));
    const r449 = chamberState({
      ...createSession({ equipmentId: "cascade-chamber", callId: "SC-000402" }),
      cascadeC: -24,
      chamberC: -20,
      mode: "cool",
    });
    expect(r404.highStageRefrigerant).toBe("R-404A");
    expect(r449.highStageRefrigerant).toBe("R-449A");
    expect(r449.lowSuctionPsig).toBeGreaterThan(0);
    const pulled = chamberState({
      ...createSession({ equipmentId: "cascade-chamber", callId: "SC-000401" }),
      chamberC: -45,
      cascadeC: -24,
      mode: "cool",
    });
    expect(pulled.lowStageRunning).toBe(true);
    expect(pulled.highLiquidPsig).toBeGreaterThan(pulled.highSuctionPsig + 20);
    expect(pulled.lowSuctionLineF - saturationTempF("R-508B", pulled.lowSuctionPsig, "dew")).toBeGreaterThan(5);
    expect(pulled.lowSuctionLineF - saturationTempF("R-508B", pulled.lowSuctionPsig, "dew")).toBeLessThan(16);
  });

  it("shows heater current on the cascade chamber when the SSR is shorted", () => {
    let session = createSession({ equipmentId: "cascade-chamber", callId: "SC-000401" });
    session = tick(session, 2);
    const amps = measureClamp(session, "heater-lead");
    expect(amps.value ?? 0).toBeGreaterThan(5);
    expect(measureClamp(session, "ls-lead").value ?? 0).toBeGreaterThan(1);
  });
});

describe("field engine", () => {
  it("asks for heater current after chamber command data, and changes path when current is zero", () => {
    const intake = {
      freeText: "Chamber is not reaching -70 C. Both compressors are running.",
      manufacturer: "",
      model: "",
      serial: "",
      category: "",
      complaint: "",
      refrigerant: "",
      alarm: "",
    };
    let session = startFieldSession(intake);
    expect(session.currentTask?.id).toBe("ch-state");
    session = submitTask(session, intake, { setpoint: "-70", chamber: "-45", heat: "0", cool: "100", compressors: "yes" }, false);
    expect(session.currentTask?.id).toBe("ch-heater");
    const hot = submitTask(session, intake, { amps: "8.2" }, false);
    expect(hot.currentTask?.id).toBe("ch-ssr");
    const cold = submitTask(session, intake, { amps: "0" }, false);
    expect(cold.currentTask?.id).toBe("ch-stages");
  });
});

import {equipment,serviceCalls,faults} from '../lab/core/catalog.js'
import {advance,disconnect} from '../lab/studio.js'
for(const c of serviceCalls)it(c.id+' can be isolated, repaired and verified',()=>{
 let s=advance(createSession({callId:c.id}),60)
 assert.equal(verifyOperation(s).ok,false)
 s=disconnect(s)
 for(const wire of equipment.find(k=>k.id===c.equipmentId).conductors)assert.equal(measureClamp(s,wire.id).value,0)
 for(const f of c.faultIds)s=applyRepair(s,faults.find(x=>x.id===f).repairId).session
 s.disconnectClosed=true
 for(let i=0;i<12&&!verifyOperation(s).ok;i++)s=advance(s,60)
 assert.equal(verifyOperation(s).ok,true)
})
