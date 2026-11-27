import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardHref =
    user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-xs font-semibold text-white">
              CC
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              CampusConnect
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[13px] font-medium text-slate-600 md:flex">
            <a href="/#features" className="transition-colors hover:text-orange-600">
              Features
            </a>
            <a href="/#how-it-works" className="transition-colors hover:text-orange-600">
              How It Works
            </a>
            <Link to="/system" className="transition-colors hover:text-orange-600">
              Status
            </Link>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardHref}
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-orange-500 px-3.5 text-xs font-medium text-white transition-colors hover:bg-orange-600"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-orange-500 px-3.5 text-xs font-medium text-white transition-colors hover:bg-orange-600"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1.5 text-[13px] font-medium text-slate-700">
              <a
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-orange-50 hover:text-orange-600"
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-orange-50 hover:text-orange-600"
              >
                How It Works
              </a>
              <Link
                to="/system"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-orange-50 hover:text-orange-600"
              >
                Status
              </Link>
              {isAuthenticated ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to={dashboardHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 text-xs font-medium text-white"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-orange-500 text-xs font-medium text-white"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <span className="font-medium text-slate-700">CampusConnect AI</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/login" className="hover:text-orange-600">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-orange-600">
              Register
            </Link>
            <Link to="/system" className="hover:text-orange-600">
              System Status
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
