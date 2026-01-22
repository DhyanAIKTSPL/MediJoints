"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminController = void 0;
const admin_service_1 = require("../services/admin.service");
exports.AdminController = {
    // Get dashboard stats
    async getDashboardStats(req, res) {
        try {
            const stats = await admin_service_1.AdminService.getDashboardStats();
            res.json(stats);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get all users
    async getUsers(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const role = req.query.role;
            const result = await admin_service_1.AdminService.getAllUsers(page, limit, role);
            res.json(result);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get all hospitals
    async getHospitals(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const status = req.query.status;
            const result = await admin_service_1.AdminService.getAllHospitals(page, limit, status);
            res.json(result);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Toggle user status
    async toggleUserStatus(req, res) {
        try {
            const { isActive } = req.body;
            const user = await admin_service_1.AdminService.toggleUserStatus(req.params.id, isActive);
            res.json(user);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Toggle hospital status
    async toggleHospitalStatus(req, res) {
        try {
            const { isActive } = req.body;
            const hospital = await admin_service_1.AdminService.toggleHospitalStatus(req.params.id, isActive);
            res.json(hospital);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Get recent activity
    async getRecentActivity(req, res) {
        try {
            const limit = parseInt(req.query.limit) || 20;
            const activity = await admin_service_1.AdminService.getRecentActivity(limit);
            res.json(activity);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Get notifications
    async getNotifications(req, res) {
        try {
            const unreadOnly = req.query.unread === 'true';
            const notifications = await admin_service_1.AdminService.getNotifications(req.user.userId, unreadOnly);
            res.json(notifications);
        }
        catch (error) {
            res.status(500).json({ error: error.message });
        }
    },
    // Mark notifications as read
    async markNotificationsRead(req, res) {
        try {
            const { notificationIds } = req.body;
            await admin_service_1.AdminService.markNotificationsRead(req.user.userId, notificationIds);
            res.json({ success: true });
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    }
};
