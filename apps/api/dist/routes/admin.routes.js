"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// All admin routes require ADMIN role
router.use(auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('ADMIN'));
router.get('/stats', admin_controller_1.AdminController.getDashboardStats);
router.get('/users', admin_controller_1.AdminController.getUsers);
router.get('/hospitals', admin_controller_1.AdminController.getHospitals);
router.put('/users/:id/status', admin_controller_1.AdminController.toggleUserStatus);
router.put('/hospitals/:id/status', admin_controller_1.AdminController.toggleHospitalStatus);
router.get('/activity', admin_controller_1.AdminController.getRecentActivity);
// Notifications (available for all authenticated users, but using admin controller)
router.get('/notifications', admin_controller_1.AdminController.getNotifications);
router.post('/notifications/read', admin_controller_1.AdminController.markNotificationsRead);
exports.default = router;
