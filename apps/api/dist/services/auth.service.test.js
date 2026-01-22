"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
// Mock database first
const mockQuery = vitest_1.vi.fn();
vitest_1.vi.mock('../config/db', () => ({
    query: (...args) => mockQuery(...args)
}));
// Import after mocks are set up
const auth_service_1 = require("./auth.service");
(0, vitest_1.describe)('AuthService', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.clearAllMocks();
        mockQuery.mockReset();
    });
    (0, vitest_1.describe)('registerCustomer', () => {
        (0, vitest_1.it)('should create a new customer user', async () => {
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
            const result = await auth_service_1.AuthService.registerCustomer({
                email: 'test@test.com',
                password: 'password123',
                name: 'Test User',
                phone: '1234567890'
            });
            (0, vitest_1.expect)(result).toBeDefined();
            (0, vitest_1.expect)(result.user.email).toBe('test@test.com');
            (0, vitest_1.expect)(result.user.role).toBe('CUSTOMER');
            (0, vitest_1.expect)(result.accessToken).toBeDefined();
        });
        (0, vitest_1.it)('should hash the password before storing', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'user-123', email: 'test@test.com', role: 'CUSTOMER', name: 'Test' }]
            });
            await auth_service_1.AuthService.registerCustomer({
                email: 'test@test.com',
                password: 'password123',
                name: 'Test User'
            });
            // Verify query was called with a hashed password (starts with $2a$)
            (0, vitest_1.expect)(mockQuery).toHaveBeenCalledTimes(2);
            const insertCall = mockQuery.mock.calls[1];
            (0, vitest_1.expect)(insertCall[1][1]).toMatch(/^\$2a\$/); // bcrypt hash pattern
        });
        (0, vitest_1.it)('should throw error for duplicate email', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });
            await (0, vitest_1.expect)(auth_service_1.AuthService.registerCustomer({
                email: 'existing@test.com',
                password: 'password123',
                name: 'Test'
            })).rejects.toThrow('Email already registered');
        });
    });
    (0, vitest_1.describe)('login', () => {
        (0, vitest_1.it)('should return tokens for valid credentials', async () => {
            const hashedPassword = await bcryptjs_1.default.hash('password123', 10);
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
            const result = await auth_service_1.AuthService.login('test@test.com', 'password123');
            (0, vitest_1.expect)(result).toBeDefined();
            (0, vitest_1.expect)(result.accessToken).toBeDefined();
            (0, vitest_1.expect)(result.refreshToken).toBeDefined();
            (0, vitest_1.expect)(result.user.email).toBe('test@test.com');
        });
        (0, vitest_1.it)('should throw error for non-existent user', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            await (0, vitest_1.expect)(auth_service_1.AuthService.login('nobody@test.com', 'password123'))
                .rejects.toThrow('Invalid credentials');
        });
        (0, vitest_1.it)('should throw error for wrong password', async () => {
            const hashedPassword = await bcryptjs_1.default.hash('correctpassword', 10);
            mockQuery.mockResolvedValueOnce({
                rows: [{
                        id: 'user-123',
                        email: 'test@test.com',
                        password_hash: hashedPassword,
                        role: 'CUSTOMER',
                        is_active: true
                    }]
            });
            await (0, vitest_1.expect)(auth_service_1.AuthService.login('test@test.com', 'wrongpassword'))
                .rejects.toThrow('Invalid credentials');
        });
        (0, vitest_1.it)('should throw error for inactive user', async () => {
            const hashedPassword = await bcryptjs_1.default.hash('password123', 10);
            mockQuery.mockResolvedValueOnce({
                rows: [{
                        id: 'user-123',
                        email: 'test@test.com',
                        password_hash: hashedPassword,
                        role: 'CUSTOMER',
                        is_active: false
                    }]
            });
            await (0, vitest_1.expect)(auth_service_1.AuthService.login('test@test.com', 'password123'))
                .rejects.toThrow('Account is suspended');
        });
    });
    (0, vitest_1.describe)('getProfile', () => {
        (0, vitest_1.it)('should return user profile', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                        id: 'user-123',
                        email: 'test@test.com',
                        name: 'Test User',
                        role: 'CUSTOMER',
                        phone: '1234567890'
                    }]
            });
            const result = await auth_service_1.AuthService.getProfile('user-123');
            (0, vitest_1.expect)(result).toBeDefined();
            (0, vitest_1.expect)(result.email).toBe('test@test.com');
        });
        (0, vitest_1.it)('should throw error for non-existent user', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            await (0, vitest_1.expect)(auth_service_1.AuthService.getProfile('non-existent'))
                .rejects.toThrow('User not found');
        });
    });
});
