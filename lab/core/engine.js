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
const OPEN = 1e9;
const CLOSED = 0.05;
function createSession(options) {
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
    capacitorDischarged: false,
    panelsRemoved: [],
    mode: call?.mode === "heat" ? "heat" : call?.mode === "chamber" ? "cool" : call ? "cool" : "off",
    setpoint: chamber ? call?.setpointF ?? -70 : call?.setpointF ?? 72,
    indoorF: chamber ? 74 : call?.indoorF ?? 75,
    outdoorF: call?.outdoorF ?? 95,
    chamberC: chamber ? call?.indoorF ?? 23 : 23,
    coilF: 40,
    cascadeC: chamber && (call?.indoorF ?? 23) < 0 ? -24 : 20,
    furnaceStage: "idle",
    furnaceTimer: 0,
    flame: false,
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
function activeFaults(session) {
  return session.faultIds.filter((id) => !session.cleared.includes(id));
}
function has(session, id) {
  return activeFaults(session).includes(id);
}
function tick(session, dt) {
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
  const target = state.cooling ? session.indoorF - state.capacityF : session.indoorF + 0.15;
  const rate = state.cooling ? 0.015 : 4e-3;
  session.indoorF += (target - session.indoorF) * Math.min(1, rate * dt);
  if (state.cooling && state.suctionSatF < 32 && has(session, "restricted_filter")) {
    session.coilF -= 0.4 * dt;
  } else {
    session.coilF += (state.suctionSatF - session.coilF) * Math.min(1, 0.2 * dt);
  }
}
function advanceFurnace(session, dt) {
  if (!session.disconnectClosed) {
    session.furnaceStage = "idle";
    session.furnaceTimer = 0;
    session.flame = false;
    return;
  }
  const powered = furnaceControlVolts(session) > 18;
  const calling = session.mode === "heat" && session.indoorF < session.setpoint - 0.4 && powered && session.disconnectClosed;
  if (!calling) {
    if (session.furnaceStage !== "idle" && session.furnaceStage !== "lockout") {
      session.furnaceStage = "idle";
      session.furnaceTimer = 0;
      session.flame = false;
    }
    if (!session.flame) session.indoorF -= 0.01 * dt;
    return;
  }
  session.furnaceTimer += dt;
  const stage = session.furnaceStage;
  if (stage === "idle") {
    session.furnaceStage = "call";
    session.furnaceTimer = 0;
  } else if (stage === "call" && session.furnaceTimer > 1) {
    session.furnaceStage = has(session, "failed_inducer") ? "inducer-fail" : "inducer";
    session.furnaceTimer = 0;
  } else if (stage === "inducer" && session.furnaceTimer > 3) {
    session.furnaceStage = has(session, "pressure_switch_open") ? "draft-fail" : "prepurge";
    session.furnaceTimer = 0;
  } else if (stage === "prepurge" && session.furnaceTimer > 4) {
    session.furnaceStage = has(session, "open_igniter") ? "igniter-fail" : "igniter";
    session.furnaceTimer = 0;
  } else if (stage === "igniter" && session.furnaceTimer > 4) {
    session.furnaceStage = "gas";
    session.furnaceTimer = 0;
  } else if (stage === "gas" && session.furnaceTimer > 2) {
    if (has(session, "dirty_flame_sensor")) {
      session.furnaceStage = "flame-fail";
      session.flame = false;
    } else {
      session.furnaceStage = "heat-delay";
      session.flame = true;
    }
    session.furnaceTimer = 0;
  } else if (stage === "heat-delay" && session.furnaceTimer > 5) {
    session.furnaceStage = "run";
    session.furnaceTimer = 0;
  } else if (stage === "run") {
    session.indoorF += 0.03 * dt;
    session.flame = true;
  }
  if (["inducer-fail", "draft-fail", "igniter-fail", "flame-fail"].includes(session.furnaceStage)) {
    session.flame = false;
  }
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
function splitState(session) {
  const volts = splitVoltages(session);
  const coil = Math.abs((volts.YCOIL ?? 0) - (volts.C ?? 0));
  const contactorClosed = coil > 18 && !has(session, "contactor_coil_open");
  const line = session.disconnectClosed ? 240 : 0;
  const compressorVolts = contactorClosed ? line : 0;
  const capOk = !has(session, "failed_cap");
  const compressorRunning = compressorVolts > 180 && capOk && session.mode === "cool";
  const compressorLocked = compressorVolts > 180 && !capOk;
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
  elements.push({ kind: "r", a: "L1", b: "T1", ohms: session.disconnectClosed ? CLOSED : OPEN });
  const control = line > 0 ? 24 : 0;
  elements.push({ kind: "v", a: "RSRC", b: "C", volts: control });
  elements.push({ kind: "r", a: "RSRC", b: "R", ohms: CLOSED });
  const yClosed = session.mode === "cool" && !has(session, "open_y");
  elements.push({ kind: "r", a: "R", b: "Y", ohms: yClosed ? CLOSED : OPEN });
  elements.push({ kind: "r", a: "Y", b: "YCOIL", ohms: CLOSED });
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
  const stage = session.furnaceStage;
  elements.push({ kind: "r", a: "R", b: "IND", ohms: ["inducer", "prepurge", "igniter", "gas", "heat-delay", "run"].includes(stage) ? 25 : OPEN });
  elements.push({ kind: "r", a: "IND", b: "C", ohms: CLOSED });
  elements.push({ kind: "r", a: "R", b: "IGN", ohms: stage === "igniter" || stage === "gas" ? 40 : OPEN });
  elements.push({ kind: "r", a: "IGN", b: "C", ohms: has(session, "open_igniter") ? OPEN : CLOSED });
  elements.push({ kind: "r", a: "R", b: "GV", ohms: stage === "gas" || stage === "heat-delay" || stage === "run" ? 20 : OPEN });
  elements.push({ kind: "r", a: "GV", b: "C", ohms: CLOSED });
  return solveNetwork("L2", elements);
}
function hpState(session) {
  const coolingCall = session.mode === "cool";
  const heatingCall = session.mode === "heat";
  const oVolts = coolingCall && session.disconnectClosed ? 24 : 0;
  const stuckHeat = has(session, "rv_stuck");
  const valveCooling = coolingCall && !stuckHeat && !session.defrost;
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
function chamberState(session) {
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
function measureVoltage(session, red, black, mode) {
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
function measureResistance(session, red, black) {
  if (session.disconnectClosed) {
    return {
      display: "UNSAFE",
      value: null,
      unit: "\u03A9",
      note: "Resistance and continuity are not valid on an energized circuit. Open the disconnect and verify absence of voltage first.",
      unsafe: true,
      valid: false
    };
  }
  const ohms = resistanceBetween(session, red, black);
  if (ohms === null) return { display: "OL", value: null, unit: "\u03A9", note: "Open or unmapped path.", unsafe: false, valid: true };
  if (ohms > 1e7) return { display: "OL", value: null, unit: "\u03A9", note: "Open circuit.", unsafe: false, valid: true };
  return { display: ohms < 1e3 ? ohms.toFixed(1) : `${(ohms / 1e3).toFixed(2)}k`, value: ohms, unit: "\u03A9", note: "Measured with the circuit isolated.", unsafe: false, valid: true };
}
function measureCapacitance(session, red, black) {
  if (session.disconnectClosed) {
    return { display: "UNSAFE", value: null, unit: "\xB5F", note: "Isolate power before a capacitance test.", unsafe: true, valid: false };
  }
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
  return { display: "OL", value: null, unit: "\xB5F", note: "Probes are not across a capacitor section.", unsafe: false, valid: false };
}
function measureClamp(session, conductor) {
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
      const on = ["inducer", "prepurge", "igniter", "gas", "heat-delay", "run"].includes(session.furnaceStage) && !has(session, "failed_inducer");
      return amp(on ? 1.1 : 0, "Inducer current.");
    }
    if (conductor === "blower-lead") return amp(session.furnaceStage === "run" ? 4.2 : 0, "Blower current.");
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
function measureGauge(session, side) {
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
function measureTemp(session, point) {
  const map = temperatures(session);
  const value = map[point];
  if (value === void 0) return { display: "----", value: null, unit: "\xB0F", note: "Unknown temperature point.", unsafe: false, valid: false };
  return { display: value.toFixed(1), value, unit: "\xB0F", note: "Temperature from the simulated equipment state.", unsafe: false, valid: true };
}
function temperatures(session) {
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
      supply: session.flame && session.furnaceStage === "run" ? session.indoorF + 45 : session.indoorF,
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
function applyRepair(session, repairId) {
  const fault = faults.find((item) => item.repairId === repairId && item.equipmentId === session.equipmentId);
  if (!fault) return { session, message: "That repair is not defined for this equipment." };
  if (fault.requiresPowerOff && session.disconnectClosed) {
    return {
      session: { ...session, unsafe: [...session.unsafe, `Attempted ${fault.repairLabel} with power on`] },
      message: "Open the disconnect and verify absence of voltage before this repair."
    };
  }
  if (repairId === "replace-fuse" && has(session, "shorted_tstat_cable")) {
    const cleared = session.cleared.includes("open_fuse") ? session.cleared : [...session.cleared, "open_fuse"];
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
function verifyOperation(session) {
  if (activeFaults(session).length > 0) {
    return { ok: false, detail: "A fault is still active. Verification failed and the call stays open." };
  }
  if (session.kind === "split") {
    const state2 = splitState({ ...session, mode: "cool" });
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
function scoreSession(session) {
  const faultsCleared = session.faultIds.every((id) => session.cleared.includes(id));
  const rootOk = session.rootCause !== null && session.faultIds.every((id) => faults.find((fault) => fault.id === id)?.rootCause === session.rootCause || session.faultIds.length > 1);
  const rootMatch = session.faultIds.length === 1 ? faults.find((fault) => fault.id === session.faultIds[0])?.rootCause === session.rootCause : session.rootCause !== null && session.faultIds.some((id) => faults.find((fault) => fault.id === id)?.rootCause === session.rootCause || session.rootCause?.includes("cable"));
  const unnecessary = session.actions.filter((action) => action.startsWith("Unnecessary")).length;
  const diagnostic = rootMatch && faultsCleared ? 30 : rootMatch ? 18 : 6;
  const safety = Math.max(0, 25 - session.unsafe.length * 8);
  const logic = Math.min(20, 8 + Math.min(12, session.measurements.length));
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
    rootOk: rootOk || rootMatch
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
      { kind: "r", a: "R", b: "O", ohms: session.mode === "cool" ? CLOSED : OPEN },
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
  if (session.kind === "furnace" && pair === "C|IGN") return has(session, "open_igniter") ? OPEN : 45;
  if (session.kind === "split" && pair === "C|YCOIL") return has(session, "contactor_coil_open") ? OPEN : 18;
  if (session.kind === "split" && (pair === "COMP-C|COMP-R" || pair === "COMP-C|COMP-S")) return 1.8;
  if (session.kind === "cascade" && pair === "HTR|L2") return has(session, "heater_open") ? OPEN : 12;
  return 50;
}
function amp(value, note) {
  return { display: value.toFixed(1), value, unit: "A", note, unsafe: false, valid: true };
}
function sequenceText(session) {
  if (session.kind === "furnace") {
    const labels = {
      idle: "Idle. No heat call, or the control circuit is unpowered.",
      call: "Thermostat heat call received.",
      inducer: "Inducer commanded.",
      "inducer-fail": "Inducer did not start. Sequence stopped.",
      prepurge: "Draft proved. Pre-purge.",
      "draft-fail": "Pressure switch did not prove draft. Sequence stopped.",
      igniter: "Igniter energized.",
      "igniter-fail": "Igniter did not heat. Sequence stopped before the gas valve.",
      gas: "Gas valve commanded.",
      "flame-fail": "Flame was not proved. Gas valve closed.",
      "heat-delay": "Flame proved. Blower delay.",
      run: "Blower running. Furnace heating.",
      lockout: "Lockout."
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
  if (state.cooling) return "Cooling: blower, condenser fan, and compressor running.";
  if (session.mode === "cool") return "Cooling call present, outdoor unit not fully running.";
  return "System idle.";
}
export {
  activeFaults,
  applyRepair,
  chamberState,
  createSession,
  hpState,
  measureCapacitance,
  measureClamp,
  measureGauge,
  measureResistance,
  measureTemp,
  measureVoltage,
  scoreSession,
  sequenceText,
  splitState,
  temperatures,
  tick,
  verifyOperation
};
