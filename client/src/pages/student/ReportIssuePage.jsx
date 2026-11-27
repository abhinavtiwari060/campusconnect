import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UploadCloud } from 'lucide-react';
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
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Textarea } from '../../components/ui/Textarea.jsx';
import { analyzeComplaint } from '../../services/aiService.js';
import { extractApiError } from '../../services/api.js';
import { createComplaint } from '../../services/complaintService.js';
import { resolveQrToken } from '../../services/qrService.js';
import {
  CAMPUS_DEPARTMENTS,
  CAMPUS_LOCATIONS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} from '../../utils/campusOptions.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ReportIssuePage() {
  const [searchParams] = useSearchParams();
  const qrTokenParam = searchParams.get('loc') || '';
  const initialLocation = searchParams.get('location') || '';

  const [form, setForm] = useState({
    title: '',
    description: '',
    location: CAMPUS_LOCATIONS.includes(initialLocation) ? initialLocation : '',
    category: '',
    priority: '',
    assignedDepartment: '',
  });
  const [qrLocationInfo, setQrLocationInfo] = useState(null);
  const [qrError, setQrError] = useState('');

  useEffect(() => {
    if (!qrTokenParam) return;
    let active = true;

    resolveQrToken(qrTokenParam)
      .then((res) => {
        if (!active || !res.location) return;
        setQrLocationInfo(res.location);
        setQrError('');
        setForm((prev) => ({ ...prev, location: res.location.name }));
        setErrors((prev) => ({ ...prev, location: '' }));
      })
      .catch((err) => {
        if (!active) return;
        setQrLocationInfo(null);
        setQrError(extractApiError(err));
      });

    return () => {
      active = false;
    };
  }, [qrTokenParam]);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState('');
  const [editingSuggestions, setEditingSuggestions] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Only PNG, JPG, JPEG, or WEBP images are supported.',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image size must be 5 MB or smaller.',
      }));
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }

    setErrors((prev) => ({ ...prev, image: '' }));
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl('');
  };

  const handleAnalyze = async () => {
    const nextErrors = {};
    if (!form.description.trim() || form.description.trim().length < 10) {
      nextErrors.description =
        'Provide at least 10 characters so AI can analyze the issue.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      return;
    }

    setAiLoading(true);
    setAiError('');
    setSubmittedComplaint(null);

    try {
      const data = await analyzeComplaint({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location,
        category: form.category,
        image: imageFile,
      });

      const analysis = data.analysis;
      setAiResult(analysis);
      setEditingSuggestions(false);
      setForm((prev) => ({
        ...prev,
        title: prev.title.trim() ? prev.title : analysis.title || prev.title,
        category: analysis.category || prev.category,
        priority: analysis.priority || prev.priority,
        assignedDepartment: analysis.department || prev.assignedDepartment,
      }));
      setErrors((prev) => ({ ...prev, title: '', category: '' }));
    } catch (err) {
      setAiError(extractApiError(err));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!form.title.trim() || form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    }
    if (!form.location) {
      nextErrors.location = 'Please select a campus location.';
    }
    if (!form.category) {
      nextErrors.category = 'Please select a category.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setApiError('');
    setSubmittedComplaint(null);

    try {
      const data = await createComplaint({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location,
        qrToken: qrLocationInfo?.token || undefined,
        category: form.category,
        priority: form.priority || undefined,
        assignedDepartment: form.assignedDepartment || undefined,
        aiAnalysis: aiResult || undefined,
        image: imageFile,
      });

      setSubmittedComplaint(data.complaint);
      setForm({
        title: '',
        description: '',
        location: '',
        category: '',
        priority: '',
        assignedDepartment: '',
      });
      handleRemoveImage();
      setAiResult(null);
      setEditingSuggestions(false);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const confidencePercent = aiResult
    ? Math.round((Number(aiResult.confidence) || 0) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Report Issue
        </h1>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Describe the issue and optionally run AI triage before submitting.
        </p>
      </div>

      {qrLocationInfo && (
        <Alert variant="info" title="QR Location Verified">
          Location pre-filled: <strong>{qrLocationInfo.name}</strong> (
          {qrLocationInfo.building} &middot; {qrLocationInfo.zone}).
        </Alert>
      )}

      {qrError && (
        <Alert variant="warning" title="Invalid QR Location">
          {qrError} Select a valid location manually below.
        </Alert>
      )}

      {submittedComplaint && (
        <Alert variant="success" title="Complaint submitted">
          <div className="space-y-1.5">
            <p>
              ID:{' '}
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-medium text-emerald-950">
                {submittedComplaint.complaintId}
              </span>{' '}
              &middot; {submittedComplaint.assignedDepartment} &middot;{' '}
              {submittedComplaint.priority}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/student/complaints/${submittedComplaint.complaintId}`}
                className="font-medium text-emerald-950 underline hover:no-underline"
              >
                View Details
              </Link>
              <Link
                to="/student/complaints"
                className="text-emerald-900 underline hover:no-underline"
              >
                My Complaints
              </Link>
            </div>
          </div>
        </Alert>
      )}

      {apiError && (
        <Alert variant="error" title="Could not submit complaint">
          {apiError}
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Issue Details</CardTitle>
            <CardDescription>
              Enter a description and location, or let AI generate the title and routing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form id="complaint-form" onSubmit={handleSubmit} noValidate className="space-y-4">
              <Textarea
                label="Description"
                name="description"
                rows={4}
                placeholder="Describe the issue, room/floor, and any immediate hazard..."
                value={form.description}
                onChange={handleFieldChange}
                error={errors.description}
                helperText={`${form.description.length} characters (min 10)`}
                required
              />

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Select
                  label="Location"
                  name="location"
                  placeholder="Select location"
                  options={CAMPUS_LOCATIONS}
                  value={form.location}
                  onChange={handleFieldChange}
                  error={errors.location}
                  required
                />

                <Select
                  label="Category"
                  name="category"
                  placeholder="Auto-filled or choose"
                  options={COMPLAINT_CATEGORIES}
                  value={form.category}
                  onChange={handleFieldChange}
                  error={errors.category}
                  required
                />
              </div>

              <Input
                label="Title"
                name="title"
                placeholder="Auto-generated by AI or enter title"
                value={form.title}
                onChange={handleFieldChange}
                error={errors.title}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Photo <span className="font-normal text-slate-400">(Optional, max 5 MB)</span>
                </label>

                {!imagePreviewUrl ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-5 text-center transition-colors hover:border-orange-500 hover:bg-orange-50/30">
                    <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
                    <span className="mt-1.5 text-xs font-medium text-slate-600">
                      Click to upload PNG, JPG, or WEBP
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded issue preview"
                      className="max-h-56 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-3.5 py-2 text-xs">
                      <span className="truncate font-medium text-slate-600">
                        {imageFile?.name}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleRemoveImage}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                )}

                {errors.image && (
                  <p className="text-xs font-medium text-red-600">{errors.image}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAnalyze}
                  loading={aiLoading}
                >
                  {aiResult ? 'Re-Analyze' : 'Analyze with AI'}
                </Button>

                <Button type="submit" loading={submitting}>
                  Submit Complaint
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>AI Triage Preview</CardTitle>
                {aiResult && (
                  <Badge variant={aiResult.source === 'gemini' ? 'info' : 'warning'}>
                    {aiResult.analysisLabel ||
                      (aiResult.source === 'gemini' ? 'Gemini AI' : 'Rule-Based')}
                  </Badge>
                )}
              </div>
              <CardDescription>
                Review or adjust AI suggestions before submitting.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3.5">
              {aiError && (
                <Alert variant="error" title="AI Analysis Error">
                  {aiError}
                </Alert>
              )}

              {aiLoading && (
                <div
                  className="space-y-3 rounded-lg border border-orange-200 bg-orange-50/40 p-4"
                  aria-live="polite"
                >
                  <p className="text-xs font-medium text-slate-800">
                    Analyzing complaint...
                  </p>
                  <div className="space-y-2 animate-pulse">
                    <div className="h-3.5 w-3/4 rounded bg-orange-200/70" />
                    <div className="h-10 rounded-lg bg-orange-100/80" />
                  </div>
                </div>
              )}

              {!aiLoading && !aiResult && (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                  <p className="text-[13px] font-medium text-slate-800">
                    No analysis yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Click <strong>Analyze with AI</strong> to preview title, priority, and
                    department routing.
                  </p>
                </div>
              )}

              {!aiLoading && aiResult && (
                <div className="space-y-3.5">
                  {aiResult.notice && (
                    <Alert
                      variant={aiResult.source === 'gemini' ? 'info' : 'warning'}
                      title={
                        aiResult.source === 'gemini'
                          ? 'Gemini AI'
                          : 'Rule-Based Fallback'
                      }
                    >
                      {aiResult.notice}
                    </Alert>
                  )}

                  <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                        Suggested Title
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingSuggestions((prev) => !prev)}
                        className="cursor-pointer text-xs font-medium text-orange-600 hover:text-orange-700"
                      >
                        {editingSuggestions ? 'Done' : 'Edit'}
                      </button>
                    </div>
                    <p className="text-[13px] font-semibold text-slate-900">
                      {form.title}
                    </p>
                    <p className="text-xs text-slate-600">{aiResult.summary}</p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-medium text-slate-500">Category</p>
                      <p className="mt-0.5 text-[13px] font-medium text-slate-900">
                        {form.category}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <p className="text-[11px] font-medium text-slate-500">Priority</p>
                      <div className="mt-1">
                        <StatusBadge value={form.priority || aiResult.priority} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Department
                    </p>
                    <p className="mt-0.5 text-[13px] font-medium text-slate-900">
                      {form.assignedDepartment || aiResult.department}
                    </p>
                  </div>

                  {editingSuggestions && (
                    <div className="space-y-3 rounded-lg border border-orange-200 bg-orange-50/30 p-3.5">
                      <Input
                        label="Title"
                        name="title"
                        value={form.title}
                        onChange={handleFieldChange}
                      />
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <Select
                          label="Category"
                          name="category"
                          options={COMPLAINT_CATEGORIES}
                          value={form.category}
                          onChange={handleFieldChange}
                        />
                        <Select
                          label="Priority"
                          name="priority"
                          options={COMPLAINT_PRIORITIES}
                          value={form.priority}
                          onChange={handleFieldChange}
                        />
                      </div>
                      <Select
                        label="Department"
                        name="assignedDepartment"
                        options={CAMPUS_DEPARTMENTS}
                        value={form.assignedDepartment}
                        onChange={handleFieldChange}
                      />
                    </div>
                  )}

                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <span className="font-medium text-slate-800">Recommended Action: </span>
                      <span className="text-slate-600">{aiResult.recommendedAction}</span>
                    </div>
                    <div>
                      <span className="font-medium text-slate-800">Reason: </span>
                      <span className="text-slate-600">{aiResult.reason}</span>
                    </div>
                    <div className="pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-700">Confidence</span>
                        <span className="font-mono font-medium text-slate-900">
                          {confidencePercent}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-orange-500 transition-all"
                          style={{ width: `${confidencePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    form="complaint-form"
                    className="w-full"
                    loading={submitting}
                  >
                    Confirm &amp; Submit
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
