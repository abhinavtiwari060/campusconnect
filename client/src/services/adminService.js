import { api } from './api.js';

export async function fetchAdminAnalytics() {
  const { data } = await api.get('/admin/analytics');
  return data;
}
