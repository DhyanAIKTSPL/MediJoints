import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

interface Hospital {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    license_number: string;
    specializations: string[];
    status: string;
    owner_name: string;
    owner_email: string;
    created_at: string;
    beds: { type: string; total: number; available: number }[];
}

export default function HospitalApprovals() {
    const { token } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);

    const filter = searchParams.get('status') || 'pending';

    useEffect(() => {
        fetchHospitals();
    }, [filter]);

    const fetchHospitals = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/admin/hospitals?status=${filter}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setHospitals(data.hospitals || []);
            }
        } catch (error) {
            console.error('Failed to fetch hospitals:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async (id: string) => {
        setActionLoading(id);
        try {
            const res = await fetch(`${API_URL}/api/hospitals/admin/${id}/approve`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchHospitals();
                setSelectedHospital(null);
            }
        } catch (error) {
            console.error('Approve failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async () => {
        if (!selectedHospital) return;
        setActionLoading(selectedHospital.id);
        try {
            const res = await fetch(`${API_URL}/api/hospitals/admin/${selectedHospital.id}/reject`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ reason: rejectReason })
            });
            if (res.ok) {
                fetchHospitals();
                setSelectedHospital(null);
                setShowRejectModal(false);
                setRejectReason('');
            }
        } catch (error) {
            console.error('Reject failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-amber-500/20 text-amber-400';
            case 'approved': return 'bg-emerald-500/20 text-emerald-400';
            case 'rejected': return 'bg-red-500/20 text-red-400';
            default: return 'bg-slate-500/20 text-slate-400';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
                <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4">
                    <Link to="/admin" className="text-slate-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <div>
                        <h1 className="font-semibold text-white">Hospital Approvals</h1>
                        <p className="text-sm text-slate-400">Review and manage hospital registrations</p>
                    </div>
                </div>

                {/* Filter tabs */}
                <div className="max-w-6xl mx-auto px-4 flex gap-2 pb-4 overflow-x-auto">
                    {['pending', 'approved', 'rejected'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setSearchParams({ status })}
                            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${filter === status
                                    ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                    ))}
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : hospitals.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        <p>No {filter} hospitals found</p>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {hospitals.map((hospital, idx) => (
                            <motion.div
                                key={hospital.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                onClick={() => setSelectedHospital(hospital)}
                                className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-5 cursor-pointer hover:border-violet-500/30 transition-all"
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <h3 className="font-semibold text-white text-lg">{hospital.name}</h3>
                                        <p className="text-slate-400 text-sm">{hospital.address}</p>
                                    </div>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(hospital.status)}`}>
                                        {hospital.status}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                    <div className="text-slate-400">
                                        <span className="text-slate-500">License:</span> {hospital.license_number}
                                    </div>
                                    <div className="text-slate-400">
                                        <span className="text-slate-500">Owner:</span> {hospital.owner_name}
                                    </div>
                                </div>

                                {hospital.status === 'pending' && (
                                    <div className="flex gap-2 mt-4">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleApprove(hospital.id); }}
                                            disabled={actionLoading === hospital.id}
                                            className="flex-1 py-2 bg-emerald-500/20 text-emerald-400 rounded-xl hover:bg-emerald-500/30 transition-colors disabled:opacity-50"
                                        >
                                            {actionLoading === hospital.id ? '...' : '✓ Approve'}
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); setSelectedHospital(hospital); setShowRejectModal(true); }}
                                            className="flex-1 py-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 transition-colors"
                                        >
                                            ✕ Reject
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>

            {/* Detail Modal */}
            <AnimatePresence>
                {selectedHospital && !showRejectModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                        onClick={() => setSelectedHospital(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={e => e.stopPropagation()}
                            className="bg-slate-800 border border-white/10 rounded-2xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <h2 className="text-xl font-bold text-white">{selectedHospital.name}</h2>
                                <button onClick={() => setSelectedHospital(null)} className="text-slate-400 hover:text-white">✕</button>
                            </div>

                            <div className="space-y-4 text-sm">
                                <div>
                                    <label className="text-slate-500">Address</label>
                                    <p className="text-white">{selectedHospital.address}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-slate-500">Email</label>
                                        <p className="text-white">{selectedHospital.email}</p>
                                    </div>
                                    <div>
                                        <label className="text-slate-500">Phone</label>
                                        <p className="text-white">{selectedHospital.phone}</p>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-slate-500">License Number</label>
                                    <p className="text-white">{selectedHospital.license_number}</p>
                                </div>
                                <div>
                                    <label className="text-slate-500">Owner</label>
                                    <p className="text-white">{selectedHospital.owner_name} ({selectedHospital.owner_email})</p>
                                </div>
                                {selectedHospital.specializations?.length > 0 && (
                                    <div>
                                        <label className="text-slate-500">Specializations</label>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            {selectedHospital.specializations.map((spec, i) => (
                                                <span key={i} className="px-2 py-1 bg-sky-500/20 text-sky-400 rounded-full text-xs">
                                                    {spec}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {selectedHospital.beds?.filter(b => b).length > 0 && (
                                    <div>
                                        <label className="text-slate-500">Bed Configuration</label>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            {selectedHospital.beds.filter(b => b).map((bed, i) => (
                                                <div key={i} className="p-2 bg-white/5 rounded-lg text-center">
                                                    <p className="text-white font-medium">{bed.type}</p>
                                                    <p className="text-slate-400 text-xs">{bed.total} beds</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {selectedHospital.status === 'pending' && (
                                <div className="flex gap-3 mt-6">
                                    <button
                                        onClick={() => handleApprove(selectedHospital.id)}
                                        disabled={actionLoading === selectedHospital.id}
                                        className="flex-1 py-3 bg-emerald-500 text-white font-semibold rounded-xl disabled:opacity-50"
                                    >
                                        {actionLoading === selectedHospital.id ? 'Approving...' : 'Approve Hospital'}
                                    </button>
                                    <button
                                        onClick={() => setShowRejectModal(true)}
                                        className="flex-1 py-3 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30"
                                    >
                                        Reject
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Reject Modal */}
            <AnimatePresence>
                {showRejectModal && selectedHospital && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                        onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            onClick={e => e.stopPropagation()}
                            className="bg-slate-800 border border-red-500/30 rounded-2xl p-6 max-w-md w-full"
                        >
                            <h2 className="text-xl font-bold text-white mb-2">Reject Hospital</h2>
                            <p className="text-slate-400 text-sm mb-4">Rejecting: {selectedHospital.name}</p>

                            <div className="mb-4">
                                <label className="block text-slate-400 text-sm mb-2">Rejection Reason</label>
                                <textarea
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 resize-none"
                                    rows={3}
                                    placeholder="Provide a reason for rejection..."
                                />
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                                    className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleReject}
                                    disabled={actionLoading === selectedHospital.id}
                                    className="flex-1 py-3 bg-red-500 text-white font-semibold rounded-xl disabled:opacity-50"
                                >
                                    {actionLoading === selectedHospital.id ? 'Rejecting...' : 'Confirm Reject'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
