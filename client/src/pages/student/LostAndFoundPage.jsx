import { useCallback, useEffect, useState } from 'react';
import {
  Flag,
  ImageOff,
  MapPin,
  MessageSquare,
  PackageSearch,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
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

  // Selected listing modal state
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
      setActionNotice('Your Lost & Found listing has been posted.');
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
      setActionError('Enter a brief verification note (at least 5 characters).');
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Campus Lost &amp; Found
            </h1>
            <Badge variant="info">Privacy Protected</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Report lost or found items, upload photos, and connect securely without
            exposing personal contact details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={loadItems} loading={loading}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Button onClick={() => setShowForm((prev) => !prev)}>
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Close Form' : 'Report Lost / Found'}
          </Button>
        </div>
      </div>

      {actionNotice && (
        <Alert variant="success" title="Lost & Found Update">
          {actionNotice}
        </Alert>
      )}
      {actionError && !selectedItem && (
        <Alert variant="error" title="Action Error">
          {actionError}
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Report a Lost or Found Item</CardTitle>
            <CardDescription>
              Your email and private details stay hidden; interested students send a
              connection request.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Select
                  label="Report Type"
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
                  label="Campus Location"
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
                label="Identifying Description"
                name="description"
                rows={3}
                placeholder="Color, brand, distinguishing marks, or desk where it was seen..."
                value={itemForm.description}
                onChange={(e) => {
                  setItemForm((p) => ({ ...p, description: e.target.value }));
                  setFormErrors((p) => ({ ...p, description: '' }));
                }}
                error={formErrors.description}
                required
              />

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Item Photograph <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                {!imagePreviewUrl ? (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-6 text-center hover:border-blue-600">
                    <UploadCloud className="h-7 w-7 text-slate-400" aria-hidden="true" />
                    <span className="mt-1.5 text-xs font-medium text-slate-600">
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
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <img
                      src={imagePreviewUrl}
                      alt="Item preview"
                      className="max-h-56 w-full object-cover"
                    />
                    <div className="flex items-center justify-between bg-white px-4 py-2 text-xs">
                      <span className="truncate text-slate-600">{imageFile?.name}</span>
                      <Button size="sm" variant="ghost" onClick={handleRemoveImage}>
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              placeholder="Search items, descriptions, or locations..."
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
          <div className="flex items-center gap-1.5">
            {['All', 'Lost', 'Found'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`flex-1 cursor-pointer rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
                  typeFilter === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
        <Alert variant="error" title="Could not load Lost & Found listings">
          {error}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          icon={PackageSearch}
          title="No Lost & Found listings found"
          description="Post a lost or found item above or adjust your search filters."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const imgUrl = resolveUploadUrl(item.imageUrl);
            return (
              <Card key={item._id} className="flex flex-col overflow-hidden">
                {imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={item.itemName}
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-slate-100 text-slate-400">
                    <ImageOff className="h-7 w-7" aria-hidden="true" />
                  </div>
                )}

                <CardContent className="flex flex-1 flex-col justify-between space-y-3 p-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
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
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.itemName}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                      <span>{item.location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>By {item.reporterDisplayName}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDetails(item)}
                      >
                        Details &amp; Connect
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Item Details & Smart Match Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.itemName}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div className="flex items-center gap-2">
                <Badge variant={selectedItem.itemType === 'Found' ? 'success' : 'warning'}>
                  {selectedItem.itemType}
                </Badge>
                <h2 className="text-lg font-semibold text-slate-900">
                  {selectedItem.itemName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close item details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {actionError && (
                <Alert variant="error" title="Error">
                  {actionError}
                </Alert>
              )}

              {selectedItem.imageUrl && (
                <img
                  src={resolveUploadUrl(selectedItem.imageUrl)}
                  alt={selectedItem.itemName}
                  className="max-h-64 w-full rounded-xl border border-slate-200 object-cover"
                />
              )}

              <div className="space-y-2 text-sm text-slate-600">
                <p>{selectedItem.description}</p>
                <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
                  <span>Location: {selectedItem.location}</span>
                  <span>Category: {selectedItem.category}</span>
                  <span>Reporter: {selectedItem.reporterDisplayName}</span>
                  <span>Posted: {formatDateTime(selectedItem.createdAt)}</span>
                </div>
              </div>

              {/* Smart Matching Button */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      AI Smart Item Matching
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Compares open {selectedItem.itemType === 'Lost' ? 'Found' : 'Lost'}{' '}
                      listings (suggestions are never auto-confirmed).
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleFindMatches}
                    loading={matchesState.loading}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                    Find Possible Matches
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
                      <p className="text-xs text-slate-500">
                        No similar opposite-type items found right now.
                      </p>
                    ) : (
                      matchesState.data.matches.map((m) => (
                        <div
                          key={m.candidateId}
                          className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {m.itemName} ({m.itemType})
                            </span>
                            <Badge variant="warning">
                              {Math.round(m.confidence * 100)}% Possible Match
                            </Badge>
                          </div>
                          <p className="mt-1 text-slate-600">{m.reason}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {m.location} &middot; {m.statusLabel}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Owner Controls vs Student Connect Request */}
              {selectedItem.isOwner ? (
                <div className="space-y-4 rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Manage Your Listing
                    </h3>
                    <div className="flex items-center gap-2">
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

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700">
                      Incoming Connection Requests ({selectedItem.connectRequests?.length || 0})
                    </p>
                    {!selectedItem.connectRequests?.length ? (
                      <p className="text-xs text-slate-500">
                        No connection requests received yet.
                      </p>
                    ) : (
                      selectedItem.connectRequests.map((req) => (
                        <div
                          key={req._id}
                          className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700"
                        >
                          <div className="flex justify-between font-semibold text-slate-900">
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
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Shield className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    Request to Connect with Reporter
                  </div>
                  <p className="text-xs text-slate-500">
                    Personal contact info is protected. Send a brief ownership or handoff
                    note privately to {selectedItem.reporterDisplayName}.
                  </p>
                  <form onSubmit={handleConnect} className="space-y-3">
                    <Textarea
                      name="connectNote"
                      rows={2}
                      placeholder="Describe identifying details or suggest meeting at the Student Affairs desk..."
                      value={connectNote}
                      onChange={(e) => setConnectNote(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button type="submit" size="sm" loading={connectLoading}>
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send Connection Request
                      </Button>

                      <button
                        type="button"
                        onClick={() => setShowFlagBox((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        Report Inappropriate Listing
                      </button>
                    </div>
                  </form>

                  {showFlagBox && (
                    <form
                      onSubmit={handleFlag}
                      className="space-y-2 border-t border-slate-100 pt-3"
                    >
                      <Input
                        label="Reason for Moderation Review"
                        placeholder="Spam, inappropriate content, or duplicate..."
                        value={flagReason}
                        onChange={(e) => setFlagReason(e.target.value)}
                      />
                      <Button type="submit" size="sm" variant="danger">
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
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
