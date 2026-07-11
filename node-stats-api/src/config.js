// Runtime configuration sourced from environment variables, with safe local defaults.
// JWT_SECRET MUST match the Go service so a single token works across both.
export const config = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  diagonalEpsilon: Number(process.env.DIAGONAL_EPSILON || 1e-9),
};
