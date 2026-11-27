import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, LayoutGrid, List, RefreshCw, Search } from 'lucide-react';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card, CardContent } from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { extractApiError } from '../../services/api.js';
import { fetchMyComplaints } from '../../services/complaintService.js';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../utils/campusOptions.js';
import { formatDateTime } from '../../utils/formatters.js';

export function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [layoutMode, setLayoutMode] = useState('table');

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyComplaints();
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.complaintId.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesCategory = !categoryFilter || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [complaints, search, statusFilter, categoryFilter]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Complaints
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, and track status updates across your submitted tickets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadComplaints} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                layoutMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('cards')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                layoutMode === 'cards'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Cards
            </button>
          </div>

          <Link
            to="/student/report"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-medium text-white shadow-xs hover:bg-blue-800"
          >
            New Report
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              placeholder="Search by complaint ID, title, or location..."
              icon={Search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            placeholder="All Statuses"
            options={COMPLAINT_STATUSES}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
          <Select
            placeholder="All Categories"
            options={COMPLAINT_CATEGORIES}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          />
        </CardContent>
      </Card>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not retrieve your complaints">
          <p>{error}</p>
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={loadComplaints}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && filteredComplaints.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={
            complaints.length === 0
              ? 'You have not submitted any complaints yet'
              : 'No matching complaints found'
          }
          description={
            complaints.length === 0
              ? 'Report a campus problem to receive a tracking ID and live updates.'
              : 'Try clearing your search or status/category filters.'
          }
          action={
            complaints.length === 0 ? (
              <Link
                to="/student/report"
                className="inline-flex h-10 items-center rounded-xl bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
              >
                Report Issue
              </Link>
            ) : (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            )
          }
        />
      )}

      {!loading && !error && filteredComplaints.length > 0 && (
        <>
          {layoutMode === 'table' ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Ticket</th>
                      <th className="px-6 py-3.5">Location &amp; Category</th>
                      <th className="px-6 py-3.5">Department</th>
                      <th className="px-6 py-3.5">Priority</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredComplaints.map((item) => (
                      <tr key={item._id || item.complaintId} className="hover:bg-slate-50/80">
                        <td className="px-6 py-4">
                          <p className="font-mono text-xs text-slate-500">
                            {item.complaintId}
                          </p>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formatDateTime(item.createdAt)}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          <p className="font-medium text-slate-800">{item.location}</p>
                          <p className="mt-0.5 text-slate-500">{item.category}</p>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {item.assignedDepartment}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge value={item.priority} />
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge value={item.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/student/complaints/${item.complaintId}`}
                            className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredComplaints.map((item) => (
                <Card key={item._id || item.complaintId}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-slate-500">
                        {item.complaintId}
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={item.priority} />
                        <StatusBadge value={item.status} />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>{item.location}</span>
                      <Link
                        to={`/student/complaints/${item.complaintId}`}
                        className="font-semibold text-blue-700 hover:text-blue-800"
                      >
                        Track Status &rarr;
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
