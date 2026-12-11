'use strict';

const { Router } = require('express');
const NotificationController = require('../../notifications/controllers/NotificationController');
const { authenticate } = require('../../auth/middleware/AuthMiddleware');

const router = Router();

router.use(authenticate);

router.get('/', NotificationController.list);
router.get('/unread-count', NotificationController.unreadCount);
router.get('/preferences', NotificationController.getPreferences);
router.patch('/preferences', NotificationController.updatePreferences);
router.patch('/read-all', NotificationController.markAllRead);
router.patch('/:id/read', NotificationController.markRead);
router.delete('/:id', NotificationController.remove);

module.exports = router;
