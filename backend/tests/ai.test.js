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
const { GeminiProvider, GeminiProviderError } = require('../src/ai/providers/GeminiProvider');
const ComplaintAIValidator = require('../src/ai/validators/ComplaintAIValidator');
const ComplaintAIService = require('../src/ai/services/ComplaintAIService');
const { ComplaintAIService: ComplaintAIServiceClass } = require('../src/ai/services/ComplaintAIService');
const ComplaintAIRepository = require('../src/ai/repositories/ComplaintAIRepository');
const ComplaintRepository = require('../src/complaints/repositories/ComplaintRepository');
const DepartmentRepository = require('../src/departments/repositories/DepartmentRepository');
const { ComplaintService } = require('../src/complaints/services/ComplaintService');

const IDS = {
  citizen: '11111111-1111-4111-8111-111111111111',
  otherCitizen: '11111111-1111-4111-8111-111111111112',
  operatorA: '22222222-2222-4222-8222-222222222222',
  operatorB: '22222222-2222-4222-8222-222222222223',
  deptAdmin: '33333333-3333-4333-8333-333333333333',
  superAdmin: '44444444-4444-4444-8444-444444444444',
  deptA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  deptB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  complaint1: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  analysis1: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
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

test('GeminiProvider & ComplaintAIValidator — responses, errors, safety, and fallbacks', async (t) => {
  await t.test('throws AI_KEY_MISSING when API key is empty', async () => {
    const provider = new GeminiProvider({ apiKey: '' });
    await assert.rejects(
      () => provider.analyzeComplaint('test'),
      (err) => err instanceof GeminiProviderError && err.code === 'AI_KEY_MISSING'
    );
  });

  await t.test('parses valid Gemini JSON response', async () => {
    const provider = new GeminiProvider({
      apiKey: 'mock-key',
      clientFactory: () => ({
        getGenerativeModel: () => ({
          generateContent: async () => ({
            response: {
              text: () =>
                JSON.stringify({
                  category: 'Fire',
                  severity: 'Critical',
                  recommendedDepartmentId: IDS.deptA,
                  recommendedDepartmentName: 'Fire & Emergency',
                  confidence: 0.95,
                  summary: 'Transformer fire reported.',
                  reasoning: 'Active flames pose life safety risk.',
                  recommendedAction: 'Alert fire team.',
                  requiresHumanReview: true,
                }),
            },
          }),
        }),
      }),
    });

    const res = await provider.analyzeComplaint('prompt');
    assert.equal(res.category, 'Fire');
    assert.equal(res.severity, 'Critical');
  });

  await t.test('rejects invalid JSON, timeout, rate limit (429), and unavailable model', async () => {
    const badJsonProvider = new GeminiProvider({
      apiKey: 'mock-key',
      clientFactory: () => ({
        getGenerativeModel: () => ({
          generateContent: async () => ({ response: { text: () => 'not-json' } }),
        }),
      }),
    });
    await assert.rejects(
      () => badJsonProvider.analyzeComplaint('p'),
      (e) => e.code === 'AI_INVALID_JSON'
    );

    const timeoutProvider = new GeminiProvider({
      apiKey: 'mock-key',
      timeoutMs: 15,
      clientFactory: () => ({
        getGenerativeModel: () => ({
          generateContent: () => new Promise((resolve) => setTimeout(resolve, 100)),
        }),
      }),
    });
    await assert.rejects(
      () => timeoutProvider.analyzeComplaint('p'),
      (e) => e.code === 'AI_TIMEOUT'
    );

    const rateLimitProvider = new GeminiProvider({
      apiKey: 'mock-key',
      clientFactory: () => ({
        getGenerativeModel: () => ({
          generateContent: async () => {
            const err = new Error('429 Too Many Requests quota exceeded');
            err.status = 429;
            throw err;
          },
        }),
      }),
    });
    await assert.rejects(
      () => rateLimitProvider.analyzeComplaint('p'),
      (e) => e.code === 'AI_RATE_LIMITED'
    );

    const unavailableProvider = new GeminiProvider({
      apiKey: 'mock-key',
      clientFactory: () => ({
        getGenerativeModel: () => ({
          generateContent: async () => {
            throw new Error('network unavailable');
          },
        }),
      }),
    });
    await assert.rejects(
      () => unavailableProvider.analyzeComplaint('p'),
      (e) => e.code === 'AI_UNAVAILABLE'
    );
  });

  await t.test('validates unexpected categories, fake department IDs, missing fields, and emergency dispatch claims', () => {
    const depts = [{ id: IDS.deptA, name: 'Water Supply' }];
    const validated = ComplaintAIValidator.validateAIOutput(
      {
        category: 'Alien Invasion',
        severity: 'Unknown',
        recommendedDepartmentId: '99999999-9999-4999-8999-999999999999',
        recommendedDepartmentName: 'Invented Dept',
        confidence: 0.4,
        recommendedAction: 'Emergency services have been contacted and ambulance dispatched.',
      },
      depts
    );

    assert.equal(validated.category, 'Other civic issues');
    assert.equal(validated.severity, 'Medium');
    assert.equal(validated.recommendedDepartmentId, null);
    assert.equal(validated.recommendedDepartmentName, null);
    assert.equal(validated.requiresHumanReview, true);
    assert.equal(validated.recommendedAction.includes('have been contacted'), false);
  });

  await t.test('ComplaintService persists complaint even when AI fails', async () => {
    const fakeRepo = {
      createWithHistory: async (payload, userId) => ({
        id: IDS.complaint1,
        ...payload,
        submittedById: userId,
        status: 'pending',
      }),
    };
    const failingAiService = new ComplaintAIServiceClass({
      provider: new GeminiProvider({ apiKey: '' }),
      aiRepo: {
        findLatestByComplaintId: async () => null,
        createAnalysis: async () => {
          throw new Error('DB down');
        },
      },
      deptRepo: { findAll: async () => [] },
    });

    const svc = new ComplaintService(fakeRepo, failingAiService);
    const created = await svc.createComplaint(
      { title: 'Broken pipe', description: 'Water leaking on road', category: 'water' },
      { id: IDS.citizen, role: 'citizen' }
    );
    assert.equal(created.id, IDS.complaint1);
    assert.equal(created.status, 'pending');
  });
});

test('AI API Endpoints — workflow, deduplication, human review, and RBAC', async (t) => {
  const originals = {
    aiRepo: { ...ComplaintAIRepository },
    compRepo: { ...ComplaintRepository },
    deptRepo: { ...DepartmentRepository },
    provider: ComplaintAIService.provider,
  };

  let persistedAnalysis = null;
  let aiCallCount = 0;

  const mockDepts = [
    { id: IDS.deptA, name: 'Water Supply', description: 'Water pipes & supply' },
    { id: IDS.deptB, name: 'Roads & Traffic', description: 'Road maintenance' },
  ];

  const mockComplaint = {
    id: IDS.complaint1,
    submittedById: IDS.citizen,
    departmentId: IDS.deptA,
    title: 'Major water main burst near Panchavati',
    description: 'Water flooding the street and disrupting supply.',
    category: 'water',
    ward: 'Panchavati',
    address: 'Panchavati Road',
    status: 'pending',
  };

  ComplaintAIService.provider = new GeminiProvider({
    apiKey: 'mock-key',
    clientFactory: () => ({
      getGenerativeModel: () => ({
        generateContent: async () => {
          aiCallCount += 1;
          return {
            response: {
              text: () =>
                JSON.stringify({
                  category: 'Water',
                  severity: 'High',
                  recommendedDepartmentId: IDS.deptA,
                  recommendedDepartmentName: 'Water Supply',
                  confidence: 0.91,
                  summary: 'Major water main burst in Panchavati.',
                  reasoning: 'Active pipe burst affecting municipal supply.',
                  recommendedAction: 'Dispatch water maintenance crew for valve inspection.',
                  requiresHumanReview: true,
                }),
            },
          };
        },
      }),
    }),
  });

  DepartmentRepository.findAll = async () => mockDepts;
  DepartmentRepository.findById = async (id) => mockDepts.find((d) => d.id === id) || null;
  ComplaintRepository.findById = async (id) => (id === IDS.complaint1 ? mockComplaint : null);
  ComplaintRepository.getUserDepartmentIds = async (userId) => {
    if (userId === IDS.operatorA || userId === IDS.deptAdmin) return [IDS.deptA];
    if (userId === IDS.operatorB) return [IDS.deptB];
    return [];
  };

  ComplaintAIRepository.findLatestByComplaintId = async (cid) =>
    cid === IDS.complaint1 ? persistedAnalysis : null;
  ComplaintAIRepository.createAnalysis = async (data) => {
    persistedAnalysis = {
      id: IDS.analysis1,
      ...data,
      department: data.recommendedDepartmentName || null,
      reviewedById: null,
      reviewedCategory: null,
      reviewedSeverity: null,
      reviewedDepartmentId: null,
      reviewNotes: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return persistedAnalysis;
  };
  ComplaintAIRepository.updateReview = async (id, reviewData) => {
    if (!persistedAnalysis || persistedAnalysis.id !== id) return null;
    persistedAnalysis = {
      ...persistedAnalysis,
      ...reviewData,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return persistedAnalysis;
  };
  ComplaintAIRepository.getAdminStats = async () => ({
    totalAnalyses: persistedAnalysis ? 1 : 0,
    humanReviewPending: persistedAnalysis?.reviewStatus === 'pending' ? 1 : 0,
    severityDistribution: { High: 1 },
    categoryDistribution: { Water: 1 },
    reviewStatusCounts: { [persistedAnalysis?.reviewStatus || 'pending']: 1 },
    processingStatusCounts: { completed: 1 },
  });

  const server = app.listen(0);
  t.after(() => {
    server.close();
    Object.assign(ComplaintAIRepository, originals.aiRepo);
    Object.assign(ComplaintRepository, originals.compRepo);
    Object.assign(DepartmentRepository, originals.deptRepo);
    ComplaintAIService.provider = originals.provider;
  });

  const citizenToken = signToken(IDS.citizen, 'citizen');
  const otherCitizenToken = signToken(IDS.otherCitizen, 'citizen');
  const operatorAToken = signToken(IDS.operatorA, 'department_operator');
  const operatorBToken = signToken(IDS.operatorB, 'department_operator');
  const deptAdminToken = signToken(IDS.deptAdmin, 'department_admin');
  const superAdminToken = signToken(IDS.superAdmin, 'super_admin');

  await t.test('rejects unauthenticated requests with 401', async () => {
    const r = await request(server, 'GET', `/api/v1/ai/complaints/${IDS.complaint1}/analysis`);
    assert.equal(r.status, 401);
  });

  await t.test('persists analysis once and deduplicates repeated analyze calls', async () => {
    const r1 = await request(server, 'POST', '/api/v1/ai/analyze-complaint', {
      token: citizenToken,
      body: { complaintId: IDS.complaint1 },
    });
    assert.equal(r1.status, 200);
    assert.equal(r1.body.data.deduplicated, false);
    assert.equal(aiCallCount, 1);
    assert.equal('reasoning' in r1.body.data.analysis, false);

    const r2 = await request(server, 'POST', '/api/v1/ai/analyze-complaint', {
      token: citizenToken,
      body: { complaintId: IDS.complaint1 },
    });
    assert.equal(r2.status, 200);
    assert.equal(r2.body.data.deduplicated, true);
    assert.equal(aiCallCount, 1);
  });

  await t.test('enforces citizen privacy, cross-department 403, and staff reanalysis/review', async () => {
    const citizenGet = await request(server, 'GET', `/api/v1/ai/complaints/${IDS.complaint1}/analysis`, {
      token: citizenToken,
    });
    assert.equal(citizenGet.status, 200);
    assert.equal('reasoning' in citizenGet.body.data.analysis, false);

    const otherCitizenGet = await request(server, 'GET', `/api/v1/ai/complaints/${IDS.complaint1}/analysis`, {
      token: otherCitizenToken,
    });
    assert.equal(otherCitizenGet.status, 403);

    const otherDeptGet = await request(server, 'GET', `/api/v1/ai/complaints/${IDS.complaint1}/analysis`, {
      token: operatorBToken,
    });
    assert.equal(otherDeptGet.status, 403);

    const citizenReanalyze = await request(server, 'POST', `/api/v1/ai/complaints/${IDS.complaint1}/reanalyze`, {
      token: citizenToken,
    });
    assert.equal(citizenReanalyze.status, 403);

    const operatorAGet = await request(server, 'GET', `/api/v1/ai/complaints/${IDS.complaint1}/analysis`, {
      token: operatorAToken,
    });
    assert.equal(operatorAGet.status, 200);
    assert.ok(operatorAGet.body.data.analysis.reasoning);

    const deptAdminReanalyze = await request(server, 'POST', `/api/v1/ai/complaints/${IDS.complaint1}/reanalyze`, {
      token: deptAdminToken,
    });
    assert.equal(deptAdminReanalyze.status, 200);
    assert.equal(aiCallCount, 2);

    const reviewRes = await request(server, 'PATCH', `/api/v1/ai/complaints/${IDS.complaint1}/review`, {
      token: operatorAToken,
      body: {
        reviewStatus: 'corrected',
        reviewedSeverity: 'Critical',
        reviewedDepartmentId: IDS.deptA,
        reviewNotes: 'Confirmed high pressure leak by field supervisor.',
      },
    });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.data.analysis.reviewStatus, 'corrected');
    assert.equal(reviewRes.body.data.analysis.reviewedSeverity, 'Critical');
    assert.equal(reviewRes.body.data.analysis.severity, 'High'); // Original preserved!
  });

  await t.test('allows super_admin to read AI metrics and blocks non-super_admin', async () => {
    const blocked = await request(server, 'GET', '/api/v1/ai/admin/metrics', {
      token: deptAdminToken,
    });
    assert.equal(blocked.status, 403);

    const ok = await request(server, 'GET', '/api/v1/ai/admin/metrics', {
      token: superAdminToken,
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.metrics.totalAnalyses, 1);
    assert.equal(ok.body.data.metrics.service.configured, true);
  });
});
