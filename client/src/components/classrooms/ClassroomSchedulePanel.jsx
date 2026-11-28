import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  addClassroomSchedule,
  cancelClassroomSchedule,
  deleteClassroomSchedule,
  fetchClassroomSchedules,
  restoreClassroomSchedule,
  updateClassroomSchedule,
} from '../../services/classroomService.js';
import { extractApiError } from '../../services/api.js';
import { DAY_OPTIONS, formatTime12h } from '../../utils/classroomTime.js';
import { Alert } from '../ui/Alert.jsx';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';
import { Spinner } from '../ui/Spinner.jsx';

const createEmptyScheduleForm = (defaultDay = 1) => ({
  dayOfWeek: String(defaultDay),
  startTime: '09:00',
  endTime: '10:30',
  courseCode: '',
  courseName: '',
  instructor: '',
});

export function ClassroomSchedulePanel({
  classroom,
  isAdmin = false,
  initialDayOfWeek = 1,
  onClose,
  onSchedulesChanged,
}) {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDay, setSelectedDay] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [form, setForm] = useState(() => createEmptyScheduleForm(initialDayOfWeek));
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const loadSchedules = useCallback(async () => {
    if (!classroom?._id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchClassroomSchedules(classroom._id);
      setSchedules(data.schedules || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [classroom?._id]);

  useEffect(() => {
    loadSchedules();
    setShowForm(false);
    setEditingScheduleId(null);
    setCancelTargetId(null);
    setNotice('');
    setActionError('');
  }, [loadSchedules]);

  const filteredSchedules = useMemo(() => {
    if (selectedDay === 'all') return schedules;
    return schedules.filter((s) => Number(s.dayOfWeek) === Number(selectedDay));
  }, [schedules, selectedDay]);

  const openAddForm = () => {
    const defaultDay = selectedDay === 'all' ? initialDayOfWeek : Number(selectedDay);
    setEditingScheduleId(null);
    setForm(createEmptyScheduleForm(defaultDay));
    setFormErrors({});
    setActionError('');
    setShowForm(true);
  };

  const openEditForm = (slot) => {
    setEditingScheduleId(slot._id);
    setForm({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: slot.startTime,
      endTime: slot.endTime,
      courseCode: slot.courseCode || '',
      courseName: slot.courseName || '',
      instructor: slot.instructor || '',
    });
    setFormErrors({});
    setActionError('');
    setShowForm(true);
  };

  const validateScheduleForm = () => {
    const errs = {};
    if (!form.courseName.trim() || form.courseName.trim().length < 2) {
      errs.courseName = 'Course or session name is required.';
    }
    if (!form.startTime) errs.startTime = 'Start time is required.';
    if (!form.endTime) errs.endTime = 'End time is required.';
    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      errs.endTime = 'End time must be after start time.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const notifyParent = () => {
    if (typeof onSchedulesChanged === 'function') {
      onSchedulesChanged();
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!validateScheduleForm()) return;

    setSaving(true);
    setActionError('');
    setNotice('');

    const payload = {
      dayOfWeek: Number(form.dayOfWeek),
      startTime: form.startTime,
      endTime: form.endTime,
      courseCode: form.courseCode.trim(),
      courseName: form.courseName.trim(),
      instructor: form.instructor.trim(),
    };

    try {
      if (editingScheduleId) {
        await updateClassroomSchedule(editingScheduleId, payload);
        setNotice('Class schedule updated.');
      } else {
        await addClassroomSchedule(classroom._id, payload);
        setNotice('Class schedule added.');
      }
      setShowForm(false);
      setEditingScheduleId(null);
      await loadSchedules();
      notifyParent();
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelClass = async (scheduleId) => {
    setActionBusyId(scheduleId);
    setActionError('');
    setNotice('');
    try {
      await cancelClassroomSchedule(scheduleId, cancelReason.trim());
      setCancelTargetId(null);
      setCancelReason('');
      setNotice('Class session marked as cancelled. Room availability updated.');
      await loadSchedules();
      notifyParent();
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRestoreClass = async (scheduleId) => {
    setActionBusyId(scheduleId);
    setActionError('');
    setNotice('');
    try {
      await restoreClassroomSchedule(scheduleId);
      setNotice('Class session restored to Scheduled.');
      await loadSchedules();
      notifyParent();
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    setActionBusyId(scheduleId);
    setActionError('');
    setNotice('');
    try {
      await deleteClassroomSchedule(scheduleId);
      setNotice('Schedule entry removed.');
      await loadSchedules();
      notifyParent();
    } catch (err) {
      setActionError(extractApiError(err));
    } finally {
      setActionBusyId(null);
    }
  };

  if (!classroom) return null;

  return (
    <Card className="border-orange-200">
      <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>
              {classroom.roomCode} &middot; {classroom.name}
            </CardTitle>
            <Badge variant="info">{classroom.roomType || 'Classroom'}</Badge>
          </div>
          <CardDescription className="mt-0.5">
            {classroom.building} &middot; {classroom.floorLabel}
            {classroom.capacity ? ` · ${classroom.capacity} seats` : ''}
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button size="sm" onClick={openAddForm}>
              Add Schedule
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onClose} aria-label="Close timetable">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Close</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {notice && <Alert variant="success">{notice}</Alert>}
        {actionError && <Alert variant="error">{actionError}</Alert>}

        {isAdmin && showForm && (
          <form
            onSubmit={handleSaveSchedule}
            className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-slate-900">
                {editingScheduleId ? 'Edit Schedule Slot' : 'Add Schedule Slot'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingScheduleId(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label="Day of Week"
                name="dayOfWeek"
                value={form.dayOfWeek}
                onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: e.target.value }))}
                options={DAY_OPTIONS.map((d) => ({ value: String(d.value), label: d.label }))}
                required
              />
              <Input
                label="Start Time"
                name="startTime"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                error={formErrors.startTime}
                required
              />
              <Input
                label="End Time"
                name="endTime"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                error={formErrors.endTime}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Course Code"
                name="courseCode"
                placeholder="e.g. CS301"
                value={form.courseCode}
                onChange={(e) => setForm((p) => ({ ...p, courseCode: e.target.value }))}
              />
              <Input
                label="Course / Session Name"
                name="courseName"
                placeholder="e.g. Operating Systems"
                value={form.courseName}
                onChange={(e) => setForm((p) => ({ ...p, courseName: e.target.value }))}
                error={formErrors.courseName}
                required
              />
              <Input
                label="Instructor"
                name="instructor"
                placeholder="e.g. Dr. A. Mehta"
                value={form.instructor}
                onChange={(e) => setForm((p) => ({ ...p, instructor: e.target.value }))}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" loading={saving}>
                {editingScheduleId ? 'Save Changes' : 'Create Schedule'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingScheduleId(null);
                }}
              >
                Discard
              </Button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDay('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              selectedDay === 'all'
                ? 'bg-orange-500 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Days ({schedules.length})
          </button>
          {DAY_OPTIONS.map((day) => {
            const count = schedules.filter((s) => s.dayOfWeek === day.value).length;
            return (
              <button
                key={day.value}
                type="button"
                onClick={() => setSelectedDay(String(day.value))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selectedDay === String(day.value)
                    ? 'bg-orange-500 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {day.short}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="py-6">
            <Spinner label="Loading timetable..." />
          </div>
        )}

        {!loading && error && <Alert variant="error">{error}</Alert>}

        {!loading && !error && filteredSchedules.length === 0 && (
          <EmptyState
            title="Schedule unavailable"
            description={
              schedules.length === 0
                ? 'No timetable records are stored in MongoDB for this classroom yet.'
                : 'No classes are scheduled on the selected day.'
            }
          />
        )}

        {!loading && !error && filteredSchedules.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5">Day</th>
                  <th className="px-3.5 py-2.5">Time</th>
                  <th className="px-3.5 py-2.5">Class / Session</th>
                  <th className="px-3.5 py-2.5">Instructor</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  {isAdmin && <th className="px-3.5 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredSchedules.map((slot) => {
                  const dayLabel = DAY_OPTIONS[slot.dayOfWeek]?.label || slot.dayOfWeek;
                  const isCancelled = slot.status === 'Cancelled';
                  const isBusy = actionBusyId === slot._id;

                  return (
                    <tr key={slot._id} className={isCancelled ? 'bg-slate-50/70' : ''}>
                      <td className="px-3.5 py-2.5 text-xs font-medium text-slate-700">
                        {dayLabel}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                        {formatTime12h(slot.startTime)} &ndash; {formatTime12h(slot.endTime)}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p
                          className={`text-[13px] font-medium ${
                            isCancelled ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {slot.courseCode ? `${slot.courseCode} · ` : ''}
                          {slot.courseName}
                        </p>
                        {isCancelled && slot.cancellationReason && (
                          <p className="text-[11px] text-slate-500">
                            Reason: {slot.cancellationReason}
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-slate-600">
                        {slot.instructor || '—'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Badge variant={isCancelled ? 'danger' : 'success'}>
                          {slot.status}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td className="px-3.5 py-2.5 text-right">
                          {cancelTargetId === slot._id ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <input
                                type="text"
                                placeholder="Reason (optional)"
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                className="h-7 w-36 rounded-md border border-slate-200 px-2 text-xs focus:border-orange-500 focus:outline-none"
                              />
                              <Button
                                size="sm"
                                variant="danger"
                                loading={isBusy}
                                onClick={() => handleCancelClass(slot._id)}
                              >
                                Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setCancelTargetId(null);
                                  setCancelReason('');
                                }}
                              >
                                Back
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditForm(slot)}
                              >
                                Edit
                              </Button>
                              {isCancelled ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  loading={isBusy}
                                  onClick={() => handleRestoreClass(slot._id)}
                                >
                                  Restore
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setCancelTargetId(slot._id);
                                    setCancelReason('');
                                  }}
                                >
                                  Cancel
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                loading={isBusy}
                                onClick={() => handleDeleteSchedule(slot._id)}
                              >
                                Delete
                              </Button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
