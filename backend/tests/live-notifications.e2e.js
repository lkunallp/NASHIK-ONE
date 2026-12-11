'use strict';

require('dotenv').config();
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { eq, inArray } = require('drizzle-orm');

const DatabaseManager = require('../src/database/connection');
const app = require('../src/app');
const NotificationService = require('../src/notifications/services/NotificationService');
const {
  users,
  departments,
  departmentMembers,
  complaints,
  complaintUpdates,
  complaintAssignments,
  complaintAiAnalysis,
  notifications,
  notificationPreferences,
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

async function waitForNotifs(db, userId, minCount) {
  for (let i = 0; i < 20; i++) {
    const rows = await db.select().from(notifications).where(eq(notifications.userId, userId));
    if (rows.length >= minCount) return rows;
    await new Promise((r) => setTimeout(r, 150));
  }
  return db.select().from(notifications).where(eq(notifications.userId, userId));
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
        name: `Notif Citizen ${tag}`,
        email: `notif.citizen.${tag}@nashik.test`,
        role: 'citizen',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(citizen.id);

    const [operator] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `Notif Operator ${tag}`,
        email: `notif.operator.${tag}@nashik.test`,
        role: 'department_operator',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(operator.id);

    const [superAdmin] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `Notif Admin ${tag}`,
        email: `notif.admin.${tag}@nashik.test`,
        role: 'super_admin',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(superAdmin.id);

    const [dept] = await db
      .insert(departments)
      .values({
        name: `Notif Water Dept ${tag}`,
        description: 'Notification E2E test department',
      })
      .returning();
    createdDeptIds.push(dept.id);

    await db.insert(departmentMembers).values({
      departmentId: dept.id,
      userId: operator.id,
      role: 'staff',
    });

    const citizenToken = signToken(citizen);
    const operatorToken = signToken(operator);
    const adminToken = signToken(superAdmin);

    // 1. Citizen submits complaint -> notification persisted
    const createRes = await request(server, 'POST', '/api/v1/complaints', {
      token: citizenToken,
      body: {
        title: `Notif Pipe Rupture ${tag}`,
        description: 'Live notification E2E complaint submission.',
        category: 'water',
        ward: 'Panchavati',
        address: 'Ramkund Road',
        severity: 'high',
        priority: 'high',
      },
    });
    assert.equal(createRes.status, 201);
    const complaintId = createRes.body.data.complaint.id;
    createdComplaintIds.push(complaintId);

    const citizenNotifs1 = await waitForNotifs(db, citizen.id, 1);
    assert.ok(citizenNotifs1.some((n) => n.eventKey === 'complaint_submitted'));

    // 2. Super Admin assigns complaint to operator & dept -> operator notified
    const assignRes = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/assign`, {
      token: adminToken,
      body: { departmentId: dept.id, assignedToId: operator.id, reason: 'E2E dispatch' },
    });
    assert.equal(assignRes.status, 200);

    const opNotifs = await waitForNotifs(db, operator.id, 1);
    assert.ok(opNotifs.some((n) => n.complaintId === complaintId));

    // 3. Operator updates status -> citizen notified
    const statusRes = await request(server, 'PATCH', `/api/v1/complaints/${complaintId}/status`, {
      token: operatorToken,
      body: { status: 'in_progress', notes: 'Crew on site' },
    });
    assert.equal(statusRes.status, 200);

    const citizenNotifs2 = await waitForNotifs(db, citizen.id, 3);
    assert.ok(citizenNotifs2.some((n) => n.eventKey === 'complaint_status_changed'));

    // 4. Critical AI alert -> operator & super_admin notified (deduplicated)
    await NotificationService.notifyAISeverity({
      complaint: { id: complaintId, title: `Notif Pipe Rupture ${tag}`, departmentId: dept.id },
      analysis: { severity: 'Critical', category: 'Water' },
    });
    await NotificationService.notifyAISeverity({
      complaint: { id: complaintId, title: `Notif Pipe Rupture ${tag}`, departmentId: dept.id },
      analysis: { severity: 'Critical', category: 'Water' },
    });
    const opCritical = await db.select().from(notifications).where(eq(notifications.userId, operator.id));
    assert.equal(opCritical.filter((n) => n.eventKey === 'ai_critical_alert').length, 1);

    // 5. Cross-user denial (403)
    const citizenNotifId = citizenNotifs1[0].id;
    const crossRead = await request(server, 'PATCH', `/api/v1/notifications/${citizenNotifId}/read`, {
      token: operatorToken,
    });
    assert.equal(crossRead.status, 403);

    // 6. Unread count, mark read, mark all read, and preferences
    const unreadBefore = await request(server, 'GET', '/api/v1/notifications/unread-count', {
      token: citizenToken,
    });
    assert.equal(unreadBefore.status, 200);
    assert.ok(unreadBefore.body.data.unreadCount >= 2);

    const readOne = await request(server, 'PATCH', `/api/v1/notifications/${citizenNotifId}/read`, {
      token: citizenToken,
    });
    assert.equal(readOne.status, 200);
    assert.equal(readOne.body.data.notification.isRead, true);

    const readAll = await request(server, 'PATCH', '/api/v1/notifications/read-all', {
      token: citizenToken,
    });
    assert.equal(readAll.status, 200);

    const unreadAfter = await request(server, 'GET', '/api/v1/notifications/unread-count', {
      token: citizenToken,
    });
    assert.equal(unreadAfter.body.data.unreadCount, 0);

    const prefPatch = await request(server, 'PATCH', '/api/v1/notifications/preferences', {
      token: citizenToken,
      body: { complaintUpdates: false, emailEnabled: true, aiCriticalAlerts: false },
    });
    assert.equal(prefPatch.status, 200);
    assert.equal(prefPatch.body.data.preferences.aiCriticalAlerts, true);

    console.log('LIVE SUPABASE NOTIFICATIONS E2E PASS: All notification flows verified.');
  } finally {
    if (createdUserIds.length > 0) {
      await db.delete(notifications).where(inArray(notifications.userId, createdUserIds));
      await db.delete(notificationPreferences).where(inArray(notificationPreferences.userId, createdUserIds));
    }
    if (createdComplaintIds.length > 0) {
      await db.delete(complaintAiAnalysis).where(inArray(complaintAiAnalysis.complaintId, createdComplaintIds));
      await db.delete(complaintAssignments).where(inArray(complaintAssignments.complaintId, createdComplaintIds));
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
  console.error('LIVE SUPABASE NOTIFICATIONS E2E FAIL:', err);
  process.exit(1);
});
