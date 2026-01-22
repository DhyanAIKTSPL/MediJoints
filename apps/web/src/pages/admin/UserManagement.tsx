import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

interface User {
    id: string;
    email: string;
    name: string;
    phone: string;
    role: string;
    is_active: boolean;
    created_at: string;
}

export default function UserManagement() {
    const { token } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        fetchUsers();
    }, [filter, page]);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), limit: '20' });
            if (filter) params.set('role', filter);

            const res = await fetch(`${API_URL}/api/admin/users?${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(data.users || []);
                setTotalPages(data.totalPages || 1);
            }
        } catch (error) {
            console.error('Failed to fetch users:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleUserStatus = async (userId: string, isActive: boolean) => {
        setActionLoading(userId);
        try {
            const res = await fetch(`${API_URL}/api/admin/users/${userId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ isActive })
            });
            if (res.ok) {
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: isActive } : u));
            }
        } catch (error) {
            console.error('Toggle failed:', error);
        } finally {
            setActionLoading(null);
        }
    };

    const getRoleBadge = (role: string) => {
        switch (role) {
            case 'ADMIN': return 'bg-violet-500/20 text-violet-400';
            case 'HOSPITAL': return 'bg-emerald-500/20 text-emerald-400';
            case 'CUSTOMER': return 'bg-sky-500/20 text-sky-400';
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
                        <h1 className="font-semibold text-white">User Management</h1>
                        <p className="text-sm text-slate-400">View and manage all users</p>
                    </div>
                </div>

                {/* Filter tabs */}
                <div className="max-w-6xl mx-auto px-4 flex gap-2 pb-4 overflow-x-auto">
                    {['', 'CUSTOMER', 'HOSPITAL', 'ADMIN'].map((role) => (
                        <button
                            key={role}
                            onClick={() => { setFilter(role); setPage(1); }}
                            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${filter === role
                                    ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {role || 'All Users'}
                        </button>
                    ))}
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 py-6">
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : users.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        <p>No users found</p>
                    </div>
                ) : (
                    <>
                        <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-white/10">
                                        <th className="text-left p-4 text-slate-400 text-sm font-medium">User</th>
                                        <th className="text-left p-4 text-slate-400 text-sm font-medium hidden sm:table-cell">Role</th>
                                        <th className="text-left p-4 text-slate-400 text-sm font-medium hidden md:table-cell">Joined</th>
                                        <th className="text-left p-4 text-slate-400 text-sm font-medium">Status</th>
                                        <th className="text-right p-4 text-slate-400 text-sm font-medium">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user, idx) => (
                                        <motion.tr
                                            key={user.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: idx * 0.03 }}
                                            className="border-b border-white/5 hover:bg-white/5"
                                        >
                                            <td className="p-4">
                                                <div>
                                                    <p className="text-white font-medium">{user.name}</p>
                                                    <p className="text-slate-400 text-sm">{user.email}</p>
                                                </div>
                                            </td>
                                            <td className="p-4 hidden sm:table-cell">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadge(user.role)}`}>
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td className="p-4 hidden md:table-cell">
                                                <span className="text-slate-400 text-sm">
                                                    {new Date(user.created_at).toLocaleDateString()}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.is_active
                                                        ? 'bg-emerald-500/20 text-emerald-400'
                                                        : 'bg-red-500/20 text-red-400'
                                                    }`}>
                                                    {user.is_active ? 'Active' : 'Suspended'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                {user.role !== 'ADMIN' && (
                                                    <button
                                                        onClick={() => toggleUserStatus(user.id, !user.is_active)}
                                                        disabled={actionLoading === user.id}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${user.is_active
                                                                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                                                                : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                                                            }`}
                                                    >
                                                        {actionLoading === user.id
                                                            ? '...'
                                                            : user.is_active ? 'Suspend' : 'Activate'
                                                        }
                                                    </button>
                                                )}
                                            </td>
                                        </motion.tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex justify-center gap-2 mt-6">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-4 py-2 bg-white/5 text-white rounded-xl disabled:opacity-50"
                                >
                                    ← Prev
                                </button>
                                <span className="px-4 py-2 text-slate-400">
                                    Page {page} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="px-4 py-2 bg-white/5 text-white rounded-xl disabled:opacity-50"
                                >
                                    Next →
                                </button>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
