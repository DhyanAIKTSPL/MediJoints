"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const hospital_controller_1 = require("../controllers/hospital.controller");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// Public routes
router.get('/', hospital_controller_1.HospitalController.getApproved);
router.get('/:id', hospital_controller_1.HospitalController.getById);
// Hospital owner routes
router.get('/my/hospital', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), hospital_controller_1.HospitalController.getMyHospital);
router.put('/my/beds', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), hospital_controller_1.HospitalController.updateBedCount);
// Admin routes
router.get('/admin/list', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('ADMIN'), hospital_controller_1.HospitalController.getByStatus);
router.post('/admin/:id/approve', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('ADMIN'), hospital_controller_1.HospitalController.approve);
router.post('/admin/:id/reject', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('ADMIN'), hospital_controller_1.HospitalController.reject);
router.get('/admin/analytics', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('ADMIN'), hospital_controller_1.HospitalController.getAnalytics);
exports.default = router;
