import { useCallback, useEffect, useState } from 'react';
import { Flag, PackageSearch, RefreshCw, Trash2 } from 'lucide-react';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { extractApiError } from '../../services/api.js';
import {
  fetchLostFoundItems,
  removeLostFoundItem,
} from '../../services/lostFoundService.js';
import { formatDateTime } from '../../utils/formatters.js';

export function LostFoundModerationPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchLostFoundItems({ includeRemoved: 'true' });
      setItems(res.items || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleRemove = async (id) => {
    setNotice('');
    setError('');
    try {
      const res = await removeLostFoundItem(
        id,
        'Removed by administrator moderation review.'
      );
      setItems((prev) => prev.map((it) => (it._id === id ? res.item : it)));
      setNotice('Listing removed from student visibility.');
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Lost &amp; Found Moderation
            </h1>
            <Badge variant="info">Optional Module</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Review flagged listings and remove inappropriate posts from student view.
          </p>
        </div>

        <Button variant="outline" onClick={loadItems} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {notice && (
        <Alert variant="success" title="Moderation Action Completed">
          {notice}
        </Alert>
      )}
      {error && (
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      )}

      {loading && <PageStateSkeleton />}

      {!loading && items.length === 0 && (
        <EmptyState
          icon={PackageSearch}
          title="No Lost & Found listings yet"
          description="Student lost and found postings will appear here for moderation."
        />
      )}

      {!loading && items.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Item</th>
                  <th className="px-6 py-3.5">Location &amp; Reporter</th>
                  <th className="px-6 py-3.5">Flags</th>
                  <th className="px-6 py-3.5">Moderation</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Badge variant={item.itemType === 'Found' ? 'success' : 'warning'}>
                          {item.itemType}
                        </Badge>
                        <span className="font-semibold text-slate-900">
                          {item.itemName}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {item.description}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{item.location}</p>
                      <p className="mt-0.5 text-slate-500">
                        {item.reporterDisplayName} &middot; {formatDateTime(item.createdAt)}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      {item.flagCount > 0 ? (
                        <Badge variant="danger">
                          <Flag className="h-3 w-3" aria-hidden="true" />
                          {item.flagCount} flag(s)
                        </Badge>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={item.moderationStatus === 'Removed' ? 'danger' : 'success'}
                      >
                        {item.moderationStatus || 'Active'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {item.moderationStatus !== 'Removed' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleRemove(item._id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">Removed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
