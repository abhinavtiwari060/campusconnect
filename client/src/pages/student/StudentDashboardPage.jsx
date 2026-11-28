import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClassroomSummaryWidget } from '../../components/classrooms/ClassroomSummaryWidget.jsx';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  Card,
  CardContent,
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
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome, {user?.name || 'Student'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {user?.department ? `${user.department} · ` : ''}
            {user?.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadComplaints} loading={loading}>
            Refresh
          </Button>
          <Link
            to="/student/assistant"
            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            AI Assistant
          </Link>
          <Link
            to="/student/report"
            className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
          >
            Report Issue
          </Link>
        </div>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Unable to load complaints">
          <p>{error}</p>
          <div className="mt-2.5">
            <Button size="sm" variant="outline" onClick={loadComplaints}>
              Try Again
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Complaints"
              value={complaints.length}
              tone="orange"
            />
            <StatCard
              label="Pending"
              value={pendingCount}
              tone="amber"
            />
            <StatCard
              label="In Progress"
              value={inProgressCount}
              tone="orange"
            />
            <StatCard
              label="Resolved"
              value={resolvedCount}
              tone="emerald"
            />
          </div>

          {complaints.length === 0 ? (
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <EmptyState
                  title="No complaints yet"
                  description="Submit your first campus issue and track its progress here."
                  action={
                    <Link
                      to="/student/report"
                      className="inline-flex h-9 items-center rounded-lg bg-orange-500 px-4 text-xs font-medium text-white hover:bg-orange-600"
                    >
                      Report Issue
                    </Link>
                  }
                />
              </div>
              <ClassroomSummaryWidget portal="student" />
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle>Recent Complaints</CardTitle>
                  <Link
                    to="/student/complaints"
                    className="text-xs font-medium text-orange-600 hover:text-orange-700"
                  >
                    View all
                  </Link>
                </CardHeader>
                <CardContent className="divide-y divide-slate-100 p-0">
                  {complaints.slice(0, 5).map((complaint) => (
                    <Link
                      key={complaint._id || complaint.complaintId}
                      to={`/student/complaints/${complaint.complaintId}`}
                      className="flex flex-col justify-between gap-2 px-5 py-3 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400">
                            {complaint.complaintId}
                          </span>
                          <StatusBadge value={complaint.priority} />
                        </div>
                        <p className="truncate text-[13px] font-medium text-slate-900">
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

              <div className="space-y-4">
                <ClassroomSummaryWidget portal="student" />

                <Card>
                  <CardContent className="space-y-2.5 p-4">
                    <h2 className="text-[15px] font-semibold text-slate-900">
                      Campus Assistant
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-500">
                      Ask about campus hours, offices, or support contacts.
                    </p>
                    <Link
                      to="/student/assistant"
                      className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
                    >
                      Open Chat
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {complaints.slice(0, 4).map((item) => (
                      <div
                        key={`act-${item.complaintId}`}
                        className="border-l-2 border-orange-500 pl-3"
                      >
                        <p className="text-xs font-medium text-slate-900">
                          {item.complaintId} &middot; {item.status}
                        </p>
                        <p className="truncate text-xs text-slate-500">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatDateTime(item.updatedAt || item.createdAt)}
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
