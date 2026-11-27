import { useCallback, useEffect, useState } from 'react';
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
      setNotice('Listing removed.');
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Lost &amp; Found Moderation
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Review flagged listings and remove inappropriate posts.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={loadItems} loading={loading}>
          Refresh
        </Button>
      </div>

      {notice && (
        <Alert variant="success" title="Updated">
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
          title="No listings yet"
          description="Student Lost & Found posts will appear here."
        />
      )}

      {!loading && items.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-4 py-2.5">Location &amp; Reporter</th>
                  <th className="px-4 py-2.5">Flags</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={item.itemType === 'Found' ? 'success' : 'warning'}>
                          {item.itemType}
                        </Badge>
                        <span className="font-medium text-slate-900">
                          {item.itemName}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {item.description}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{item.location}</p>
                      <p className="text-slate-500">
                        {item.reporterDisplayName} &middot; {formatDateTime(item.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {item.flagCount > 0 ? (
                        <Badge variant="danger">{item.flagCount} flag(s)</Badge>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={item.moderationStatus === 'Removed' ? 'danger' : 'success'}
                      >
                        {item.moderationStatus || 'Active'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.moderationStatus !== 'Removed' ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleRemove(item._id)}
                        >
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
