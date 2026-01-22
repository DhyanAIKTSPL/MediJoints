import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

interface Reservation {
    id: string;
    bed_type: string;
    status: string;
    patient_name: string;
    patient_phone: string;
    customer_name: string;
    customer_email: string;
    created_at: string;
}

export default function HospitalReservations() {
    const { token, socket } = useAuth();
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [filter, setFilter] = useState<string>('pending');
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        fetchReservations();
    }, [filter]);

    useEffect(() => {
        if (socket) {
            socket.on('reservationUpdate', () => fetchReservations());
            return () => { socket.off('reservationUpdate'); };
        }
    }, [socket]);

    const fetchReservations = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/reservations/hospital/list?status=${filter}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setReservations(data);
            }
        } catch (error) {
            console.error('Failed to fetch reservations:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAction = async (id: string, action: 'confirm' | 'reject' | 'complete') => {
        setActionLoading(id);
        try {
            const res = await fetch(`${API_URL}/api/reservations/${id}/${action}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                }
            });
            if (res.ok) {
                fetchReservations();
            }
        } catch (error) {
            console.error('Action failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-amber-500/20 text-amber-400';
            case 'confirmed': return 'bg-emerald-500/20 text-emerald-400';
            case 'completed': return 'bg-sky-500/20 text-sky-400';
            case 'cancelled': return 'bg-red-500/20 text-red-400';
            default: return 'bg-slate-500/20 text-slate-400';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
                    <Link to="/hospital" className="text-slate-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <div>
                        <h1 className="font-semibold text-white">Reservations</h1>
                        <p className="text-sm text-slate-400">Manage patient bed reservations</p>
                    </div>
                </div>

                {/* Filter tabs */}
                <div className="max-w-4xl mx-auto px-4 flex gap-2 pb-4 overflow-x-auto">
                    {['pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilter(status)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${filter === status
                                    ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                    ))}
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : reservations.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        <p>No {filter} reservations</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {reservations.map((reservation, idx) => (
                            <motion.div
                                key={reservation.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-5"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-semibold text-white">{reservation.patient_name}</h3>
                                            <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusBadge(reservation.status)}`}>
                                                {reservation.status}
                                            </span>
                                        </div>
                                        <p className="text-slate-400 text-sm">{reservation.patient_phone}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sky-400 font-medium">{reservation.bed_type}</p>
                                        <p className="text-slate-500 text-xs">
                                            {new Date(reservation.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-sm text-slate-400 mb-4">
                                    <p>Booked by: {reservation.customer_name} ({reservation.customer_email})</p>
                                </div>

                                {/* Actions */}
                                {reservation.status === 'pending' && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleAction(reservation.id, 'confirm')}
                                            disabled={actionLoading === reservation.id}
                                            className="flex-1 py-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                                        >
                                            {actionLoading === reservation.id ? '...' : '✓ Confirm'}
                                        </button>
                                        <button
                                            onClick={() => handleAction(reservation.id, 'reject')}
                                            disabled={actionLoading === reservation.id}
                                            className="flex-1 py-2.5 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 transition-colors disabled:opacity-50"
                                        >
                                            ✕ Reject
                                        </button>
                                    </div>
                                )}

                                {reservation.status === 'confirmed' && (
                                    <button
                                        onClick={() => handleAction(reservation.id, 'complete')}
                                        disabled={actionLoading === reservation.id}
                                        className="w-full py-2.5 bg-sky-500/20 text-sky-400 rounded-xl hover:bg-sky-500/30 transition-colors disabled:opacity-50"
                                    >
                                        {actionLoading === reservation.id ? '...' : 'Mark as Discharged'}
                                    </button>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
