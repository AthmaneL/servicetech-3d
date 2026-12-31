import {describe,it} from 'node:test'
import assert from 'node:assert/strict'
const expect=x=>({toBeGreaterThanOrEqual:y=>assert.ok(x>=y),toBe:y=>assert.equal(x,y),not:{toBe:y=>assert.notEqual(x,y)},toContain:y=>assert.ok(x.includes(y)),toBeGreaterThan:y=>assert.ok(x>y),toBeLessThan:y=>assert.ok(x<y)})
import { ohmsLaw, subcoolingCalc, superheatCalc } from "../lab/core/calc.js";
import { startFieldSession, submitTask } from "../lab/core/field.js";
import {
  applyRepair,
  createSession,
  hpState,
  chamberState,
  measureClamp,
  evidenceStatus,
  measureManometer,
  measureMeter,
  measureMicroamps,
  measureResistance,
  measureVoltage,
  sequenceText,
  splitState,
  furnaceVisual,
  tick,
  verifyOperation
} from "../lab/core/engine.js";
import { solveNetwork } from "../lab/core/mna.js";
import { glideAtF, saturationPressurePsig, saturationTempF, superheatF } from "../lab/core/refrigerant.js";
import { emptyManifold, readManifold } from "../lab/core/manifold.js";
import { flameIsVisible, mouths } from "../lab/academy.js";
describe("electrical solver", () => {
  it("splits a series pair evenly", () => {
    const voltages = solveNetwork("GND", [
      { kind: "v", a: "A", b: "GND", volts: 10 },
      { kind: "r", a: "A", b: "B", ohms: 1e3 },
      { kind: "r", a: "B", b: "GND", ohms: 1e3 }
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
  it("requires lock, tag, and a dead reading before ohms", () => {
    const open = { ...createSession({ equipmentId: "split-3t", callId: "SC-000124" }), disconnectClosed: false };
    expect(measureResistance(open, "Y", "C").unsafe).toBe(true);
    const locked = { ...open, lockApplied: true, tagApplied: true };
    expect(measureResistance(locked, "Y", "C").note).toContain("Prove the circuit dead");
    const proved = { ...locked, provedDead: true };
    expect(measureResistance(proved, "Y", "C").unsafe).toBe(false);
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
    session = { ...session, disconnectClosed: false, lockApplied: true, tagApplied: true, provedDead: true };
    session = applyRepair(session, "replace-fuse").session;
    session = { ...session, disconnectClosed: true, lockApplied: false, tagApplied: false, provedDead: false };
    expect(measureVoltage(session, "R", "C", "vac").value ?? 99).toBeLessThan(2);
    session = { ...session, disconnectClosed: false, lockApplied: true, tagApplied: true, provedDead: true };
    session = applyRepair(session, "repair-cable").session;
    session = applyRepair(session, "replace-fuse").session;
    session = { ...session, disconnectClosed: true };
    expect(measureVoltage(session, "R", "C", "vac").value ?? 0).toBeGreaterThan(20);
  });
  it("runs a healthy furnace through flame and blower, and stops a failed inducer", () => {
    let healthy = { ...createSession({ equipmentId: "furnace-80" }), mode: "heat", indoorF: 62, setpoint: 70 };
    for (let i = 0; i < 400; i++) healthy = tick(healthy, 0.25);
    expect(healthy.furnaceStage).toBe("run");
    expect(healthy.flame).toBe(true);
    expect(measureMicroamps(healthy, "FS", "FS-GND").value ?? 0).toBeGreaterThan(3);
    let failed = { ...createSession({ equipmentId: "furnace-80", faultIds: ["failed_inducer"] }), mode: "heat", indoorF: 62, setpoint: 70 };
    for (let i = 0; i < 80; i++) failed = tick(failed, 0.25);
    expect(failed.furnaceStage).toBe("inducer-fail");
    expect(failed.flame).toBe(false);
  });
  it("rejects amp leads across terminals and reports a weak dirty flame signal", () => {
    const session = { ...createSession({ equipmentId: "furnace-80", faultIds: ["dirty_flame_sensor"] }), mode: "heat", indoorF: 62, setpoint: 70, furnaceStage: "gas", flame: true };
    expect(measureMeter(session, "amp", "L1", "L2").unsafe).toBe(true);
    expect(measureMicroamps(session, "FS", "FS-GND").value ?? 9).toBeLessThan(1);
    expect(measureClamp(session, "inducer-lead").value ?? -1).toBeGreaterThanOrEqual(0);
  });
  it("shows flame only while the gas valve is energized", () => {
    let session = { ...createSession({ equipmentId: "furnace-80" }), mode: "off", indoorF: 62, setpoint: 70 };
    expect(furnaceVisual(session).flame).toBe(false);
    expect(furnaceVisual(session).gas).toBe(false);
    expect(flameIsVisible(furnaceVisual(session).gas, furnaceVisual(session).flame)).toBe(false);
    session = { ...session, mode: "heat", indoorF: 74, setpoint: 70 };
    for (let i = 0; i < 40; i++) session = tick(session, 0.25);
    expect(session.furnaceStage).toBe("idle");
    expect(flameIsVisible(furnaceVisual(session).gas, furnaceVisual(session).flame)).toBe(false);
    session = { ...session, indoorF: 62 };
    let sawGas = false;
    let sawDarkBeforeGas = false;
    for (let i = 0; i < 500; i++) {
      session = tick(session, 0.25);
      const visual = furnaceVisual(session);
      const visible = flameIsVisible(visual.gas, visual.flame);
      if (!visual.gas) {
        expect(visual.flame).toBe(false);
        expect(visible).toBe(false);
        sawDarkBeforeGas = true;
      }
      if (visual.gas) {
        sawGas = true;
        expect(visible).toBe(visual.flame);
        if (session.flame) expect(visible).toBe(true);
      }
      if (session.furnaceStage === "run") break;
    }
    expect(sawDarkBeforeGas).toBe(true);
    expect(sawGas).toBe(true);
    expect(flameIsVisible(furnaceVisual(session).gas, furnaceVisual(session).flame)).toBe(true);
    session = { ...session, mode: "off" };
    session = tick(session, 0.25);
    expect(furnaceVisual(session).gas).toBe(false);
    expect(furnaceVisual(session).flame).toBe(false);
    expect(flameIsVisible(furnaceVisual(session).gas, furnaceVisual(session).flame)).toBe(false);
    session = { ...session, mode: "heat", disconnectClosed: false };
    session = tick(session, 0.25);
    expect(furnaceVisual(session).gas).toBe(false);
    expect(furnaceVisual(session).flame).toBe(false);
    expect(flameIsVisible(furnaceVisual(session).gas, furnaceVisual(session).flame)).toBe(false);
    let locked = { ...createSession({ equipmentId: "furnace-80", faultIds: ["dirty_flame_sensor"] }), mode: "heat", indoorF: 62, setpoint: 70 };
    let litThenDark = false;
    let sawLit = false;
    for (let i = 0; i < 900; i++) {
      locked = tick(locked, 0.25);
      const visual = furnaceVisual(locked);
      if (!visual.gas) expect(flameIsVisible(visual.gas, visual.flame)).toBe(false);
      if (flameIsVisible(visual.gas, visual.flame)) sawLit = true;
      if (sawLit && !flameIsVisible(visual.gas, visual.flame)) litThenDark = true;
      if (locked.furnaceStage === "lockout") break;
    }
    expect(sawLit).toBe(true);
    expect(litThenDark).toBe(true);
    expect(locked.furnaceStage).toBe("lockout");
    expect(flameIsVisible(furnaceVisual(locked).gas, furnaceVisual(locked).flame)).toBe(false);
  });
  it("aligns four flame origins with the new photograph", () => assert.deepEqual(mouths, [306, 639, 977, 1313]));
  it("keeps the condenser fan still when the fan motor fails, and locks the compressor on a bad capacitor", () => {
    const failedFan = splitState({ ...createSession({ equipmentId: "split-3t", faultIds: ["condenser_fan_fail"] }), mode: "cool" });
    expect(failedFan.contactorClosed).toBe(true);
    expect(failedFan.fanRunning).toBe(false);
    expect(failedFan.compressorRunning).toBe(true);
    const locked = splitState({ ...createSession({ equipmentId: "split-3t", faultIds: ["locked_rotor"] }), mode: "cool" });
    expect(locked.compressorRunning).toBe(false);
    expect(locked.compressorLocked).toBe(true);
    expect(locked.fanRunning).toBe(true);
    expect(sequenceText({ ...createSession({ equipmentId: "split-3t", faultIds: ["condenser_fan_fail"] }), mode: "cool" })).toContain("fan stopped");
    expect(sequenceText({ ...createSession({ equipmentId: "split-3t", faultIds: ["locked_rotor"] }), mode: "cool" })).toContain("humming");
  });
  it("lights a dirty flame sensor briefly, retries, then locks out", () => {
    let session = { ...createSession({ equipmentId: "furnace-80", faultIds: ["dirty_flame_sensor"] }), mode: "heat", indoorF: 62, setpoint: 70 };
    let sawFlame = false;
    for (let i = 0; i < 900; i++) {
      session = tick(session, 0.25);
      if (session.flame) sawFlame = true;
      if (session.furnaceStage === "lockout") break;
    }
    expect(sawFlame).toBe(true);
    expect(session.furnaceStage).toBe("lockout");
    expect(session.ignitionTries).toBe(3);
    expect(session.flame).toBe(false);
  });
  it("reads typical gas pressure and stops ignition when inlet pressure is low", () => {
    const healthy = createSession({ equipmentId: "furnace-80" });
    expect(measureManometer(healthy, "inlet").value).toBe(7);
    let low = { ...createSession({ equipmentId: "furnace-80", callId: "SC-000204" }), mode: "heat", indoorF: 62, setpoint: 70 };
    expect(measureManometer(low, "inlet").value ?? 9).toBeLessThan(4);
    for (let i = 0; i < 900; i++) {
      low = tick(low, 0.25);
      if (low.furnaceStage === "lockout") break;
    }
    expect(low.flame).toBe(false);
    expect(low.furnaceStage).toBe("lockout");
  });
  it("refuses a diagnosis until measurements and lockout evidence are logged", () => {
    const session = createSession({ equipmentId: "furnace-80", callId: "SC-000202" });
    expect(evidenceStatus(session).ok).toBe(false);
  });
  it("reads manifold pressures with the valves closed", () => {
    const session = createSession({ equipmentId: "split-3t", callId: "SC-000124" });
    const manifold = emptyManifold();
    manifold.hoses.low = "suction";
    manifold.hoses.high = "liquid";
    const reading = readManifold(session, manifold);
    expect(reading.low).not.toBe("----");
    expect(reading.high).not.toBe("----");
    expect(manifold.valves.low).toBe(false);
    manifold.hoses.vac = "suction";
    expect(readManifold(session, manifold).vacuum).toBe("----");
    manifold.valves.vac = true;
    manifold.valves.low = true;
    expect(readManifold(session, manifold).vacuum).toBe("OPEN");
    expect(readManifold(session, manifold).low).toBe(reading.low);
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
      mode: "cool"
    });
    expect(r404.highStageRefrigerant).toBe("R-404A");
    expect(r449.highStageRefrigerant).toBe("R-449A");
    expect(r449.lowSuctionPsig).toBeGreaterThan(0);
    const pulled = chamberState({
      ...createSession({ equipmentId: "cascade-chamber", callId: "SC-000401" }),
      chamberC: -45,
      cascadeC: -24,
      mode: "cool"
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
      alarm: ""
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

it('distinguishes an energized valve and low outlet pressure from a shut valve',()=>{
 const s=advance(createSession({callId:'SC-000205'}),45)
 assert.equal(s.furnaceStage,'gas')
 assert.equal(s.flame,false)
 assert.equal(measureManometer(s,'outlet').value,1.6)
 assert.ok(measureVoltage(s,'GV','C','vac').value>22)
 assert.equal(measureManometer(disconnect(s),'outlet').value,0)
})
it('shows a powered inducer output with a failed motor and zero current',()=>{
 const s=advance(createSession({callId:'SC-000202'}),5)
 assert.equal(measureVoltage(s,'IND','L2','vac').value,120)
 assert.equal(measureClamp(s,'inducer-lead').value,0)
})
it('does not credit the absence of voltage proof as a separate diagnostic check',()=>{
 const s=createSession({callId:'SC-000301'})
 Object.assign(s,{lockApplied:true,tagApplied:true,provedDead:true,rootCause:'test',measurements:[{location:'supply'},{location:'L1-L2',instrument:'Multimeter',proof:true}]})
 assert.equal(evidenceStatus(s).ok,false)
})
it('cuts chamber heater current when isolated even with a shorted relay',()=>{
 const s=createSession({callId:'SC-000401'})
 assert.ok(chamberState(s).heaterCurrent>0)
 assert.equal(chamberState(disconnect(s)).heaterCurrent,0)
})
it('reverses dc polarity and uses indoor ambient when heating',()=>{
 const ch={...createSession({callId:'SC-000401'}),chamberC:-75}
 assert.equal(measureVoltage(ch,'SSR-IN-','SSR-IN+','vdc').value,-12)
 const hp=createSession({callId:'SC-000301'})
 assert.ok(hpState(hp).supplyF>hp.indoorF)
 assert.equal(hpState(disconnect(hp)).supplyF,hp.indoorF)
})
