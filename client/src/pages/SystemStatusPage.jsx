import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            System Diagnostics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live verification of backend API, MongoDB Atlas, AI config, and local storage.
          </p>
        </div>

        <Button onClick={loadDiagnostics} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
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
              <CardTitle>GET /api/health Payload</CardTitle>
              <CardDescription>
                Real-time server diagnostics without exposing sensitive environment secrets.
              </CardDescription>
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
            <Spinner label="Fetching live diagnostics..." />
          ) : health ? (
            <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
              {JSON.stringify(health, null, 2)}
            </pre>
          ) : (
            <p className="text-sm text-slate-500">
              No response received from the backend server.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
