import { api } from './api.js';

export async function fetchLostFoundItems(params = {}) {
  const { data } = await api.get('/lost-found', { params });
  return data;
}

export async function createLostFoundItem({
  itemName,
  description,
  itemType,
  category,
  location,
  image,
}) {
  const formData = new FormData();
  formData.append('itemName', itemName);
  formData.append('description', description);
  formData.append('itemType', itemType);
  formData.append('category', category);
  formData.append('location', location);
  if (image) {
    formData.append('image', image);
  }

  const { data } = await api.post('/lost-found', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function requestLostFoundConnect(id, note) {
  const { data } = await api.post(`/lost-found/${encodeURIComponent(id)}/connect`, {
    note,
  });
  return data;
}

export async function flagLostFoundItem(id, reason) {
  const { data } = await api.post(`/lost-found/${encodeURIComponent(id)}/flag`, {
    reason,
  });
  return data;
}

export async function updateLostFoundStatus(id, status) {
  const { data } = await api.patch(`/lost-found/${encodeURIComponent(id)}/status`, {
    status,
  });
  return data;
}

export async function fetchLostFoundMatches(id) {
  const { data } = await api.get(`/lost-found/${encodeURIComponent(id)}/matches`);
  return data;
}

export async function removeLostFoundItem(id, reason) {
  const { data } = await api.delete(`/lost-found/${encodeURIComponent(id)}`, {
    data: { reason },
  });
  return data;
}
