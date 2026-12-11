'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests-only-32chars';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-for-unit-tests-only-32c';

const app = require('../src/app');
const NotificationService = require('../src/notifications/services/NotificationService');
const { NotificationService: NotificationServiceClass } = require('../src/notifications/services/NotificationService');
const NotificationRepository = require('../src/notifications/repositories/NotificationRepository');
const { EmailProvider } = require('../src/notifications/providers/EmailProvider');
const { ComplaintService } = require('../src/complaints/services/ComplaintService');

const IDS = {
  citizen: '11111111-1111-4111-8111-111111111111',
  otherCitizen: '11111111-1111-4111-8111-111111111112',
  operator: '22222222-2222-4222-8222-222222222222',
  deptAdmin: '33333333-3333-4333-8333-333333333333',
  superAdmin: '44444444-4444-4444-8444-444444444444',
  deptA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  complaint1: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
};

function signToken(id, role) {
  return jwt.sign({ sub: id, email: `${role}@nashik.test`, role }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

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

test('NotificationService — events, deduplication, preferences, email abstraction, and failure safety', async (t) => {
  const store = [];
  const prefsStore = new Map();
  let sentEmails = [];

  const mockRepo = {
    getPreferencesMap: async (ids) => {
      const m = new Map();
      for (const id of ids) {
        if (prefsStore.has(id)) m.set(id, prefsStore.get(id));
      }
      return m;
    },
    existsByDedupeKey: async (userId, key) =>
      store.some((n) => n.userId === userId && n.dedupeKey === key),
    createMany: async (records) => {
      const created = records.map((r, idx) => ({
        id: `99999999-9999-4999-8999-${String(store.length + idx + 1).padStart(12, '0')}`,
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
        ...r,
      }));
      store.push(...created);
      return created;
    },
    findDepartmentStaffUserIds: async (_deptId, { adminsOnly = false } = {}) =>
      adminsOnly ? [IDS.deptAdmin] : [IDS.operator, IDS.deptAdmin],
    findSuperAdminUserIds: async () => [IDS.superAdmin],
    findUserEmails: async () => new Map([[IDS.citizen, 'citizen@nashik.test']]),
  };

  const mockEmailProvider = new EmailProvider({
    enabled: true,
    host: 'smtp.test.local',
    from: 'noreply@nashik.test',
    transport: {
      sendMail: async (mail) => {
        sentEmails.push(mail);
      },
    },
  });

  const svc = new NotificationServiceClass({ repo: mockRepo, emailProvider: mockEmailProvider });

  await t.test('creates submission, assignment, and status-change notifications', async () => {
    const complaint = {
      id: IDS.complaint1,
      submittedById: IDS.citizen,
      departmentId: IDS.deptA,
      assignedToId: IDS.operator,
      title: 'Burst pipe at Ramkund',
      status: 'pending',
      severity: 'high',
    };

    await svc.notifyComplaintSubmitted(complaint);
    // Deduplicate second submission call
    await svc.notifyComplaintSubmitted(complaint);

    const citizenSubmit = store.filter((n) => n.userId === IDS.citizen && n.eventKey === 'complaint_submitted');
    assert.equal(citizenSubmit.length, 1);

    const deptStaffNotifs = store.filter((n) => n.eventKey === 'department_new_complaint');
    assert.equal(deptStaffNotifs.length, 2); // operator + deptAdmin

    await svc.notifyComplaintAssigned({
      complaint,
      departmentId: IDS.deptA,
      assignedToId: IDS.operator,
      previousDepartmentId: null,
    });
    assert.ok(store.some((n) => n.userId === IDS.operator && n.eventKey === 'complaint_reassigned'));

    await svc.notifyComplaintStatusChanged({
      complaint,
      previousStatus: 'pending',
      newStatus: 'resolved',
      updatedById: IDS.operator,
    });
    assert.ok(store.some((n) => n.userId === IDS.citizen && n.eventKey === 'complaint_resolved'));
  });

  await t.test('enforces critical AI safety alerts even when user disabled inAppEnabled', async () => {
    prefsStore.set(IDS.superAdmin, {
      complaintUpdates: false,
      assignmentAlerts: false,
      aiCriticalAlerts: false,
      inAppEnabled: false,
      emailEnabled: false,
    });

    await svc.notifyAISeverity({
      complaint: { id: IDS.complaint1, title: 'Gas leak', departmentId: IDS.deptA },
      analysis: { severity: 'Critical', category: 'Gas' },
    });
    // Second call deduplicated
    await svc.notifyAISeverity({
      complaint: { id: IDS.complaint1, title: 'Gas leak', departmentId: IDS.deptA },
      analysis: { severity: 'Critical', category: 'Gas' },
    });

    const criticalForAdmin = store.filter(
      (n) => n.userId === IDS.superAdmin && n.eventKey === 'ai_critical_alert'
    );
    assert.equal(criticalForAdmin.length, 1);
  });

  await t.test('sends optional email when user opts in and never fails complaint workflow on DB error', async () => {
    prefsStore.set(IDS.citizen, {
      complaintUpdates: true,
      assignmentAlerts: true,
      aiCriticalAlerts: true,
      inAppEnabled: true,
      emailEnabled: true,
    });

    await svc.notifyComplaintStatusChanged({
      complaint: { id: IDS.complaint1, submittedById: IDS.citizen, title: 'Status test' },
      previousStatus: 'in_progress',
      newStatus: 'resolved',
      updatedById: IDS.operator,
    });
    assert.ok(sentEmails.length >= 1);

    const brokenNotifSvc = new NotificationServiceClass({
      repo: {
        getPreferencesMap: async () => {
          throw new Error('DB connection lost');
        },
      },
    });
    const compSvc = new ComplaintService(
      {
        createWithHistory: async (payload, userId) => ({
          id: IDS.complaint1,
          ...payload,
          submittedById: userId,
          status: 'pending',
        }),
      },
      null,
      brokenNotifSvc
    );

    const created = await compSvc.createComplaint(
      { title: 'Test', description: 'Test complaint description', category: 'water' },
      { id: IDS.citizen, role: 'citizen' }
    );
    assert.equal(created.id, IDS.complaint1);
  });
});

test('Notification API Endpoints — auth, ownership isolation, pagination, and preferences', async (t) => {
  const originals = { ...NotificationRepository };

  const mockRows = [
    {
      id: 'aaaaaaaa-1111-4111-8111-111111111111',
      userId: IDS.citizen,
      type: 'complaint',
      eventKey: 'complaint_submitted',
      title: 'Complaint Submitted',
      message: 'Your complaint was registered.',
      isRead: false,
      complaintId: IDS.complaint1,
      referenceId: IDS.complaint1,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'bbbbbbbb-2222-4222-8222-222222222222',
      userId: IDS.otherCitizen,
      type: 'complaint',
      eventKey: 'complaint_submitted',
      title: 'Other User Notification',
      message: 'Private to other user.',
      isRead: false,
      complaintId: IDS.complaint1,
      referenceId: IDS.complaint1,
      createdAt: new Date().toISOString(),
    },
  ];
  let prefs = {
    userId: IDS.citizen,
    complaintUpdates: true,
    assignmentAlerts: true,
    aiCriticalAlerts: true,
    inAppEnabled: true,
    emailEnabled: false,
  };

  NotificationRepository.findForUser = async (userId, { page = 1, limit = 20 }) => {
    const filtered = mockRows.filter((r) => r.userId === userId);
    return {
      items: filtered.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total: filtered.length, totalPages: 1 },
    };
  };
  NotificationRepository.countUnread = async (userId) =>
    mockRows.filter((r) => r.userId === userId && !r.isRead).length;
  NotificationRepository.findById = async (id) => mockRows.find((r) => r.id === id) || null;
  NotificationRepository.markRead = async (id, userId) => {
    const row = mockRows.find((r) => r.id === id && r.userId === userId);
    if (!row) return null;
    row.isRead = true;
    row.readAt = new Date().toISOString();
    return row;
  };
  NotificationRepository.markAllRead = async (userId) => {
    let count = 0;
    for (const r of mockRows) {
      if (r.userId === userId && !r.isRead) {
        r.isRead = true;
        count += 1;
      }
    }
    return count;
  };
  NotificationRepository.deleteForUser = async (id, userId) => {
    const idx = mockRows.findIndex((r) => r.id === id && r.userId === userId);
    if (idx === -1) return null;
    const [removed] = mockRows.splice(idx, 1);
    return { id: removed.id };
  };
  NotificationRepository.getPreferences = async () => prefs;
  NotificationRepository.upsertPreferences = async (_uid, updates) => {
    prefs = { ...prefs, ...updates };
    return prefs;
  };

  const server = app.listen(0);
  t.after(() => {
    server.close();
    Object.assign(NotificationRepository, originals);
  });

  const citizenToken = signToken(IDS.citizen, 'citizen');
  const otherToken = signToken(IDS.otherCitizen, 'citizen');
  const adminToken = signToken(IDS.superAdmin, 'super_admin');

  await t.test('rejects unauthenticated access with 401 and invalid UUID with 400', async () => {
    const r1 = await request(server, 'GET', '/api/v1/notifications');
    assert.equal(r1.status, 401);

    const r2 = await request(server, 'PATCH', '/api/v1/notifications/not-a-uuid/read', {
      token: citizenToken,
    });
    assert.equal(r2.status, 400);
  });

  await t.test('lists own notifications, reads unread count, and denies cross-user access (403)', async () => {
    const list = await request(server, 'GET', '/api/v1/notifications?page=1&limit=10', {
      token: citizenToken,
    });
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);

    const count = await request(server, 'GET', '/api/v1/notifications/unread-count', {
      token: citizenToken,
    });
    assert.equal(count.status, 200);
    assert.equal(count.body.data.unreadCount, 1);

    // Other citizen and even super_admin cannot mark citizen's private notification read
    const cross1 = await request(
      server,
      'PATCH',
      '/api/v1/notifications/aaaaaaaa-1111-4111-8111-111111111111/read',
      { token: otherToken }
    );
    assert.equal(cross1.status, 403);

    const crossAdmin = await request(
      server,
      'PATCH',
      '/api/v1/notifications/aaaaaaaa-1111-4111-8111-111111111111/read',
      { token: adminToken }
    );
    assert.equal(crossAdmin.status, 403);

    const markOne = await request(
      server,
      'PATCH',
      '/api/v1/notifications/aaaaaaaa-1111-4111-8111-111111111111/read',
      { token: citizenToken }
    );
    assert.equal(markOne.status, 200);
    assert.equal(markOne.body.data.notification.isRead, true);

    const markAll = await request(server, 'PATCH', '/api/v1/notifications/read-all', {
      token: citizenToken,
    });
    assert.equal(markAll.status, 200);
  });

  await t.test('supports preferences GET/PATCH and enforces critical AI safety flag', async () => {
    const g = await request(server, 'GET', '/api/v1/notifications/preferences', {
      token: citizenToken,
    });
    assert.equal(g.status, 200);
    assert.equal(g.body.data.preferences.emailService.configured, false);

    const p = await request(server, 'PATCH', '/api/v1/notifications/preferences', {
      token: citizenToken,
      body: { complaintUpdates: false, aiCriticalAlerts: false },
    });
    assert.equal(p.status, 200);
    assert.equal(p.body.data.preferences.complaintUpdates, false);
    assert.equal(p.body.data.preferences.aiCriticalAlerts, true); // Forced true for safety!

    const del = await request(
      server,
      'DELETE',
      '/api/v1/notifications/aaaaaaaa-1111-4111-8111-111111111111',
      { token: citizenToken }
    );
    assert.equal(del.status, 200);
  });
});
