import { BadRequestError } from '../errors.js';

function validateOne(m, name) {
  if (!Array.isArray(m) || m.length === 0) {
    throw new BadRequestError(`'${name}' must be a non-empty array of arrays`);
  }
  const cols = Array.isArray(m[0]) ? m[0].length : 0;
  if (cols === 0) {
    throw new BadRequestError(`'${name}' rows must be non-empty arrays`);
  }
  for (const row of m) {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new BadRequestError(`'${name}' must be rectangular (all rows same length)`);
    }
    for (const v of row) {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new BadRequestError(`'${name}' must contain only finite numbers`);
      }
    }
  }
}

export function validateMatrices(matrices) {
  if (!matrices || typeof matrices !== 'object') {
    throw new BadRequestError("body must contain a 'matrices' object with 'Q' and 'R'");
  }
  validateOne(matrices.Q, 'matrices.Q');
  validateOne(matrices.R, 'matrices.R');
}
