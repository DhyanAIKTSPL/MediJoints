"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
// Mock redis
vitest_1.vi.mock('../config/redis', () => ({
    redisClient: {
        get: vitest_1.vi.fn().mockResolvedValue(null),
        setEx: vitest_1.vi.fn().mockResolvedValue('OK'),
        del: vitest_1.vi.fn().mockResolvedValue(1)
    }
}));
// Mock socket service
vitest_1.vi.mock('./socket.service', () => ({
    broadcastBedUpdate: vitest_1.vi.fn(),
    sendNotification: vitest_1.vi.fn()
}));
// Mock database
const mockQuery = vitest_1.vi.fn();
vitest_1.vi.mock('../config/db', () => ({
    query: (...args) => mockQuery(...args)
}));
const hospital_service_1 = require("../services/hospital.service");
const socket_service_1 = require("./socket.service");
const redis_1 = require("../config/redis");
(0, vitest_1.describe)('HospitalService', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.clearAllMocks();
    });
    (0, vitest_1.describe)('register', () => {
        (0, vitest_1.it)('should create hospital with pending status', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{
                        id: 'hosp-123',
                        name: 'City Hospital',
                        status: 'pending',
                        owner_id: 'user-123'
                    }]
            })
                .mockResolvedValue({ rows: [] }); // Bed inserts
            const result = await hospital_service_1.HospitalService.register({
                name: 'City Hospital',
                email: 'hospital@test.com',
                phone: '123456',
                address: '123 Street',
                locationLat: 19.076,
                locationLng: 72.877,
                licenseNumber: 'LIC001',
                specializations: ['Cardiology'],
                ownerId: 'user-123'
            }, [{ type: 'ICU', totalCount: 10, availableCount: 8 }]);
            (0, vitest_1.expect)(result.id).toBe('hosp-123');
            (0, vitest_1.expect)(result.status).toBe('pending');
        });
        (0, vitest_1.it)('should create bed entries for hospital', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{ id: 'hosp-123', name: 'Hospital' }]
            })
                .mockResolvedValue({ rows: [] });
            await hospital_service_1.HospitalService.register({
                name: 'Hospital',
                email: 'test@test.com',
                phone: '123',
                address: 'Address',
                locationLat: 0,
                locationLng: 0,
                licenseNumber: 'LIC',
                specializations: [],
                ownerId: 'user-123'
            }, [
                { type: 'ICU', totalCount: 10, availableCount: 5 },
                { type: 'GENERAL', totalCount: 50, availableCount: 30 }
            ]);
            // Hospital insert + 2 bed inserts
            (0, vitest_1.expect)(mockQuery).toHaveBeenCalledTimes(3);
        });
    });
    (0, vitest_1.describe)('getApprovedWithBeds', () => {
        (0, vitest_1.it)('should return cached data if available', async () => {
            const cachedData = [{ id: 'hosp-1', name: 'Cached Hospital' }];
            vitest_1.vi.mocked(redis_1.redisClient.get).mockResolvedValueOnce(JSON.stringify(cachedData));
            const result = await hospital_service_1.HospitalService.getApprovedWithBeds();
            (0, vitest_1.expect)(result).toEqual(cachedData);
            (0, vitest_1.expect)(mockQuery).not.toHaveBeenCalled();
        });
        (0, vitest_1.it)('should query database and cache result if not cached', async () => {
            vitest_1.vi.mocked(redis_1.redisClient.get).mockResolvedValueOnce(null);
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'hosp-1', name: 'DB Hospital', beds: [] }]
            });
            const result = await hospital_service_1.HospitalService.getApprovedWithBeds();
            (0, vitest_1.expect)(result).toHaveLength(1);
            (0, vitest_1.expect)(redis_1.redisClient.setEx).toHaveBeenCalled();
        });
    });
    (0, vitest_1.describe)('approve', () => {
        (0, vitest_1.it)('should update hospital status to approved', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{
                        id: 'hosp-123',
                        status: 'approved',
                        owner_id: 'user-123'
                    }]
            })
                .mockResolvedValueOnce({ rows: [] }); // Notification insert
            const result = await hospital_service_1.HospitalService.approve('hosp-123', 'admin-123');
            (0, vitest_1.expect)(result.status).toBe('approved');
            (0, vitest_1.expect)(redis_1.redisClient.del).toHaveBeenCalledWith('hospitals:approved');
        });
        (0, vitest_1.it)('should create notification for hospital owner', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{ id: 'hosp-123', owner_id: 'user-123' }]
            })
                .mockResolvedValueOnce({ rows: [] });
            await hospital_service_1.HospitalService.approve('hosp-123', 'admin-123');
            // Check notification query was called
            (0, vitest_1.expect)(mockQuery).toHaveBeenCalledTimes(2);
            const notificationCall = mockQuery.mock.calls[1];
            (0, vitest_1.expect)(notificationCall[0]).toContain('notifications');
        });
    });
    (0, vitest_1.describe)('reject', () => {
        (0, vitest_1.it)('should update hospital status to rejected with reason', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{
                        id: 'hosp-123',
                        status: 'rejected',
                        owner_id: 'user-123'
                    }]
            })
                .mockResolvedValueOnce({ rows: [] });
            const result = await hospital_service_1.HospitalService.reject('hosp-123', 'admin-123', 'Invalid license');
            (0, vitest_1.expect)(result.status).toBe('rejected');
        });
    });
    (0, vitest_1.describe)('updateBedCount', () => {
        (0, vitest_1.it)('should update bed count and broadcast via socket', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ hospital_id: 'hosp-123', type: 'ICU', available_count: 5 }]
            });
            const result = await hospital_service_1.HospitalService.updateBedCount('hosp-123', 'ICU', 5);
            (0, vitest_1.expect)(result.available_count).toBe(5);
            (0, vitest_1.expect)(socket_service_1.broadcastBedUpdate).toHaveBeenCalledWith({
                hospitalId: 'hosp-123',
                type: 'ICU',
                count: 5
            });
            (0, vitest_1.expect)(redis_1.redisClient.del).toHaveBeenCalledWith('hospitals:approved');
        });
    });
    (0, vitest_1.describe)('getById', () => {
        (0, vitest_1.it)('should return hospital with beds and owner info', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                        id: 'hosp-123',
                        name: 'City Hospital',
                        owner_name: 'John Doe',
                        beds: [{ type: 'ICU', total: 10, available: 5 }]
                    }]
            });
            const result = await hospital_service_1.HospitalService.getById('hosp-123');
            (0, vitest_1.expect)(result.name).toBe('City Hospital');
            (0, vitest_1.expect)(result.owner_name).toBe('John Doe');
            (0, vitest_1.expect)(result.beds).toHaveLength(1);
        });
        (0, vitest_1.it)('should return undefined for non-existent hospital', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            const result = await hospital_service_1.HospitalService.getById('nonexistent');
            (0, vitest_1.expect)(result).toBeUndefined();
        });
    });
});
