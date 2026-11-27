import { api } from './api.js';

export async function fetchCampusInfo(params = {}) {
  const { data } = await api.get('/campus-info', { params });
  return data;
}

export async function createCampusInfo(payload) {
  const { data } = await api.post('/campus-info', payload);
  return data;
}

export async function updateCampusInfo(id, payload) {
  const { data } = await api.put(`/campus-info/${encodeURIComponent(id)}`, payload);
  return data;
}

export async function deleteCampusInfo(id) {
  const { data } = await api.delete(`/campus-info/${encodeURIComponent(id)}`);
  return data;
}
