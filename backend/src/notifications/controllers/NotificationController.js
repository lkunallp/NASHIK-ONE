'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const NotificationValidator = require('../validators/NotificationValidator');
const NotificationService = require('../services/NotificationService');

const NotificationController = {
  list: asyncHandler(async (req, res) => {
    const filters = NotificationValidator.validateListQuery(req.query);
    const result = await NotificationService.listForUser(req.user.id, filters);
    return ApiResponse.success(res, 'Notifications retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  unreadCount: asyncHandler(async (req, res) => {
    const unreadCount = await NotificationService.getUnreadCount(req.user.id);
    return ApiResponse.success(res, 'Unread notification count retrieved.', { unreadCount });
  }),

  markRead: asyncHandler(async (req, res) => {
    NotificationValidator.assertUuid(req.params.id, 'notification id');
    const notification = await NotificationService.markAsRead(req.params.id, req.user.id);
    return ApiResponse.success(res, 'Notification marked as read.', { notification });
  }),

  markAllRead: asyncHandler(async (req, res) => {
    const result = await NotificationService.markAllAsRead(req.user.id);
    return ApiResponse.success(res, 'All notifications marked as read.', result);
  }),

  remove: asyncHandler(async (req, res) => {
    NotificationValidator.assertUuid(req.params.id, 'notification id');
    const result = await NotificationService.deleteNotification(req.params.id, req.user.id);
    return ApiResponse.success(res, 'Notification deleted.', result);
  }),

  getPreferences: asyncHandler(async (req, res) => {
    const preferences = await NotificationService.getPreferences(req.user.id);
    return ApiResponse.success(res, 'Notification preferences retrieved.', { preferences });
  }),

  updatePreferences: asyncHandler(async (req, res) => {
    const updates = NotificationValidator.validatePreferencesBody(req.body);
    const preferences = await NotificationService.updatePreferences(req.user.id, updates);
    return ApiResponse.success(res, 'Notification preferences updated.', { preferences });
  }),
};

module.exports = NotificationController;
