import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  error: {
    container: 'bg-[#20251F] border-[#173D2B] text-[#FFFFFF]',
    iconWrap: 'text-[#B9CBAA]',
    closeBtn: 'text-[#B9CBAA] hover:text-[#FFFFFF]',
    text: 'text-[#FFFFFF]',
    Icon: AlertCircle,
  },
  success: {
    container: 'bg-[#FFFFFF] border-[#173D2B] text-[#173D2B]',
    iconWrap: 'text-[#557B45]',
    closeBtn: 'text-[#777C75] hover:text-[#173D2B]',
    text: 'text-[#20251F]',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-[#F8F8F2] border-[#557B45] text-[#173D2B]',
    iconWrap: 'text-[#557B45]',
    closeBtn: 'text-[#777C75] hover:text-[#173D2B]',
    text: 'text-[#20251F]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#FFFFFF] border-[#B9CBAA] text-[#20251F]',
    iconWrap: 'text-[#557B45]',
    closeBtn: 'text-[#777C75] hover:text-[#173D2B]',
    text: 'text-[#20251F]',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'error', duration = 4200) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={toast.id}
              role="alert"
              className={`pointer-events-auto animate-toast-enter flex items-start gap-3 rounded-none border p-4 ${style.container}`}
            >
              <div className={`mt-0.5 shrink-0 ${style.iconWrap}`}>
                <IconComponent className="h-4 w-4" />
              </div>
              <p className={`flex-1 text-xs font-normal leading-relaxed ${style.text}`}>
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className={`p-0.5 transition-colors cursor-pointer ${style.closeBtn}`}
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
