import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, RefreshCw, ShieldCheck } from 'lucide-react';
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
import { Spinner } from '../../components/ui/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { extractApiError, fetchHealthStatus } from '../../services/api.js';

export function AdminSettingsPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Settings &amp; Runtime Status
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect active administrator identity, AI configuration, and storage policy.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={loadHealth} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh Status
          </Button>
          <Link
            to="/system"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Activity className="h-4 w-4" aria-hidden="true" />
            Full Diagnostics
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="error" title="Could not fetch server status">
          {error}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active Server Configuration</CardTitle>
            <CardDescription>
              Live diagnostics reported by GET /api/health (secrets never exposed)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <Spinner label="Loading server configuration..." />
            ) : health ? (
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span>Signed-in Administrator</span>
                  <span className="font-semibold text-slate-900">
                    {user?.name} ({user?.email})
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span>Database Status</span>
                  <Badge
                    variant={
                      health.database?.state === 'connected' ? 'success' : 'warning'
                    }
                  >
                    {health.database?.state}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span>Configured Gemini Model</span>
                  <Badge variant={health.ai?.configured ? 'info' : 'warning'}>
                    {health.ai?.model} (
                    {health.ai?.configured ? 'Key Set' : 'Fallback Active'})
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Storage Provider</span>
                  <span className="font-semibold capitalize text-slate-900">
                    {health.storage?.provider} (Max {health.storage?.maxFileSizeMb} MB)
                  </span>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <CardTitle>AI &amp; Storage Policy</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-slate-600">
            <p>
              <strong>Gemini Model:</strong> Configured exclusively through server
              environment variables (<code>GEMINI_MODEL</code>) to stay within free-tier
              quotas.
            </p>
            <p>
              <strong>Fallback Guarantee:</strong> Rule-based classification activates
              automatically when Gemini is unavailable or quota-limited.
            </p>
            <p>
              <strong>Cloud Storage Notice:</strong> Local disk uploads are ephemeral on
              free cloud platforms (e.g. Render) when containers restart.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
