import { query } from '../config/db';
import { redisClient } from '../config/redis';
import { broadcastBedUpdate, sendNotification } from './socket.service';

export interface HospitalRegistration {
    name: string;
    email: string;
    phone: string;
    address: string;
    locationLat: number;
    locationLng: number;
    licenseNumber: string;
    specializations: string[];
    description?: string;
    ownerId: string;
}

export interface BedSetup {
    type: string;
    totalCount: number;
    availableCount: number;
    pricePerDay?: number;
}

export const HospitalService = {
    // Register a new hospital (status: pending)
    async register(data: HospitalRegistration, beds: BedSetup[]) {
        const hospitalResult = await query(
            `INSERT INTO hospitals (name, email, phone, address, location_lat, location_lng, license_number, specializations, description, owner_id, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
             RETURNING *`,
            [data.name, data.email, data.phone, data.address, data.locationLat, data.locationLng, data.licenseNumber, data.specializations, data.description, data.ownerId]
        );

        const hospital = hospitalResult.rows[0];

        // Create bed entries
        for (const bed of beds) {
            await query(
                `INSERT INTO beds (hospital_id, type, total_count, available_count, price_per_day)
                 VALUES ($1, $2, $3, $4, $5)`,
                [hospital.id, bed.type, bed.totalCount, bed.availableCount, bed.pricePerDay || 0]
            );
        }

        return hospital;
    },

    // Get all hospitals by status
    async getByStatus(status: string) {
        const result = await query(
            `SELECT h.*, 
                    json_agg(json_build_object('type', b.type, 'total', b.total_count, 'available', b.available_count)) as beds
             FROM hospitals h
             LEFT JOIN beds b ON h.id = b.hospital_id
             WHERE h.status = $1
             GROUP BY h.id
             ORDER BY h.created_at DESC`,
            [status]
        );
        return result.rows;
    },

    // Get all approved hospitals with bed availability
    async getApprovedWithBeds() {
        // Try cache first
        const cached = await redisClient.get('hospitals:approved');
        if (cached) {
            return JSON.parse(cached);
        }

        const result = await query(
            `SELECT h.*, 
                    json_agg(json_build_object('type', b.type, 'total', b.total_count, 'available', b.available_count, 'price', b.price_per_day)) as beds
             FROM hospitals h
             LEFT JOIN beds b ON h.id = b.hospital_id
             WHERE h.status = 'approved' AND h.is_active = true
             GROUP BY h.id
             ORDER BY h.rating DESC`
        );

        // Cache for 30 seconds
        await redisClient.setEx('hospitals:approved', 30, JSON.stringify(result.rows));
        return result.rows;
    },

    // Get single hospital by ID
    async getById(id: string) {
        const result = await query(
            `SELECT h.*, 
                    u.name as owner_name, u.email as owner_email,
                    json_agg(json_build_object('type', b.type, 'total', b.total_count, 'available', b.available_count, 'price', b.price_per_day)) as beds
             FROM hospitals h
             LEFT JOIN users u ON h.owner_id = u.id
             LEFT JOIN beds b ON h.id = b.hospital_id
             WHERE h.id = $1
             GROUP BY h.id, u.name, u.email`,
            [id]
        );
        return result.rows[0];
    },

    // Get hospital by owner ID
    async getByOwnerId(ownerId: string) {
        const result = await query(
            `SELECT h.*, 
                    json_agg(json_build_object('type', b.type, 'total', b.total_count, 'available', b.available_count, 'price', b.price_per_day)) as beds
             FROM hospitals h
             LEFT JOIN beds b ON h.id = b.hospital_id
             WHERE h.owner_id = $1
             GROUP BY h.id`,
            [ownerId]
        );
        return result.rows[0];
    },

    // Admin: Approve hospital
    async approve(hospitalId: string, adminId: string) {
        const result = await query(
            `UPDATE hospitals 
             SET status = 'approved', approved_at = NOW(), approved_by = $2, updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [hospitalId, adminId]
        );

        // Invalidate cache
        await redisClient.del('hospitals:approved');

        // Send notification to hospital owner
        if (result.rows[0]) {
            await query(
                `INSERT INTO notifications (user_id, type, title, message)
                 VALUES ($1, 'hospital_approved', 'Hospital Approved!', 'Congratulations! Your hospital registration has been approved. You can now receive reservations.')`,
                [result.rows[0].owner_id]
            );

            // Real-time socket notification
            sendNotification(result.rows[0].owner_id, {
                type: 'hospital_approved',
                title: '🎉 Hospital Approved!',
                message: 'Congratulations! Your hospital registration has been approved. You can now receive reservations.',
                data: { hospitalId, status: 'approved' }
            });
        }

        return result.rows[0];
    },

    // Admin: Reject hospital
    async reject(hospitalId: string, adminId: string, reason: string) {
        const result = await query(
            `UPDATE hospitals 
             SET status = 'rejected', rejection_reason = $3, approved_by = $2, updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [hospitalId, adminId, reason]
        );

        if (result.rows[0]) {
            await query(
                `INSERT INTO notifications (user_id, type, title, message)
                 VALUES ($1, 'hospital_rejected', 'Hospital Registration Rejected', $2)`,
                [result.rows[0].owner_id, `Your hospital registration was rejected. Reason: ${reason}`]
            );

            // Real-time socket notification
            sendNotification(result.rows[0].owner_id, {
                type: 'hospital_rejected',
                title: '❌ Registration Rejected',
                message: `Your hospital registration was rejected. Reason: ${reason}`,
                data: { hospitalId, status: 'rejected', reason }
            });
        }

        return result.rows[0];
    },

    // Update bed availability
    async updateBedCount(hospitalId: string, type: string, availableCount: number) {
        const result = await query(
            `UPDATE beds 
             SET available_count = $3, updated_at = NOW()
             WHERE hospital_id = $1 AND type = $2
             RETURNING *`,
            [hospitalId, type, availableCount]
        );

        // Invalidate cache
        await redisClient.del('hospitals:approved');
        await redisClient.del(`hospital:${hospitalId}:beds`);

        // Broadcast update via Socket.IO
        broadcastBedUpdate({ hospitalId, type, count: availableCount });

        return result.rows[0];
    },

    // Get analytics for admin
    async getAnalytics() {
        const stats = await query(`
            SELECT 
                (SELECT COUNT(*) FROM hospitals WHERE status = 'approved') as approved_hospitals,
                (SELECT COUNT(*) FROM hospitals WHERE status = 'pending') as pending_hospitals,
                (SELECT COUNT(*) FROM users WHERE role = 'CUSTOMER') as total_customers,
                (SELECT SUM(total_count) FROM beds) as total_beds,
                (SELECT SUM(available_count) FROM beds) as available_beds,
                (SELECT COUNT(*) FROM reservations WHERE status = 'pending') as pending_reservations,
                (SELECT COUNT(*) FROM sos_alerts WHERE status = 'active') as active_sos
        `);
        return stats.rows[0];
    }
};
