import {
  refrigerantInfo,
  saturationPressurePsig,
  saturationTempF,
  subcoolingF,
  superheatF
} from "./refrigerant.js";
function ohmsLaw(volts, ohms) {
  const amps = ohms === 0 ? Number.POSITIVE_INFINITY : volts / ohms;
  return {
    title: "Ohm's law",
    formula: "I = V / R",
    assumptions: ["Resistive circuit", "Steady DC or RMS AC on a resistive load"],
    limitations: ["Does not apply to motor inrush, capacitors, or semiconductor leakage"],
    inputs: { voltage: `${volts} V`, resistance: `${ohms} \u03A9` },
    result: Number.isFinite(amps) ? `${amps.toFixed(3)} A` : "Undefined (zero resistance)",
    notes: ["A measured current that disagrees with this result needs a circuit diagnosis, not a guessed replacement."]
  };
}
function singlePhasePower(volts, amps, pf) {
  const watts = volts * amps * pf;
  return {
    title: "Single-phase power",
    formula: "P = V \xD7 I \xD7 PF",
    assumptions: ["Sinusoidal supply", "Power factor entered by the technician"],
    limitations: ["Not a code calculation", "Nameplate comparison requires the equipment listing"],
    inputs: { voltage: `${volts} V`, current: `${amps} A`, powerFactor: String(pf) },
    result: `${watts.toFixed(1)} W`,
    notes: []
  };
}
function threePhasePower(volts, amps, pf) {
  const watts = Math.sqrt(3) * volts * amps * pf;
  return {
    title: "Three-phase power",
    formula: "P = \u221A3 \xD7 V_L-L \xD7 I \xD7 PF",
    assumptions: ["Balanced three-phase supply", "Line-to-line voltage"],
    limitations: ["Unbalanced phases need per-phase measurement", "Not a code calculation"],
    inputs: { voltage: `${volts} V`, current: `${amps} A`, powerFactor: String(pf) },
    result: `${watts.toFixed(1)} W`,
    notes: []
  };
}
function voltageImbalance(a, b, c) {
  const avg = (a + b + c) / 3;
  const maxDev = Math.max(Math.abs(a - avg), Math.abs(b - avg), Math.abs(c - avg));
  const pct = avg === 0 ? 0 : maxDev / avg * 100;
  return {
    title: "Voltage imbalance",
    formula: "Imbalance % = (maximum deviation from average / average) \xD7 100",
    assumptions: ["Three line-to-line readings taken under the same load"],
    limitations: ["A generic rule of thumb is not a manufacturer trip limit"],
    inputs: { ab: `${a} V`, bc: `${b} V`, ca: `${c} V` },
    result: `${pct.toFixed(2)} % (average ${avg.toFixed(1)} V)`,
    notes: ["Investigate supply and connections before condemning a motor."]
  };
}
function capacitorTolerance(ratedUf, measuredUf, tolerancePct) {
  const low = ratedUf * (1 - tolerancePct / 100);
  const high = ratedUf * (1 + tolerancePct / 100);
  const ok = measuredUf >= low && measuredUf <= high;
  return {
    title: "Capacitor tolerance",
    formula: "Acceptable range = rated \xB5F \xD7 (1 \xB1 tolerance)",
    assumptions: ["Capacitor isolated and discharged before the reading", `Tolerance band \xB1${tolerancePct}% as entered`],
    limitations: ["The tolerance must come from the capacitor marking or the equipment documents, not a guess"],
    inputs: { rated: `${ratedUf} \xB5F`, measured: `${measuredUf} \xB5F`, tolerance: `\xB1${tolerancePct}%` },
    result: `${ok ? "Within" : "Outside"} ${low.toFixed(2)}\u2013${high.toFixed(2)} \xB5F`,
    notes: []
  };
}
function ptConvert(refrigerant, psig) {
  const info = refrigerantInfo(refrigerant);
  const dew = saturationTempF(refrigerant, psig, "dew");
  const bubble = saturationTempF(refrigerant, psig, "bubble");
  return {
    title: "Pressure-temperature conversion",
    formula: "Interpolate the saturation table for the selected refrigerant",
    assumptions: [info.source],
    limitations: [
      info.glideNote,
      "Interpolated from the CoolProp saturation table. Use the equipment charging chart when one is verified."
    ],
    inputs: { refrigerant, pressure: `${psig} psig` },
    result: `Dew ${dew.toFixed(1)} \xB0F, bubble ${bubble.toFixed(1)} \xB0F`,
    notes: ["Superheat uses dew-point saturation. Subcooling uses bubble-point saturation."]
  };
}
function superheatCalc(refrigerant, psig, lineF) {
  const sat = saturationTempF(refrigerant, psig, "dew");
  const sh = superheatF(refrigerant, psig, lineF);
  return {
    title: "Superheat",
    formula: "Superheat = suction-line temperature \u2212 dew-point saturation temperature",
    assumptions: [refrigerantInfo(refrigerant).source, "Pressure measured at the suction service port"],
    limitations: ["A target superheat is equipment-specific and is not assumed here"],
    inputs: { refrigerant, suction: `${psig} psig`, line: `${lineF} \xB0F` },
    result: `${sh.toFixed(1)} \xB0F (saturation ${sat.toFixed(1)} \xB0F)`,
    notes: ["Low suction pressure alone does not prove low charge."]
  };
}
function subcoolingCalc(refrigerant, psig, lineF) {
  const sat = saturationTempF(refrigerant, psig, "bubble");
  const sc = subcoolingF(refrigerant, psig, lineF);
  return {
    title: "Subcooling",
    formula: "Subcooling = bubble-point saturation temperature \u2212 liquid-line temperature",
    assumptions: [refrigerantInfo(refrigerant).source, "Pressure measured on the liquid side"],
    limitations: ["A target subcooling is equipment-specific and is not assumed here"],
    inputs: { refrigerant, liquid: `${psig} psig`, line: `${lineF} \xB0F` },
    result: `${sc.toFixed(1)} \xB0F (saturation ${sat.toFixed(1)} \xB0F)`,
    notes: []
  };
}
function compressionRatio(suctionPsig, dischargePsig) {
  const suction = suctionPsig + 14.7;
  const discharge = dischargePsig + 14.7;
  const ratio = suction <= 0 ? Number.NaN : discharge / suction;
  return {
    title: "Compression ratio",
    formula: "CR = absolute discharge pressure / absolute suction pressure",
    assumptions: ["Gauge pressures converted with 14.7 psi atmosphere"],
    limitations: ["A maximum compression ratio is compressor-specific and is not assumed here"],
    inputs: { suction: `${suctionPsig} psig`, discharge: `${dischargePsig} psig` },
    result: Number.isFinite(ratio) ? ratio.toFixed(2) : "Undefined",
    notes: []
  };
}
function sensibleCapacity(cfm, deltaTF) {
  const btuh = 1.08 * cfm * deltaTF;
  return {
    title: "Sensible heat",
    formula: "Btuh = 1.08 \xD7 CFM \xD7 \u0394T",
    assumptions: ["Standard air density near sea level", "Dry-bulb temperature difference"],
    limitations: ["The 1.08 factor changes with air density and altitude", "This is not a rated capacity"],
    inputs: { airflow: `${cfm} CFM`, deltaT: `${deltaTF} \xB0F` },
    result: `${btuh.toFixed(0)} Btuh (${(btuh / 12e3).toFixed(2)} tons sensible)`,
    notes: []
  };
}
function pressureFromTemp(refrigerant, tempF, side) {
  return saturationPressurePsig(refrigerant, tempF, side);
}
export {
  capacitorTolerance,
  compressionRatio,
  ohmsLaw,
  pressureFromTemp,
  ptConvert,
  sensibleCapacity,
  singlePhasePower,
  subcoolingCalc,
  superheatCalc,
  threePhasePower,
  voltageImbalance
};
