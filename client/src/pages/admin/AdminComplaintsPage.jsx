import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  RefreshCw,
  Search,
} from 'lucide-react';
import { PageStateSkeleton } from '../../components/common/PageStateSkeleton.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card, CardContent } from '../../components/ui/Card.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { extractApiError } from '../../services/api.js';
import { fetchAllComplaints } from '../../services/complaintService.js';
import {
  CAMPUS_DEPARTMENTS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../../utils/campusOptions.js';
import { formatDateTime } from '../../utils/formatters.js';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'createdAt:asc', label: 'Oldest First' },
  { value: 'updatedAt:desc', label: 'Recently Updated' },
  { value: 'priority:desc', label: 'Priority (Z–A)' },
  { value: 'status:asc', label: 'Status (A–Z)' },
];

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sortBy, sortOrder] = sortOption.split(':');
      const data = await fetchAllComplaints({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        priority: priorityFilter || undefined,
        department: departmentFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setComplaints(data.complaints || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [
    search,
    statusFilter,
    categoryFilter,
    priorityFilter,
    departmentFilter,
    sortOption,
    page,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadComplaints();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadComplaints]);

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
    setDepartmentFilter('');
    setSortOption('createdAt:desc');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            All Campus Complaints
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Server-side search, filtering, sorting, and pagination across all student
            tickets.
          </p>
        </div>

        <Button variant="outline" onClick={loadComplaints} loading={loading}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <div className="md:col-span-3 lg:col-span-2">
            <Input
              label="Search"
              placeholder="ID, title, location, or department..."
              icon={Search}
              value={search}
              onChange={handleFilterChange(setSearch)}
            />
          </div>
          <Select
            label="Category"
            placeholder="All Categories"
            options={COMPLAINT_CATEGORIES}
            value={categoryFilter}
            onChange={handleFilterChange(setCategoryFilter)}
          />
          <Select
            label="Status"
            placeholder="All Statuses"
            options={COMPLAINT_STATUSES}
            value={statusFilter}
            onChange={handleFilterChange(setStatusFilter)}
          />
          <Select
            label="Priority"
            placeholder="All Priorities"
            options={COMPLAINT_PRIORITIES}
            value={priorityFilter}
            onChange={handleFilterChange(setPriorityFilter)}
          />
          <Select
            label="Sort By"
            options={SORT_OPTIONS}
            value={sortOption}
            onChange={handleFilterChange(setSortOption)}
          />
          <div className="md:col-span-3 lg:col-span-2">
            <Select
              label="Assigned Department"
              placeholder="All Departments"
              options={CAMPUS_DEPARTMENTS}
              value={departmentFilter}
              onChange={handleFilterChange(setDepartmentFilter)}
            />
          </div>
        </CardContent>
      </Card>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load campus complaints">
          <p>{error}</p>
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={loadComplaints}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && complaints.length === 0 && (
        <EmptyState
          icon={ClipboardCheck}
          title="No complaints match your criteria"
          description="Try clearing active search or filter criteria to inspect all tickets."
          action={
            <Button variant="outline" onClick={resetFilters}>
              Reset Filters
            </Button>
          }
        />
      )}

      {!loading && !error && complaints.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Ticket</th>
                  <th className="px-6 py-3.5">Reporter &amp; Location</th>
                  <th className="px-6 py-3.5">Category &amp; Dept.</th>
                  <th className="px-6 py-3.5">Priority</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {complaints.map((item) => (
                  <tr key={item._id || item.complaintId} className="hover:bg-slate-50/80">
                    <td className="px-6 py-4">
                      <p className="font-mono text-xs text-slate-500">
                        {item.complaintId}
                      </p>
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">
                        {item.userId?.name || 'Student'}
                      </p>
                      <p className="mt-0.5 text-slate-500">{item.location}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{item.category}</p>
                      <p className="mt-0.5 text-slate-500">{item.assignedDepartment}</p>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge value={item.priority} />
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/admin/complaints/${item.complaintId}`}
                        className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5 text-xs text-slate-600">
            <span>
              Showing page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.totalItems} total
              tickets)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
