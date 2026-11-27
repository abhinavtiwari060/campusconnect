import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '../ui/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function ProtectedRoute({ allowedRoles }) {
  const { user, initializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner label="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath =
      user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { user, initializing, isAuthenticated } = useAuth();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner label="Loading CampusConnect AI..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const target = user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
