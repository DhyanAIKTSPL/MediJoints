import { Router } from 'express';
import { HospitalController } from '../controllers/hospital.controller';
import { authMiddleware, requireRole } from '../controllers/auth.controller';

const router = Router();

// Public routes
router.get('/', HospitalController.getApproved);
router.get('/:id', HospitalController.getById);

// Hospital owner routes
router.get('/my/hospital', authMiddleware, requireRole('HOSPITAL'), HospitalController.getMyHospital);
router.put('/my/beds', authMiddleware, requireRole('HOSPITAL'), HospitalController.updateBedCount);

// Admin routes
router.get('/admin/list', authMiddleware, requireRole('ADMIN'), HospitalController.getByStatus);
router.post('/admin/:id/approve', authMiddleware, requireRole('ADMIN'), HospitalController.approve);
router.post('/admin/:id/reject', authMiddleware, requireRole('ADMIN'), HospitalController.reject);
router.get('/admin/analytics', authMiddleware, requireRole('ADMIN'), HospitalController.getAnalytics);

export default router;
