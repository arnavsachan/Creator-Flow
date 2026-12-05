import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MoreVertical,
  Scissors,
  Trash2,
} from 'lucide-react';
import type { AspectRatio, ShortsClip } from '../../types/shorts';
import { getClipDownloadUrl, getFriendlyErrorMessage } from '../../services/shortsService';
import { formatDuration } from '../../utils/shortsFormat';

interface ClipsGalleryProps {
  jobId: string;
  jobFilename: string;
  clips: ShortsClip[];
  onDeleteClip?: (clipId: string) => Promise<void> | void;
}

const getAspectStyle = (aspect: AspectRatio) => {
  switch (aspect) {
    case 'vertical_9_16':
      return { containerClass: 'aspect-[9/16] max-w-[200px] mx-auto', label: '9:16' };
    case 'square_1_1':
      return { containerClass: 'aspect-square max-w-[220px] mx-auto', label: '1:1' };
    case 'portrait_4_5':
      return { containerClass: 'aspect-[4/5] max-w-[210px] mx-auto', label: '4:5' };
    case 'landscape_16_9':
      return { containerClass: 'aspect-video max-w-[280px] mx-auto', label: '16:9' };
    case 'original':
    default:
      return { containerClass: 'aspect-video max-w-[280px] mx-auto', label: 'Original' };
  }
};

interface ClipCardProps {
  clip: ShortsClip;
  jobId: string;
  onDeleteClip?: (clipId: string) => Promise<void> | void;
}

const ClipCard: React.FC<ClipCardProps> = ({ clip, jobId, onDeleteClip }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const duration = Math.max(0, Math.round(clip.endSeconds - clip.startSeconds));
  const isDone = clip.status === 'done';
  const isProcessing = clip.status === 'processing';
  const isQueued = clip.status === 'queued';
  const isFailed = clip.status === 'failed';
  const isBusy = isQueued || isProcessing;
  const aspectStyle = getAspectStyle(clip.aspect);

  // Keyboard navigation & outside click dismissal for 3-dot menu
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent | PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isMenuOpen]);

  const handleConfirmDelete = async () => {
    if (!onDeleteClip) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteClip(clip.id);
    } catch (err: unknown) {
      setDeleteError(getFriendlyErrorMessage(err));
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  };

  return (
    <div className="cf-card p-4 flex flex-col justify-between space-y-3 relative">
      {/* Header: Status Chip, Aspect Badge, and 3-dot Menu */}
      <div className="flex items-center justify-between gap-2 relative">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Status Chip */}
          {isDone && (
            <span
              data-testid={`clip-status-${clip.id}`}
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-2.5 h-2.5" />
              <span>DONE</span>
            </span>
          )}
          {isProcessing && (
            <span
              data-testid={`clip-status-${clip.id}`}
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-sky-600 dark:text-sky-400 bg-sky-500/10 border border-sky-500/30 inline-flex items-center gap-1"
            >
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>PROCESSING</span>
            </span>
          )}
          {isQueued && (
            <span
              data-testid={`clip-status-${clip.id}`}
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 inline-flex items-center gap-1"
            >
              <Clock className="w-2.5 h-2.5" />
              <span>QUEUED</span>
            </span>
          )}
          {isFailed && (
            <span
              data-testid={`clip-status-${clip.id}`}
              className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-[var(--accent-text-red)] bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 inline-flex items-center gap-1"
            >
              <AlertCircle className="w-2.5 h-2.5" />
              <span>FAILED</span>
            </span>
          )}

          {/* Aspect Badge */}
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--paper-neutral-tint)] text-[var(--text-ink)] border border-[var(--border-line)]">
            {aspectStyle.label}
          </span>
        </div>

        {/* 3-dot Menu */}
        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            aria-label={`Options for clip ${clip.id.slice(0, 8)}`}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--paper-neutral-tint)] transition-colors cursor-pointer focus-visible:ring-1 focus-visible:ring-[var(--accent-red)]"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Options for clip ${clip.id.slice(0, 8)}`}
              className="absolute right-0 top-7 w-40 rounded-xl bg-[var(--card-bg)] border border-[var(--border-line)] shadow-xl z-50 py-1 text-xs"
            >
              {isDone ? (
                <a
                  role="menuitem"
                  href={getClipDownloadUrl(jobId, clip.id)}
                  download={`clip_${clip.id.slice(0, 8)}.mp4`}
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-[var(--text-ink)] hover:bg-[var(--accent-pale-red)] hover:text-[var(--accent-text-red)] transition-colors cursor-pointer font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              ) : (
                <span
                  role="menuitem"
                  aria-disabled="true"
                  className="flex items-center gap-2 px-3 py-1.5 text-[var(--text-muted)] cursor-not-allowed select-none"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </span>
              )}

              <button
                type="button"
                role="menuitem"
                disabled={isBusy}
                title={isBusy ? 'Cannot delete clip while it is queued or processing' : undefined}
                onClick={() => {
                  if (isBusy) return;
                  setIsConfirmingDelete(true);
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left transition-colors ${
                  isBusy
                    ? 'text-[var(--text-muted)] cursor-not-allowed select-none'
                    : 'text-[var(--accent-text-red)] hover:bg-[var(--accent-pale-red)] cursor-pointer font-medium'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete clip</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Visual Preview / Status Area using output aspect ratio */}
      <div
        className={`w-full rounded-xl bg-black/95 border border-[var(--border-line)] flex flex-col items-center justify-center text-[var(--text-muted)] relative overflow-hidden ${aspectStyle.containerClass}`}
      >
        {isDone ? (
          <video
            controls
            preload="metadata"
            src={getClipDownloadUrl(jobId, clip.id)}
            className="w-full h-full object-contain"
          />
        ) : isProcessing ? (
          <div className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-500" />
            <span className="text-xs font-semibold text-white">FFmpeg Rendering...</span>
            <span className="text-[10px] text-zinc-400 font-mono">
              {formatDuration(clip.startSeconds)} - {formatDuration(clip.endSeconds)}
            </span>
          </div>
        ) : isQueued ? (
          <div className="flex flex-col items-center justify-center space-y-2 p-4 text-center">
            <Clock className="w-7 h-7 text-amber-500" />
            <span className="text-xs font-semibold text-white">Queued in Engine</span>
            <span className="text-[10px] text-zinc-400 font-mono">Waiting for worker</span>
          </div>
        ) : isFailed ? (
          <div className="flex flex-col items-center justify-center space-y-2 p-4 text-center text-[var(--accent-text-red)]">
            <AlertCircle className="w-7 h-7" />
            <span className="text-xs font-semibold">Processing Failed</span>
            <span className="text-[10px] text-zinc-400 font-mono">
              {clip.errorCode || 'Trimming error'}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-1">
            <Scissors className="w-6 h-6 text-[var(--text-muted)]" />
            <span className="text-[11px] font-mono text-[var(--text-muted)]">Clip Preview</span>
          </div>
        )}
      </div>

      {/* Timestamps & Duration */}
      <div className="text-xs font-bold text-[var(--text-ink)] font-mono flex items-center justify-between">
        <span>
          {formatDuration(clip.startSeconds)} - {formatDuration(clip.endSeconds)}
        </span>
        <span className="text-[var(--text-muted)] font-mono text-[11px] flex items-center gap-1 font-normal">
          <Clock className="w-3 h-3 text-[var(--text-muted)]" />
          {duration}s
        </span>
      </div>

      {/* Inline Delete Confirmation Step */}
      {isConfirmingDelete && (
        <div className="p-2.5 rounded-xl bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 text-xs space-y-2">
          <div className="flex items-center gap-1.5 text-[var(--accent-text-red)] font-semibold">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Delete this clip?</span>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setIsConfirmingDelete(false)}
              className="px-2.5 py-1 rounded-lg bg-[var(--card-bg)] border border-[var(--border-line)] text-[var(--text-ink)] text-xs font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="px-2.5 py-1 rounded-lg bg-[var(--accent-red)] text-white text-xs font-semibold flex items-center gap-1 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Confirm</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Inline Delete Error */}
      {deleteError && (
        <div
          role="alert"
          aria-live="polite"
          className="text-[11px] text-[var(--accent-text-red)] bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 font-medium"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Primary Download / Status Button */}
      {isDone ? (
        <a
          href={getClipDownloadUrl(jobId, clip.id)}
          download={`clip_${clip.id.slice(0, 8)}.mp4`}
          aria-label={`Download clip ${clip.id.slice(0, 8)}`}
          className="cf-btn-primary w-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download MP4 Clip</span>
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-label={`Clip status: ${clip.status}`}
          className="w-full py-2.5 px-3 rounded-full bg-[var(--paper-neutral-tint)] border border-[var(--border-line)] text-xs font-semibold text-[var(--text-muted)] flex items-center justify-center gap-1.5 cursor-not-allowed select-none"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Rendering...</span>
            </>
          ) : isQueued ? (
            <>
              <Clock className="w-3.5 h-3.5" />
              <span>Queued...</span>
            </>
          ) : (
            <span>Unavailable</span>
          )}
        </button>
      )}
    </div>
  );
};

export const ClipsGallery: React.FC<ClipsGalleryProps> = ({
  jobId,
  jobFilename,
  clips,
  onDeleteClip,
}) => {
  // Sort newest first
  const sortedClips = [...clips].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="space-y-4 pt-4 border-t border-[var(--border-line)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--text-ink)] flex items-center gap-2">
          <span>Generated Clips for</span>
          <span className="text-[var(--text-muted)] font-normal truncate max-w-xs sm:max-w-md">
            {jobFilename}
          </span>
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] font-semibold">
          {clips.length} {clips.length === 1 ? 'cut' : 'cuts'}
        </span>
      </div>

      {clips.length === 0 ? (
        <div className="cf-card p-8 text-center">
          <p className="text-xs text-[var(--text-muted)]">No clips generated yet.</p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          aria-live="polite"
        >
          {sortedClips.map((clip) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              jobId={jobId}
              onDeleteClip={onDeleteClip}
            />
          ))}
        </div>
      )}
    </div>
  );
};
