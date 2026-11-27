import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { extractApiError } from '../../services/api.js';
import { fetchMyComplaints } from '../../services/complaintService.js';
import { formatDateTime } from '../../utils/formatters.js';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyComplaints();
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.department ? `${user.department} · ` : ''}
            {user?.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={loadComplaints} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Link
            to="/student/assistant"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Bot className="h-4 w-4 text-blue-700" aria-hidden="true" />
            AI Assistant
          </Link>
          <Link
            to="/student/report"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Report Issue
          </Link>
        </div>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Unable to load your complaints">
          <p>{error}</p>
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={loadComplaints}>
              Try Again
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Complaints"
              value={complaints.length}
              subtitle="Submitted by your account"
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              label="Pending Review"
              value={pendingCount}
              subtitle="Awaiting department assignment"
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="In Progress"
              value={inProgressCount}
              subtitle="Actively being resolved"
              icon={Wrench}
              tone="blue"
            />
            <StatCard
              label="Resolved"
              value={resolvedCount}
              subtitle="Completed & closed"
              icon={CheckCircle2}
              tone="emerald"
            />
          </div>

          {complaints.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints reported yet"
              description="Submit your first campus issue with optional photo upload and track its status here in real time."
              action={
                <Link
                  to="/student/report"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Report Your First Issue
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Your Recent Complaints</CardTitle>
                    <CardDescription>
                      Click any ticket to view its status timeline and admin remarks.
                    </CardDescription>
                  </div>
                  <Link
                    to="/student/complaints"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CardHeader>
                <CardContent className="divide-y divide-slate-100 p-0">
                  {complaints.slice(0, 5).map((complaint) => (
                    <Link
                      key={complaint._id || complaint.complaintId}
                      to={`/student/complaints/${complaint.complaintId}`}
                      className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-medium text-slate-500">
                            {complaint.complaintId}
                          </span>
                          <StatusBadge value={complaint.priority} />
                        </div>
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {complaint.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {complaint.location} &middot; {complaint.assignedDepartment}
                        </p>
                      </div>
                      <StatusBadge
                        value={complaint.status}
                        className="self-start sm:self-center"
                      />
                    </Link>
                  ))}
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card className="border-slate-200 bg-slate-900 text-white">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                      <Bot className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-semibold">Need campus info fast?</h2>
                    <p className="text-xs leading-relaxed text-slate-300">
                      Ask the AI Campus Assistant about facility hours, support desks, or
                      reporting steps.
                    </p>
                    <Link
                      to="/student/assistant"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      Open AI Assistant
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest updates on your tickets</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {complaints.slice(0, 4).map((item) => (
                      <div
                        key={`act-${item.complaintId}`}
                        className="border-l-2 border-blue-600 pl-3"
                      >
                        <p className="text-xs font-semibold text-slate-900">
                          {item.complaintId} &middot; {item.status}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.title}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Updated {formatDateTime(item.updatedAt || item.createdAt)}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
