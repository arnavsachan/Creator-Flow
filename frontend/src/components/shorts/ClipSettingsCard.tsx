import React from 'react';
import { Film, Loader2, Scissors } from 'lucide-react';
import type { AspectRatio } from '../../types/shorts';

interface ClipSettingsCardProps {
  aspect: AspectRatio;
  onAspectChange: (aspect: AspectRatio) => void;
  isCreatingClip: boolean;
  onGenerateClip: () => void;
  selectedLength: number;
  validationError: string | null;
}

const ASPECT_OPTIONS: Array<{
  value: AspectRatio;
  label: string;
  sublabel: string;
  renderIcon: () => React.ReactNode;
}> = [
  {
    value: 'vertical_9_16',
    label: '9:16 Vertical',
    sublabel: '1080x1920 crop',
    renderIcon: () => (
      <span className="inline-block w-2.5 h-4 rounded-xs border-2 border-current" aria-hidden="true" />
    ),
  },
  {
    value: 'square_1_1',
    label: '1:1 Square',
    sublabel: '1080x1080 crop',
    renderIcon: () => (
      <span className="inline-block w-3.5 h-3.5 rounded-xs border-2 border-current" aria-hidden="true" />
    ),
  },
  {
    value: 'portrait_4_5',
    label: '4:5 Portrait',
    sublabel: '1080x1350 crop',
    renderIcon: () => (
      <span className="inline-block w-3 h-3.5 rounded-xs border-2 border-current" aria-hidden="true" />
    ),
  },
  {
    value: 'landscape_16_9',
    label: '16:9 Landscape',
    sublabel: '1920x1080 crop',
    renderIcon: () => (
      <span className="inline-block w-4 h-2.5 rounded-xs border-2 border-current" aria-hidden="true" />
    ),
  },
  {
    value: 'original',
    label: 'Original',
    sublabel: 'Preserve ratio',
    renderIcon: () => (
      <Film className="w-3.5 h-3.5" aria-hidden="true" />
    ),
  },
];

export const ClipSettingsCard: React.FC<ClipSettingsCardProps> = ({
  aspect,
  onAspectChange,
  isCreatingClip,
  onGenerateClip,
  selectedLength,
  validationError,
}) => {
  const isGenerateDisabled = isCreatingClip || !!validationError || selectedLength <= 0;

  return (
    <div className="cf-card p-4 space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border-line)]">
        <span className="text-xs font-bold text-[var(--text-ink)] uppercase tracking-wider font-mono">Clip Settings</span>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Duration: {selectedLength.toFixed(1)}s
        </span>
      </div>

      {/* Aspect Ratio Segmented Control */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-[var(--text-ink)]">Output Aspect Ratio</label>
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2 p-1.5 rounded-xl bg-[var(--paper-neutral-tint)] border border-[var(--border-line)]"
          role="radiogroup"
          aria-label="Output Aspect Ratio"
        >
          {ASPECT_OPTIONS.map((opt) => {
            const isSelected = aspect === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onAspectChange(opt.value)}
                className={`p-2 rounded-lg text-xs font-medium flex flex-col items-center justify-center gap-1 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent-red)] focus-visible:outline-none ${
                  isSelected
                    ? 'bg-[var(--accent-pale-red)] text-[var(--accent-text-red)] border border-[var(--accent-red)] font-semibold shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {opt.renderIcon()}
                  <span className="whitespace-nowrap">{opt.label}</span>
                </div>
                <span className="text-[10px] text-[var(--text-muted)] font-mono">{opt.sublabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline reason when generate is disabled */}
      {validationError && (
        <div
          className="text-xs text-[var(--accent-text-red)] bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 px-3 py-1.5 rounded-xl font-medium"
          role="status"
          aria-live="polite"
        >
          Cannot generate: {validationError}
        </div>
      )}

      {/* Generate Action Button */}
      <button
        type="button"
        disabled={isGenerateDisabled}
        onClick={onGenerateClip}
        className="cf-btn-primary w-full text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isCreatingClip ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
            <span>Queuing Trim Job...</span>
          </>
        ) : (
          <>
            <Scissors className="w-3.5 h-3.5" />
            <span>Generate Clip ({Math.max(0, Math.round(selectedLength))}s)</span>
          </>
        )}
      </button>
    </div>
  );
};
