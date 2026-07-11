// Pure statistics core — no Express here, so it is unit-testable in isolation.
//
// Semantics (per the challenge):
//   max, min, average, sum : GLOBAL over all values of Q and R combined.
//   diagonal               : PER matrix, plus an `any` flag ("if any matrix is diagonal").

/**
 * A matrix is considered diagonal when every off-main-diagonal entry is ~0
 * (within epsilon). Epsilon is required because QR produces floating-point
 * values, so exact-zero comparison would be wrong.
 */
export function isDiagonal(matrix, epsilon) {
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[i].length; j++) {
      if (i !== j && Math.abs(matrix[i][j]) >= epsilon) {
        return false;
      }
    }
  }
  return true;
}

/**
 * @param {{Q: number[][], R: number[][]}} matrices
 * @param {number} epsilon tolerance for the diagonal check
 */
export function computeStats({ Q, R }, epsilon = 1e-9) {
  const values = [];
  for (const row of Q) for (const v of row) values.push(v);
  for (const row of R) for (const v of row) values.push(v);

  if (values.length === 0) {
    throw new Error('matrices contain no values');
  }

  let max = values[0];
  let min = values[0];
  let sum = 0;
  for (const v of values) {
    if (v > max) max = v;
    if (v < min) min = v;
    sum += v;
  }
  const average = sum / values.length;

  const diagQ = isDiagonal(Q, epsilon);
  const diagR = isDiagonal(R, epsilon);

  return {
    max,
    min,
    average,
    sum,
    diagonal: { Q: diagQ, R: diagR, any: diagQ || diagR },
  };
}
