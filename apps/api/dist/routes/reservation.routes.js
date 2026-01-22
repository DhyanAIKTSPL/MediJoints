"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const reservation_controller_1 = require("../controllers/reservation.controller");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// Customer routes
router.post('/', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), reservation_controller_1.ReservationController.create);
router.get('/my/history', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), reservation_controller_1.ReservationController.getCustomerHistory);
router.post('/:id/cancel', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), reservation_controller_1.ReservationController.cancel);
// Hospital routes
router.get('/hospital/list', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), reservation_controller_1.ReservationController.getHospitalReservations);
router.post('/:id/confirm', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), reservation_controller_1.ReservationController.confirm);
router.post('/:id/reject', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), reservation_controller_1.ReservationController.reject);
router.post('/:id/complete', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), reservation_controller_1.ReservationController.complete);
exports.default = router;
