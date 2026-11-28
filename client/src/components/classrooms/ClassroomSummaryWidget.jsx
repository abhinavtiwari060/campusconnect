import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchClassroomsAvailability } from '../../services/classroomService.js';
import { extractApiError } from '../../services/api.js';
import {
  evaluateRoomAtMinute,
  formatNextClassLine,
  getCurrentLocalClockInfo,
} from '../../utils/classroomTime.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card.jsx';
import { ClassroomStatusBadge } from './ClassroomStatusBadge.jsx';

export function ClassroomSummaryWidget({ portal = 'student' }) {
  const [rawRooms, setRawRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clock, setClock] = useState(() => getCurrentLocalClockInfo());

  const targetPath = portal === 'admin' ? '/admin/classrooms' : '/student/classrooms';

  const loadAvailability = useCallback(async () => {
    try {
      const data = await fetchClassroomsAvailability();
      setRawRooms(data.classrooms || []);
      setClock(getCurrentLocalClockInfo());
      setError('');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAvailability();
    const apiTimer = setInterval(loadAvailability, 60_000);
    const clockTimer = setInterval(() => {
      setClock(getCurrentLocalClockInfo());
    }, 30_000);

    return () => {
      clearInterval(apiTimer);
      clearInterval(clockTimer);
    };
  }, [loadAvailability]);

  const liveRooms = useMemo(
    () => rawRooms.map((room) => evaluateRoomAtMinute(room, clock.minutesOfDay)),
    [rawRooms, clock.minutesOfDay]
  );

  const summary = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let unavailable = 0;
    for (const r of liveRooms) {
      if (r.status === 'Available') available += 1;
      else if (r.status === 'Occupied') occupied += 1;
      else unavailable += 1;
    }
    return { total: liveRooms.length, available, occupied, unavailable };
  }, [liveRooms]);

  const highlightedRooms = useMemo(() => {
    const availableFirst = [...liveRooms].sort((a, b) => {
      const rank = { Available: 0, Occupied: 1, 'Schedule unavailable': 2 };
      const diff = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
      if (diff !== 0) return diff;
      return (b.availableForMinutes ?? -1) - (a.availableForMinutes ?? -1);
    });
    return availableFirst.slice(0, 4);
  }, [liveRooms]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Classroom Availability</CardTitle>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Timetable status &middot; {clock.shortDayName}, {clock.timeFormatted}
          </p>
        </div>
        <Link
          to={targetPath}
          className="text-xs font-medium text-orange-600 hover:text-orange-700"
        >
          {portal === 'admin' ? 'Manage schedules' : 'Find rooms'}
        </Link>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading && (
          <p className="text-xs text-slate-500">Checking classroom timetables...</p>
        )}

        {!loading && error && (
          <p className="text-xs text-red-600">{error}</p>
        )}

        {!loading && !error && liveRooms.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
            No classrooms configured in the database yet.{' '}
            {portal === 'admin' && (
              <Link to={targetPath} className="font-medium text-orange-600 hover:underline">
                Add classrooms &amp; timetables
              </Link>
            )}
          </div>
        )}

        {!loading && !error && liveRooms.length > 0 && (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="text-base font-semibold text-emerald-700">{summary.available}</p>
                <p className="text-[11px] text-slate-500">Available</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="text-base font-semibold text-amber-700">{summary.occupied}</p>
                <p className="text-[11px] text-slate-500">Occupied</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="text-base font-semibold text-slate-700">
                  {summary.unavailable}
                </p>
                <p className="text-[11px] text-slate-500">No Schedule</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {highlightedRooms.map((room) => (
                <div
                  key={room._id}
                  className="flex flex-col justify-between gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {room.roomCode} &middot; {room.building} ({room.floorLabel})
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {room.status === 'Schedule unavailable'
                        ? 'Schedule unavailable — no timetable stored'
                        : room.status === 'Occupied'
                          ? `${room.currentClass?.courseName || 'In session'} · Ends ${room.occupiedUntilFormatted}`
                          : room.availableUntilFormatted
                            ? `Available for ${room.availableDurationLabel} · Next: ${formatNextClassLine(room.nextClass)}`
                            : `${room.availableDurationLabel} · Next: ${formatNextClassLine(room.nextClass)}`}
                    </p>
                  </div>
                  <ClassroomStatusBadge
                    status={room.status}
                    className="self-start sm:self-center shrink-0"
                  />
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-400">
              Calculated from MongoDB classroom timetables, not physical occupancy sensors.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
