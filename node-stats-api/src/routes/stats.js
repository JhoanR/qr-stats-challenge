import express from 'express';
import { computeStats } from '../stats/stats.js';
import { validateMatrices } from '../stats/validate.js';
import { config } from '../config.js';

export const statsRouter = express.Router();

// POST /api/v1/stats  { "matrices": { "Q": [[...]], "R": [[...]] } }
// Validation throws BadRequestError, which Express forwards to the error handler.
statsRouter.post('/', (req, res) => {
  const matrices = req.body?.matrices;
  validateMatrices(matrices);
  const stats = computeStats(matrices, config.diagonalEpsilon);
  res.json(stats);
});
