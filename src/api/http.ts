import axios from 'axios';

export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = axios
      .post('/api/auth/session/refresh', null, { withCredentials: true })
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url: string = original?.url || '';
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/session/refresh')
    ) {
      original._retry = true;
      const ok = await refreshSession();
      if (ok) {
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);
