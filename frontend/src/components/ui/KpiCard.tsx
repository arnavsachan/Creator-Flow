import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '../../utils/cn';
import { LoadingSkeleton } from '../states/LoadingSkeleton';

export interface KpiCardProps {
  title: string;
  value?: string | number | null;
  change?: string | number | null;
  changePeriod?: string | null;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  sparklinePoints?: number[];
  loading?: boolean;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  change,
  changePeriod = 'vs previous 28d',
  trend = 'neutral',
  icon,
  sparklinePoints,
  loading = false,
  className,
}) => {
  if (loading) {
    return (
      <div
        className={cn(
          'cf-card p-5 space-y-3 flex flex-col justify-between',
          className
        )}
      >
        <div className="flex justify-between items-center">
          <LoadingSkeleton variant="text" className="w-20 h-3.5" />
          <LoadingSkeleton variant="circular" className="w-4 h-4" />
        </div>
        <LoadingSkeleton variant="text" className="w-28 h-7" />
        <LoadingSkeleton variant="text" className="w-36 h-3" />
        <div className="pt-1">
          <LoadingSkeleton variant="text" className="w-full h-4" />
        </div>
      </div>
    );
  }

  const hasSparkline = Boolean(sparklinePoints && sparklinePoints.length >= 2);
  const width = 120;
  const height = 24;

  let points = '';
  if (hasSparkline && sparklinePoints) {
    const min = Math.min(...sparklinePoints);
    const max = Math.max(...sparklinePoints);
    const range = max - min || 1;
    points = sparklinePoints
      .map((pt, i) => {
        const x = (i / (sparklinePoints.length - 1)) * width;
        const y = height - ((pt - min) / range) * (height - 4) - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  const strokeColor =
    trend === 'up'
      ? 'var(--color-accent)'
      : trend === 'down'
      ? 'var(--color-muted)'
      : 'var(--color-line)';

  const displayValue = value === null || value === undefined ? 'Not available' : value;
  const isUnavailable = displayValue === 'Not available';

  return (
    <div
      className={cn(
        'cf-card p-5 hover:translate-y-[-2px] transition-transform flex flex-col justify-between group',
        className
      )}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
          {title}
        </span>
        {icon && (
          <div className="text-[var(--color-muted)] group-hover:text-[var(--color-ink)] transition-colors [&>svg]:w-4 [&>svg]:h-4">
            {icon}
          </div>
        )}
      </div>

      {/* Main Metric Value */}
      <div className="space-y-1">
        <div
          className={cn(
            'tracking-tight font-mono font-bold tabular-nums',
            isUnavailable ? 'text-lg font-normal text-[var(--color-muted)]' : 'text-2xl text-[var(--color-ink)]'
          )}
        >
          {displayValue}
        </div>

        {/* Delta Badge & Comparison */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs pt-1">
          {change != null && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-[var(--color-line)] font-mono tabular-nums',
                trend === 'up' && 'text-[var(--color-accent-text)] bg-[var(--color-pale-red)]',
                trend === 'down' && 'text-[var(--color-muted)] bg-[var(--color-neutral-tint)]',
                trend === 'neutral' && 'text-[var(--color-ink)] bg-[var(--color-neutral-tint)]'
              )}
            >
              {trend === 'up' && <ArrowUpRight className="w-3 h-3 stroke-[2.2]" />}
              {trend === 'down' && <ArrowDownRight className="w-3 h-3 stroke-[2.2]" />}
              {trend === 'neutral' && <Minus className="w-3 h-3 stroke-[2.2]" />}
              {change}
            </span>
          )}
          {changePeriod && (
            <span className="text-[var(--color-muted)] text-[11px] font-mono truncate">{changePeriod}</span>
          )}
        </div>
      </div>

      {/* Subtle Bottom Sparkline */}
      {hasSparkline && (
        <div className="pt-3 mt-3 border-t border-dashed border-[var(--color-line)] flex items-center justify-between">
          <span className="text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider">28d Trend</span>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-24 h-4 overflow-visible"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={points}
            />
          </svg>
        </div>
      )}
    </div>
  );
};

export default KpiCard;
