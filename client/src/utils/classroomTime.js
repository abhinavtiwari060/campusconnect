export const DAY_OPTIONS = [
  { value: 0, label: 'Sunday', short: 'Sun' },
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
];

export const ROOM_TYPE_OPTIONS = [
  'Classroom',
  'Lecture Hall',
  'Seminar Room',
  'Computer Lab',
  'Tutorial Room',
];

export const MIN_AVAILABLE_OPTIONS = [
  { value: '', label: 'Any availability' },
  { value: '1', label: 'Available now' },
  { value: '30', label: 'Available 30+ min' },
  { value: '60', label: 'Available 1+ hour' },
  { value: '120', label: 'Available 2+ hours' },
];

export function formatTime12h(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return '';
  if (timeStr === '24:00') return '12:00 AM';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) {
    return '';
  }
  const safe = Math.max(0, Math.floor(Number(minutes)));
  if (safe === 0) return '0m';
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

export function getCurrentLocalClockInfo(now = new Date()) {
  const dayOfWeek = now.getDay();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const hhmm = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const dayMeta = DAY_OPTIONS[dayOfWeek];
  return {
    dayOfWeek,
    dayName: dayMeta.label,
    shortDayName: dayMeta.short,
    minutesOfDay: hours * 60 + minutes,
    time: hhmm,
    timeFormatted: formatTime12h(hhmm),
  };
}

/**
 * Re-evaluates a room's live availability status on the client for the current local minute
 * using the timetable data fetched from MongoDB, keeping counters smooth between API polls.
 */
export function evaluateRoomAtMinute(room, minutesOfDay) {
  if (!room.hasTimetable) {
    return room;
  }

  const todaySchedules = Array.isArray(room.todaySchedules) ? room.todaySchedules : [];
  const activeToday = todaySchedules
    .filter((s) => s.status === 'Scheduled')
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const currentClass = activeToday.find(
    (s) => s.startMinutes <= minutesOfDay && minutesOfDay < s.endMinutes
  );

  if (currentClass) {
    const minutesUntilFree = Math.max(0, currentClass.endMinutes - minutesOfDay);
    const laterToday = activeToday.find(
      (s) =>
        s.startMinutes >= currentClass.endMinutes &&
        String(s._id) !== String(currentClass._id)
    );
    return {
      ...room,
      status: 'Occupied',
      availableForMinutes: 0,
      availableUntil: null,
      availableUntilFormatted: null,
      availableDurationLabel: `Free in ${formatDuration(minutesUntilFree)}`,
      occupiedUntil: currentClass.endTime,
      occupiedUntilFormatted: formatTime12h(currentClass.endTime),
      minutesUntilFree,
      currentClass,
      nextClass: laterToday || (room.nextClass && !room.nextClass.isToday ? room.nextClass : null),
    };
  }

  const nextToday = activeToday.find((s) => s.startMinutes > minutesOfDay) || null;
  if (nextToday) {
    const availableForMinutes = Math.max(0, nextToday.startMinutes - minutesOfDay);
    return {
      ...room,
      status: 'Available',
      availableForMinutes,
      availableUntil: nextToday.startTime,
      availableUntilFormatted: formatTime12h(nextToday.startTime),
      availableDurationLabel: `${formatDuration(availableForMinutes)} (until ${formatTime12h(nextToday.startTime)})`,
      occupiedUntil: null,
      occupiedUntilFormatted: null,
      minutesUntilFree: 0,
      currentClass: null,
      nextClass: nextToday,
    };
  }

  const remainingTodayMinutes = Math.max(0, 1440 - minutesOfDay);
  return {
    ...room,
    status: 'Available',
    availableForMinutes: remainingTodayMinutes,
    availableUntil: null,
    availableUntilFormatted: null,
    availableDurationLabel:
      todaySchedules.length === 0 ? 'Free all day (per timetable)' : 'Free rest of today',
    occupiedUntil: null,
    occupiedUntilFormatted: null,
    minutesUntilFree: 0,
    currentClass: null,
    nextClass: room.nextClass && !room.nextClass.isToday ? room.nextClass : null,
  };
}

export function formatNextClassLine(nextClass) {
  if (!nextClass) return 'No upcoming classes in timetable';
  const title = nextClass.courseCode
    ? `${nextClass.courseCode} · ${nextClass.courseName}`
    : nextClass.courseName;
  const when = nextClass.isToday
    ? nextClass.startTimeFormatted || formatTime12h(nextClass.startTime)
    : `${nextClass.shortDayName || ''} ${nextClass.startTimeFormatted || formatTime12h(nextClass.startTime)}`;
  return `${when} — ${title}`;
}
