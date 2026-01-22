"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sos_controller_1 = require("../controllers/sos.controller");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// Customer routes
router.post('/', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), sos_controller_1.SOSController.create);
router.get('/my/history', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), sos_controller_1.SOSController.getCustomerHistory);
router.get('/my/active', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), sos_controller_1.SOSController.getActiveForCustomer);
router.post('/:id/cancel', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('CUSTOMER'), sos_controller_1.SOSController.cancel);
// Hospital routes
router.get('/active', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL', 'ADMIN'), sos_controller_1.SOSController.getActive);
router.post('/:id/respond', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), sos_controller_1.SOSController.respond);
router.post('/:id/resolve', auth_controller_1.authMiddleware, (0, auth_controller_1.requireRole)('HOSPITAL'), sos_controller_1.SOSController.resolve);
exports.default = router;
