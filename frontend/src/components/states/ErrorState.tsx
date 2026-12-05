import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
  compact?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Telemetry Stream Disconnected',
  message = 'Failed to fetch current creator metrics from the upstream API. Check network connectivity or retry the stream.',
  onRetry,
  className,
  compact = false,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'cf-card text-center flex flex-col items-center justify-center p-6 text-[var(--color-ink)]',
        compact ? 'p-4 gap-2' : 'p-8 gap-3 max-w-lg mx-auto',
        className
      )}
    >
      <div className="w-10 h-10 rounded-full bg-[var(--color-pale-red)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-accent)]">
        <AlertCircle className="w-5 h-5" />
      </div>

      <div className="space-y-1">
        <h3 className="font-heading font-bold text-[var(--color-ink)] text-sm tracking-tight">{title}</h3>
        <p className="text-xs text-[var(--color-muted)] leading-relaxed">{message}</p>
      </div>

      {onRetry && (
        <button
          onClick={onRetry}
          type="button"
          className="mt-2 cf-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
      )}
    </div>
  );
};

export default ErrorState;
