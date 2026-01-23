import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock redis
vi.mock('../config/redis', () => ({
    redisClient: {
        get: vi.fn().mockResolvedValue(null),
        setEx: vi.fn().mockResolvedValue('OK'),
        del: vi.fn().mockResolvedValue(1)
    }
}));

// Mock socket service
vi.mock('./socket.service', () => ({
    broadcastBedUpdate: vi.fn(),
    sendNotification: vi.fn()
}));

// Mock database
const mockQuery = vi.fn();
vi.mock('../config/db', () => ({
    query: (...args: any[]) => mockQuery(...args)
}));

import { HospitalService } from '../services/hospital.service';
import { broadcastBedUpdate } from './socket.service';
import { redisClient } from '../config/redis';

describe('HospitalService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('register', () => {
        it('should create hospital with pending status', async () => {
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

            const result = await HospitalService.register(
                {
                    name: 'City Hospital',
                    email: 'hospital@test.com',
                    phone: '123456',
                    address: '123 Street',
                    locationLat: 19.076,
                    locationLng: 72.877,
                    licenseNumber: 'LIC001',
                    specializations: ['Cardiology'],
                    ownerId: 'user-123'
                },
                [{ type: 'ICU', totalCount: 10, availableCount: 8 }]
            );

            expect(result.id).toBe('hosp-123');
            expect(result.status).toBe('pending');
        });

        it('should create bed entries for hospital', async () => {
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{ id: 'hosp-123', name: 'Hospital' }]
                })
                .mockResolvedValue({ rows: [] });

            await HospitalService.register(
                {
                    name: 'Hospital',
                    email: 'test@test.com',
                    phone: '123',
                    address: 'Address',
                    locationLat: 0,
                    locationLng: 0,
                    licenseNumber: 'LIC',
                    specializations: [],
                    ownerId: 'user-123'
                },
                [
                    { type: 'ICU', totalCount: 10, availableCount: 5 },
                    { type: 'GENERAL', totalCount: 50, availableCount: 30 }
                ]
            );

            // Hospital insert + 2 bed inserts
            expect(mockQuery).toHaveBeenCalledTimes(3);
        });
    });

    describe('getApprovedWithBeds', () => {
        it('should return cached data if available', async () => {
            const cachedData = [{ id: 'hosp-1', name: 'Cached Hospital' }];
            vi.mocked(redisClient.get).mockResolvedValueOnce(JSON.stringify(cachedData));

            const result = await HospitalService.getApprovedWithBeds();

            expect(result).toEqual(cachedData);
            expect(mockQuery).not.toHaveBeenCalled();
        });

        it('should query database and cache result if not cached', async () => {
            vi.mocked(redisClient.get).mockResolvedValueOnce(null);
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'hosp-1', name: 'DB Hospital', beds: [] }]
            });

            const result = await HospitalService.getApprovedWithBeds();

            expect(result).toHaveLength(1);
            expect(redisClient.setEx).toHaveBeenCalled();
        });
    });

    describe('approve', () => {
        it('should update hospital status to approved', async () => {
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{
                        id: 'hosp-123',
                        status: 'approved',
                        owner_id: 'user-123'
                    }]
                })
                .mockResolvedValueOnce({ rows: [] }); // Notification insert

            const result = await HospitalService.approve('hosp-123', 'admin-123');

            expect(result.status).toBe('approved');
            expect(redisClient.del).toHaveBeenCalledWith('hospitals:approved');
        });

        it('should create notification for hospital owner', async () => {
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{ id: 'hosp-123', owner_id: 'user-123' }]
                })
                .mockResolvedValueOnce({ rows: [] });

            await HospitalService.approve('hosp-123', 'admin-123');

            // Check notification query was called
            expect(mockQuery).toHaveBeenCalledTimes(2);
            const notificationCall = mockQuery.mock.calls[1];
            expect(notificationCall[0]).toContain('notifications');
        });
    });

    describe('reject', () => {
        it('should update hospital status to rejected with reason', async () => {
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{
                        id: 'hosp-123',
                        status: 'rejected',
                        owner_id: 'user-123'
                    }]
                })
                .mockResolvedValueOnce({ rows: [] });

            const result = await HospitalService.reject('hosp-123', 'admin-123', 'Invalid license');

            expect(result.status).toBe('rejected');
        });
    });

    describe('updateBedCount', () => {
        it('should update bed count and broadcast via socket', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ hospital_id: 'hosp-123', type: 'ICU', available_count: 5 }]
            });

            const result = await HospitalService.updateBedCount('hosp-123', 'ICU', 5);

            expect(result.available_count).toBe(5);
            expect(broadcastBedUpdate).toHaveBeenCalledWith({
                hospitalId: 'hosp-123',
                type: 'ICU',
                count: 5
            });
            expect(redisClient.del).toHaveBeenCalledWith('hospitals:approved');
        });
    });

    describe('getById', () => {
        it('should return hospital with beds and owner info', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'hosp-123',
                    name: 'City Hospital',
                    owner_name: 'John Doe',
                    beds: [{ type: 'ICU', total: 10, available: 5 }]
                }]
            });

            const result = await HospitalService.getById('hosp-123');

            expect(result.name).toBe('City Hospital');
            expect(result.owner_name).toBe('John Doe');
            expect(result.beds).toHaveLength(1);
        });

        it('should return undefined for non-existent hospital', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            const result = await HospitalService.getById('nonexistent');

            expect(result).toBeUndefined();
        });
    });
});
