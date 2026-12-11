'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests-only-32chars';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-for-unit-tests-only-32c';

const app = require('../src/app');
const DepartmentRepository = require('../src/departments/repositories/DepartmentRepository');
const ComplaintRepository = require('../src/complaints/repositories/ComplaintRepository');
const AdminRepository = require('../src/admin/repositories/AdminRepository');

const IDS = {
  citizen: '11111111-1111-4111-8111-111111111111',
  operator: '22222222-2222-4222-8222-222222222222',
  deptAdmin: '33333333-3333-4333-8333-333333333333',
  superAdmin: '44444444-4444-4444-8444-444444444444',
  deptWater: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  deptRoads: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  complaint1: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
};

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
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
        res.on('data', (chunk) => {
          raw += chunk;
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

test('Department & Admin APIs — RBAC, isolation, validation, and responses', async (t) => {
  const originals = {
    dept: { ...DepartmentRepository },
    comp: { ...ComplaintRepository },
    admin: { ...AdminRepository },
  };

  const mockDepts = [
    {
      id: IDS.deptWater,
      name: 'Water Supply',
      description: 'Municipal water works',
      headId: IDS.deptAdmin,
      headName: 'Dept Admin',
      memberCount: 2,
      stats: { total: 2, pending: 1, in_progress: 0, resolved: 1 },
    },
    {
      id: IDS.deptRoads,
      name: 'Roads & Traffic',
      description: 'Road maintenance',
      headId: null,
      headName: null,
      memberCount: 1,
      stats: { total: 0, pending: 0, in_progress: 0, resolved: 0 },
    },
  ];

  const mockUsers = [
    {
      id: IDS.citizen,
      name: 'Citizen User',
      email: 'citizen@nashik.test',
      phone: '9999999991',
      role: 'citizen',
      isVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: IDS.operator,
      name: 'Water Operator',
      email: 'operator@nashik.test',
      phone: '9999999992',
      role: 'department_operator',
      isVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: IDS.deptAdmin,
      name: 'Dept Admin',
      email: 'deptadmin@nashik.test',
      phone: '9999999993',
      role: 'department_admin',
      isVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: IDS.superAdmin,
      name: 'Super Admin',
      email: 'superadmin@nashik.test',
      phone: '9999999994',
      role: 'super_admin',
      isVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  // Stub DepartmentRepository
  DepartmentRepository.findAll = async () => mockDepts;
  DepartmentRepository.findById = async (id) => mockDepts.find((d) => d.id === id) || null;
  DepartmentRepository.findUserDepartments = async (userId) =>
    userId === IDS.operator || userId === IDS.deptAdmin
      ? [{ id: IDS.deptWater, name: 'Water Supply', description: 'Municipal water works', memberRole: 'operator' }]
      : [];
  DepartmentRepository.findMembers = async (deptId) =>
    deptId === IDS.deptWater
      ? [{ userId: IDS.operator, name: 'Water Operator', email: 'operator@nashik.test', role: 'department_operator', memberRole: 'operator' }]
      : [];
  DepartmentRepository.getStats = async () => ({
    total: 2,
    pending: 1,
    in_progress: 0,
    resolved: 1,
    rejected: 0,
    closed: 0,
  });
  DepartmentRepository.getPerformance = async () => ({
    total: 2,
    resolved: 1,
    resolutionRate: 50,
    avgResolutionHours: 12.5,
  });
  DepartmentRepository.findAssignments = async (complaintId) => [
    { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', complaintId, assignedToId: IDS.operator, assignedToName: 'Water Operator', notes: 'Assigned' },
  ];
  DepartmentRepository.addInternalNote = async ({ complaintId, userId, message, currentStatus }) => ({
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    complaintId,
    userId,
    eventType: 'INTERNAL_NOTE',
    visibility: 'STAFF',
    statusSnapshot: currentStatus,
    message,
  });

  // Stub ComplaintRepository
  ComplaintRepository.getUserDepartmentIds = async (userId) =>
    userId === IDS.operator || userId === IDS.deptAdmin ? [IDS.deptWater] : [];
  ComplaintRepository.findAll = async () => ({
    items: [{ id: IDS.complaint1, title: 'Leakage near Ramkund', departmentId: IDS.deptWater, status: 'pending' }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ComplaintRepository.findById = async (id) =>
    id === IDS.complaint1
      ? { id: IDS.complaint1, title: 'Leakage near Ramkund', departmentId: IDS.deptWater, status: 'pending' }
      : null;

  // Stub AdminRepository
  AdminRepository.getOverview = async () => ({
    totalUsers: mockUsers.length,
    usersByRole: { citizen: 1, department_operator: 1, department_admin: 1, super_admin: 1 },
    totalDepartments: mockDepts.length,
    totalComplaints: 2,
    complaintsByStatus: { pending: 1, in_progress: 0, resolved: 1, rejected: 0, closed: 0 },
    complaintsBySeverity: { high: 1, medium: 1 },
  });
  AdminRepository.findUsers = async () => ({
    items: mockUsers,
    pagination: { page: 1, limit: 20, total: mockUsers.length, totalPages: 1 },
  });
  AdminRepository.findUserById = async (id) => mockUsers.find((u) => u.id === id) || null;
  AdminRepository.updateUserRole = async (id, role) => {
    const user = mockUsers.find((u) => u.id === id);
    if (!user) return null;
    user.role = role;
    return user;
  };
  AdminRepository.findDepartments = async () => mockDepts;
  AdminRepository.findDepartmentById = async (id) => mockDepts.find((d) => d.id === id) || null;
  AdminRepository.createDepartment = async ({ name, description, headId }) => {
    const created = {
      id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      name,
      description,
      headId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockDepts.push(created);
    return created;
  };
  AdminRepository.updateDepartment = async (id, updates) => {
    const dept = mockDepts.find((d) => d.id === id);
    if (!dept) return null;
    Object.assign(dept, updates);
    return dept;
  };
  AdminRepository.findComplaints = async () => ({
    items: [{ id: IDS.complaint1, title: 'Leakage near Ramkund', departmentId: IDS.deptWater, status: 'pending' }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  AdminRepository.findActivity = async () => ({
    items: [{ id: '1', complaintId: IDS.complaint1, eventType: 'STATUS_CHANGE', message: 'Status moved to in_progress', actorName: 'Dept Admin', actorRole: 'department_admin' }],
    pagination: { page: 1, limit: 30, total: 1, totalPages: 1 },
  });

  const server = app.listen(0);
  t.after(() => {
    server.close();
    Object.assign(DepartmentRepository, originals.dept);
    Object.assign(ComplaintRepository, originals.comp);
    Object.assign(AdminRepository, originals.admin);
  });

  const citizenToken = signToken(mockUsers[0]);
  const operatorToken = signToken(mockUsers[1]);
  const deptAdminToken = signToken(mockUsers[2]);
  const superAdminToken = signToken(mockUsers[3]);

  await t.test('rejects unauthenticated access with 401', async () => {
    const r1 = await request(server, 'GET', '/api/v1/departments/me');
    assert.equal(r1.status, 401);
    const r2 = await request(server, 'GET', '/api/v1/admin/overview');
    assert.equal(r2.status, 401);
  });

  await t.test('rejects citizen access to department and admin endpoints with 403', async () => {
    const r1 = await request(server, 'GET', '/api/v1/departments/me', { token: citizenToken });
    assert.equal(r1.status, 403);
    const r2 = await request(server, 'GET', `/api/v1/departments/${IDS.deptWater}/stats`, { token: citizenToken });
    assert.equal(r2.status, 403);
    const r3 = await request(server, 'GET', '/api/v1/admin/overview', { token: citizenToken });
    assert.equal(r3.status, 403);
  });

  await t.test('allows department_operator on own department and blocks cross-department & admin access', async () => {
    const me = await request(server, 'GET', '/api/v1/departments/me', { token: operatorToken });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.departments.length, 1);

    const ownStats = await request(server, 'GET', `/api/v1/departments/${IDS.deptWater}/stats`, { token: operatorToken });
    assert.equal(ownStats.status, 200);
    assert.equal(ownStats.body.data.stats.total, 2);

    const ownPerf = await request(server, 'GET', `/api/v1/departments/${IDS.deptWater}/performance`, { token: operatorToken });
    assert.equal(ownPerf.status, 200);
    assert.equal(ownPerf.body.data.performance.resolutionRate, 50);

    const ownQueue = await request(server, 'GET', `/api/v1/departments/${IDS.deptWater}/complaints`, { token: operatorToken });
    assert.equal(ownQueue.status, 200);
    assert.equal(ownQueue.body.data.length, 1);

    const note = await request(server, 'POST', `/api/v1/departments/${IDS.deptWater}/complaints/${IDS.complaint1}/notes`, {
      token: operatorToken,
      body: { message: 'Inspecting valve pressure on site.' },
    });
    assert.equal(note.status, 201);
    assert.equal(note.body.data.note.visibility, 'STAFF');

    const crossDept = await request(server, 'GET', `/api/v1/departments/${IDS.deptRoads}/stats`, { token: operatorToken });
    assert.equal(crossDept.status, 403);

    const adminAttempt = await request(server, 'GET', '/api/v1/admin/users', { token: operatorToken });
    assert.equal(adminAttempt.status, 403);
  });

  await t.test('allows department_admin on own department members and assignments, blocks admin routes', async () => {
    const members = await request(server, 'GET', `/api/v1/departments/${IDS.deptWater}/members`, { token: deptAdminToken });
    assert.equal(members.status, 200);
    assert.equal(members.body.data.members.length, 1);

    const assignments = await request(
      server,
      'GET',
      `/api/v1/departments/${IDS.deptWater}/complaints/${IDS.complaint1}/assignments`,
      { token: deptAdminToken }
    );
    assert.equal(assignments.status, 200);
    assert.equal(assignments.body.data.assignments.length, 1);

    const adminAttempt = await request(server, 'GET', '/api/v1/admin/overview', { token: deptAdminToken });
    assert.equal(adminAttempt.status, 403);
  });

  await t.test('allows super_admin full admin operations and never exposes password hashes', async () => {
    const ov = await request(server, 'GET', '/api/v1/admin/overview', { token: superAdminToken });
    assert.equal(ov.status, 200);
    assert.equal(ov.body.data.overview.totalUsers, 4);

    const users = await request(server, 'GET', '/api/v1/admin/users', { token: superAdminToken });
    assert.equal(users.status, 200);
    assert.equal(users.body.data.length, 4);
    for (const u of users.body.data) {
      assert.equal('passwordHash' in u, false);
      assert.equal('password' in u, false);
    }

    const roleUpdate = await request(server, 'PATCH', `/api/v1/admin/users/${IDS.citizen}/role`, {
      token: superAdminToken,
      body: { role: 'tourist' },
    });
    assert.equal(roleUpdate.status, 200);
    assert.equal(roleUpdate.body.data.user.role, 'tourist');

    const selfDemote = await request(server, 'PATCH', `/api/v1/admin/users/${IDS.superAdmin}/role`, {
      token: superAdminToken,
      body: { role: 'citizen' },
    });
    assert.equal(selfDemote.status, 400);

    const createDept = await request(server, 'POST', '/api/v1/admin/departments', {
      token: superAdminToken,
      body: { name: 'Sanitation & Solid Waste', description: 'City waste management' },
    });
    assert.equal(createDept.status, 201);
    assert.equal(createDept.body.data.department.name, 'Sanitation & Solid Waste');

    const patchDept = await request(server, 'PATCH', `/api/v1/admin/departments/${IDS.deptRoads}`, {
      token: superAdminToken,
      body: { description: 'Updated road division' },
    });
    assert.equal(patchDept.status, 200);
    assert.equal(patchDept.body.data.department.description, 'Updated road division');

    const complaints = await request(server, 'GET', '/api/v1/admin/complaints', { token: superAdminToken });
    assert.equal(complaints.status, 200);

    const activity = await request(server, 'GET', '/api/v1/admin/activity', { token: superAdminToken });
    assert.equal(activity.status, 200);
    assert.equal(activity.body.data.length, 1);

    const invalidUuid = await request(server, 'GET', '/api/v1/admin/users/not-a-uuid', { token: superAdminToken });
    assert.equal(invalidUuid.status, 400);
  });
});
