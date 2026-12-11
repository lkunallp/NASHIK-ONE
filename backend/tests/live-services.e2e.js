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
  busRoutes,
  hotels,
  parkingLocations,
  evChargingStations,
  simhasthaInfo,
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
  const cleanupIds = { busRoutes: [], hotels: [], parking: [], ev: [], simhastha: [] };

  try {
    const [citizen] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `Svc Citizen ${tag}`,
        email: `svc.citizen.${tag}@nashik.test`,
        role: 'citizen',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(citizen.id);

    const [superAdmin] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: `Svc Admin ${tag}`,
        email: `svc.admin.${tag}@nashik.test`,
        role: 'super_admin',
        isVerified: true,
      })
      .returning();
    createdUserIds.push(superAdmin.id);

    const citizenToken = signToken(citizen);
    const adminToken = signToken(superAdmin);

    // 1. Public read of seeded categories & national emergency helplines
    const ov = await request(server, 'GET', '/api/v1/services');
    assert.equal(ov.status, 200);
    assert.ok(ov.body.data.categories.length >= 6);
    assert.equal(ov.body.data.integrations.citilincRealtime.configured, false);

    const emerg = await request(server, 'GET', '/api/v1/services/emergency');
    assert.equal(emerg.status, 200);
    assert.ok(emerg.body.data.some((e) => e.contactNumber === '112'));

    // 2. Citizen blocked from creating service records (403)
    const citizenDeny = await request(server, 'POST', '/api/v1/services/manage/hotels', {
      token: citizenToken,
      body: { name: 'Denied Hotel', area: 'CBS', address: 'Test Rd' },
    });
    assert.equal(citizenDeny.status, 403);

    // 3. Super Admin creates and updates records across modules
    const busCreate = await request(server, 'POST', '/api/v1/services/manage/bus_routes', {
      token: adminToken,
      body: {
        routeCode: `QA-${tag}`,
        name: 'CBS to Panchavati Sample',
        sourceStop: 'CBS',
        destinationStop: 'Panchavati',
        verificationStatus: 'provisional',
        sourceAttribution: 'QA E2E Test',
      },
    });
    assert.equal(busCreate.status, 201);
    cleanupIds.busRoutes.push(busCreate.body.data.item.id);

    const hotelCreate = await request(server, 'POST', '/api/v1/services/manage/hotels', {
      token: adminToken,
      body: {
        name: `QA Hotel ${tag}`,
        category: 'standard',
        area: 'Panchavati',
        address: 'Ramkund Road',
        verificationStatus: 'provisional',
      },
    });
    assert.equal(hotelCreate.status, 201);
    cleanupIds.hotels.push(hotelCreate.body.data.item.id);

    const parkCreate = await request(server, 'POST', '/api/v1/services/manage/parking', {
      token: adminToken,
      body: {
        name: `QA Parking ${tag}`,
        area: 'CBS',
        address: 'CBS Ground',
        verificationStatus: 'provisional',
      },
    });
    assert.equal(parkCreate.status, 201);
    cleanupIds.parking.push(parkCreate.body.data.item.id);

    const evCreate = await request(server, 'POST', '/api/v1/services/manage/ev_charging', {
      token: adminToken,
      body: {
        name: `QA EV ${tag}`,
        area: 'Gangapur',
        address: 'Gangapur Road',
        connectorTypes: ['CCS2'],
        verificationStatus: 'provisional',
      },
    });
    assert.equal(evCreate.status, 201);
    cleanupIds.ev.push(evCreate.body.data.item.id);

    const simCreate = await request(server, 'POST', '/api/v1/services/manage/simhastha', {
      token: adminToken,
      body: {
        category: 'pilgrim_assistance',
        title: `QA Simhastha ${tag}`,
        summary: 'Provisional pilgrim assistance desk placeholder.',
        verificationStatus: 'provisional',
      },
    });
    assert.equal(simCreate.status, 201);
    cleanupIds.simhastha.push(simCreate.body.data.item.id);

    // Verify public GET finds created items and PATCH updates verificationStatus
    const hotelPatch = await request(
      server,
      'PATCH',
      `/api/v1/services/manage/hotels/${hotelCreate.body.data.item.id}`,
      { token: adminToken, body: { verificationStatus: 'verified' } }
    );
    assert.equal(hotelPatch.status, 200);
    assert.equal(hotelPatch.body.data.item.verificationStatus, 'verified');

    const busGet = await request(server, 'GET', `/api/v1/services/bus/routes/${busCreate.body.data.item.id}`);
    assert.equal(busGet.status, 200);
    assert.equal(busGet.body.data.route.isLive, false);

    console.log('LIVE SUPABASE SERVICES E2E PASS: All 6 modules & RBAC verified.');
  } finally {
    if (cleanupIds.busRoutes.length) await db.delete(busRoutes).where(inArray(busRoutes.id, cleanupIds.busRoutes));
    if (cleanupIds.hotels.length) await db.delete(hotels).where(inArray(hotels.id, cleanupIds.hotels));
    if (cleanupIds.parking.length) await db.delete(parkingLocations).where(inArray(parkingLocations.id, cleanupIds.parking));
    if (cleanupIds.ev.length) await db.delete(evChargingStations).where(inArray(evChargingStations.id, cleanupIds.ev));
    if (cleanupIds.simhastha.length) await db.delete(simhasthaInfo).where(inArray(simhasthaInfo.id, cleanupIds.simhastha));
    if (createdUserIds.length) await db.delete(users).where(inArray(users.id, createdUserIds));
    server.close();
    await DatabaseManager.disconnect();
  }
}

run().catch((err) => {
  console.error('LIVE SUPABASE SERVICES E2E FAIL:', err);
  process.exit(1);
});
