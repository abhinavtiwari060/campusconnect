import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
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
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Textarea } from '../../components/ui/Textarea.jsx';
import { extractApiError } from '../../services/api.js';
import {
  createCampusInfo,
  deleteCampusInfo,
  fetchCampusInfo,
  updateCampusInfo,
} from '../../services/campusInfoService.js';

const EMPTY_FORM = {
  title: '',
  category: '',
  description: '',
  location: '',
  timings: '',
  contactInformation: '',
};

export function CampusInformationPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const loadInfo = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCampusInfo();
      setItems(data.items || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInfo();
  }, [loadInfo]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
    );
  }, [items, query]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setActionError('');
    setShowEditor(true);
  };

  const openEditForm = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      timings: item.timings,
      contactInformation: item.contactInformation,
    });
    setFormErrors({});
    setActionError('');
    setShowEditor(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.title.trim() || form.title.trim().length < 3) errs.title = 'Title is required (min 3 chars).';
    if (!form.category.trim()) errs.category = 'Category is required.';
    if (!form.description.trim() || form.description.trim().length < 5) {
      errs.description = 'Description is required (min 5 chars).';
    }
    if (!form.location.trim()) errs.location = 'Location is required.';
    if (!form.timings.trim()) errs.timings = 'Timings are required.';
    if (!form.contactInformation.trim()) errs.contactInformation = 'Contact info is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    setActionError('');
    setActionMessage('');

    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        timings: form.timings.trim(),
        contactInformation: form.contactInformation.trim(),
      };

      if (editingId) {
        const res = await updateCampusInfo(editingId, payload);
        setItems((prev) =>
          prev.map((item) => (item._id === editingId ? res.item : item))
        );
        setActionMessage('Directory entry updated.');
      } else {
        const res = await createCampusInfo(payload);
        setItems((prev) => [...prev, res.item]);
        setActionMessage('Directory entry added.');
      }
      setShowEditor(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setActionError('');
    setActionMessage('');
    try {
      await deleteCampusInfo(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
      setActionMessage('Directory entry removed.');
    } catch (err) {
      setActionError(extractApiError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Campus Information
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Manage locations, timings, and contacts used by the AI Assistant.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadInfo} loading={loading}>
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateForm}>
            Add Entry
          </Button>
        </div>
      </div>

      {actionMessage && (
        <Alert variant="success" title="Updated">
          {actionMessage}
        </Alert>
      )}
      {actionError && (
        <Alert variant="error" title="Action Failed">
          {actionError}
        </Alert>
      )}

      {showEditor && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? 'Edit Entry' : 'Add Entry'}</CardTitle>
            <CardDescription>
              Saved changes update the AI Assistant knowledge base immediately.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Input
                  label="Title"
                  name="title"
                  placeholder="e.g., University Central Library"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  error={formErrors.title}
                  required
                />
                <Input
                  label="Category"
                  name="category"
                  placeholder="e.g., Library, IT Support"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  error={formErrors.category}
                  required
                />
              </div>

              <Textarea
                label="Description"
                name="description"
                rows={3}
                placeholder="Services provided and instructions..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                error={formErrors.description}
                required
              />

              <div className="grid gap-3.5 sm:grid-cols-3">
                <Input
                  label="Location"
                  name="location"
                  placeholder="Building / Floor / Room"
                  value={form.location}
                  onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  error={formErrors.location}
                  required
                />
                <Input
                  label="Timings"
                  name="timings"
                  placeholder="Mon-Fri: 9:30 AM - 5:00 PM"
                  value={form.timings}
                  onChange={(e) => setForm((p) => ({ ...p, timings: e.target.value }))}
                  error={formErrors.timings}
                  required
                />
                <Input
                  label="Contact"
                  name="contactInformation"
                  placeholder="email@campus.edu | Ext. 1234"
                  value={form.contactInformation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactInformation: e.target.value }))
                  }
                  error={formErrors.contactInformation}
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" loading={saving}>
                  {editingId ? 'Save Changes' : 'Create Entry'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEditor(false);
                    setEditingId(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-3.5">
          <Input
            placeholder="Search directory by title, category, or location..."
            icon={Search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </CardContent>
      </Card>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load directory">
          {error}
        </Alert>
      )}

      {!loading && !error && filteredItems.length === 0 && (
        <EmptyState
          title="No entries found"
          description="Add entries above to populate the campus directory."
        />
      )}

      {!loading && !error && filteredItems.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => (
            <Card key={item._id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription className="mt-1">{item.description}</CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="info">{item.category}</Badge>
                    {item.isSample && <Badge variant="warning">Sample</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs text-slate-600">
                <p>
                  <span className="font-medium text-slate-800">Location:</span>{' '}
                  {item.location}
                </p>
                <p>
                  <span className="font-medium text-slate-800">Timings:</span>{' '}
                  {item.timings}
                </p>
                <p>
                  <span className="font-medium text-slate-800">Contact:</span>{' '}
                  {item.contactInformation}
                </p>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <Button size="sm" variant="outline" onClick={() => openEditForm(item)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => handleDelete(item._id)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
