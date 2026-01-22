import { Router } from 'express';
import { AuthController, authMiddleware } from '../controllers/auth.controller';

const router = Router();

// Public routes
router.post('/register/customer', AuthController.registerCustomer);
router.post('/register/hospital', AuthController.registerHospital);
router.post('/login', AuthController.login);
router.post('/refresh', AuthController.refreshToken);

// Protected routes
router.get('/profile', authMiddleware, AuthController.getProfile);
router.put('/profile', authMiddleware, AuthController.updateProfile);

export default router;
