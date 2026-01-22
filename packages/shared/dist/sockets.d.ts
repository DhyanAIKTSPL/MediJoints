export interface BedUpdatePayload {
    hospitalId: string;
    type: string;
    count: number;
    timestamp?: string;
}
export interface SOSAlertPayload {
    id: string;
    customer_id: string;
    customer_name: string;
    customer_phone: string;
    location_lat: number;
    location_lng: number;
    location_address?: string;
    emergency_type: string;
    status: 'active' | 'responding' | 'resolved' | 'cancelled';
    created_at: string;
}
export interface SOSResponsePayload {
    alertId: string;
    hospital: {
        id: string;
        name: string;
        phone: string;
        address: string;
    };
    eta?: number;
}
export interface NotificationPayload {
    id: string;
    type: string;
    title: string;
    message: string;
    data?: any;
    created_at: string;
}
export interface ReservationUpdatePayload {
    id: string;
    hospitalId: string;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rejected';
    bedType: string;
    patientName: string;
}
export interface ServerToClientEvents {
    'bed:updated': (data: BedUpdatePayload) => void;
    'sos:alert': (data: SOSAlertPayload) => void;
    'sos:update': (data: SOSAlertPayload) => void;
    'sos:response': (data: SOSResponsePayload) => void;
    'notification': (data: NotificationPayload) => void;
    'reservation:update': (data: ReservationUpdatePayload) => void;
    'connected': (data: {
        userId: string;
    }) => void;
}
export interface ClientToServerEvents {
    'joinRoom': (room: string) => void;
    'leaveRoom': (room: string) => void;
    'join:hospital': (hospitalId: string) => void;
    'sos:trigger': (location: {
        lat: number;
        lng: number;
    }) => void;
}
