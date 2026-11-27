import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Info,
  QrCode,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  Wrench,
} from 'lucide-react';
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
        'Provide at least 10 characters describing the issue so AI can analyze it.';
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
      nextErrors.title = 'Title must be at least 3 characters (or click Analyze with Gemini AI to generate one).';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    }
    if (!form.location) {
      nextErrors.location = 'Please select a campus location.';
    }
    if (!form.category) {
      nextErrors.category = 'Please select an issue category (or run AI analysis).';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Report a Campus Issue
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Describe the problem and upload an optional photo—Gemini AI will classify,
          prioritize, and route your request before you confirm submission.
        </p>
      </div>

      {qrLocationInfo && (
        <Alert variant="info" title="QR Location Verified">
          <div className="flex flex-wrap items-center gap-2">
            <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Auto-populated from QR code: <strong>{qrLocationInfo.name}</strong> (
              {qrLocationInfo.building} &middot; {qrLocationInfo.zone}).
            </span>
          </div>
        </Alert>
      )}

      {qrError && (
        <Alert variant="warning" title="Invalid or Tampered QR Location">
          {qrError} Please select a valid campus location manually below.
        </Alert>
      )}

      {submittedComplaint && (
        <Alert variant="success" title="Complaint saved to database">
          <div className="space-y-2">
            <p>
              Tracking ID:{' '}
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-semibold text-emerald-950">
                {submittedComplaint.complaintId}
              </span>{' '}
              &middot; Assigned to{' '}
              <strong>{submittedComplaint.assignedDepartment}</strong> &middot; Priority:{' '}
              <strong>{submittedComplaint.priority}</strong>
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to={`/student/complaints/${submittedComplaint.complaintId}`}
                className="font-semibold text-emerald-950 underline hover:no-underline"
              >
                View Complaint Details &rarr;
              </Link>
              <Link
                to="/student/complaints"
                className="font-medium text-emerald-900 underline hover:no-underline"
              >
                Go to My Complaints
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>1. Describe Issue &amp; Attach Photo</CardTitle>
            <CardDescription>
              You can type only the description &amp; location and let Gemini AI generate
              the title, category, priority, and department.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form id="complaint-form" onSubmit={handleSubmit} noValidate className="space-y-5">
              <Textarea
                label="Detailed Description"
                name="description"
                rows={4}
                placeholder="Describe what happened, room/floor details, equipment behavior, and any immediate hazard..."
                value={form.description}
                onChange={handleFieldChange}
                error={errors.description}
                helperText={`${form.description.length} characters (minimum 10)`}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Campus Location"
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
                  placeholder="Auto-filled by AI or choose"
                  options={COMPLAINT_CATEGORIES}
                  value={form.category}
                  onChange={handleFieldChange}
                  error={errors.category}
                  required
                />
              </div>

              <Input
                label="Complaint Title"
                name="title"
                placeholder="Auto-generated by Gemini AI or enter your own title"
                value={form.title}
                onChange={handleFieldChange}
                error={errors.title}
                required
              />

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Issue Photograph{' '}
                  <span className="font-normal text-slate-400">
                    (Optional, PNG/JPG/WEBP up to 5 MB)
                  </span>
                </label>

                {!imagePreviewUrl ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-7 text-center transition-colors hover:border-blue-600 hover:bg-blue-50/30">
                    <UploadCloud className="h-8 w-8 text-slate-400" aria-hidden="true" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      Click to upload an issue photo
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Gemini Vision combines photo observations with your description
                    </p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded issue preview"
                      className="max-h-64 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 text-xs">
                      <div className="flex items-center gap-2 truncate text-slate-600">
                        <ImagePlus className="h-4 w-4 text-blue-700" aria-hidden="true" />
                        <span className="truncate font-medium">{imageFile?.name}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleRemoveImage}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                )}

                {errors.image && (
                  <p className="text-xs font-medium text-red-600">{errors.image}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAnalyze}
                  loading={aiLoading}
                >
                  <Sparkles className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  {aiResult ? 'Re-Analyze with AI' : 'Analyze with Gemini AI'}
                </Button>

                <Button type="submit" size="lg" loading={submitting}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Confirm &amp; Submit
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right AI Analysis Panel */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="border-slate-200">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  <CardTitle>2. AI Analysis &amp; Routing Panel</CardTitle>
                </div>
                {aiResult && (
                  <Badge variant={aiResult.source === 'gemini' ? 'info' : 'warning'}>
                    {aiResult.analysisLabel ||
                      (aiResult.source === 'gemini'
                        ? 'Gemini AI'
                        : 'Rule-Based Analysis')}
                  </Badge>
                )}
              </div>
              <CardDescription>
                Review extracted suggestions, edit if needed, and confirm submission.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {aiError && (
                <Alert variant="error" title="AI Analysis Error">
                  {aiError}
                </Alert>
              )}

              {aiLoading && (
                <div
                  className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-5"
                  aria-live="polite"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white animate-pulse">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Analyzing complaint input...
                      </p>
                      <p className="text-xs text-slate-500">
                        Extracting title, category, priority, department, and action plan
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2.5 animate-pulse">
                    <div className="h-4 w-3/4 rounded bg-blue-200/70" />
                    <div className="h-14 rounded-xl bg-blue-100/80" />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-12 rounded-xl bg-blue-100/80" />
                      <div className="h-12 rounded-xl bg-blue-100/80" />
                    </div>
                  </div>
                </div>
              )}

              {!aiLoading && !aiResult && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Sparkles
                    className="mx-auto h-7 w-7 text-blue-700"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    Ready for Gemini Analysis
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Enter your issue description (and optional image), then click{' '}
                    <strong>Analyze with Gemini AI</strong> to inspect automated
                    suggestions before saving.
                  </p>
                </div>
              )}

              {!aiLoading && aiResult && (
                <div className="space-y-4">
                  {aiResult.notice && (
                    <Alert
                      variant={aiResult.source === 'gemini' ? 'info' : 'warning'}
                      title={
                        aiResult.source === 'gemini'
                          ? 'Gemini AI Result'
                          : 'Rule-Based Fallback Used'
                      }
                    >
                      {aiResult.notice}
                    </Alert>
                  )}

                  {/* Extracted Title & Summary */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        AI-Generated Title
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingSuggestions((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        {editingSuggestions ? 'Done Editing' : 'Edit Suggestions'}
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{form.title}</p>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {aiResult.summary}
                    </p>
                  </div>

                  {/* Category / Priority / Department Grid */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <Tag className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        Category
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900">
                        {form.category}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <Info className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        Priority
                      </div>
                      <div className="mt-1.5">
                        <StatusBadge value={form.priority || aiResult.priority} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <Building className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                      Suggested Department
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {form.assignedDepartment || aiResult.department}
                    </p>
                  </div>

                  {/* Inline Edit Suggestions Panel */}
                  {editingSuggestions && (
                    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                      <p className="text-xs font-semibold text-slate-900">
                        Adjust Suggestions Before Confirming
                      </p>
                      <Input
                        label="Confirmed Title"
                        name="title"
                        value={form.title}
                        onChange={handleFieldChange}
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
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

                  {/* Recommended Action & Explanation */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs">
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                        <Wrench className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        Recommended Action
                      </span>
                      <p className="mt-1 text-slate-600">{aiResult.recommendedAction}</p>
                    </div>
                    <div className="border-t border-slate-200 pt-2.5">
                      <span className="font-semibold text-slate-900">
                        Classification Explanation
                      </span>
                      <p className="mt-1 text-slate-600">{aiResult.reason}</p>
                    </div>
                    <div className="border-t border-slate-200 pt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          Confidence Score
                        </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {confidencePercent}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-700 transition-all"
                          style={{ width: `${confidencePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    form="complaint-form"
                    className="w-full"
                    size="lg"
                    loading={submitting}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Confirm &amp; Submit Complaint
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
