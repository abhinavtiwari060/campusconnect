import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardCheck,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  PackageSearch,
  QrCode,
  Settings,
  X,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardCheck },
  { to: '/admin/departments', label: 'Departments', icon: Network },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/campus-info', label: 'Campus Information', icon: Info },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const OPTIONAL_ADMIN_NAV = [
  { to: '/admin/qr-codes', label: 'QR Location Codes', icon: QrCode },
  { to: '/admin/lost-found', label: 'Lost & Found Mod', icon: PackageSearch },
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <Link
          to="/"
          className="flex items-center gap-3 border-b border-slate-800 px-5 py-5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">CampusConnect AI</p>
            <p className="truncate text-[11px] text-slate-400">Admin Console</p>
          </div>
        </Link>

        <div className="px-3 py-4 space-y-5">
          <div>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Administration
            </p>
            <nav className="space-y-1" aria-label="Admin navigation">
              {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600/20 text-white ring-1 ring-inset ring-blue-500/40'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Smart Extensions
            </p>
            <nav className="space-y-1" aria-label="Admin extensions navigation">
              {OPTIONAL_ADMIN_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600/20 text-white ring-1 ring-inset ring-blue-500/40'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-800 p-4">
        <div className="rounded-xl bg-slate-800/70 p-3 text-xs">
          <p className="truncate font-semibold text-white">
            {user?.name || 'Administrator'}
          </p>
          <p className="truncate text-slate-400">
            {user?.department || user?.email || 'Campus Operations'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 bg-slate-950 lg:block">{sidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-slate-950 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close admin sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open admin sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Administration Console
                </p>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Campus Operations, Department Routing &amp; Analytics
                </p>
              </div>
            </div>

            <Badge variant="neutral">Administrator</Badge>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
