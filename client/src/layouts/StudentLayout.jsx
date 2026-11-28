import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bot,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Menu,
  PackageSearch,
  PlusCircle,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/classrooms', label: 'Classrooms', icon: Building2 },
  { to: '/student/report', label: 'Report Issue', icon: PlusCircle },
  { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/student/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/student/lost-found', label: 'Lost & Found', icon: PackageSearch },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export function StudentLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <Link
          to="/"
          className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-4"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-xs font-semibold text-white">
            CC
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-900">
              CampusConnect
            </p>
            <p className="truncate text-[11px] text-slate-500">Student Portal</p>
          </div>
        </Link>

        <div className="px-2.5 py-3">
          <nav className="space-y-0.5" aria-label="Student navigation">
            {STUDENT_NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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

      <div className="space-y-2.5 border-t border-slate-200 p-3">
        <div className="px-1 text-xs">
          <p className="truncate font-medium text-slate-900">{user?.name || 'Student'}</p>
          <p className="truncate text-[11px] text-slate-500">
            {user?.department || user?.email || ''}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white lg:block">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-56 max-w-[80vw] border-r border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3 rounded-md p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-[13px] font-semibold text-slate-900">
                Student Workspace
              </span>
            </div>

            <Link
              to="/student/report"
              className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
            >
              Report Issue
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
