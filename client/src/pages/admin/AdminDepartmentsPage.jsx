import { useCallback, useEffect, useState } from 'react';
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Departments
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Active workload and resolution counts by department.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={loadDepartments} loading={loading}>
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
          title="No department assignments yet"
          description="Department cards appear once complaints are logged."
        />
      )}

      {!loading && !error && departments.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => (
            <Card key={dept.department || 'Unassigned'}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{dept.department || 'General Administration'}</CardTitle>
                  <Badge variant={dept.active > 5 ? 'warning' : 'success'}>
                    {dept.active} Active
                  </Badge>
                </div>
                <CardDescription>Total routed: {dept.total}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Open / In Progress</span>
                  <span className="font-medium text-slate-900">{dept.active}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <span>Resolved</span>
                  <span className="font-medium text-emerald-700">{dept.resolved}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
