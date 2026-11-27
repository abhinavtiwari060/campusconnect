import { useCallback, useEffect, useState } from 'react';
import { Alert } from '../components/ui/Alert.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { extractApiError, fetchHealthStatus } from '../services/api.js';

export function SystemStatusPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDiagnostics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            System Status
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Live backend, database, AI, and storage health check.
          </p>
        </div>

        <Button size="sm" onClick={loadDiagnostics} loading={loading}>
          Run Check
        </Button>
      </div>

      {error && (
        <Alert variant="error" title="Health check failed">
          {error}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>API Health Payload</CardTitle>
              <CardDescription>GET /api/health</CardDescription>
            </div>
            {health && (
              <Badge variant={health.status === 'healthy' ? 'success' : 'warning'}>
                {health.status}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Spinner label="Fetching diagnostics..." />
          ) : health ? (
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
              {JSON.stringify(health, null, 2)}
            </pre>
          ) : (
            <p className="text-[13px] text-slate-500">
              No response received from the backend server.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
