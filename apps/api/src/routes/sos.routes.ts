import { Router } from 'express';
import { SOSController } from '../controllers/sos.controller';
import { authMiddleware, requireRole } from '../controllers/auth.controller';

const router = Router();

// Customer routes
router.post('/', authMiddleware, requireRole('CUSTOMER'), SOSController.create);
router.get('/my/history', authMiddleware, requireRole('CUSTOMER'), SOSController.getCustomerHistory);
router.get('/my/active', authMiddleware, requireRole('CUSTOMER'), SOSController.getActiveForCustomer);
router.post('/:id/cancel', authMiddleware, requireRole('CUSTOMER'), SOSController.cancel);

// Hospital routes
router.get('/active', authMiddleware, requireRole('HOSPITAL', 'ADMIN'), SOSController.getActive);
router.post('/:id/respond', authMiddleware, requireRole('HOSPITAL'), SOSController.respond);
router.post('/:id/resolve', authMiddleware, requireRole('HOSPITAL'), SOSController.resolve);

export default router;
