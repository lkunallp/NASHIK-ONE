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
const ServiceRepository = require('../src/services/repositories/ServiceRepository');

const IDS = {
  citizen: '11111111-1111-4111-8111-111111111111',
  deptAdmin: '33333333-3333-4333-8333-333333333333',
  superAdmin: '44444444-4444-4444-8444-444444444444',
  route1: 'aaaa1111-1111-4111-8111-111111111111',
  hotel1: 'bbbb1111-1111-4111-8111-111111111111',
  parking1: 'cccc1111-1111-4111-8111-111111111111',
  ev1: 'dddd1111-1111-4111-8111-111111111111',
  emerg1: 'eeee1111-1111-4111-8111-111111111111',
  sim1: 'ffff1111-1111-4111-8111-111111111111',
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

test('Smart City Services APIs — public read, filtering, static labelling, validation, and admin RBAC', async (t) => {
  const originals = { ...ServiceRepository };

  const mockCategories = [
    { slug: 'bus', name: 'Nashik Citilinc Bus', sortOrder: 1 },
    { slug: 'emergency', name: 'Emergency Services', sortOrder: 5 },
  ];
  const mockRoutes = [
    {
      id: IDS.route1,
      routeCode: 'C-101',
      name: 'CBS to Panchavati',
      sourceStop: 'CBS',
      destinationStop: 'Panchavati',
      verificationStatus: 'provisional',
      sourceAttribution: 'Sample Dev Data',
      isLive: false,
      isActive: true,
    },
  ];
  const mockHotels = [
    {
      id: IDS.hotel1,
      name: 'Panchavati Yatri Niwas',
      category: 'dharamshala',
      area: 'Panchavati',
      address: 'Near Ramkund',
      verificationStatus: 'provisional',
      sourceAttribution: 'Sample Dev Data',
      isLive: false,
      isActive: true,
    },
  ];

  ServiceRepository.listCategories = async () => mockCategories;
  ServiceRepository.getCounts = async () => ({
    busRoutes: 1,
    busStops: 2,
    hotels: 1,
    parking: 1,
    evCharging: 1,
    emergency: 6,
    simhastha: 1,
  });
  ServiceRepository.listBusRoutes = async ({ search }) => {
    const items = search
      ? mockRoutes.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
      : mockRoutes;
    return { items, pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 } };
  };
  ServiceRepository.getBusRouteById = async (id) =>
    id === IDS.route1 ? { ...mockRoutes[0], stops: [], schedules: [] } : null;
  ServiceRepository.listBusStops = async () => ({
    items: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
  });
  ServiceRepository.getBusStopById = async () => null;
  ServiceRepository.listBusSchedules = async () => ({
    items: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
  });
  ServiceRepository.listHotels = async () => ({
    items: mockHotels,
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ServiceRepository.getHotelById = async (id) => (id === IDS.hotel1 ? mockHotels[0] : null);
  ServiceRepository.listParking = async () => ({
    items: [{ id: IDS.parking1, name: 'Ramkund Lot', area: 'Panchavati', isLive: false, verificationStatus: 'provisional' }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ServiceRepository.getParkingById = async (id) => (id === IDS.parking1 ? { id: IDS.parking1 } : null);
  ServiceRepository.listEvCharging = async () => ({
    items: [{ id: IDS.ev1, name: 'CBS EV Hub', area: 'CBS', isLive: false, verificationStatus: 'provisional' }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ServiceRepository.getEvChargingById = async (id) => (id === IDS.ev1 ? { id: IDS.ev1 } : null);
  ServiceRepository.listEmergency = async () => ({
    items: [{ id: IDS.emerg1, name: 'ERSS 112', category: 'helpline', contactNumber: '112', verificationStatus: 'verified', isLive: false }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ServiceRepository.getEmergencyById = async (id) => (id === IDS.emerg1 ? { id: IDS.emerg1 } : null);
  ServiceRepository.listSimhastha = async () => ({
    items: [{ id: IDS.sim1, category: 'visitor_info', title: 'Pilgrim Info', verificationStatus: 'provisional', isLive: false }],
    pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
  });
  ServiceRepository.getSimhasthaById = async (id) => (id === IDS.sim1 ? { id: IDS.sim1 } : null);
  ServiceRepository.createResource = async (_mod, payload) => ({
    id: '99999999-9999-4999-8999-999999999999',
    ...payload,
    isLive: false,
  });
  ServiceRepository.updateResource = async (_mod, id, patch) => ({ id, ...patch });

  const server = app.listen(0);
  t.after(() => {
    server.close();
    Object.assign(ServiceRepository, originals);
  });

  const citizenToken = signToken(IDS.citizen, 'citizen');
  const deptAdminToken = signToken(IDS.deptAdmin, 'department_admin');
  const superAdminToken = signToken(IDS.superAdmin, 'super_admin');

  await t.test('serves public overview, categories, and all 6 modules with static data labelling', async () => {
    const ov = await request(server, 'GET', '/api/v1/services');
    assert.equal(ov.status, 200);
    assert.equal(ov.body.data.integrations.citilincRealtime.configured, false);
    assert.equal(ov.body.data.integrations.ticketBookingProvider.configured, false);

    const routes = await request(server, 'GET', '/api/v1/services/bus/routes');
    assert.equal(routes.status, 200);
    assert.equal(routes.body.data[0].isLive, false);

    const routeDetail = await request(server, 'GET', `/api/v1/services/bus/routes/${IDS.route1}`);
    assert.equal(routeDetail.status, 200);

    const emptySearch = await request(server, 'GET', '/api/v1/services/bus/routes?search=NonExistent');
    assert.equal(emptySearch.status, 200);
    assert.equal(emptySearch.body.data.length, 0);

    const hotels = await request(server, 'GET', '/api/v1/services/hotels');
    assert.equal(hotels.status, 200);
    const hotelDetail = await request(server, 'GET', `/api/v1/services/hotels/${IDS.hotel1}`);
    assert.equal(hotelDetail.status, 200);

    const parking = await request(server, 'GET', '/api/v1/services/parking');
    assert.equal(parking.status, 200);
    assert.equal(parking.body.data[0].isLive, false);

    const ev = await request(server, 'GET', '/api/v1/services/ev-charging');
    assert.equal(ev.status, 200);
    assert.equal(ev.body.data[0].isLive, false);

    const emergency = await request(server, 'GET', '/api/v1/services/emergency');
    assert.equal(emergency.status, 200);

    const simhastha = await request(server, 'GET', '/api/v1/services/simhastha');
    assert.equal(simhastha.status, 200);
    assert.equal(simhastha.body.data[0].verificationStatus, 'provisional');
  });

  await t.test('rejects invalid UUIDs, invalid modules, and unauthorized management mutations', async () => {
    const badId = await request(server, 'GET', '/api/v1/services/hotels/not-a-uuid');
    assert.equal(badId.status, 400);

    const unauthCreate = await request(server, 'POST', '/api/v1/services/manage/hotels', {
      body: { name: 'Test', area: 'CBS', address: 'Main Rd' },
    });
    assert.equal(unauthCreate.status, 401);

    const citizenCreate = await request(server, 'POST', '/api/v1/services/manage/hotels', {
      token: citizenToken,
      body: { name: 'Test', area: 'CBS', address: 'Main Rd' },
    });
    assert.equal(citizenCreate.status, 403);

    const badMod = await request(server, 'POST', '/api/v1/services/manage/unknown_module', {
      token: superAdminToken,
      body: { name: 'Test' },
    });
    assert.equal(badMod.status, 400);
  });

  await t.test('allows department_admin and super_admin to create and update service records', async () => {
    const created = await request(server, 'POST', '/api/v1/services/manage/parking', {
      token: deptAdminToken,
      body: {
        name: 'CBS Municipal Lot',
        area: 'CBS',
        address: 'Old Agra Road',
        verificationStatus: 'provisional',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.item.isLive, false);

    const updated = await request(
      server,
      'PATCH',
      `/api/v1/services/manage/parking/${IDS.parking1}`,
      {
        token: superAdminToken,
        body: { verificationStatus: 'verified', isActive: false },
      }
    );
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.item.verificationStatus, 'verified');
    assert.equal(updated.body.data.item.isActive, false);
  });
});
