"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
// Mock socket service
vitest_1.vi.mock('./socket.service', () => ({
    broadcastSOSAlert: vitest_1.vi.fn(),
    broadcastSOSUpdate: vitest_1.vi.fn(),
    sendSOSResponse: vitest_1.vi.fn(),
    sendNotification: vitest_1.vi.fn()
}));
// Mock database
const mockQuery = vitest_1.vi.fn();
vitest_1.vi.mock('../config/db', () => ({
    query: (...args) => mockQuery(...args)
}));
const sos_service_1 = require("../services/sos.service");
const socket_service_1 = require("./socket.service");
(0, vitest_1.describe)('SOSService', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.clearAllMocks();
    });
    (0, vitest_1.describe)('create', () => {
        (0, vitest_1.it)('should create SOS alert and broadcast to hospitals', async () => {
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
            const result = await sos_service_1.SOSService.create({
                customerId: 'cust-123',
                locationLat: 19.076,
                locationLng: 72.877
            });
            (0, vitest_1.expect)(result.alert).toBeDefined();
            (0, vitest_1.expect)(result.alert.id).toBe('sos-123');
            (0, vitest_1.expect)(result.alert.status).toBe('active');
            (0, vitest_1.expect)(socket_service_1.broadcastSOSAlert).toHaveBeenCalled();
        });
        (0, vitest_1.it)('should use default emergency type if not provided', async () => {
            mockQuery
                .mockResolvedValueOnce({
                rows: [{ id: 'sos-123', emergency_type: 'medical', status: 'active', created_at: new Date() }]
            })
                .mockResolvedValueOnce({ rows: [{ name: 'Test', phone: '123' }] })
                .mockResolvedValueOnce({ rows: [] });
            await sos_service_1.SOSService.create({
                customerId: 'cust-123',
                locationLat: 19.076,
                locationLng: 72.877
            });
            const insertCall = mockQuery.mock.calls[0];
            (0, vitest_1.expect)(insertCall[1]).toContain('medical');
        });
    });
    (0, vitest_1.describe)('respond', () => {
        (0, vitest_1.it)('should update SOS status to responding', async () => {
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
            const result = await sos_service_1.SOSService.respond('sos-123', 'hosp-123');
            (0, vitest_1.expect)(result.alert.status).toBe('responding');
            (0, vitest_1.expect)(socket_service_1.sendSOSResponse).toHaveBeenCalledWith('cust-123', vitest_1.expect.any(Object));
            (0, vitest_1.expect)(socket_service_1.broadcastSOSUpdate).toHaveBeenCalled();
        });
        (0, vitest_1.it)('should throw error if SOS already responded to', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', responded_by: 'hosp-456' }]
            });
            await (0, vitest_1.expect)(sos_service_1.SOSService.respond('sos-123', 'hosp-123'))
                .rejects.toThrow('This SOS has already been responded to');
        });
        (0, vitest_1.it)('should throw error if SOS not active', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', status: 'resolved', responded_by: null }]
            });
            await (0, vitest_1.expect)(sos_service_1.SOSService.respond('sos-123', 'hosp-123'))
                .rejects.toThrow('This SOS is no longer active');
        });
        (0, vitest_1.it)('should throw error if SOS not found', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            await (0, vitest_1.expect)(sos_service_1.SOSService.respond('nonexistent', 'hosp-123'))
                .rejects.toThrow('SOS alert not found');
        });
    });
    (0, vitest_1.describe)('resolve', () => {
        (0, vitest_1.it)('should mark SOS as resolved', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                        id: 'sos-123',
                        status: 'resolved',
                        customer_id: 'cust-123'
                    }]
            });
            const result = await sos_service_1.SOSService.resolve('sos-123', 'hosp-123');
            (0, vitest_1.expect)(result.status).toBe('resolved');
            (0, vitest_1.expect)(socket_service_1.broadcastSOSUpdate).toHaveBeenCalled();
        });
        (0, vitest_1.it)('should throw error if not the responder', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            await (0, vitest_1.expect)(sos_service_1.SOSService.resolve('sos-123', 'wrong-hosp'))
                .rejects.toThrow('SOS alert not found or you are not the responder');
        });
    });
    (0, vitest_1.describe)('cancel', () => {
        (0, vitest_1.it)('should cancel active SOS by customer', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'sos-123', status: 'cancelled', customer_id: 'cust-123' }]
            });
            const result = await sos_service_1.SOSService.cancel('sos-123', 'cust-123');
            (0, vitest_1.expect)(result.status).toBe('cancelled');
            (0, vitest_1.expect)(socket_service_1.broadcastSOSUpdate).toHaveBeenCalled();
        });
        (0, vitest_1.it)('should throw error if cannot cancel', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });
            await (0, vitest_1.expect)(sos_service_1.SOSService.cancel('sos-123', 'wrong-cust'))
                .rejects.toThrow('SOS alert not found or cannot be cancelled');
        });
    });
    (0, vitest_1.describe)('getActive', () => {
        (0, vitest_1.it)('should return active and responding SOS alerts', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [
                    { id: 'sos-1', status: 'active', customer_name: 'John' },
                    { id: 'sos-2', status: 'responding', customer_name: 'Jane' }
                ]
            });
            const result = await sos_service_1.SOSService.getActive();
            (0, vitest_1.expect)(result).toHaveLength(2);
            (0, vitest_1.expect)(result[0].status).toBe('active');
        });
    });
});
