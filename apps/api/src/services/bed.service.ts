import { query } from '../config/db';
import { redisClient } from '../config/redis';
import { broadcastBedUpdate } from './socket.service';
import { BedType } from '@medijoints/shared';

export class BedService {
    static async updateBed(hospitalId: string, type: BedType, count: number) {
        // 1. Update Database
        await query(
            `INSERT INTO beds (hospital_id, type, count, updated_at) 
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (hospital_id, type) 
       DO UPDATE SET count = EXCLUDED.count, updated_at = NOW()`,
            [hospitalId, type, count]
        );

        // 2. Update Redis Cache
        await redisClient.hSet(`hospital:${hospitalId}:beds`, type, count.toString());

        // 3. Broadcast to Real-time clients
        broadcastBedUpdate({ hospitalId, type, count });

        return { hospitalId, type, count };
    }

    static async getBeds(hospitalId: string) {
        // 1. Try Redis
        const cached = await redisClient.hGetAll(`hospital:${hospitalId}:beds`);
        if (Object.keys(cached).length > 0) {
            return cached;
        }

        // 2. Fallback to DB
        const result = await query('SELECT type, count FROM beds WHERE hospital_id = $1', [hospitalId]);

        // 3. Re-populate Redis
        const beds: Record<string, string> = {};
        for (const row of result.rows) {
            beds[row.type] = row.count.toString();
            await redisClient.hSet(`hospital:${hospitalId}:beds`, row.type, row.count.toString());
        }

        return beds;
    }
}
