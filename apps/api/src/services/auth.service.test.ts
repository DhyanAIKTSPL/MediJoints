import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';

// Mock database first
const mockQuery = vi.fn();
vi.mock('../config/db', () => ({
    query: (...args: any[]) => mockQuery(...args)
}));

// Import after mocks are set up
import { AuthService } from './auth.service';

describe('AuthService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockQuery.mockReset();
    });

    describe('registerCustomer', () => {
        it('should create a new customer user', async () => {
            // Mock for existing user check
            mockQuery.mockResolvedValueOnce({ rows: [] });
            // Mock for insert
            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-123',
                    email: 'test@test.com',
                    role: 'CUSTOMER',
                    name: 'Test User',
                    phone: '1234567890'
                }]
            });

            const result = await AuthService.registerCustomer({
                email: 'test@test.com',
                password: 'password123',
                name: 'Test User',
                phone: '1234567890'
            });

            expect(result).toBeDefined();
            expect(result.user.email).toBe('test@test.com');
            expect(result.user.role).toBe('CUSTOMER');
            expect(result.accessToken).toBeDefined();
        });

        it('should hash the password before storing', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'user-123', email: 'test@test.com', role: 'CUSTOMER', name: 'Test' }]
            });

            await AuthService.registerCustomer({
                email: 'test@test.com',
                password: 'password123',
                name: 'Test User'
            });

            // Verify query was called with a hashed password (starts with $2a$)
            expect(mockQuery).toHaveBeenCalledTimes(2);
            const insertCall = mockQuery.mock.calls[1];
            expect(insertCall[1][1]).toMatch(/^\$2a\$/); // bcrypt hash pattern
        });

        it('should throw error for duplicate email', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

            await expect(AuthService.registerCustomer({
                email: 'existing@test.com',
                password: 'password123',
                name: 'Test'
            })).rejects.toThrow('Email already registered');
        });
    });

    describe('login', () => {
        it('should return tokens for valid credentials', async () => {
            const hashedPassword = await bcrypt.hash('password123', 10);

            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-123',
                    email: 'test@test.com',
                    password_hash: hashedPassword,
                    role: 'CUSTOMER',
                    name: 'Test User',
                    phone: '+91-1234567890',
                    is_active: true
                }]
            });

            const result = await AuthService.login('test@test.com', 'password123');

            expect(result).toBeDefined();
            expect(result.accessToken).toBeDefined();
            expect(result.refreshToken).toBeDefined();
            expect(result.user.email).toBe('test@test.com');
        });

        it('should throw error for non-existent user', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(AuthService.login('nobody@test.com', 'password123'))
                .rejects.toThrow('Invalid credentials');
        });

        it('should throw error for wrong password', async () => {
            const hashedPassword = await bcrypt.hash('correctpassword', 10);

            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-123',
                    email: 'test@test.com',
                    password_hash: hashedPassword,
                    role: 'CUSTOMER',
                    is_active: true
                }]
            });

            await expect(AuthService.login('test@test.com', 'wrongpassword'))
                .rejects.toThrow('Invalid credentials');
        });

        it('should throw error for inactive user', async () => {
            const hashedPassword = await bcrypt.hash('password123', 10);

            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-123',
                    email: 'test@test.com',
                    password_hash: hashedPassword,
                    role: 'CUSTOMER',
                    is_active: false
                }]
            });

            await expect(AuthService.login('test@test.com', 'password123'))
                .rejects.toThrow('Account is suspended');
        });
    });

    describe('getProfile', () => {
        it('should return user profile', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-123',
                    email: 'test@test.com',
                    name: 'Test User',
                    role: 'CUSTOMER',
                    phone: '1234567890'
                }]
            });

            const result = await AuthService.getProfile('user-123');

            expect(result).toBeDefined();
            expect(result.email).toBe('test@test.com');
        });

        it('should throw error for non-existent user', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(AuthService.getProfile('non-existent'))
                .rejects.toThrow('User not found');
        });
    });
});
