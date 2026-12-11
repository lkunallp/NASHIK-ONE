'use strict';

const ValidationError = require('../../errors/ValidationError');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_VERIFICATION_STATUSES = ['verified', 'unverified', 'provisional', 'live', 'unavailable'];
const VALID_MODULES = ['bus_routes', 'bus_stops', 'hotels', 'parking', 'ev_charging', 'emergency', 'simhastha'];
const VALID_HOTEL_CATEGORIES = ['budget', 'standard', 'premium', 'luxury', 'dharamshala', 'guest_house'];
const VALID_EMERGENCY_CATEGORIES = ['police', 'fire', 'hospital', 'ambulance', 'helpline', 'disaster'];

const ServiceValidator = {
  assertUuid(value, label = 'id') {
    if (!value || typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new ValidationError(`Invalid ${label} format.`);
    }
    return value;
  },

  assertModule(moduleKey) {
    if (!VALID_MODULES.includes(moduleKey)) {
      throw new ValidationError(`Invalid service module. Allowed: ${VALID_MODULES.join(', ')}`);
    }
    return moduleKey;
  },

  validateListQuery(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
    const search = query.search ? String(query.search).trim().slice(0, 120) : undefined;
    const category = query.category && query.category !== 'all' ? String(query.category).trim().slice(0, 60) : undefined;
    const area = query.area ? String(query.area).trim().slice(0, 100) : undefined;
    const source = query.source ? String(query.source).trim().slice(0, 100) : undefined;
    const destination = query.destination ? String(query.destination).trim().slice(0, 100) : undefined;
    const routeId = query.routeId ? this.assertUuid(query.routeId, 'routeId') : undefined;
    const includeInactive = query.includeInactive === 'true';

    return { page, limit, search, category, area, source, destination, routeId, includeInactive };
  },

  validateNearbyQuery(query = {}) {
    if (query.lat === undefined || query.lng === undefined || query.lat === '' || query.lng === '') {
      throw new ValidationError('Both lat and lng query parameters are required.');
    }
    const lat = Number(query.lat);
    const lng = Number(query.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new ValidationError('lat must be a valid number between -90 and 90.');
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new ValidationError('lng must be a valid number between -180 and 180.');
    }
    const radius = query.radius !== undefined && query.radius !== '' ? Number(query.radius) : 15;
    if (!Number.isFinite(radius) || radius <= 0 || radius > 100) {
      throw new ValidationError('radius must be between 0.1 and 100 km.');
    }
    const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
    const category = query.category && query.category !== 'all' ? String(query.category).trim().toLowerCase() : 'all';
    const search = query.search ? String(query.search).trim().slice(0, 120) : undefined;
    return { lat, lng, radius, category, search, limit };
  },

  _validateCommonFields(body = {}, { partial = false } = {}) {
    const data = {};

    if (body.verificationStatus !== undefined) {
      if (!VALID_VERIFICATION_STATUSES.includes(body.verificationStatus)) {
        throw new ValidationError(
          `Invalid verificationStatus. Allowed: ${VALID_VERIFICATION_STATUSES.join(', ')}`
        );
      }
      data.verificationStatus = body.verificationStatus;
      if (body.verificationStatus === 'verified') {
        data.lastVerifiedAt = new Date();
      }
    }

    if (body.sourceAttribution !== undefined) {
      const s = String(body.sourceAttribution).trim();
      if (s.length < 2) throw new ValidationError('sourceAttribution must be at least 2 characters.');
      data.sourceAttribution = s.slice(0, 300);
    } else if (!partial) {
      data.sourceAttribution = 'Admin Verified / Provisional';
    }

    if (body.sourceUrl !== undefined) {
      data.sourceUrl = body.sourceUrl ? String(body.sourceUrl).trim().slice(0, 500) : null;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') throw new ValidationError('isActive must be a boolean.');
      data.isActive = body.isActive;
    }

    if (body.isLive !== undefined) {
      if (typeof body.isLive !== 'boolean') throw new ValidationError('isLive must be a boolean.');
      data.isLive = body.isLive;
    }

    for (const coord of ['lat', 'lng']) {
      if (body[coord] !== undefined && body[coord] !== null && body[coord] !== '') {
        const num = Number(body[coord]);
        if (!Number.isFinite(num)) throw new ValidationError(`${coord} must be a finite number.`);
        data[coord] = num;
      }
    }

    return data;
  },

  validateCreatePayload(moduleKey, body = {}) {
    this.assertModule(moduleKey);
    const common = this._validateCommonFields(body, { partial: false });

    if (moduleKey === 'bus_routes') {
      const routeCode = String(body.routeCode || '').trim();
      const name = String(body.name || '').trim();
      const sourceStop = String(body.sourceStop || '').trim();
      const destinationStop = String(body.destinationStop || '').trim();
      if (!routeCode || !name || !sourceStop || !destinationStop) {
        throw new ValidationError('routeCode, name, sourceStop, and destinationStop are required.');
      }
      return {
        ...common,
        routeCode,
        name,
        sourceStop,
        destinationStop,
        distanceKm: body.distanceKm !== undefined ? Number(body.distanceKm) : null,
        estimatedDurationMin: body.estimatedDurationMin !== undefined ? Number(body.estimatedDurationMin) : null,
      };
    }

    if (moduleKey === 'bus_stops') {
      const name = String(body.name || '').trim();
      const area = String(body.area || '').trim();
      if (!name || !area) throw new ValidationError('name and area are required.');
      return { ...common, name, area, address: body.address ? String(body.address).trim() : null };
    }

    if (moduleKey === 'hotels') {
      const name = String(body.name || '').trim();
      const area = String(body.area || '').trim();
      const address = String(body.address || '').trim();
      const category = String(body.category || 'standard').trim().toLowerCase();
      if (!name || !area || !address) throw new ValidationError('name, area, and address are required.');
      if (!VALID_HOTEL_CATEGORIES.includes(category)) {
        throw new ValidationError(`Invalid hotel category. Allowed: ${VALID_HOTEL_CATEGORIES.join(', ')}`);
      }
      return {
        ...common,
        name,
        category,
        area,
        address,
        contactPhone: body.contactPhone ? String(body.contactPhone).trim() : null,
        amenities: Array.isArray(body.amenities) ? body.amenities.map(String) : [],
        externalBookingUrl: body.externalBookingUrl ? String(body.externalBookingUrl).trim() : null,
      };
    }

    if (moduleKey === 'parking') {
      const name = String(body.name || '').trim();
      const area = String(body.area || '').trim();
      const address = String(body.address || '').trim();
      if (!name || !area || !address) throw new ValidationError('name, area, and address are required.');
      return {
        ...common,
        name,
        area,
        address,
        vehicleTypes: Array.isArray(body.vehicleTypes) ? body.vehicleTypes.map(String) : ['2-wheeler', '4-wheeler'],
        capacity: body.capacity !== undefined && body.capacity !== null ? Number(body.capacity) : null,
        operatingHours: body.operatingHours ? String(body.operatingHours).trim() : null,
        feeInfo: body.feeInfo ? String(body.feeInfo).trim() : null,
        contactPhone: body.contactPhone ? String(body.contactPhone).trim() : null,
      };
    }

    if (moduleKey === 'ev_charging') {
      const name = String(body.name || '').trim();
      const area = String(body.area || '').trim();
      const address = String(body.address || '').trim();
      if (!name || !area || !address) throw new ValidationError('name, area, and address are required.');
      return {
        ...common,
        name,
        operatorName: body.operatorName ? String(body.operatorName).trim() : null,
        area,
        address,
        connectorTypes: Array.isArray(body.connectorTypes) ? body.connectorTypes.map(String) : [],
        powerRatingKw: body.powerRatingKw !== undefined && body.powerRatingKw !== null ? Number(body.powerRatingKw) : null,
        connectorCount: body.connectorCount !== undefined && body.connectorCount !== null ? Number(body.connectorCount) : null,
        operatingHours: body.operatingHours ? String(body.operatingHours).trim() : null,
        contactPhone: body.contactPhone ? String(body.contactPhone).trim() : null,
      };
    }

    if (moduleKey === 'emergency') {
      const name = String(body.name || '').trim();
      const category = String(body.category || '').trim().toLowerCase();
      const contactNumber = String(body.contactNumber || '').trim();
      if (!name || !contactNumber || !VALID_EMERGENCY_CATEGORIES.includes(category)) {
        throw new ValidationError(
          `name, contactNumber, and valid category (${VALID_EMERGENCY_CATEGORIES.join(', ')}) are required.`
        );
      }
      return {
        ...common,
        name,
        category,
        contactNumber,
        area: body.area ? String(body.area).trim() : 'Nashik',
        address: body.address ? String(body.address).trim() : null,
        operatingInfo: body.operatingInfo ? String(body.operatingInfo).trim() : '24x7',
      };
    }

    // simhastha
    const category = String(body.category || '').trim();
    const title = String(body.title || '').trim();
    const summary = String(body.summary || '').trim();
    if (!category || !title || !summary) {
      throw new ValidationError('category, title, and summary are required.');
    }
    return {
      ...common,
      category,
      title,
      summary,
      details: body.details ? String(body.details).trim() : null,
      area: body.area ? String(body.area).trim() : null,
      address: body.address ? String(body.address).trim() : null,
      contactNumber: body.contactNumber ? String(body.contactNumber).trim() : null,
    };
  },

  validateUpdatePayload(moduleKey, body = {}) {
    this.assertModule(moduleKey);
    const common = this._validateCommonFields(body, { partial: true });
    const allowedText = [
      'name',
      'title',
      'summary',
      'details',
      'area',
      'address',
      'contactPhone',
      'contactNumber',
      'operatingHours',
      'operatingInfo',
      'feeInfo',
      'operatorName',
      'externalBookingUrl',
      'category',
      'sourceStop',
      'destinationStop',
      'serviceStatus',
    ];
    for (const k of allowedText) {
      if (body[k] !== undefined) {
        common[k] = body[k] === null ? null : String(body[k]).trim();
      }
    }
    if (Object.keys(common).length === 0) {
      throw new ValidationError('At least one valid field is required for update.');
    }
    return common;
  },
};

module.exports = ServiceValidator;
