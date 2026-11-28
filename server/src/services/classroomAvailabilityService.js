export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TIMETABLE_DISCLAIMER =
  'Availability is calculated strictly from classroom timetables stored in MongoDB, not real-time physical occupancy sensors.';

/**
 * Parses a 24-hour HH:MM string into minutes since midnight.
 */
export function parseTimeToMinutes(timeStr, { allow24 = false } = {}) {
  if (typeof timeStr !== 'string') return null;
  const trimmed = timeStr.trim();
  if (allow24 && trimmed === '24:00') return 1440;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Formats minutes since midnight into 24-hour HH:MM.
 */
export function minutesToHHMM(totalMinutes) {
  const clamped = Math.max(0, Math.min(1440, Math.floor(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Formats HH:MM 24-hour string into a readable 12-hour label (e.g. "2:30 PM").
 */
export function formatTime12h(timeStr) {
  const minutes = parseTimeToMinutes(timeStr, { allow24: true });
  if (minutes === null) return timeStr || '';
  if (minutes === 1440) return '12:00 AM';
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

/**
 * Formats a minute duration into a concise label (e.g. "1h 25m" or "45m").
 */
export function formatDurationMinutes(minutes) {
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

/**
 * Formats floor integer into readable label.
 */
export function formatFloorLabel(floor) {
  const num = Number(floor);
  if (!Number.isInteger(num)) return String(floor ?? '');
  if (num === 0) return 'Ground Floor';
  if (num < 0) return `Basement ${Math.abs(num)}`;
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th Floor`;
  switch (num % 10) {
    case 1:
      return `${num}st Floor`;
    case 2:
      return `${num}nd Floor`;
    case 3:
      return `${num}rd Floor`;
    default:
      return `${num}th Floor`;
  }
}

/**
 * Resolves the reference dayOfWeek and minutesOfDay from query params or timezone offset.
 * Note: Date.prototype.getTimezoneOffset() returns UTC minus local time in minutes (e.g. -330 for IST).
 */
export function resolveReferenceTime({
  dayOfWeek,
  time,
  tzOffsetMinutes,
  now = new Date(),
} = {}) {
  const baseDate = now instanceof Date ? now : new Date(now);
  let localDate = baseDate;

  const parsedOffset =
    tzOffsetMinutes !== undefined && tzOffsetMinutes !== '' && tzOffsetMinutes !== null
      ? Number(tzOffsetMinutes)
      : null;

  if (parsedOffset !== null && Number.isFinite(parsedOffset) && Math.abs(parsedOffset) <= 840) {
    // Shift UTC timestamp to represent the caller's local wall-clock in UTC fields
    const shifted = new Date(baseDate.getTime() - parsedOffset * 60_000);
    localDate = shifted;
  }

  const useUtcFields =
    parsedOffset !== null && Number.isFinite(parsedOffset) && Math.abs(parsedOffset) <= 840;

  let resolvedDay = useUtcFields ? localDate.getUTCDay() : localDate.getDay();
  let resolvedMinutes = useUtcFields
    ? localDate.getUTCHours() * 60 + localDate.getUTCMinutes()
    : localDate.getHours() * 60 + localDate.getMinutes();

  const hasCustomDay =
    dayOfWeek !== undefined && dayOfWeek !== '' && dayOfWeek !== null;
  if (hasCustomDay) {
    const parsedDay = Number(dayOfWeek);
    if (Number.isInteger(parsedDay) && parsedDay >= 0 && parsedDay <= 6) {
      resolvedDay = parsedDay;
    }
  }

  const hasCustomTime = typeof time === 'string' && time.trim() !== '';
  if (hasCustomTime) {
    const parsedTime = parseTimeToMinutes(time.trim());
    if (parsedTime !== null) {
      resolvedMinutes = parsedTime;
    }
  }

  const hhmm = minutesToHHMM(resolvedMinutes);
  return {
    dayOfWeek: resolvedDay,
    dayName: DAY_NAMES[resolvedDay],
    shortDayName: SHORT_DAY_NAMES[resolvedDay],
    minutesOfDay: resolvedMinutes,
    time: hhmm,
    timeFormatted: formatTime12h(hhmm),
    isCustomTime: Boolean(hasCustomDay || hasCustomTime),
  };
}

function serializeScheduleSummary(slot, dayOffset = 0) {
  if (!slot) return null;
  return {
    _id: slot._id,
    courseCode: slot.courseCode || '',
    courseName: slot.courseName,
    instructor: slot.instructor || '',
    dayOfWeek: slot.dayOfWeek,
    dayName: DAY_NAMES[slot.dayOfWeek],
    shortDayName: SHORT_DAY_NAMES[slot.dayOfWeek],
    startTime: slot.startTime,
    endTime: slot.endTime,
    startTimeFormatted: formatTime12h(slot.startTime),
    endTimeFormatted: formatTime12h(slot.endTime),
    startMinutes: slot.startMinutes,
    endMinutes: slot.endMinutes,
    status: slot.status,
    cancellationReason: slot.cancellationReason || '',
    dayOffset,
    isToday: dayOffset === 0,
  };
}

/**
 * Finds the next scheduled (non-cancelled) class after the given reference time,
 * checking later today first and then upcoming days in the weekly timetable.
 */
function findNextScheduledClass(allSchedules, dayOfWeek, afterMinutes, { excludeId = null } = {}) {
  const scheduled = allSchedules.filter(
    (s) => s.status === 'Scheduled' && (!excludeId || String(s._id) !== String(excludeId))
  );

  // Check remaining classes today
  const laterToday = scheduled
    .filter((s) => s.dayOfWeek === dayOfWeek && s.startMinutes >= afterMinutes)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  if (laterToday.length > 0) {
    return serializeScheduleSummary(laterToday[0], 0);
  }

  // Check upcoming days (+1..+7 wraps back to same day next week if needed)
  for (let offset = 1; offset <= 7; offset += 1) {
    const targetDay = (dayOfWeek + offset) % 7;
    const daySlots = scheduled
      .filter((s) => s.dayOfWeek === targetDay)
      .sort((a, b) => a.startMinutes - b.startMinutes);

    if (daySlots.length > 0) {
      return serializeScheduleSummary(daySlots[0], offset);
    }
  }

  return null;
}

/**
 * Computes availability for a single classroom strictly from its MongoDB timetable records.
 */
export function calculateClassroomAvailability(classroom, schedules = [], referenceTime) {
  const ref = referenceTime || resolveReferenceTime();
  const baseRoom =
    typeof classroom.toObject === 'function' ? classroom.toObject() : { ...classroom };

  const sortedAll = [...schedules].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startMinutes - b.startMinutes
  );

  const todaySchedules = sortedAll
    .filter((s) => s.dayOfWeek === ref.dayOfWeek)
    .map((s) => serializeScheduleSummary(s, 0));

  // Strict requirement: If no timetable exists in MongoDB, report "Schedule unavailable"
  if (sortedAll.length === 0) {
    return {
      ...baseRoom,
      floorLabel: formatFloorLabel(baseRoom.floor),
      status: 'Schedule unavailable',
      hasTimetable: false,
      totalScheduleCount: 0,
      availabilitySource: 'timetable',
      availableForMinutes: null,
      availableUntil: null,
      availableUntilFormatted: null,
      availableDurationLabel: 'Schedule unavailable',
      occupiedUntil: null,
      occupiedUntilFormatted: null,
      minutesUntilFree: null,
      currentClass: null,
      nextClass: null,
      todaySchedules: [],
    };
  }

  const activeToday = sortedAll.filter(
    (s) => s.dayOfWeek === ref.dayOfWeek && s.status === 'Scheduled'
  );

  const activeCurrent = activeToday.find(
    (s) => s.startMinutes <= ref.minutesOfDay && ref.minutesOfDay < s.endMinutes
  );

  if (activeCurrent) {
    const minutesUntilFree = Math.max(0, activeCurrent.endMinutes - ref.minutesOfDay);
    const nextClass = findNextScheduledClass(
      sortedAll,
      ref.dayOfWeek,
      activeCurrent.endMinutes,
      { excludeId: activeCurrent._id }
    );

    return {
      ...baseRoom,
      floorLabel: formatFloorLabel(baseRoom.floor),
      status: 'Occupied',
      hasTimetable: true,
      totalScheduleCount: sortedAll.length,
      availabilitySource: 'timetable',
      availableForMinutes: 0,
      availableUntil: null,
      availableUntilFormatted: null,
      availableDurationLabel: `Free in ${formatDurationMinutes(minutesUntilFree)}`,
      occupiedUntil: activeCurrent.endTime,
      occupiedUntilFormatted: formatTime12h(activeCurrent.endTime),
      minutesUntilFree,
      currentClass: serializeScheduleSummary(activeCurrent, 0),
      nextClass,
      todaySchedules,
    };
  }

  const nextToday = activeToday.find((s) => s.startMinutes > ref.minutesOfDay) || null;

  if (nextToday) {
    const availableForMinutes = Math.max(0, nextToday.startMinutes - ref.minutesOfDay);
    return {
      ...baseRoom,
      floorLabel: formatFloorLabel(baseRoom.floor),
      status: 'Available',
      hasTimetable: true,
      totalScheduleCount: sortedAll.length,
      availabilitySource: 'timetable',
      availableForMinutes,
      availableUntil: nextToday.startTime,
      availableUntilFormatted: formatTime12h(nextToday.startTime),
      availableDurationLabel: `${formatDurationMinutes(availableForMinutes)} (until ${formatTime12h(nextToday.startTime)})`,
      occupiedUntil: null,
      occupiedUntilFormatted: null,
      minutesUntilFree: 0,
      currentClass: null,
      nextClass: serializeScheduleSummary(nextToday, 0),
      todaySchedules,
    };
  }

  // No active classes remaining today; classroom has a timetable in MongoDB so it is free for rest of today
  const remainingTodayMinutes = Math.max(0, 1440 - ref.minutesOfDay);
  const nextUpcoming = findNextScheduledClass(sortedAll, ref.dayOfWeek, ref.minutesOfDay);

  return {
    ...baseRoom,
    floorLabel: formatFloorLabel(baseRoom.floor),
    status: 'Available',
    hasTimetable: true,
    totalScheduleCount: sortedAll.length,
    availabilitySource: 'timetable',
    availableForMinutes: remainingTodayMinutes,
    availableUntil: null,
    availableUntilFormatted: null,
    availableDurationLabel:
      todaySchedules.length === 0 ? 'Free all day (per timetable)' : 'Free rest of today',
    occupiedUntil: null,
    occupiedUntilFormatted: null,
    minutesUntilFree: 0,
    currentClass: null,
    nextClass: nextUpcoming,
    todaySchedules,
  };
}

/**
 * Filters calculated classroom availability items and computes summary stats & filter metadata.
 */
export function filterAndSummarizeClassrooms(items = [], filters = {}) {
  const buildingSet = new Set();
  const floorSet = new Set();

  const summary = {
    total: items.length,
    available: 0,
    occupied: 0,
    scheduleUnavailable: 0,
  };

  for (const item of items) {
    if (item.building) buildingSet.add(item.building);
    if (Number.isInteger(item.floor)) floorSet.add(item.floor);
    if (item.status === 'Available') summary.available += 1;
    else if (item.status === 'Occupied') summary.occupied += 1;
    else summary.scheduleUnavailable += 1;
  }

  const buildingFilter =
    typeof filters.building === 'string' ? filters.building.trim().toLowerCase() : '';
  const hasFloorFilter =
    filters.floor !== undefined && filters.floor !== '' && filters.floor !== null;
  const floorFilter = hasFloorFilter ? Number(filters.floor) : null;
  const statusFilter = typeof filters.status === 'string' ? filters.status.trim() : '';
  const hasMinAvail =
    filters.minAvailableMinutes !== undefined &&
    filters.minAvailableMinutes !== '' &&
    filters.minAvailableMinutes !== null;
  const minAvailableMinutes = hasMinAvail ? Number(filters.minAvailableMinutes) : null;
  const searchFilter =
    typeof filters.search === 'string' ? filters.search.trim().toLowerCase() : '';

  const filtered = items.filter((item) => {
    if (buildingFilter && item.building.toLowerCase() !== buildingFilter) {
      return false;
    }
    if (hasFloorFilter && Number.isInteger(floorFilter) && item.floor !== floorFilter) {
      return false;
    }
    if (statusFilter && item.status !== statusFilter) {
      return false;
    }
    if (
      hasMinAvail &&
      Number.isFinite(minAvailableMinutes) &&
      minAvailableMinutes > 0
    ) {
      if (item.status !== 'Available') return false;
      if ((item.availableForMinutes ?? 0) < minAvailableMinutes) return false;
    }
    if (searchFilter) {
      const haystack = [
        item.roomCode,
        item.name,
        item.building,
        item.floorLabel,
        item.roomType,
        item.currentClass?.courseCode,
        item.currentClass?.courseName,
        item.nextClass?.courseCode,
        item.nextClass?.courseName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchFilter)) return false;
    }
    return true;
  });

  const buildings = Array.from(buildingSet).sort((a, b) => a.localeCompare(b));
  const floors = Array.from(floorSet)
    .sort((a, b) => a - b)
    .map((f) => ({ value: f, label: formatFloorLabel(f) }));

  return {
    classrooms: filtered,
    summary,
    filtersMeta: {
      buildings,
      floors,
    },
  };
}
