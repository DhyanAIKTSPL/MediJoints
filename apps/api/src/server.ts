import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { ServerToClientEvents, ClientToServerEvents } from '@medijoints/shared';
import { initSocketService } from './services/socket.service';

// Import routes
import authRoutes from './routes/auth.routes';
import hospitalRoutes from './routes/hospital.routes';
import reservationRoutes from './routes/reservation.routes';
import sosRoutes from './routes/sos.routes';
import adminRoutes from './routes/admin.routes';

const app = express();
const httpServer = createServer(app);

// Socket.IO setup with typed events
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    }
});

// Initialize socket service
initSocketService(io);

// CORS Configuration - allow frontend domains
const allowedOrigins: string[] = [
    process.env.CLIENT_URL || '',
    'https://medijoints-jwhs.onrender.com',
    'https://medijoints.onrender.com',
    'http://localhost:5173',
    'http://localhost:3000'
].filter((origin): origin is string => Boolean(origin));

// Middleware
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));
app.use(express.json());

// Health check
app.get('/health', (_, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/admin', adminRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Join user-specific room for notifications
    socket.on('joinRoom', (room: string) => {
        socket.join(room);
        console.log(`📍 ${socket.id} joined room: ${room}`);
    });

    // Leave room
    socket.on('leaveRoom', (room: string) => {
        socket.leave(room);
        console.log(`🚪 ${socket.id} left room: ${room}`);
    });

    socket.on('disconnect', () => {
        console.log(`❌ Client disconnected: ${socket.id}`);
    });
});

// Error handling middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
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

export { io };
