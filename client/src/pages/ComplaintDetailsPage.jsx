import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ImageOff,
  MapPin,
  MessageSquare,
  RefreshCw,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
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
      setSaveSuccess('Complaint status and history updated successfully.');
    } catch (err) {
      setSaveError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Link
          to={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to complaints
        </Link>
        <PageStateSkeleton />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="space-y-6">
        <Link
          to={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to complaints
        </Link>
        {error ? (
          <Alert variant="error" title="Could not load complaint details">
            <p>{error}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={loadDetails}>
                Retry
              </Button>
            </div>
          </Alert>
        ) : (
          <EmptyState
            title="Complaint record not found"
            description={`No ticket matched "${id}".`}
            action={
              <Link
                to={backHref}
                className="inline-flex h-10 items-center rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {isAdmin ? 'All Complaints' : 'My Complaints'}
        </Link>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadDetails}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <StatusBadge value={complaint.priority} />
          <StatusBadge value={complaint.status} />
        </div>
      </div>

      {/* Main Header Card */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" className="font-mono">
              {complaint.complaintId}
            </Badge>
            <Badge variant="info">{complaint.category}</Badge>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {complaint.title}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            {complaint.description}
          </p>

          <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>{complaint.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>
                {reporterName} &middot; {complaint.assignedDepartment}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>Logged: {formatDateTime(complaint.createdAt)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Photo + AI Analysis + Admin Controls + Comments */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Photograph</CardTitle>
              <CardDescription>
                Visual evidence attached for department inspection.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {resolvedImageUrl ? (
                <img
                  src={resolvedImageUrl}
                  alt={complaint.title}
                  className="max-h-96 w-full rounded-xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-slate-500">
                  <ImageOff className="h-8 w-8 text-slate-400" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    No photograph uploaded with this complaint
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {complaint.aiAnalysis?.summary && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    <CardTitle>AI Triage Summary</CardTitle>
                  </div>
                  <Badge
                    variant={
                      complaint.aiAnalysis.source === 'gemini' ? 'info' : 'warning'
                    }
                  >
                    {complaint.aiAnalysis.analysisLabel ||
                      (complaint.aiAnalysis.source === 'gemini'
                        ? 'Gemini AI'
                        : 'Rule-Based Analysis')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm text-slate-600">
                <p>{complaint.aiAnalysis.summary}</p>
                {complaint.aiAnalysis.recommendedAction && (
                  <p className="text-xs text-slate-700">
                    <strong>Recommended Action:</strong>{' '}
                    {complaint.aiAnalysis.recommendedAction}
                  </p>
                )}
                {complaint.aiAnalysis.reason && (
                  <p className="text-xs text-slate-600">
                    <strong>Classification Reason:</strong> {complaint.aiAnalysis.reason}
                  </p>
                )}
                {complaint.aiAnalysis.notice && (
                  <p className="text-xs text-slate-400">{complaint.aiAnalysis.notice}</p>
                )}
              </CardContent>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Admin Triage &amp; Status Update</CardTitle>
                <CardDescription>
                  Assign department, update priority/status, and log a student-visible
                  comment.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {saveSuccess && (
                  <Alert variant="success" title="Update saved">
                    {saveSuccess}
                  </Alert>
                )}
                {saveError && (
                  <Alert variant="error" title="Update failed">
                    {saveError}
                  </Alert>
                )}

                <form onSubmit={handleAdminUpdate} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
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
                      label="Assigned Department"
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
                    label="Resolution Note / Comment"
                    name="comment"
                    rows={3}
                    placeholder="Add status details, technician assignment, or resolution notes..."
                    value={adminForm.comment}
                    onChange={(e) => {
                      setAdminForm((prev) => ({ ...prev, comment: e.target.value }));
                      setSaveSuccess('');
                    }}
                  />

                  <Button type="submit" loading={saving}>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save Status Update
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Remarks & Updates */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <CardTitle>Updates &amp; Comments</CardTitle>
              </div>
              <CardDescription>Chronological record of actions taken</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {updates.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No status updates recorded yet.
                </p>
              ) : (
                updates.map((upd) => (
                  <div
                    key={upd._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        {upd.updatedBy?.name || 'System'} (
                        {upd.updatedBy?.role || 'system'})
                      </span>
                      <span className="text-slate-400">
                        {formatDateTime(upd.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-blue-700">
                      {upd.oldStatus} &rarr; {upd.newStatus}
                    </p>
                    {upd.comment && (
                      <p className="mt-1.5 text-sm text-slate-700">{upd.comment}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Status Timeline & Metadata */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Timeline</CardTitle>
              <CardDescription>Live milestone progression</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-4">
                {updates.map((upd, index) => (
                  <li key={`tl-${upd._id}`} className="relative flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-white">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                      {index < updates.length - 1 && (
                        <div className="mt-1 h-full w-0.5 bg-blue-200" />
                      )}
                    </div>
                    <div className="pb-2">
                      <p className="text-sm font-semibold text-slate-900">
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
              <CardTitle>Complaint Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <span>Created</span>
                <span className="font-medium text-slate-900">
                  {formatDateTime(complaint.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Last Updated</span>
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
