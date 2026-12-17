let authToken = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const { method = 'GET', body, isFormData = false, signal } = options;

  const headers = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    signal,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      sp.set(key, String(value));
    }
  });
  const query = sp.toString();
  return query ? `?${query}` : '';
}

export const api = {
  auth: {
    login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
    register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
    me: () => request('/auth/me'),
    updateProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: payload }),
    changePassword: (payload) => request('/auth/password', { method: 'PATCH', body: payload }),
  },
  complaints: {
    list: (params) => request(`/complaints${buildQuery(params)}`),
    getById: (id) => request(`/complaints/${id}`),
    create: (formData) =>
      request('/complaints', { method: 'POST', body: formData, isFormData: true }),
    updateStatus: (id, formData) =>
      request(`/complaints/${id}/status`, { method: 'PATCH', body: formData, isFormData: true }),
    assign: (id, payload) => request(`/complaints/${id}/assign`, { method: 'PATCH', body: payload }),
    updatePriority: (id, payload) =>
      request(`/complaints/${id}/priority`, { method: 'PATCH', body: payload }),
    remove: (id) => request(`/complaints/${id}`, { method: 'DELETE' }),
  },
  users: {
    list: (params) => request(`/users${buildQuery(params)}`),
    create: (payload) => request('/users', { method: 'POST', body: payload }),
    update: (id, payload) => request(`/users/${id}`, { method: 'PATCH', body: payload }),
    remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  },
  departments: {
    list: (params) => request(`/departments${buildQuery(params)}`),
    create: (payload) => request('/departments', { method: 'POST', body: payload }),
    update: (id, payload) => request(`/departments/${id}`, { method: 'PATCH', body: payload }),
    remove: (id) => request(`/departments/${id}`, { method: 'DELETE' }),
  },
  notifications: {
    list: () => request('/notifications'),
    markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => request('/notifications/read-all', { method: 'PATCH' }),
  },
  analytics: {
    overview: () => request('/analytics/overview'),
    reports: (params) => request(`/analytics/reports${buildQuery(params)}`),
  },
};
