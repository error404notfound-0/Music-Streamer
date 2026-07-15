import axios from 'axios';

/**
 * Axios instance with automatic access-token refresh.
 *
 * The access token lives in memory (Zustand) and is attached per request.
 * The refresh token is an httpOnly cookie the JS never touches. On a 401 we
 * call /auth/refresh once, then replay the original request. Concurrent 401s
 * queue behind a single refresh so we don't stampede the endpoint.
 */

const api = axios.create({
  // Empty base in dev -> Vite proxies /api to the backend.
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  withCredentials: true, // send the refresh cookie
  timeout: 20000,
});

/* ---- token accessors, wired up by the auth store to avoid a circular import ---- */
let getAccessToken = () => null;
let onRefreshed = () => {};
let onAuthFailure = () => {};

export const configureAuth = ({ getToken, setToken, onLogout }) => {
  getAccessToken = getToken;
  onRefreshed = setToken;
  onAuthFailure = onLogout;
};

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null; // in-flight refresh promise, shared by queued requests

const refreshAccessToken = async () => {
  const { data } = await axios.post(
    `${import.meta.env.VITE_API_URL || ''}/api/auth/refresh`,
    {},
    { withCredentials: true }
  );
  const token = data?.data?.accessToken;
  if (!token) throw new Error('No access token in refresh response');
  onRefreshed(token, data.data.user);
  return token;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { response, config } = error;

    // Not an auth problem, or we already retried -> bubble up.
    if (!response || response.status !== 401 || config._retried) {
      return Promise.reject(normalize(error));
    }

    // Never try to refresh the refresh call itself (that would loop forever).
    if (config.url?.includes('/auth/refresh') || config.url?.includes('/auth/login')) {
      onAuthFailure();
      return Promise.reject(normalize(error));
    }

    config._retried = true;

    try {
      refreshing = refreshing || refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      config.headers.Authorization = `Bearer ${token}`;
      return api(config); // replay
    } catch (refreshErr) {
      onAuthFailure();
      return Promise.reject(normalize(error));
    }
  }
);

/** Flatten an axios error into something with a reliable `.message`. */
const normalize = (error) => {
  const data = error.response?.data;
  const message =
    data?.errors?.join?.(', ') ||
    data?.message ||
    (error.code === 'ECONNABORTED' ? 'Request timed out.' : null) ||
    (!error.response ? 'Cannot reach the server. Is the backend running?' : 'Something went wrong.');

  const err = new Error(message);
  err.status = error.response?.status;
  err.details = data?.errors;
  return err;
};

export default api;
