import { Router } from 'express';
import { ReservationController } from '../controllers/reservation.controller';
import { authMiddleware, requireRole } from '../controllers/auth.controller';

const router = Router();

// Customer routes
router.post('/', authMiddleware, requireRole('CUSTOMER'), ReservationController.create);
router.get('/my/history', authMiddleware, requireRole('CUSTOMER'), ReservationController.getCustomerHistory);
router.post('/:id/cancel', authMiddleware, requireRole('CUSTOMER'), ReservationController.cancel);

// Hospital routes
router.get('/hospital/list', authMiddleware, requireRole('HOSPITAL'), ReservationController.getHospitalReservations);
router.post('/:id/confirm', authMiddleware, requireRole('HOSPITAL'), ReservationController.confirm);
router.post('/:id/reject', authMiddleware, requireRole('HOSPITAL'), ReservationController.reject);
router.post('/:id/complete', authMiddleware, requireRole('HOSPITAL'), ReservationController.complete);

export default router;
