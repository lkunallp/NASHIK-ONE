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
const { isValidCoordPair, haversineDistanceKm } = require('../src/services/utils/geo');
const ServiceRepository = require('../src/services/repositories/ServiceRepository');
const ComplaintRepository = require('../src/complaints/repositories/ComplaintRepository');

const IDS = {
  citizen: '11111111-1111-4111-8111-111111111111',
  hospClose: 'aaaa1111-1111-4111-8111-111111111111',
  hospFar: 'bbbb1111-1111-4111-8111-111111111111',
  policeClose: 'cccc1111-1111-4111-8111-111111111111',
  complaint1: 'dddd1111-1111-4111-8111-111111111111',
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

test('Geo utilities — coordinate validation and Haversine distance', () => {
  assert.equal(isValidCoordPair(19.9975, 73.7898), true);
  assert.equal(isValidCoordPair(91, 73.7898), false);
  assert.equal(isValidCoordPair(19.9975, -181), false);
  assert.equal(isValidCoordPair(NaN, 73.7898), false);

  // Distance between Nashik CBS (19.9975, 73.7898) and Panchavati (20.0085, 73.7921) ~ 1.25 km
  const dist = haversineDistanceKm(19.9975, 73.7898, 20.0085, 73.7921);
  assert.ok(dist > 1.0 && dist < 1.5);
  assert.equal(haversineDistanceKm(19.9975, 73.7898, 19.9975, 73.7898), 0);
});

test('Location Intelligence APIs — nearby sorting, filtering, validation, and complaint coordinates', async (t) => {
  const origSvc = { ...ServiceRepository };
  const origComp = { ...ComplaintRepository };

  const geoRecords = [
    {
      id: IDS.hospClose,
      module: 'emergency',
      category: 'hospital',
      name: 'Panchavati Civil Clinic',
      area: 'Panchavati',
      address: 'Panchavati Rd',
      contactNumber: '108',
      lat: 20.0085,
      lng: 73.7921,
      verificationStatus: 'provisional',
      sourceAttribution: 'Test',
      isLive: false,
    },
    {
      id: IDS.policeClose,
      module: 'emergency',
      category: 'police',
      name: 'CBS Police Chowki',
      area: 'CBS',
      address: 'CBS Circle',
      contactNumber: '100',
      lat: 19.998,
      lng: 73.79,
      verificationStatus: 'provisional',
      sourceAttribution: 'Test',
      isLive: false,
    },
    {
      id: IDS.hospFar,
      module: 'emergency',
      category: 'hospital',
      name: 'Far Highway Hospital',
      area: 'Igatpuri',
      address: 'NH-3',
      contactNumber: '108',
      lat: 19.696,
      lng: 73.562,
      verificationStatus: 'provisional',
      sourceAttribution: 'Test',
      isLive: false,
    },
  ];

  ServiceRepository.findGeoEnabledServices = async ({ category }) =>
    category === 'all' ? geoRecords : geoRecords.filter((r) => r.category === category);

  ComplaintRepository.createWithHistory = async (payload, userId) => ({
    id: IDS.complaint1,
    ...payload,
    submittedById: userId,
    status: 'pending',
  });

  const server = app.listen(0);
  t.after(() => {
    server.close();
    Object.assign(ServiceRepository, origSvc);
    Object.assign(ComplaintRepository, origComp);
  });

  const citizenToken = signToken(IDS.citizen, 'citizen');

  await t.test('rejects missing or invalid coordinates on /services/nearby with 400', async () => {
    const r1 = await request(server, 'GET', '/api/v1/services/nearby');
    assert.equal(r1.status, 400);

    const r2 = await request(server, 'GET', '/api/v1/services/nearby?lat=95&lng=73.78');
    assert.equal(r2.status, 400);

    const r3 = await request(server, 'GET', '/api/v1/services/nearby?lat=19.99&lng=200');
    assert.equal(r3.status, 400);
  });

  await t.test('sorts nearby services by Haversine distance and filters by radius and category', async () => {
    const allClose = await request(
      server,
      'GET',
      '/api/v1/services/nearby?lat=19.9975&lng=73.7898&radius=10'
    );
    assert.equal(allClose.status, 200);
    assert.equal(allClose.body.data.length, 2); // Igatpuri (~41km) excluded
    assert.equal(allClose.body.data[0].id, IDS.policeClose);
    assert.equal(allClose.body.data[1].id, IDS.hospClose);
    assert.ok(allClose.body.data[0].distanceKm <= allClose.body.data[1].distanceKm);

    const hospOnly = await request(
      server,
      'GET',
      '/api/v1/services/nearby?lat=19.9975&lng=73.7898&radius=10&category=hospital'
    );
    assert.equal(hospOnly.status, 200);
    assert.equal(hospOnly.body.data.length, 1);
    assert.equal(hospOnly.body.data[0].id, IDS.hospClose);

    const empty = await request(
      server,
      'GET',
      '/api/v1/services/nearby?lat=20.5&lng=74.5&radius=1'
    );
    assert.equal(empty.status, 200);
    assert.equal(empty.body.data.length, 0);
  });

  await t.test('validates complaint coordinates on POST /api/v1/complaints', async () => {
    const valid = await request(server, 'POST', '/api/v1/complaints', {
      token: citizenToken,
      body: {
        title: 'Road pothole near CBS',
        description: 'Deep pothole causing traffic congestion near CBS.',
        category: 'roads',
        ward: 'Ward 14 - CBS Central',
        address: 'CBS Circle',
        lat: 19.9975,
        lng: 73.7898,
      },
    });
    assert.equal(valid.status, 201);
    assert.equal(valid.body.data.complaint.lat, 19.9975);
    assert.equal(valid.body.data.complaint.lng, 73.7898);

    const invalid = await request(server, 'POST', '/api/v1/complaints', {
      token: citizenToken,
      body: {
        title: 'Invalid coord complaint',
        description: 'Testing coordinate validation on backend.',
        category: 'roads',
        ward: 'Ward 14 - CBS Central',
        address: 'CBS Circle',
        lat: 120,
        lng: 73.7898,
      },
    });
    assert.equal(invalid.status, 400);
  });
});
