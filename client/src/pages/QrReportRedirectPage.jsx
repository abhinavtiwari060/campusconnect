import { Navigate, useSearchParams } from 'react-router-dom';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * QR scan entry point (/report?loc=<signedToken>).
 * Redirects authenticated students to /student/report?loc=... or preserves ?loc= across login.
 */
export function QrReportRedirectPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user, initializing } = useAuth();
  const locToken = searchParams.get('loc') || '';
  const query = locToken ? `?loc=${encodeURIComponent(locToken)}` : '';

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner label="Opening campus report form..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{
          from: {
            pathname: '/student/report',
            search: query,
          },
        }}
        replace
      />
    );
  }

  if (user?.role === 'admin') {
    return <Navigate to="/admin/qr-codes" replace />;
  }

  return <Navigate to={`/student/report${query}`} replace />;
}
