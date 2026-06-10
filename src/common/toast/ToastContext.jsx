import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ToastContainer } from './Toast';

const ToastContext = createContext(null);

let _nextId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timersRef.current[id]);
    delete timersRef.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * Show a toast notification.
   *
   * @param {object} options
   * @param {string} options.message  - Text to display.
   * @param {'success'|'error'|'info'} [options.variant='info']
   * @param {number} [options.duration=4000] - Auto-dismiss delay in ms. Pass 0 to persist.
   * @returns {number} Toast id (can be passed to dismiss() to close it early).
   */
  const showToast = useCallback(
    ({ message, variant = 'info', duration = 4000 }) => {
      const id = ++_nextId;

      setToasts((prev) => {
        // Cap visible stack at 4
        const trimmed = prev.length >= 4 ? prev.slice(1) : prev;
        return [...trimmed, { id, message, variant }];
      });

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => dismiss(id), duration);
      }

      return id;
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
}
