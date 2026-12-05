import React, { useState, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
  Type,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { scoreThumbnail, scoreTitle, validateThumbnailFile } from '../services/thumbnailService';
import type {
  ThumbnailScoringResponse,
  TitleScoringResponse,
} from '../types/thumbnails';

type ActiveTab = 'thumbnail' | 'title';

export const ThumbnailLabPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('thumbnail');

  // --- Thumbnail Scoring State ---
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbTitle, setThumbTitle] = useState('');
  const [thumbTopic, setThumbTopic] = useState('');
  const [isThumbAnalyzing, setIsThumbAnalyzing] = useState(false);
  const [thumbError, setThumbError] = useState<string | null>(null);
  const [thumbResult, setThumbResult] = useState<ThumbnailScoringResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sequence and Abort tracking to prevent duplicate requests and stale async response overwrites
  const thumbRequestIdRef = useRef(0);
  const thumbAbortControllerRef = useRef<AbortController | null>(null);

  // --- Title Scoring State ---
  const [titleInput, setTitleInput] = useState('');
  const [titleTopic, setTitleTopic] = useState('');
  const [titleDescription, setTitleDescription] = useState('');
  const [isTitleAnalyzing, setIsTitleAnalyzing] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [titleResult, setTitleResult] = useState<TitleScoringResponse | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const titleRequestIdRef = useRef(0);
  const titleAbortControllerRef = useRef<AbortController | null>(null);

  // --- Handlers: Thumbnail ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Abort in-flight thumbnail request on new image selection
    thumbAbortControllerRef.current?.abort();
    thumbRequestIdRef.current += 1;
    setIsThumbAnalyzing(false);
    setThumbError(null);
    setThumbResult(null); // Clear previous results when selecting a new file
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateThumbnailFile(file);
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } catch (err: any) {
      setThumbError(err.message || 'Invalid image file.');
      setSelectedFile(null);
      setPreviewUrl(null);
    } finally {
      // Clear input value so selecting the same file again triggers onChange
      e.target.value = '';
    }
  };

  const handleAnalyzeThumbnail = async () => {
    if (!selectedFile) {
      setThumbError('Please select or upload a thumbnail image first.');
      return;
    }

    if (isThumbAnalyzing) {
      return; // Prevent duplicate requests while an evaluation is already active
    }

    // Abort prior in-flight request if any
    thumbAbortControllerRef.current?.abort();
    const controller = new AbortController();
    thumbAbortControllerRef.current = controller;
    const currentReqId = ++thumbRequestIdRef.current;

    setIsThumbAnalyzing(true);
    setThumbError(null);
    setThumbResult(null); // Clear previous scores so stale results never linger for this attempt

    try {
      const response = await scoreThumbnail(
        selectedFile,
        {
          title: thumbTitle,
          topic: thumbTopic,
        },
        controller.signal
      );
      if (currentReqId !== thumbRequestIdRef.current) {
        // Discard stale response if a newer request was dispatched
        return;
      }
      setThumbResult(response);
    } catch (err: any) {
      if (controller.signal.aborted || err?.name === 'CanceledError' || err?.name === 'AbortError') {
        return; // Request was aborted or superseded, ignore
      }
      if (currentReqId !== thumbRequestIdRef.current) {
        return; // Stale request error, ignore
      }
      setThumbResult(null); // Ensure stale scores are cleared on failure
      setThumbError(err.message || 'Failed to score thumbnail variant. Please try again.');
    } finally {
      if (currentReqId === thumbRequestIdRef.current) {
        setIsThumbAnalyzing(false);
      }
    }
  };

  const handleResetThumbnail = () => {
    thumbAbortControllerRef.current?.abort();
    thumbRequestIdRef.current += 1;
    setIsThumbAnalyzing(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    setThumbResult(null);
    setThumbError(null);
    setThumbTitle('');
    setThumbTopic('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // --- Handlers: Title ---
  const handleAnalyzeTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleInput.trim();
    if (!cleanTitle) {
      setTitleError('Please enter a video title to score.');
      return;
    }

    if (cleanTitle.length > 200) {
      setTitleError('Title cannot exceed 200 characters.');
      return;
    }

    if (isTitleAnalyzing) {
      return; // Prevent duplicate concurrent title requests
    }

    titleAbortControllerRef.current?.abort();
    const controller = new AbortController();
    titleAbortControllerRef.current = controller;
    const currentReqId = ++titleRequestIdRef.current;

    setIsTitleAnalyzing(true);
    setTitleError(null);
    setTitleResult(null); // Clear previous title scores so stale results never linger

    try {
      const response = await scoreTitle(
        {
          title: cleanTitle,
          topic: titleTopic.trim() || undefined,
          description: titleDescription.trim() || undefined,
        },
        controller.signal
      );
      if (currentReqId !== titleRequestIdRef.current) {
        return;
      }
      setTitleResult(response);
    } catch (err: any) {
      if (controller.signal.aborted || err?.name === 'CanceledError' || err?.name === 'AbortError') {
        return;
      }
      if (currentReqId !== titleRequestIdRef.current) {
        return;
      }
      setTitleResult(null); // Ensure stale scores are cleared on failure
      setTitleError(err.message || 'Failed to evaluate video title. Please try again.');
    } finally {
      if (currentReqId === titleRequestIdRef.current) {
        setIsTitleAnalyzing(false);
      }
    }
  };

  const handleCopyAlternative = (altTitle: string, index: number) => {
    navigator.clipboard.writeText(altTitle);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Score badge helper
  const getScoreBadgeColor = (score: number) => {
    if (score >= 85) return 'text-[var(--accent-text)] bg-[var(--surface-paper)] border-[var(--border-line)] font-bold';
    if (score >= 70) return 'text-[var(--text-secondary-ink)] bg-[var(--surface-paper)] border-[var(--border-line)] font-semibold';
    return 'text-[var(--text-muted)] bg-[var(--surface-paper)] border-[var(--border-line)] font-medium';
  };

  const getScoreBarColor = (_score: number) => {
    return 'bg-[var(--accent-red)]';
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-line)]">
        <div>
          <h2 className="text-xl font-bold font-sora text-[var(--text-ink)] tracking-tight">
            Thumbnail Lab & Title Scoring Engine
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Diagnostic contrast audits, CTR glanceability heuristics, and title hook optimization.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="cf-card p-1 flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('thumbnail')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
              activeTab === 'thumbnail'
                ? 'cf-btn-primary'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Thumbnail Audit</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('title')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
              activeTab === 'title'
                ? 'cf-btn-primary'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Title Scorer</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: THUMBNAIL SCORING & VISION AUDIT                         */}
      {/* ============================================================== */}
      {activeTab === 'thumbnail' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Upload & Configuration Form */}
            <div className="lg:col-span-5 space-y-4">
              <div className="cf-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
                    Upload Variant
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    JPG, PNG, WEBP (Max 10MB)
                  </span>
                </div>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  id="thumbnail-upload-input"
                />

                {/* Upload Drag/Drop Box */}
                {!previewUrl ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-video rounded-xl border-2 border-dashed border-[var(--border-line)] hover:border-[var(--accent-red)] bg-[var(--surface-paper)] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[var(--surface-card)] flex items-center justify-center text-[var(--text-muted)] group-hover:text-[var(--accent-red)] mb-3 border border-[var(--border-line)] transition-colors">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[var(--text-ink)] font-sora">
                      Click to choose or drop thumbnail
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">
                      1280x720 (16:9) recommended
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="relative aspect-video rounded-xl bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden group">
                      <img
                        src={previewUrl}
                        alt="Thumbnail variant preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="cf-btn-secondary px-3 py-1.5 text-xs font-bold"
                        >
                          Change Image
                        </button>
                        <button
                          type="button"
                          onClick={handleResetThumbnail}
                          className="cf-btn-secondary px-3 py-1.5 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent-pale)]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] px-1">
                      <span className="truncate max-w-[200px]">{selectedFile?.name}</span>
                      <span>
                        {selectedFile ? (selectedFile.size / 1024).toFixed(0) + ' KB' : ''}
                      </span>
                    </div>
                  </div>
                )}

                {/* Optional Paired Metadata */}
                <div className="space-y-3 pt-3 border-t border-[var(--border-line)]">
                  <div>
                    <label
                      htmlFor="thumb-title-input"
                      className="block text-xs font-bold text-[var(--text-secondary-ink)] mb-1"
                    >
                      Paired Video Title <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="thumb-title-input"
                      type="text"
                      value={thumbTitle}
                      onChange={(e) => setThumbTitle(e.target.value)}
                      placeholder="e.g. Why You Are Coding Python Wrong in 2026"
                      className="cf-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="thumb-topic-input"
                      className="block text-xs font-bold text-[var(--text-secondary-ink)] mb-1"
                    >
                      Video Topic / Niche <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="thumb-topic-input"
                      type="text"
                      value={thumbTopic}
                      onChange={(e) => setThumbTopic(e.target.value)}
                      placeholder="e.g. Software Engineering & AI"
                      className="cf-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                {/* Error Banner */}
                {thumbError && (
                  <div className="cf-card p-3.5 border-[var(--accent-red)]/50 bg-[var(--accent-pale)] text-[var(--accent-text)] text-xs space-y-1.5">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-red)]" />
                      <span className="leading-snug font-mono">{thumbError}</span>
                    </div>
                    {thumbError.toLowerCase().includes('quota') && (
                      <p className="text-[11px] text-[var(--accent-text)] pl-6 font-mono">
                        <strong>Note:</strong> Google Gemini project quota is exhausted upstream. Code modifications cannot restore provider quota. Check Google AI Studio plan limits.
                      </p>
                    )}
                    {thumbError.toLowerCase().includes('timed out') && (
                      <p className="text-[11px] text-[var(--accent-text)] pl-6 font-mono">
                        Your uploaded image is preserved. Click Retry Diagnostic Scoring to try again.
                      </p>
                    )}
                  </div>
                )}

                {/* Action Button */}
                <button
                  type="button"
                  onClick={handleAnalyzeThumbnail}
                  disabled={!selectedFile || isThumbAnalyzing}
                  className="w-full cf-btn-primary px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isThumbAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Analyzing Visual Contrast...</span>
                    </>
                  ) : thumbError ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 text-white" />
                      <span>Retry Diagnostic Scoring</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-white" />
                      <span>Run Diagnostic Scoring</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Column: Diagnostic Scoring Results */}
            <div className="lg:col-span-7">
              {!thumbResult && !isThumbAnalyzing && (
                <div className="h-full min-h-[380px] p-8 cf-card flex flex-col items-center justify-center text-center text-[var(--text-muted)]">
                  <div className="w-12 h-12 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] flex items-center justify-center mb-3 text-[var(--accent-red)]">
                    <Eye className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold font-sora text-[var(--text-ink)]">No Variant Analyzed Yet</h3>
                  <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1 leading-relaxed">
                    Upload a thumbnail variant on the left to inspect 16:9 mobile framing, contrast ratios, text legibility, and clutter density.
                  </p>
                </div>
              )}

              {isThumbAnalyzing && (
                <div className="h-full min-h-[380px] p-8 cf-card flex flex-col items-center justify-center text-center">
                  <RefreshCw className="w-8 h-8 text-[var(--accent-red)] animate-spin mb-3" />
                  <span className="text-sm font-bold font-sora text-[var(--text-ink)]">
                    Evaluating Thumbnail Diagnostics...
                  </span>
                  <span className="text-xs text-[var(--text-muted)] mt-1 font-mono">
                    Scanning luminance distribution, WCAG contrast ratios, and spatial hierarchy.
                  </span>
                </div>
              )}

              {thumbResult && !isThumbAnalyzing && (
                <div className="space-y-4">
                  {/* Top Score Banner */}
                  <div className="cf-card p-5 space-y-3">
                    {/* Provider Status Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
                      <div className="flex items-center gap-2">
                        {thumbResult.provider.startsWith('google-gemini') ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--surface-paper)] text-[var(--accent-text)] border border-[var(--border-line)]">
                            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                            <span>AI Vision Analysis</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--surface-paper)] text-[var(--text-secondary-ink)] border border-[var(--border-line)]">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                            <span>Offline Diagnostic Mode</span>
                          </span>
                        )}
                      </div>
                      {thumbResult.metadata && (
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          {thumbResult.metadata.width}×{thumbResult.metadata.height} ({thumbResult.metadata.aspectRatio}) • {thumbResult.metadata.fileFormat}
                        </span>
                      )}
                    </div>

                    {thumbResult.provider.includes('fallback') && (
                      <div className="cf-card p-3.5 border-[var(--accent-red)]/40 bg-[var(--accent-pale)] text-xs text-[var(--accent-text)] leading-relaxed space-y-1">
                        <div className="flex items-center gap-1.5 font-bold font-sora">
                          <AlertTriangle className="w-4 h-4 text-[var(--accent-red)] shrink-0" />
                          <span>Offline Diagnostic Fallback</span>
                        </div>
                        <p className="pl-5 font-mono">
                          {thumbResult.providerNote}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-[var(--text-muted)] font-bold">OVERALL SCORE</span>
                          <span
                            className={`text-xs font-mono px-2 py-0.5 rounded-full border ${getScoreBadgeColor(
                              thumbResult.overallScore
                            )}`}
                          >
                            {thumbResult.grade}
                          </span>
                        </div>
                        <div className="text-3xl font-bold text-[var(--text-ink)] font-mono tracking-tight mt-1">
                          {thumbResult.overallScore}
                          <span className="text-sm font-normal text-[var(--text-muted)]"> / 100</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-xs font-mono pt-3 sm:pt-0 sm:border-l sm:border-[var(--border-line)] sm:pl-6">
                        <div>
                          <span className="text-[var(--text-muted)] block">Contrast Ratio</span>
                          <span className="text-[var(--text-ink)] font-bold">{thumbResult.contrastRatio}</span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">Focal Point</span>
                          <span className="text-[var(--text-ink)] font-bold truncate block max-w-[160px]">
                            {thumbResult.focalPoint}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Warnings (if any) */}
                  {thumbResult.warnings && thumbResult.warnings.length > 0 && (
                    <div className="cf-card p-4 border-[var(--accent-red)]/40 bg-[var(--accent-pale)] text-xs text-[var(--accent-text)] space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold font-sora">
                        <AlertTriangle className="w-4 h-4 text-[var(--accent-red)]" />
                        <span>Visual Diagnostics Warnings</span>
                      </div>
                      <ul className="list-disc list-inside space-y-1 pl-1 font-mono text-[11px]">
                        {thumbResult.warnings.map((warn, idx) => (
                          <li key={idx}>{warn}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Criteria Breakdown */}
                  <div className="cf-card p-5 space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)] block border-b border-[var(--border-line)] pb-2.5">
                      Criterion Breakdown
                    </span>
                    <div className="space-y-3">
                      {thumbResult.criteria.map((crit, idx) => (
                        <div key={idx} className="cf-card p-3 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[var(--text-ink)] font-sora">{crit.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-[var(--text-muted)]">{crit.grade}</span>
                              <span className="font-mono font-bold text-[var(--accent-text)]">{crit.score}</span>
                            </div>
                          </div>
                          {/* Progress bar */}
                          <div className="w-full h-2 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${getScoreBarColor(crit.score)}`}
                              style={{ width: `${crit.score}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary-ink)] leading-relaxed pt-0.5">
                            {crit.reasoning}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Suggestions Checklist */}
                  {thumbResult.suggestions && thumbResult.suggestions.length > 0 && (
                    <div className="cf-card p-5 space-y-3">
                      <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)] block border-b border-[var(--border-line)] pb-2.5">
                        Actionable Improvement Suggestions
                      </span>
                      <ul className="space-y-2">
                        {thumbResult.suggestions.map((sug, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[var(--text-secondary-ink)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-red)] shrink-0 mt-0.5" />
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Provider Note */}
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] px-1">
                    <span>Quality Evaluation</span>
                    <span className="truncate max-w-xs">{thumbResult.providerNote}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: TITLE SCORING ENGINE                                     */}
      {/* ============================================================== */}
      {activeTab === 'title' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Title Form */}
            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleAnalyzeTitle} className="cf-card p-5 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)] block border-b border-[var(--border-line)] pb-2.5">
                  Proposed Video Title
                </span>

                <div className="space-y-1">
                  <div className="relative">
                    <textarea
                      id="video-title-input"
                      rows={3}
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="e.g. 7 Proven YouTube Automation Secrets in 2026"
                      className="cf-input w-full px-3 py-2 text-xs font-mono resize-none leading-relaxed"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[var(--text-muted)]">
                      Ideal length: 45–65 characters
                    </span>
                    <span
                      className={
                        titleInput.length > 70
                          ? 'text-[var(--accent-text)] font-bold'
                          : titleInput.length >= 45
                          ? 'text-[var(--text-ink)] font-bold'
                          : 'text-[var(--text-muted)]'
                      }
                    >
                      {titleInput.length} / 200
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[var(--border-line)]">
                  <div>
                    <label
                      htmlFor="video-topic-input"
                      className="block text-xs font-bold text-[var(--text-secondary-ink)] mb-1"
                    >
                      Video Topic / Niche <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <input
                      id="video-topic-input"
                      type="text"
                      value={titleTopic}
                      onChange={(e) => setTitleTopic(e.target.value)}
                      placeholder="e.g. YouTube Automation & Passive Income"
                      className="cf-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="video-desc-input"
                      className="block text-xs font-bold text-[var(--text-secondary-ink)] mb-1"
                    >
                      Video Synopsis / Hook <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <textarea
                      id="video-desc-input"
                      rows={2}
                      value={titleDescription}
                      onChange={(e) => setTitleDescription(e.target.value)}
                      placeholder="e.g. Step-by-step breakdown of how creators build scalable channel workflows."
                      className="cf-input w-full px-3 py-2 text-xs resize-none"
                    />
                  </div>
                </div>

                {/* Error Banner */}
                {titleError && (
                  <div className="cf-card p-3.5 border-[var(--accent-red)]/50 bg-[var(--accent-pale)] text-[var(--accent-text)] text-xs space-y-1.5">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-red)]" />
                      <span className="leading-snug font-mono">{titleError}</span>
                    </div>
                    {titleError.toLowerCase().includes('quota') && (
                      <p className="text-[11px] text-[var(--accent-text)] pl-6 font-mono">
                        <strong>Note:</strong> Google Gemini project quota is exhausted upstream. Code modifications cannot restore provider quota. Check Google AI Studio plan limits.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!titleInput.trim() || isTitleAnalyzing}
                  className="w-full cf-btn-primary px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTitleAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Auditing Title Hook...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 text-white" />
                      <span>Score Video Title</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right Column: Title Results */}
            <div className="lg:col-span-7">
              {!titleResult && !isTitleAnalyzing && (
                <div className="h-full min-h-[380px] p-8 cf-card flex flex-col items-center justify-center text-center text-[var(--text-muted)]">
                  <div className="w-12 h-12 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] flex items-center justify-center mb-3 text-[var(--accent-red)]">
                    <Type className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold font-sora text-[var(--text-ink)]">No Title Evaluated Yet</h3>
                  <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1 leading-relaxed">
                    Enter a video title on the left to evaluate clarity, curiosity hook strength, specificity anchors, and mobile feed truncation.
                  </p>
                </div>
              )}

              {isTitleAnalyzing && (
                <div className="h-full min-h-[380px] p-8 cf-card flex flex-col items-center justify-center text-center">
                  <RefreshCw className="w-8 h-8 text-[var(--accent-red)] animate-spin mb-3" />
                  <span className="text-sm font-bold font-sora text-[var(--text-ink)]">Analyzing Title CTR Potential...</span>
                  <span className="text-xs text-[var(--text-muted)] mt-1 font-mono">
                    Assessing cognitive friction, emotional hooks, and mobile feed truncation.
                  </span>
                </div>
              )}

              {titleResult && !isTitleAnalyzing && (
                <div className="space-y-4">
                  {/* Title Score Overview */}
                  <div className="cf-card p-5 space-y-3">
                    {/* Provider Status Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
                      <div className="flex items-center gap-2">
                        {titleResult.provider.startsWith('google-gemini') ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--surface-paper)] text-[var(--accent-text)] border border-[var(--border-line)]">
                            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                            <span>AI Title Analysis</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[var(--surface-paper)] text-[var(--text-secondary-ink)] border border-[var(--border-line)]">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                            <span>Offline Diagnostic Mode</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {titleResult.provider.includes('fallback') && (
                      <div className="cf-card p-3.5 border-[var(--accent-red)]/40 bg-[var(--accent-pale)] text-xs text-[var(--accent-text)] leading-relaxed space-y-1">
                        <div className="flex items-center gap-1.5 font-bold font-sora">
                          <AlertTriangle className="w-4 h-4 text-[var(--accent-red)] shrink-0" />
                          <span>Offline Diagnostic Fallback</span>
                        </div>
                        <p className="pl-5 font-mono">
                          {titleResult.providerNote}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-[var(--text-muted)] font-bold">TITLE SCORE</span>
                          <span
                            className={`text-xs font-mono px-2 py-0.5 rounded-full border ${getScoreBadgeColor(
                              titleResult.overallScore
                            )}`}
                          >
                            {titleResult.grade}
                          </span>
                        </div>
                        <div className="text-3xl font-bold text-[var(--text-ink)] font-mono tracking-tight mt-1">
                          {titleResult.overallScore}
                          <span className="text-sm font-normal text-[var(--text-muted)]"> / 100</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-xs font-mono pt-3 sm:pt-0 sm:border-l sm:border-[var(--border-line)] sm:pl-6">
                        <div>
                          <span className="text-[var(--text-muted)] block">Length</span>
                          <span className="text-[var(--text-ink)] font-bold">
                            {titleResult.characterCount} chars ({titleResult.wordCount} words)
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">Curiosity Hook</span>
                          <span className="text-[var(--accent-text)] font-bold">
                            {titleResult.curiosityScore} / 100
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 5 Criteria Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="cf-card p-3 space-y-1">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold block">CLARITY</span>
                      <div className="text-lg font-bold font-mono text-[var(--text-ink)]">
                        {titleResult.clarityScore}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                        <div
                          className={`h-full ${getScoreBarColor(titleResult.clarityScore)}`}
                          style={{ width: `${titleResult.clarityScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="cf-card p-3 space-y-1">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold block">SPECIFICITY</span>
                      <div className="text-lg font-bold font-mono text-[var(--text-ink)]">
                        {titleResult.specificityScore}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                        <div
                          className={`h-full ${getScoreBarColor(titleResult.specificityScore)}`}
                          style={{ width: `${titleResult.specificityScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="cf-card p-3 space-y-1">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold block">CURIOSITY HOOK</span>
                      <div className="text-lg font-bold font-mono text-[var(--text-ink)]">
                        {titleResult.curiosityScore}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                        <div
                          className={`h-full ${getScoreBarColor(titleResult.curiosityScore)}`}
                          style={{ width: `${titleResult.curiosityScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="cf-card p-3 space-y-1">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold block">READABILITY</span>
                      <div className="text-lg font-bold font-mono text-[var(--text-ink)]">
                        {titleResult.readabilityScore}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                        <div
                          className={`h-full ${getScoreBarColor(titleResult.readabilityScore)}`}
                          style={{ width: `${titleResult.readabilityScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="cf-card p-3 space-y-1 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold block">TOPIC RELEVANCE</span>
                      <div className="text-lg font-bold font-mono text-[var(--text-ink)]">
                        {titleResult.relevanceScore !== null ? titleResult.relevanceScore : 'N/A'}
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
                        <div
                          className={`h-full ${getScoreBarColor(titleResult.relevanceScore || 70)}`}
                          style={{ width: `${titleResult.relevanceScore || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Alternative Title Suggestions */}
                  {titleResult.alternativeTitles && titleResult.alternativeTitles.length > 0 && (
                    <div className="cf-card p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2.5">
                        <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
                          Alternative Headline Formulas
                        </span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">1-Click Copy</span>
                      </div>

                      <div className="space-y-2">
                        {titleResult.alternativeTitles.map((alt, idx) => (
                          <div
                            key={idx}
                            className="cf-card p-3 flex items-center justify-between gap-3 text-xs hover:border-[var(--accent-red)] transition-colors"
                          >
                            <span className="text-[var(--text-ink)] font-bold font-sora">{alt}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyAlternative(alt, idx)}
                              className="cf-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono shrink-0"
                            >
                              {copiedIndex === idx ? (
                                <>
                                  <Check className="w-3 h-3 text-[var(--accent-red)]" />
                                  <span className="text-[var(--accent-text)] font-bold">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-[var(--text-muted)]" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actionable Suggestions */}
                  {titleResult.suggestions && titleResult.suggestions.length > 0 && (
                    <div className="cf-card p-5 space-y-3">
                      <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)] block border-b border-[var(--border-line)] pb-2.5">
                        Optimization Recommendations
                      </span>
                      <ul className="space-y-2">
                        {titleResult.suggestions.map((sug, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[var(--text-secondary-ink)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-red)] shrink-0 mt-0.5" />
                            <span>{sug}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Explanations & Engine Note */}
                  <div className="cf-card p-4 text-[11px] text-[var(--text-muted)] font-mono space-y-1">
                    {titleResult.explanations.map((exp, idx) => (
                      <p key={idx}>{exp}</p>
                    ))}
                    <p className="text-[10px] text-[var(--text-muted)] pt-1">
                      Scores are heuristic quality assessments based on creator CTR patterns and do not guarantee actual platform performance.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThumbnailLabPage;
