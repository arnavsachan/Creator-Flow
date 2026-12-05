import React, { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import type { ShortsJob } from '../../types/shorts';
import {
  formatDuration,
  formatFileSize,
  formatRelativeTime,
  truncateFilename,
} from '../../utils/shortsFormat';

interface JobsListProps {
  jobs: ShortsJob[];
  activeJobId: string | null;
  onSelectJob: (job: ShortsJob) => void;
  onDeleteJob: (jobId: string) => Promise<void> | void;
}

export const JobsList: React.FC<JobsListProps> = ({
  jobs,
  activeJobId,
  onSelectJob,
  onDeleteJob,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="cf-card p-4 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border-line)]">
        <span className="text-xs font-bold text-[var(--text-ink)] uppercase tracking-wider font-mono">Video Jobs</span>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          {jobs.length} {jobs.length === 1 ? 'video' : 'videos'}
        </span>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
        {jobs.map((job) => {
          const isActive = job.id === activeJobId;
          const isConfirmingDelete = confirmDeleteId === job.id;

          return (
            <div
              key={job.id}
              className={`p-3 rounded-xl border text-xs transition-all flex flex-col gap-2 ${
                isActive
                  ? 'border-2 border-[var(--accent-red)] bg-[var(--accent-pale-red)] text-[var(--text-ink)] shadow-xs'
                  : 'border border-[var(--border-line)] bg-[var(--paper-neutral-tint)] text-[var(--text-secondary-ink)] hover:border-[var(--text-muted)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectJob(job)}
                  className="flex-1 text-left cursor-pointer min-w-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-red)] rounded"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="font-bold text-[var(--text-ink)] truncate"
                      title={job.originalFilename}
                    >
                      {truncateFilename(job.originalFilename, 22)}
                    </span>
                    {isActive && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-red)] text-white shrink-0">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-[var(--text-muted)] font-mono mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{formatDuration(job.durationSeconds)}</span>
                    <span>•</span>
                    <span>{formatFileSize(job.sizeBytes)}</span>
                    <span>•</span>
                    <span>
                      {job.width}x{job.height}
                    </span>
                    <span>•</span>
                    <span>
                      {job.clips.length} {job.clips.length === 1 ? 'clip' : 'clips'}
                    </span>
                    <span>•</span>
                    <span>{formatRelativeTime(job.createdAt)}</span>
                  </div>
                </button>

                {/* Inline confirmation delete step */}
                {isConfirmingDelete ? (
                  <div className="flex items-center gap-1 shrink-0 bg-[var(--card-bg)] border border-[var(--border-line)] rounded-lg p-1">
                    <span className="text-[10px] text-[var(--text-ink)] font-semibold px-1">Delete?</span>
                    <button
                      type="button"
                      aria-label="Confirm delete"
                      onClick={async (e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                        await onDeleteJob(job.id);
                      }}
                      className="p-1 rounded bg-[var(--accent-red)] text-white hover:opacity-90 transition-opacity cursor-pointer"
                      title="Confirm delete"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(null);
                      }}
                      className="p-1 rounded bg-[var(--paper-neutral-tint)] text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-colors cursor-pointer"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete video ${job.originalFilename}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(job.id);
                    }}
                    title="Delete video and clips"
                    className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--accent-text-red)] hover:bg-[var(--accent-pale-red)] transition-colors cursor-pointer shrink-0 focus-visible:ring-1 focus-visible:ring-[var(--accent-red)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
