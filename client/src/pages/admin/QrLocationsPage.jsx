import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Download, QrCode, RefreshCw } from 'lucide-react';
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
      setError('Clipboard copy failed in this browser.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              QR Location Codes
            </h1>
            <Badge variant="info">Optional Module</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Cryptographically signed campus QR posters that pre-fill verified location
            details when scanned.
          </p>
        </div>

        <Button variant="outline" onClick={loadLocations} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh Codes
        </Button>
      </div>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load QR codes">
          {error}
        </Alert>
      )}

      {!loading && !error && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((loc) => (
            <Card key={loc.code}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{loc.name}</CardTitle>
                  <Badge variant="neutral" className="font-mono text-[11px]">
                    {loc.code}
                  </Badge>
                </div>
                <CardDescription>
                  {loc.building} &middot; {loc.zone}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <img
                    src={loc.qrDataUrl}
                    alt={`QR code for ${loc.name}`}
                    className="h-44 w-44 rounded-lg bg-white p-1.5 shadow-2xs"
                  />
                </div>

                <p className="truncate rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
                  {loc.reportUrl}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopy(loc)}
                  >
                    {copiedCode === loc.code ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </Button>

                  <a
                    href={loc.qrDataUrl}
                    download={`campusconnect-${loc.code.toLowerCase()}.png`}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && locations.length > 0 && (
        <Alert variant="info" title="Tamper-Proof Location Verification">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Each QR URL carries an HMAC-signed token validated on the backend before
              accepting complaints.
            </span>
          </div>
        </Alert>
      )}
    </div>
  );
}
