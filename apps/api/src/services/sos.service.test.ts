import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock socket service
vi.mock('./socket.service', () => ({
    broadcastSOSAlert: vi.fn(),
    broadcastSOSUpdate: vi.fn(),
    sendSOSResponse: vi.fn(),
    sendNotification: vi.fn()
}));

// Mock database
const mockQuery = vi.fn();
vi.mock('../config/db', () => ({
    query: (...args: any[]) => mockQuery(...args)
}));

import { SOSService } from '../services/sos.service';
import { broadcastSOSAlert, broadcastSOSUpdate, sendSOSResponse } from './socket.service';

describe('SOSService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('create', () => {
        it('should create SOS alert and broadcast to hospitals', async () => {
            // Mock alert creation
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{
                        id: 'sos-123',
                        customer_id: 'cust-123',
                        location_lat: 19.076,
                        location_lng: 72.877,
                        status: 'active',
                        emergency_type: 'medical',
                        created_at: new Date().toISOString()
                    }]
                })
                // Mock customer info
                .mockResolvedValueOnce({
                    rows: [{ name: 'John Doe', phone: '+91-1234567890' }]
                })
                // Mock nearby hospitals
                .mockResolvedValueOnce({
                    rows: [
                        { id: 'hosp-1', owner_user_id: 'user-1', name: 'Hospital 1' },
                        { id: 'hosp-2', owner_user_id: 'user-2', name: 'Hospital 2' }
                    ]
                })
                // Mock notification inserts
                .mockResolvedValue({ rows: [] });

            const result = await SOSService.create({
                customerId: 'cust-123',
                locationLat: 19.076,
                locationLng: 72.877
            });

            expect(result.alert).toBeDefined();
            expect(result.alert.id).toBe('sos-123');
            expect(result.alert.status).toBe('active');
            expect(broadcastSOSAlert).toHaveBeenCalled();
        });

        it('should use default emergency type if not provided', async () => {
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{ id: 'sos-123', emergency_type: 'medical', status: 'active', created_at: new Date() }]
                })
                .mockResolvedValueOnce({ rows: [{ name: 'Test', phone: '123' }] })
                .mockResolvedValueOnce({ rows: [] });

            await SOSService.create({
                customerId: 'cust-123',
                locationLat: 19.076,
                locationLng: 72.877
            });

            const insertCall = mockQuery.mock.calls[0];
            expect(insertCall[1]).toContain('medical');
        });
    });

    describe('respond', () => {
        it('should update SOS status to responding', async () => {
            // Mock existing alert check
            mockQuery
                .mockResolvedValueOnce({
                    rows: [{ id: 'sos-123', status: 'active', responded_by: null, customer_id: 'cust-123' }]
                })
                // Mock update
                .mockResolvedValueOnce({
                    rows: [{
                        id: 'sos-123',
                        status: 'responding',
                        customer_id: 'cust-123',
                        location_lat: 19.076,
                        location_lng: 72.877
                    }]
                })
                // Mock hospital info
                .mockResolvedValueOnce({
                    rows: [{ id: 'hosp-123', name: 'City Hospital', phone: '+91-123', address: '123 Street' }]
                })
                // Mock notification insert
                .mockResolvedValueOnce({ rows: [] });

            const result = await SOSService.respond('sos-123', 'hosp-123');

            expect(result.alert.status).toBe('responding');
            expect(sendSOSResponse).toHaveBeenCalledWith('cust-123', expect.any(Object));
            expect(broadcastSOSUpdate).toHaveBeenCalled();
        });

        it('should throw error if SOS already responded to', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', responded_by: 'hosp-456' }]
            });

            await expect(SOSService.respond('sos-123', 'hosp-123'))
                .rejects.toThrow('This SOS has already been responded to');
        });

        it('should throw error if SOS not active', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', status: 'resolved', responded_by: null }]
            });

            await expect(SOSService.respond('sos-123', 'hosp-123'))
                .rejects.toThrow('This SOS is no longer active');
        });

        it('should throw error if SOS not found', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(SOSService.respond('nonexistent', 'hosp-123'))
                .rejects.toThrow('SOS alert not found');
        });
    });

    describe('resolve', () => {
        it('should mark SOS as resolved', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'sos-123',
                    status: 'resolved',
                    customer_id: 'cust-123'
                }]
            });

            const result = await SOSService.resolve('sos-123', 'hosp-123');

            expect(result.status).toBe('resolved');
            expect(broadcastSOSUpdate).toHaveBeenCalled();
        });

        it('should throw error if not the responder', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(SOSService.resolve('sos-123', 'wrong-hosp'))
                .rejects.toThrow('SOS alert not found or you are not the responder');
        });
    });

    describe('cancel', () => {
        it('should cancel active SOS by customer', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', status: 'cancelled', customer_id: 'cust-123' }]
            });

            const result = await SOSService.cancel('sos-123', 'cust-123');

            expect(result.status).toBe('cancelled');
            expect(broadcastSOSUpdate).toHaveBeenCalled();
        });

        it('should throw error if cannot cancel', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(SOSService.cancel('sos-123', 'wrong-cust'))
                .rejects.toThrow('SOS alert not found or cannot be cancelled');
        });
    });

    describe('getActive', () => {
        it('should return active and responding SOS alerts', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [
                    { id: 'sos-1', status: 'active', customer_name: 'John' },
                    { id: 'sos-2', status: 'responding', customer_name: 'Jane' }
                ]
            });

            const result = await SOSService.getActive();

            expect(result).toHaveLength(2);
            expect(result[0].status).toBe('active');
        });
    });
});
