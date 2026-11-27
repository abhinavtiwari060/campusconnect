import { useCallback, useEffect, useState } from 'react';
import { Building2, RefreshCw } from 'lucide-react';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { fetchAdminAnalytics } from '../../services/adminService.js';
import { extractApiError } from '../../services/api.js';

export function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminAnalytics();
      setDepartments(data.analytics?.byDepartment || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Departments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live workload and ticket resolution counts by assigned department.
          </p>
        </div>

        <Button variant="outline" onClick={loadDepartments} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load department data">
          {error}
        </Alert>
      )}

      {!loading && !error && departments.length === 0 && (
        <EmptyState
          icon={Building2}
          title="No department assignments yet"
          description="Department workload cards appear automatically once complaints are logged."
        />
      )}

      {!loading && !error && departments.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => (
            <Card key={dept.department || 'Unassigned'}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <Badge variant={dept.active > 5 ? 'warning' : 'success'}>
                    {dept.active} Active
                  </Badge>
                </div>
                <CardTitle className="mt-3">
                  {dept.department || 'General Administration'}
                </CardTitle>
                <CardDescription>Total routed tickets: {dept.total}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Open / In Progress</span>
                  <span className="font-semibold text-slate-900">{dept.active}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span>Resolved</span>
                  <span className="font-semibold text-emerald-700">
                    {dept.resolved} tickets
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
