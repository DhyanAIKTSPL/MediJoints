"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// Public routes
router.post('/register/customer', auth_controller_1.AuthController.registerCustomer);
router.post('/register/hospital', auth_controller_1.AuthController.registerHospital);
router.post('/login', auth_controller_1.AuthController.login);
router.post('/refresh', auth_controller_1.AuthController.refreshToken);
// Protected routes
router.get('/profile', auth_controller_1.authMiddleware, auth_controller_1.AuthController.getProfile);
router.put('/profile', auth_controller_1.authMiddleware, auth_controller_1.AuthController.updateProfile);
exports.default = router;
