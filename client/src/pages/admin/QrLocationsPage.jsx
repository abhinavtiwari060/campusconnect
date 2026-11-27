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
import { extractApiError } from '../../services/api.js';
import { fetchQrLocations } from '../../services/qrService.js';

export function QrLocationsPage() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchQrLocations();
      setLocations(data.locations || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const handleCopy = async (loc) => {
    try {
      await navigator.clipboard.writeText(loc.reportUrl);
      setCopiedCode(loc.code);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      setError('Clipboard copy failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            QR Location Codes
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Signed QR posters that pre-fill campus location details when scanned.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={loadLocations} loading={loading}>
          Refresh
        </Button>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load QR codes">
          {error}
        </Alert>
      )}

      {!loading && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((loc) => (
            <Card key={loc.code}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{loc.name}</CardTitle>
                  <Badge variant="neutral" className="font-mono">
                    {loc.code}
                  </Badge>
                </div>
                <CardDescription>
                  {loc.building} &middot; {loc.zone}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <img
                    src={loc.qrDataUrl}
                    alt={`QR code for ${loc.name}`}
                    className="h-40 w-40 rounded bg-white p-1"
                  />
                </div>

                <p className="truncate rounded-md bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
                  {loc.reportUrl}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleCopy(loc)}>
                    {copiedCode === loc.code ? 'Copied' : 'Copy Link'}
                  </Button>

                  <a
                    href={loc.qrDataUrl}
                    download={`campusconnect-${loc.code.toLowerCase()}.png`}
                    className="inline-flex h-8 items-center justify-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white transition-colors hover:bg-orange-600"
                  >
                    Download
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
