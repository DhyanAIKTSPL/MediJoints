/**
 * MediJoints Customer Dashboard
 * Premium Design: Medical Luxury Brutalism
 * Features: Map view, animated stats, masonry grid, live updates
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { StatCard } from '../../components/charts/StatCard';
import { staggerContainer, staggerItem, heartbeat } from '../../utils/animations';
import '../../styles/design-system.css';

import { API_URL } from '../../config/api'; // API_URL imported

interface Hospital {
    id: string;
    name: string;
    address: string;
    phone: string;
    rating: number;
    location_lat: number;
    location_lng: number;
    beds: { type: string; total: number; available: number }[];
}

interface ActiveSOS {
    id: string;
    status: 'active' | 'responding' | 'resolved';
    responder_name?: string;
    responder_phone?: string;
    responder_address?: string;
    created_at: string;
}

interface Notification {
    id: string;
    type: string;
    title: string;
    message: string;
    created_at: string;
}

export default function CustomerHome() {
    const { user, token, socket, logout } = useAuth();
    const navigate = useNavigate();
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showSOS, setShowSOS] = useState(false);
    const [sosLoading, setSosLoading] = useState(false);
    const [activeSOS, setActiveSOS] = useState<ActiveSOS | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchHospitals();
        checkActiveSOS();
    }, []);

    // Real-time socket listeners
    useEffect(() => {
        if (socket) {
            socket.on('bed:updated', (data) => {
                setHospitals(prev => prev.map(h => {
                    if (h.id === data.hospitalId) {
                        return {
                            ...h,
                            beds: h.beds.map(b => b.type === data.type ? { ...b, available: data.count } : b)
                        };
                    }
                    return h;
                }));
            });

            socket.on('sos:response', (data) => {
                setActiveSOS(prev => prev ? {
                    ...prev,
                    status: 'responding',
                    responder_name: data.hospital.name,
                    responder_phone: data.hospital.phone,
                    responder_address: data.hospital.address
                } : null);
                playNotificationSound();
            });

            socket.on('sos:update', (data) => {
                if (data.customer_id === user?.id) {
                    if (data.status === 'resolved' || data.status === 'cancelled') {
                        setActiveSOS(null);
                    } else {
                        setActiveSOS(prev => prev ? { ...prev, status: data.status } : null);
                    }
                }
            });

            socket.on('notification', (data: Notification) => {
                setNotifications(prev => [data, ...prev.slice(0, 9)]);
                playNotificationSound();
            });

            return () => {
                socket.off('bed:updated');
                socket.off('sos:response');
                socket.off('sos:update');
                socket.off('notification');
            };
        }
    }, [socket, user]);

    const playNotificationSound = () => {
        try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQ0LlNS14HkSAmGr4+2VHQBQvPHvmB8AWr/26pMXAEWv6t2FDwBCpd3Og');
            audio.volume = 0.3;
            audio.play().catch(() => { });
        } catch { }
    };

    const fetchHospitals = async () => {
        try {
            const res = await fetch(`${API_URL}/api/hospitals`);
            const data = await res.json();
            setHospitals(data);
        } catch (error) {
            console.error('Failed to fetch hospitals:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const checkActiveSOS = async () => {
        try {
            const res = await fetch(`${API_URL}/api/sos/my/active`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data) setActiveSOS(data);
            }
        } catch (error) {
            console.error('Failed to check active SOS:', error);
        }
    };

    const triggerSOS = async () => {
        setSosLoading(true);
        try {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(async (position) => {
                    const res = await fetch(`${API_URL}/api/sos`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            locationLat: position.coords.latitude,
                            locationLng: position.coords.longitude
                        })
                    });
                    if (res.ok) {
                        const result = await res.json();
                        setActiveSOS({
                            id: result.alert.id,
                            status: 'active',
                            created_at: result.alert.created_at
                        });
                        setShowSOS(false);
                    } else {
                        const error = await res.json();
                        alert(error.error || 'Failed to send SOS');
                    }
                    setSosLoading(false);
                }, () => {
                    alert('Please enable location to send SOS');
                    setSosLoading(false);
                });
            }
        } catch (error) {
            console.error('SOS failed:', error);
            setSosLoading(false);
        }
    };

    const cancelSOS = async () => {
        if (!activeSOS) return;
        try {
            const res = await fetch(`${API_URL}/api/sos/${activeSOS.id}/cancel`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                setActiveSOS(null);
            }
        } catch (error) {
            console.error('Cancel SOS failed:', error);
        }
    };

    const getBedColor = (available: number, total: number) => {
        if (!total) return '#71717A';
        const ratio = available / total;
        if (ratio > 0.5) return '#10B981';
        if (ratio > 0.2) return '#F59E0B';
        return '#EF4444';
    };

    const getTotalAvailable = (beds: Hospital['beds']) =>
        beds?.reduce((sum, b) => sum + (b?.available || 0), 0) || 0;

    const totalBeds = hospitals.reduce((sum, h) => sum + getTotalAvailable(h.beds), 0);

    const filteredHospitals = hospitals.filter(h =>
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.address.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-[#050505] grain-overlay">
            {/* Premium Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0A0A]/90 border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <motion.div
                        className="flex items-center gap-3"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                    >
                        <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded flex items-center justify-center shadow-lg shadow-teal-500/20">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-teal-400 to-amber-400 bg-clip-text text-transparent">
                            MediJoints
                        </span>
                    </motion.div>

                    <nav className="flex items-center gap-3">
                        {/* Notification bell */}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="relative p-2 text-zinc-400 hover:text-white transition-colors rounded hover:bg-white/5"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {notifications.length > 0 && (
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold"
                                >
                                    {notifications.length}
                                </motion.span>
                            )}
                        </motion.button>

                        <Link to="/profile" className="p-2 text-zinc-400 hover:text-white transition-colors rounded hover:bg-white/5">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </Link>

                        <button onClick={logout} className="p-2 text-zinc-400 hover:text-red-400 transition-colors rounded hover:bg-red-500/10">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                    </nav>
                </div>

                {/* Notifications dropdown */}
                <AnimatePresence>
                    {showNotifications && (
                        <motion.div
                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                            className="absolute right-4 top-16 w-80 bg-[#141414] border border-white/10 rounded shadow-2xl overflow-hidden z-50"
                        >
                            <div className="p-3 border-b border-white/10 flex justify-between items-center">
                                <span className="text-white font-medium text-sm">Notifications</span>
                                <button onClick={() => setNotifications([])} className="text-xs text-zinc-500 hover:text-white">
                                    Clear all
                                </button>
                            </div>
                            <div className="max-h-64 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <p className="text-zinc-500 text-center py-6 text-sm">No notifications</p>
                                ) : (
                                    notifications.map((n) => (
                                        <motion.div
                                            key={n.id}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="p-3 border-b border-white/5 hover:bg-white/5 cursor-pointer"
                                        >
                                            <p className="text-white text-sm font-medium">{n.title}</p>
                                            <p className="text-zinc-400 text-xs mt-1">{n.message}</p>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Active SOS Status */}
                <AnimatePresence>
                    {activeSOS && (
                        <motion.div
                            initial={{ opacity: 0, y: -20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -20, scale: 0.95 }}
                            className={`mb-6 p-5 rounded border-l-4 ${activeSOS.status === 'active'
                                ? 'bg-red-500/10 border-red-500'
                                : 'bg-emerald-500/10 border-emerald-500'
                                }`}
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <motion.div
                                        className={`w-12 h-12 rounded flex items-center justify-center text-2xl ${activeSOS.status === 'active' ? 'bg-red-500/20' : 'bg-emerald-500/20'
                                            }`}
                                        animate={activeSOS.status === 'active' ? { scale: [1, 1.1, 1] } : {}}
                                        transition={{ repeat: Infinity, duration: 1 }}
                                    >
                                        {activeSOS.status === 'active' ? '🚨' : '🏥'}
                                    </motion.div>
                                    <div>
                                        <h3 className="font-bold text-white text-lg">
                                            {activeSOS.status === 'active' ? 'SOS Active - Waiting for response' : 'Help is on the way!'}
                                        </h3>
                                        {activeSOS.responder_name && (
                                            <p className="text-zinc-300 text-sm">
                                                {activeSOS.responder_name} is responding • {activeSOS.responder_phone}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {activeSOS.status === 'active' && (
                                        <button
                                            onClick={cancelSOS}
                                            className="px-4 py-2 bg-white/10 text-white rounded text-sm font-medium hover:bg-white/20 transition-colors"
                                        >
                                            Cancel SOS
                                        </button>
                                    )}
                                    {activeSOS.responder_phone && (
                                        <a
                                            href={`tel:${activeSOS.responder_phone}`}
                                            className="px-4 py-2 bg-emerald-500 text-white rounded text-sm font-bold"
                                        >
                                            📞 Call Hospital
                                        </a>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Welcome Section with Stats */}
                <motion.section
                    className="mb-8"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-white mb-1">
                                Welcome back, <span className="text-teal-400">{user?.name}</span>
                            </h1>
                            <p className="text-zinc-400">Find nearby hospitals and check bed availability in real-time.</p>
                        </div>

                        {/* Live indicator */}
                        <div className="flex items-center gap-2 text-zinc-400 text-sm">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            Live updates enabled
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            title="Hospitals Nearby"
                            value={hospitals.length}
                            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
                            color="primary"
                            delay={0}
                        />
                        <StatCard
                            title="Available Beds"
                            value={totalBeds}
                            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6z" /></svg>}
                            color="success"
                            delay={0.1}
                        />
                        <StatCard
                            title="My Reservations"
                            value={0}
                            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
                            color="warning"
                            delay={0.2}
                        />
                        <StatCard
                            title="Active Alerts"
                            value={activeSOS ? 1 : 0}
                            icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                            color="danger"
                            delay={0.3}
                        />
                    </div>
                </motion.section>

                {/* Map Section */}
                <motion.section
                    className="mb-8"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-white">Hospital Map</h2>
                        <div className="flex items-center gap-3 text-xs">
                            <span className="flex items-center gap-1">
                                <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Good
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="w-3 h-3 rounded-full bg-amber-500"></span> Limited
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="w-3 h-3 rounded-full bg-red-500"></span> Critical
                            </span>
                        </div>
                    </div>

                    <div className="relative h-64 md:h-80 bg-[#141414] rounded border border-white/5 overflow-hidden">
                        {/* Map placeholder with hospital markers */}
                        <div className="absolute inset-0 bg-gradient-to-br from-teal-900/20 to-transparent">
                            <svg className="w-full h-full opacity-10" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <defs>
                                    <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                                        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" />
                                    </pattern>
                                </defs>
                                <rect width="100" height="100" fill="url(#grid)" />
                            </svg>
                        </div>

                        {/* Hospital markers based on availability */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            {hospitals.slice(0, 5).map((hospital, i) => {
                                const available = getTotalAvailable(hospital.beds);
                                const total = hospital.beds?.reduce((s, b) => s + (b?.total || 0), 0) || 1;
                                const color = getBedColor(available, total);
                                const positions = [
                                    { top: '30%', left: '25%' },
                                    { top: '45%', left: '55%' },
                                    { top: '60%', left: '35%' },
                                    { top: '35%', left: '70%' },
                                    { top: '55%', left: '75%' }
                                ];

                                return (
                                    <motion.div
                                        key={hospital.id}
                                        className="absolute cursor-pointer group"
                                        style={positions[i]}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ delay: 0.5 + i * 0.1, type: 'spring' }}
                                        onClick={() => navigate(`/hospital/${hospital.id}`)}
                                    >
                                        <motion.div
                                            className="relative"
                                            animate={{ y: [0, -4, 0] }}
                                            transition={{ repeat: Infinity, duration: 2, delay: i * 0.2 }}
                                        >
                                            <div
                                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg"
                                                style={{ backgroundColor: color, boxShadow: `0 0 20px ${color}40` }}
                                            >
                                                {available}
                                            </div>
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <div className="bg-[#1C1C1C] border border-white/10 rounded px-2 py-1 text-xs text-white whitespace-nowrap">
                                                    {hospital.name}
                                                </div>
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                );
                            })}
                        </div>

                        <div className="absolute bottom-4 left-4 bg-[#1C1C1C]/90 backdrop-blur border border-white/10 rounded px-3 py-2 text-xs text-zinc-400">
                            📍 Add Google Maps API key for full map
                        </div>
                    </div>
                </motion.section>

                {/* Search */}
                <div className="mb-6">
                    <div className="relative">
                        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search hospitals by name or location..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-[#141414] border border-white/10 rounded pl-12 pr-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500/50 transition-colors"
                        />
                    </div>
                </div>

                {/* Hospitals Grid */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-white">Nearby Hospitals</h2>
                        <span className="text-sm text-zinc-400">{filteredHospitals.length} found</span>
                    </div>

                    {isLoading ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-48 bg-[#141414] rounded animate-pulse" />
                            ))}
                        </div>
                    ) : filteredHospitals.length === 0 ? (
                        <div className="text-center py-12 text-zinc-500">
                            <p>No hospitals found matching your search.</p>
                        </div>
                    ) : (
                        <motion.div
                            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
                            variants={staggerContainer}
                            initial="hidden"
                            animate="visible"
                        >
                            {filteredHospitals.map((hospital) => (
                                <motion.div
                                    key={hospital.id}
                                    variants={staggerItem}
                                    whileHover={{ scale: 1.02, y: -4 }}
                                    onClick={() => navigate(`/hospital/${hospital.id}`)}
                                    className="bg-gradient-to-br from-[#141414] to-[#1C1C1C] border border-white/5 rounded p-5 cursor-pointer hover:border-teal-500/30 transition-all group"
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-white text-lg truncate group-hover:text-teal-400 transition-colors">
                                                {hospital.name}
                                            </h3>
                                            <p className="text-zinc-500 text-sm truncate">{hospital.address}</p>
                                        </div>
                                        <div className="flex items-center gap-1 bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-sm ml-2">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                            {hospital.rating || 'N/A'}
                                        </div>
                                    </div>

                                    {/* Beds with live indicators */}
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {hospital.beds?.filter(b => b).map(bed => (
                                            <div
                                                key={bed.type}
                                                className="flex items-center gap-1.5 bg-[#0A0A0A] rounded px-2.5 py-1.5 border border-white/5"
                                            >
                                                <motion.span
                                                    className="w-2 h-2 rounded-full"
                                                    style={{ backgroundColor: getBedColor(bed.available, bed.total) }}
                                                    animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                                                    transition={{ repeat: Infinity, duration: 2 }}
                                                />
                                                <span className="text-xs text-zinc-400">{bed.type}</span>
                                                <span className="text-xs font-bold text-white">{bed.available}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Total available */}
                                    <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                                        <span className="text-sm text-zinc-500">Total Available</span>
                                        <motion.span
                                            key={getTotalAvailable(hospital.beds)}
                                            initial={{ scale: 1.2 }}
                                            animate={{ scale: 1 }}
                                            className={`text-lg font-bold ${getTotalAvailable(hospital.beds) > 0 ? 'text-emerald-400' : 'text-red-400'
                                                }`}
                                        >
                                            {getTotalAvailable(hospital.beds)} beds
                                        </motion.span>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </section>
            </main>

            {/* SOS Button - Premium Heartbeat */}
            {!activeSOS && (
                <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    variants={heartbeat}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowSOS(true)}
                    className="fixed bottom-8 right-8 w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-full shadow-2xl flex items-center justify-center text-white font-bold text-lg z-50"
                    style={{ boxShadow: '0 0 40px rgba(239, 68, 68, 0.4)' }}
                >
                    <motion.div
                        className="absolute inset-0 rounded-full bg-red-400"
                        animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                    <span className="relative z-10">SOS</span>
                </motion.button>
            )}

            {/* SOS Modal */}
            <AnimatePresence>
                {showSOS && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-4"
                        onClick={() => setShowSOS(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={e => e.stopPropagation()}
                            className="bg-[#141414] border border-red-500/30 rounded-lg p-8 max-w-sm w-full text-center"
                        >
                            <motion.div
                                className="w-20 h-20 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-6"
                                animate={{ scale: [1, 1.05, 1] }}
                                transition={{ repeat: Infinity, duration: 1 }}
                            >
                                <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </motion.div>
                            <h3 className="text-xl font-bold text-white mb-2">Emergency SOS</h3>
                            <p className="text-zinc-400 mb-6">
                                This will share your location with nearby hospitals and alert them to your emergency.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowSOS(false)}
                                    className="flex-1 py-3 bg-white/10 text-white rounded font-medium hover:bg-white/20 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={triggerSOS}
                                    disabled={sosLoading}
                                    className="flex-1 py-3 bg-red-500 text-white font-bold rounded hover:bg-red-600 transition-colors disabled:opacity-50"
                                >
                                    {sosLoading ? 'Sending...' : 'Send SOS'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
