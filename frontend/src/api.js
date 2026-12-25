const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const TOKEN_KEY = 'syncdrive.accessToken';

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function getErrorMessage(body, status) {
  return body?.message || body?.error || `Request failed (${status})`;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const isFormData = options.body instanceof FormData;
  if (options.body && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && token) {
    clearAccessToken();
    window.dispatchEvent(new Event('syncdrive:unauthorized'));
  }

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok || body?.success === false) {
    throw new Error(getErrorMessage(body, response.status));
  }
  return body?.data;
}

export const api = {
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (details) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    }),

  listFiles: () => request('/files'),

  uploadFile: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/files/upload', { method: 'POST', body: form });
  },

  deleteFile: (fileId) =>
    request(`/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' }),

  uploadVersion: (fileId, file) => {
    const form = new FormData();
    form.append('file', file);
    return request(`/files/${encodeURIComponent(fileId)}/versions`, {
      method: 'POST',
      body: form,
    });
  },

  async downloadFile(fileId) {
    const headers = new Headers();
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(
      `${API_BASE_URL}/files/download/${encodeURIComponent(fileId)}`,
      { headers },
    );

    if (response.status === 401 && token) {
      clearAccessToken();
      window.dispatchEvent(new Event('syncdrive:unauthorized'));
    }

    if (!response.ok) {
      let body;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      throw new Error(getErrorMessage(body, response.status));
    }

    const disposition = response.headers.get('content-disposition') || '';
    const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    const plainName = disposition.match(/filename="?([^";]+)"?/i)?.[1];
    const fileName = encodedName
      ? decodeURIComponent(encodedName)
      : plainName || 'download';
    return { blob: await response.blob(), fileName };
  },
};

export function formatBytes(value = 0) {
  const bytes = Number(value) || 0;
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(size < 10 ? 1 : 0)} ${units[index]}`;
}

export function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
