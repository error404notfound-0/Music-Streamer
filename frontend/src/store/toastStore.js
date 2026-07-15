import { create } from 'zustand';

/**
 * Minimal toast system (the project's dependency list has no toast library).
 * Exposes an imperative `toast.success(...)` usable from stores and services,
 * not just components.
 */
export const useToastStore = create((set, get) => ({
  toasts: [],

  push: (message, type = 'info', duration = 3500) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => get().dismiss(id), duration);
    return id;
  },

  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  success: (msg) => useToastStore.getState().push(msg, 'success'),
  error: (msg) => useToastStore.getState().push(msg, 'error', 5000),
  info: (msg) => useToastStore.getState().push(msg, 'info'),
  warning: (msg) => useToastStore.getState().push(msg, 'warning'),
};
