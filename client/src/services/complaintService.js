import { api } from './api.js';

export async function createComplaint({
  title,
  description,
  location,
  qrToken,
  category,
  priority,
  assignedDepartment,
  aiAnalysis,
  image,
}) {
  const formData = new FormData();
  formData.append('title', title);
  formData.append('description', description);
  formData.append('location', location);
  if (qrToken) formData.append('qrToken', qrToken);
  formData.append('category', category);
  if (priority) formData.append('priority', priority);
  if (assignedDepartment) formData.append('assignedDepartment', assignedDepartment);
  if (aiAnalysis) formData.append('aiAnalysis', JSON.stringify(aiAnalysis));
  if (image) {
    formData.append('image', image);
  }

  const { data } = await api.post('/complaints', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function fetchMyComplaints(params = {}) {
  const { data } = await api.get('/complaints/my', { params });
  return data;
}

export async function fetchAllComplaints(params = {}) {
  const { data } = await api.get('/complaints', { params });
  return data;
}

export async function fetchComplaintById(id) {
  const { data } = await api.get(`/complaints/${encodeURIComponent(id)}`);
  return data;
}

export async function updateComplaintStatus(id, payload) {
  const { data } = await api.patch(`/complaints/${encodeURIComponent(id)}/status`, payload);
  return data;
}
