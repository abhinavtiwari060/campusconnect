import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Settings &amp; Status
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Active administrator identity, AI config, and storage status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadHealth} loading={loading}>
            Refresh
          </Button>
          <Link
            to="/system"
            className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
          >
            System Diagnostics
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="error" title="Could not fetch server status">
          {error}
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Server Configuration</CardTitle>
            <CardDescription>Live diagnostics from GET /api/health</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0 text-[13px]">
            {loading ? (
              <div className="p-5">
                <Spinner label="Loading configuration..." />
              </div>
            ) : health ? (
              <>
                <div className="flex items-center justify-between px-5 py-3">
                  <span className="text-slate-500">Administrator</span>
                  <span className="font-medium text-slate-900">
                    {user?.name} ({user?.email})
                  </span>
                </div>
                <div className="flex items-center justify-between px-5 py-3">
                  <span className="text-slate-500">Database</span>
                  <Badge
                    variant={
                      health.database?.state === 'connected' ? 'success' : 'warning'
                    }
                  >
                    {health.database?.state}
                  </Badge>
                </div>
                <div className="flex items-center justify-between px-5 py-3">
                  <span className="text-slate-500">Gemini Model</span>
                  <Badge variant={health.ai?.configured ? 'info' : 'warning'}>
                    {health.ai?.model} (
                    {health.ai?.configured ? 'Key Set' : 'Fallback Active'})
                  </Badge>
                </div>
                <div className="flex items-center justify-between px-5 py-3">
                  <span className="text-slate-500">Storage</span>
                  <span className="font-medium capitalize text-slate-900">
                    {health.storage?.provider} (Max {health.storage?.maxFileSizeMb} MB)
                  </span>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Policy Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-slate-600">
            <p>
              <strong className="text-slate-800">Gemini Model:</strong> Configured via
              server environment variables with automatic rule-based fallback.
            </p>
            <p>
              <strong className="text-slate-800">Storage:</strong> Local disk uploads are
              ephemeral on free-tier cloud hosts across restarts.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
