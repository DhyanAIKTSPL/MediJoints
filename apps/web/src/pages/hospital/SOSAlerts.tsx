import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

interface SOSAlert {
    id: string;
    customer_name: string;
    customer_phone: string;
    location_lat: number;
    location_lng: number;
    location_address: string;
    status: string;
    responder_name: string;
    responder_phone: string;
    created_at: string;
}

export default function SOSAlerts() {
    const { token, socket } = useAuth();
    const [alerts, setAlerts] = useState<SOSAlert[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [newAlertFlash, setNewAlertFlash] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        fetchAlerts();

        // Create audio element for alert sound
        audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2+teleQ0LlNS14HkSAmirzudHQBQvPHvmB8AWr/26pMXAEWv6t2FDwBCpd3OgzsAT7Dp2HwrAFm86NqBNABjwOfYfDEAZcLq1nUxAGPB69V0LgBhvurScSsAXrrqz24nAFu26MxrIgBXs+XJaBwAU7DjxmQWAE+s4cNgEgBLqd/AXA0AR6bcvVkIAEOi2rpVAwA/n9e3UgA7m9S0TwA3mNGxTAA0ldCuSQAwks2rRgAtj8uoQwAqjMilQAAni8ajPQAkiMOhOwAhhr+dOAAehr2bNQAbg7qYMgAYgbiVLwAVf7eTLAASfbWQKQAPe7KNJgAMeK+KJAAJdqyHIQAGdKqEHgADcqeAHAAAcKV+GgD+baJ7FwD7a6B4FAD4aZ11EgD1Z5tyDwDyZZhwDADvY5ZtCQDsYZNqBwDpX5FnBADmXY9kAQDjW4xhAODZimL/3NaIYP7Z04Zd/NXQhFv610+DWfrUTYFX99JLf1X00ElcU/HOSA==');
        audioRef.current.volume = 0.5;
    }, []);

    useEffect(() => {
        if (socket) {
            // Listen for new SOS alerts
            socket.on('sos:alert', (data) => {
                setAlerts(prev => [data as SOSAlert, ...prev]);
                playAlertSound();
                setNewAlertFlash(true);
                setTimeout(() => setNewAlertFlash(false), 1000);
            });

            // Listen for SOS updates
            socket.on('sos:update', (data) => {
                setAlerts(prev => prev.map(a => a.id === data.id ? { ...a, ...data } : a)
                    .filter(a => a.status !== 'resolved' && a.status !== 'cancelled'));
            });

            return () => {
                socket.off('sos:alert');
                socket.off('sos:update');
            };
        }
    }, [socket]);

    const playAlertSound = () => {
        if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => { });
        }
        // Also try vibration
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200, 100, 200]);
        }
    };

    const fetchAlerts = async () => {
        try {
            const res = await fetch(`${API_URL}/api/sos/active`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setAlerts(data);
            }
        } catch (error) {
            console.error('Failed to fetch alerts:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRespond = async (id: string) => {
        setActionLoading(id);
        try {
            const res = await fetch(`${API_URL}/api/sos/${id}/respond`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchAlerts();
            } else {
                const error = await res.json();
                alert(error.error || 'Failed to respond');
            }
        } catch (error) {
            console.error('Response failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleResolve = async (id: string) => {
        setActionLoading(id);
        try {
            const res = await fetch(`${API_URL}/api/sos/${id}/resolve`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchAlerts();
            }
        } catch (error) {
            console.error('Resolve failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const getTimeSince = (date: string) => {
        const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
        if (seconds < 60) return `${seconds}s ago`;
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        return `${Math.floor(seconds / 3600)}h ago`;
    };

    const activeAlerts = alerts.filter(a => a.status === 'active');
    const respondingAlerts = alerts.filter(a => a.status === 'responding');

    return (
        <div className={`min-h-screen transition-colors ${newAlertFlash ? 'bg-red-900' : 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900'}`}>
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
                    <Link to="/hospital" className="text-slate-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Link>
                    <div className="flex-1">
                        <h1 className="font-semibold text-white">SOS Alerts</h1>
                        <p className="text-sm text-slate-400">Emergency requests from patients</p>
                    </div>
                    {activeAlerts.length > 0 && (
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="px-3 py-1 bg-red-500 text-white rounded-full text-sm font-bold"
                        >
                            {activeAlerts.length} ACTIVE
                        </motion.div>
                    )}
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : alerts.length === 0 ? (
                    <div className="text-center py-12">
                        <motion.div
                            animate={{ scale: [1, 1.05, 1] }}
                            transition={{ repeat: Infinity, duration: 3 }}
                            className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-5xl"
                        >
                            ✓
                        </motion.div>
                        <h2 className="text-xl font-bold text-white mb-2">All Clear</h2>
                        <p className="text-slate-400">No active SOS alerts at the moment</p>
                        <p className="text-slate-500 text-sm mt-4">This page updates automatically when new alerts arrive</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Active alerts - highest priority */}
                        {activeAlerts.length > 0 && (
                            <div>
                                <h2 className="text-red-400 font-semibold mb-3 flex items-center gap-2">
                                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                    Needs Immediate Response ({activeAlerts.length})
                                </h2>
                                <div className="space-y-4">
                                    <AnimatePresence>
                                        {activeAlerts.map((alert, idx) => (
                                            <motion.div
                                                key={alert.id}
                                                initial={{ opacity: 0, scale: 0.95, x: -20 }}
                                                animate={{ opacity: 1, scale: 1, x: 0 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                transition={{ delay: idx * 0.1 }}
                                                className="bg-red-500/10 border-2 border-red-500/50 rounded-2xl p-5 animate-pulse"
                                            >
                                                <div className="flex items-start justify-between mb-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl bg-red-500/30 animate-bounce">
                                                            🚨
                                                        </div>
                                                        <div>
                                                            <h3 className="font-semibold text-white text-lg">{alert.customer_name}</h3>
                                                            <p className="text-slate-300 text-sm">{alert.customer_phone}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="px-3 py-1 bg-red-500 text-white rounded-full text-xs font-bold animate-pulse">
                                                            URGENT
                                                        </span>
                                                        <p className="text-slate-400 text-xs mt-1">{getTimeSince(alert.created_at)}</p>
                                                    </div>
                                                </div>

                                                {alert.location_address && (
                                                    <p className="text-slate-300 text-sm mb-4 bg-slate-800/50 p-2 rounded-lg">
                                                        📍 {alert.location_address}
                                                    </p>
                                                )}

                                                <div className="flex gap-2">
                                                    <a
                                                        href={`https://www.google.com/maps/dir/?api=1&destination=${alert.location_lat},${alert.location_lng}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 py-3 bg-sky-500/20 text-sky-400 rounded-xl text-center hover:bg-sky-500/30 transition-colors font-medium"
                                                    >
                                                        🗺️ Navigate
                                                    </a>
                                                    <button
                                                        onClick={() => handleRespond(alert.id)}
                                                        disabled={actionLoading === alert.id}
                                                        className="flex-1 py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-50"
                                                    >
                                                        {actionLoading === alert.id ? '...' : '✓ RESPOND NOW'}
                                                    </button>
                                                    <a
                                                        href={`tel:${alert.customer_phone}`}
                                                        className="py-3 px-4 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                                                    >
                                                        📞
                                                    </a>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}

                        {/* Responding alerts */}
                        {respondingAlerts.length > 0 && (
                            <div>
                                <h2 className="text-amber-400 font-semibold mb-3 flex items-center gap-2">
                                    <span className="w-2 h-2 bg-amber-500 rounded-full" />
                                    Being Handled ({respondingAlerts.length})
                                </h2>
                                <div className="space-y-4">
                                    {respondingAlerts.map((alert) => (
                                        <motion.div
                                            key={alert.id}
                                            className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5"
                                        >
                                            <div className="flex items-start justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl bg-amber-500/30">
                                                        🏥
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold text-white">{alert.customer_name}</h3>
                                                        <p className="text-slate-400 text-sm">{alert.customer_phone}</p>
                                                    </div>
                                                </div>
                                                <span className="px-3 py-1 bg-amber-500/30 text-amber-400 rounded-full text-xs font-medium">
                                                    RESPONDING
                                                </span>
                                            </div>

                                            {alert.responder_name && (
                                                <p className="text-sm text-slate-400 mb-4">
                                                    Handled by: <span className="text-white">{alert.responder_name}</span>
                                                </p>
                                            )}

                                            <div className="flex gap-2">
                                                <a
                                                    href={`https://www.google.com/maps/dir/?api=1&destination=${alert.location_lat},${alert.location_lng}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex-1 py-2.5 bg-sky-500/20 text-sky-400 rounded-xl text-center"
                                                >
                                                    🗺️ Navigate
                                                </a>
                                                <button
                                                    onClick={() => handleResolve(alert.id)}
                                                    disabled={actionLoading === alert.id}
                                                    className="flex-1 py-2.5 bg-emerald-500 text-white font-medium rounded-xl disabled:opacity-50"
                                                >
                                                    {actionLoading === alert.id ? '...' : '✓ Mark Resolved'}
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
