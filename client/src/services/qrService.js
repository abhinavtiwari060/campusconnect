import { api } from './api.js';

export async function fetchQrLocations() {
  const { data } = await api.get('/qr/locations');
  return data;
}

export async function resolveQrToken(token) {
  const { data } = await api.get('/qr/resolve', { params: { token } });
  return data;
}
