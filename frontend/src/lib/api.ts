import { auth } from './firebase';

export const getApiBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocal) {
      return 'https://ieee-stb-kiet.onrender.com/api';
    }
  }
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && !envUrl.includes('localhost')) {
    return envUrl;
  }
  if (process.env.NODE_ENV === 'production') {
    return 'https://ieee-stb-kiet.onrender.com/api';
  }
  return envUrl || 'http://localhost:5000/api';
};

export const getAuthToken = async (): Promise<string | null> => {
  if (!auth.currentUser && typeof auth.authStateReady === 'function') {
    try {
      await auth.authStateReady();
    } catch {
      // Ignore authStateReady issues and inspect currentUser directly
    }
  }
  if (!auth.currentUser) return null;
  return await auth.currentUser.getIdToken();
};

export const fetcher = async (url: string) => {
  const base = getApiBaseUrl();
  const fullUrl = url.startsWith('http') ? url : `${base}${url}`;
  const res = await fetch(fullUrl, {
    cache: 'no-store', // Real-time fresh fetching (no stale static cache)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
};

export const authenticatedFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = await getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const base = getApiBaseUrl();
  const url = endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`;
  let response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (response.status === 401 && auth.currentUser) {
    try {
      const refreshedToken = await auth.currentUser.getIdToken(true);
      if (refreshedToken) {
        headers.set('Authorization', `Bearer ${refreshedToken}`);
        response = await fetch(url, {
          ...options,
          headers,
          cache: 'no-store',
        });
      }
    } catch {
      // Proceed with initial response error handling
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err: any = new Error(data.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    throw err;
  }

  return data;
};

export const api = {
  get: (endpoint: string) => authenticatedFetch(endpoint, { method: 'GET' }),
  post: (endpoint: string, body?: any) =>
    authenticatedFetch(endpoint, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  put: (endpoint: string, body?: any) =>
    authenticatedFetch(endpoint, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  patch: (endpoint: string, body?: any) =>
    authenticatedFetch(endpoint, {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  delete: (endpoint: string) => authenticatedFetch(endpoint, { method: 'DELETE' }),
  upload: async (file: File, folder: string = 'general'): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    const result = await authenticatedFetch('/upload', {
      method: 'POST',
      body: formData,
    });
    return result.url;
  },
};
