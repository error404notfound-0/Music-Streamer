import { forwardRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiCheckCircle, FiAlertCircle, FiInfo, FiAlertTriangle } from 'react-icons/fi';
import { useToastStore } from '../../store/toastStore';

/* ------------------------------- Button ------------------------------- */

const VARIANTS = {
  primary: 'bg-brand text-black hover:bg-brand-accent',
  ghost: 'border border-white/20 text-white hover:border-white hover:bg-white/5',
  subtle: 'bg-white/10 text-white hover:bg-white/20',
  danger: 'bg-red-500/90 text-white hover:bg-red-500',
  link: 'text-muted hover:text-white underline-offset-4 hover:underline',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-8 py-3.5 text-base',
  icon: 'p-2.5',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, className = '', children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold
        transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50
        disabled:hover:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
});

/* ------------------------------ Spinner ------------------------------- */

export const Spinner = ({ size = 20, className = '' }) => (
  <span
    role="status"
    aria-label="Loading"
    className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    style={{ width: size, height: size }}
  />
);

/** Full-area loader used as the Suspense fallback for lazy routes. */
export const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <Spinner size={40} className="text-brand" />
  </div>
);

/* ----------------------------- Skeletons ------------------------------ */

/** Shimmering placeholder block. */
export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-md bg-white/5 ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
  </div>
);

export const CardSkeleton = () => (
  <div className="rounded-xl bg-card p-4">
    <Skeleton className="mb-4 aspect-square w-full rounded-lg" />
    <Skeleton className="mb-2 h-4 w-3/4" />
    <Skeleton className="h-3 w-1/2" />
  </div>
);

export const RowSkeleton = () => (
  <div className="flex items-center gap-4 px-4 py-2">
    <Skeleton className="h-10 w-10 rounded" />
    <div className="flex-1">
      <Skeleton className="mb-2 h-3.5 w-1/3" />
      <Skeleton className="h-3 w-1/5" />
    </div>
    <Skeleton className="h-3 w-10" />
  </div>
);

export const GridSkeleton = ({ count = 6 }) => (
  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

/* ------------------------------- Modal -------------------------------- */

/** Accessible modal: portalled, Escape closes, background scroll locked. */
export const Modal = ({ open, onClose, title, children, footer, size = 'md' }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.35 }}
            className={`relative w-full ${widths[size]} rounded-2xl border border-white/10 bg-elevated shadow-2xl`}
          >
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <h3 className="text-lg font-semibold">{title}</h3>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-muted hover:bg-white/10 hover:text-white">
                <FiX size={20} />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex justify-end gap-3 border-t border-white/10 p-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const ConfirmModal = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', loading }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button variant="danger" size="sm" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </>
    }
  >
    <p className="text-sm text-muted">{message}</p>
  </Modal>
);

/* ------------------------------- Toasts ------------------------------- */

const TOAST_STYLE = {
  success: { icon: FiCheckCircle, cls: 'border-brand/40 bg-brand/15 text-brand-accent' },
  error: { icon: FiAlertCircle, cls: 'border-red-500/40 bg-red-500/15 text-red-300' },
  warning: { icon: FiAlertTriangle, cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' },
  info: { icon: FiInfo, cls: 'border-white/20 bg-white/10 text-white' },
};

/** Mounted once in App. Renders the global toast queue. */
export const Toaster = () => {
  const { toasts, dismiss } = useToastStore();

  return createPortal(
    <div className="pointer-events-none fixed bottom-[calc(var(--player-h)+16px)] right-4 z-[200] flex flex-col gap-2 sm:top-20 sm:bottom-auto">
      <AnimatePresence>
        {toasts.map((t) => {
          const { icon: Icon, cls } = TOAST_STYLE[t.type] ?? TOAST_STYLE.info;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.9 }}
              className={`pointer-events-auto flex max-w-sm items-start gap-3 rounded-xl border
                          px-4 py-3 shadow-lg backdrop-blur-xl ${cls}`}
            >
              <Icon className="mt-0.5 shrink-0" size={18} />
              <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
                <FiX size={16} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body
  );
};

/* ---------------------------- Empty state ----------------------------- */

export const EmptyState = ({ icon: Icon, title, message, action }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    {Icon && (
      <div className="mb-4 rounded-full bg-white/5 p-5">
        <Icon size={32} className="text-subtle" />
      </div>
    )}
    <h3 className="mb-1 text-lg font-semibold">{title}</h3>
    {message && <p className="mb-5 max-w-sm text-sm text-muted">{message}</p>}
    {action}
  </div>
);
