import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageStateSkeleton } from '../components/common/PageStateSkeleton.jsx';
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
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Select } from '../components/ui/Select.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { extractApiError, resolveUploadUrl } from '../services/api.js';
import {
  fetchComplaintById,
  updateComplaintStatus,
} from '../services/complaintService.js';
import {
  CAMPUS_DEPARTMENTS,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/campusOptions.js';
import { formatDateTime } from '../utils/formatters.js';

export function ComplaintDetailsPage({ portal = 'student' }) {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = portal === 'admin' || user?.role === 'admin';
  const backHref = isAdmin ? '/admin/complaints' : '/student/complaints';

  const [complaint, setComplaint] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [adminForm, setAdminForm] = useState({
    status: 'Pending',
    assignedDepartment: '',
    priority: 'Medium',
    comment: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchComplaintById(id);
      setComplaint(data.complaint);
      setUpdates(data.updates || []);
      setAdminForm({
        status: data.complaint.status,
        assignedDepartment: data.complaint.assignedDepartment || '',
        priority: data.complaint.priority || 'Medium',
        comment: '',
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleAdminUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');

    try {
      const data = await updateComplaintStatus(complaint.complaintId, {
        status: adminForm.status,
        assignedDepartment: adminForm.assignedDepartment,
        priority: adminForm.priority,
        comment: adminForm.comment.trim(),
      });

      setComplaint((prev) => ({
        ...prev,
        ...data.complaint,
        userId: prev?.userId || data.complaint.userId,
      }));
      if (data.update) {
        setUpdates((prev) => [...prev, data.update]);
      }
      setAdminForm((prev) => ({ ...prev, comment: '' }));
      setSaveSuccess('Status and history updated.');
    } catch (err) {
      setSaveError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Link
          to={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to complaints
        </Link>
        <PageStateSkeleton />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="space-y-5">
        <Link
          to={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to complaints
        </Link>
        {error ? (
          <Alert variant="error" title="Could not load complaint">
            <p>{error}</p>
            <div className="mt-2.5">
              <Button size="sm" variant="outline" onClick={loadDetails}>
                Retry
              </Button>
            </div>
          </Alert>
        ) : (
          <EmptyState
            title="Complaint not found"
            description={`No ticket matched "${id}".`}
            action={
              <Link
                to={backHref}
                className="inline-flex h-8 items-center rounded-lg bg-orange-500 px-3 text-xs font-medium text-white hover:bg-orange-600"
              >
                Return to List
              </Link>
            }
          />
        )}
      </div>
    );
  }

  const resolvedImageUrl = resolveUploadUrl(complaint.imageUrl);
  const reporterName = complaint.userId?.name || 'Student';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to {isAdmin ? 'Complaints' : 'My Complaints'}
        </Link>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadDetails}>
            Refresh
          </Button>
          <StatusBadge value={complaint.priority} />
          <StatusBadge value={complaint.status} />
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" className="font-mono">
              {complaint.complaintId}
            </Badge>
            <Badge variant="info">{complaint.category}</Badge>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {complaint.title}
          </h1>
          <p className="text-[13px] leading-relaxed text-slate-600">
            {complaint.description}
          </p>

          <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>Location: {complaint.location}</span>
            <span>
              Reporter: {reporterName} &middot; {complaint.assignedDepartment}
            </span>
            <span>Logged: {formatDateTime(complaint.createdAt)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {resolvedImageUrl && (
            <Card>
              <CardHeader>
                <CardTitle>Attached Photograph</CardTitle>
              </CardHeader>
              <CardContent>
                <img
                  src={resolvedImageUrl}
                  alt={complaint.title}
                  className="max-h-80 w-full rounded-lg border border-slate-200 object-cover"
                />
              </CardContent>
            </Card>
          )}

          {complaint.aiAnalysis?.summary && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>AI Triage Summary</CardTitle>
                  <Badge
                    variant={
                      complaint.aiAnalysis.source === 'gemini' ? 'info' : 'warning'
                    }
                  >
                    {complaint.aiAnalysis.analysisLabel ||
                      (complaint.aiAnalysis.source === 'gemini'
                        ? 'Gemini AI'
                        : 'Rule-Based')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-[13px] text-slate-600">
                <p>{complaint.aiAnalysis.summary}</p>
                {complaint.aiAnalysis.recommendedAction && (
                  <p className="text-xs text-slate-700">
                    <strong>Recommended Action:</strong>{' '}
                    {complaint.aiAnalysis.recommendedAction}
                  </p>
                )}
                {complaint.aiAnalysis.reason && (
                  <p className="text-xs text-slate-500">
                    <strong>Reason:</strong> {complaint.aiAnalysis.reason}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Update Status &amp; Routing</CardTitle>
                <CardDescription>
                  Changes and remarks are visible to the reporting student.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {saveSuccess && (
                  <Alert variant="success" title="Saved">
                    {saveSuccess}
                  </Alert>
                )}
                {saveError && (
                  <Alert variant="error" title="Update failed">
                    {saveError}
                  </Alert>
                )}

                <form onSubmit={handleAdminUpdate} className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select
                      label="Status"
                      name="status"
                      options={COMPLAINT_STATUSES}
                      value={adminForm.status}
                      onChange={(e) => {
                        setAdminForm((prev) => ({ ...prev, status: e.target.value }));
                        setSaveSuccess('');
                      }}
                    />
                    <Select
                      label="Department"
                      name="assignedDepartment"
                      options={CAMPUS_DEPARTMENTS}
                      value={adminForm.assignedDepartment}
                      onChange={(e) => {
                        setAdminForm((prev) => ({
                          ...prev,
                          assignedDepartment: e.target.value,
                        }));
                        setSaveSuccess('');
                      }}
                    />
                    <Select
                      label="Priority"
                      name="priority"
                      options={COMPLAINT_PRIORITIES}
                      value={adminForm.priority}
                      onChange={(e) => {
                        setAdminForm((prev) => ({ ...prev, priority: e.target.value }));
                        setSaveSuccess('');
                      }}
                    />
                  </div>

                  <Textarea
                    label="Remark / Resolution Note"
                    name="comment"
                    rows={3}
                    placeholder="Add technician assignment or resolution notes..."
                    value={adminForm.comment}
                    onChange={(e) => {
                      setAdminForm((prev) => ({ ...prev, comment: e.target.value }));
                      setSaveSuccess('');
                    }}
                  />

                  <Button type="submit" loading={saving}>
                    Save Update
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Updates &amp; Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {updates.length === 0 ? (
                <p className="text-[13px] text-slate-500">No updates recorded yet.</p>
              ) : (
                updates.map((upd) => (
                  <div
                    key={upd._id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-900">
                        {upd.updatedBy?.name || 'System'} ({upd.updatedBy?.role || 'system'})
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(upd.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-orange-600">
                      {upd.oldStatus} &rarr; {upd.newStatus}
                    </p>
                    {upd.comment && (
                      <p className="mt-1 text-[13px] text-slate-700">{upd.comment}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3.5">
                {updates.map((upd, index) => (
                  <li key={`tl-${upd._id}`} className="relative flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500" />
                      {index < updates.length - 1 && (
                        <div className="mt-1 h-full w-0.5 bg-orange-200" />
                      )}
                    </div>
                    <div className="pb-1">
                      <p className="text-[13px] font-medium text-slate-900">
                        {upd.newStatus}
                      </p>
                      <p className="text-xs text-slate-500">
                        {upd.comment || `Moved from ${upd.oldStatus}`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateTime(upd.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <span>Created</span>
                <span className="font-medium text-slate-900">
                  {formatDateTime(complaint.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Updated</span>
                <span className="font-medium text-slate-900">
                  {formatDateTime(complaint.updatedAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Suggested Dept.</span>
                <span className="font-medium text-slate-900">
                  {complaint.suggestedDepartment}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Assigned Dept.</span>
                <span className="font-medium text-slate-900">
                  {complaint.assignedDepartment}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
