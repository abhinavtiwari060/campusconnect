import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RefreshCw,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  CategoryBarChart,
  DepartmentVolumeChart,
  MonthlyTrendChart,
  PerformanceMetricsRow,
  PriorityBarChart,
  StatusDistributionChart,
} from '../../components/admin/AnalyticsCharts.jsx';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live MongoDB statistics, Recharts visualizations, and complaint operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={loadDashboard} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Link
            to="/admin/analytics"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white shadow-xs hover:bg-slate-800"
          >
            Full Analytics
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Failed to load admin dashboard">
          <p>{error}</p>
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && (
        <>
          {/* 6 Requested Dashboard Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Total"
              value={summary.totalComplaints}
              icon={ClipboardCheck}
              tone="navy"
            />
            <StatCard
              label="Pending"
              value={summary.pending}
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label="Assigned"
              value={summary.assigned}
              icon={UserCheck}
              tone="blue"
            />
            <StatCard
              label="In Progress"
              value={summary.inProgress}
              icon={Wrench}
              tone="blue"
            />
            <StatCard
              label="Resolved"
              value={summary.resolved}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label="Critical"
              value={summary.critical}
              icon={AlertOctagon}
              tone="red"
            />
          </div>

          {/* Performance Metrics */}
          <PerformanceMetricsRow performance={analytics?.performance} />

          {summary.totalComplaints === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No campus complaints logged yet"
              description="Once students submit issues, all 5 analytics charts and the management queue will populate from MongoDB."
            />
          ) : (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <CategoryBarChart data={analytics?.byCategory || []} />
                <PriorityBarChart data={analytics?.byPriority || []} />
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <MonthlyTrendChart data={analytics?.monthlyTrends || []} />
                </div>
                <StatusDistributionChart data={analytics?.byStatus || []} />
              </div>

              <DepartmentVolumeChart data={analytics?.byDepartment || []} />

              <Card className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>Recent Campus Complaints</CardTitle>
                    <CardDescription>
                      Click Inspect to assign department, update priority/status, or add
                      remarks.
                    </CardDescription>
                  </div>
                  <Link
                    to="/admin/complaints"
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Manage all &rarr;
                  </Link>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3">ID &amp; Issue</th>
                        <th className="px-6 py-3">Reporter</th>
                        <th className="px-6 py-3">Department</th>
                        <th className="px-6 py-3">Priority</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {complaints.map((item) => (
                        <tr key={item._id || item.complaintId} className="hover:bg-slate-50/80">
                          <td className="px-6 py-3.5">
                            <p className="font-mono text-xs text-slate-500">
                              {item.complaintId}
                            </p>
                            <p className="font-medium text-slate-900">{item.title}</p>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600">
                            {item.userId?.name || 'Student'}
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600">
                            {item.assignedDepartment}
                          </td>
                          <td className="px-6 py-3.5">
                            <StatusBadge value={item.priority} />
                          </td>
                          <td className="px-6 py-3.5">
                            <StatusBadge value={item.status} />
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <Link
                              to={`/admin/complaints/${item.complaintId}`}
                              className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
