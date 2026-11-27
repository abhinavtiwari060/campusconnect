import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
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
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { fetchAdminAnalytics } from '../../services/adminService.js';
import { extractApiError } from '../../services/api.js';

export function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminAnalytics();
      setAnalytics(data.analytics || null);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time MongoDB aggregations across categories, priorities, departments, and
            resolution performance.
          </p>
        </div>

        <Button variant="outline" onClick={loadAnalytics} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load analytics">
          <p>{error}</p>
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={loadAnalytics}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && (!analytics || analytics.summary?.totalComplaints === 0) && (
        <EmptyState
          title="No analytics data available yet"
          description="Submit campus complaints to populate live category, priority, department, status, and monthly trend charts."
        />
      )}

      {!loading && !error && analytics?.summary?.totalComplaints > 0 && (
        <>
          <PerformanceMetricsRow performance={analytics.performance} />

          <div className="grid gap-6 lg:grid-cols-2">
            <CategoryBarChart data={analytics.byCategory || []} />
            <PriorityBarChart data={analytics.byPriority || []} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MonthlyTrendChart data={analytics.monthlyTrends || []} />
            </div>
            <StatusDistributionChart data={analytics.byStatus || []} />
          </div>

          <DepartmentVolumeChart data={analytics.byDepartment || []} />
        </>
      )}
    </div>
  );
}
