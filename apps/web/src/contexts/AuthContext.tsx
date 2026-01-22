import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '../config/api';

interface User {
    id: string;
    email: string;
    role: 'CUSTOMER' | 'HOSPITAL' | 'ADMIN';
    name: string;
    phone?: string;
}

interface Hospital {
    id: string;
    name: string;
    status: 'pending' | 'approved' | 'rejected';
}

interface AuthContextType {
    user: User | null;
    hospital: Hospital | null;
    token: string | null;
    socket: Socket | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    registerCustomer: (data: { email: string; password: string; name: string; phone?: string }) => Promise<void>;
    registerHospital: (data: any) => Promise<void>;
    logout: () => void;
    updateProfile: (data: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [hospital, setHospital] = useState<Hospital | null>(null);
    const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize socket connection
    useEffect(() => {
        if (token) {
            const newSocket = io(API_URL, {
                auth: { token }
            });

            newSocket.on('connect', () => {
                console.log('🔌 Socket connected');
                // Join user-specific room for notifications
                if (user) {
                    newSocket.emit('joinRoom', `user:${user.id}`);
                    if (hospital) {
                        newSocket.emit('joinRoom', `hospital:${hospital.id}`);
                    }
                }
            });

            setSocket(newSocket);

            return () => {
                newSocket.disconnect();
            };
        }
    }, [token, user, hospital]);

    // Load user profile on mount if token exists
    useEffect(() => {
        const loadProfile = async () => {
            if (token) {
                try {
                    const res = await fetch(`${API_URL}/api/auth/profile`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setUser(data);
                        if (data.hospital) {
                            setHospital(data.hospital);
                        }
                    } else {
                        // Token invalid, clear it
                        localStorage.removeItem('token');
                        setToken(null);
                    }
                } catch (error) {
                    console.error('Failed to load profile:', error);
                }
            }
            setIsLoading(false);
        };

        loadProfile();
    }, [token]);

    const login = async (email: string, password: string) => {
        const res = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Login failed');
        }

        const data = await res.json();
        setUser(data.user);
        setToken(data.accessToken);
        setHospital(data.hospital);
        localStorage.setItem('token', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
    };

    const registerCustomer = async (data: { email: string; password: string; name: string; phone?: string }) => {
        const res = await fetch(`${API_URL}/api/auth/register/customer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Registration failed');
        }

        const result = await res.json();
        setUser(result.user);
        setToken(result.accessToken);
        localStorage.setItem('token', result.accessToken);
        localStorage.setItem('refreshToken', result.refreshToken);
    };

    const registerHospital = async (data: any) => {
        const res = await fetch(`${API_URL}/api/auth/register/hospital`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Registration failed');
        }

        const result = await res.json();
        setUser(result.user);
        setToken(result.accessToken);
        setHospital(result.hospital);
        localStorage.setItem('token', result.accessToken);
        localStorage.setItem('refreshToken', result.refreshToken);
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        setHospital(null);
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        socket?.disconnect();
        setSocket(null);
    };

    const updateProfile = async (data: any) => {
        const res = await fetch(`${API_URL}/api/auth/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Update failed');
        }

        const updated = await res.json();
        setUser(updated);
    };

    return (
        <AuthContext.Provider value={{
            user,
            hospital,
            token,
            socket,
            isLoading,
            login,
            registerCustomer,
            registerHospital,
            logout,
            updateProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}
