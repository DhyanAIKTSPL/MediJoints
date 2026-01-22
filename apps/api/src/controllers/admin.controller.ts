import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';

export const AdminController = {
    // Get dashboard stats
    async getDashboardStats(req: Request, res: Response) {
        try {
            const stats = await AdminService.getDashboardStats();
            res.json(stats);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get all users
    async getUsers(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const role = req.query.role as string | undefined;

            const result = await AdminService.getAllUsers(page, limit, role);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get all hospitals
    async getHospitals(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const status = req.query.status as string | undefined;

            const result = await AdminService.getAllHospitals(page, limit, status);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Toggle user status
    async toggleUserStatus(req: Request, res: Response) {
        try {
            const { isActive } = req.body;
            const user = await AdminService.toggleUserStatus(req.params.id, isActive);
            res.json(user);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Toggle hospital status
    async toggleHospitalStatus(req: Request, res: Response) {
        try {
            const { isActive } = req.body;
            const hospital = await AdminService.toggleHospitalStatus(req.params.id, isActive);
            res.json(hospital);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Get recent activity
    async getRecentActivity(req: Request, res: Response) {
        try {
            const limit = parseInt(req.query.limit as string) || 20;
            const activity = await AdminService.getRecentActivity(limit);
            res.json(activity);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Get notifications
    async getNotifications(req: Request, res: Response) {
        try {
            const unreadOnly = req.query.unread === 'true';
            const notifications = await AdminService.getNotifications(req.user!.userId, unreadOnly);
            res.json(notifications);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    },

    // Mark notifications as read
    async markNotificationsRead(req: Request, res: Response) {
        try {
            const { notificationIds } = req.body;
            await AdminService.markNotificationsRead(req.user!.userId, notificationIds);
            res.json({ success: true });
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }
};
