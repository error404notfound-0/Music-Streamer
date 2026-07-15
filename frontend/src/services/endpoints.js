import api from './api';

/**
 * Thin wrappers around the REST API. Every function returns the unwrapped
 * `data` payload so components never touch the { success, message, data }
 * envelope. Paginated endpoints return { items, meta }.
 */

const unwrap = (res) => res.data.data;
const unwrapPaged = (res) => ({ items: res.data.data, meta: res.data.meta });

/* ------------------------------- Auth ------------------------------- */
export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  google: (credential) => api.post('/auth/google', { credential }).then((r) => r.data.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  profile: () => api.get('/auth/profile').then(unwrap),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token, password) =>
    api.post(`/auth/reset-password/${token}`, { password }).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((r) => r.data),
};

/* ------------------------------ Songs ------------------------------- */
export const songApi = {
  list: (params) => api.get('/songs', { params }).then(unwrapPaged),
  get: (id) => api.get(`/songs/${id}`).then(unwrap),
  trending: (limit = 10) => api.get('/songs/trending', { params: { limit } }).then(unwrap),
  newReleases: (limit = 10) => api.get('/songs/new-releases', { params: { limit } }).then(unwrap),
  recommended: (limit = 12) => api.get('/songs/recommended', { params: { limit } }).then(unwrap),
  /** Registers the play and returns { audioUrl, duration }. Enforces the premium gate. */
  play: (id) => api.post(`/songs/${id}/play`).then(unwrap),
  create: (formData) =>
    api.post('/songs', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  update: (id, formData) =>
    api.put(`/songs/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  remove: (id) => api.delete(`/songs/${id}`).then((r) => r.data),
};

/* ----------------------------- Artists ------------------------------ */
export const artistApi = {
  list: (params) => api.get('/artists', { params }).then(unwrapPaged),
  popular: (limit = 8) => api.get('/artists/popular', { params: { limit } }).then(unwrap),
  get: (id) => api.get(`/artists/${id}`).then(unwrap),
  follow: (id) => api.post(`/artists/${id}/follow`).then(unwrap),
  create: (formData) =>
    api.post('/artists', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  update: (id, formData) =>
    api.put(`/artists/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  remove: (id) => api.delete(`/artists/${id}`).then((r) => r.data),
};

/* ------------------------------ Albums ------------------------------ */
export const albumApi = {
  list: (params) => api.get('/albums', { params }).then(unwrapPaged),
  get: (id) => api.get(`/albums/${id}`).then(unwrap),
  create: (formData) =>
    api.post('/albums', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  update: (id, formData) =>
    api.put(`/albums/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  remove: (id) => api.delete(`/albums/${id}`).then((r) => r.data),
};

/* ---------------------------- Playlists ----------------------------- */
export const playlistApi = {
  list: (params) => api.get('/playlists', { params }).then(unwrapPaged),
  get: (id) => api.get(`/playlists/${id}`).then(unwrap),
  create: (payload) => api.post('/playlists', payload).then(unwrap),
  update: (id, payload) => api.put(`/playlists/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/playlists/${id}`).then((r) => r.data),
  addSong: (id, songId) => api.post(`/playlists/${id}/songs`, { songId }).then(unwrap),
  removeSong: (id, songId) => api.delete(`/playlists/${id}/songs/${songId}`).then(unwrap),
  like: (id) => api.post(`/playlists/${id}/like`).then(unwrap),
};

/* ----------------------- Genres / Search / Me ----------------------- */
export const genreApi = {
  list: () => api.get('/genres').then(unwrap),
  create: (formData) =>
    api.post('/genres', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  update: (id, payload) => api.put(`/genres/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/genres/${id}`).then((r) => r.data),
};

export const searchApi = {
  search: (q, type = 'all') => api.get('/search', { params: { q, type } }).then(unwrap),
  suggestions: (q) => api.get('/search/suggestions', { params: { q } }).then(unwrap),
};

export const favoriteApi = {
  list: (itemType) => api.get('/favorites', { params: { itemType } }).then(unwrapPaged),
  toggle: (itemType, itemId) => api.post('/favorites', { itemType, itemId }).then(unwrap),
  remove: (id) => api.delete(`/favorites/${id}`).then((r) => r.data),
};

export const historyApi = {
  list: (limit = 20) => api.get('/history', { params: { limit } }).then(unwrap),
  continueListening: () => api.get('/history/continue').then(unwrap),
  record: (payload) => api.post('/history', payload).then(unwrap),
  clear: () => api.delete('/history').then((r) => r.data),
};

export const userApi = {
  updateProfile: (payload) => api.put('/users/profile', payload).then(unwrap),
  uploadAvatar: (formData) =>
    api.post('/users/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(unwrap),
  plans: () => api.get('/users/plans').then(unwrap),
  subscription: () => api.get('/users/subscription').then(unwrap),
  subscribe: (plan) => api.post('/users/subscribe', { plan }).then(unwrap),
  cancel: () => api.delete('/users/subscription').then((r) => r.data),
};

/* ------------------------------ Admin ------------------------------- */
export const adminApi = {
  stats: () => api.get('/admin/stats').then(unwrap),
  analytics: (days = 30) => api.get('/admin/analytics', { params: { days } }).then(unwrap),
  users: (params) => api.get('/admin/users', { params }).then(unwrapPaged),
  updateUser: (id, payload) => api.put(`/admin/users/${id}`, payload).then(unwrap),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
};
