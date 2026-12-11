'use strict';

require('dotenv').config();
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { inArray } = require('drizzle-orm');

const DatabaseManager = require('../src/database/connection');
const app = require('../src/app');
const {
  users,
  emergencyServices,
  complaints,
  complaintUpdates,
  complaintAiAnalysis,
  notifications,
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
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
}

async function run() {
  const tag = Date.now();
  await DatabaseManager.connect();
  const db = DatabaseManager.getDb();
  const server = app.listen(0);

  const createdUserIds = [];
  const createdEmergIds = [];
  const createdComplaintIds = [];

  try {
    const [citizen] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `Geo Citizen ${tag}`,
        email: `geo.citizen.${tag}@nashik.test`,
        role: 'citizen',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(citizen.id);

    const [emerg] = await db
      .insert(emergencyServices)
      .values({
        name: `Geo Hospital ${tag}`,
        category: 'hospital',
        contactNumber: '108',
        area: 'Panchavati',
        address: 'Panchavati Road',
        lat: 20.0085,
        lng: 73.7921,
        sourceAttribution: 'Live Location E2E Test',
        verificationStatus: 'provisional',
      })
      .returning();
    createdEmergIds.push(emerg.id);

    // 1. /services/nearby returns sorted geo record with distance
    const nearbyRes = await request(
      server,
      'GET',
      '/api/v1/services/nearby?lat=19.9975&lng=73.7898&radius=10&category=hospital'
    );
    assert.equal(nearbyRes.status, 200);
    const found = nearbyRes.body.data.find((x) => x.id === emerg.id);
    assert.ok(found, 'Expected geo-tagged hospital in /services/nearby');
    assert.ok(found.distanceKm > 1.0 && found.distanceKm < 1.5);

    // 2. Complaint submission with explicit coordinates persists lat/lng
    const citizenToken = signToken(citizen);
    const compRes = await request(server, 'POST', '/api/v1/complaints', {
      token: citizenToken,
      body: {
        title: `Geo Complaint ${tag}`,
        description: 'Testing coordinate persistence on Supabase.',
        category: 'roads',
        ward: 'Ward 14 - CBS Central',
        address: 'CBS Circle',
        lat: 19.9975,
        lng: 73.7898,
      },
    });
    assert.equal(compRes.status, 201);
    createdComplaintIds.push(compRes.body.data.complaint.id);
    assert.equal(compRes.body.data.complaint.lat, 19.9975);
    assert.equal(compRes.body.data.complaint.lng, 73.7898);

    console.log('LIVE SUPABASE LOCATION E2E PASS: Nearby distance & complaint coordinates verified.');
  } finally {
    if (createdUserIds.length) {
      await db.delete(notifications).where(inArray(notifications.userId, createdUserIds));
    }
    if (createdComplaintIds.length) {
      await db.delete(complaintAiAnalysis).where(inArray(complaintAiAnalysis.complaintId, createdComplaintIds));
      await db.delete(complaintUpdates).where(inArray(complaintUpdates.complaintId, createdComplaintIds));
      await db.delete(complaints).where(inArray(complaints.id, createdComplaintIds));
    }
    if (createdEmergIds.length) {
      await db.delete(emergencyServices).where(inArray(emergencyServices.id, createdEmergIds));
    }
    if (createdUserIds.length) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    server.close();
    await DatabaseManager.disconnect();
  }
}

run().catch((err) => {
  console.error('LIVE SUPABASE LOCATION E2E FAIL:', err);
  process.exit(1);
});
