"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.io = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const socket_service_1 = require("./services/socket.service");
// Import routes
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const hospital_routes_1 = __importDefault(require("./routes/hospital.routes"));
const reservation_routes_1 = __importDefault(require("./routes/reservation.routes"));
const sos_routes_1 = __importDefault(require("./routes/sos.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
const app = (0, express_1.default)();
const httpServer = (0, http_1.createServer)(app);
// Socket.IO setup with typed events
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    }
});
exports.io = io;
// Initialize socket service
(0, socket_service_1.initSocketService)(io);
// CORS Configuration - allow frontend domains
const allowedOrigins = [
    process.env.CLIENT_URL || '',
    'https://medijoints-jwhs.onrender.com',
    'https://medijoints.onrender.com',
    'http://localhost:5173',
    'http://localhost:3000'
].filter((origin) => Boolean(origin));
// Middleware
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true
}));
app.use(express_1.default.json());
// Health check
app.get('/health', (_, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// API Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/hospitals', hospital_routes_1.default);
app.use('/api/reservations', reservation_routes_1.default);
app.use('/api/sos', sos_routes_1.default);
app.use('/api/admin', admin_routes_1.default);
// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    // Join user-specific room for notifications
    socket.on('joinRoom', (room) => {
        socket.join(room);
        console.log(`📍 ${socket.id} joined room: ${room}`);
    });
    // Leave room
    socket.on('leaveRoom', (room) => {
        socket.leave(room);
        console.log(`🚪 ${socket.id} left room: ${room}`);
    });
    socket.on('disconnect', () => {
        console.log(`❌ Client disconnected: ${socket.id}`);
    });
});
// Error handling middleware
app.use((err, _req, res, _next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
    console.log(`
🏥 MediJoints API Server
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 Server running on port ${PORT}
📡 WebSocket ready for connections
🔗 Health check: http://localhost:${PORT}/health
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `);
});
