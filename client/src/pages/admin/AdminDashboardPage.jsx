import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CategoryBarChart,
  DepartmentVolumeChart,
  MonthlyTrendChart,
  PerformanceMetricsRow,
  PriorityBarChart,
  StatusDistributionChart,
} from '../../components/admin/AnalyticsCharts.jsx';
import { ClassroomSummaryWidget } from '../../components/classrooms/ClassroomSummaryWidget.jsx';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { fetchAdminAnalytics } from '../../services/adminService.js';
import { extractApiError } from '../../services/api.js';
import { fetchAllComplaints } from '../../services/complaintService.js';

export function AdminDashboardPage() {
  const [complaints, setComplaints] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [complaintsRes, analyticsRes] = await Promise.all([
        fetchAllComplaints({ limit: 8, sortBy: 'createdAt', sortOrder: 'desc' }),
        fetchAdminAnalytics(),
      ]);
      setComplaints(complaintsRes.complaints || []);
      setAnalytics(analyticsRes.analytics || null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = analytics?.summary || {
    totalComplaints: 0,
    pending: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    critical: 0,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Operations Dashboard
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Overview of campus complaints, department queues, and resolution metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadDashboard} loading={loading}>
            Refresh
          </Button>
          <Link
            to="/admin/analytics"
            className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
          >
            Analytics
          </Link>
        </div>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Failed to load dashboard">
          <p>{error}</p>
          <div className="mt-2.5">
            <Button size="sm" variant="outline" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Total" value={summary.totalComplaints} tone="orange" />
            <StatCard label="Pending" value={summary.pending} tone="amber" />
            <StatCard label="Assigned" value={summary.assigned} tone="orange" />
            <StatCard label="In Progress" value={summary.inProgress} tone="orange" />
            <StatCard label="Resolved" value={summary.resolved} tone="emerald" />
            <StatCard label="Critical" value={summary.critical} tone="red" />
          </div>

          <PerformanceMetricsRow performance={analytics?.performance} />

          <ClassroomSummaryWidget portal="admin" />

          {summary.totalComplaints === 0 ? (
            <EmptyState
              title="No complaints logged yet"
              description="Analytics charts and the ticket queue will populate as students submit issues."
            />
          ) : (
            <>
              <div className="grid gap-5 lg:grid-cols-2">
                <CategoryBarChart data={analytics?.byCategory || []} />
                <PriorityBarChart data={analytics?.byPriority || []} />
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <MonthlyTrendChart data={analytics?.monthlyTrends || []} />
                </div>
                <StatusDistributionChart data={analytics?.byStatus || []} />
              </div>

              <DepartmentVolumeChart data={analytics?.byDepartment || []} />

              <Card className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle>Recent Complaints</CardTitle>
                  <Link
                    to="/admin/complaints"
                    className="text-xs font-medium text-orange-600 hover:text-orange-700"
                  >
                    Manage all
                  </Link>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-[13px]">
                    <thead className="border-y border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">ID &amp; Issue</th>
                        <th className="px-4 py-2.5">Reporter</th>
                        <th className="px-4 py-2.5">Department</th>
                        <th className="px-4 py-2.5">Priority</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {complaints.map((item) => (
                        <tr key={item._id || item.complaintId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-mono text-[11px] text-slate-400">
                              {item.complaintId}
                            </p>
                            <p className="font-medium text-slate-900">{item.title}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {item.userId?.name || 'Student'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {item.assignedDepartment}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={item.priority} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={item.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              to={`/admin/complaints/${item.complaintId}`}
                              className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-orange-300 hover:text-orange-600"
                            >
                              Inspect
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
