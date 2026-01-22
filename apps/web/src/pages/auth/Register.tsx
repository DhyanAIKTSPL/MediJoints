import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

type RegistrationType = 'customer' | 'hospital';

const BED_TYPES = ['ICU', 'GENERAL', 'EMERGENCY', 'OXYGEN', 'VENTILATOR'];

export default function Register() {
    const [type, setType] = useState<RegistrationType>('customer');
    const [step, setStep] = useState(1);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { registerCustomer, registerHospital } = useAuth();
    const navigate = useNavigate();

    // Customer fields
    const [customerData, setCustomerData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });

    // Hospital fields
    const [hospitalData, setHospitalData] = useState({
        // User data
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        // Hospital data
        hospitalName: '',
        hospitalEmail: '',
        hospitalPhone: '',
        address: '',
        locationLat: 19.076,
        locationLng: 72.8777,
        licenseNumber: '',
        specializations: [] as string[],
        description: '',
        // Beds
        beds: BED_TYPES.map(type => ({ type, totalCount: 0, availableCount: 0, pricePerDay: 0 }))
    });

    const handleCustomerSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (customerData.password !== customerData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }
        setError('');
        setIsLoading(true);

        try {
            await registerCustomer({
                email: customerData.email,
                password: customerData.password,
                name: customerData.name,
                phone: customerData.phone
            });
            navigate('/');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleHospitalSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (hospitalData.password !== hospitalData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }
        setError('');
        setIsLoading(true);

        try {
            await registerHospital({
                email: hospitalData.email,
                password: hospitalData.password,
                name: hospitalData.name,
                phone: hospitalData.phone,
                hospitalData: {
                    name: hospitalData.hospitalName,
                    email: hospitalData.hospitalEmail,
                    phone: hospitalData.hospitalPhone,
                    address: hospitalData.address,
                    locationLat: hospitalData.locationLat,
                    locationLng: hospitalData.locationLng,
                    licenseNumber: hospitalData.licenseNumber,
                    specializations: hospitalData.specializations,
                    description: hospitalData.description
                },
                beds: hospitalData.beds.filter(b => b.totalCount > 0)
            });
            navigate('/hospital');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
            {/* Background effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-bl from-cyan-500/10 to-transparent rounded-full blur-3xl" />
                <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-to-tr from-sky-500/10 to-transparent rounded-full blur-3xl" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative w-full max-w-lg"
            >
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl">
                    {/* Header */}
                    <div className="text-center mb-6">
                        <Link to="/" className="inline-flex items-center gap-2 mb-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-cyan-500 rounded-xl flex items-center justify-center">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                            </div>
                            <span className="text-xl font-bold bg-gradient-to-r from-sky-400 to-cyan-400 bg-clip-text text-transparent">
                                MediJoints
                            </span>
                        </Link>
                        <h1 className="text-xl text-white/90 font-medium">Create Account</h1>
                    </div>

                    {/* Type selector */}
                    <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl">
                        {(['customer', 'hospital'] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => { setType(t); setStep(1); setError(''); }}
                                className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-all ${type === t
                                    ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-lg'
                                    : 'text-slate-400 hover:text-white'
                                    }`}
                            >
                                {t === 'customer' ? '👤 Patient' : '🏥 Hospital'}
                            </button>
                        ))}
                    </div>

                    {/* Progress for hospital */}
                    {type === 'hospital' && (
                        <div className="flex gap-2 mb-6">
                            {[1, 2, 3, 4].map((s) => (
                                <div
                                    key={s}
                                    className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? 'bg-sky-500' : 'bg-white/10'
                                        }`}
                                />
                            ))}
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4"
                        >
                            <p className="text-red-400 text-sm text-center">{error}</p>
                        </motion.div>
                    )}

                    {/* Forms */}
                    <AnimatePresence mode="wait">
                        {type === 'customer' ? (
                            <motion.form
                                key="customer"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                onSubmit={handleCustomerSubmit}
                                className="space-y-4"
                            >
                                <div>
                                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Full Name</label>
                                    <input
                                        type="text"
                                        value={customerData.name}
                                        onChange={(e) => setCustomerData({ ...customerData, name: e.target.value })}
                                        className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-slate-300 text-sm font-medium mb-1.5">Email</label>
                                        <input
                                            type="email"
                                            value={customerData.email}
                                            onChange={(e) => setCustomerData({ ...customerData, email: e.target.value })}
                                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                            placeholder="you@email.com"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-slate-300 text-sm font-medium mb-1.5">Phone</label>
                                        <input
                                            type="tel"
                                            value={customerData.phone}
                                            onChange={(e) => setCustomerData({ ...customerData, phone: e.target.value })}
                                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                            placeholder="+91-XXXXXXXXXX"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-slate-300 text-sm font-medium mb-1.5">Password</label>
                                        <input
                                            type="password"
                                            value={customerData.password}
                                            onChange={(e) => setCustomerData({ ...customerData, password: e.target.value })}
                                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                            placeholder="••••••••"
                                            required
                                            minLength={6}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-slate-300 text-sm font-medium mb-1.5">Confirm</label>
                                        <input
                                            type="password"
                                            value={customerData.confirmPassword}
                                            onChange={(e) => setCustomerData({ ...customerData, confirmPassword: e.target.value })}
                                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                            placeholder="••••••••"
                                            required
                                        />
                                    </div>
                                </div>
                                <motion.button
                                    type="submit"
                                    disabled={isLoading}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    className="w-full py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/25 hover:shadow-sky-500/40 transition-all disabled:opacity-50"
                                >
                                    {isLoading ? 'Creating Account...' : 'Create Account'}
                                </motion.button>
                            </motion.form>
                        ) : (
                            <motion.div
                                key={`hospital-${step}`}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                            >
                                {/* Hospital Step 1: Admin Account */}
                                {step === 1 && (
                                    <div className="space-y-4">
                                        <p className="text-slate-400 text-sm mb-4">Step 1: Your account details</p>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">Your Name</label>
                                            <input
                                                type="text"
                                                value={hospitalData.name}
                                                onChange={(e) => setHospitalData({ ...hospitalData, name: e.target.value })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                placeholder="Hospital Admin Name"
                                                required
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Email</label>
                                                <input
                                                    type="email"
                                                    value={hospitalData.email}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, email: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Phone</label>
                                                <input
                                                    type="tel"
                                                    value={hospitalData.phone}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, phone: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Password</label>
                                                <input
                                                    type="password"
                                                    value={hospitalData.password}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, password: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                    required
                                                    minLength={6}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Confirm</label>
                                                <input
                                                    type="password"
                                                    value={hospitalData.confirmPassword}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, confirmPassword: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setStep(2)}
                                            className="w-full py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl shadow-lg"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                )}

                                {/* Hospital Step 2: Hospital Info */}
                                {step === 2 && (
                                    <div className="space-y-4">
                                        <p className="text-slate-400 text-sm mb-4">Step 2: Hospital information</p>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">Hospital Name</label>
                                            <input
                                                type="text"
                                                value={hospitalData.hospitalName}
                                                onChange={(e) => setHospitalData({ ...hospitalData, hospitalName: e.target.value })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                required
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Hospital Email</label>
                                                <input
                                                    type="email"
                                                    value={hospitalData.hospitalEmail}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, hospitalEmail: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-slate-300 text-sm font-medium mb-1.5">Hospital Phone</label>
                                                <input
                                                    type="tel"
                                                    value={hospitalData.hospitalPhone}
                                                    onChange={(e) => setHospitalData({ ...hospitalData, hospitalPhone: e.target.value })}
                                                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">Address</label>
                                            <textarea
                                                value={hospitalData.address}
                                                onChange={(e) => setHospitalData({ ...hospitalData, address: e.target.value })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all resize-none"
                                                rows={2}
                                                required
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => setStep(1)} className="flex-1 py-3 bg-white/5 text-white rounded-xl">← Back</button>
                                            <button onClick={() => setStep(3)} className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white rounded-xl">Next →</button>
                                        </div>
                                    </div>
                                )}

                                {/* Hospital Step 3: License & Details */}
                                {step === 3 && (
                                    <div className="space-y-4">
                                        <p className="text-slate-400 text-sm mb-4">Step 3: License & specializations</p>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">License Number</label>
                                            <input
                                                type="text"
                                                value={hospitalData.licenseNumber}
                                                onChange={(e) => setHospitalData({ ...hospitalData, licenseNumber: e.target.value })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                placeholder="e.g., MH-HOS-2024-XXX"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">Specializations (comma separated)</label>
                                            <input
                                                type="text"
                                                value={hospitalData.specializations.join(', ')}
                                                onChange={(e) => setHospitalData({ ...hospitalData, specializations: e.target.value.split(',').map(s => s.trim()) })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                                                placeholder="Cardiology, Neurology, Emergency"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-slate-300 text-sm font-medium mb-1.5">Description</label>
                                            <textarea
                                                value={hospitalData.description}
                                                onChange={(e) => setHospitalData({ ...hospitalData, description: e.target.value })}
                                                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all resize-none"
                                                rows={3}
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => setStep(2)} className="flex-1 py-3 bg-white/5 text-white rounded-xl">← Back</button>
                                            <button onClick={() => setStep(4)} className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white rounded-xl">Next →</button>
                                        </div>
                                    </div>
                                )}

                                {/* Hospital Step 4: Bed Configuration */}
                                {step === 4 && (
                                    <form onSubmit={handleHospitalSubmit} className="space-y-4">
                                        <p className="text-slate-400 text-sm mb-4">Step 4: Bed configuration</p>
                                        <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                                            {hospitalData.beds.map((bed, idx) => (
                                                <div key={bed.type} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                                                    <span className="text-white font-medium w-24">{bed.type}</span>
                                                    <input
                                                        type="number"
                                                        placeholder="Total"
                                                        value={bed.totalCount || ''}
                                                        onChange={(e) => {
                                                            const beds = [...hospitalData.beds];
                                                            beds[idx].totalCount = parseInt(e.target.value) || 0;
                                                            beds[idx].availableCount = beds[idx].totalCount;
                                                            setHospitalData({ ...hospitalData, beds });
                                                        }}
                                                        className="w-20 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white text-center focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                                                        min="0"
                                                    />
                                                    <span className="text-slate-400 text-sm">beds</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-2 pt-2">
                                            <button type="button" onClick={() => setStep(3)} className="flex-1 py-3 bg-white/5 text-white rounded-xl">← Back</button>
                                            <motion.button
                                                type="submit"
                                                disabled={isLoading}
                                                whileHover={{ scale: 1.02 }}
                                                whileTap={{ scale: 0.98 }}
                                                className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-semibold rounded-xl shadow-lg disabled:opacity-50"
                                            >
                                                {isLoading ? 'Registering...' : 'Register Hospital'}
                                            </motion.button>
                                        </div>
                                    </form>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Login link */}
                    <p className="text-center mt-6 text-slate-400 text-sm">
                        Already have an account?{' '}
                        <Link to="/login" className="text-sky-400 hover:text-sky-300 font-medium transition-colors">
                            Sign In
                        </Link>
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
