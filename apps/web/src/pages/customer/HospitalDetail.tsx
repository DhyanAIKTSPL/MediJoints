import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

interface Hospital {
    id: string;
    name: string;
    address: string;
    phone: string;
    email: string;
    rating: number;
    description: string;
    specializations: string[];
    operating_hours: any;
    location_lat: number;
    location_lng: number;
    beds: { type: string; total: number; available: number; price: number }[];
}

export default function HospitalDetail() {
    const { id } = useParams<{ id: string }>();
    const { token, socket } = useAuth();
    const [hospital, setHospital] = useState<Hospital | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedBed, setSelectedBed] = useState<string | null>(null);
    const [showReserve, setShowReserve] = useState(false);
    const [reserveLoading, setReserveLoading] = useState(false);
    const [patientName, setPatientName] = useState('');
    const [patientPhone, setPatientPhone] = useState('');

    useEffect(() => {
        fetchHospital();
    }, [id]);

    useEffect(() => {
        if (socket && hospital) {
            socket.on('bedUpdate', (data) => {
                if (data.hospitalId === hospital.id) {
                    setHospital(prev => prev ? {
                        ...prev,
                        beds: prev.beds.map(b => b.type === data.type ? { ...b, available: data.count } : b)
                    } : null);
                }
            });

            return () => {
                socket.off('bedUpdate');
            };
        }
    }, [socket, hospital]);

    const fetchHospital = async () => {
        try {
            const res = await fetch(`${API_URL}/api/hospitals/${id}`);
            if (res.ok) {
                const data = await res.json();
                setHospital(data);
            }
        } catch (error) {
            console.error('Failed to fetch hospital:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleReserve = async () => {
        if (!selectedBed || !patientName || !patientPhone) return;
        setReserveLoading(true);

        try {
            const res = await fetch(`${API_URL}/api/reservations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    hospitalId: id,
                    bedType: selectedBed,
                    patientName,
                    patientPhone
                })
            });

            if (res.ok) {
                alert('Reservation created! The hospital will confirm shortly.');
                setShowReserve(false);
                setSelectedBed(null);
                setPatientName('');
                setPatientPhone('');
                fetchHospital();
            } else {
                const error = await res.json();
                alert(error.error || 'Failed to create reservation');
            }
        } catch (error) {
            console.error('Reservation failed:', error);
        } finally {
            setReserveLoading(false);
        }
    };

    const getBedColor = (available: number, total: number) => {
        const ratio = available / total;
        if (ratio > 0.5) return 'border-emerald-500 bg-emerald-500/10';
        if (ratio > 0.2) return 'border-amber-500 bg-amber-500/10';
        return 'border-red-500 bg-red-500/10';
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!hospital) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
                <p>Hospital not found</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
                    <Link to="/" className="text-slate-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <div className="flex-1">
                        <h1 className="font-semibold text-white">{hospital.name}</h1>
                        <p className="text-sm text-slate-400 line-clamp-1">{hospital.address}</p>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {/* Info Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 mb-6"
                >
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="flex items-center gap-1 bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full text-sm">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    {hospital.rating || 'N/A'}
                                </span>
                            </div>
                            <p className="text-slate-400 text-sm">{hospital.description}</p>
                        </div>
                    </div>

                    {/* Specializations */}
                    {hospital.specializations?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                            {hospital.specializations.map((spec, idx) => (
                                <span key={idx} className="px-3 py-1 bg-sky-500/20 text-sky-400 rounded-full text-sm">
                                    {spec}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Contact */}
                    <div className="flex gap-3">
                        <a
                            href={`tel:${hospital.phone}`}
                            className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-500/20 text-emerald-400 rounded-xl hover:bg-emerald-500/30 transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            Call
                        </a>
                        <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.location_lat},${hospital.location_lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 flex items-center justify-center gap-2 py-3 bg-sky-500/20 text-sky-400 rounded-xl hover:bg-sky-500/30 transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Navigate
                        </a>
                    </div>
                </motion.div>

                {/* Bed Availability */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6"
                >
                    <h2 className="text-lg font-semibold text-white mb-4">Bed Availability</h2>
                    <p className="text-slate-400 text-sm mb-4">Select a bed type to make a reservation</p>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {hospital.beds?.filter(b => b).map((bed) => (
                            <motion.button
                                key={bed.type}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                    if (bed.available > 0) {
                                        setSelectedBed(bed.type);
                                        setShowReserve(true);
                                    }
                                }}
                                disabled={bed.available === 0}
                                className={`p-4 rounded-xl border-2 text-left transition-all ${bed.available > 0
                                    ? `${getBedColor(bed.available, bed.total)} cursor-pointer hover:opacity-80`
                                    : 'border-slate-700 bg-slate-800/50 opacity-50 cursor-not-allowed'
                                    }`}
                            >
                                <div className="font-semibold text-white">{bed.type}</div>
                                <div className="text-2xl font-bold text-white mt-1">
                                    {bed.available} <span className="text-sm font-normal text-slate-400">/ {bed.total}</span>
                                </div>
                                {bed.price > 0 && (
                                    <div className="text-sm text-slate-400 mt-1">₹{bed.price}/day</div>
                                )}
                                {bed.available === 0 && (
                                    <div className="text-xs text-red-400 mt-2">Not available</div>
                                )}
                            </motion.button>
                        ))}
                    </div>
                </motion.div>
            </main>

            {/* Reservation Modal */}
            {showReserve && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                    onClick={() => setShowReserve(false)}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        onClick={e => e.stopPropagation()}
                        className="bg-slate-800 border border-white/10 rounded-2xl p-6 max-w-md w-full"
                    >
                        <h3 className="text-xl font-bold text-white mb-2">Reserve {selectedBed} Bed</h3>
                        <p className="text-slate-400 text-sm mb-6">at {hospital.name}</p>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-400 text-sm mb-1.5">Patient Name</label>
                                <input
                                    type="text"
                                    value={patientName}
                                    onChange={(e) => setPatientName(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                    placeholder="Full name of patient"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 text-sm mb-1.5">Patient Phone</label>
                                <input
                                    type="tel"
                                    value={patientPhone}
                                    onChange={(e) => setPatientPhone(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                    placeholder="+91-XXXXXXXXXX"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowReserve(false)}
                                className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReserve}
                                disabled={reserveLoading || !patientName || !patientPhone}
                                className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl disabled:opacity-50"
                            >
                                {reserveLoading ? 'Reserving...' : 'Confirm Reservation'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </div>
    );
}
