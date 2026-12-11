'use strict';

const { eq, and, ilike, or, asc, sql, isNotNull } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const {
  serviceCategories,
  busRoutes,
  busStops,
  busRouteStops,
  busSchedules,
  hotels,
  parkingLocations,
  evChargingStations,
  emergencyServices,
  simhasthaInfo,
} = require('../../database/schema');

const MODULE_TABLES = {
  bus_routes: busRoutes,
  bus_stops: busStops,
  hotels,
  parking: parkingLocations,
  ev_charging: evChargingStations,
  emergency: emergencyServices,
  simhastha: simhasthaInfo,
};

async function paginateQuery(table, conditions, orderByCol, page = 1, limit = 20) {
  const db = DatabaseManager.getDb();
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (page - 1) * limit;

  const [items, countRows] = await Promise.all([
    db
      .select()
      .from(table)
      .where(whereClause)
      .orderBy(asc(orderByCol))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql`count(*)::int` })
      .from(table)
      .where(whereClause),
  ]);

  const total = countRows[0]?.total ?? 0;
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

const ServiceRepository = {
  MODULE_TABLES,

  async listCategories() {
    const db = DatabaseManager.getDb();
    return db
      .select()
      .from(serviceCategories)
      .where(eq(serviceCategories.isActive, true))
      .orderBy(asc(serviceCategories.sortOrder));
  },

  async getCounts() {
    const db = DatabaseManager.getDb();
    const [r, s, h, p, e, em, sim] = await Promise.all([
      db.select({ c: sql`count(*)::int` }).from(busRoutes).where(eq(busRoutes.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(busStops).where(eq(busStops.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(hotels).where(eq(hotels.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(parkingLocations).where(eq(parkingLocations.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(evChargingStations).where(eq(evChargingStations.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(emergencyServices).where(eq(emergencyServices.isActive, true)),
      db.select({ c: sql`count(*)::int` }).from(simhasthaInfo).where(eq(simhasthaInfo.isActive, true)),
    ]);
    return {
      busRoutes: r[0]?.c ?? 0,
      busStops: s[0]?.c ?? 0,
      hotels: h[0]?.c ?? 0,
      parking: p[0]?.c ?? 0,
      evCharging: e[0]?.c ?? 0,
      emergency: em[0]?.c ?? 0,
      simhastha: sim[0]?.c ?? 0,
    };
  },

  async listBusRoutes({ page = 1, limit = 20, search, source, destination, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(busRoutes.isActive, true));
    if (source) conditions.push(ilike(busRoutes.sourceStop, `%${source}%`));
    if (destination) conditions.push(ilike(busRoutes.destinationStop, `%${destination}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(
        or(
          ilike(busRoutes.routeCode, p),
          ilike(busRoutes.name, p),
          ilike(busRoutes.sourceStop, p),
          ilike(busRoutes.destinationStop, p)
        )
      );
    }
    return paginateQuery(busRoutes, conditions, busRoutes.routeCode, page, limit);
  },

  async getBusRouteById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(busRoutes).where(eq(busRoutes.id, id)).limit(1);
    const route = rows[0] || null;
    if (!route) return null;

    const [stops, schedules] = await Promise.all([
      db
        .select({
          stopOrder: busRouteStops.stopOrder,
          arrivalOffsetMin: busRouteStops.arrivalOffsetMin,
          id: busStops.id,
          name: busStops.name,
          area: busStops.area,
          address: busStops.address,
          lat: busStops.lat,
          lng: busStops.lng,
        })
        .from(busRouteStops)
        .innerJoin(busStops, eq(busRouteStops.stopId, busStops.id))
        .where(eq(busRouteStops.routeId, id))
        .orderBy(asc(busRouteStops.stopOrder)),
      db
        .select()
        .from(busSchedules)
        .where(and(eq(busSchedules.routeId, id), eq(busSchedules.isActive, true)))
        .orderBy(asc(busSchedules.departureTime)),
    ]);

    return { ...route, stops, schedules };
  },

  async listBusStops({ page = 1, limit = 20, search, area, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(busStops.isActive, true));
    if (area) conditions.push(ilike(busStops.area, `%${area}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(or(ilike(busStops.name, p), ilike(busStops.area, p), ilike(busStops.address, p)));
    }
    return paginateQuery(busStops, conditions, busStops.name, page, limit);
  },

  async getBusStopById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(busStops).where(eq(busStops.id, id)).limit(1);
    const stop = rows[0] || null;
    if (!stop) return null;

    const routes = await db
      .select({
        id: busRoutes.id,
        routeCode: busRoutes.routeCode,
        name: busRoutes.name,
        sourceStop: busRoutes.sourceStop,
        destinationStop: busRoutes.destinationStop,
        stopOrder: busRouteStops.stopOrder,
      })
      .from(busRouteStops)
      .innerJoin(busRoutes, eq(busRouteStops.routeId, busRoutes.id))
      .where(eq(busRouteStops.stopId, id));

    return { ...stop, routes };
  },

  async listBusSchedules({ page = 1, limit = 20, routeId } = {}) {
    const conditions = [eq(busSchedules.isActive, true)];
    if (routeId) conditions.push(eq(busSchedules.routeId, routeId));
    return paginateQuery(busSchedules, conditions, busSchedules.departureTime, page, limit);
  },

  async listHotels({ page = 1, limit = 20, search, category, area, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(hotels.isActive, true));
    if (category) conditions.push(eq(hotels.category, category));
    if (area) conditions.push(ilike(hotels.area, `%${area}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(or(ilike(hotels.name, p), ilike(hotels.area, p), ilike(hotels.address, p)));
    }
    return paginateQuery(hotels, conditions, hotels.name, page, limit);
  },

  async getHotelById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(hotels).where(eq(hotels.id, id)).limit(1);
    return rows[0] || null;
  },

  async listParking({ page = 1, limit = 20, search, area, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(parkingLocations.isActive, true));
    if (area) conditions.push(ilike(parkingLocations.area, `%${area}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(
        or(ilike(parkingLocations.name, p), ilike(parkingLocations.area, p), ilike(parkingLocations.address, p))
      );
    }
    return paginateQuery(parkingLocations, conditions, parkingLocations.name, page, limit);
  },

  async getParkingById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(parkingLocations).where(eq(parkingLocations.id, id)).limit(1);
    return rows[0] || null;
  },

  async listEvCharging({ page = 1, limit = 20, search, area, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(evChargingStations.isActive, true));
    if (area) conditions.push(ilike(evChargingStations.area, `%${area}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(
        or(
          ilike(evChargingStations.name, p),
          ilike(evChargingStations.area, p),
          ilike(evChargingStations.operatorName, p)
        )
      );
    }
    return paginateQuery(evChargingStations, conditions, evChargingStations.name, page, limit);
  },

  async getEvChargingById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(evChargingStations).where(eq(evChargingStations.id, id)).limit(1);
    return rows[0] || null;
  },

  async listEmergency({ page = 1, limit = 20, search, category, area, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(emergencyServices.isActive, true));
    if (category) conditions.push(eq(emergencyServices.category, category));
    if (area) conditions.push(ilike(emergencyServices.area, `%${area}%`));
    if (search) {
      const p = `%${search}%`;
      conditions.push(
        or(
          ilike(emergencyServices.name, p),
          ilike(emergencyServices.contactNumber, p),
          ilike(emergencyServices.area, p)
        )
      );
    }
    return paginateQuery(emergencyServices, conditions, emergencyServices.name, page, limit);
  },

  async getEmergencyById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(emergencyServices).where(eq(emergencyServices.id, id)).limit(1);
    return rows[0] || null;
  },

  async listSimhastha({ page = 1, limit = 20, search, category, includeInactive = false } = {}) {
    const conditions = [];
    if (!includeInactive) conditions.push(eq(simhasthaInfo.isActive, true));
    if (category) conditions.push(eq(simhasthaInfo.category, category));
    if (search) {
      const p = `%${search}%`;
      conditions.push(
        or(
          ilike(simhasthaInfo.title, p),
          ilike(simhasthaInfo.summary, p),
          ilike(simhasthaInfo.area, p)
        )
      );
    }
    return paginateQuery(simhasthaInfo, conditions, simhasthaInfo.category, page, limit);
  },

  async getSimhasthaById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db.select().from(simhasthaInfo).where(eq(simhasthaInfo.id, id)).limit(1);
    return rows[0] || null;
  },

  async createResource(moduleKey, payload) {
    const table = MODULE_TABLES[moduleKey];
    if (!table) return null;
    const db = DatabaseManager.getDb();
    const rows = await db.insert(table).values(payload).returning();
    return rows[0];
  },

  async updateResource(moduleKey, id, patch) {
    const table = MODULE_TABLES[moduleKey];
    if (!table) return null;
    const db = DatabaseManager.getDb();
    const rows = await db
      .update(table)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(table.id, id))
      .returning();
    return rows[0] || null;
  },

  async findGeoEnabledServices({ category = 'all' } = {}) {
    const db = DatabaseManager.getDb();
    const sources = [
      { key: 'bus_stops', table: busStops, map: (r) => ({ id: r.id, module: 'bus_stops', category: 'bus_stop', name: r.name, area: r.area, address: r.address, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
      { key: 'hotels', table: hotels, map: (r) => ({ id: r.id, module: 'hotels', category: r.category || 'hotel', name: r.name, area: r.area, address: r.address, contactNumber: r.contactPhone, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
      { key: 'parking', table: parkingLocations, map: (r) => ({ id: r.id, module: 'parking', category: 'parking', name: r.name, area: r.area, address: r.address, contactNumber: r.contactPhone, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
      { key: 'ev_charging', table: evChargingStations, map: (r) => ({ id: r.id, module: 'ev_charging', category: 'ev_charging', name: r.name, area: r.area, address: r.address, contactNumber: r.contactPhone, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
      { key: 'emergency', table: emergencyServices, map: (r) => ({ id: r.id, module: 'emergency', category: r.category, name: r.name, area: r.area, address: r.address, contactNumber: r.contactNumber, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
      { key: 'simhastha', table: simhasthaInfo, map: (r) => ({ id: r.id, module: 'simhastha', category: r.category, name: r.title, area: r.area, address: r.address, contactNumber: r.contactNumber, lat: r.lat, lng: r.lng, verificationStatus: r.verificationStatus, sourceAttribution: r.sourceAttribution, isLive: r.isLive }) },
    ];

    const emergencySubCats = new Set(['police', 'fire', 'hospital', 'ambulance', 'helpline', 'disaster']);
    const selected =
      category === 'all'
        ? sources
        : emergencySubCats.has(category)
        ? sources.filter((s) => s.key === 'emergency')
        : sources.filter((s) => s.key === category);

    const results = await Promise.all(
      selected.map((src) =>
        db
          .select()
          .from(src.table)
          .where(and(eq(src.table.isActive, true), isNotNull(src.table.lat), isNotNull(src.table.lng)))
          .then((rows) => rows.map(src.map))
      )
    );

    const flat = results.flat();
    if (emergencySubCats.has(category)) {
      return flat.filter((item) => item.category === category);
    }
    return flat;
  },
};

module.exports = ServiceRepository;
