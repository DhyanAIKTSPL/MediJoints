"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BedService = void 0;
const db_1 = require("../config/db");
const redis_1 = require("../config/redis");
const socket_service_1 = require("./socket.service");
class BedService {
    static async updateBed(hospitalId, type, count) {
        // 1. Update Database
        await (0, db_1.query)(`INSERT INTO beds (hospital_id, type, count, updated_at) 
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (hospital_id, type) 
       DO UPDATE SET count = EXCLUDED.count, updated_at = NOW()`, [hospitalId, type, count]);
        // 2. Update Redis Cache
        await redis_1.redisClient.hSet(`hospital:${hospitalId}:beds`, type, count.toString());
        // 3. Broadcast to Real-time clients
        (0, socket_service_1.broadcastBedUpdate)({ hospitalId, type, count });
        return { hospitalId, type, count };
    }
    static async getBeds(hospitalId) {
        // 1. Try Redis
        const cached = await redis_1.redisClient.hGetAll(`hospital:${hospitalId}:beds`);
        if (Object.keys(cached).length > 0) {
            return cached;
        }
        // 2. Fallback to DB
        const result = await (0, db_1.query)('SELECT type, count FROM beds WHERE hospital_id = $1', [hospitalId]);
        // 3. Re-populate Redis
        const beds = {};
        for (const row of result.rows) {
            beds[row.type] = row.count.toString();
            await redis_1.redisClient.hSet(`hospital:${hospitalId}:beds`, row.type, row.count.toString());
        }
        return beds;
    }
}
exports.BedService = BedService;
