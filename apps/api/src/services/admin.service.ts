import { query } from '../config/db';

export const AdminService = {
    // Get all users with pagination
    async getAllUsers(page = 1, limit = 20, role?: string) {
        const offset = (page - 1) * limit;
        let queryText = `
            SELECT id, email, role, name, phone, is_active, created_at
            FROM users
        `;
        const params: any[] = [];

        if (role) {
            queryText += ` WHERE role = $1`;
            params.push(role);
        }

        queryText += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        const result = await query(queryText, params);

        // Get total count
        let countQuery = `SELECT COUNT(*) FROM users`;
        if (role) countQuery += ` WHERE role = $1`;
        const countResult = await query(countQuery, role ? [role] : []);

        return {
            users: result.rows,
            total: parseInt(countResult.rows[0].count),
            page,
            totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
        };
    },

    // Get all hospitals with pagination
    async getAllHospitals(page = 1, limit = 20, status?: string) {
        const offset = (page - 1) * limit;
        let queryText = `
            SELECT h.*, u.name as owner_name, u.email as owner_email,
                   (SELECT json_agg(json_build_object('type', b.type, 'total', b.total_count, 'available', b.available_count))
                    FROM beds b WHERE b.hospital_id = h.id) as beds
            FROM hospitals h
            LEFT JOIN users u ON h.owner_id = u.id
        `;
        const params: any[] = [];

        if (status) {
            queryText += ` WHERE h.status = $1`;
            params.push(status);
        }

        queryText += ` ORDER BY h.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        const result = await query(queryText, params);

        // Get total count
        let countQuery = `SELECT COUNT(*) FROM hospitals`;
        if (status) countQuery += ` WHERE status = $1`;
        const countResult = await query(countQuery, status ? [status] : []);

        return {
            hospitals: result.rows,
            total: parseInt(countResult.rows[0].count),
            page,
            totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
        };
    },

    // Suspend/Activate user
    async toggleUserStatus(userId: string, isActive: boolean) {
        const result = await query(
            `UPDATE users SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
            [userId, isActive]
        );
        return result.rows[0];
    },

    // Suspend/Activate hospital
    async toggleHospitalStatus(hospitalId: string, isActive: boolean) {
        const result = await query(
            `UPDATE hospitals SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
            [hospitalId, isActive]
        );
        return result.rows[0];
    },

    // Get dashboard analytics
    async getDashboardStats() {
        const stats = await query(`
            SELECT 
                (SELECT COUNT(*) FROM users WHERE role = 'CUSTOMER') as total_customers,
                (SELECT COUNT(*) FROM users WHERE role = 'HOSPITAL') as total_hospital_users,
                (SELECT COUNT(*) FROM hospitals WHERE status = 'approved') as approved_hospitals,
                (SELECT COUNT(*) FROM hospitals WHERE status = 'pending') as pending_hospitals,
                (SELECT COUNT(*) FROM hospitals WHERE status = 'rejected') as rejected_hospitals,
                (SELECT COALESCE(SUM(total_count), 0) FROM beds) as total_beds,
                (SELECT COALESCE(SUM(available_count), 0) FROM beds) as available_beds,
                (SELECT COUNT(*) FROM reservations) as total_reservations,
                (SELECT COUNT(*) FROM reservations WHERE status = 'pending') as pending_reservations,
                (SELECT COUNT(*) FROM reservations WHERE status = 'confirmed') as active_reservations,
                (SELECT COUNT(*) FROM sos_alerts) as total_sos,
                (SELECT COUNT(*) FROM sos_alerts WHERE status = 'active') as active_sos,
                (SELECT COUNT(*) FROM sos_alerts WHERE status = 'resolved') as resolved_sos
        `);
        return stats.rows[0];
    },

    // Get recent activity
    async getRecentActivity(limit = 20) {
        const activities: any[] = [];

        // Recent reservations
        const reservations = await query(`
            SELECT 'reservation' as type, r.id, r.status, r.created_at, 
                   u.name as customer_name, h.name as hospital_name
            FROM reservations r
            JOIN users u ON r.customer_id = u.id
            JOIN hospitals h ON r.hospital_id = h.id
            ORDER BY r.created_at DESC LIMIT 5
        `);
        activities.push(...reservations.rows);

        // Recent SOS
        const sos = await query(`
            SELECT 'sos' as type, s.id, s.status, s.created_at,
                   u.name as customer_name, h.name as hospital_name
            FROM sos_alerts s
            JOIN users u ON s.customer_id = u.id
            LEFT JOIN hospitals h ON s.responded_by = h.id
            ORDER BY s.created_at DESC LIMIT 5
        `);
        activities.push(...sos.rows);

        // Recent hospital registrations
        const hospitals = await query(`
            SELECT 'hospital_registration' as type, h.id, h.status, h.created_at,
                   h.name as hospital_name, u.name as owner_name
            FROM hospitals h
            JOIN users u ON h.owner_id = u.id
            ORDER BY h.created_at DESC LIMIT 5
        `);
        activities.push(...hospitals.rows);

        // Sort by date and limit
        return activities
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, limit);
    },

    // Get all notifications for a user
    async getNotifications(userId: string, unreadOnly = false) {
        let queryText = `
            SELECT * FROM notifications WHERE user_id = $1
        `;
        if (unreadOnly) {
            queryText += ` AND is_read = false`;
        }
        queryText += ` ORDER BY created_at DESC LIMIT 50`;

        const result = await query(queryText, [userId]);
        return result.rows;
    },

    // Mark notifications as read
    async markNotificationsRead(userId: string, notificationIds?: string[]) {
        let queryText = `UPDATE notifications SET is_read = true WHERE user_id = $1`;
        const params: any[] = [userId];

        if (notificationIds && notificationIds.length > 0) {
            queryText += ` AND id = ANY($2)`;
            params.push(notificationIds);
        }

        await query(queryText, params);
        return { success: true };
    }
};
