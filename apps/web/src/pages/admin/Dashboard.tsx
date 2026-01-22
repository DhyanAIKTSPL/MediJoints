/**
 * MediJoints Admin Dashboard
 * Premium Design with System Analytics & Map View
 */

import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { StatCard } from '../../components/charts/StatCard';
import { LineChart } from '../../components/charts/LineChart';
import { DonutChart } from '../../components/charts/DonutChart';
import { staggerContainer, staggerItem } from '../../utils/animations';
import '../../styles/design-system.css';

import { API_URL } from '../../config/api'; // API_URL imported

interface SystemStats {
    total_customers: number;
    approved_hospitals: number;
    pending_hospitals: number;
    active_sos: number;
    total_beds: number;
    available_beds: number;
    pending_reservations: number;
}

interface Activity {
    type: string;
    hospital_name?: string;
    customer_name?: string;
    status: string;
    created_at: string;
}

export default function AdminDashboard() {
    const { user, token, socket, logout } = useAuth();
    const location = useLocation();
    const [stats, setStats] = useState<SystemStats | null>(null);
    const [activity, setActivity] = useState<Activity[]>([]);
    const [weeklyData, setWeeklyData] = useState<{ label: string; value: number }[]>([]);
    const [hospitals, setHospitals] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

    useEffect(() => {
        fetchStats();
        fetchActivity();
        fetchHospitals();
        generateMockWeeklyData();

        const interval = setInterval(() => {
            fetchStats();
            fetchActivity();
        }, 30000);

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('bed:updated', () => {
                fetchStats();
                setLastUpdate(new Date());
            });

            socket.on('sos:alert', (data) => {
                setStats(prev => prev ? { ...prev, active_sos: (prev.active_sos || 0) + 1 } : prev);
                setActivity(prev => [{
                    type: 'sos',
                    customer_name: data.customer_name,
                    status: 'active',
                    created_at: new Date().toISOString()
                }, ...prev.slice(0, 9)]);
                setLastUpdate(new Date());
            });

            socket.on('sos:update', (data) => {
                if (data.status === 'resolved' || data.status === 'cancelled') {
                    setStats(prev => prev ? { ...prev, active_sos: Math.max(0, (prev.active_sos || 0) - 1) } : prev);
                }
                setLastUpdate(new Date());
            });

            socket.on('notification', () => {
                setLastUpdate(new Date());
            });

            return () => {
                socket.off('bed:updated');
                socket.off('sos:alert');
                socket.off('sos:update');
                socket.off('notification');
            };
        }
    }, [socket]);

    const fetchStats = async () => {
        try {
            const res = await fetch(`${API_URL}/api/admin/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchActivity = async () => {
        try {
            const res = await fetch(`${API_URL}/api/admin/activity?limit=10`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setActivity(data);
            }
        } catch (error) {
            console.error('Failed to fetch activity:', error);
        }
    };

    const fetchHospitals = async () => {
        try {
            const res = await fetch(`${API_URL}/api/hospitals`);
            if (res.ok) {
                const data = await res.json();
                setHospitals(data);
            }
        } catch (error) {
            console.error('Failed to fetch hospitals:', error);
        }
    };

    const generateMockWeeklyData = () => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        setWeeklyData(days.map(day => ({
            label: day,
            value: Math.floor(Math.random() * 20) + 5
        })));
    };

    const navItems = [
        { path: '/admin', label: 'Dashboard', icon: '📊' },
        { path: '/admin/hospitals', label: 'Hospitals', icon: '🏥', badge: stats?.pending_hospitals },
        { path: '/admin/users', label: 'Users', icon: '👥' }
    ];

    const getTimeAgo = (date: string) => {
        const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        return `${Math.floor(seconds / 86400)}d ago`;
    };

    const getBedColor = (available: number, total: number) => {
        if (!total) return '#71717A';
        const ratio = available / total;
        if (ratio > 0.5) return '#10B981';
        if (ratio > 0.2) return '#F59E0B';
        return '#EF4444';
    };

    const getActivityIcon = (type: string) => {
        switch (type) {
            case 'sos': return '🚨';
            case 'reservation': return '📋';
            case 'hospital_registration': return '🏥';
            default: return '📌';
        }
    };

    // User breakdown for donut chart
    const userBreakdown = stats ? [
        { label: 'Customers', value: stats.total_customers || 0, color: '#0D9488' },
        { label: 'Hospitals', value: stats.approved_hospitals || 0, color: '#F59E0B' },
        { label: 'Pending', value: stats.pending_hospitals || 0, color: '#EF4444' }
    ] : [];

    return (
        <div className="min-h-screen bg-[#050505] grain-overlay">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0A0A]/90 border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <motion.div
                        className="flex items-center gap-3"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                    >
                        <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded flex items-center justify-center shadow-lg shadow-amber-500/20">
                            👑
                        </div>
                        <div>
                            <span className="text-lg font-bold text-white">Admin Panel</span>
                            <span className="ml-2 text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                {user?.email}
                            </span>
                        </div>
                    </motion.div>

                    <div className="flex items-center gap-4">
                        {/* Live indicator */}
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span className="hidden sm:inline text-xs">Live</span>
                            <span className="text-[10px] text-zinc-600">
                                {lastUpdate.toLocaleTimeString()}
                            </span>
                        </div>
                        <button onClick={logout} className="p-2 text-zinc-400 hover:text-red-400 transition-colors rounded hover:bg-red-500/10">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Nav */}
                <nav className="max-w-7xl mx-auto px-4 flex gap-2 overflow-x-auto pb-4">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-2 px-4 py-2 rounded whitespace-nowrap transition-all relative ${location.pathname === item.path
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            <span>{item.icon}</span>
                            <span className="text-sm font-medium">{item.label}</span>
                            {item.badge ? (
                                <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold"
                                >
                                    {item.badge}
                                </motion.span>
                            ) : null}
                        </Link>
                    ))}
                </nav>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Stats Row */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                            <StatCard
                                title="Total Customers"
                                value={stats?.total_customers || 0}
                                trend={12}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
                                color="primary"
                                delay={0}
                            />
                            <StatCard
                                title="Active Hospitals"
                                value={stats?.approved_hospitals || 0}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
                                color="success"
                                delay={0.1}
                            />
                            <StatCard
                                title="Pending Approvals"
                                value={stats?.pending_hospitals || 0}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                                color="warning"
                                delay={0.2}
                            />
                            <StatCard
                                title="Active SOS"
                                value={stats?.active_sos || 0}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                                color="danger"
                                delay={0.3}
                            />
                        </div>

                        {/* Charts Row */}
                        <div className="grid gap-6 lg:grid-cols-3 mb-8">
                            {/* Registrations Trend */}
                            <motion.div
                                className="lg:col-span-2 bg-[#141414] border border-white/5 rounded p-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-bold">Weekly Activity</h3>
                                    <span className="text-xs text-zinc-500">Registrations & SOS</span>
                                </div>
                                <LineChart
                                    data={weeklyData}
                                    height={160}
                                    color="#F59E0B"
                                    showArea={true}
                                />
                            </motion.div>

                            {/* User Breakdown */}
                            <motion.div
                                className="bg-[#141414] border border-white/5 rounded p-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                            >
                                <h3 className="text-white font-bold mb-4">User Breakdown</h3>
                                <div className="flex flex-col items-center">
                                    <DonutChart
                                        data={userBreakdown}
                                        size={140}
                                        strokeWidth={16}
                                        centerValue={(stats?.total_customers || 0) + (stats?.approved_hospitals || 0)}
                                        centerLabel="Total"
                                    />
                                    <div className="flex flex-wrap justify-center gap-3 mt-4">
                                        {userBreakdown.map(item => (
                                            <div key={item.label} className="flex items-center gap-1.5 text-xs">
                                                <div className="w-2 h-2 rounded" style={{ backgroundColor: item.color }} />
                                                <span className="text-zinc-400">{item.label}</span>
                                                <span className="text-white font-medium">{item.value}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        {/* Map + Activity Row */}
                        <div className="grid gap-6 lg:grid-cols-5 mb-8">
                            {/* Map View */}
                            <motion.div
                                className="lg:col-span-3 bg-[#141414] border border-white/5 rounded p-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-bold">Hospital Locations</h3>
                                    <div className="flex items-center gap-3 text-xs">
                                        <span className="flex items-center gap-1">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Available
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <span className="w-2 h-2 rounded-full bg-amber-500"></span> Limited
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <span className="w-2 h-2 rounded-full bg-red-500"></span> Full
                                        </span>
                                    </div>
                                </div>

                                <div className="relative h-64 bg-[#0A0A0A] rounded border border-white/5 overflow-hidden">
                                    {/* Map grid background */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-amber-900/10 to-transparent">
                                        <svg className="w-full h-full opacity-10" viewBox="0 0 100 100" preserveAspectRatio="none">
                                            <defs>
                                                <pattern id="adminGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                                                    <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" />
                                                </pattern>
                                            </defs>
                                            <rect width="100" height="100" fill="url(#adminGrid)" />
                                        </svg>
                                    </div>

                                    {/* Hospital markers */}
                                    <div className="absolute inset-0">
                                        {hospitals.slice(0, 8).map((hospital, i) => {
                                            const beds = hospital.beds || [];
                                            const available = beds.reduce((s: number, b: any) => s + (b?.available || 0), 0);
                                            const total = beds.reduce((s: number, b: any) => s + (b?.total || 0), 0);
                                            const color = getBedColor(available, total);
                                            const positions = [
                                                { top: '20%', left: '15%' }, { top: '35%', left: '45%' },
                                                { top: '55%', left: '25%' }, { top: '25%', left: '70%' },
                                                { top: '50%', left: '65%' }, { top: '70%', left: '40%' },
                                                { top: '40%', left: '85%' }, { top: '65%', left: '80%' }
                                            ];

                                            return (
                                                <motion.div
                                                    key={hospital.id}
                                                    className="absolute cursor-pointer group"
                                                    style={positions[i]}
                                                    initial={{ scale: 0, opacity: 0 }}
                                                    animate={{ scale: 1, opacity: 1 }}
                                                    transition={{ delay: 0.8 + i * 0.1, type: 'spring' }}
                                                >
                                                    <motion.div
                                                        animate={{ y: [0, -3, 0] }}
                                                        transition={{ repeat: Infinity, duration: 2, delay: i * 0.2 }}
                                                    >
                                                        <div
                                                            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-lg"
                                                            style={{ backgroundColor: color, boxShadow: `0 0 15px ${color}60` }}
                                                        >
                                                            {available}
                                                        </div>
                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                                            <div className="bg-[#1C1C1C] border border-white/10 rounded px-2 py-1 text-[10px] text-white whitespace-nowrap">
                                                                {hospital.name}
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                </motion.div>
                                            );
                                        })}
                                    </div>

                                    <div className="absolute bottom-3 left-3 bg-[#1C1C1C]/90 backdrop-blur border border-white/10 rounded px-2 py-1 text-[10px] text-zinc-400">
                                        📍 {hospitals.length} hospitals mapped
                                    </div>
                                </div>
                            </motion.div>

                            {/* Live Activity Feed */}
                            <motion.div
                                className="lg:col-span-2 bg-[#141414] border border-white/5 rounded p-5"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.7 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-bold text-sm">Live Activity</h3>
                                    <div className="flex items-center gap-2">
                                        <span className="flex items-center gap-1 text-xs text-emerald-400">
                                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                                            Live
                                        </span>
                                        <button
                                            onClick={fetchActivity}
                                            className="text-[10px] text-zinc-500 hover:text-white"
                                        >
                                            ↻
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2 max-h-56 overflow-y-auto">
                                    {activity.length === 0 ? (
                                        <p className="text-zinc-500 text-sm text-center py-4">No recent activity</p>
                                    ) : (
                                        <AnimatePresence>
                                            {activity.map((item, idx) => (
                                                <motion.div
                                                    key={`${item.type}-${idx}`}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: 10 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                    className="flex items-center gap-3 p-2 bg-white/5 rounded hover:bg-white/10 transition-colors"
                                                >
                                                    <span className={`text-base ${item.type === 'sos' ? 'animate-pulse' : ''}`}>
                                                        {getActivityIcon(item.type)}
                                                    </span>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-white text-xs truncate">
                                                            {item.type === 'reservation' && `Reservation at ${item.hospital_name || 'hospital'}`}
                                                            {item.type === 'sos' && `SOS from ${item.customer_name || 'patient'}`}
                                                            {item.type === 'hospital_registration' && `${item.hospital_name || 'Hospital'} registered`}
                                                        </p>
                                                        <p className="text-zinc-600 text-[10px]">
                                                            {getTimeAgo(item.created_at)}
                                                        </p>
                                                    </div>
                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${item.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                                                            item.status === 'active' ? 'bg-red-500/20 text-red-400' :
                                                                'bg-emerald-500/20 text-emerald-400'
                                                        }`}>
                                                        {item.status}
                                                    </span>
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    )}
                                </div>
                            </motion.div>
                        </div>

                        {/* Quick Actions */}
                        <motion.div
                            variants={staggerContainer}
                            initial="hidden"
                            animate="visible"
                        >
                            <h3 className="text-white font-bold mb-4">Quick Actions</h3>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Link to="/admin/hospitals?status=pending">
                                    <motion.div
                                        variants={staggerItem}
                                        whileHover={{ scale: 1.02, y: -2 }}
                                        className={`border rounded p-5 transition-all cursor-pointer ${(stats?.pending_hospitals || 0) > 0
                                                ? 'bg-amber-500/10 border-amber-500/30'
                                                : 'bg-[#141414] border-white/5 hover:border-amber-500/30'
                                            }`}
                                    >
                                        <motion.div
                                            className="w-10 h-10 bg-amber-500/20 rounded flex items-center justify-center text-xl mb-3"
                                            animate={(stats?.pending_hospitals || 0) > 0 ? { scale: [1, 1.1, 1] } : {}}
                                            transition={{ repeat: Infinity, duration: 1.5 }}
                                        >
                                            ⏳
                                        </motion.div>
                                        <h4 className="font-semibold text-white text-sm">Pending Approvals</h4>
                                        <p className={`text-xs mt-1 ${(stats?.pending_hospitals || 0) > 0 ? 'text-amber-400 font-medium' : 'text-zinc-500'}`}>
                                            {(stats?.pending_hospitals || 0) > 0 ? `${stats?.pending_hospitals} waiting` : 'All caught up!'}
                                        </p>
                                    </motion.div>
                                </Link>

                                <Link to="/admin/users">
                                    <motion.div
                                        variants={staggerItem}
                                        whileHover={{ scale: 1.02, y: -2 }}
                                        className="bg-[#141414] border border-white/5 rounded p-5 hover:border-teal-500/30 transition-all cursor-pointer"
                                    >
                                        <div className="w-10 h-10 bg-teal-500/20 rounded flex items-center justify-center text-xl mb-3">
                                            👥
                                        </div>
                                        <h4 className="font-semibold text-white text-sm">Manage Users</h4>
                                        <p className="text-zinc-500 text-xs mt-1">
                                            {(stats?.total_customers || 0) + (stats?.approved_hospitals || 0)} total users
                                        </p>
                                    </motion.div>
                                </Link>

                                <motion.div
                                    variants={staggerItem}
                                    className="bg-[#141414] border border-white/5 rounded p-5"
                                >
                                    <div className="w-10 h-10 bg-emerald-500/20 rounded flex items-center justify-center text-xl mb-3">
                                        ✅
                                    </div>
                                    <h4 className="font-semibold text-white text-sm">System Status</h4>
                                    <div className="flex items-center gap-1.5 mt-1">
                                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                                        <p className="text-emerald-400 text-xs font-medium">All systems operational</p>
                                    </div>
                                </motion.div>
                            </div>
                        </motion.div>
                    </>
                )}
            </main>
        </div>
    );
}
