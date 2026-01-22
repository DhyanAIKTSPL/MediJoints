"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.broadcastReservationUpdate = exports.sendHospitalNotification = exports.sendNotification = exports.sendSOSResponse = exports.broadcastSOSUpdate = exports.broadcastSOSAlert = exports.broadcastBedUpdate = exports.getIO = exports.initSocketService = void 0;
let io = null;
const initSocketService = (socketIo) => {
    io = socketIo;
    console.log('📡 Socket service initialized');
};
exports.initSocketService = initSocketService;
const getIO = () => io;
exports.getIO = getIO;
// Broadcast bed update to all connected clients
const broadcastBedUpdate = (data) => {
    if (io) {
        io.emit('bed:updated', { ...data, timestamp: new Date().toISOString() });
        console.log(`🛏️ Bed update broadcast: ${data.type} = ${data.count}`);
    }
};
exports.broadcastBedUpdate = broadcastBedUpdate;
// Broadcast SOS alert to all hospitals
const broadcastSOSAlert = (data) => {
    if (io) {
        io.emit('sos:alert', data);
        console.log(`🚨 SOS alert broadcast: ${data.id}`);
    }
};
exports.broadcastSOSAlert = broadcastSOSAlert;
// Send SOS update (status change)
const broadcastSOSUpdate = (data) => {
    if (io) {
        io.emit('sos:update', data);
        console.log(`📍 SOS update broadcast: ${data.id} → ${data.status}`);
    }
};
exports.broadcastSOSUpdate = broadcastSOSUpdate;
// Send SOS response to specific customer
const sendSOSResponse = (customerId, data) => {
    if (io) {
        io.to(`user:${customerId}`).emit('sos:response', data);
        console.log(`🏥 SOS response sent to customer: ${customerId}`);
    }
};
exports.sendSOSResponse = sendSOSResponse;
// Send notification to specific user
const sendNotification = (userId, data) => {
    if (io) {
        const notification = {
            ...data,
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            created_at: new Date().toISOString()
        };
        io.to(`user:${userId}`).emit('notification', notification);
        console.log(`🔔 Notification sent to: ${userId} - ${data.title}`);
    }
};
exports.sendNotification = sendNotification;
// Send notification to hospital owner
const sendHospitalNotification = (hospitalId, data) => {
    if (io) {
        const notification = {
            ...data,
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            created_at: new Date().toISOString()
        };
        io.to(`hospital:${hospitalId}`).emit('notification', notification);
        console.log(`🏥 Hospital notification: ${hospitalId} - ${data.title}`);
    }
};
exports.sendHospitalNotification = sendHospitalNotification;
// Broadcast reservation update
const broadcastReservationUpdate = (hospitalId, data) => {
    if (io) {
        io.emit('reservation:update', data);
        io.to(`hospital:${hospitalId}`).emit('reservation:update', data);
        console.log(`📋 Reservation update: ${data.id} → ${data.status}`);
    }
};
exports.broadcastReservationUpdate = broadcastReservationUpdate;
