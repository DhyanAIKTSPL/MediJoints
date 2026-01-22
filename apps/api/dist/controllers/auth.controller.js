"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = exports.requireRole = exports.authMiddleware = void 0;
const auth_service_1 = require("../services/auth.service");
// Auth middleware
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = auth_service_1.AuthService.verifyToken(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};
exports.authMiddleware = authMiddleware;
// Role-based access middleware
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        next();
    };
};
exports.requireRole = requireRole;
exports.AuthController = {
    // Register customer
    async registerCustomer(req, res) {
        try {
            const { email, password, name, phone } = req.body;
            if (!email || !password || !name) {
                return res.status(400).json({ error: 'Email, password, and name are required' });
            }
            const result = await auth_service_1.AuthService.registerCustomer({ email, password, name, phone });
            res.status(201).json(result);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Register hospital
    async registerHospital(req, res) {
        try {
            const { email, password, name, phone, hospitalData, beds } = req.body;
            if (!email || !password || !name || !hospitalData || !beds) {
                return res.status(400).json({ error: 'All fields are required' });
            }
            const result = await auth_service_1.AuthService.registerHospital({ email, password, name, phone, hospitalData, beds });
            res.status(201).json(result);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Login
    async login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            const result = await auth_service_1.AuthService.login(email, password);
            res.json(result);
        }
        catch (error) {
            res.status(401).json({ error: error.message });
        }
    },
    // Refresh token
    async refreshToken(req, res) {
        try {
            const { refreshToken } = req.body;
            if (!refreshToken) {
                return res.status(400).json({ error: 'Refresh token required' });
            }
            const result = await auth_service_1.AuthService.refreshToken(refreshToken);
            res.json(result);
        }
        catch (error) {
            res.status(401).json({ error: error.message });
        }
    },
    // Get current user profile
    async getProfile(req, res) {
        try {
            const profile = await auth_service_1.AuthService.getProfile(req.user.userId);
            res.json(profile);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    },
    // Update profile
    async updateProfile(req, res) {
        try {
            const { name, phone, avatarUrl, emergencyContacts } = req.body;
            const profile = await auth_service_1.AuthService.updateProfile(req.user.userId, {
                name, phone, avatarUrl, emergencyContacts
            });
            res.json(profile);
        }
        catch (error) {
            res.status(400).json({ error: error.message });
        }
    }
};
