import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

export default function BedManagement() {
    const { token, socket } = useAuth();
    const [beds, setBeds] = useState<{ type: string; total: number; available: number }[]>([]);
    const [hospitalData, setHospitalData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);

    useEffect(() => {
        fetchBeds();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('bedUpdate', (data) => {
                setBeds(prev => prev.map(b =>
                    b.type === data.type ? { ...b, available: data.count } : b
                ));
            });

            return () => {
                socket.off('bedUpdate');
            };
        }
    }, [socket]);

    const fetchBeds = async () => {
        try {
            const res = await fetch(`${API_URL}/api/hospitals/my/hospital`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setHospitalData(data);
                setBeds(data.beds?.filter((b: any) => b) || []);
            }
        } catch (error) {
            console.error('Failed to fetch beds:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const updateBedCount = async (type: string, change: number) => {
        const bed = beds.find(b => b.type === type);
        if (!bed) return;

        const newCount = Math.max(0, Math.min(bed.total, bed.available + change));
        if (newCount === bed.available) return;

        setUpdating(type);
        try {
            const res = await fetch(`${API_URL}/api/hospitals/my/beds`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ type, availableCount: newCount })
            });

            if (res.ok) {
                setBeds(prev => prev.map(b =>
                    b.type === type ? { ...b, available: newCount } : b
                ));
            }
        } catch (error) {
            console.error('Failed to update bed:', error);
        } finally {
            setUpdating(null);
        }
    };

    const getBedColor = (available: number, total: number) => {
        const ratio = available / total;
        if (ratio > 0.5) return 'bg-emerald-500';
        if (ratio > 0.2) return 'bg-amber-500';
        return 'bg-red-500';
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
                        <h1 className="font-semibold text-white">Bed Management</h1>
                        <p className="text-sm text-slate-400">Update availability in real-time</p>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : hospitalData?.status !== 'approved' ? (
                    <div className="text-center py-12">
                        <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">
                            ⏳
                        </div>
                        <h2 className="text-xl font-bold text-white mb-2">Pending Approval</h2>
                        <p className="text-slate-400">Bed management will be available once your hospital is approved.</p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {beds.map((bed, idx) => (
                            <motion.div
                                key={bed.type}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-3 h-3 rounded-full ${getBedColor(bed.available, bed.total)}`} />
                                        <div>
                                            <h3 className="font-semibold text-white text-lg">{bed.type}</h3>
                                            <p className="text-slate-400 text-sm">Total capacity: {bed.total}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <motion.button
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.9 }}
                                            onClick={() => updateBedCount(bed.type, -1)}
                                            disabled={updating === bed.type || bed.available === 0}
                                            className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50 flex items-center justify-center text-2xl font-bold"
                                        >
                                            −
                                        </motion.button>

                                        <div className="text-center min-w-[60px]">
                                            <p className="text-3xl font-bold text-white">
                                                {updating === bed.type ? (
                                                    <span className="text-sky-400">...</span>
                                                ) : (
                                                    bed.available
                                                )}
                                            </p>
                                            <p className="text-xs text-slate-400">available</p>
                                        </div>

                                        <motion.button
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.9 }}
                                            onClick={() => updateBedCount(bed.type, 1)}
                                            disabled={updating === bed.type || bed.available === bed.total}
                                            className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors disabled:opacity-50 flex items-center justify-center text-2xl font-bold"
                                        >
                                            +
                                        </motion.button>
                                    </div>
                                </div>

                                {/* Progress bar */}
                                <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(bed.available / bed.total) * 100}%` }}
                                        className={`h-full ${getBedColor(bed.available, bed.total)}`}
                                    />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
