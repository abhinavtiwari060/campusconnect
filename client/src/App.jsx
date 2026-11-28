import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  GuestOnlyRoute,
  ProtectedRoute,
} from './components/auth/ProtectedRoute.jsx';
import { Spinner } from './components/ui/Spinner.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { StudentLayout } from './layouts/StudentLayout.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { QrReportRedirectPage } from './pages/QrReportRedirectPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const SystemStatusPage = lazy(() =>
  import('./pages/SystemStatusPage.jsx').then((m) => ({ default: m.SystemStatusPage }))
);
const ComplaintDetailsPage = lazy(() =>
  import('./pages/ComplaintDetailsPage.jsx').then((m) => ({
    default: m.ComplaintDetailsPage,
  }))
);

const StudentDashboardPage = lazy(() =>
  import('./pages/student/StudentDashboardPage.jsx').then((m) => ({
    default: m.StudentDashboardPage,
  }))
);
const ReportIssuePage = lazy(() =>
  import('./pages/student/ReportIssuePage.jsx').then((m) => ({
    default: m.ReportIssuePage,
  }))
);
const MyComplaintsPage = lazy(() =>
  import('./pages/student/MyComplaintsPage.jsx').then((m) => ({
    default: m.MyComplaintsPage,
  }))
);
const AiAssistantPage = lazy(() =>
  import('./pages/student/AiAssistantPage.jsx').then((m) => ({
    default: m.AiAssistantPage,
  }))
);
const LostAndFoundPage = lazy(() =>
  import('./pages/student/LostAndFoundPage.jsx').then((m) => ({
    default: m.LostAndFoundPage,
  }))
);
const ProfilePage = lazy(() =>
  import('./pages/student/ProfilePage.jsx').then((m) => ({
    default: m.ProfilePage,
  }))
);
const ClassroomAvailabilityPage = lazy(() =>
  import('./pages/ClassroomAvailabilityPage.jsx').then((m) => ({
    default: m.ClassroomAvailabilityPage,
  }))
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage.jsx').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminComplaintsPage = lazy(() =>
  import('./pages/admin/AdminComplaintsPage.jsx').then((m) => ({
    default: m.AdminComplaintsPage,
  }))
);
const AdminDepartmentsPage = lazy(() =>
  import('./pages/admin/AdminDepartmentsPage.jsx').then((m) => ({
    default: m.AdminDepartmentsPage,
  }))
);
const AdminAnalyticsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsPage.jsx').then((m) => ({
    default: m.AdminAnalyticsPage,
  }))
);
const CampusInformationPage = lazy(() =>
  import('./pages/admin/CampusInformationPage.jsx').then((m) => ({
    default: m.CampusInformationPage,
  }))
);
const QrLocationsPage = lazy(() =>
  import('./pages/admin/QrLocationsPage.jsx').then((m) => ({
    default: m.QrLocationsPage,
  }))
);
const LostFoundModerationPage = lazy(() =>
  import('./pages/admin/LostFoundModerationPage.jsx').then((m) => ({
    default: m.LostFoundModerationPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage.jsx').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner label="Loading page..." />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Public Pages */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/system" element={<SystemStatusPage />} />
              <Route element={<GuestOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
            </Route>

            {/* QR Scan Deep-Link */}
            <Route path="/report" element={<QrReportRedirectPage />} />

            {/* Student Protected Portal */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<StudentLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboardPage />} />
                <Route path="report" element={<ReportIssuePage />} />
                <Route path="complaints" element={<MyComplaintsPage />} />
                <Route
                  path="complaints/:id"
                  element={<ComplaintDetailsPage portal="student" />}
                />
                <Route path="assistant" element={<AiAssistantPage />} />
                <Route
                  path="classrooms"
                  element={<ClassroomAvailabilityPage isAdmin={false} />}
                />
                <Route path="lost-found" element={<LostAndFoundPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Admin Protected Console */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="complaints" element={<AdminComplaintsPage />} />
                <Route
                  path="complaints/:id"
                  element={<ComplaintDetailsPage portal="admin" />}
                />
                <Route path="departments" element={<AdminDepartmentsPage />} />
                <Route path="analytics" element={<AdminAnalyticsPage />} />
                <Route path="campus-info" element={<CampusInformationPage />} />
                <Route
                  path="classrooms"
                  element={<ClassroomAvailabilityPage isAdmin />}
                />
                <Route path="qr-codes" element={<QrLocationsPage />} />
                <Route path="lost-found" element={<LostFoundModerationPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
