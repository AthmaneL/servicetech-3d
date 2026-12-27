// Equivalent AC training circuit. Neglect thermostat standby current.
// The simulated demand relay needs 20 VAC to pick up.
export function circuit(fault, demand) {
  const secondary = fault === 'supply' ? 0 : 25.6;
  const feed = fault === 'fuse' ? 0 : secondary;
  const requested = Boolean(feed && fault !== 'wire' && demand);
  const resistance = fault === 'drop' ? 100 : 0;
  const current = requested ? feed / (150 + resistance) : 0;
  const R = feed - current * resistance;
  const W = requested ? R : 0;
  const wallR = fault === 'wire' ? 0 : R;
  return {
    board: {X1:secondary,X2:0,R,C:0,W},
    wall: {R:wallR,C:0,W},
    wallPower: wallR >= 14, requested, calling: W >= 20
  };
}
