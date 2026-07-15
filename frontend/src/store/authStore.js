import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { authApi } from '../services/endpoints';
import { configureAuth } from '../services/api';

/**
 * Auth state.
 *
 * The access token is deliberately NOT persisted — it lives in memory only, so
 * an XSS payload can't lift it from localStorage. On a page refresh we silently
 * call /auth/refresh using the httpOnly cookie to get a new one. Only the
 * (non-sensitive) user object is persisted, to avoid a flash of logged-out UI.
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isLoading: true, // true until the initial refresh attempt settles

      setAuth: (user, accessToken) => set({ user, accessToken, isLoading: false }),
      setUser: (user) => set({ user }),

      isAuthenticated: () => Boolean(get().user && get().accessToken),
      isAdmin: () => get().user?.role === 'admin',
      isPremium: () => Boolean(get().user?.isPremium) || get().user?.role === 'admin',

      login: async (credentials) => {
        const { user, accessToken } = await authApi.login(credentials);
        set({ user, accessToken, isLoading: false });
        return user;
      },

      register: async (payload) => {
        const { user, accessToken } = await authApi.register(payload);
        set({ user, accessToken, isLoading: false });
        return user;
      },

      loginWithGoogle: async (credential) => {
        const { user, accessToken } = await authApi.google(credential);
        set({ user, accessToken, isLoading: false });
        return user;
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          /* clear local state regardless of the network result */
        }
        set({ user: null, accessToken: null, isLoading: false });
      },

      /** Called once at startup: swap the refresh cookie for an access token. */
      bootstrap: async () => {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
          });
          if (!res.ok) throw new Error('no session');
          const body = await res.json();
          set({
            user: body.data.user,
            accessToken: body.data.accessToken,
            isLoading: false,
          });
        } catch {
          // No valid cookie -> genuinely logged out.
          set({ user: null, accessToken: null, isLoading: false });
        }
      },
    }),
    {
      name: 'music-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }), // never persist the token
    }
  )
);

// Wire the axios interceptors to this store (kept out of api.js to avoid a cycle).
configureAuth({
  getToken: () => useAuthStore.getState().accessToken,
  setToken: (token, user) =>
    useAuthStore.setState((s) => ({ accessToken: token, user: user ?? s.user })),
  onLogout: () => useAuthStore.setState({ user: null, accessToken: null, isLoading: false }),
});
