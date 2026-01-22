/**
 * MediJoints Hospital Dashboard
 * Premium Design with Live Analytics
 */

import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { StatCard } from '../../components/charts/StatCard';
import { DonutChart, DonutLegend } from '../../components/charts/DonutChart';
import { LineChart } from '../../components/charts/LineChart';
import { staggerContainer, staggerItem } from '../../utils/animations';
import '../../styles/design-system.css';

import { API_URL } from '../../config/api'; // API_URL imported

interface HospitalStats {
    totalBeds: number;
    availableBeds: number;
    pendingReservations: number;
    activeSOSAlerts: number;
    occupancyRate: number;
}

interface BedBreakdown {
    type: string;
    total: number;
    available: number;
}

interface Activity {
    id: string;
    type: 'reservation' | 'sos' | 'bed_update';
    title: string;
    message: string;
    time: string;
}

export default function HospitalDashboard() {
    const { user: _user, hospital, token, socket, logout } = useAuth();
    const location = useLocation();
    const [stats, setStats] = useState<HospitalStats>({
        totalBeds: 0,
        availableBeds: 0,
        pendingReservations: 0,
        activeSOSAlerts: 0,
        occupancyRate: 0
    });
    const [bedBreakdown, setBedBreakdown] = useState<BedBreakdown[]>([]);
    const [weeklyTrend, setWeeklyTrend] = useState<{ label: string; value: number }[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [sosFlash, setSosFlash] = useState(false);

    useEffect(() => {
        if (hospital) {
            fetchStats();
            generateMockTrend();
        }
    }, [hospital]);

    // Real-time updates
    useEffect(() => {
        if (socket) {
            socket.on('bed:updated', () => {
                fetchStats();
                addActivity('bed_update', '🛏️ Bed Updated', 'Bed availability was updated');
            });

            socket.on('sos:alert', (data) => {
                setStats(prev => ({ ...prev, activeSOSAlerts: prev.activeSOSAlerts + 1 }));
                setSosFlash(true);
                playAlertSound();
                addActivity('sos', '🚨 New SOS Alert', data.customer_name || 'A patient needs urgent help');
                setTimeout(() => setSosFlash(false), 500);
            });

            socket.on('sos:update', (data) => {
                if (data.status === 'resolved' || data.status === 'cancelled') {
                    setStats(prev => ({ ...prev, activeSOSAlerts: Math.max(0, prev.activeSOSAlerts - 1) }));
                }
            });

            socket.on('reservation:update', (data) => {
                fetchStats();
                addActivity('reservation', '📋 Reservation Update', `Reservation ${data.status}`);
            });

            socket.on('notification', (data) => {
                setNotifications(prev => [data, ...prev.slice(0, 9)]);
            });

            return () => {
                socket.off('bed:updated');
                socket.off('sos:alert');
                socket.off('sos:update');
                socket.off('reservation:update');
                socket.off('notification');
            };
        }
    }, [socket]);

    const addActivity = (type: Activity['type'], title: string, message: string) => {
        const newActivity: Activity = {
            id: `act-${Date.now()}`,
            type,
            title,
            message,
            time: 'Just now'
        };
        setActivities(prev => [newActivity, ...prev.slice(0, 9)]);
    };

    const playAlertSound = () => {
        try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2+teleQ0LlNS14HkSAmirzudHQBQvPHvmB8AWr/26pMXAEWv6t2FDwBCpd3OgzsAT7Dp2HwrAFm86NqBNABjwOfYfDEAZcLq1nUxAGPB69V0LgBhvurScSsAXrrqz24nAFu26MxrIgBXs+XJaBwAU7DjxmQWAE+s4cNgEgBLqd/AXA0AR6bcvVkIAEOi2rpVAwA/n9e3UgA7m9S0TwA3mNGxTAA0ldCuSQAwks2rRgAtj8uoQwAqjMilQAAni8ajPQAkiMOhOwAhhr+dOAAehr2bNQAbg7qYMgAYgbiVLwAVf7eTLAASfbWQKQAPe7KNJgAMeK+KJAAJdqyHIQAGdKqEHgADcqeAHAAAcKV+GgD+baJ7FwD7a6B4FAD4aZ11EgD1Z5tyDwDyZZhwDADvY5ZtCQDsYZNqBwDpX5FnBADmXY9kAQDjW4xhAODZimL/3NaIYP7Z04Zd/NXQhFv610+DWfrUTYFX99JLf1X00ElcU/HOSA==');
            audio.volume = 0.4;
            audio.play().catch(() => { });
        } catch { }
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }
    };

    const generateMockTrend = () => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const trend = days.map(day => ({
            label: day,
            value: Math.floor(Math.random() * 40) + 50
        }));
        setWeeklyTrend(trend);
    };

    const fetchStats = async () => {
        if (!hospital) return;
        try {
            const [bedsRes, reservationsRes, sosRes] = await Promise.all([
                fetch(`${API_URL}/api/hospitals/mine`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/api/reservations/hospital`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/api/sos/active`, { headers: { Authorization: `Bearer ${token}` } })
            ]);

            const hospitalData = bedsRes.ok ? await bedsRes.json() : null;
            const reservations = reservationsRes.ok ? await reservationsRes.json() : [];
            const sos = sosRes.ok ? await sosRes.json() : [];

            if (hospitalData) {
                const beds = hospitalData.beds?.filter((b: any) => b) || [];
                const totalBeds = beds.reduce((sum: number, b: any) => sum + (b.total || 0), 0);
                const availableBeds = beds.reduce((sum: number, b: any) => sum + (b.available || 0), 0);

                setBedBreakdown(beds.map((b: any) => ({
                    type: b.type,
                    total: b.total || 0,
                    available: b.available || 0
                })));

                setStats({
                    totalBeds,
                    availableBeds,
                    pendingReservations: reservations.filter((r: any) => r.status === 'pending').length,
                    activeSOSAlerts: sos.filter((s: any) => s.status === 'active').length,
                    occupancyRate: totalBeds > 0 ? Math.round((1 - availableBeds / totalBeds) * 100) : 0
                });
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const navItems = [
        { path: '/hospital', label: 'Dashboard', icon: '📊' },
        { path: '/hospital/beds', label: 'Beds', icon: '🛏️' },
        { path: '/hospital/reservations', label: 'Reservations', icon: '📋' },
        { path: '/hospital/sos', label: 'SOS', icon: '🚨', badge: stats.activeSOSAlerts }
    ];

    const isPending = hospital?.status === 'pending';

    // Prepare donut chart data
    const donutData = bedBreakdown.map((bed, i) => ({
        label: bed.type,
        value: bed.total - bed.available,
        color: ['#0D9488', '#F59E0B', '#EF4444', '#10B981', '#8B5CF6'][i % 5]
    }));

    const getActivityIcon = (type: Activity['type']) => {
        switch (type) {
            case 'sos': return '🚨';
            case 'reservation': return '📋';
            case 'bed_update': return '🛏️';
            default: return '📌';
        }
    };

    return (
        <div className={`min-h-screen transition-colors duration-200 ${sosFlash ? 'bg-red-900' : 'bg-[#050505]'} grain-overlay`}>
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0A0A]/90 border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <motion.div
                        className="flex items-center gap-3"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                    >
                        <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded flex items-center justify-center shadow-lg shadow-teal-500/20">
                            🏥
                        </div>
                        <div>
                            <span className="text-lg font-bold text-white">{hospital?.name || 'Hospital'}</span>
                            {isPending && (
                                <span className="ml-2 text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                    Pending
                                </span>
                            )}
                        </div>
                    </motion.div>

                    <nav className="flex items-center gap-3">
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

                        <button onClick={logout} className="p-2 text-zinc-400 hover:text-red-400 transition-colors rounded hover:bg-red-500/10">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                    </nav>
                </div>

                {/* Nav */}
                <nav className="max-w-7xl mx-auto px-4 flex gap-2 overflow-x-auto pb-4">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-2 px-4 py-2 rounded whitespace-nowrap transition-all relative ${location.pathname === item.path
                                ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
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
                                    Clear
                                </button>
                            </div>
                            <div className="max-h-64 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <p className="text-zinc-500 text-center py-6 text-sm">No notifications</p>
                                ) : (
                                    notifications.map((n, i) => (
                                        <div key={i} className="p-3 border-b border-white/5 hover:bg-white/5">
                                            <p className="text-white text-sm font-medium">{n.title}</p>
                                            <p className="text-zinc-400 text-xs mt-1">{n.message}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Pending approval banner */}
                {isPending && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6 p-4 bg-amber-500/10 border-l-4 border-amber-500 rounded"
                    >
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">⏳</span>
                            <div>
                                <h3 className="font-bold text-amber-400">Pending Admin Approval</h3>
                                <p className="text-sm text-zinc-400">
                                    Your hospital registration is being reviewed. You'll receive a notification once approved.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Stats Row */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                            <StatCard
                                title="Total Beds"
                                value={stats.totalBeds}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6z" /></svg>}
                                color="primary"
                                delay={0}
                            />
                            <StatCard
                                title="Available"
                                value={stats.availableBeds}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                                color="success"
                                delay={0.1}
                            />
                            <StatCard
                                title="Pending Reservations"
                                value={stats.pendingReservations}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
                                color="warning"
                                delay={0.2}
                            />
                            <StatCard
                                title="Active SOS"
                                value={stats.activeSOSAlerts}
                                icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                                color="danger"
                                delay={0.3}
                            />
                        </div>

                        {/* Charts Row */}
                        <div className="grid gap-6 lg:grid-cols-5 mb-8">
                            {/* Donut Chart - Bed Occupancy */}
                            <motion.div
                                className="lg:col-span-2 bg-[#141414] border border-white/5 rounded p-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                            >
                                <h3 className="text-white font-bold mb-4">Bed Occupancy</h3>
                                <div className="flex flex-col items-center">
                                    <DonutChart
                                        data={donutData.length > 0 ? donutData : [
                                            { label: 'Available', value: stats.availableBeds, color: '#10B981' },
                                            { label: 'Occupied', value: stats.totalBeds - stats.availableBeds, color: '#0D9488' }
                                        ]}
                                        size={180}
                                        strokeWidth={20}
                                        centerValue={`${stats.occupancyRate}%`}
                                        centerLabel="Occupied"
                                    />
                                    <DonutLegend data={donutData.length > 0 ? donutData : [
                                        { label: 'Available', value: stats.availableBeds, color: '#10B981' },
                                        { label: 'Occupied', value: stats.totalBeds - stats.availableBeds, color: '#0D9488' }
                                    ]} />
                                </div>
                            </motion.div>

                            {/* Line Chart - Weekly Trend */}
                            <motion.div
                                className="lg:col-span-3 bg-[#141414] border border-white/5 rounded p-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-bold">Weekly Occupancy Trend</h3>
                                    <span className="text-xs text-zinc-500">Last 7 days</span>
                                </div>
                                <LineChart
                                    data={weeklyTrend}
                                    height={160}
                                    color="#0D9488"
                                    showArea={true}
                                />
                            </motion.div>
                        </div>

                        {/* Quick Actions + Activity Feed */}
                        <div className="grid gap-6 lg:grid-cols-3">
                            {/* Quick Actions */}
                            <motion.div
                                className="lg:col-span-2"
                                variants={staggerContainer}
                                initial="hidden"
                                animate="visible"
                            >
                                <h3 className="text-white font-bold mb-4">Quick Actions</h3>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Link to="/hospital/beds">
                                        <motion.div
                                            variants={staggerItem}
                                            whileHover={{ scale: 1.02, y: -2 }}
                                            className="bg-[#141414] border border-white/5 rounded p-5 hover:border-teal-500/30 transition-all cursor-pointer"
                                        >
                                            <div className="w-10 h-10 bg-teal-500/20 rounded flex items-center justify-center text-xl mb-3">
                                                🛏️
                                            </div>
                                            <h4 className="font-semibold text-white text-sm">Manage Beds</h4>
                                            <p className="text-zinc-500 text-xs mt-1">Update availability</p>
                                        </motion.div>
                                    </Link>

                                    <Link to="/hospital/reservations">
                                        <motion.div
                                            variants={staggerItem}
                                            whileHover={{ scale: 1.02, y: -2 }}
                                            className={`border rounded p-5 transition-all cursor-pointer ${stats.pendingReservations > 0
                                                ? 'bg-amber-500/10 border-amber-500/30'
                                                : 'bg-[#141414] border-white/5 hover:border-amber-500/30'
                                                }`}
                                        >
                                            <div className="w-10 h-10 bg-amber-500/20 rounded flex items-center justify-center text-xl mb-3">
                                                📋
                                            </div>
                                            <h4 className="font-semibold text-white text-sm">Reservations</h4>
                                            <p className={`text-xs mt-1 ${stats.pendingReservations > 0 ? 'text-amber-400 font-medium' : 'text-zinc-500'}`}>
                                                {stats.pendingReservations > 0 ? `${stats.pendingReservations} pending` : 'All clear'}
                                            </p>
                                        </motion.div>
                                    </Link>

                                    <Link to="/hospital/sos">
                                        <motion.div
                                            variants={staggerItem}
                                            whileHover={{ scale: 1.02, y: -2 }}
                                            className={`border rounded p-5 transition-all cursor-pointer ${stats.activeSOSAlerts > 0
                                                ? 'bg-red-500/20 border-red-500/50'
                                                : 'bg-[#141414] border-white/5 hover:border-red-500/30'
                                                }`}
                                        >
                                            <motion.div
                                                className="w-10 h-10 bg-red-500/20 rounded flex items-center justify-center text-xl mb-3"
                                                animate={stats.activeSOSAlerts > 0 ? { scale: [1, 1.1, 1] } : {}}
                                                transition={{ repeat: Infinity, duration: 1 }}
                                            >
                                                �
                                            </motion.div>
                                            <h4 className="font-semibold text-white text-sm">SOS Alerts</h4>
                                            <p className={`text-xs mt-1 ${stats.activeSOSAlerts > 0 ? 'text-red-400 font-medium' : 'text-zinc-500'}`}>
                                                {stats.activeSOSAlerts > 0 ? `${stats.activeSOSAlerts} active!` : 'No emergencies'}
                                            </p>
                                        </motion.div>
                                    </Link>
                                </div>
                            </motion.div>

                            {/* Live Activity Feed */}
                            <motion.div
                                className="bg-[#141414] border border-white/5 rounded p-5"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.6 }}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-white font-bold text-sm">Live Activity</h3>
                                    <span className="flex items-center gap-1 text-xs text-emerald-400">
                                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                                        Live
                                    </span>
                                </div>

                                <div className="space-y-3 max-h-64 overflow-y-auto">
                                    {activities.length === 0 ? (
                                        <p className="text-zinc-500 text-sm text-center py-4">No recent activity</p>
                                    ) : (
                                        <AnimatePresence>
                                            {activities.map((activity) => (
                                                <motion.div
                                                    key={activity.id}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: 10 }}
                                                    className="flex items-start gap-3 p-2 rounded hover:bg-white/5"
                                                >
                                                    <span className="text-lg">{getActivityIcon(activity.type)}</span>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-white text-xs font-medium truncate">{activity.title}</p>
                                                        <p className="text-zinc-500 text-xs truncate">{activity.message}</p>
                                                    </div>
                                                    <span className="text-[10px] text-zinc-600 whitespace-nowrap">{activity.time}</span>
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
