import { AlertTriangle, Inbox, RefreshCw, WifiOff } from 'lucide-react';
import { API_URL } from '../api/client';

export function Spinner({ size = 18 }) {
  return <span className="spinner" style={{ width: size, height: size }} role="status" aria-label="Loading" />;
}

export function Skeleton({ height = 16, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={26} />
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  const offline = error?.network;
  const Icon = offline ? WifiOff : AlertTriangle;
  return (
    <div className="empty error">
      <div className="empty-icon danger">
        <Icon size={26} />
      </div>
      <h3>{offline ? 'Backend unreachable' : title}</h3>
      <p>{error?.message || 'Unknown error.'}</p>
      {offline && (
        <p className="hint">
          API URL: <code>{API_URL || 'same origin (Vite proxy / FastAPI)'}</code> — set <code>VITE_API_URL</code> only when the API is hosted elsewhere.
        </p>
      )}
      {onRetry && (
        <button type="button" className="btn ghost" onClick={onRetry}>
          <RefreshCw size={16} /> Try again
        </button>
      )}
    </div>
  );
}

export function Alert({ tone = 'danger', title, children, onClose }) {
  return (
    <div className={`alert ${tone}`} role="alert">
      <AlertTriangle size={18} />
      <div>
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {onClose && (
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}

export function PageLoading({ label = 'Loading…' }) {
  return (
    <div className="page-loading">
      <Spinner size={28} />
      <span>{label}</span>
    </div>
  );
}
