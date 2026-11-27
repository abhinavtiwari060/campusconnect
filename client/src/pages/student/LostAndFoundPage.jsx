import { useCallback, useEffect, useState } from 'react';
import { Search, UploadCloud, X } from 'lucide-react';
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
import { Select } from '../../components/ui/Select.jsx';
import { Textarea } from '../../components/ui/Textarea.jsx';
import { extractApiError, resolveUploadUrl } from '../../services/api.js';
import {
  createLostFoundItem,
  fetchLostFoundItems,
  fetchLostFoundMatches,
  flagLostFoundItem,
  requestLostFoundConnect,
  updateLostFoundStatus,
} from '../../services/lostFoundService.js';
import {
  CAMPUS_LOCATIONS,
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_STATUSES,
} from '../../utils/campusOptions.js';
import { formatDateTime } from '../../utils/formatters.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function LostAndFoundPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [itemForm, setItemForm] = useState({
    itemType: 'Lost',
    itemName: '',
    category: 'Other',
    location: '',
    description: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const [selectedItem, setSelectedItem] = useState(null);
  const [connectNote, setConnectNote] = useState('');
  const [connectLoading, setConnectLoading] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [showFlagBox, setShowFlagBox] = useState(false);
  const [matchesState, setMatchesState] = useState({
    loading: false,
    data: null,
    error: '',
  });

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchLostFoundItems({
        itemType: typeFilter !== 'All' ? typeFilter : undefined,
        category: categoryFilter || undefined,
        search: search.trim() || undefined,
      });
      setItems(res.items || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, categoryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadItems]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormErrors((p) => ({ ...p, image: 'Only PNG, JPG, JPEG, or WEBP allowed.' }));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormErrors((p) => ({ ...p, image: 'Image must be 5 MB or smaller.' }));
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setFormErrors((p) => ({ ...p, image: '' }));
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl('');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!itemForm.itemName.trim() || itemForm.itemName.trim().length < 2) {
      errs.itemName = 'Item name must be at least 2 characters.';
    }
    if (!itemForm.location) errs.location = 'Location is required.';
    if (!itemForm.description.trim() || itemForm.description.trim().length < 10) {
      errs.description = 'Provide at least 10 characters describing the item.';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    setActionError('');
    setActionNotice('');

    try {
      const res = await createLostFoundItem({
        ...itemForm,
        itemName: itemForm.itemName.trim(),
        description: itemForm.description.trim(),
        image: imageFile,
      });
      setItems((prev) => [res.item, ...prev]);
      setItemForm({
        itemType: 'Lost',
        itemName: '',
        category: 'Other',
        location: '',
        description: '',
      });
      handleRemoveImage();
      setShowForm(false);
      setActionNotice('Listing posted.');
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = (item) => {
    setSelectedItem(item);
    setConnectNote('');
    setFlagReason('');
    setShowFlagBox(false);
    setActionError('');
    setMatchesState({ loading: false, data: null, error: '' });
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!connectNote.trim() || connectNote.trim().length < 5) {
      setActionError('Enter a verification note (at least 5 characters).');
      return;
    }

    setConnectLoading(true);
    setActionError('');
    try {
      const res = await requestLostFoundConnect(selectedItem._id, connectNote.trim());
      setSelectedItem(res.item);
      setItems((prev) => prev.map((it) => (it._id === res.item._id ? res.item : it)));
      setConnectNote('');
      setActionNotice(res.message);
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setConnectLoading(false);
    }
  };

  const handleFlag = async (e) => {
    e.preventDefault();
    if (!flagReason.trim() || flagReason.trim().length < 5) {
      setActionError('Provide a moderation reason (at least 5 characters).');
      return;
    }
    try {
      const res = await flagLostFoundItem(selectedItem._id, flagReason.trim());
      setActionNotice(res.message);
      setShowFlagBox(false);
      setFlagReason('');
    } catch (err) {
      setActionError(extractApiError(err));
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await updateLostFoundStatus(selectedItem._id, newStatus);
      setSelectedItem(res.item);
      setItems((prev) => prev.map((it) => (it._id === res.item._id ? res.item : it)));
      setActionNotice(`Listing marked as ${newStatus}.`);
    } catch (err) {
      setActionError(extractApiError(err));
    }
  };

  const handleFindMatches = async () => {
    setMatchesState({ loading: true, data: null, error: '' });
    try {
      const res = await fetchLostFoundMatches(selectedItem._id);
      setMatchesState({ loading: false, data: res, error: '' });
    } catch (err) {
      setMatchesState({ loading: false, data: null, error: extractApiError(err) });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Lost &amp; Found
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Report lost or found items and connect privately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadItems} loading={loading}>
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowForm((prev) => !prev)}>
            {showForm ? 'Close Form' : 'New Listing'}
          </Button>
        </div>
      </div>

      {actionNotice && (
        <Alert variant="success" title="Updated">
          {actionNotice}
        </Alert>
      )}
      {actionError && !selectedItem && (
        <Alert variant="error" title="Error">
          {actionError}
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Post Lost or Found Item</CardTitle>
            <CardDescription>
              Contact details stay private; interested students send a note.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <Select
                  label="Type"
                  name="itemType"
                  options={['Lost', 'Found']}
                  value={itemForm.itemType}
                  onChange={(e) =>
                    setItemForm((p) => ({ ...p, itemType: e.target.value }))
                  }
                />
                <Input
                  label="Item Name"
                  name="itemName"
                  placeholder="e.g., Black Dell Charger"
                  value={itemForm.itemName}
                  onChange={(e) => {
                    setItemForm((p) => ({ ...p, itemName: e.target.value }));
                    setFormErrors((p) => ({ ...p, itemName: '' }));
                  }}
                  error={formErrors.itemName}
                  required
                />
                <Select
                  label="Category"
                  name="category"
                  options={LOST_FOUND_CATEGORIES}
                  value={itemForm.category}
                  onChange={(e) =>
                    setItemForm((p) => ({ ...p, category: e.target.value }))
                  }
                />
                <Select
                  label="Location"
                  name="location"
                  placeholder="Select location"
                  options={CAMPUS_LOCATIONS}
                  value={itemForm.location}
                  onChange={(e) => {
                    setItemForm((p) => ({ ...p, location: e.target.value }));
                    setFormErrors((p) => ({ ...p, location: '' }));
                  }}
                  error={formErrors.location}
                  required
                />
              </div>

              <Textarea
                label="Description"
                name="description"
                rows={3}
                placeholder="Color, brand, or distinguishing details..."
                value={itemForm.description}
                onChange={(e) => {
                  setItemForm((p) => ({ ...p, description: e.target.value }));
                  setFormErrors((p) => ({ ...p, description: '' }));
                }}
                error={formErrors.description}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Photo <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                {!imagePreviewUrl ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-5 text-center hover:border-orange-500">
                    <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
                    <span className="mt-1 text-xs font-medium text-slate-600">
                      Upload PNG, JPG, or WEBP (max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <img
                      src={imagePreviewUrl}
                      alt="Item preview"
                      className="max-h-52 w-full object-cover"
                    />
                    <div className="flex items-center justify-between bg-white px-3.5 py-2 text-xs">
                      <span className="truncate text-slate-600">{imageFile?.name}</span>
                      <Button size="sm" variant="ghost" onClick={handleRemoveImage}>
                        Remove
                      </Button>
                    </div>
                  </div>
                )}
                {formErrors.image && (
                  <p className="text-xs font-medium text-red-600">{formErrors.image}</p>
                )}
              </div>

              <Button type="submit" loading={submitting}>
                Post Listing
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              placeholder="Search items or locations..."
              icon={Search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            placeholder="All Categories"
            options={LOST_FOUND_CATEGORIES}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          />
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
            {['All', 'Lost', 'Found'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`flex-1 cursor-pointer rounded-md py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === tab
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Could not load listings">
          {error}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="No listings found"
          description="Post an item above or adjust your filters."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const imgUrl = resolveUploadUrl(item.imageUrl);
            return (
              <Card key={item._id} className="flex flex-col overflow-hidden">
                {imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={item.itemName}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-24 items-center justify-center bg-slate-100 text-xs text-slate-400">
                    No photo
                  </div>
                )}

                <CardContent className="flex flex-1 flex-col justify-between space-y-3 p-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={item.itemType === 'Found' ? 'success' : 'warning'}>
                          {item.itemType}
                        </Badge>
                        <Badge variant="neutral">{item.category}</Badge>
                      </div>
                      <Badge variant={item.status === 'Open' ? 'info' : 'neutral'}>
                        {item.status}
                      </Badge>
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900">
                      {item.itemName}
                    </h3>
                    <p className="line-clamp-2 text-xs text-slate-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                    <p>{item.location}</p>
                    <div className="flex items-center justify-between">
                      <span>{item.reporterDisplayName}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDetails(item)}
                      >
                        View &amp; Connect
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.itemName}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Badge variant={selectedItem.itemType === 'Found' ? 'success' : 'warning'}>
                  {selectedItem.itemType}
                </Badge>
                <h2 className="text-base font-semibold text-slate-900">
                  {selectedItem.itemName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close item details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {actionError && (
                <Alert variant="error" title="Error">
                  {actionError}
                </Alert>
              )}

              {selectedItem.imageUrl && (
                <img
                  src={resolveUploadUrl(selectedItem.imageUrl)}
                  alt={selectedItem.itemName}
                  className="max-h-60 w-full rounded-lg border border-slate-200 object-cover"
                />
              )}

              <div className="space-y-2 text-[13px] text-slate-600">
                <p>{selectedItem.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                  <span>{selectedItem.location}</span>
                  <span>&middot;</span>
                  <span>{selectedItem.category}</span>
                  <span>&middot;</span>
                  <span>{selectedItem.reporterDisplayName}</span>
                  <span>&middot;</span>
                  <span>{formatDateTime(selectedItem.createdAt)}</span>
                </div>
              </div>

              <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Smart Matching</p>
                    <p className="text-[11px] text-slate-500">
                      Compare with open {selectedItem.itemType === 'Lost' ? 'Found' : 'Lost'} items
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleFindMatches}
                    loading={matchesState.loading}
                  >
                    Find Matches
                  </Button>
                </div>

                {matchesState.error && (
                  <Alert variant="error">{matchesState.error}</Alert>
                )}

                {matchesState.data && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-amber-800">
                      {matchesState.data.disclaimer}
                    </p>
                    {matchesState.data.matches.length === 0 ? (
                      <p className="text-xs text-slate-500">No similar items found.</p>
                    ) : (
                      matchesState.data.matches.map((m) => (
                        <div
                          key={m.candidateId}
                          className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">
                              {m.itemName} ({m.itemType})
                            </span>
                            <Badge variant="warning">
                              {Math.round(m.confidence * 100)}% Match
                            </Badge>
                          </div>
                          <p className="mt-1 text-slate-600">{m.reason}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {selectedItem.isOwner ? (
                <div className="space-y-3 rounded-lg border border-slate-200 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[13px] font-semibold text-slate-900">
                      Manage Listing
                    </h3>
                    <div className="flex items-center gap-1.5">
                      {LOST_FOUND_STATUSES.map((st) => (
                        <Button
                          key={st}
                          size="sm"
                          variant={selectedItem.status === st ? 'primary' : 'outline'}
                          onClick={() => handleStatusChange(st)}
                        >
                          {st}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-2.5">
                    <p className="text-xs font-medium text-slate-700">
                      Connection Requests ({selectedItem.connectRequests?.length || 0})
                    </p>
                    {!selectedItem.connectRequests?.length ? (
                      <p className="text-xs text-slate-500">No requests yet.</p>
                    ) : (
                      selectedItem.connectRequests.map((req) => (
                        <div
                          key={req._id}
                          className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700"
                        >
                          <div className="flex justify-between font-medium text-slate-900">
                            <span>{req.requesterName}</span>
                            <span className="font-normal text-slate-400">
                              {formatDateTime(req.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1">{req.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Connect with {selectedItem.reporterDisplayName}
                  </p>
                  <form onSubmit={handleConnect} className="space-y-2.5">
                    <Textarea
                      name="connectNote"
                      rows={2}
                      placeholder="Describe identifying details or suggest a campus handoff spot..."
                      value={connectNote}
                      onChange={(e) => setConnectNote(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button type="submit" size="sm" loading={connectLoading}>
                        Send Request
                      </Button>

                      <button
                        type="button"
                        onClick={() => setShowFlagBox((prev) => !prev)}
                        className="cursor-pointer text-xs text-slate-500 hover:text-red-600"
                      >
                        Report Listing
                      </button>
                    </div>
                  </form>

                  {showFlagBox && (
                    <form
                      onSubmit={handleFlag}
                      className="space-y-2 border-t border-slate-100 pt-2.5"
                    >
                      <Input
                        label="Moderation Reason"
                        placeholder="Spam, inappropriate, or duplicate..."
                        value={flagReason}
                        onChange={(e) => setFlagReason(e.target.value)}
                      />
                      <Button type="submit" size="sm" variant="danger">
                        Submit Flag
                      </Button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
