function solveNetwork(ground, elements) {
  const nodes = /* @__PURE__ */ new Set();
  for (const element of elements) {
    nodes.add(element.a);
    nodes.add(element.b);
  }
  nodes.delete(ground);
  const nodeList = [...nodes];
  const index = new Map(nodeList.map((name, i) => [name, i]));
  const sources = elements.filter((element) => element.kind === "v");
  const n = nodeList.length;
  const size = n + sources.length;
  const matrix = Array.from({ length: size }, () => Array(size).fill(0));
  const rhs = Array(size).fill(0);
  const nodeIndex = (name) => name === ground ? -1 : index.get(name) ?? -1;
  for (const element of elements) {
    if (element.kind !== "r") continue;
    const conductance = 1 / Math.max(element.ohms, 1e-9);
    const a = nodeIndex(element.a);
    const b = nodeIndex(element.b);
    if (a >= 0) matrix[a][a] += conductance;
    if (b >= 0) matrix[b][b] += conductance;
    if (a >= 0 && b >= 0) {
      matrix[a][b] -= conductance;
      matrix[b][a] -= conductance;
    }
  }
  sources.forEach((source, k) => {
    const row = n + k;
    const a = nodeIndex(source.a);
    const b = nodeIndex(source.b);
    if (a >= 0) {
      matrix[a][row] += 1;
      matrix[row][a] += 1;
    }
    if (b >= 0) {
      matrix[b][row] -= 1;
      matrix[row][b] -= 1;
    }
    rhs[row] = source.volts;
  });
  const solution = gaussian(matrix, rhs);
  const voltages = { [ground]: 0 };
  nodeList.forEach((name, i) => {
    voltages[name] = solution[i] ?? 0;
  });
  return voltages;
}
function gaussian(matrix, rhs) {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const diag = a[col][col];
    if (Math.abs(diag) < 1e-12) continue;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col] / diag;
      for (let k = col; k <= n; k++) a[row][k] -= factor * a[col][k];
    }
  }
  return a.map((row, i) => Math.abs(row[i]) < 1e-12 ? 0 : row[n] / row[i]);
}
function voltageBetween(voltages, red, black) {
  if (!(red in voltages) || !(black in voltages)) return null;
  return voltages[red] - voltages[black];
}
export {
  solveNetwork,
  voltageBetween
};
