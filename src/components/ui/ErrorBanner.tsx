import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="err-banner" role="alert">
      <div className="err-banner-main">
        <AlertTriangle size={18} strokeWidth={2} style={{ flexShrink: 0 }} />
        <div style={{ minWidth: 0 }}>
          <div className="err-banner-title">No pudimos sincronizar tus datos</div>
          <div className="err-banner-sub">{message}</div>
        </div>
      </div>
      {onRetry && (
        <button type="button" className="btn secondary inline" onClick={onRetry}>
          <RefreshCw size={13} strokeWidth={2.2} /> Reintentar
        </button>
      )}
    </div>
  );
}
