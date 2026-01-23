"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
// Root endpoint
app.get('/', (_, res) => {
    res.json({
        name: 'MediJoints API',
        version: '1.0.0',
        health: '/health',
        docs: 'API endpoints: /api/auth, /api/hospitals, /api/reservations, /api/sos, /api/admin'
    });
});
// Database connection test endpoint (for debugging)
app.get('/api/db-test', async (req, res) => {
    const secret = req.query.secret;
    if (secret !== 'setup-medijoints-db') {
        return res.status(401).json({ error: 'Add ?secret=setup-medijoints-db' });
    }
    const dbUrl = process.env.DATABASE_URL || 'NOT SET';
    const maskedUrl = dbUrl.replace(/:[^:@]+@/, ':****@'); // Hide password
    try {
        const { Pool } = await Promise.resolve().then(() => __importStar(require('pg')));
        const pool = new Pool({
            connectionString: dbUrl,
            ssl: { rejectUnauthorized: false },
            connectionTimeoutMillis: 10000
        });
        const result = await pool.query('SELECT NOW() as time, current_database() as db');
        await pool.end();
        res.json({
            success: true,
            database_url: maskedUrl,
            connection: 'OK',
            server_time: result.rows[0].time,
            database_name: result.rows[0].db
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            database_url: maskedUrl,
            error: error.message,
            code: error.code,
            hint: dbUrl === 'NOT SET'
                ? 'DATABASE_URL environment variable is not set!'
                : 'Check if DATABASE_URL is the External URL (not Internal)'
        });
    }
});
// Migration endpoint (run once to setup database)
app.get('/api/migrate', async (req, res) => {
    const secret = req.query.secret;
    if (secret !== process.env.JWT_SECRET && secret !== 'setup-medijoints-db') {
        return res.status(401).json({ error: 'Unauthorized. Add ?secret=setup-medijoints-db' });
    }
    try {
        const { query } = await Promise.resolve().then(() => __importStar(require('./config/db')));
        const bcrypt = await Promise.resolve().then(() => __importStar(require('bcryptjs')));
        // Drop and create tables
        await query(`
            DROP TABLE IF EXISTS notifications CASCADE;
            DROP TABLE IF EXISTS sos_alerts CASCADE;
            DROP TABLE IF EXISTS reservations CASCADE;
            DROP TABLE IF EXISTS beds CASCADE;
            DROP TABLE IF EXISTS hospitals CASCADE;
            DROP TABLE IF EXISTS users CASCADE;
        `);
        await query(`
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'CUSTOMER',
                name VARCHAR(255) NOT NULL,
                phone VARCHAR(50),
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS hospitals (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255),
                phone VARCHAR(50),
                address TEXT,
                location_lat DECIMAL(10, 7),
                location_lng DECIMAL(10, 7),
                license_number VARCHAR(100),
                specializations TEXT[],
                status VARCHAR(50) DEFAULT 'pending',
                rating DECIMAL(2, 1) DEFAULT 0,
                owner_id UUID REFERENCES users(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS beds (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
                type VARCHAR(50) NOT NULL,
                total_count INTEGER DEFAULT 0,
                available_count INTEGER DEFAULT 0,
                price_per_day DECIMAL(10, 2) DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS reservations (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                customer_id UUID REFERENCES users(id),
                hospital_id UUID REFERENCES hospitals(id),
                bed_type VARCHAR(50) NOT NULL,
                status VARCHAR(50) DEFAULT 'pending',
                patient_name VARCHAR(255),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS sos_alerts (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                customer_id UUID REFERENCES users(id),
                location_lat DECIMAL(10, 7),
                location_lng DECIMAL(10, 7),
                status VARCHAR(50) DEFAULT 'active',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS notifications (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id),
                type VARCHAR(100) NOT NULL,
                title VARCHAR(255) NOT NULL,
                message TEXT,
                is_read BOOLEAN DEFAULT false,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        // Seed users
        const adminHash = await bcrypt.hash('admin123', 10);
        const userHash = await bcrypt.hash('password123', 10);
        await query(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5)`, ['admin@medijoints.com', adminHash, 'ADMIN', 'System Admin', '+91-9999999999']);
        await query(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5)`, ['customer@test.com', userHash, 'CUSTOMER', 'Test Customer', '+91-8888888888']);
        await query(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5)`, ['hospital@test.com', userHash, 'HOSPITAL', 'Hospital Admin', '+91-7777777777']);
        res.json({
            success: true,
            message: 'Database migrated and seeded!',
            credentials: {
                admin: 'admin@medijoints.com / admin123',
                customer: 'customer@test.com / password123',
                hospital: 'hospital@test.com / password123'
            }
        });
    }
    catch (error) {
        console.error('Migration error:', error);
        res.status(500).json({
            error: 'Migration failed',
            details: error.message || 'Unknown error',
            stack: error.stack?.split('\n').slice(0, 3),
            code: error.code
        });
    }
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
