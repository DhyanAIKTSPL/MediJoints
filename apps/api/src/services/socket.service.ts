import { Server } from 'socket.io';
import {
    ServerToClientEvents,
    ClientToServerEvents,
    BedUpdatePayload,
    SOSAlertPayload,
    SOSResponsePayload,
    NotificationPayload,
    ReservationUpdatePayload
} from '@medijoints/shared';

let io: Server<ClientToServerEvents, ServerToClientEvents> | null = null;

export const initSocketService = (socketIo: Server<ClientToServerEvents, ServerToClientEvents>) => {
    io = socketIo;
    console.log('📡 Socket service initialized');
};

export const getIO = () => io;

// Broadcast bed update to all connected clients
export const broadcastBedUpdate = (data: BedUpdatePayload) => {
    if (io) {
        io.emit('bed:updated', { ...data, timestamp: new Date().toISOString() });
        console.log(`🛏️ Bed update broadcast: ${data.type} = ${data.count}`);
    }
};

// Broadcast SOS alert to all hospitals
export const broadcastSOSAlert = (data: SOSAlertPayload) => {
    if (io) {
        io.emit('sos:alert', data);
        console.log(`🚨 SOS alert broadcast: ${data.id}`);
    }
};

// Send SOS update (status change)
export const broadcastSOSUpdate = (data: SOSAlertPayload) => {
    if (io) {
        io.emit('sos:update', data);
        console.log(`📍 SOS update broadcast: ${data.id} → ${data.status}`);
    }
};

// Send SOS response to specific customer
export const sendSOSResponse = (customerId: string, data: SOSResponsePayload) => {
    if (io) {
        io.to(`user:${customerId}`).emit('sos:response', data);
        console.log(`🏥 SOS response sent to customer: ${customerId}`);
    }
};

// Send notification to specific user
export const sendNotification = (userId: string, data: Omit<NotificationPayload, 'id' | 'created_at'>) => {
    if (io) {
        const notification: NotificationPayload = {
            ...data,
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            created_at: new Date().toISOString()
        };
        io.to(`user:${userId}`).emit('notification', notification);
        console.log(`🔔 Notification sent to: ${userId} - ${data.title}`);
    }
};

// Send notification to hospital owner
export const sendHospitalNotification = (hospitalId: string, data: Omit<NotificationPayload, 'id' | 'created_at'>) => {
    if (io) {
        const notification: NotificationPayload = {
            ...data,
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            created_at: new Date().toISOString()
        };
        io.to(`hospital:${hospitalId}`).emit('notification', notification);
        console.log(`🏥 Hospital notification: ${hospitalId} - ${data.title}`);
    }
};

// Broadcast reservation update
export const broadcastReservationUpdate = (hospitalId: string, data: ReservationUpdatePayload) => {
    if (io) {
        io.emit('reservation:update', data);
        io.to(`hospital:${hospitalId}`).emit('reservation:update', data);
        console.log(`📋 Reservation update: ${data.id} → ${data.status}`);
    }
};
