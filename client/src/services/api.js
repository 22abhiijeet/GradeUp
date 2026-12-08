import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: API_URL, withCredentials: true, headers: { 'X-Requested-With': 'gradeup' }, timeout: 30000 });

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) window.dispatchEvent(new Event('auth:expired'));
    return Promise.reject(err);
  }
);

export const get = (url, params, signal) => api.get(url, { params, signal }).then((r) => r.data);
export const post = (url, body, config) => api.post(url, body, config).then((r) => r.data);
export const patch = (url, body) => api.patch(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);

export const errMsg = (e) =>
  e?.response?.data?.message || (e?.request ? 'Network error. Check your connection and try again.' : e?.message || 'Something went wrong.');
export const isCancel = (e) => axios.isCancel(e);

export const fileUrl = (id, { download = false, scope = 'public' } = {}) => {
  const base = scope === 'admin' ? `/admin/resources/${id}/file` : scope === 'own' ? `/contributor/resources/${id}/file` : `/resources/${id}/file`;
  return `${API_URL}${base}${download ? '?download=1' : ''}`;
};
export default api;
