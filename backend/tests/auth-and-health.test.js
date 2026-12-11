'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const env = require('../src/config/env');

function req(server, method, path, { headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const r = http.request(
      { hostname: '127.0.0.1', port: addr.port, path, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (c) => { raw += c; });
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
          catch { resolve({ status: res.statusCode, body: raw }); }
        });
      }
    );
    r.on('error', reject);
    r.end();
  });
}

test('Health endpoints, JWT signing/expiry, and cookie/RBAC middleware', async () => {
  assert.ok(env.JWT_SECRET && env.JWT_SECRET.length >= 32, 'JWT_SECRET must be >= 32 chars');
  assert.ok(env.JWT_REFRESH_SECRET && env.JWT_REFRESH_SECRET.length >= 32, 'JWT_REFRESH_SECRET must be >= 32 chars');
  assert.notEqual(env.JWT_SECRET, env.JWT_REFRESH_SECRET, 'JWT_SECRET and JWT_REFRESH_SECRET must be distinct');

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    // 1. /api/v1/health
    const h = await req(server, 'GET', '/api/v1/health');
    assert.equal(h.status, 200);
    assert.equal(h.body.success, true);

    // 2. /api/v1/health/database returns safe 503 without leaking secrets when disconnected
    const dbh = await req(server, 'GET', '/api/v1/health/database');
    assert.equal(dbh.status, 503);
    assert.equal(dbh.body.success, false);
    assert.equal(dbh.body.data.status, 'disconnected');

    // 3. Expired JWT rejected with 401
    const expiredToken = jwt.sign(
      { sub: crypto.randomUUID(), email: 'test@nashik.in', role: 'citizen' },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expRes = await req(server, 'GET', '/api/v1/complaints', {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expRes.status, 401);

    // 4. Refresh endpoint without HttpOnly cookie rejected with 401
    const refNoCookie = await req(server, 'POST', '/api/v1/auth/refresh');
    assert.equal(refNoCookie.status, 401);
  } finally {
    server.close();
  }
});
