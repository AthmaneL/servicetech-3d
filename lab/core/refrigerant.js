import { PT_SOURCE, PT_TABLES } from "./pt-tables.js";
const REFRIGERANT_IDS = Object.keys(PT_TABLES);
const RESIDENTIAL_REFRIGERANTS = ["R-22", "R-410A", "R-454B", "R-32"];
const CASCADE_HIGH_STAGE = ["R-404A", "R-449A"];
function refrigerantInfo(id) {
  const table = PT_TABLES[id];
  const points = table.points;
  return {
    source: `${PT_SOURCE.name} saturation table for ${id} (${table.coolpropName}). ${PT_SOURCE.method}`,
    citation: PT_SOURCE.citation,
    url: PT_SOURCE.url,
    approximate: false,
    glideNote: table.glideNote,
    points,
    minF: points[0].tF,
    maxF: points[points.length - 1].tF
  };
}
function tableRange(id) {
  const info = refrigerantInfo(id);
  return { minF: info.minF, maxF: info.maxF };
}
function clampSatTempF(id, tempF) {
  const range = tableRange(id);
  return Math.min(range.maxF, Math.max(range.minF, tempF));
}
function sideKey(side) {
  return side === "dew" ? "dewPsig" : "bubblePsig";
}
function saturationTempF(id, psig, side) {
  const points = PT_TABLES[id].points;
  const key = sideKey(side);
  if (psig <= points[0][key]) return points[0].tF;
  const last = points[points.length - 1];
  if (psig >= last[key]) return last.tF;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (psig <= next[key]) {
      const span = next[key] - prev[key] || 1;
      const frac = (psig - prev[key]) / span;
      return prev.tF + frac * (next.tF - prev.tF);
    }
  }
  return last.tF;
}
function saturationPressurePsig(id, tempF, side) {
  const points = PT_TABLES[id].points;
  const key = sideKey(side);
  if (tempF <= points[0].tF) return points[0][key];
  const last = points[points.length - 1];
  if (tempF >= last.tF) return last[key];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (tempF <= next.tF) {
      const span = next.tF - prev.tF || 1;
      const frac = (tempF - prev.tF) / span;
      return prev[key] + frac * (next[key] - prev[key]);
    }
  }
  return last[key];
}
function glideAtF(id, tempF) {
  const bubble = saturationPressurePsig(id, tempF, "bubble");
  const dewTemp = saturationTempF(id, bubble, "dew");
  return dewTemp - tempF;
}
function superheatF(id, suctionPsig, suctionLineF) {
  return suctionLineF - saturationTempF(id, suctionPsig, "dew");
}
function subcoolingF(id, liquidPsig, liquidLineF) {
  return saturationTempF(id, liquidPsig, "bubble") - liquidLineF;
}
function fToC(f) {
  return (f - 32) * 5 / 9;
}
function cToF(c) {
  return c * 9 / 5 + 32;
}
function psigToKpa(psig) {
  return psig * 6.894757293168;
}
function psigToBar(psig) {
  return psig * 0.06894757293168;
}
function chartRows(id) {
  return PT_TABLES[id].points;
}
function isRefrigerantId(value) {
  return value in PT_TABLES;
}
export {
  CASCADE_HIGH_STAGE,
  PT_SOURCE,
  REFRIGERANT_IDS,
  RESIDENTIAL_REFRIGERANTS,
  cToF,
  chartRows,
  clampSatTempF,
  fToC,
  glideAtF,
  isRefrigerantId,
  psigToBar,
  psigToKpa,
  refrigerantInfo,
  saturationPressurePsig,
  saturationTempF,
  subcoolingF,
  superheatF,
  tableRange
};
