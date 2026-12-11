'use strict';

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { eq, inArray } = require('drizzle-orm');

const DatabaseManager = require('../src/database/connection');
const {
  users,
  departments,
  departmentMembers,
  complaints,
  complaintUpdates,
} = require('../src/database/schema');
const app = require('../src/app');

function httpReq(server, method, path, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => { raw += c; });
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
          catch { resolve({ status: res.statusCode, body: raw }); }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

test('Live Supabase PostgreSQL E2E Complaint Persistence & RBAC', async () => {
  const db = DatabaseManager.connect();
  const suffix = crypto.randomBytes(4).toString('hex');
  const pwd = `TestPass!${suffix}99`;
  const c1Email = `e2e_c1_${suffix}@test.nashik.local`;
  const c2Email = `e2e_c2_${suffix}@test.nashik.local`;
  const deptEmail = `e2e_dept_${suffix}@test.nashik.local`;

  const createdUserIds = [];
  let createdDeptId = null;
  let createdComplaintId = null;

  let server1 = app.listen(0, '127.0.0.1');
  await new Promise((r) => server1.once('listening', r));

  try {
    // 1. Register test users via real /api/v1/auth/register
    for (const [name, email] of [
      ['E2E Citizen One', c1Email],
      ['E2E Citizen Two', c2Email],
      ['E2E Dept Operator', deptEmail],
    ]) {
      const reg = await httpReq(server1, 'POST', '/api/v1/auth/register', {
        body: { name, email, password: pwd },
      });
      assert.equal(reg.status, 201, `Register failed for ${email}: ${JSON.stringify(reg.body)}`);
      createdUserIds.push(reg.body.data.user.id);
    }

    const [c1Id, c2Id, deptUserId] = createdUserIds;

    // Promote deptUserId to department_operator & link to test department in Supabase
    const [deptRow] = await db
      .insert(departments)
      .values({ name: `E2E Water Dept ${suffix}`, description: 'Isolated E2E Test Dept', headId: deptUserId })
      .returning();
    createdDeptId = deptRow.id;

    await db.update(users).set({ role: 'department_operator' }).where(eq(users.id, deptUserId));
    await db.insert(departmentMembers).values({ departmentId: createdDeptId, userId: deptUserId, role: 'staff' });

    // 2. Authenticate Citizen 1, Citizen 2, and Dept Operator via real /api/v1/auth/login
    const loginC1 = await httpReq(server1, 'POST', '/api/v1/auth/login', { body: { email: c1Email, password: pwd } });
    assert.equal(loginC1.status, 200);
    const tokenC1 = loginC1.body.data.accessToken;

    const loginC2 = await httpReq(server1, 'POST', '/api/v1/auth/login', { body: { email: c2Email, password: pwd } });
    assert.equal(loginC2.status, 200);
    const tokenC2 = loginC2.body.data.accessToken;

    const loginDept = await httpReq(server1, 'POST', '/api/v1/auth/login', { body: { email: deptEmail, password: pwd } });
    assert.equal(loginDept.status, 200);
    const tokenDept = loginDept.body.data.accessToken;

    // 3. Citizen 1 submits uniquely identifiable complaint
    const markerTitle = `E2E Live Persistence Leak ${suffix}`;
    const createRes = await httpReq(server1, 'POST', '/api/v1/complaints', {
      token: tokenC1,
      body: {
        title: markerTitle,
        description: 'Automated live Supabase PostgreSQL persistence verification complaint.',
        category: 'water',
        ward: 'Ward 12 - Panchavati',
        address: 'Ramkund E2E Test Spot, Nashik',
        severity: 'high',
        priority: 'high',
        departmentId: createdDeptId,
      },
    });
    assert.equal(createRes.status, 201);
    createdComplaintId = createRes.body.data.complaint.id;

    // 4. Direct PostgreSQL check
    const pgRows = await db.select().from(complaints).where(eq(complaints.id, createdComplaintId));
    assert.equal(pgRows.length, 1);
    assert.equal(pgRows[0].title, markerTitle);
    assert.equal(pgRows[0].status, 'pending');

    // 5 & 6. Retrieve via GET /api/v1/complaints, /:id, and /:id/timeline
    const listRes = await httpReq(server1, 'GET', '/api/v1/complaints?page=1&limit=10', { token: tokenC1 });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.some((c) => c.id === createdComplaintId));

    const detailRes = await httpReq(server1, 'GET', `/api/v1/complaints/${createdComplaintId}`, { token: tokenC1 });
    assert.equal(detailRes.status, 200);

    const tl1 = await httpReq(server1, 'GET', `/api/v1/complaints/${createdComplaintId}/timeline`, { token: tokenC1 });
    assert.equal(tl1.status, 200);
    assert.equal(tl1.body.data.timeline.length, 1);

    // 7 & 8. Department operator updates status: pending -> in_progress -> resolved
    const deptList = await httpReq(server1, 'GET', '/api/v1/complaints', { token: tokenDept });
    assert.equal(deptList.status, 200);
    assert.ok(deptList.body.data.some((c) => c.id === createdComplaintId));

    const upd1 = await httpReq(server1, 'PATCH', `/api/v1/complaints/${createdComplaintId}/status`, {
      token: tokenDept,
      body: { status: 'in_progress', notes: 'E2E crew dispatched.' },
    });
    assert.equal(upd1.status, 200);

    const upd2 = await httpReq(server1, 'PATCH', `/api/v1/complaints/${createdComplaintId}/status`, {
      token: tokenDept,
      body: { status: 'resolved', notes: 'E2E valve repaired.' },
    });
    assert.equal(upd2.status, 200);

    // 9 & 10. Verify status, resolved_at, and 3 history rows in PostgreSQL
    const [pgAfter] = await db.select().from(complaints).where(eq(complaints.id, createdComplaintId));
    assert.equal(pgAfter.status, 'resolved');
    assert.ok(pgAfter.resolvedAt instanceof Date);

    const pgTimeline = await db.select().from(complaintUpdates).where(eq(complaintUpdates.complaintId, createdComplaintId));
    assert.equal(pgTimeline.length, 3);

    // 11. Simulate backend restart: close server1, start fresh server2, Citizen 1 retrieves updated complaint
    server1.close();
    const server2 = app.listen(0, '127.0.0.1');
    await new Promise((r) => server2.once('listening', r));
    try {
      const afterRestart = await httpReq(server2, 'GET', `/api/v1/complaints/${createdComplaintId}`, { token: tokenC1 });
      assert.equal(afterRestart.status, 200);
      assert.equal(afterRestart.body.data.complaint.status, 'resolved');

      // 12. Unauthorized checks: Citizen 2 denied (403); Citizen 1 cannot update status (403)
      const crossCitizen = await httpReq(server2, 'GET', `/api/v1/complaints/${createdComplaintId}`, { token: tokenC2 });
      assert.equal(crossCitizen.status, 403);

      const citizenStatus = await httpReq(server2, 'PATCH', `/api/v1/complaints/${createdComplaintId}/status`, {
        token: tokenC1,
        body: { status: 'closed', notes: 'Unauthorized' },
      });
      assert.equal(citizenStatus.status, 403);
    } finally {
      server2.close();
    }
  } finally {
    // Clean up ONLY isolated E2E test records created in this run
    if (createdComplaintId) {
      await db.delete(complaints).where(eq(complaints.id, createdComplaintId));
    }
    if (createdDeptId) {
      await db.delete(departments).where(eq(departments.id, createdDeptId));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await DatabaseManager.disconnect();
  }
});
