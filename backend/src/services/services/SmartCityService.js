'use strict';

const env = require('../../config/env');
const NotFoundError = require('../../errors/NotFoundError');
const ConflictError = require('../../errors/ConflictError');
const DefaultServiceRepository = require('../repositories/ServiceRepository');
const { isValidCoordPair, haversineDistanceKm } = require('../utils/geo');

class SmartCityService {
  constructor(repo = DefaultServiceRepository) {
    this.repo = repo;
  }

  getIntegrationStatus() {
    return {
      citilincRealtime: { configured: false, mode: 'static_schedule_only' },
      ticketBookingProvider: { configured: false, mode: 'unavailable' },
      parkingTelemetry: { configured: false, mode: 'static_location_only' },
      evNetworkApi: { configured: false, mode: 'static_directory_only' },
      googleMaps: { configured: Boolean(env.GOOGLE_MAPS_API_KEY && String(env.GOOGLE_MAPS_API_KEY).trim()) },
    };
  }

  async getOverview() {
    const [categories, counts] = await Promise.all([
      this.repo.listCategories(),
      this.repo.getCounts(),
    ]);
    return {
      categories,
      counts,
      integrations: this.getIntegrationStatus(),
    };
  }

  async listCategories() {
    return this.repo.listCategories();
  }

  async listBusRoutes(query) {
    return this.repo.listBusRoutes(query);
  }

  async getBusRouteById(id) {
    const route = await this.repo.getBusRouteById(id);
    if (!route) throw new NotFoundError('Bus route not found.');
    return route;
  }

  async listBusStops(query) {
    return this.repo.listBusStops(query);
  }

  async getBusStopById(id) {
    const stop = await this.repo.getBusStopById(id);
    if (!stop) throw new NotFoundError('Bus stop not found.');
    return stop;
  }

  async listBusSchedules(query) {
    return this.repo.listBusSchedules(query);
  }

  async listHotels(query) {
    return this.repo.listHotels(query);
  }

  async getHotelById(id) {
    const hotel = await this.repo.getHotelById(id);
    if (!hotel) throw new NotFoundError('Hotel not found.');
    return hotel;
  }

  async listParking(query) {
    return this.repo.listParking(query);
  }

  async getParkingById(id) {
    const item = await this.repo.getParkingById(id);
    if (!item) throw new NotFoundError('Parking location not found.');
    return item;
  }

  async listEvCharging(query) {
    return this.repo.listEvCharging(query);
  }

  async getEvChargingById(id) {
    const item = await this.repo.getEvChargingById(id);
    if (!item) throw new NotFoundError('EV charging station not found.');
    return item;
  }

  async listEmergency(query) {
    return this.repo.listEmergency(query);
  }

  async getEmergencyById(id) {
    const item = await this.repo.getEmergencyById(id);
    if (!item) throw new NotFoundError('Emergency service not found.');
    return item;
  }

  async listSimhastha(query) {
    return this.repo.listSimhastha(query);
  }

  async getSimhasthaById(id) {
    const item = await this.repo.getSimhasthaById(id);
    if (!item) throw new NotFoundError('Simhastha information item not found.');
    return item;
  }

  async createResource(moduleKey, payload) {
    try {
      return await this.repo.createResource(moduleKey, payload);
    } catch (err) {
      if (err && (err.code === '23505' || err.cause?.code === '23505')) {
        throw new ConflictError('Duplicate service record already exists.');
      }
      throw err;
    }
  }

  async updateResource(moduleKey, id, patch) {
    const updated = await this.repo.updateResource(moduleKey, id, patch);
    if (!updated) throw new NotFoundError('Service record not found.');
    return updated;
  }

  async findNearby({ lat, lng, radius = 15, category = 'all', search, limit = 20 }) {
    const candidates = await this.repo.findGeoEnabledServices({ category });
    const q = search ? search.toLowerCase() : '';

    const matched = [];
    for (const item of candidates) {
      if (!isValidCoordPair(item.lat, item.lng)) continue;
      if (q && !`${item.name} ${item.area || ''} ${item.address || ''} ${item.category}`.toLowerCase().includes(q)) {
        continue;
      }
      const distanceKm = haversineDistanceKm(lat, lng, item.lat, item.lng);
      if (distanceKm !== null && distanceKm <= radius) {
        matched.push({
          ...item,
          distanceKm,
          distanceMeters: Math.round(distanceKm * 1000),
        });
      }
    }

    matched.sort((a, b) => a.distanceKm - b.distanceKm);
    return {
      items: matched.slice(0, limit),
      meta: {
        center: { lat, lng },
        radiusKm: radius,
        total: matched.length,
        integrations: this.getIntegrationStatus(),
      },
    };
  }
}

module.exports = new SmartCityService();
module.exports.SmartCityService = SmartCityService;
