import { api } from './api.js';

export async function fetchClassroomsAvailability(params = {}) {
  const cleanParams = {
    tzOffsetMinutes: new Date().getTimezoneOffset(),
    ...Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== '' && value !== null
      )
    ),
  };
  const { data } = await api.get('/classrooms', { params: cleanParams });
  return data;
}

export async function fetchClassroomSchedules(classroomId) {
  const { data } = await api.get(
    `/classrooms/${encodeURIComponent(classroomId)}/schedules`
  );
  return data;
}

export async function createClassroom(payload) {
  const { data } = await api.post('/classrooms', payload);
  return data;
}

export async function updateClassroom(classroomId, payload) {
  const { data } = await api.put(
    `/classrooms/${encodeURIComponent(classroomId)}`,
    payload
  );
  return data;
}

export async function deleteClassroom(classroomId) {
  const { data } = await api.delete(`/classrooms/${encodeURIComponent(classroomId)}`);
  return data;
}

export async function addClassroomSchedule(classroomId, payload) {
  const { data } = await api.post(
    `/classrooms/${encodeURIComponent(classroomId)}/schedules`,
    payload
  );
  return data;
}

export async function updateClassroomSchedule(scheduleId, payload) {
  const { data } = await api.put(
    `/classrooms/schedules/${encodeURIComponent(scheduleId)}`,
    payload
  );
  return data;
}

export async function cancelClassroomSchedule(scheduleId, cancellationReason = '') {
  const { data } = await api.patch(
    `/classrooms/schedules/${encodeURIComponent(scheduleId)}/cancel`,
    { cancellationReason }
  );
  return data;
}

export async function restoreClassroomSchedule(scheduleId) {
  const { data } = await api.patch(
    `/classrooms/schedules/${encodeURIComponent(scheduleId)}/restore`
  );
  return data;
}

export async function deleteClassroomSchedule(scheduleId) {
  const { data } = await api.delete(
    `/classrooms/schedules/${encodeURIComponent(scheduleId)}`
  );
  return data;
}
