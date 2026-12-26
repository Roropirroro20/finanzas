import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'green' | 'secondary';
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`empty-box ${compact ? 'compact' : ''}`}>
      <div className="empty-ic" aria-hidden="true">
        <Icon size={19} strokeWidth={1.75} />
      </div>
      <div className="empty-title">{title}</div>
      <div className="empty-desc">{description}</div>
      {actionLabel && onAction && (
        <button
          type="button"
          className={`btn ${actionVariant} inline empty-cta`}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
