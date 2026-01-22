import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Customer pages
import CustomerHome from './pages/customer/Home';
import CustomerProfile from './pages/customer/Profile';
import HospitalDetail from './pages/customer/HospitalDetail';

// Hospital pages
import HospitalDashboard from './pages/hospital/Dashboard';
import BedManagement from './pages/hospital/BedManagement';
import HospitalReservations from './pages/hospital/Reservations';
import HospitalSOS from './pages/hospital/SOSAlerts';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import HospitalApprovals from './pages/admin/HospitalApprovals';
import UserManagement from './pages/admin/UserManagement';

// Protected route component
function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    switch (user.role) {
      case 'ADMIN':
        return <Navigate to="/admin" replace />;
      case 'HOSPITAL':
        return <Navigate to="/hospital" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}

// Public route (redirect if already logged in)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user) {
    switch (user.role) {
      case 'ADMIN':
        return <Navigate to="/admin" replace />;
      case 'HOSPITAL':
        return <Navigate to="/hospital" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Customer routes */}
      <Route path="/" element={<ProtectedRoute roles={['CUSTOMER']}><CustomerHome /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute roles={['CUSTOMER']}><CustomerProfile /></ProtectedRoute>} />
      <Route path="/hospital/:id" element={<ProtectedRoute roles={['CUSTOMER']}><HospitalDetail /></ProtectedRoute>} />

      {/* Hospital routes */}
      <Route path="/hospital" element={<ProtectedRoute roles={['HOSPITAL']}><HospitalDashboard /></ProtectedRoute>} />
      <Route path="/hospital/beds" element={<ProtectedRoute roles={['HOSPITAL']}><BedManagement /></ProtectedRoute>} />
      <Route path="/hospital/reservations" element={<ProtectedRoute roles={['HOSPITAL']}><HospitalReservations /></ProtectedRoute>} />
      <Route path="/hospital/sos" element={<ProtectedRoute roles={['HOSPITAL']}><HospitalSOS /></ProtectedRoute>} />

      {/* Admin routes */}
      <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/hospitals" element={<ProtectedRoute roles={['ADMIN']}><HospitalApprovals /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={['ADMIN']}><UserManagement /></ProtectedRoute>} />

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
