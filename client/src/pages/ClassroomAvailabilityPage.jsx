import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ClassroomSchedulePanel } from '../components/classrooms/ClassroomSchedulePanel.jsx';
import { ClassroomStatusBadge } from '../components/classrooms/ClassroomStatusBadge.jsx';
import { PageStateSkeleton } from '../components/common/PageStateSkeleton.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { extractApiError } from '../services/api.js';
import {
  createClassroom,
  deleteClassroom,
  fetchClassroomsAvailability,
  updateClassroom,
} from '../services/classroomService.js';
import {
  DAY_OPTIONS,
  evaluateRoomAtMinute,
  formatNextClassLine,
  getCurrentLocalClockInfo,
  MIN_AVAILABLE_OPTIONS,
  ROOM_TYPE_OPTIONS,
} from '../utils/classroomTime.js';

const EMPTY_ROOM_FORM = {
  roomCode: '',
  name: '',
  building: '',
  floor: '1',
  capacity: '',
  roomType: 'Classroom',
};

export function ClassroomAvailabilityPage({ isAdmin = false }) {
  const [rawClassrooms, setRawClassrooms] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ buildings: [], floors: [] });
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [minAvailableFilter, setMinAvailableFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [customDay, setCustomDay] = useState('');
  const [customTime, setCustomTime] = useState('');

  // Live clock for automatic updates
  const [liveClock, setLiveClock] = useState(() => getCurrentLocalClockInfo());

  // Selected room for timetable viewing/editing
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  // Admin classroom CRUD state
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomForm, setRoomForm] = useState(EMPTY_ROOM_FORM);
  const [roomFormErrors, setRoomFormErrors] = useState({});
  const [savingRoom, setSavingRoom] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const isCustomTimeActive = Boolean(customDay !== '' || customTime !== '');

  const loadClassrooms = useCallback(async () => {
    setError('');
    try {
      const data = await fetchClassroomsAvailability({
        dayOfWeek: customDay !== '' ? Number(customDay) : undefined,
        time: customTime || undefined,
      });
      setRawClassrooms(data.classrooms || []);
      setFiltersMeta(data.filtersMeta || { buildings: [], floors: [] });
      setDisclaimer(data.disclaimer || '');
      setLiveClock(getCurrentLocalClockInfo());
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [customDay, customTime]);

  useEffect(() => {
    setLoading(true);
    loadClassrooms();
  }, [loadClassrooms]);

  // Automatic availability updates every 30s (client tick) & 60s (MongoDB refresh)
  useEffect(() => {
    if (isCustomTimeActive) return undefined;

    const tickTimer = setInterval(() => {
      setLiveClock(getCurrentLocalClockInfo());
    }, 30_000);

    const refreshTimer = setInterval(() => {
      loadClassrooms();
    }, 60_000);

    return () => {
      clearInterval(tickTimer);
      clearInterval(refreshTimer);
    };
  }, [isCustomTimeActive, loadClassrooms]);

  // Re-evaluate rooms smoothly on live minute ticks (when not viewing a custom simulated time)
  const evaluatedRooms = useMemo(() => {
    if (isCustomTimeActive) {
      return rawClassrooms;
    }
    return rawClassrooms.map((room) =>
      evaluateRoomAtMinute(room, liveClock.minutesOfDay)
    );
  }, [rawClassrooms, isCustomTimeActive, liveClock.minutesOfDay]);

  const summary = useMemo(() => {
    const stats = { total: evaluatedRooms.length, available: 0, occupied: 0, unavailable: 0 };
    for (const r of evaluatedRooms) {
      if (r.status === 'Available') stats.available += 1;
      else if (r.status === 'Occupied') stats.occupied += 1;
      else stats.unavailable += 1;
    }
    return stats;
  }, [evaluatedRooms]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minMinutes = minAvailableFilter ? Number(minAvailableFilter) : 0;

    return evaluatedRooms.filter((room) => {
      if (buildingFilter && room.building !== buildingFilter) return false;
      if (floorFilter !== '' && Number(room.floor) !== Number(floorFilter)) return false;
      if (statusFilter && room.status !== statusFilter) return false;
      if (minMinutes > 0) {
        if (room.status !== 'Available') return false;
        if ((room.availableForMinutes ?? 0) < minMinutes) return false;
      }
      if (q) {
        const text = [
          room.roomCode,
          room.name,
          room.building,
          room.floorLabel,
          room.roomType,
          room.currentClass?.courseCode,
          room.currentClass?.courseName,
          room.nextClass?.courseCode,
          room.nextClass?.courseName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    evaluatedRooms,
    search,
    buildingFilter,
    floorFilter,
    statusFilter,
    minAvailableFilter,
  ]);

  const selectedRoom = useMemo(
    () => evaluatedRooms.find((r) => r._id === selectedRoomId) || null,
    [evaluatedRooms, selectedRoomId]
  );

  const resetFilters = () => {
    setSearch('');
    setBuildingFilter('');
    setFloorFilter('');
    setMinAvailableFilter('');
    setStatusFilter('');
    setCustomDay('');
    setCustomTime('');
  };

  // Admin Classroom Form Handlers
  const openCreateRoom = () => {
    setEditingRoomId(null);
    setRoomForm(EMPTY_ROOM_FORM);
    setRoomFormErrors({});
    setActionError('');
    setShowRoomForm(true);
  };

  const openEditRoom = (room) => {
    setEditingRoomId(room._id);
    setRoomForm({
      roomCode: room.roomCode,
      name: room.name,
      building: room.building,
      floor: String(room.floor),
      capacity: room.capacity ? String(room.capacity) : '',
      roomType: room.roomType || 'Classroom',
    });
    setRoomFormErrors({});
    setActionError('');
    setShowRoomForm(true);
  };

  const validateRoomForm = () => {
    const errs = {};
    if (!roomForm.roomCode.trim() || roomForm.roomCode.trim().length < 2) {
      errs.roomCode = 'Room code is required (min 2 chars).';
    }
    if (!roomForm.name.trim() || roomForm.name.trim().length < 2) {
      errs.name = 'Classroom name is required.';
    }
    if (!roomForm.building.trim() || roomForm.building.trim().length < 2) {
      errs.building = 'Building name is required.';
    }
    const floorNum = Number(roomForm.floor);
    if (roomForm.floor === '' || !Number.isInteger(floorNum)) {
      errs.floor = 'Floor must be a valid integer (e.g. 0 for Ground, 1, 2...).';
    }
    if (roomForm.capacity !== '') {
      const capNum = Number(roomForm.capacity);
      if (!Number.isInteger(capNum) || capNum < 1) {
        errs.capacity = 'Capacity must be a positive integer.';
      }
    }
    setRoomFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!validateRoomForm()) return;

    setSavingRoom(true);
    setActionError('');
    setActionNotice('');

    const payload = {
      roomCode: roomForm.roomCode.trim().toUpperCase(),
      name: roomForm.name.trim(),
      building: roomForm.building.trim(),
      floor: Number(roomForm.floor),
      capacity: roomForm.capacity !== '' ? Number(roomForm.capacity) : null,
      roomType: roomForm.roomType,
    };

    try {
      if (editingRoomId) {
        await updateClassroom(editingRoomId, payload);
        setActionNotice('Classroom details updated.');
      } else {
        await createClassroom(payload);
        setActionNotice('Classroom added. Add timetable slots to enable availability.');
      }
      setShowRoomForm(false);
      setEditingRoomId(null);
      setRoomForm(EMPTY_ROOM_FORM);
      await loadClassrooms();
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (room) => {
    setActionError('');
    setActionNotice('');
    try {
      await deleteClassroom(room._id);
      if (selectedRoomId === room._id) setSelectedRoomId(null);
      setActionNotice(`Removed ${room.roomCode} and its timetable entries.`);
      await loadClassrooms();
    } catch (err) {
      setActionError(extractApiError(err));
    }
  };

  const referenceLabel = isCustomTimeActive
    ? `${DAY_OPTIONS[customDay !== '' ? Number(customDay) : liveClock.dayOfWeek]?.label} at ${customTime || liveClock.timeFormatted}`
    : `${liveClock.dayName}, ${liveClock.timeFormatted} · Auto-updating`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Smart Classroom Availability
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            {referenceLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadClassrooms} loading={loading}>
            Refresh
          </Button>
          {isAdmin && (
            <Button size="sm" onClick={openCreateRoom}>
              Add Classroom
            </Button>
          )}
        </div>
      </div>

      {disclaimer && (
        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Timetable Notice:</span>{' '}
          {disclaimer}
        </div>
      )}

      {actionNotice && <Alert variant="success">{actionNotice}</Alert>}
      {actionError && <Alert variant="error">{actionError}</Alert>}

      {isAdmin && showRoomForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingRoomId ? 'Edit Classroom' : 'Add Classroom'}</CardTitle>
            <CardDescription>
              New classrooms show &ldquo;Schedule unavailable&rdquo; until timetable records are added.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveRoom} className="space-y-3.5">
              <div className="grid gap-3.5 sm:grid-cols-3">
                <Input
                  label="Room Code"
                  name="roomCode"
                  placeholder="e.g., VIB-502"
                  value={roomForm.roomCode}
                  onChange={(e) => setRoomForm((p) => ({ ...p, roomCode: e.target.value }))}
                  error={roomFormErrors.roomCode}
                  required
                />
                <Input
                  label="Classroom Name"
                  name="name"
                  placeholder="e.g., Lecture Room 502"
                  value={roomForm.name}
                  onChange={(e) => setRoomForm((p) => ({ ...p, name: e.target.value }))}
                  error={roomFormErrors.name}
                  required
                />
                <Input
                  label="Building"
                  name="building"
                  placeholder="e.g., Academic Block VIB"
                  value={roomForm.building}
                  onChange={(e) => setRoomForm((p) => ({ ...p, building: e.target.value }))}
                  error={roomFormErrors.building}
                  required
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                <Input
                  label="Floor (0 = Ground)"
                  name="floor"
                  type="number"
                  value={roomForm.floor}
                  onChange={(e) => setRoomForm((p) => ({ ...p, floor: e.target.value }))}
                  error={roomFormErrors.floor}
                  required
                />
                <Select
                  label="Room Type"
                  name="roomType"
                  value={roomForm.roomType}
                  onChange={(e) => setRoomForm((p) => ({ ...p, roomType: e.target.value }))}
                  options={ROOM_TYPE_OPTIONS}
                />
                <Input
                  label="Seating Capacity"
                  name="capacity"
                  type="number"
                  placeholder="Optional"
                  value={roomForm.capacity}
                  onChange={(e) => setRoomForm((p) => ({ ...p, capacity: e.target.value }))}
                  error={roomFormErrors.capacity}
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" loading={savingRoom}>
                  {editingRoomId ? 'Save Changes' : 'Create Classroom'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowRoomForm(false);
                    setEditingRoomId(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!loading && !error && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Classrooms" value={summary.total} tone="orange" />
          <StatCard label="Available Now" value={summary.available} tone="emerald" />
          <StatCard label="Occupied Now" value={summary.occupied} tone="amber" />
          <StatCard label="Schedule Unavailable" value={summary.unavailable} tone="neutral" />
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label="Search"
              placeholder="Room, building, or course..."
              icon={Search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Building"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              placeholder="All buildings"
              options={filtersMeta.buildings}
            />
            <Select
              label="Floor"
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              placeholder="All floors"
              options={filtersMeta.floors.map((f) => ({
                value: String(f.value),
                label: f.label,
              }))}
            />
            <Select
              label="Available Time"
              value={minAvailableFilter}
              onChange={(e) => setMinAvailableFilter(e.target.value)}
              options={MIN_AVAILABLE_OPTIONS}
            />
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All statuses"
              options={['Available', 'Occupied', 'Schedule unavailable']}
            />
            <Select
              label="Check Day (Optional)"
              value={customDay}
              onChange={(e) => setCustomDay(e.target.value)}
              placeholder="Today (Live)"
              options={DAY_OPTIONS.map((d) => ({ value: String(d.value), label: d.label }))}
            />
            <Input
              label="Check At Time (Optional)"
              type="time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button variant="outline" className="w-full" onClick={resetFilters}>
                Reset to Live
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedRoom && (
        <ClassroomSchedulePanel
          classroom={selectedRoom}
          isAdmin={isAdmin}
          initialDayOfWeek={
            customDay !== '' ? Number(customDay) : liveClock.dayOfWeek
          }
          onClose={() => setSelectedRoomId(null)}
          onSchedulesChanged={loadClassrooms}
        />
      )}

      {loading && <PageStateSkeleton />}

      {!loading && error && (
        <Alert variant="error" title="Unable to load classrooms">
          <p>{error}</p>
          <div className="mt-2.5">
            <Button size="sm" variant="outline" onClick={loadClassrooms}>
              Try Again
            </Button>
          </div>
        </Alert>
      )}

      {!loading && !error && filteredRooms.length === 0 && (
        <EmptyState
          title="No classrooms match your filters"
          description={
            evaluatedRooms.length === 0
              ? 'No classrooms are currently stored in MongoDB.'
              : 'Adjust building, floor, or available time filters to view more classrooms.'
          }
          action={
            evaluatedRooms.length > 0 ? (
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Clear Filters
              </Button>
            ) : null
          }
        />
      )}

      {!loading && !error && filteredRooms.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room) => {
            const isSelected = selectedRoomId === room._id;
            return (
              <Card
                key={room._id}
                className={isSelected ? 'border-orange-400 ring-1 ring-orange-200' : ''}
              >
                <CardHeader className="pb-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate">
                        {room.roomCode} &middot; {room.name}
                      </CardTitle>
                      <CardDescription className="mt-0.5 truncate">
                        {room.building} &middot; {room.floorLabel}
                        {room.capacity ? ` · ${room.capacity} seats` : ''}
                      </CardDescription>
                    </div>
                    <ClassroomStatusBadge status={room.status} className="shrink-0" />
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  {room.status === 'Schedule unavailable' ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-600">
                      <p className="font-medium text-slate-800">Schedule unavailable</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        No timetable is stored in MongoDB for this room.
                      </p>
                    </div>
                  ) : room.status === 'Occupied' ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5">
                      <p className="font-medium text-amber-900">
                        Occupied until {room.occupiedUntilFormatted} ({room.availableDurationLabel})
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-amber-800">
                        Current:{' '}
                        {room.currentClass?.courseCode
                          ? `${room.currentClass.courseCode} · `
                          : ''}
                        {room.currentClass?.courseName}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5">
                      <p className="font-medium text-emerald-900">
                        {room.availableUntilFormatted
                          ? `Available for ${room.availableDurationLabel}`
                          : room.availableDurationLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-800">
                        {room.todaySchedules?.some((s) => s.status === 'Cancelled')
                          ? 'Includes cancelled slot(s) freed on timetable'
                          : 'Based on published timetable'}
                      </p>
                    </div>
                  )}

                  {room.hasTimetable && (
                    <div className="space-y-0.5 border-t border-slate-100 pt-2">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Next Scheduled Class
                      </p>
                      <p className="truncate text-xs text-slate-700">
                        {formatNextClassLine(room.nextClass)}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <Button
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() =>
                        setSelectedRoomId((prev) => (prev === room._id ? null : room._id))
                      }
                    >
                      {isAdmin
                        ? isSelected
                          ? 'Hide Schedule'
                          : 'Manage Schedule'
                        : isSelected
                          ? 'Hide Timetable'
                          : 'View Timetable'}
                    </Button>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditRoom(room)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDeleteRoom(room)}
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
