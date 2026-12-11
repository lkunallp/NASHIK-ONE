'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const ServiceValidator = require('../validators/ServiceValidator');
const SmartCityService = require('../services/SmartCityService');

const ServiceController = {
  overview: asyncHandler(async (req, res) => {
    const overview = await SmartCityService.getOverview();
    return ApiResponse.success(res, 'Smart City services overview retrieved.', overview);
  }),

  categories: asyncHandler(async (req, res) => {
    const categories = await SmartCityService.listCategories();
    return ApiResponse.success(res, 'Service categories retrieved.', { categories });
  }),

  busRoutes: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listBusRoutes(q);
    return ApiResponse.success(res, 'Bus routes retrieved.', result.items, {
      pagination: result.pagination,
      integrations: SmartCityService.getIntegrationStatus(),
    });
  }),

  busRouteById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'route id');
    const route = await SmartCityService.getBusRouteById(req.params.id);
    return ApiResponse.success(res, 'Bus route retrieved.', {
      route,
      integrations: SmartCityService.getIntegrationStatus(),
    });
  }),

  busStops: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listBusStops(q);
    return ApiResponse.success(res, 'Bus stops retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  busStopById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'stop id');
    const stop = await SmartCityService.getBusStopById(req.params.id);
    return ApiResponse.success(res, 'Bus stop retrieved.', { stop });
  }),

  busSchedules: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listBusSchedules(q);
    return ApiResponse.success(res, 'Bus schedules retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  hotels: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listHotels(q);
    return ApiResponse.success(res, 'Hotels retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  hotelById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'hotel id');
    const hotel = await SmartCityService.getHotelById(req.params.id);
    return ApiResponse.success(res, 'Hotel retrieved.', { hotel });
  }),

  parking: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listParking(q);
    return ApiResponse.success(res, 'Parking locations retrieved.', result.items, {
      pagination: result.pagination,
      integrations: SmartCityService.getIntegrationStatus(),
    });
  }),

  parkingById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'parking id');
    const parking = await SmartCityService.getParkingById(req.params.id);
    return ApiResponse.success(res, 'Parking location retrieved.', { parking });
  }),

  evCharging: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listEvCharging(q);
    return ApiResponse.success(res, 'EV charging stations retrieved.', result.items, {
      pagination: result.pagination,
      integrations: SmartCityService.getIntegrationStatus(),
    });
  }),

  evChargingById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'station id');
    const station = await SmartCityService.getEvChargingById(req.params.id);
    return ApiResponse.success(res, 'EV charging station retrieved.', { station });
  }),

  emergency: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listEmergency(q);
    return ApiResponse.success(res, 'Emergency services retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  emergencyById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'emergency service id');
    const service = await SmartCityService.getEmergencyById(req.params.id);
    return ApiResponse.success(res, 'Emergency service retrieved.', { service });
  }),

  simhastha: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateListQuery(req.query);
    const result = await SmartCityService.listSimhastha(q);
    return ApiResponse.success(res, 'Simhastha 2027 information retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  simhasthaById: asyncHandler(async (req, res) => {
    ServiceValidator.assertUuid(req.params.id, 'simhastha item id');
    const item = await SmartCityService.getSimhasthaById(req.params.id);
    return ApiResponse.success(res, 'Simhastha 2027 item retrieved.', { item });
  }),

  createResource: asyncHandler(async (req, res) => {
    const moduleKey = ServiceValidator.assertModule(req.params.module);
    const payload = ServiceValidator.validateCreatePayload(moduleKey, req.body);
    const item = await SmartCityService.createResource(moduleKey, payload);
    return ApiResponse.created(res, 'Service record created.', { item });
  }),

  updateResource: asyncHandler(async (req, res) => {
    const moduleKey = ServiceValidator.assertModule(req.params.module);
    ServiceValidator.assertUuid(req.params.id, 'service record id');
    const patch = ServiceValidator.validateUpdatePayload(moduleKey, req.body);
    const item = await SmartCityService.updateResource(moduleKey, req.params.id, patch);
    return ApiResponse.success(res, 'Service record updated.', { item });
  }),

  nearby: asyncHandler(async (req, res) => {
    const q = ServiceValidator.validateNearbyQuery(req.query);
    const result = await SmartCityService.findNearby(q);
    return ApiResponse.success(res, 'Nearby services retrieved.', result.items, result.meta);
  }),
};

module.exports = ServiceController;
