'use strict';

require('dotenv').config();
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { eq, inArray } = require('drizzle-orm');

const DatabaseManager = require('../src/database/connection');
const app = require('../src/app');
const {
  users,
  departments,
  departmentMembers,
  complaints,
  complaintUpdates,
} = require('../src/database/schema');

function request(server, method, path, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => {
          raw += c;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch {
            json = raw;
          }
          resolve({ status: res.statusCode, body: json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

async function run() {
  const tag = Date.now();
  await DatabaseManager.connect();
  const db = DatabaseManager.getDb();
  const server = app.listen(0);

  const createdUserIds = [];
  const createdDeptIds = [];
  const createdComplaintIds = [];

  try {
    const [citizen] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `E2E Citizen ${tag}`,
        email: `e2e.citizen.${tag}@nashik.test`,
        role: 'citizen',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(citizen.id);

    const [operator] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `E2E Operator ${tag}`,
        email: `e2e.operator.${tag}@nashik.test`,
        role: 'department_operator',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(operator.id);

    const [deptAdmin] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `E2E DeptAdmin ${tag}`,
        email: `e2e.deptadmin.${tag}@nashik.test`,
        role: 'department_admin',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(deptAdmin.id);

    const [superAdmin] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `E2E SuperAdmin ${tag}`,
        email: `e2e.superadmin.${tag}@nashik.test`,
        role: 'super_admin',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(superAdmin.id);

    const [deptA] = await db
      .insert(departments)
      .values({
        name: `E2E Water Dept ${tag}`,
        description: 'Isolated test department A',
        headId: deptAdmin.id,
      })
      .returning();
    createdDeptIds.push(deptA.id);

    const [deptB] = await db
      .insert(departments)
      .values({
        name: `E2E Roads Dept ${tag}`,
        description: 'Isolated test department B',
      })
      .returning();
    createdDeptIds.push(deptB.id);

    await db.insert(departmentMembers).values([
      { departmentId: deptA.id, userId: operator.id, role: 'staff' },
      { departmentId: deptA.id, userId: deptAdmin.id, role: 'head' },
    ]);

    const [complaint] = await db
      .insert(complaints)
      .values({
        submittedById: citizen.id,
        departmentId: deptA.id,
        title: `E2E Pipe Burst ${tag}`,
        description: 'Live Supabase persistence verification complaint',
        category: 'water',
        address: 'Panchavati Ward 4',
        ward: 'Panchavati',
        severity: 'high',
        priority: 'high',
        status: 'pending',
      })
      .returning();
    createdComplaintIds.push(complaint.id);

    const citizenToken = signToken(citizen);
    const operatorToken = signToken(operator);
    const deptAdminToken = signToken(deptAdmin);
    const superAdminToken = signToken(superAdmin);

    // 1. Department Operator checks
    const meRes = await request(server, 'GET', '/api/v1/departments/me', { token: operatorToken });
    assert.equal(meRes.status, 200);
    assert.ok(meRes.body.data.departments.some((d) => d.id === deptA.id));

    const queueRes = await request(server, 'GET', `/api/v1/departments/${deptA.id}/complaints`, {
      token: operatorToken,
    });
    assert.equal(queueRes.status, 200);
    assert.ok(queueRes.body.data.some((c) => c.id === complaint.id));

    const statsRes = await request(server, 'GET', `/api/v1/departments/${deptA.id}/stats`, {
      token: operatorToken,
    });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.stats.total, 1);

    const perfRes = await request(server, 'GET', `/api/v1/departments/${deptA.id}/performance`, {
      token: operatorToken,
    });
    assert.equal(perfRes.status, 200);

    const noteRes = await request(
      server,
      'POST',
      `/api/v1/departments/${deptA.id}/complaints/${complaint.id}/notes`,
      { token: operatorToken, body: { message: 'Live Supabase internal note test.' } }
    );
    assert.equal(noteRes.status, 201);
    assert.equal(noteRes.body.data.note.visibility, 'STAFF');

    const crossRes = await request(server, 'GET', `/api/v1/departments/${deptB.id}/stats`, {
      token: operatorToken,
    });
    assert.equal(crossRes.status, 403);

    // 2. Department Admin checks
    const membersRes = await request(server, 'GET', `/api/v1/departments/${deptA.id}/members`, {
      token: deptAdminToken,
    });
    assert.equal(membersRes.status, 200);
    assert.equal(membersRes.body.data.members.length, 2);

    // 3. Citizen & DeptAdmin blocked from /admin
    const citizenAdminRes = await request(server, 'GET', '/api/v1/admin/overview', {
      token: citizenToken,
    });
    assert.equal(citizenAdminRes.status, 403);

    const deptAdminAdminRes = await request(server, 'GET', '/api/v1/admin/overview', {
      token: deptAdminToken,
    });
    assert.equal(deptAdminAdminRes.status, 403);

    // 4. Super Admin checks
    const ovRes = await request(server, 'GET', '/api/v1/admin/overview', { token: superAdminToken });
    assert.equal(ovRes.status, 200);
    assert.ok(ovRes.body.data.overview.totalUsers >= 4);

    const usersRes = await request(server, 'GET', `/api/v1/admin/users?search=${tag}`, {
      token: superAdminToken,
    });
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.body.data.length, 4);

    const roleRes = await request(
      server,
      'PATCH',
      `/api/v1/admin/users/${citizen.id}/role`,
      { token: superAdminToken, body: { role: 'tourist' } }
    );
    assert.equal(roleRes.status, 200);
    assert.equal(roleRes.body.data.user.role, 'tourist');

    const createDeptRes = await request(server, 'POST', '/api/v1/admin/departments', {
      token: superAdminToken,
      body: { name: `E2E Created Dept ${tag}`, description: 'Created via admin API' },
    });
    assert.equal(createDeptRes.status, 201);
    createdDeptIds.push(createDeptRes.body.data.department.id);

    const patchDeptRes = await request(
      server,
      'PATCH',
      `/api/v1/admin/departments/${createDeptRes.body.data.department.id}`,
      { token: superAdminToken, body: { description: 'Updated via admin PATCH' } }
    );
    assert.equal(patchDeptRes.status, 200);
    assert.equal(patchDeptRes.body.data.department.description, 'Updated via admin PATCH');

    const admCompRes = await request(server, 'GET', '/api/v1/admin/complaints', {
      token: superAdminToken,
    });
    assert.equal(admCompRes.status, 200);

    const admActRes = await request(server, 'GET', '/api/v1/admin/activity', {
      token: superAdminToken,
    });
    assert.equal(admActRes.status, 200);
    assert.ok(admActRes.body.data.length >= 1);

    console.log('LIVE SUPABASE E2E PASS: All Department & Admin checks succeeded.');
  } finally {
    if (createdComplaintIds.length > 0) {
      await db.delete(complaintUpdates).where(inArray(complaintUpdates.complaintId, createdComplaintIds));
      await db.delete(complaints).where(inArray(complaints.id, createdComplaintIds));
    }
    if (createdDeptIds.length > 0) {
      await db.delete(departmentMembers).where(inArray(departmentMembers.departmentId, createdDeptIds));
      await db.delete(departments).where(inArray(departments.id, createdDeptIds));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    server.close();
    await DatabaseManager.disconnect();
  }
}

run().catch((err) => {
  console.error('LIVE SUPABASE E2E FAIL:', err);
  process.exit(1);
});
