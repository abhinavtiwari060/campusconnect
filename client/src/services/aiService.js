import { api } from './api.js';

export async function analyzeComplaint({ title, description, location, category, image }) {
  if (image) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    if (location) formData.append('location', location);
    if (category) formData.append('category', category);
    formData.append('image', image);

    const { data } = await api.post('/ai/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  const { data } = await api.post('/ai/analyze', {
    title,
    description,
    location,
    category,
  });
  return data;
}

export async function chatWithAssistant({ message, history = [] }) {
  const { data } = await api.post('/ai/chat', { message, history });
  return data;
}
