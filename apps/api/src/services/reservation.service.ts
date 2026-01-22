import { query } from '../config/db';
import { redisClient } from '../config/redis';
import { getIO, sendNotification, sendHospitalNotification } from './socket.service';

export interface CreateReservation {
    customerId: string;
    hospitalId: string;
    bedType: string;
    patientName: string;
    patientPhone: string;
    notes?: string;
}

export const ReservationService = {
    // Create a new reservation with bed lock
    async create(data: CreateReservation) {
        const lockKey = `lock:bed:${data.hospitalId}:${data.bedType}`;

        // Try to acquire lock (5 minute expiry)
        const locked = await redisClient.setNX(lockKey, data.customerId);
        if (!locked) {
            throw new Error('Bed type is currently being reserved by another user');
        }
        await redisClient.expire(lockKey, 300); // 5 minutes

        try {
            // Check bed availability
            const bed = await query(
                `SELECT available_count FROM beds WHERE hospital_id = $1 AND type = $2`,
                [data.hospitalId, data.bedType]
            );

            if (!bed.rows[0] || bed.rows[0].available_count <= 0) {
                await redisClient.del(lockKey);
                throw new Error('No beds available for this type');
            }

            // Create reservation
            const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes to confirm
            const result = await query(
                `INSERT INTO reservations (customer_id, hospital_id, bed_type, patient_name, patient_phone, notes, expires_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [data.customerId, data.hospitalId, data.bedType, data.patientName, data.patientPhone, data.notes, expiresAt]
            );

            // Temporarily decrease available count
            await query(
                `UPDATE beds SET available_count = available_count - 1, updated_at = NOW()
                 WHERE hospital_id = $1 AND type = $2`,
                [data.hospitalId, data.bedType]
            );

            // Notify hospital
            await query(
                `INSERT INTO notifications (user_id, type, title, message, data)
                 SELECT owner_id, 'new_reservation', 'New Reservation Request', $2, $3
                 FROM hospitals WHERE id = $1`,
                [data.hospitalId, `New reservation for ${data.bedType} bed`, JSON.stringify({ reservationId: result.rows[0].id })]
            );

            // Emit socket event
            const io = getIO();
            io?.to(`hospital:${data.hospitalId}`).emit('reservation:update', result.rows[0]);

            return result.rows[0];
        } catch (error) {
            await redisClient.del(lockKey);
            throw error;
        }
    },

    // Confirm reservation (hospital action)
    async confirm(reservationId: string, hospitalId: string) {
        const result = await query(
            `UPDATE reservations 
             SET status = 'confirmed', confirmed_at = NOW()
             WHERE id = $1 AND hospital_id = $2 AND status = 'pending'
             RETURNING *`,
            [reservationId, hospitalId]
        );

        if (!result.rows[0]) {
            throw new Error('Reservation not found or already processed');
        }

        const reservation = result.rows[0];

        // Release lock
        await redisClient.del(`lock:bed:${hospitalId}:${reservation.bed_type}`);

        // Notify customer
        await query(
            `INSERT INTO notifications (user_id, type, title, message)
             VALUES ($1, 'reservation_confirmed', 'Reservation Confirmed!', 'Your bed reservation has been confirmed by the hospital.')`,
            [reservation.customer_id]
        );

        // Real-time socket notification
        sendNotification(reservation.customer_id, {
            type: 'reservation_confirmed',
            title: '✅ Reservation Confirmed!',
            message: 'Your bed reservation has been confirmed by the hospital. Please arrive on time.',
            data: { reservationId, status: 'confirmed' }
        });

        const io = getIO();
        io?.to(`user:${reservation.customer_id}`).emit('reservation:update', reservation);

        return reservation;
    },

    // Reject reservation (hospital action)
    async reject(reservationId: string, hospitalId: string, reason?: string) {
        const result = await query(
            `UPDATE reservations 
             SET status = 'cancelled', cancelled_at = NOW(), notes = COALESCE(notes, '') || ' Rejection: ' || $3
             WHERE id = $1 AND hospital_id = $2 AND status = 'pending'
             RETURNING *`,
            [reservationId, hospitalId, reason || 'No reason provided']
        );

        if (!result.rows[0]) {
            throw new Error('Reservation not found or already processed');
        }

        const reservation = result.rows[0];

        // Restore bed count
        await query(
            `UPDATE beds SET available_count = available_count + 1, updated_at = NOW()
             WHERE hospital_id = $1 AND type = $2`,
            [hospitalId, reservation.bed_type]
        );

        // Release lock
        await redisClient.del(`lock:bed:${hospitalId}:${reservation.bed_type}`);

        // Notify customer
        await query(
            `INSERT INTO notifications (user_id, type, title, message)
             VALUES ($1, 'reservation_rejected', 'Reservation Rejected', $2)`,
            [reservation.customer_id, `Your reservation was rejected. ${reason || ''}`]
        );

        // Real-time socket notification
        sendNotification(reservation.customer_id, {
            type: 'reservation_rejected',
            title: '❌ Reservation Rejected',
            message: `Your reservation was rejected. ${reason || 'Please try another hospital.'}`,
            data: { reservationId, status: 'rejected', reason }
        });

        const io = getIO();
        io?.to(`user:${reservation.customer_id}`).emit('reservation:update', reservation);

        return reservation;
    },

    // Cancel reservation (customer action)
    async cancel(reservationId: string, customerId: string) {
        const result = await query(
            `UPDATE reservations 
             SET status = 'cancelled', cancelled_at = NOW()
             WHERE id = $1 AND customer_id = $2 AND status IN ('pending', 'confirmed')
             RETURNING *`,
            [reservationId, customerId]
        );

        if (!result.rows[0]) {
            throw new Error('Reservation not found or cannot be cancelled');
        }

        const reservation = result.rows[0];

        // Restore bed count
        await query(
            `UPDATE beds SET available_count = available_count + 1, updated_at = NOW()
             WHERE hospital_id = $1 AND type = $2`,
            [reservation.hospital_id, reservation.bed_type]
        );

        // Release lock
        await redisClient.del(`lock:bed:${reservation.hospital_id}:${reservation.bed_type}`);

        return reservation;
    },

    // Get customer's reservation history
    async getCustomerHistory(customerId: string) {
        const result = await query(
            `SELECT r.*, h.name as hospital_name, h.address as hospital_address, h.phone as hospital_phone
             FROM reservations r
             JOIN hospitals h ON r.hospital_id = h.id
             WHERE r.customer_id = $1
             ORDER BY r.created_at DESC`,
            [customerId]
        );
        return result.rows;
    },

    // Get hospital's reservations
    async getHospitalReservations(hospitalId: string, status?: string) {
        let queryText = `
            SELECT r.*, u.name as customer_name, u.phone as customer_phone, u.email as customer_email
            FROM reservations r
            JOIN users u ON r.customer_id = u.id
            WHERE r.hospital_id = $1
        `;
        const params: any[] = [hospitalId];

        if (status) {
            queryText += ` AND r.status = $2`;
            params.push(status);
        }

        queryText += ` ORDER BY r.created_at DESC`;

        const result = await query(queryText, params);
        return result.rows;
    },

    // Complete reservation (hospital marks as done)
    async complete(reservationId: string, hospitalId: string) {
        const result = await query(
            `UPDATE reservations 
             SET status = 'completed', completed_at = NOW()
             WHERE id = $1 AND hospital_id = $2 AND status = 'confirmed'
             RETURNING *`,
            [reservationId, hospitalId]
        );

        if (!result.rows[0]) {
            throw new Error('Reservation not found or not in confirmed status');
        }

        const reservation = result.rows[0];

        // Restore bed count (patient discharged)
        await query(
            `UPDATE beds SET available_count = available_count + 1, updated_at = NOW()
             WHERE hospital_id = $1 AND type = $2`,
            [hospitalId, reservation.bed_type]
        );

        return reservation;
    }
};
