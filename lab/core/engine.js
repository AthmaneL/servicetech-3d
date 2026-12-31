import { faults, getCall, getEquipment } from "./catalog.js";
import { solveNetwork, voltageBetween } from "./mna.js";
import {
  saturationPressurePsig,
  saturationTempF,
  subcoolingF,
  superheatF,
  cToF,
  clampSatTempF,
  CASCADE_HIGH_STAGE,
  RESIDENTIAL_REFRIGERANTS
} from "./refrigerant.js";
export const FURNACE_TIMING = {
  call: 1.2,
  inducerProve: 6,
  prepurge: 15,
  igniter: 17,
  trial: 4,
  heatDelay: 30,
  postpurge: 10,
  blowerOffDelay: 45,
  retryPause: 8,
  lockoutTries: 3
};
const INDUCER_STAGES = ["inducer", "prepurge", "igniter", "gas", "heat-delay", "run", "shutdown", "retry"];
const PRESSURE_PROVED_STAGES = ["prepurge", "igniter", "gas", "heat-delay", "run", "shutdown", "retry"];
const BLOWER_STAGES = ["run", "shutdown", "fan-delay"];
const OPEN = 1e9;
const CLOSED = 0.05;
export function createSession(options) {
  const call = options.callId ? getCall(options.callId) : void 0;
  const equipmentId = call?.equipmentId ?? options.equipmentId;
  const equipment = getEquipment(equipmentId);
  if (!equipment) throw new Error("Unknown equipment");
  const faultIds = call?.faultIds ?? options.faultIds ?? [];
  const chamber = equipment.kind === "cascade";
  const requested = options.refrigerant ?? call?.refrigerant;
  const refrigerant = chamber ? "R-508B" : requested && RESIDENTIAL_REFRIGERANTS.includes(requested) ? requested : "R-410A";
  const highStage = options.highStageRefrigerant ?? call?.highStageRefrigerant ?? "R-404A";
  return {
    equipmentId,
    kind: equipment.kind,
    callId: call?.id ?? null,
    faultIds,
    cleared: [],
    timeSec: 0,
    speed: 1,
    paused: false,
    disconnectClosed: true,
    lockApplied: false,
    tagApplied: false,
    provedDead: false,
    capacitorDischarged: false,
    panelsRemoved: [],
    mode: call?.mode === "heat" ? "heat" : call?.mode === "chamber" ? "cool" : call ? "cool" : "off",
    setpoint: chamber ? call?.setpointF ?? -70 : call?.setpointF ?? (equipment.kind === "furnace" ? 70 : 72),
    indoorF: chamber ? 74 : call?.indoorF ?? (equipment.kind === "furnace" ? 64 : 75),
    outdoorF: call?.outdoorF ?? 95,
    chamberC: chamber ? call?.indoorF ?? 23 : 23,
    coilF: 40,
    cascadeC: chamber && (call?.indoorF ?? 23) < 0 ? -24 : 20,
    furnaceStage: "idle",
    furnaceTimer: 0,
    flame: false,
    ignitionTries: 0,
    defrost: false,
    defrostTimer: 0,
    ice: equipment.kind === "heatpump" && (call?.mode === "heat" || faultIds.includes("defrost_sensor")) ? 0.4 : 0,
    measurements: [],
    actions: [],
    unsafe: [],
    replaced: [],
    rootCause: null,
    verified: false,
    hintsUsed: 0,
    refrigerant,
    highStageRefrigerant: CASCADE_HIGH_STAGE.includes(highStage) ? highStage : "R-404A"
  };
}
function satPsig(id, tempF, side) {
  return saturationPressurePsig(id, clampSatTempF(id, tempF), side);
}
export function activeFaults(session) {
  return session.faultIds.filter((id) => !session.cleared.includes(id));
}
function has(session, id) {
  return activeFaults(session).includes(id);
}
export function tick(session, dt) {
  if (session.paused) return session;
  const step = dt * session.speed;
  const next = { ...session, timeSec: session.timeSec + step };
  if (next.kind === "furnace") advanceFurnace(next, step);
  if (next.kind === "heatpump") advanceHeatPump(next, step);
  if (next.kind === "cascade") advanceChamber(next, step);
  if (next.kind === "split") advanceSplit(next, step);
  return next;
}
function advanceSplit(session, dt) {
  const state = splitState(session);
  const target = state.cooling ? Math.max(session.setpoint, session.indoorF - state.capacityF) : session.indoorF + 0.15;
  const rate = state.cooling ? 0.015 : 4e-3;
  session.indoorF += (target - session.indoorF) * Math.min(1, rate * dt);
  if (state.cooling && state.suctionSatF < 32 && has(session, "restricted_filter")) {
    session.coilF -= 0.4 * dt;
  } else {
    session.coilF += (state.suctionSatF - session.coilF) * Math.min(1, 0.2 * dt);
  }
}
function advanceFurnace(session, dt) {
  const powered = furnaceControlVolts(session) > 18;
  const calling = session.mode === "heat" && session.indoorF < session.setpoint - 0.4 && powered && session.disconnectClosed;
  const stage = session.furnaceStage;
  if (!session.disconnectClosed) {
    session.furnaceStage = "idle";
    session.furnaceTimer = 0;
    session.flame = false;
    session.ignitionTries = 0;
    return;
  }
  if (stage === "lockout") {
    session.flame = false;
    return;
  }
  if (!calling) {
    if (stage === "run" || stage === "heat-delay" || stage === "gas") {
      session.furnaceStage = "shutdown";
      session.furnaceTimer = 0;
      session.flame = false;
    } else if (stage === "shutdown") {
      session.furnaceTimer += dt;
      session.flame = false;
      if (session.furnaceTimer > FURNACE_TIMING.postpurge) {
        session.furnaceStage = "fan-delay";
        session.furnaceTimer = 0;
      }
    } else if (stage === "fan-delay") {
      session.furnaceTimer += dt;
      session.flame = false;
      if (session.furnaceTimer > FURNACE_TIMING.blowerOffDelay) {
        session.furnaceStage = "idle";
        session.furnaceTimer = 0;
      }
    } else if (stage !== "idle" && stage !== "lockout") {
      session.furnaceStage = "idle";
      session.furnaceTimer = 0;
      session.flame = false;
    }
    if (!session.flame) session.indoorF -= 0.01 * dt;
    return;
  }
  if (stage === "shutdown" || stage === "fan-delay") {
    session.furnaceStage = "call";
    session.furnaceTimer = 0;
    session.flame = false;
    return;
  }
  session.furnaceTimer += dt;
  if (stage === "idle") {
    session.furnaceStage = "call";
    session.furnaceTimer = 0;
  } else if (stage === "call" && session.furnaceTimer > FURNACE_TIMING.call) {
    session.furnaceStage = "inducer";
    session.furnaceTimer = 0;
  } else if (stage === "inducer" && session.furnaceTimer > FURNACE_TIMING.inducerProve) {
    if (has(session, "failed_inducer")) session.furnaceStage = "inducer-fail";
    else if (has(session, "pressure_switch_open")) session.furnaceStage = "draft-fail";
    else session.furnaceStage = "prepurge";
    session.furnaceTimer = 0;
  } else if (stage === "prepurge" && session.furnaceTimer > FURNACE_TIMING.prepurge) {
    session.furnaceStage = has(session, "open_igniter") ? "igniter-fail" : "igniter";
    session.furnaceTimer = 0;
  } else if (stage === "igniter" && session.furnaceTimer > FURNACE_TIMING.igniter) {
    session.furnaceStage = "gas";
    session.furnaceTimer = 0;
  } else if (stage === "gas" && session.furnaceTimer > FURNACE_TIMING.trial) {
    if (has(session, "dirty_flame_sensor") || gasPressureFault(session)) {
      session.ignitionTries += 1;
      session.flame = false;
      session.furnaceStage = session.ignitionTries >= FURNACE_TIMING.lockoutTries ? "lockout" : "retry";
    } else {
      session.furnaceStage = "heat-delay";
      session.flame = true;
      session.ignitionTries = 0;
    }
    session.furnaceTimer = 0;
  } else if (stage === "retry" && session.furnaceTimer > FURNACE_TIMING.retryPause) {
    session.furnaceStage = "igniter";
    session.furnaceTimer = 0;
  } else if (stage === "heat-delay" && session.furnaceTimer > FURNACE_TIMING.heatDelay) {
    session.furnaceStage = "run";
    session.furnaceTimer = 0;
  } else if (stage === "run") {
    session.indoorF += 0.03 * dt;
    session.flame = true;
  } else if (stage === "gas" && session.furnaceTimer > 1.2 && !gasPressureFault(session)) {
    session.flame = true;
  }
  if (stage === "gas" && has(session, "dirty_flame_sensor") && session.furnaceTimer > 2.6) {
    session.flame = false;
  }
  if (["inducer-fail", "draft-fail", "igniter-fail", "flame-fail", "retry", "lockout"].includes(session.furnaceStage)) {
    session.flame = false;
  }
}
function gasPressureFault(session) {
  return has(session, "low_inlet_pressure") || has(session, "low_outlet_pressure");
}
export function furnaceVisual(session) {
  const stage = session.furnaceStage;
  const inducer = INDUCER_STAGES.includes(stage) && !(stage === "inducer" && has(session, "failed_inducer"));
  const pressureClosed = PRESSURE_PROVED_STAGES.includes(stage) && !has(session, "pressure_switch_open") && !has(session, "failed_inducer");
  const igniterOn = (stage === "igniter" || stage === "gas") && !has(session, "open_igniter");
  const igniterHeat = !igniterOn ? 0 : stage === "gas" ? 1 : Math.min(1, session.furnaceTimer / FURNACE_TIMING.igniter);
  return {
    stage,
    call: stage !== "idle",
    inducer,
    pressureClosed,
    igniter: igniterOn,
    igniterHeat,
    gas: stage === "gas" || stage === "heat-delay" || stage === "run",
    flame: (stage === "gas" || stage === "heat-delay" || stage === "run") && !gasPressureFault(session) && session.flame,
    blower: BLOWER_STAGES.includes(stage),
    failedAt: stage.endsWith("-fail") ? stage : null
  };
}
export function gasPressures(session) {
  const inlet = has(session, "low_inlet_pressure") ? 3.1 : 7;
  const outletTarget = has(session, "low_outlet_pressure") ? 1.6 : 3.5;
  const visual = furnaceVisual(session);
  const outlet = visual.gas ? Math.min(outletTarget, inlet) : 0;
  let draft = 0;
  if (visual.inducer) draft = has(session, "failed_inducer") ? 0.04 : has(session, "pressure_switch_open") ? 0.18 : 0.82;
  return {
    inlet,
    outlet,
    draft,
    inletLabel: "Typical training inlet, 7.0 in. WC on natural gas. Not a manufacturer specification.",
    outletLabel: "Typical training outlet, 3.5 in. WC on natural gas. Not a manufacturer specification."
  };
}
export function measureManometer(session, tap) {
  if (session.kind !== "furnace") {
    return { display: "----", value: null, unit: "in. WC", note: "The manometer is used on the furnace gas valve and draft circuit.", unsafe: false, valid: false };
  }
  if (!tap) {
    return { display: "----", value: null, unit: "in. WC", note: "Connect a hose to the inlet tap, the outlet tap, or the pressure-switch hose.", unsafe: false, valid: false };
  }
  const pressures = gasPressures(session);
  if (tap === "inlet") {
    return {
      display: pressures.inlet.toFixed(1),
      value: pressures.inlet,
      unit: "in. WC",
      note: has(session, "low_inlet_pressure") ? "Inlet pressure is below the typical 7.0 in. WC training value." : pressures.inletLabel,
      unsafe: false,
      valid: true
    };
  }
  if (tap === "outlet") {
    const firing = furnaceVisual(session).gas;
    return {
      display: pressures.outlet.toFixed(1),
      value: pressures.outlet,
      unit: "in. WC",
      note: !firing ? "Outlet pressure reads near zero while the gas valve is closed." : has(session, "low_outlet_pressure") ? "Outlet pressure is below the typical 3.5 in. WC training value." : pressures.outletLabel,
      unsafe: false,
      valid: true
    };
  }
  return {
    display: pressures.draft.toFixed(2),
    value: pressures.draft,
    unit: "in. WC",
    note: "Draft differential at the pressure-switch hose. This is a training value, not a verified switch setpoint.",
    unsafe: false,
    valid: true
  };
}
function advanceHeatPump(session, dt) {
  const state = hpState(session);
  if (session.mode === "heat" && state.compressorRunning && !session.defrost) {
    session.ice = Math.min(1, session.ice + (session.outdoorF < 35 ? 0.01 : 2e-3) * dt);
    if (!has(session, "defrost_sensor") && session.ice > 0.75) {
      session.defrost = true;
      session.defrostTimer = 0;
    }
  }
  if (session.defrost) {
    session.defrostTimer += dt;
    session.ice = Math.max(0, session.ice - 0.08 * dt);
    const terminate = !has(session, "stuck_defrost") && (session.ice < 0.15 || session.defrostTimer > 18);
    if (terminate) {
      session.defrost = false;
      session.defrostTimer = 0;
    }
  }
  if (state.cooling) session.indoorF -= 0.02 * state.capacity * dt;
  else if (state.heating) session.indoorF += 0.02 * state.capacity * dt;
}
function advanceChamber(session, dt) {
  const state = chamberState(session);
  const coolingPower = state.lowStageRunning ? state.capacity : state.highStageRunning ? 0.25 : 0;
  const heatPower = state.heaterCurrent > 0.4 ? 0.55 : session.chamberC > session.setpoint + 0.4 ? 0 : 0;
  const pull = coolingPower * 1.8 - heatPower * 2.2;
  if (session.mode !== "off" && session.disconnectClosed) {
    session.chamberC -= pull * dt * 0.15;
    if (!state.lowStageRunning && session.chamberC < -20) {
      session.chamberC += 0.04 * dt;
    }
    session.chamberC = Math.max(-75, Math.min(40, session.chamberC));
  }
  session.cascadeC += ((state.highStageRunning ? -28 : 18) - session.cascadeC) * Math.min(1, 0.08 * dt);
  if (has(session, "cascade_hx_fouled") || has(session, "high_stage_capacity")) {
    session.cascadeC = Math.max(session.cascadeC, -8);
  }
}
export function splitState(session) {
  const volts = splitVoltages(session);
  const coil = Math.abs((volts.YCOIL ?? 0) - (volts.C ?? 0));
  const contactorClosed = coil > 18 && !has(session, "contactor_coil_open");
  const line = session.disconnectClosed ? 240 : 0;
  const compressorVolts = contactorClosed ? line : 0;
  const capOk = !has(session, "failed_cap");
  const rotorLocked = has(session, "locked_rotor");
  const compressorRunning = compressorVolts > 180 && capOk && !rotorLocked && session.mode === "cool";
  const compressorLocked = compressorVolts > 180 && (!capOk || rotorLocked);
  const fanRunning = contactorClosed && !has(session, "condenser_fan_fail");
  const blowerRunning = session.disconnectClosed && session.mode === "cool" && Math.abs((volts.R ?? 0) - (volts.C ?? 0)) > 18;
  let suctionF = 42;
  let condF = session.outdoorF + 18;
  let superheat = 10;
  let subcool = 10;
  let capacityF = 16;
  if (has(session, "low_charge")) {
    suctionF = 34;
    condF = session.outdoorF + 8;
    superheat = 28;
    subcool = 2;
    capacityF = 6;
  } else if (has(session, "dirty_condenser")) {
    suctionF = 46;
    condF = session.outdoorF + 32;
    superheat = 12;
    subcool = 14;
    capacityF = 8;
  } else if (has(session, "restricted_filter")) {
    suctionF = 30;
    condF = session.outdoorF + 14;
    superheat = 6;
    subcool = 9;
    capacityF = 7;
  } else if (has(session, "txv_underfeed")) {
    suctionF = 32;
    condF = session.outdoorF + 16;
    superheat = 26;
    subcool = 18;
    capacityF = 7;
  } else if (has(session, "condenser_fan_fail")) {
    suctionF = 50;
    condF = session.outdoorF + 45;
    superheat = 14;
    subcool = 6;
    capacityF = 4;
  }
  if (!compressorRunning) {
    suctionF = session.outdoorF;
    condF = session.outdoorF;
    capacityF = 0;
  }
  const refrigerant = session.refrigerant;
  const suctionPsig = compressorRunning ? satPsig(refrigerant, suctionF, "dew") : satPsig(refrigerant, session.outdoorF, "dew");
  const liquidPsig = compressorRunning ? satPsig(refrigerant, condF, "bubble") : satPsig(refrigerant, session.outdoorF, "bubble");
  const suctionLineF = compressorRunning ? suctionF + superheat : session.outdoorF;
  const liquidLineF = compressorRunning ? condF - subcool : session.outdoorF;
  const supplyF = compressorRunning ? session.indoorF - capacityF : session.indoorF;
  return {
    volts,
    cooling: compressorRunning && blowerRunning,
    compressorRunning,
    compressorLocked,
    fanRunning,
    blowerRunning,
    contactorClosed,
    refrigerant,
    suctionPsig,
    liquidPsig,
    suctionLineF,
    liquidLineF,
    suctionSatF: saturationTempF(refrigerant, suctionPsig, "dew"),
    liquidSatF: saturationTempF(refrigerant, liquidPsig, "bubble"),
    superheat: compressorRunning ? superheatF(refrigerant, suctionPsig, suctionLineF) : 0,
    subcool: compressorRunning ? subcoolingF(refrigerant, liquidPsig, liquidLineF) : 0,
    supplyF,
    returnF: session.indoorF,
    capacityF,
    compressorAmps: compressorLocked ? 48 : compressorRunning ? 12.4 + (session.outdoorF - 95) * 0.05 : 0,
    fanAmps: fanRunning ? 1.3 : 0,
    capUf: has(session, "failed_cap") ? 8 : 45
  };
}
function splitVoltages(session) {
  const elements = [];
  const line = session.disconnectClosed ? 240 : 0;
  elements.push({ kind: "v", a: "L1", b: "L2", volts: line });
  const coilOn = session.mode === "cool" && !has(session, "open_y") && session.disconnectClosed;
  const contactsClosed = coilOn && !has(session, "contactor_coil_open");
  elements.push({ kind: "r", a: "L1", b: "T1", ohms: contactsClosed ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "L2", b: "T2", ohms: contactsClosed ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "T1", b: "T2", ohms: 2.4 });
  elements.push({ kind: "r", a: "T1", b: "L2", ohms: 1e7 });
  elements.push({ kind: "r", a: "T2", b: "L2", ohms: 1e7 });
  const control = line > 0 ? 24 : 0;
  elements.push({ kind: "v", a: "RSRC", b: "C", volts: control });
  elements.push({ kind: "r", a: "RSRC", b: "R", ohms: CLOSED });
  const yClosed = session.mode === "cool" && !has(session, "open_y");
  elements.push({ kind: "r", a: "R", b: "Y", ohms: yClosed ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "Y", b: "YCOIL", ohms: CLOSED });
  elements.push({ kind: "r", a: "Y", b: "A1", ohms: CLOSED });
  elements.push({ kind: "r", a: "A2", b: "C", ohms: CLOSED });
  elements.push({ kind: "r", a: "YCOIL", b: "A1", ohms: CLOSED });
  elements.push({ kind: "r", a: "A1", b: "A2", ohms: has(session, "contactor_coil_open") ? OPEN : 18 });
  elements.push({ kind: "r", a: "YCOIL", b: "C", ohms: has(session, "contactor_coil_open") ? OPEN : 18 });
  elements.push({ kind: "r", a: "R", b: "G", ohms: session.mode === "cool" ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "G", b: "C", ohms: 20 });
  elements.push({ kind: "r", a: "C", b: "L2", ohms: CLOSED });
  return solveNetwork("L2", elements);
}
function furnaceControlVolts(session) {
  const v = furnaceVoltages(session);
  return Math.abs((v.R ?? 0) - (v.C ?? 0));
}
function furnaceVoltages(session) {
  const elements = [];
  const line = session.disconnectClosed ? 120 : 0;
  elements.push({ kind: "v", a: "L1", b: "L2", volts: line });
  const secondary = line > 0 && !has(session, "failed_transformer") ? 24 : 0;
  elements.push({ kind: "v", a: "SEC", b: "C", volts: secondary });
  const fuseOk = !has(session, "open_fuse") && !has(session, "shorted_tstat_cable");
  elements.push({ kind: "r", a: "SEC", b: "FUSE-IN", ohms: CLOSED });
  elements.push({ kind: "r", a: "FUSE-IN", b: "FUSE-OUT", ohms: fuseOk ? 0.2 : OPEN });
  elements.push({ kind: "r", a: "FUSE-OUT", b: "R", ohms: CLOSED });
  elements.push({ kind: "r", a: "R", b: "W", ohms: session.mode === "heat" ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "W", b: "C", ohms: 30 });
  elements.push({ kind: "r", a: "C", b: "L2", ohms: CLOSED });
  const visual = furnaceVisual(session);
  // Switched 120 V outputs are referenced to neutral. Control outputs use C.
  const command = session.furnaceStage;
  for (const [a,enabled] of [["IND",command==="inducer" || visual.inducer],["IGN",command==="igniter" || command==="gas" || command==="igniter-fail"]]) {
    elements.push({kind:"v",a,b:"L2",volts:enabled?line:0});
  }
  for (const [a,enabled] of [["GV",visual.gas],["PS",visual.pressureClosed],["G",false],["Y",false]]) {
    elements.push({kind:"v",a,b:"C",volts:enabled?secondary:0});
  }
  return solveNetwork("L2", elements);
}
export function hpState(session) {
  const coolingCall = session.mode === "cool";
  const heatingCall = session.mode === "heat";
  const oVolts = (coolingCall || session.defrost) && session.disconnectClosed ? 24 : 0;
  const stuckHeat = has(session, "rv_stuck");
  const valveCooling = oVolts > 0 && !stuckHeat;
  const running = session.disconnectClosed && (coolingCall || heatingCall);
  const fan = running && !session.defrost && !has(session, "hp_fan_fail");
  let capacity = 1;
  if (has(session, "hp_low_charge")) capacity = 0.35;
  if (has(session, "hp_fan_fail")) capacity = 0.25;
  if (session.ice > 0.7) capacity *= 0.45;
  if (session.defrost) capacity = 0.15;
  if (stuckHeat && coolingCall) capacity = 0.1;
  const suctionF = has(session, "hp_low_charge") ? 32 : valveCooling ? 42 : 28;
  const headF = (valveCooling ? session.outdoorF : session.indoorF) + (has(session, "hp_fan_fail") ? 40 : 18);
  const refrigerant = session.refrigerant;
  const superheat = has(session, "hp_low_charge") ? 24 : 10;
  const subcool = has(session, "hp_low_charge") ? 3 : 10;
  return {
    oVolts,
    valveCooling,
    compressorRunning: running,
    fanRunning: fan,
    cooling: running && valveCooling && coolingCall,
    heating: running && heatingCall && !session.defrost && !valveCooling,
    capacity,
    refrigerant,
    suctionPsig: running ? satPsig(refrigerant, suctionF, "dew") : satPsig(refrigerant, session.outdoorF, "dew"),
    liquidPsig: running ? satPsig(refrigerant, headF, "bubble") : satPsig(refrigerant, session.outdoorF, "bubble"),
    suctionLineF: running ? suctionF + superheat : session.outdoorF,
    liquidLineF: running ? headF - subcool : session.outdoorF,
    compressorAmps: running ? 11.5 : 0,
    supplyF: !running ? session.indoorF : valveCooling || session.defrost ? session.indoorF - 16 * capacity : session.indoorF + 18 * capacity
  };
}
export function chamberState(session) {
  const on = session.disconnectClosed && session.mode !== "off";
  const needCool = on && session.chamberC > session.setpoint + 0.3;
  const highStageRunning = needCool && !has(session, "high_stage_capacity") ? true : needCool;
  const highStageOk = highStageRunning && !has(session, "high_stage_capacity");
  const cascadeReady = session.cascadeC < -10 && !has(session, "cascade_hx_fouled");
  const lowStageRunning = highStageOk && cascadeReady && needCool && session.chamberC < 0;
  const lowStageEffective = lowStageRunning && !has(session, "low_stage_undercharge");
  const heatDemand = on && session.chamberC < session.setpoint - 0.4 ? 100 : 0;
  const ssrInput = heatDemand > 0 ? 12 : 0;
  const heaterCurrent = !on || has(session, "heater_open") ? 0 : has(session, "ssr_shorted") ? 8.2 : heatDemand > 0 ? 8.2 : 0;
  let capacity = 1;
  if (has(session, "low_stage_undercharge")) capacity = 0.25;
  if (has(session, "cascade_hx_fouled")) capacity = 0.3;
  if (has(session, "high_stage_capacity")) capacity = 0.2;
  if (has(session, "ssr_shorted")) capacity = 0.35;
  const lowSatC = lowStageRunning ? session.chamberC - (has(session, "low_stage_undercharge") ? 18 : 8) : null;
  const lowSuperheat = has(session, "low_stage_undercharge") ? 28 : 10;
  const highCondensingF = session.outdoorF + (has(session, "high_stage_capacity") ? 8 : 22);
  const highSuperheat = has(session, "high_stage_capacity") ? 22 : 10;
  const highSubcool = has(session, "high_stage_capacity") ? 3 : 8;
  return {
    highStageRunning: highStageOk || needCool && has(session, "high_stage_capacity"),
    lowStageRunning,
    lowStageEffective,
    heatDemand,
    coolDemand: needCool ? 100 : 0,
    ssrInput,
    heaterCurrent,
    capacity: lowStageEffective ? capacity : 0.15,
    highStageRefrigerant: session.highStageRefrigerant,
    highSuctionPsig: highStageOk ? satPsig(session.highStageRefrigerant, cToF(session.cascadeC), "dew") : satPsig(session.highStageRefrigerant, session.outdoorF, "dew"),
    highLiquidPsig: highStageOk ? satPsig(session.highStageRefrigerant, highCondensingF, "bubble") : satPsig(session.highStageRefrigerant, session.outdoorF, "bubble"),
    lowSuctionPsig: lowSatC === null ? satPsig("R-508B", 20, "dew") : satPsig("R-508B", cToF(lowSatC), "dew"),
    lowSuctionLineF: lowSatC === null ? session.outdoorF : cToF(lowSatC) + lowSuperheat,
    highSuctionLineF: highStageOk ? cToF(session.cascadeC) + highSuperheat : session.outdoorF,
    highLiquidLineF: highStageOk ? highCondensingF - highSubcool : session.outdoorF,
    highAmps: highStageRunning ? 6.5 : 0,
    lowAmps: lowStageRunning ? 5.8 : 0
  };
}
export function measureVoltage(session, red, black, mode) {
  const voltages = voltagesFor(session);
  const delta = voltageBetween(voltages, red, black);
  if (delta === null) {
    return { display: "----", value: null, unit: "V", note: "One probe is not on a known terminal.", unsafe: false, valid: false };
  }
  const magnitude = Math.abs(delta);
  if (session.kind === "cascade" && mode === "vdc" && (red.startsWith("SSR") || black.startsWith("SSR"))) {
    const state = chamberState(session);
    const value = red === "SSR-IN+" ? state.ssrInput : -state.ssrInput;
    return { display: value.toFixed(1), value, unit: "VDC", note: "SSR control input. This is a training terminal label, not a verified chamber wiring assignment.", unsafe: false, valid: true };
  }
  if (mode === "vdc" && magnitude > 5) {
    return { display: magnitude.toFixed(1), value: magnitude, unit: "VDC", note: "DC mode on an AC circuit. The meter is in the wrong mode for this source.", unsafe: false, valid: false };
  }
  return {
    display: magnitude.toFixed(1),
    value: magnitude,
    unit: mode === "vac" ? "VAC" : "VDC",
    note: "Reading comes from the simulated circuit state.",
    unsafe: false,
    valid: true
  };
}
function isolationBlock(session, unit, test) {
  if (session.disconnectClosed) {
    return {
      display: "UNSAFE",
      value: null,
      unit,
      note: `${test} is not valid on an energized circuit. Open the disconnect, apply the lock and tag, and prove the circuit dead first.`,
      unsafe: true,
      valid: false
    };
  }
  if (!session.lockApplied || !session.tagApplied) {
    return {
      display: "UNSAFE",
      value: null,
      unit,
      note: "Apply the lock and tag to the open disconnect before this test.",
      unsafe: true,
      valid: false
    };
  }
  if (!session.provedDead) {
    return {
      display: "UNSAFE",
      value: null,
      unit,
      note: "Prove the circuit dead with the meter on VAC before this test.",
      unsafe: true,
      valid: false
    };
  }
  return null;
}
export function recordProveDead(session, mode, red, black, reading) {
  if (session.disconnectClosed || !session.lockApplied || !session.tagApplied) return session;
  if (mode !== "vac" || !reading.valid || reading.value === null || reading.value > 3) return session;
  const pair = [red, black].sort().join("|");
  if (pair !== "L1|L2") return session;
  if (session.provedDead) return session;
  return { ...session, provedDead: true, actions: [...session.actions, "Proved dead at L1-L2"] };
}
export function measureResistance(session, red, black) {
  const blocked = isolationBlock(session, "\u03A9", "Resistance and continuity");
  if (blocked) return blocked;
  const ohms = resistanceBetween(session, red, black);
  if (ohms === null) return { display: "OL", value: null, unit: "\u03A9", note: "Resistance is not modeled for this pair.", unsafe: false, valid: false };
  if (ohms > 1e7) return { display: "OL", value: null, unit: "\u03A9", note: "Open circuit.", unsafe: false, valid: true };
  return { display: ohms < 1e3 ? ohms.toFixed(1) : `${(ohms / 1e3).toFixed(2)}k`, value: ohms, unit: "\u03A9", note: "Measured with the circuit isolated.", unsafe: false, valid: true };
}
export function measureCapacitance(session, red, black) {
  const blocked = isolationBlock(session, "\xB5F", "Capacitance");
  if (blocked) return blocked;
  if (!session.capacitorDischarged) {
    return { display: "UNSAFE", value: null, unit: "\xB5F", note: "Discharge the capacitor and verify it is discharged before measuring capacitance.", unsafe: true, valid: false };
  }
  const pair = [red, black].sort().join("|");
  if (session.kind === "split" && (pair === "CAP-C|HERM" || pair === "COMP-R|HERM")) {
    const uf = has(session, "failed_cap") ? 8 : 45;
    return { display: uf.toFixed(1), value: uf, unit: "\xB5F", note: "Compressor section of the training capacitor. Rating marked on the simulated part: 45/5 \xB5F.", unsafe: false, valid: true };
  }
  if (session.kind === "split" && pair === "CAP-C|FAN") {
    return { display: "5.0", value: 5, unit: "\xB5F", note: "Fan section of the training capacitor.", unsafe: false, valid: true };
  }
  if (session.kind === "heatpump" && pair === "CAP-C|HERM") {
    return { display: "40.0", value: 40, unit: "\xB5F", note: "Heat-pump run capacitor used by this training profile.", unsafe: false, valid: true };
  }
  return { display: "OL", value: null, unit: "\xB5F", note: "Probes are not across a capacitor section.", unsafe: false, valid: false };
}
export function measureMicroamps(session, red, black) {
  const pair = [red, black].sort().join("|");
  if (session.kind !== "furnace" || pair !== "FS|FS-GND") {
    const volts = measureVoltage(session, red, black, "vac");
    if ((volts.value ?? 0) > 5) {
      return {
        display: "UNSAFE",
        value: null,
        unit: "\xB5A",
        note: "Microamps is a series flame-signal test. Putting that input across a voltage source can damage the meter.",
        unsafe: true,
        valid: false
      };
    }
    return { display: "0.0", value: 0, unit: "\xB5A", note: "No flame-signal path between these points.", unsafe: false, valid: false };
  }
  if (!session.disconnectClosed) {
    return { display: "0.0", value: 0, unit: "\xB5A", note: "The furnace is not powered, so there is no flame signal.", unsafe: false, valid: true };
  }
  if (session.flame && !has(session, "dirty_flame_sensor")) {
    return { display: "4.6", value: 4.6, unit: "\xB5A", note: "Flame signal on this training furnace. This is a simulation value, not a manufacturer minimum.", unsafe: false, valid: true };
  }
  if (session.flame && has(session, "dirty_flame_sensor")) {
    return {
      display: "0.7",
      value: 0.7,
      unit: "\xB5A",
      note: "Flame is lit, but the signal is weak. This training sequence does not prove flame at this level.",
      unsafe: false,
      valid: true
    };
  }
  if (session.furnaceStage === "gas" || session.furnaceStage === "retry" || session.furnaceStage === "lockout" || session.furnaceStage === "flame-fail") {
    return { display: "0.0", value: 0, unit: "\xB5A", note: "No proved flame signal.", unsafe: false, valid: true };
  }
  return { display: "0.0", value: 0, unit: "\xB5A", note: "Flame is not established.", unsafe: false, valid: true };
}
export function measureMeter(session, mode, red, black) {
  if (!red || !black) {
    return { display: "----", value: null, unit: "", note: "Place both probes on terminals.", unsafe: false, valid: false };
  }
  if (mode === "ohm" || mode === "cont") {
    const reading = measureResistance(session, red, black);
    if (mode === "cont" && reading.valid && (reading.value ?? Infinity) < 30) {
      return { ...reading, display: "SHORT", unit: "\u03A9", beep: true, note: "Continuity. The meter beeps below the training threshold." };
    }
    if (mode === "cont" && reading.valid) return { ...reading, display: "OPEN", beep: false };
    return reading;
  }
  if (mode === "cap") return measureCapacitance(session, red, black);
  if (mode === "ua") return measureMicroamps(session, red, black);
  if (mode === "amp") {
    return {
      display: "UNSAFE",
      value: null,
      unit: "A",
      note: "The amp jack is a series input. Use the clamp around one conductor. Do not place meter leads across a voltage source on amps.",
      unsafe: true,
      valid: false
    };
  }
  return measureVoltage(session, red, black, mode);
}
export function measureClamp(session, conductor) {
  if (!session.disconnectClosed) return amp(0, "Station isolated.");
  if (conductor === "both-legs") {
    return { display: "0.2", value: 0.2, unit: "A", note: "Clamping both line legs measures net current, not load current.", unsafe: false, valid: true };
  }
  if (session.kind === "split") {
    const state = splitState(session);
    if (conductor === "comp-common") return amp(state.compressorAmps, state.compressorLocked ? "Locked-rotor current. The compressor is not running." : "Compressor current.");
    if (conductor === "fan-lead") return amp(state.fanAmps, "Condenser fan current.");
  }
  if (session.kind === "furnace") {
    if (conductor === "inducer-lead") {
      const on = furnaceVisual(session).inducer;
      return amp(on ? 1.1 : 0, "Inducer current.");
    }
    if (conductor === "blower-lead") return amp(furnaceVisual(session).blower ? 4.2 : 0, "Blower current.");
  }
  if (session.kind === "heatpump") {
    const state = hpState(session);
    if (conductor === "comp-common") return amp(state.compressorAmps, "Compressor current.");
    if (conductor === "fan-lead") return amp(state.fanRunning ? 1.2 : 0, "Outdoor fan current.");
  }
  if (session.kind === "cascade") {
    const state = chamberState(session);
    if (conductor === "heater-lead") return amp(state.heaterCurrent, state.heaterCurrent > 0 && state.heatDemand === 0 ? "Heater current is present while the controller heat output is off." : "Heater current.");
    if (conductor === "hs-lead") return amp(state.highAmps, "High-stage compressor current.");
    if (conductor === "ls-lead") return amp(state.lowAmps, "Low-stage compressor current.");
  }
  return { display: "0.0", value: 0, unit: "A", note: "No current on that conductor in the present state.", unsafe: false, valid: true };
}
export function measureGauge(session, side) {
  if (session.kind === "split") {
    const state = splitState(session);
    const psig = side === "suction" ? state.suctionPsig : state.liquidPsig;
    const refrigerant = session.refrigerant;
    return { psig, satF: saturationTempF(refrigerant, psig, side === "suction" ? "dew" : "bubble"), refrigerant };
  }
  if (session.kind === "heatpump") {
    const state = hpState(session);
    const psig = side === "suction" ? state.suctionPsig : state.liquidPsig;
    const refrigerant = session.refrigerant;
    return { psig, satF: saturationTempF(refrigerant, psig, side === "suction" ? "dew" : "bubble"), refrigerant };
  }
  if (session.kind === "cascade") {
    const state = chamberState(session);
    if (side === "suction") {
      return { psig: state.lowSuctionPsig, satF: saturationTempF("R-508B", state.lowSuctionPsig, "dew"), refrigerant: "R-508B" };
    }
    const refrigerant = session.highStageRefrigerant;
    return { psig: state.highLiquidPsig, satF: saturationTempF(refrigerant, state.highLiquidPsig, "bubble"), refrigerant };
  }
  return null;
}
export function measureTemp(session, point) {
  const map = temperatures(session);
  const value = map[point];
  if (value === void 0) return { display: "----", value: null, unit: "\xB0F", note: "Unknown temperature point.", unsafe: false, valid: false };
  return { display: value.toFixed(1), value, unit: "\xB0F", note: "Temperature from the simulated equipment state.", unsafe: false, valid: true };
}
export function temperatures(session) {
  if (session.kind === "split") {
    const state2 = splitState(session);
    return {
      return: state2.returnF,
      supply: state2.supplyF,
      suctionLine: state2.suctionLineF,
      liquidLine: state2.liquidLineF,
      outdoor: session.outdoorF,
      indoor: session.indoorF,
      coil: session.coilF
    };
  }
  if (session.kind === "furnace") {
    return {
      return: session.indoorF,
      supply: session.flame && (session.furnaceStage === "run" || session.furnaceStage === "heat-delay") ? session.indoorF + 45 : session.indoorF,
      indoor: session.indoorF,
      outdoor: session.outdoorF
    };
  }
  if (session.kind === "heatpump") {
    const state2 = hpState(session);
    return {
      return: session.indoorF,
      supply: state2.supplyF,
      suctionLine: state2.suctionLineF,
      liquidLine: state2.liquidLineF,
      outdoor: session.outdoorF,
      indoor: session.indoorF,
      coil: session.outdoorF - session.ice * 20
    };
  }
  const state = chamberState(session);
  return {
    chamber: cToF(session.chamberC),
    cascade: cToF(session.cascadeC),
    setpoint: cToF(session.setpoint),
    heater: state.heaterCurrent > 0.4 ? cToF(session.chamberC + 8) : cToF(session.chamberC),
    lowSuctionLine: state.lowSuctionLineF,
    highSuctionLine: state.highSuctionLineF,
    highLiquidLine: state.highLiquidLineF
  };
}
export function applyRepair(session, repairId) {
  const fault = faults.find((item) => item.repairId === repairId && item.equipmentId === session.equipmentId);
  if (!fault) return { session, message: "That repair is not defined for this equipment." };
  if (fault.requiresPowerOff && session.disconnectClosed) {
    return {
      session: { ...session, unsafe: [...session.unsafe, `Attempted ${fault.repairLabel} with power on`] },
      message: "Open the disconnect and verify absence of voltage before this repair."
    };
  }
  if (fault.requiresPowerOff && (!session.lockApplied || !session.tagApplied || !session.provedDead)) {
    return {
      session: { ...session, unsafe: [...session.unsafe, `Attempted ${fault.repairLabel} before lockout was complete`] },
      message: "Open the disconnect, apply the lock and tag, and prove the circuit dead before this repair."
    };
  }
  if (repairId === "replace-fuse" && has(session, "shorted_tstat_cable")) {
    const cleared = session.cleared.filter(id=>id!=="open_fuse");
    return {
      session: {
        ...session,
        cleared,
        faultIds: session.faultIds.includes("open_fuse") ? session.faultIds : [...session.faultIds, "open_fuse"],
        replaced: [...session.replaced, repairId],
        actions: [...session.actions, "Replaced fuse while the cable short remained"]
      },
      message: "The fuse is replaced, but the cable short is still present. Restoring power will open the fuse again."
    };
  }
  if (!session.faultIds.includes(fault.id) || session.cleared.includes(fault.id)) {
    return {
      session: { ...session, replaced: [...session.replaced, repairId], actions: [...session.actions, `Unnecessary repair: ${fault.repairLabel}`] },
      message: "That component was not the failed part. The equipment state did not need this replacement."
    };
  }
  return {
    session: {
      ...session,
      cleared: [...session.cleared, fault.id],
      replaced: [...session.replaced, repairId],
      actions: [...session.actions, fault.repairLabel],
      capacitorDischarged: repairId === "replace-capacitor" ? true : session.capacitorDischarged
    },
    message: `${fault.repairLabel}. Restore power and verify operation.`
  };
}
export function verifyOperation(session) {
  if (!session.disconnectClosed) return {ok:false,detail:"Restore power before verification."};
  if (activeFaults(session).length > 0) {
    return { ok: false, detail: "A fault is still active. Verification failed and the call stays open." };
  }
  if (session.kind === "split") {
    const state2 = splitState(session);
    const ok2 = state2.compressorRunning && state2.fanRunning && state2.supplyF < session.indoorF - 12;
    return { ok: ok2, detail: ok2 ? "Compressor and fan are running and supply air is cooler than return air." : "Cooling operation is not yet verified." };
  }
  if (session.kind === "furnace") {
    const ok2 = session.flame && session.furnaceStage === "run";
    return { ok: ok2, detail: ok2 ? "Flame is proven and the blower is in the heating run stage." : "The heating sequence has not completed." };
  }
  if (session.kind === "heatpump") {
    const state2 = hpState(session);
    const ok2 = session.mode === "cool" ? state2.cooling : state2.heating && !session.defrost;
    return { ok: ok2, detail: ok2 ? "The heat pump is operating in the commanded mode." : "Commanded heat-pump operation is not verified." };
  }
  const state = chamberState(session);
  const ok = Math.abs(session.chamberC - session.setpoint) <= 2 && state.heaterCurrent < 0.5;
  return { ok, detail: ok ? "Chamber reached the setpoint band and heater current is off with no heat demand." : "Pull-down or heater verification is not complete." };
}
export function evidenceStatus(session) {
  const missing = [];
  const logged = session.measurements.filter((item) => item.value !== "UNSAFE" && !item.proof);
  if (new Set(logged.map(item=>item.location)).size < 2) missing.push("Log at least two valid measurements.");
  if (!session.rootCause) missing.push("Select the root cause after measuring.");
  const gasFault = session.faultIds.some((id) => id === "low_inlet_pressure" || id === "low_outlet_pressure");
  if (gasFault && !logged.some((item) => item.instrument === "Manometer")) {
    missing.push("Log a manometer reading at the gas valve.");
  }
  const electrical = session.faultIds.some((id) => {
    const fault = faults.find((item) => item.id === id);
    return fault?.requiresPowerOff;
  });
  if (electrical && !logged.some((item) => item.instrument === "Multimeter" || item.instrument === "Clamp meter")) {
    missing.push("Log a meter or clamp reading that supports the diagnosis.");
  }
  if (electrical && !(session.lockApplied && session.tagApplied && session.provedDead)) {
    missing.push("Complete lockout: open the disconnect, apply the lock and tag, and prove dead.");
  }
  return { ok: missing.length === 0, missing };
}
export function scoreSession(session) {
  const faultsCleared = session.faultIds.every((id) => session.cleared.includes(id));
  const rootMatch = session.faultIds.length === 1 ? faults.find((fault) => fault.id === session.faultIds[0])?.rootCause === session.rootCause : session.rootCause !== null && session.faultIds.some((id) => faults.find((fault) => fault.id === id)?.rootCause === session.rootCause || session.rootCause?.includes("cable"));
  const unnecessary = session.actions.filter((action) => action.startsWith("Unnecessary")).length;
  const diagnostic = rootMatch && faultsCleared ? 30 : rootMatch ? 18 : 6;
  const lotoGap = !session.isolationLogged && session.faultIds.some((id) => faults.find((fault) => fault.id === id)?.requiresPowerOff) && !(session.lockApplied && session.tagApplied && session.provedDead);
  const safety = Math.max(0, 25 - session.unsafe.length * 8 - (lotoGap ? 8 : 0));
  const logic = Math.min(20, 8 + Math.min(12, new Set(session.measurements.map(m=>m.location)).size * 4));
  const repair = faultsCleared ? Math.max(0, 10 - unnecessary * 4) : 2;
  const verification = session.verified ? 10 : 0;
  const efficiency = session.measurements.length > 18 ? 2 : 5;
  const total = diagnostic + safety + logic + repair + verification + efficiency;
  return {
    total,
    categories: {
      diagnosticAccuracy: diagnostic,
      safetyCompliance: safety,
      logicalTroubleshooting: logic,
      repairQuality: repair,
      postRepairVerification: verification,
      efficiency
    },
    rootOk: rootMatch
  };
}
function voltagesFor(session) {
  if (session.kind === "split") return splitVoltages(session);
  if (session.kind === "furnace") return furnaceVoltages(session);
  if (session.kind === "heatpump") {
    const elements = [
      { kind: "v", a: "L1", b: "L2", volts: session.disconnectClosed ? 240 : 0 },
      { kind: "v", a: "R", b: "C", volts: session.disconnectClosed ? 24 : 0 },
      { kind: "r", a: "R", b: "Y", ohms: session.mode === "off" ? OPEN : CLOSED },
      { kind: "r", a: "Y", b: "C", ohms: 18 },
      { kind: "r", a: "R", b: "O", ohms: session.mode === "cool" || session.defrost ? CLOSED : OPEN },
      { kind: "r", a: "O", b: "RV", ohms: CLOSED },
      { kind: "r", a: "RV", b: "C", ohms: 40 },
      { kind: "r", a: "C", b: "L2", ohms: CLOSED }
    ];
    return solveNetwork("L2", elements);
  }
  return solveNetwork("L2", [
    { kind: "v", a: "L1", b: "L2", volts: session.disconnectClosed ? 230 : 0 },
    { kind: "v", a: "SSR-IN+", b: "SSR-IN-", volts: chamberState(session).ssrInput }
  ]);
}
function resistanceBetween(session, red, black) {
  const pair = [red, black].sort().join("|");
  if (session.kind === "furnace" && pair === "FUSE-IN|FUSE-OUT") return has(session, "open_fuse") || has(session, "shorted_tstat_cable") ? OPEN : 0.2;
  if (session.kind === "furnace" && pair === "IGN|L2") return has(session, "open_igniter") ? OPEN : 45;
  if (session.kind === "split" && pair === "A1|A2") return has(session, "contactor_coil_open") ? OPEN : 18;
  if (session.kind === "split" && (pair === "COMP-C|COMP-R" || pair === "COMP-C|COMP-S")) return 1.8;
  if (session.kind === "furnace" && pair === "IND|L2") return has(session, "failed_inducer") ? OPEN : 25;
  if (session.kind === "cascade" && pair === "HTR|L2") return has(session, "heater_open") ? OPEN : 12;
  return null;
}
function amp(value, note) {
  return { display: value.toFixed(1), value, unit: "A", note, unsafe: false, valid: true };
}
export function sequenceText(session) {
  if (session.kind === "furnace") {
    const labels = {
      idle: "Idle. No heat call, or the control circuit is unpowered.",
      call: "Thermostat heat call received.",
      inducer: "Inducer commanded. Waiting for the pressure switch to prove draft.",
      "inducer-fail": "Inducer did not start. Sequence stopped.",
      prepurge: "Draft proved. Pre-purge.",
      "draft-fail": "Pressure switch did not prove draft. Sequence stopped.",
      igniter: "Hot-surface igniter warming.",
      "igniter-fail": "Igniter did not heat. Sequence stopped before the gas valve.",
      gas: "Gas valve open. Trial for ignition.",
      "flame-fail": "Flame was not proved. Gas valve closed.",
      retry: gasPressureFault(session) ? `Flame was not proved. Gas pressure did not support ignition. Retry ${session.ignitionTries} of ${FURNACE_TIMING.lockoutTries}.` : `Flame was not proved. Burners dropped out. Retry ${session.ignitionTries} of ${FURNACE_TIMING.lockoutTries}.`,
      "heat-delay": "Flame proved. Blower delay.",
      run: "Blower running. Furnace heating.",
      shutdown: "Heat call ended. Gas off. Inducer post-purge.",
      "fan-delay": "Inducer stopped. Blower off-delay.",
      lockout: "Lockout after three failed ignition tries. Open the disconnect to reset this training control."
    };
    return labels[session.furnaceStage] ?? session.furnaceStage;
  }
  if (session.kind === "heatpump") {
    if (session.defrost) return "Defrost: reversing valve in cooling, outdoor fan off, auxiliary heat available.";
    if (session.mode === "cool") return hpState(session).cooling ? "Cooling: compressor and outdoor fan running, reversing valve in cooling." : "Cooling call is not producing cooling airflow.";
    if (session.mode === "heat") return hpState(session).heating ? "Heating: compressor running, reversing valve in heating." : "Heating call is not producing heat.";
    return "Heat pump off.";
  }
  if (session.kind === "cascade") {
    const state2 = chamberState(session);
    return `Chamber ${session.chamberC.toFixed(1)}\xB0C, setpoint ${session.setpoint}\xB0C. High stage ${state2.highStageRunning ? "running" : "off"}. Low stage ${state2.lowStageRunning ? "running" : "off"}. Heat output ${state2.heatDemand}%. Cool output ${state2.coolDemand}%.`;
  }
  const state = splitState(session);
  if (state.compressorLocked) return "Contactor closed, compressor humming and not starting.";
  if (state.cooling && !state.fanRunning) return "Cooling: compressor running, condenser fan stopped.";
  if (state.cooling) return "Cooling: blower, condenser fan, and compressor running.";
  if (session.mode === "cool") return "Cooling call present, outdoor unit not fully running.";
  return "System idle.";
}
