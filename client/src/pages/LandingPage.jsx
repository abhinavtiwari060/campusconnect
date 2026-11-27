import { Link } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    title: 'AI Complaint Triage',
    description:
      'Analyze descriptions and photos to suggest category, priority, and target department.',
  },
  {
    title: 'Live Status Tracking',
    description:
      'Follow issues from submission to resolution with timestamped department remarks.',
  },
  {
    title: 'Campus Assistant',
    description:
      'Instant answers on campus offices, hours, and support contacts from verified records.',
  },
  {
    title: 'Operations Analytics',
    description:
      'Track resolution rates, priority distribution, and department workloads in real time.',
  },
  {
    title: 'QR Location Reporting',
    description:
      'Scan signed campus QR codes to pre-fill building and room details automatically.',
  },
  {
    title: 'Lost & Found Board',
    description:
      'Report misplaced items and connect securely without exposing personal contact info.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Submit Issue',
    description: 'Describe the problem, select a location, and optionally attach a photo.',
  },
  {
    step: '02',
    title: 'AI Triage & Routing',
    description: 'Server-side AI classifies urgency and routes the ticket to the right team.',
  },
  {
    step: '03',
    title: 'Track Resolution',
    description: 'Monitor live status updates and admin notes until the issue is closed.',
  },
];

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath =
    user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-block rounded-md border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700">
              Smart Campus Platform
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px] sm:leading-snug">
              Campus issue reporting and operations,{' '}
              <span className="text-orange-500">simplified.</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              Report campus issues, route tickets with AI assistance, and track
              resolutions in one unified workspace for students and administration.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex h-9 items-center rounded-lg bg-orange-500 px-4 text-[13px] font-medium text-white transition-colors hover:bg-orange-600"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex h-9 items-center rounded-lg bg-orange-500 px-4 text-[13px] font-medium text-white transition-colors hover:bg-orange-600"
                  >
                    Create Student Account
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-900">
                    Platform Overview
                  </span>
                  <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                    Live
                  </span>
                </div>
                <div className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
                    <span className="font-medium text-slate-800">AI Triage &amp; Routing</span>
                    <span className="text-xs text-slate-500">Text + Image</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
                    <span className="font-medium text-slate-800">Role-Based Portals</span>
                    <span className="text-xs text-slate-500">Student &amp; Admin</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
                    <span className="font-medium text-slate-800">Campus Directory Bot</span>
                    <span className="text-xs text-slate-500">Grounded Q&amp;A</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Core Capabilities
          </h2>
          <p className="mt-1 text-[13px] text-slate-500">
            Built to replace fragmented emails and paper logs with structured workflows.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description }) => (
            <Card key={title}>
              <CardContent className="space-y-1.5 p-4">
                <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
                <p className="text-[13px] leading-relaxed text-slate-600">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            How It Works
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <span className="inline-block rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-600">
                  {item.step}
                </span>
                <h3 className="mt-2.5 text-[15px] font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-[13px] text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Ready to get started?
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Sign in or create a student account to report and track campus issues.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={isAuthenticated ? dashboardPath : '/login'}
              className="inline-flex h-9 items-center rounded-lg bg-orange-500 px-4 text-[13px] font-medium text-white transition-colors hover:bg-orange-600"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Sign In'}
            </Link>
            {!isAuthenticated && (
              <Link
                to="/register"
                className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Sign Up
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
