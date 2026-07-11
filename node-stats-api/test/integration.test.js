import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';

let server;
let base;
let token;

before(async () => {
  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;
  token = jwt.sign({ sub: 'demo' }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '1h' });
});

after(() => {
  server.close();
});

test('POST /api/v1/stats with a valid token returns the statistics', async () => {
  const res = await fetch(`${base}/api/v1/stats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ matrices: { Q: [[1, 0], [0, 1]], R: [[9, 6], [0, 5]] } }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  // combined values: 1,0,0,1,9,6,0,5 -> sum 22, max 9, min 0
  assert.equal(data.sum, 22);
  assert.equal(data.max, 9);
  assert.equal(data.min, 0);
  assert.equal(data.diagonal.Q, true);
  assert.equal(data.diagonal.any, true);
});

test('POST /api/v1/stats without a token returns 401', async () => {
  const res = await fetch(`${base}/api/v1/stats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matrices: { Q: [[1]], R: [[1]] } }),
  });
  assert.equal(res.status, 401);
});

test('POST /api/v1/stats with a ragged matrix returns 400', async () => {
  const res = await fetch(`${base}/api/v1/stats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ matrices: { Q: [[1, 2], [3]], R: [[1]] } }),
  });
  assert.equal(res.status, 400);
});
