import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  PackageSearch,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge.jsx';
import { Card, CardContent } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Gemini AI Complaint Triage',
    description:
      'Analyze issue descriptions and uploaded photos to suggest urgency levels, categories, and the right campus department.',
  },
  {
    icon: ClipboardCheck,
    title: 'Real-Time Complaint Tracking',
    description:
      'Every issue moves through transparent milestones—Submitted, In Progress, and Resolved—with full audit history.',
  },
  {
    icon: Bot,
    title: 'Intelligent Campus Assistant',
    description:
      'Help students find library hours, IT support contacts, hostel rules, and escalation paths in seconds.',
  },
  {
    icon: BarChart3,
    title: 'Admin Operations Analytics',
    description:
      'Interactive department workload, priority distribution, and resolution trend visualizations for campus leadership.',
  },
  {
    icon: QrCode,
    title: 'QR Location Reporting',
    description:
      'Scan building or classroom QR codes to pre-fill exact campus location details before submitting an issue.',
  },
  {
    icon: PackageSearch,
    title: 'Campus Lost & Found',
    description:
      'Centralized reporting and claim verification for misplaced ID cards, electronics, and personal items.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Capture & Describe',
    description:
      'Students log an issue with location details and an optional photo directly from desktop or mobile.',
  },
  {
    step: '02',
    title: 'AI Analyzes & Routes',
    description:
      'Server-side Gemini AI (with rule-based fallback) suggests priority and routes the ticket to the right team.',
  },
  {
    step: '03',
    title: 'Track to Resolution',
    description:
      'Students follow live timeline updates and admin remarks while teams monitor SLA trends.',
  },
];

export function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath =
    user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">Smart Campus SaaS Platform</Badge>
              <Badge variant="neutral">AI-Assisted Complaint Routing</Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              One Platform. One Campus.{' '}
              <span className="text-blue-700">Smarter Problem Solving.</span>
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              CampusConnect AI unifies student issue reporting, Gemini-assisted triage,
              transparent status timelines, and campus information into a clean,
              role-based workspace for students and university administration.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
                >
                  Open Your Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
                  >
                    Create Student Account
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
                  >
                    Sign In
                  </Link>
                </>
              )}
              <Link
                to="/system"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                System Status
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-slate-200 bg-slate-900 text-white shadow-md">
              <CardContent className="space-y-5 p-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-blue-400">
                      Platform Snapshot
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-white">
                      Structured Campus Operations
                    </p>
                  </div>
                  <ShieldCheck className="h-6 w-6 text-blue-400" aria-hidden="true" />
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-800/60 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        AI Priority &amp; Department Routing
                      </span>
                      <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[11px] font-medium text-blue-300">
                        Server-Side
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Text + image analysis with automatic rule-based fallback.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-800/60 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        Role-Separated Portals
                      </span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Student &amp; Admin
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      JWT-protected workspaces with strict student data isolation.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-800/60 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        Free-Tier &amp; Privacy First
                      </span>
                      <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                        Configurable
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      API keys stay on the server; local storage swaps cleanly later.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Project Introduction & Features */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Why CampusConnect AI
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Replace fragmented emails and paper registers with one intelligent workflow
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            University campuses generate dozens of facility, IT, and hostel requests every
            day. CampusConnect AI gives students a clear voice and gives administrators
            actionable visibility without manual sorting overhead.
          </p>
        </div>

        <div id="features" className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="h-full">
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              From campus issue to verified resolution in three clear steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center gap-2.5">
                <Zap className="h-5 w-5 text-blue-700" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-900">For Students</h3>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {[
                  'Report campus issues in under 60 seconds with optional photo upload.',
                  'Track live progress stages and administrator comments without guesswork.',
                  'Get instant answers on campus timings, offices, and procedures.',
                  'Check and log misplaced items via the Lost & Found board.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-slate-900" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-900">
                  For University Administration
                </h3>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {[
                  'AI-assisted categorization and urgency flags reduce manual triage.',
                  'Centralized department queues with clear accountability and audit history.',
                  'Interactive Recharts analytics reveal recurring campus hotspots.',
                  'Role-based access ensures student registration stays separate from admin controls.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 rounded-2xl bg-slate-900 px-6 py-10 text-center text-white sm:px-10">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to resolve campus issues faster?
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Sign in with your university account or register as a student to start
            tracking campus requests.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? dashboardPath : '/login'}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Sign In'}
            </Link>
            {!isAuthenticated && (
              <Link
                to="/register"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
              >
                Student Sign Up
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
