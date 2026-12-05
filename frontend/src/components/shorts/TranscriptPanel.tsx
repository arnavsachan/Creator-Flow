import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, FileText, Loader2, RefreshCw } from 'lucide-react';
import { getTranscript, startTranscription } from '../../services/shortsService';
import type { TranscriptData, TranscriptState } from '../../types/shorts';
import { formatDuration } from '../../utils/shortsFormat';

interface TranscriptPanelProps {
  jobId: string;
  onSelectSegment: (start: number, end: number) => void;
  onSeek: (seconds: number) => void;
  initialTranscript?: TranscriptData | null;
  onTranscriptLoaded?: (data: TranscriptData) => void;
}

const FRIENDLY_ERROR_MAP: Record<string, string> = {
  NO_AUDIO_STREAM: 'This video does not contain an audio stream to transcribe.',
  MODEL_DOWNLOAD_FAILED: 'Failed to download the speech recognition model. Please check your internet connection.',
  INTERRUPTED: 'Transcription was interrupted by a previous server restart. Please retry.',
  TRANSCRIPTION_BUSY: 'Another transcription is currently in progress. Please wait and retry.',
  TRANSCRIPTION_UNAVAILABLE: 'The optional local transcription package is not installed on this machine.',
};

export const TranscriptPanel: React.FC<TranscriptPanelProps> = ({
  jobId,
  onSelectSegment,
  onSeek,
  initialTranscript,
  onTranscriptLoaded,
}) => {
  const [transcript, setTranscript] = useState<TranscriptData | null>(initialTranscript || null);
  const [panelState, setPanelState] = useState<TranscriptState | 'loading'>(
    initialTranscript ? initialTranscript.state : 'loading'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [prevJobId, setPrevJobId] = useState<string>(jobId);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  if (prevJobId !== jobId) {
    setPrevJobId(jobId);
    setPanelState(initialTranscript ? initialTranscript.state : 'loading');
    setTranscript(initialTranscript || null);
    setErrorMessage(null);
  }

  const clearPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadTranscript = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const data = await getTranscript(jobId, signal);
        setTranscript(data);
        onTranscriptLoaded?.(data);
        if (data.state === 'failed') {
          const friendly =
            (data.errorCode && FRIENDLY_ERROR_MAP[data.errorCode]) ||
            'Transcription failed. Please try again.';
          setErrorMessage(friendly);
          setPanelState('failed');
          clearPolling();
        } else if (data.state === 'done') {
          setPanelState('done');
          setErrorMessage(null);
          clearPolling();
        } else if (data.state === 'running') {
          setPanelState('running');
          setErrorMessage(null);
        } else {
          setPanelState('none');
          setErrorMessage(null);
          clearPolling();
        }
        return data;
      } catch (err: unknown) {
        const errObj = err as { status?: number; code?: string; message?: string };
        if (errObj?.status === 503 || errObj?.code === 'TRANSCRIPTION_UNAVAILABLE') {
          setPanelState('unavailable');
          clearPolling();
        } else {
          setErrorMessage('Failed to fetch transcript status.');
          setPanelState('failed');
          clearPolling();
        }
        return null;
      }
    },
    [jobId, clearPolling, onTranscriptLoaded]
  );

  const startPolling = useCallback(() => {
    clearPolling();
    pollTimerRef.current = setInterval(async () => {
      const data = await loadTranscript();
      if (data && (data.state === 'done' || data.state === 'failed')) {
        clearPolling();
      }
    }, 2000);
  }, [clearPolling, loadTranscript]);

  const handleGenerate = async () => {
    setPanelState('running');
    setErrorMessage(null);
    try {
      const data = await startTranscription(jobId);
      setTranscript(data);
      onTranscriptLoaded?.(data);
      startPolling();
    } catch (err: unknown) {
      const errObj = err as { status?: number; code?: string; message?: string };
      if (errObj?.status === 503 || errObj?.code === 'TRANSCRIPTION_UNAVAILABLE') {
        setPanelState('unavailable');
      } else {
        const code = errObj?.code;
        const friendly =
          (code && FRIENDLY_ERROR_MAP[code]) ||
          'Could not start transcription. Please try again.';
        setErrorMessage(friendly);
        setPanelState('failed');
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    clearPolling();

    // If transcript is already loaded and done, skip initial fetch
    if (initialTranscript && initialTranscript.state === 'done') {
      return () => {
        isMounted = false;
        clearPolling();
      };
    }

    getTranscript(jobId, controller.signal)
      .then((data) => {
        if (!isMounted) return;
        setTranscript(data);
        queueMicrotask(() => {
          if (isMounted) {
            onTranscriptLoaded?.(data);
          }
        });
        if (data.state === 'failed') {
          const friendly =
            (data.errorCode && FRIENDLY_ERROR_MAP[data.errorCode]) ||
            'Transcription failed. Please try again.';
          setErrorMessage(friendly);
          setPanelState('failed');
          clearPolling();
        } else if (data.state === 'done') {
          setPanelState('done');
          setErrorMessage(null);
          clearPolling();
        } else if (data.state === 'running') {
          setPanelState('running');
          setErrorMessage(null);
          startPolling();
        } else {
          setPanelState('none');
          setErrorMessage(null);
          clearPolling();
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const errObj = err as { status?: number; code?: string; message?: string; name?: string };
        if (errObj?.name === 'CanceledError' || errObj?.code === 'ERR_CANCELED') return;
        if (errObj?.status === 503 || errObj?.code === 'TRANSCRIPTION_UNAVAILABLE') {
          setPanelState('unavailable');
          clearPolling();
        } else {
          setErrorMessage('Failed to fetch transcript status.');
          setPanelState('failed');
          clearPolling();
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
      clearPolling();
    };
  }, [jobId, startPolling, clearPolling, initialTranscript, onTranscriptLoaded]);

  return (
    <div className="cf-card p-4 space-y-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border-line)] text-xs">
        <div className="flex items-center gap-2 font-medium text-[var(--text-ink)]">
          <FileText className="w-4 h-4 text-[var(--accent-red)] shrink-0" />
          <span className="font-bold uppercase tracking-wider text-[11px] text-[var(--text-ink)] font-mono">
            Transcript
          </span>
        </div>
        {panelState === 'done' && (
          <span className="text-[11px] font-mono text-[var(--text-muted)] font-semibold">
            {transcript?.segments.length || 0} segments
          </span>
        )}
      </div>

      {/* State: Initial Loading Skeleton */}
      {panelState === 'loading' && (
        <div className="py-6 flex items-center justify-center text-[var(--text-muted)] text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-red)]" />
          <span>Loading transcript status...</span>
        </div>
      )}

      {/* State: Unavailable (optional package not installed) */}
      {panelState === 'unavailable' && (
        <div className="p-4 rounded-xl bg-[var(--paper-neutral-tint)] border border-[var(--border-line)] text-center space-y-2">
          <AlertCircle className="w-5 h-5 text-[var(--text-muted)] mx-auto" />
          <p className="text-xs text-[var(--text-ink)] font-bold">Local Transcription Unavailable</p>
          <p className="text-[11px] text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
            The optional local speech transcription package (faster-whisper) is not installed on this machine.
          </p>
        </div>
      )}

      {/* State: None (Not Generated) */}
      {panelState === 'none' && (
        <div className="p-5 rounded-xl bg-[var(--paper-neutral-tint)] border border-dashed border-[var(--border-line)] text-center space-y-3">
          <button
            type="button"
            onClick={handleGenerate}
            className="cf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold cursor-pointer shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Generate transcript</span>
          </button>
          <p className="text-[11px] text-[var(--text-muted)]">
            Runs locally on this computer and may take a few minutes.
          </p>
        </div>
      )}

      {/* State: Running */}
      {panelState === 'running' && (
        <div className="p-6 rounded-xl bg-[var(--paper-neutral-tint)] border border-[var(--border-line)] text-center space-y-3">
          <Loader2 className="w-5 h-5 text-[var(--accent-red)] animate-spin mx-auto" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-[var(--text-ink)]">Transcribing audio locally...</p>
            <p className="text-[11px] text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
              Processing speech on this machine. This may take a couple of minutes depending on video duration.
            </p>
          </div>
        </div>
      )}

      {/* State: Failed */}
      {panelState === 'failed' && (
        <div className="p-4 rounded-xl bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 text-center space-y-2.5">
          <AlertCircle className="w-5 h-5 text-[var(--accent-text-red)] mx-auto" />
          <p className="text-xs text-[var(--accent-text-red)] leading-relaxed font-semibold">
            {errorMessage || 'Transcription failed.'}
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            className="cf-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* State: Done */}
      {panelState === 'done' && transcript && (
        <div className="space-y-3">
          {/* Truncated note if video exceeded cap */}
          {transcript.truncated && (
            <div className="text-[11px] text-[var(--accent-text-red)] bg-[var(--accent-pale-red)] border border-[var(--accent-red)]/30 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Video exceeds 10 minutes. Transcript covers the first 10 minutes.</span>
            </div>
          )}

          {/* Scrollable Segment List */}
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1 divide-y divide-[var(--border-line)]">
            {transcript.segments.length > 0 ? (
              transcript.segments.map((seg, idx) => (
                <button
                  key={`${seg.start}-${seg.end}-${idx}`}
                  type="button"
                  onClick={() => {
                    onSelectSegment(seg.start, seg.end);
                    onSeek(seg.start);
                  }}
                  className="w-full text-left p-2 rounded-xl hover:bg-[var(--accent-pale-red)]/50 transition-colors cursor-pointer group flex items-start gap-2.5 focus-visible:ring-1 focus-visible:ring-[var(--accent-red)] focus-visible:outline-none"
                  title="Click to jump player and set trimmer"
                >
                  <span className="shrink-0 text-[11px] font-mono font-bold text-[var(--accent-text-red)] bg-[var(--accent-pale-red)] px-2 py-0.5 rounded-full border border-[var(--accent-red)]/30">
                    {formatDuration(seg.start)} - {formatDuration(seg.end)}
                  </span>
                  <span className="text-xs text-[var(--text-ink)] leading-relaxed break-words flex-1 font-medium">
                    {seg.text}
                  </span>
                </button>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                No speech detected in this video.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
