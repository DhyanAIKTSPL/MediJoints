import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db';
import { HospitalService, HospitalRegistration, BedSetup } from './hospital.service';

const JWT_SECRET = process.env.JWT_SECRET || 'medijoints-secret-key-2024';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'medijoints-refresh-secret-2024';

export interface RegisterCustomer {
    email: string;
    password: string;
    name: string;
    phone?: string;
}

export interface RegisterHospital extends RegisterCustomer {
    hospitalData: HospitalRegistration;
    beds: BedSetup[];
}

export const AuthService = {
    // Register customer
    async registerCustomer(data: RegisterCustomer) {
        const existingUser = await query('SELECT id FROM users WHERE email = $1', [data.email]);
        if (existingUser.rows.length > 0) {
            throw new Error('Email already registered');
        }

        const passwordHash = await bcrypt.hash(data.password, 10);
        const result = await query(
            `INSERT INTO users (email, password_hash, role, name, phone)
             VALUES ($1, $2, 'CUSTOMER', $3, $4)
             RETURNING id, email, role, name, phone`,
            [data.email, passwordHash, data.name, data.phone]
        );

        return this.generateTokens(result.rows[0]);
    },

    // Register hospital (creates user + hospital record in pending status)
    async registerHospital(data: RegisterHospital) {
        const existingUser = await query('SELECT id FROM users WHERE email = $1', [data.email]);
        if (existingUser.rows.length > 0) {
            throw new Error('Email already registered');
        }

        const existingHospital = await query('SELECT id FROM hospitals WHERE email = $1', [data.hospitalData.email]);
        if (existingHospital.rows.length > 0) {
            throw new Error('Hospital email already registered');
        }

        const passwordHash = await bcrypt.hash(data.password, 10);

        // Create hospital owner user
        const userResult = await query(
            `INSERT INTO users (email, password_hash, role, name, phone)
             VALUES ($1, $2, 'HOSPITAL', $3, $4)
             RETURNING id, email, role, name, phone`,
            [data.email, passwordHash, data.name, data.phone]
        );

        const user = userResult.rows[0];

        // Create hospital record
        const hospital = await HospitalService.register(
            { ...data.hospitalData, ownerId: user.id },
            data.beds
        );

        return {
            ...this.generateTokens(user),
            hospital: {
                id: hospital.id,
                status: hospital.status,
                name: hospital.name
            }
        };
    },

    // Login (auto-detects role)
    async login(email: string, password: string) {
        const result = await query(
            `SELECT id, email, password_hash, role, name, phone, is_active FROM users WHERE email = $1`,
            [email]
        );

        if (result.rows.length === 0) {
            throw new Error('Invalid credentials');
        }

        const user = result.rows[0];

        if (!user.is_active) {
            throw new Error('Account is suspended. Please contact support.');
        }

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
            throw new Error('Invalid credentials');
        }

        // For hospital users, also return hospital status
        let hospitalInfo = null;
        if (user.role === 'HOSPITAL') {
            const hospital = await HospitalService.getByOwnerId(user.id);
            if (hospital) {
                hospitalInfo = {
                    id: hospital.id,
                    name: hospital.name,
                    status: hospital.status
                };
            }
        }

        return {
            ...this.generateTokens({
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                phone: user.phone
            }),
            hospital: hospitalInfo
        };
    },

    // Generate JWT tokens
    generateTokens(user: { id: string; email: string; role: string; name: string; phone?: string }) {
        const accessToken = jwt.sign(
            { userId: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        const refreshToken = jwt.sign(
            { userId: user.id },
            JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        return {
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                phone: user.phone
            },
            accessToken,
            refreshToken
        };
    },

    // Verify JWT token
    verifyToken(token: string) {
        try {
            return jwt.verify(token, JWT_SECRET) as { userId: string; email: string; role: string };
        } catch {
            throw new Error('Invalid or expired token');
        }
    },

    // Refresh access token
    async refreshToken(token: string) {
        try {
            const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as { userId: string };
            const result = await query(
                `SELECT id, email, role, name, phone FROM users WHERE id = $1 AND is_active = true`,
                [decoded.userId]
            );

            if (result.rows.length === 0) {
                throw new Error('User not found or inactive');
            }

            return this.generateTokens(result.rows[0]);
        } catch {
            throw new Error('Invalid refresh token');
        }
    },

    // Get user profile
    async getProfile(userId: string) {
        const result = await query(
            `SELECT id, email, role, name, phone, avatar_url, emergency_contacts, created_at
             FROM users WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            throw new Error('User not found');
        }

        const user = result.rows[0];

        // For hospital users, include hospital info
        if (user.role === 'HOSPITAL') {
            const hospital = await HospitalService.getByOwnerId(userId);
            return { ...user, hospital };
        }

        return user;
    },

    // Update profile
    async updateProfile(userId: string, data: { name?: string; phone?: string; avatarUrl?: string; emergencyContacts?: any[] }) {
        const updates: string[] = [];
        const values: any[] = [];
        let paramIndex = 1;

        if (data.name) {
            updates.push(`name = $${paramIndex++}`);
            values.push(data.name);
        }
        if (data.phone) {
            updates.push(`phone = $${paramIndex++}`);
            values.push(data.phone);
        }
        if (data.avatarUrl) {
            updates.push(`avatar_url = $${paramIndex++}`);
            values.push(data.avatarUrl);
        }
        if (data.emergencyContacts) {
            updates.push(`emergency_contacts = $${paramIndex++}`);
            values.push(JSON.stringify(data.emergencyContacts));
        }

        if (updates.length === 0) {
            throw new Error('No fields to update');
        }

        updates.push(`updated_at = NOW()`);
        values.push(userId);

        const result = await query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, email, role, name, phone, avatar_url, emergency_contacts`,
            values
        );

        return result.rows[0];
    }
};
