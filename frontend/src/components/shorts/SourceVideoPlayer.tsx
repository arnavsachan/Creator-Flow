import React from 'react';
import { FileVideo } from 'lucide-react';
import type { ShortsJob } from '../../types/shorts';
import { getSourcePreviewUrl } from '../../services/shortsService';
import { formatDuration, formatFileSize, truncateFilename } from '../../utils/shortsFormat';

interface SourceVideoPlayerProps {
  job: ShortsJob;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onTimeUpdate?: (currentTime: number) => void;
}

export const SourceVideoPlayer: React.FC<SourceVideoPlayerProps> = ({
  job,
  videoRef,
  onTimeUpdate,
}) => {
  const isPortrait = job.height > job.width;
  const aspectRatio = job.width > 0 && job.height > 0 ? `${job.width} / ${job.height}` : '16 / 9';

  return (
    <div className="cf-card p-4 space-y-3">
      {/* File & Metadata Bar */}
      <div className="flex items-center justify-between text-xs pb-2 border-b border-[var(--border-line)] gap-2">
        <div
          className="flex items-center gap-2 font-medium text-[var(--text-ink)] truncate min-w-0"
          title={job.originalFilename}
        >
          <FileVideo className="w-4 h-4 text-[var(--accent-red)] shrink-0" />
          <span className="truncate font-semibold">{truncateFilename(job.originalFilename, 36)}</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--text-muted)] shrink-0">
          <span>{formatFileSize(job.sizeBytes)}</span>
          <span className="hidden sm:inline">
            {job.width}x{job.height}
          </span>
          <span className="font-semibold text-[var(--text-secondary-ink)]">{formatDuration(job.durationSeconds)}</span>
        </div>
      </div>

      {/* Video Viewport Container: sized from job dimensions; portrait centered & capped at 60vh */}
      <div className="w-full flex items-center justify-center bg-black/95 rounded-xl border border-[var(--border-line)] overflow-hidden">
        <div
          className={`relative flex items-center justify-center overflow-hidden ${
            isPortrait ? 'mx-auto' : 'w-full'
          }`}
          style={{
            aspectRatio,
            maxHeight: '60vh',
            maxWidth: '100%',
          }}
        >
          <video
            ref={videoRef}
            controls
            preload="metadata"
            src={getSourcePreviewUrl(job.id)}
            className="w-full h-full object-contain"
            onTimeUpdate={(e) => {
              if (onTimeUpdate) {
                onTimeUpdate(e.currentTarget.currentTime);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};
