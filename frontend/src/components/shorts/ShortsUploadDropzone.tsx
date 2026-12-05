import React, { useRef, useState } from 'react';
import { AlertCircle, Loader2, Upload } from 'lucide-react';

interface ShortsUploadDropzoneProps {
  hasActiveJob: boolean;
  uploadProgress: number | null;
  uploadError: string | null;
  onFileSelect: (file: File) => void;
}

export const ShortsUploadDropzone: React.FC<ShortsUploadDropzoneProps> = ({
  hasActiveJob,
  uploadProgress,
  uploadError,
  onFileSelect,
}) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const isUploading = uploadProgress !== null;

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp4,.mov,.mkv,.webm"
        className="hidden"
        disabled={isUploading}
        aria-label="Upload video file"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            onFileSelect(e.target.files[0]);
            e.target.value = '';
          }
        }}
      />

      {hasActiveJob ? (
        /* Collapsed slim bar for active job */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`cf-card px-4 py-3 transition-colors ${
            isDragging
              ? 'border-[var(--accent-red)] bg-[var(--accent-pale)]'
              : ''
          } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="cf-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-red)]" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[var(--accent-red)]" />
              )}
              <span>{isUploading ? `Uploading (${uploadProgress}%)` : 'Upload new video'}</span>
            </button>
            <span className="text-xs text-[var(--text-muted)] font-mono">
              MP4, MOV, MKV, WebM up to 500MB (max 60m)
            </span>
          </div>

          {isUploading && (
            <div
              className="w-full sm:w-48 bg-[var(--surface-paper)] border border-[var(--border-line)] h-2 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={uploadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="bg-[var(--accent-red)] h-full transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          {uploadError && (
            <div
              className="cf-card flex items-center gap-1.5 text-xs text-[var(--accent-text)] bg-[var(--accent-pale)] border-[var(--accent-red)]/40 px-2.5 py-1 font-mono"
              role="alert"
              aria-live="polite"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[var(--accent-red)]" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      ) : (
        /* Large dropzone for empty state */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`cf-card p-8 transition-colors ${
            isDragging
              ? 'border-[var(--accent-red)] bg-[var(--accent-pale)]'
              : ''
          } flex flex-col items-center justify-center text-center space-y-3`}
        >
          <div className="w-12 h-12 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] flex items-center justify-center text-[var(--accent-red)]">
            {isUploading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>

          <div className="space-y-1">
            <div className="text-sm font-bold font-sora text-[var(--text-ink)]">
              {isUploading ? (
                <span>Uploading & Validating Video ({uploadProgress}%)</span>
              ) : (
                <span>Drag & drop video here or browse file</span>
              )}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Supports MP4, MOV, MKV, WebM up to 500MB (max duration 60 mins).
            </div>
          </div>

          {isUploading ? (
            <div
              className="w-full max-w-xs bg-[var(--surface-paper)] border border-[var(--border-line)] h-2 rounded-full overflow-hidden mt-2"
              role="progressbar"
              aria-valuenow={uploadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="bg-[var(--accent-red)] h-full transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cf-btn-primary px-4 py-2 text-xs font-bold"
            >
              Select Video File
            </button>
          )}

          {uploadError && (
            <div
              className="cf-card flex items-center gap-2 text-xs text-[var(--accent-text)] bg-[var(--accent-pale)] border-[var(--accent-red)]/40 px-3 py-1.5 mt-2 font-mono"
              role="alert"
              aria-live="polite"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-[var(--accent-red)]" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
