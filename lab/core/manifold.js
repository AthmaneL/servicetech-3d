import { measureGauge, measureTemp } from "./engine.js";
import { subcoolingF, superheatF } from "./refrigerant.js";
export function emptyManifold() {
  return {
    hoses: { low: null, high: null, vac: null, ref: null },
    valves: { low: false, high: false, vac: false, ref: false },
    suctionClamp: false,
    liquidClamp: false,
    armed: null
  };
}
export function readManifold(session, manifold) {
  const blank = {
    low: "----",
    high: "----",
    lowSat: "\u2014",
    highSat: "\u2014",
    suctionLine: "\u2014",
    liquidLine: "\u2014",
    superheat: "\u2014",
    subcool: "\u2014",
    vacuum: "----",
    refrigerant: session.kind === "cascade" ? `${session.highStageRefrigerant} / R-508B` : session.refrigerant,
    note: "Connect the low hose to the suction port and the high hose to the liquid port. Pressures read with the valves closed."
  };
  if (session.kind === "furnace") return { ...blank, note: "This equipment has no refrigeration gauges." };
  const suction = measureGauge(session, "suction");
  const liquid = measureGauge(session, "liquid");
  if (!suction || !liquid) return blank;
  const lowLive = manifold.hoses.low === "suction";
  const highLive = manifold.hoses.high === "liquid";
  const temps = session.kind === "cascade" ? { suctionLine: measureTemp(session, "lowSuctionLine").value ?? 0, liquidLine: measureTemp(session, "highLiquidLine").value ?? 0 } : { suctionLine: measureTemp(session, "suctionLine").value ?? 0, liquidLine: measureTemp(session, "liquidLine").value ?? 0 };
  const sh = superheatF(suction.refrigerant, suction.psig, temps.suctionLine);
  const sc = subcoolingF(liquid.refrigerant, liquid.psig, temps.liquidLine);
  const lineOpen = lowLive && manifold.valves.low || highLive && manifold.valves.high;
  const vacuumPath = manifold.hoses.vac === "suction" && manifold.valves.vac && lineOpen;
  const chargePath = manifold.valves.ref && lineOpen;
  let note = blank.note;
  if (lowLive || highLive) {
    note = "Valves closed. The low and high sensors still see the hoses, so pressures stay live.";
  }
  if (vacuumPath) {
    note = "Vacuum valve and a line valve are open, so the vacuum sensor is on the system. This bench does not run a vacuum pump.";
  } else if (manifold.hoses.vac) {
    note = "Vacuum stays blank until the vacuum valve and a low or high valve are open. Closed valves isolate the sensor from the system.";
  }
  if (chargePath) {
    note = "Refrigerant valve and a line valve are open. That is the charge or recovery path. Closing those valves stops flow and leaves the pressure reading live.";
  } else if (lowLive && highLive) {
    note = session.kind === "cascade" && session.mode !== "cool" ? `${suction.refrigerant} standing pressures. Valves are not required for the pressure reading.` : `${suction.refrigerant} dew / ${liquid.refrigerant} bubble. Generic guidance only; no manufacturer charging chart is attached.`;
  }
  return {
    low: lowLive ? suction.psig.toFixed(1) : "----",
    high: highLive ? liquid.psig.toFixed(1) : "----",
    lowSat: lowLive ? `${suction.satF.toFixed(1)}\xB0F` : "\u2014",
    highSat: highLive ? `${liquid.satF.toFixed(1)}\xB0F` : "\u2014",
    suctionLine: manifold.suctionClamp ? `${temps.suctionLine.toFixed(1)}\xB0F` : "clamp off",
    liquidLine: manifold.liquidClamp ? `${temps.liquidLine.toFixed(1)}\xB0F` : "clamp off",
    superheat: lowLive && manifold.suctionClamp ? `${sh.toFixed(1)}\xB0F` : "\u2014",
    subcool: highLive && manifold.liquidClamp ? `${sc.toFixed(1)}\xB0F` : "\u2014",
    vacuum: vacuumPath ? "OPEN" : "----",
    refrigerant: session.kind === "cascade" ? `${liquid.refrigerant} / ${suction.refrigerant}` : suction.refrigerant,
    note
  };
}
