'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const ACCESS_SECRET = env.JWT_SECRET || 'dev-access-secret';

function makeToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, ACCESS_SECRET, { expiresIn: '15m' });
}

// Stateful in-memory repository stub simulating PostgreSQL tables
function createMemoryRepo() {
  const complaints = [];
  const updates = [];
  const deptMembers = new Map(); // userId -> [deptId]

  return {
    _seedDeptMember(userId, deptId) {
      deptMembers.set(userId, [deptId]);
    },
    async createWithHistory(data, actorId) {
      const now = new Date();
      const rec = {
        id: crypto.randomUUID(),
        ...data,
        status: 'pending',
        submittedById: actorId,
        assignedToId: null,
        resolvedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      complaints.push(rec);
      updates.push({
        id: crypto.randomUUID(),
        complaintId: rec.id,
        eventType: 'STATUS_CHANGE',
        visibility: 'PUBLIC',
        message: 'Complaint registered and queued for triage.',
        previousStatus: null,
        status: 'pending',
        updatedById: actorId,
        updatedByName: 'Citizen',
        createdAt: now,
      });
      return rec;
    },
    async findAll({ page = 1, limit = 10, status, category, departmentId, submittedById, search }) {
      let list = complaints.filter((c) => {
        if (status && c.status !== status) return false;
        if (category && c.category !== category) return false;
        if (departmentId && c.departmentId !== departmentId) return false;
        if (submittedById && c.submittedById !== submittedById) return false;
        if (search && !`${c.title} ${c.ward} ${c.address}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      });
      const total = list.length;
      const start = (page - 1) * limit;
      return {
        items: list.slice(start, start + limit),
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      };
    },
    async findById(id) {
      return complaints.find((c) => c.id === id) || null;
    },
    async findTimeline(complaintId) {
      return updates.filter((u) => u.complaintId === complaintId);
    },
    async updateDetails(id, patch) {
      const c = complaints.find((x) => x.id === id);
      if (!c) return null;
      Object.assign(c, patch, { updatedAt: new Date() });
      return c;
    },
    async updateStatusWithHistory({ id, previousStatus, newStatus, updatedById, notes, resolvedAt }) {
      const c = complaints.find((x) => x.id === id);
      c.status = newStatus;
      if (resolvedAt !== undefined) c.resolvedAt = resolvedAt;
      c.updatedAt = new Date();
      const event = {
        id: crypto.randomUUID(),
        complaintId: id,
        eventType: 'STATUS_CHANGE',
        visibility: 'PUBLIC',
        message: notes || `Status changed from ${previousStatus} to ${newStatus}.`,
        previousStatus,
        status: newStatus,
        updatedById,
        createdAt: new Date(),
      };
      updates.push(event);
      return { complaint: c, event };
    },
    async assignComplaint({ id, departmentId, assignedToId, assignedById, reason }) {
      const c = complaints.find((x) => x.id === id);
      if (departmentId !== undefined) c.departmentId = departmentId;
      if (assignedToId !== undefined) c.assignedToId = assignedToId;
      c.updatedAt = new Date();
      updates.push({
        id: crypto.randomUUID(),
        complaintId: id,
        eventType: 'SYSTEM_EVENT',
        visibility: 'PUBLIC',
        message: reason || 'Assigned',
        previousStatus: c.status,
        status: c.status,
        updatedById: assignedById,
        createdAt: new Date(),
      });
      return c;
    },
    async getUserDepartmentIds(userId) {
      return deptMembers.get(userId) || [];
    },
    async getStats({ submittedById, departmentId } = {}) {
      const filtered = complaints.filter((c) => {
        if (submittedById && c.submittedById !== submittedById) return false;
        if (departmentId && c.departmentId !== departmentId) return false;
        return true;
      });
      const stats = { total: filtered.length, pending: 0, in_progress: 0, resolved: 0, rejected: 0, closed: 0 };
      for (const c of filtered) stats[c.status] = (stats[c.status] || 0) + 1;
      return stats;
    },
  };
}

// Inject memory repo into singleton ComplaintService before loading app
const memRepo = createMemoryRepo();
const ComplaintService = require('../src/complaints/services/ComplaintService');
ComplaintService.repo = memRepo;

const app = require('../src/app');

function request(server, method, path, { token, body } = {}) {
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
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

test('Complaint Management RBAC, lifecycle, timeline, pagination & validation', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const citizen1 = { id: crypto.randomUUID(), email: 'c1@nashik.in', role: 'citizen' };
    const citizen2 = { id: crypto.randomUUID(), email: 'c2@nashik.in', role: 'citizen' };
    const deptWaterId = crypto.randomUUID();
    const deptOtherId = crypto.randomUUID();
    const deptAdmin = { id: crypto.randomUUID(), email: 'water@nashik.gov.in', role: 'department_admin' };
    const otherDeptAdmin = { id: crypto.randomUUID(), email: 'roads@nashik.gov.in', role: 'department_admin' };
    const superAdmin = { id: crypto.randomUUID(), email: 'admin@nashik.gov.in', role: 'super_admin' };

    memRepo._seedDeptMember(deptAdmin.id, deptWaterId);
    memRepo._seedDeptMember(otherDeptAdmin.id, deptOtherId);

    const tC1 = makeToken(citizen1);
    const tC2 = makeToken(citizen2);
    const tDept = makeToken(deptAdmin);
    const tOtherDept = makeToken(otherDeptAdmin);
    const tSuper = makeToken(superAdmin);

    // 1. Unauthenticated request rejected (401)
    const unauth = await request(server, 'GET', '/api/v1/complaints');
    assert.equal(unauth.status, 401);

    // 2. Citizen creates complaint (201) + initial history row
    const createdRes = await request(server, 'POST', '/api/v1/complaints', {
      token: tC1,
      body: {
        title: 'Water main leakage at Ramkund',
        description: 'Potable water leaking near main steps causing flooding.',
        category: 'water',
        ward: 'Ward 12 - Panchavati',
        address: 'Ramkund Ghat, Panchavati, Nashik',
        severity: 'high',
        departmentId: deptWaterId,
      },
    });
    assert.equal(createdRes.status, 201);
    const complaintId = createdRes.body.data.complaint.id;
    assert.equal(createdRes.body.data.complaint.status, 'pending');

    // 3. Citizen 1 retrieves own complaint; Citizen 2 is rejected (403)
    const ownGet = await request(server, 'GET', `/api/v1/complaints/${complaintId}`, { token: tC1 });
    assert.equal(ownGet.status, 200);
    const otherGet = await request(server, 'GET', `/api/v1/complaints/${complaintId}`, { token: tC2 });
    assert.equal(otherGet.status, 403);

    // 4. Citizen cannot update status (403)
    const citizenStatusTry = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: tC1,
      body: { status: 'in_progress', notes: 'Attempt' },
    });
    assert.equal(citizenStatusTry.status, 403);

    // 5. Other department admin cannot access or update water complaint (403)
    const otherDeptUpdate = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: tOtherDept,
      body: { status: 'in_progress', notes: 'Wrong dept' },
    });
    assert.equal(otherDeptUpdate.status, 403);

    // 6. Water department admin retrieves assigned complaints & transitions pending -> in_progress -> resolved
    const deptList = await request(server, 'GET', '/api/v1/complaints', { token: tDept });
    assert.equal(deptList.status, 200);
    assert.equal(deptList.body.data.length, 1);

    const step1 = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: tDept,
      body: { status: 'in_progress', notes: 'Crew dispatched to Ward 12.' },
    });
    assert.equal(step1.status, 200);
    assert.equal(step1.body.data.complaint.status, 'in_progress');
    assert.equal(step1.body.data.event.previousStatus, 'pending');

    const step2 = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: tDept,
      body: { status: 'resolved', notes: 'Valve replaced and tested.' },
    });
    assert.equal(step2.status, 200);
    assert.equal(step2.body.data.complaint.status, 'resolved');
    assert.ok(step2.body.data.complaint.resolvedAt);

    // 7. Invalid status transition rejected (resolved -> rejected -> 400)
    const invalidTrans = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: tSuper,
      body: { status: 'rejected', notes: 'Invalid' },
    });
    assert.equal(invalidTrans.status, 400);

    // 8. Citizen sees updated status and full 3-event timeline
    const tlRes = await request(server, 'GET', `/api/v1/complaints/${complaintId}/timeline`, { token: tC1 });
    assert.equal(tlRes.status, 200);
    assert.equal(tlRes.body.data.timeline.length, 3);
    assert.deepEqual(
      tlRes.body.data.timeline.map((e) => e.status),
      ['pending', 'in_progress', 'resolved']
    );

    // 9. Pagination, filtering & stats
    await request(server, 'POST', '/api/v1/complaints', {
      token: tC1,
      body: {
        title: 'Broken streetlight near College Road',
        description: 'Four LED poles dark near pedestrian crossing.',
        category: 'streetlights',
        ward: 'Ward 07 - Gangapur',
        address: 'College Road, Nashik',
      },
    });
    const paged = await request(server, 'GET', '/api/v1/complaints?page=1&limit=1&status=pending', { token: tSuper });
    assert.equal(paged.status, 200);
    assert.equal(paged.body.data.length, 1);
    assert.equal(paged.body.meta.pagination.total, 1);

    const statsRes = await request(server, 'GET', '/api/v1/complaints/stats', { token: tC1 });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.stats.total, 2);
    assert.equal(statsRes.body.data.stats.resolved, 1);
    assert.equal(statsRes.body.data.stats.pending, 1);
  } finally {
    server.close();
  }
});
