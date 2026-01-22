import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authMiddleware, requireRole } from '../controllers/auth.controller';

const router = Router();

// All admin routes require ADMIN role
router.use(authMiddleware, requireRole('ADMIN'));

router.get('/stats', AdminController.getDashboardStats);
router.get('/users', AdminController.getUsers);
router.get('/hospitals', AdminController.getHospitals);
router.put('/users/:id/status', AdminController.toggleUserStatus);
router.put('/hospitals/:id/status', AdminController.toggleHospitalStatus);
router.get('/activity', AdminController.getRecentActivity);

// Notifications (available for all authenticated users, but using admin controller)
router.get('/notifications', AdminController.getNotifications);
router.post('/notifications/read', AdminController.markNotificationsRead);

export default router;
