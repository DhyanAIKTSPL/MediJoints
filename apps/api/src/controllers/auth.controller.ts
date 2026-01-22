import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';

// Extend Express Request to include user info
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                email: string;
                role: string;
            };
        }
    }
}

// Auth middleware
export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = AuthService.verifyToken(token);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};

// Role-based access middleware
export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        next();
    };
};

export const AuthController = {
    // Register customer
    async registerCustomer(req: Request, res: Response) {
        try {
            const { email, password, name, phone } = req.body;
            if (!email || !password || !name) {
                return res.status(400).json({ error: 'Email, password, and name are required' });
            }
            const result = await AuthService.registerCustomer({ email, password, name, phone });
            res.status(201).json(result);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Register hospital
    async registerHospital(req: Request, res: Response) {
        try {
            const { email, password, name, phone, hospitalData, beds } = req.body;
            if (!email || !password || !name || !hospitalData || !beds) {
                return res.status(400).json({ error: 'All fields are required' });
            }
            const result = await AuthService.registerHospital({ email, password, name, phone, hospitalData, beds });
            res.status(201).json(result);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Login
    async login(req: Request, res: Response) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ error: 'Email and password are required' });
            }
            const result = await AuthService.login(email, password);
            res.json(result);
        } catch (error: any) {
            res.status(401).json({ error: error.message });
        }
    },

    // Refresh token
    async refreshToken(req: Request, res: Response) {
        try {
            const { refreshToken } = req.body;
            if (!refreshToken) {
                return res.status(400).json({ error: 'Refresh token required' });
            }
            const result = await AuthService.refreshToken(refreshToken);
            res.json(result);
        } catch (error: any) {
            res.status(401).json({ error: error.message });
        }
    },

    // Get current user profile
    async getProfile(req: Request, res: Response) {
        try {
            const profile = await AuthService.getProfile(req.user!.userId);
            res.json(profile);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    },

    // Update profile
    async updateProfile(req: Request, res: Response) {
        try {
            const { name, phone, avatarUrl, emergencyContacts } = req.body;
            const profile = await AuthService.updateProfile(req.user!.userId, {
                name, phone, avatarUrl, emergencyContacts
            });
            res.json(profile);
        } catch (error: any) {
            res.status(400).json({ error: error.message });
        }
    }
};
