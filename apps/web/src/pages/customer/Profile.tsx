import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

import { API_URL } from '../../config/api'; // API_URL imported

export default function CustomerProfile() {
    const { user, token, updateProfile, logout } = useAuth();
    const [name, setName] = useState(user?.name || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [emergencyContacts, setEmergencyContacts] = useState<{ name: string; phone: string }[]>([]);
    const [reservations, setReservations] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchReservations();
    }, []);

    const fetchReservations = async () => {
        try {
            const res = await fetch(`${API_URL}/api/reservations/my/history`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setReservations(data);
            }
        } catch (error) {
            console.error('Failed to fetch reservations:', error);
        }
    };

    const handleSave = async () => {
        setIsLoading(true);
        try {
            await updateProfile({ name, phone, emergencyContacts });
            setMessage('Profile updated successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error: any) {
            setMessage(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const addEmergencyContact = () => {
        setEmergencyContacts([...emergencyContacts, { name: '', phone: '' }]);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-emerald-500/20 text-emerald-400';
            case 'pending': return 'bg-amber-500/20 text-amber-400';
            case 'cancelled': return 'bg-red-500/20 text-red-400';
            case 'completed': return 'bg-sky-500/20 text-sky-400';
            default: return 'bg-slate-500/20 text-slate-400';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back
                    </Link>
                    <h1 className="text-lg font-semibold text-white">Profile</h1>
                    <button onClick={logout} className="text-red-400 hover:text-red-300 text-sm font-medium">
                        Logout
                    </button>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-8">
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Profile Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6"
                    >
                        <h2 className="text-lg font-semibold text-white mb-6">Personal Information</h2>

                        {message && (
                            <div className={`mb-4 p-3 rounded-xl text-sm ${message.includes('success') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                                {message}
                            </div>
                        )}

                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-400 text-sm mb-1.5">Full Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 text-sm mb-1.5">Email</label>
                                <input
                                    type="email"
                                    value={user?.email || ''}
                                    disabled
                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-slate-500 cursor-not-allowed"
                                />
                            </div>
                            <div>
                                <label className="block text-slate-400 text-sm mb-1.5">Phone</label>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                />
                            </div>

                            <button
                                onClick={handleSave}
                                disabled={isLoading}
                                className="w-full py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl shadow-lg disabled:opacity-50"
                            >
                                {isLoading ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </motion.div>

                    {/* Emergency Contacts */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6"
                    >
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-semibold text-white">Emergency Contacts</h2>
                            <button
                                onClick={addEmergencyContact}
                                className="text-sky-400 hover:text-sky-300 text-sm font-medium"
                            >
                                + Add Contact
                            </button>
                        </div>

                        {emergencyContacts.length === 0 ? (
                            <div className="text-center py-8 text-slate-500">
                                <p>No emergency contacts added yet.</p>
                                <p className="text-sm mt-1">Add contacts to be notified in case of SOS.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {emergencyContacts.map((contact, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Name"
                                            value={contact.name}
                                            onChange={(e) => {
                                                const updated = [...emergencyContacts];
                                                updated[idx].name = e.target.value;
                                                setEmergencyContacts(updated);
                                            }}
                                            className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                        />
                                        <input
                                            type="tel"
                                            placeholder="Phone"
                                            value={contact.phone}
                                            onChange={(e) => {
                                                const updated = [...emergencyContacts];
                                                updated[idx].phone = e.target.value;
                                                setEmergencyContacts(updated);
                                            }}
                                            className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                        />
                                        <button
                                            onClick={() => setEmergencyContacts(emergencyContacts.filter((_, i) => i !== idx))}
                                            className="px-3 text-red-400 hover:text-red-300"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </motion.div>
                </div>

                {/* Reservation History */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mt-6 backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6"
                >
                    <h2 className="text-lg font-semibold text-white mb-6">Reservation History</h2>

                    {reservations.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            <p>No reservations yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {reservations.map((reservation) => (
                                <div
                                    key={reservation.id}
                                    className="flex items-center justify-between p-4 bg-white/5 rounded-xl"
                                >
                                    <div>
                                        <p className="font-medium text-white">{reservation.hospital_name}</p>
                                        <p className="text-sm text-slate-400">
                                            {reservation.bed_type} • {new Date(reservation.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)}`}>
                                        {reservation.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </motion.div>
            </main>
        </div>
    );
}
