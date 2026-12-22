import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className={`toast-item ${t.type}`}>
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: 18,
                  color:
                    t.type === 'success' ? 'var(--success)'
                    : t.type === 'warning' ? 'var(--warning)'
                    : t.type === 'error' ? 'var(--danger)'
                    : 'var(--primary)',
                }}
              >
                {t.type === 'success' ? 'check_circle' : t.type === 'warning' ? 'warning' : t.type === 'error' ? 'error' : 'info'}
              </span>
              <span style={{ flex: 1, lineHeight: '18px' }}>{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => removeToast(t.id)}
                style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {}, removeToast: () => {} };
  }
  return ctx;
}
