import { query } from '../config/db';
import {
    broadcastSOSAlert,
    broadcastSOSUpdate,
    sendSOSResponse,
    sendNotification
} from './socket.service';

export interface CreateSOSAlert {
    customerId: string;
    locationLat: number;
    locationLng: number;
    locationAddress?: string;
    emergencyType?: string;
}

export const SOSService = {
    // Create SOS alert and broadcast to nearby hospitals
    async create(data: CreateSOSAlert) {
        const result = await query(
            `INSERT INTO sos_alerts (customer_id, location_lat, location_lng, location_address, emergency_type, status)
             VALUES ($1, $2, $3, $4, $5, 'active')
             RETURNING *`,
            [data.customerId, data.locationLat, data.locationLng, data.locationAddress, data.emergencyType || 'medical']
        );

        const alert = result.rows[0];

        // Get customer info
        const customer = await query(`SELECT name, phone FROM users WHERE id = $1`, [data.customerId]);
        const customerInfo = customer.rows[0];

        // Get nearby hospitals (within ~10km radius)
        const nearbyHospitals = await query(
            `SELECT h.*, u.id as owner_user_id
             FROM hospitals h
             JOIN users u ON h.owner_id = u.id
             WHERE h.status = 'approved' AND h.is_active = true
             AND (
                 6371 * acos(
                     cos(radians($1)) * cos(radians(location_lat)) *
                     cos(radians(location_lng) - radians($2)) +
                     sin(radians($1)) * sin(radians(location_lat))
                 )
             ) < 10
             ORDER BY (
                 6371 * acos(
                     cos(radians($1)) * cos(radians(location_lat)) *
                     cos(radians(location_lng) - radians($2)) +
                     sin(radians($1)) * sin(radians(location_lat))
                 )
             ) ASC
             LIMIT 10`,
            [data.locationLat, data.locationLng]
        );

        // Notify all nearby hospital owners
        for (const hospital of nearbyHospitals.rows) {
            await query(
                `INSERT INTO notifications (user_id, type, title, message, data)
                 VALUES ($1, 'sos_alert', '🚨 EMERGENCY SOS Alert', 'A patient nearby needs urgent assistance!', $2)`,
                [hospital.owner_user_id, JSON.stringify({ alertId: alert.id, lat: data.locationLat, lng: data.locationLng })]
            );

            // Send real-time notification
            sendNotification(hospital.owner_user_id, {
                type: 'sos_alert',
                title: '🚨 EMERGENCY SOS',
                message: `${customerInfo?.name || 'A patient'} needs urgent help!`,
                data: { alertId: alert.id }
            });
        }

        // Broadcast SOS to all hospital dashboards
        broadcastSOSAlert({
            id: alert.id,
            customer_id: alert.customer_id,
            customer_name: customerInfo?.name || 'Unknown',
            customer_phone: customerInfo?.phone || '',
            location_lat: alert.location_lat,
            location_lng: alert.location_lng,
            location_address: alert.location_address,
            emergency_type: alert.emergency_type,
            status: 'active',
            created_at: alert.created_at
        });

        return {
            alert: {
                ...alert,
                customer_name: customerInfo?.name,
                customer_phone: customerInfo?.phone
            },
            notifiedHospitals: nearbyHospitals.rows.length
        };
    },

    // Hospital responds to SOS
    async respond(alertId: string, hospitalId: string) {
        // Check if already responded
        const existing = await query(
            `SELECT * FROM sos_alerts WHERE id = $1`,
            [alertId]
        );

        if (!existing.rows[0]) {
            throw new Error('SOS alert not found');
        }

        if (existing.rows[0].responded_by) {
            throw new Error('This SOS has already been responded to');
        }

        if (existing.rows[0].status !== 'active') {
            throw new Error('This SOS is no longer active');
        }

        // Update status to 'responding'
        const result = await query(
            `UPDATE sos_alerts 
             SET responded_by = $2, response_time = NOW(), status = 'responding'
             WHERE id = $1
             RETURNING *`,
            [alertId, hospitalId]
        );

        const alert = result.rows[0];

        // Get hospital info
        const hospital = await query(
            `SELECT id, name, phone, address FROM hospitals WHERE id = $1`,
            [hospitalId]
        );
        const hospitalInfo = hospital.rows[0];

        // Notify customer that help is coming
        await query(
            `INSERT INTO notifications (user_id, type, title, message, data)
             VALUES ($1, 'sos_response', '🏥 Help is on the way!', $2, $3)`,
            [
                alert.customer_id,
                `${hospitalInfo?.name} has responded to your emergency. Contact: ${hospitalInfo?.phone}`,
                JSON.stringify({ hospitalId, hospitalName: hospitalInfo?.name })
            ]
        );

        // Send real-time SOS response to customer
        sendSOSResponse(alert.customer_id, {
            alertId,
            hospital: {
                id: hospitalInfo.id,
                name: hospitalInfo.name,
                phone: hospitalInfo.phone,
                address: hospitalInfo.address
            },
            eta: 10 // estimated 10 minutes
        });

        // Broadcast update to all (so other hospitals know it's being handled)
        broadcastSOSUpdate({
            id: alert.id,
            customer_id: alert.customer_id,
            customer_name: existing.rows[0].customer_name || '',
            customer_phone: existing.rows[0].customer_phone || '',
            location_lat: alert.location_lat,
            location_lng: alert.location_lng,
            location_address: alert.location_address,
            emergency_type: alert.emergency_type,
            status: 'responding',
            created_at: alert.created_at
        });

        return { alert, hospital: hospitalInfo };
    },

    // Resolve SOS alert (complete the emergency)
    async resolve(alertId: string, hospitalId: string) {
        const result = await query(
            `UPDATE sos_alerts 
             SET status = 'resolved', resolved_at = NOW()
             WHERE id = $1 AND responded_by = $2
             RETURNING *`,
            [alertId, hospitalId]
        );

        if (!result.rows[0]) {
            throw new Error('SOS alert not found or you are not the responder');
        }

        const alert = result.rows[0];

        // Notify customer
        sendNotification(alert.customer_id, {
            type: 'sos_resolved',
            title: '✅ Emergency Resolved',
            message: 'Your SOS alert has been marked as resolved.',
            data: { alertId }
        });

        // Broadcast update
        broadcastSOSUpdate({
            ...alert,
            status: 'resolved'
        });

        return alert;
    },

    // Cancel SOS (customer initiated)
    async cancel(alertId: string, customerId: string) {
        const result = await query(
            `UPDATE sos_alerts 
             SET status = 'cancelled', resolved_at = NOW()
             WHERE id = $1 AND customer_id = $2 AND status = 'active'
             RETURNING *`,
            [alertId, customerId]
        );

        if (!result.rows[0]) {
            throw new Error('SOS alert not found or cannot be cancelled');
        }

        const alert = result.rows[0];

        // Broadcast cancellation
        broadcastSOSUpdate({
            ...alert,
            status: 'cancelled'
        });

        return alert;
    },

    // Get active SOS alerts (for hospital dashboard)
    async getActive() {
        const result = await query(
            `SELECT s.*, u.name as customer_name, u.phone as customer_phone,
                    h.name as responder_name, h.phone as responder_phone
             FROM sos_alerts s
             JOIN users u ON s.customer_id = u.id
             LEFT JOIN hospitals h ON s.responded_by = h.id
             WHERE s.status IN ('active', 'responding')
             ORDER BY 
                CASE WHEN s.status = 'active' THEN 0 ELSE 1 END,
                s.created_at DESC`
        );
        return result.rows;
    },

    // Get SOS history for customer
    async getCustomerHistory(customerId: string) {
        const result = await query(
            `SELECT s.*, h.name as responder_name, h.phone as responder_phone
             FROM sos_alerts s
             LEFT JOIN hospitals h ON s.responded_by = h.id
             WHERE s.customer_id = $1
             ORDER BY s.created_at DESC
             LIMIT 20`,
            [customerId]
        );
        return result.rows;
    },

    // Get active SOS for customer (to show status)
    async getActiveForCustomer(customerId: string) {
        const result = await query(
            `SELECT s.*, h.name as responder_name, h.phone as responder_phone, h.address as responder_address
             FROM sos_alerts s
             LEFT JOIN hospitals h ON s.responded_by = h.id
             WHERE s.customer_id = $1 AND s.status IN ('active', 'responding')
             ORDER BY s.created_at DESC
             LIMIT 1`,
            [customerId]
        );
        return result.rows[0] || null;
    }
};
