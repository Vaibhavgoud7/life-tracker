import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api');

let syncListener = null;
export const AUTH_TOKEN_KEY = 'lifeos-auth-token';

export const registerSyncListener = (listener) => {
  syncListener = listener;
  return () => {
    syncListener = null;
  };
};

const notifySync = (status, detail = '') => {
  if (syncListener) {
    syncListener({ status, detail });
  }
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.url?.includes('/health')) {
    notifySync('syncing');
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (!response.config.url?.includes('/health')) {
      notifySync('synced');
    }
    return response;
  },
  (error) => {
    const requestUrl = error.config?.url || '';
    if (
      error.response?.status === 401 &&
      localStorage.getItem(AUTH_TOKEN_KEY) &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/register')
    ) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new Event('lifeos:auth-expired'));
    }
    const code = error.response?.data?.code;
    if (code === 'DB_DISCONNECTED') {
      notifySync('disconnected', error.response?.data?.message);
    } else if (!error.response) {
      notifySync('offline', 'Cannot reach backend server');
    } else {
      notifySync('error', error.response?.data?.message || 'Sync error');
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  getProfile: () => apiClient.get('/auth/me').then((r) => r.data.user),
  updateProfile: (payload) => apiClient.patch('/auth/me', payload).then((r) => r.data.user),
};

export const healthApi = {
  check: () => apiClient.get('/health').then((r) => r.data),
};

export const dailyApi = {
  getConfig: () => apiClient.get('/daily/config').then((r) => r.data),
  updateConfig: (payload) => apiClient.put('/daily/config', payload).then((r) => r.data),
  getLog: (date) => apiClient.get(`/daily/${date}`).then((r) => r.data),
  updateLog: (date, payload) => apiClient.put(`/daily/${date}`, payload).then((r) => r.data),
  addSchedule: (date, item) => apiClient.post(`/daily/${date}/schedule`, item).then((r) => r.data),
  updateSchedule: (date, itemId, item) =>
    apiClient.put(`/daily/${date}/schedule/${itemId}`, item).then((r) => r.data),
  toggleSchedule: (date, itemId) =>
    apiClient.patch(`/daily/${date}/schedule/${itemId}/toggle`).then((r) => r.data),
  deleteSchedule: (date, itemId) =>
    apiClient.delete(`/daily/${date}/schedule/${itemId}`).then((r) => r.data),
  addTodo: (date, todo) => apiClient.post(`/daily/${date}/todos`, todo).then((r) => r.data),
  updateTodo: (date, todoId, todo) =>
    apiClient.put(`/daily/${date}/todos/${todoId}`, todo).then((r) => r.data),
  toggleTodo: (date, todoId) =>
    apiClient.patch(`/daily/${date}/todos/${todoId}/toggle`).then((r) => r.data),
  deleteTodo: (date, todoId) =>
    apiClient.delete(`/daily/${date}/todos/${todoId}`).then((r) => r.data),
  addTracker: (date, tracker) =>
    apiClient.post(`/daily/${date}/trackers`, tracker).then((r) => r.data),
  updateTracker: (date, trackerId, tracker) =>
    apiClient.put(`/daily/${date}/trackers/${trackerId}`, tracker).then((r) => r.data),
  toggleTracker: (date, trackerId) =>
    apiClient.patch(`/daily/${date}/trackers/${trackerId}/toggle`).then((r) => r.data),
  deleteTracker: (date, trackerId) =>
    apiClient.delete(`/daily/${date}/trackers/${trackerId}`).then((r) => r.data),
  getReminders: () => apiClient.get('/daily/reminders').then((r) => r.data),
  createReminder: (text) => apiClient.post('/daily/reminders', { text }).then((r) => r.data),
  toggleReminder: (id) => apiClient.patch(`/daily/reminders/${id}/toggle`).then((r) => r.data),
  deleteReminder: (id) => apiClient.delete(`/daily/reminders/${id}`).then((r) => r.data),
};

export const calendarApi = {
  list: (params) => apiClient.get('/calendar', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/calendar', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/calendar/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/calendar/${id}`).then((r) => r.data),
};

export const financeApi = {
  getSummary: (params) => apiClient.get('/finance', { params }).then((r) => r.data),
  getTransactions: () => apiClient.get('/finance/transactions').then((r) => r.data),
  createTransaction: (payload) =>
    apiClient.post('/finance/transactions', payload).then((r) => r.data),
  updateTransaction: (id, payload) =>
    apiClient.put(`/finance/transactions/${id}`, payload).then((r) => r.data),
  deleteTransaction: (id) =>
    apiClient.delete(`/finance/transactions/${id}`).then((r) => r.data),
  createBill: (payload) => apiClient.post('/finance/bills', payload).then((r) => r.data),
  updateBill: (id, payload) => apiClient.put(`/finance/bills/${id}`, payload).then((r) => r.data),
  toggleBill: (id) => apiClient.patch(`/finance/bills/${id}/toggle`).then((r) => r.data),
};

export const notesApi = {
  list: () => apiClient.get('/notes').then((r) => r.data),
  create: (payload) => apiClient.post('/notes', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/notes/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/notes/${id}`).then((r) => r.data),
};

export const lifestyleApi = {
  getRules: () => apiClient.get('/lifestyle/rules').then((r) => r.data),
  createRule: (payload) => apiClient.post('/lifestyle/rules', payload).then((r) => r.data),
  updateRule: (id, payload) => apiClient.put(`/lifestyle/rules/${id}`, payload).then((r) => r.data),
  deleteRule: (id) => apiClient.delete(`/lifestyle/rules/${id}`).then((r) => r.data),
};
