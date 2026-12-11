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
  complaintAiAnalysis,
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
        name: `AI E2E Citizen ${tag}`,
        email: `ai.citizen.${tag}@nashik.test`,
        role: 'citizen',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(citizen.id);

    const [operator] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `AI E2E Operator ${tag}`,
        email: `ai.operator.${tag}@nashik.test`,
        role: 'department_operator',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(operator.id);

    const [superAdmin] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `AI E2E Admin ${tag}`,
        email: `ai.admin.${tag}@nashik.test`,
        role: 'super_admin',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(superAdmin.id);

    const [dept] = await db
      .insert(departments)
      .values({
        name: `AI Water Supply ${tag}`,
        description: 'Municipal water supply and pipeline maintenance',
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
    const superAdminToken = signToken(superAdmin);

    // 1. Submit complaint via API (succeeds immediately even if GEMINI_API_KEY is missing)
    const createRes = await request(server, 'POST', '/api/v1/complaints', {
      token: citizenToken,
      body: {
        title: `AI E2E Water Pipe Leak ${tag}`,
        description: 'Major drinking water pipe leak flooding the street near Ramkund.',
        category: 'water',
        ward: 'Panchavati',
        address: 'Ramkund Ghat Road',
        severity: 'high',
        priority: 'high',
      },
    });
    assert.equal(createRes.status, 201);
    const complaintId = createRes.body.data.complaint.id;
    createdComplaintIds.push(complaintId);

    // Assign complaint to test department so operator can review it
    await db
      .update(complaints)
      .set({ departmentId: dept.id })
      .where(eq(complaints.id, complaintId));

    // Wait briefly for non-blocking background AI persistence
    let aiRows = [];
    for (let i = 0; i < 15; i++) {
      aiRows = await db
        .select()
        .from(complaintAiAnalysis)
        .where(eq(complaintAiAnalysis.complaintId, complaintId));
      if (aiRows.length > 0) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(aiRows.length === 1, 'Expected AI analysis row persisted in nashik_complaint_ai_analysis');

    // 2. Citizen view strips internal reasoning
    const citizenAi = await request(server, 'GET', `/api/v1/ai/complaints/${complaintId}/analysis`, {
      token: citizenToken,
    });
    assert.equal(citizenAi.status, 200);
    assert.equal(citizenAi.body.data.analysis.isAdvisory, true);
    assert.equal('reasoning' in citizenAi.body.data.analysis, false);

    // 3. Operator view includes reasoning and can review/correct
    const opAi = await request(server, 'GET', `/api/v1/ai/complaints/${complaintId}/analysis`, {
      token: operatorToken,
    });
    assert.equal(opAi.status, 200);
    assert.ok(opAi.body.data.analysis.reasoning);

    const reviewRes = await request(server, 'PATCH', `/api/v1/ai/complaints/${complaintId}/review`, {
      token: operatorToken,
      body: {
        reviewStatus: 'corrected',
        reviewedSeverity: 'Critical',
        reviewedDepartmentId: dept.id,
        reviewNotes: 'Confirmed urgent mainline rupture in live E2E test.',
      },
    });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.data.analysis.reviewStatus, 'corrected');
    assert.equal(reviewRes.body.data.analysis.reviewedSeverity, 'Critical');

    // 4. Super Admin metrics
    const metricsRes = await request(server, 'GET', '/api/v1/ai/admin/metrics', {
      token: superAdminToken,
    });
    assert.equal(metricsRes.status, 200);
    assert.ok(metricsRes.body.data.metrics.totalAnalyses >= 1);

    console.log(
      `LIVE SUPABASE AI E2E PASS: complaint=${complaintId}, processingStatus=${aiRows[0].processingStatus}, geminiConfigured=${metricsRes.body.data.metrics.service.configured}`
    );
  } finally {
    if (createdComplaintIds.length > 0) {
      await db.delete(complaintAiAnalysis).where(inArray(complaintAiAnalysis.complaintId, createdComplaintIds));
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
  console.error('LIVE SUPABASE AI E2E FAIL:', err);
  process.exit(1);
});
