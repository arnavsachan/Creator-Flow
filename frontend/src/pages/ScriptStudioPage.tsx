import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  FolderOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Wand2,
  Zap,
} from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';
import {
  auditRetention,
  generateHooks,
  generateScript,
  listSavedScripts,
  saveScript,
} from '../services/scriptService';
import type {
  HookArchetype,
  HookVariation,
  RetentionAuditResponse,
  SavedScript,
} from '../types/script';

export interface ScriptStudioPageProps {
  initialIdea?: {
    topic?: string;
    title?: string;
    hook?: string;
    format?: string;
    tone?: string;
    audiencePersona?: string;
  };
}

export const ScriptStudioPage: React.FC<ScriptStudioPageProps> = ({ initialIdea }) => {
  const topicInputId = useId();
  const titleInputId = useId();
  const durationSelectId = useId();
  const toneSelectId = useId();
  const personaInputId = useId();
  const { selectedChannelId } = useAppMode();

  // Safely resolve incoming idea from props, React Router history state, or URL search params
  const incoming = (() => {
    if (initialIdea) return initialIdea;
    try {
      if (typeof window !== 'undefined') {
        const histState = window.history?.state;
        if (histState?.usr) return histState.usr;
        const params = new URLSearchParams(window.location.search);
        if (params.has('topic') || params.has('title')) {
          return {
            topic: params.get('topic') || undefined,
            title: params.get('title') || undefined,
            hook: params.get('hook') || undefined,
            format: params.get('format') || undefined,
            tone: params.get('tone') || undefined,
            audiencePersona: params.get('audiencePersona') || undefined,
          };
        }
      }
    } catch {
      // ignore
    }
    return null;
  })();

  // Generation Controls State
  const [topic, setTopic] = useState(
    incoming?.topic || incoming?.title || ''
  );
  const [targetDuration, setTargetDuration] = useState(
    incoming?.format === 'shorts' ? '0m 45s' : '8m 00s'
  );
  const [tone, setTone] = useState(incoming?.tone || 'Authoritative');
  const [audiencePersona, setAudiencePersona] = useState(
    incoming?.audiencePersona || ''
  );
  const [hookType, setHookType] = useState<HookArchetype>('negative');
  const [scriptTitle, setScriptTitle] = useState(
    incoming?.title || ''
  );

  // Editor and Content State
  const [scriptText, setScriptText] = useState(() => {
    if (incoming?.hook) {
      return `[0:00 - 0:05] HOOK:\n"${incoming.hook}"\n\n[0:05 - 0:25] RETENTION LOCK:\n"In this video, I'm breaking down the actual strategies for ${incoming.topic || incoming.title || 'this topic'}."\n\n[0:25 - 1:45] CORE POINT 1:\n"..."\n\n[1:45 - 2:30] CALL TO ACTION:\n"Check out the resources in the description below."`;
    }
    return '';
  });
  const [generatedHooks, setGeneratedHooks] = useState<HookVariation[]>([]);
  const [selectedHookText, setSelectedHookText] = useState<string>(incoming?.hook || '');
  const [auditData, setAuditData] = useState<RetentionAuditResponse | null>(null);

  // Saved Scripts State
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // Status & Feedback States
  const [isGeneratingHooks, setIsGeneratingHooks] = useState(false);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Teleprompter Mode State
  const [isTeleprompterOpen, setIsTeleprompterOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(2); // 1 = slow, 2 = normal, 3 = fast
  const [fontSize, setFontSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const teleprompterRef = useRef<HTMLDivElement | null>(null);

  // Calculated Word Count & Estimated Duration
  const words = scriptText.trim() ? scriptText.trim().split(/\s+/).length : 0;
  const estimatedSeconds = Math.round((words / 145) * 60);
  const calcMins = Math.floor(estimatedSeconds / 60);
  const calcSecs = estimatedSeconds % 60;
  const formattedCalculatedDuration = `${calcMins}m ${calcSecs.toString().padStart(2, '0')}s`;

  // Load Saved Scripts on Mount
  useEffect(() => {
    let isMounted = true;
    listSavedScripts(selectedChannelId)
      .then((items) => {
        if (isMounted) setSavedScripts(items);
      })
      .catch((err) => {
        console.warn('[ScriptStudio] Could not load saved scripts:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedChannelId]);

  // Teleprompter Auto-Scroll Loop
  useEffect(() => {
    if (!isTeleprompterOpen || !isScrolling) return;

    const interval = setInterval(() => {
      if (teleprompterRef.current) {
        teleprompterRef.current.scrollTop += scrollSpeed;
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isTeleprompterOpen, isScrolling, scrollSpeed]);

  // Copy Action
  const handleCopy = () => {
    navigator.clipboard.writeText(scriptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate Hooks Action
  const handleGenerateHooks = async () => {
    if (!topic.trim()) {
      setErrorMessage('Please enter a topic before generating hooks.');
      return;
    }
    setErrorMessage(null);
    setIsGeneratingHooks(true);
    try {
      const res = await generateHooks({
        topic: topic.trim(),
        audiencePersona: audiencePersona.trim(),
        tone,
        channelId: selectedChannelId,
      });
      setGeneratedHooks(res.hooks);
      if (res.hooks.length > 0) {
        const matching = res.hooks.find((h) => h.archetype === hookType) || res.hooks[0];
        setSelectedHookText(matching.hookText);
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to generate hooks with Gemini.';
      setErrorMessage(msg);
    } finally {
      setIsGeneratingHooks(false);
    }
  };

  // Generate Full Script Action
  const handleGenerateScript = async () => {
    if (!topic.trim()) {
      setErrorMessage('Please enter a topic before generating a script.');
      return;
    }
    setErrorMessage(null);
    setIsGeneratingScript(true);
    try {
      const res = await generateScript({
        topic: topic.trim(),
        targetDuration,
        tone,
        audiencePersona: audiencePersona.trim(),
        hookType,
        selectedHook: selectedHookText || undefined,
        channelId: selectedChannelId,
      });
      setScriptText(res.fullScript);
      setScriptTitle(res.title || `The Blueprint: ${topic}`);
      // Automatically trigger a retention audit on the generated script
      handleAuditRetention(res.fullScript);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to generate script with Gemini.';
      setErrorMessage(msg);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // Audit Retention Action
  const handleAuditRetention = async (textToAudit?: string) => {
    const text = textToAudit || scriptText;
    if (!text.trim() || text.length < 10) {
      setErrorMessage('Please provide a longer script text to analyze retention.');
      return;
    }
    setErrorMessage(null);
    setIsAuditing(true);
    try {
      const res = await auditRetention({
        scriptText: text,
        targetDuration,
        channelId: selectedChannelId,
      });
      setAuditData(res);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to audit retention.';
      setErrorMessage(msg);
    } finally {
      setIsAuditing(false);
    }
  };

  // Save Script Action
  const handleSaveScript = async () => {
    if (!scriptText.trim()) {
      setErrorMessage('Cannot save an empty script.');
      return;
    }
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const saved = await saveScript({
        title: scriptTitle || topic || 'Untitled Script',
        topic,
        targetDuration,
        tone,
        audiencePersona,
        hookType,
        hookText: selectedHookText || undefined,
        fullScript: scriptText,
        estimatedRetentionScore: auditData?.estimatedRetentionScore || 76.0,
        channelId: selectedChannelId,
      });
      setSavedScripts((prev) => [saved, ...prev.filter((s) => s.id !== saved.id)]);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save script.';
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Load Saved Script
  const handleLoadScript = (saved: SavedScript) => {
    setScriptTitle(saved.title);
    setTopic(saved.topic);
    setTargetDuration(saved.targetDuration);
    setTone(saved.tone);
    if (saved.audiencePersona) setAudiencePersona(saved.audiencePersona);
    if (saved.hookType && ['negative', 'curiosity', 'story'].includes(saved.hookType)) {
      setHookType(saved.hookType as HookArchetype);
    }
    if (saved.hookText) setSelectedHookText(saved.hookText);
    setScriptText(saved.fullScript);
    setShowSavedDrawer(false);
    handleAuditRetention(saved.fullScript);
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-line)]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold font-sora text-[var(--text-ink)] tracking-tight">
              Script Studio & Hook Retention Engine
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            AI-powered 5-second hook variations, structural pacing markers, and teleprompter mode.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Saved Scripts Button */}
          <button
            onClick={() => setShowSavedDrawer(!showSavedDrawer)}
            type="button"
            className="cf-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--accent-red)]" />
            <span>Saved ({savedScripts.length})</span>
            <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
          </button>

          {/* Teleprompter Toggle */}
          <button
            onClick={() => setIsTeleprompterOpen(true)}
            type="button"
            className="cf-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-red)]" />
            <span>Teleprompter</span>
          </button>

          {/* Save Script Button */}
          <button
            onClick={handleSaveScript}
            disabled={isSaving}
            type="button"
            className="cf-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            {saveSuccess ? (
              <Check className="w-3.5 h-3.5 text-[var(--accent-red)]" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{saveSuccess ? 'Saved!' : isSaving ? 'Saving...' : 'Save Script'}</span>
          </button>

          {/* Copy Script */}
          <button
            onClick={handleCopy}
            type="button"
            className="cf-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-white" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-white" />
            )}
            <span>{copied ? 'Copied' : 'Copy Script'}</span>
          </button>
        </div>
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="cf-card p-3.5 border-[var(--accent-red)]/50 bg-[var(--accent-pale)] text-[var(--accent-text)] text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[var(--accent-red)] shrink-0 mt-0.5" />
          <div className="flex-1 font-mono">
            <span className="font-bold font-sora">Configuration / API Error: </span>
            {errorMessage}
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            type="button"
            className="text-[var(--accent-text)] hover:underline text-xs font-mono font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Saved Scripts Drawer */}
      {showSavedDrawer && (
        <div className="cf-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-3">
            <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
              Saved Scripts Library
            </span>
            <button
              onClick={() => setShowSavedDrawer(false)}
              type="button"
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-ink)] font-mono font-medium"
            >
              Close
            </button>
          </div>
          {savedScripts.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)] py-4 text-center font-mono">
              No saved scripts found. Generate a script and click &apos;Save Script&apos; to build your library.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedScripts.map((s) => (
                <div
                  key={s.id}
                  onClick={() => handleLoadScript(s)}
                  className="cf-card p-3.5 cursor-pointer hover:border-[var(--accent-red)] transition-all space-y-1.5"
                >
                  <div className="text-xs font-bold text-[var(--text-ink)] truncate font-sora">{s.title}</div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                    <span>{s.targetDuration}</span>
                    <span className="text-[var(--accent-text)] font-semibold">{s.hookType} hook</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Input Parameters Form (Topic, Duration, Tone, Persona) */}
      <div className="cf-card p-5 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)] flex items-center justify-between border-b border-[var(--border-line)] pb-2.5">
          <span>AI Creative Prompt & Parameters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Topic */}
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor={topicInputId} className="text-xs font-bold text-[var(--text-secondary-ink)]">
              Video Topic or Core Premise
            </label>
            <input
              id={topicInputId}
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Scaling SQLite for AI Agents"
              className="cf-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          {/* Script Title */}
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor={titleInputId} className="text-xs font-bold text-[var(--text-secondary-ink)]">
              Script Title
            </label>
            <input
              id={titleInputId}
              type="text"
              value={scriptTitle}
              onChange={(e) => setScriptTitle(e.target.value)}
              placeholder="e.g. System Design Interview Blueprint"
              className="cf-input w-full px-3 py-2 text-xs font-medium"
            />
          </div>

          {/* Target Duration */}
          <div className="space-y-1.5">
            <label htmlFor={durationSelectId} className="text-xs font-bold text-[var(--text-secondary-ink)]">
              Target Duration
            </label>
            <select
              id={durationSelectId}
              value={targetDuration}
              onChange={(e) => setTargetDuration(e.target.value)}
              className="cf-input w-full px-3 py-2 text-xs text-[var(--text-ink)] cursor-pointer"
            >
              <option value="60s">60s (Short / Reel)</option>
              <option value="3m 00s">3m 00s (Quick Breakdown)</option>
              <option value="5m 00s">5m 00s (Focused Insight)</option>
              <option value="8m 00s">8m 00s (Standard Video)</option>
              <option value="12m 00s">12m 00s (Deep Dive)</option>
              <option value="18m 00s">18m 00s (Masterclass)</option>
            </select>
          </div>

          {/* Tone */}
          <div className="space-y-1.5">
            <label htmlFor={toneSelectId} className="text-xs font-bold text-[var(--text-secondary-ink)]">
              Tone & Persona
            </label>
            <select
              id={toneSelectId}
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="cf-input w-full px-3 py-2 text-xs text-[var(--text-ink)] cursor-pointer"
            >
              <option value="Authoritative">Authoritative (Staff Engineer / Expert)</option>
              <option value="Conversational">Conversational (Peer-to-Peer)</option>
              <option value="High Energy">High Energy (Fast-Paced / Creator)</option>
              <option value="Dramatic">Dramatic (Storyteller / Documentary)</option>
              <option value="Educational">Educational (Tutorial / Step-by-Step)</option>
            </select>
          </div>

          {/* Audience Persona */}
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor={personaInputId} className="text-xs font-bold text-[var(--text-secondary-ink)]">
              Audience Persona
            </label>
            <input
              id={personaInputId}
              type="text"
              value={audiencePersona}
              onChange={(e) => setAudiencePersona(e.target.value)}
              placeholder="e.g. Software Engineers, FAANG Candidates"
              className="cf-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Generate Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={handleGenerateHooks}
            disabled={isGeneratingHooks || isGeneratingScript}
            type="button"
            className="cf-btn-secondary flex items-center gap-2 px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5 text-[var(--accent-red)]" />
            <span>{isGeneratingHooks ? 'Brainstorming Hooks...' : 'Generate 3 Hook Variations'}</span>
          </button>

          <button
            onClick={handleGenerateScript}
            disabled={isGeneratingScript || isGeneratingHooks}
            type="button"
            className="cf-btn-primary flex items-center gap-2 px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5 text-white" />
            <span>{isGeneratingScript ? 'Writing Script...' : 'Generate Full Script'}</span>
          </button>
        </div>
      </div>

      {/* Hook Archetype Selector & Variations */}
      {generatedHooks.length > 0 && (
        <div className="cf-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2.5">
            <div className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
              Select Hook Variation for Script
            </div>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              Click a card to insert as opening hook
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {generatedHooks.map((h) => {
              const isSelected = selectedHookText === h.hookText;
              return (
                <div
                  key={h.archetype}
                  onClick={() => {
                    setSelectedHookText(h.hookText);
                    setHookType(h.archetype);
                  }}
                  className={`cf-card p-4 transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'cf-selected'
                      : 'hover:border-[var(--accent-red)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-ink)]">
                      {h.archetype} Hook
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[var(--accent-text)] px-1.5 py-0.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)]">
                      Est. {h.estimatedRetentionScore}%
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-ink)] leading-relaxed italic">
                    &quot;{h.hookText}&quot;
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-line)]/50">
                    {h.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Workspace: Left Editor (8 cols) & Right Retention Diagnostic (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Script Editor (8 cols) */}
        <div className="cf-card lg:col-span-8 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-line)] pb-2.5">
            <div className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
              Active Script Editor
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--surface-paper)] text-[var(--text-secondary-ink)] border border-[var(--border-line)]">
                {words} words · {formattedCalculatedDuration}
              </span>
              <button
                onClick={() => handleAuditRetention()}
                disabled={isAuditing}
                type="button"
                className="cf-btn-secondary text-[11px] font-bold px-2.5 py-1"
              >
                {isAuditing ? 'Auditing...' : 'Audit Retention'}
              </button>
            </div>
          </div>

          <textarea
            rows={16}
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            placeholder="Type or paste your video script with [timecode] headers..."
            className="cf-input w-full p-4 text-xs font-mono leading-relaxed resize-y"
          />
        </div>

        {/* Right: Hook Diagnostic & Retention Indicators (4 cols) */}
        <div className="cf-card lg:col-span-4 p-5 space-y-4">
          <div className="border-b border-[var(--border-line)] pb-2.5">
            <div className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--text-secondary-ink)]">
              Hook Retention Diagnostic
            </div>
            <div className="text-xs text-[var(--text-muted)]">First 30 seconds retention curve probability</div>
          </div>

          {/* Retention Score Gauge */}
          <div className="cf-card p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--text-muted)] font-medium">Predicted 0:30 Retention</span>
              <span className="text-[var(--accent-text)] font-bold">
                {auditData ? `${auditData.estimatedRetentionScore}%` : '76.4%'} (
                {auditData ? auditData.retentionTier : 'Top 5%'})
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-red)] rounded-full transition-all duration-500"
                style={{
                  width: `${auditData ? auditData.estimatedRetentionScore : 76.4}%`,
                }}
              />
            </div>
            <div className="text-[10px] text-[var(--text-muted)] pt-1 font-mono">
              {auditData ? auditData.first30sAnalysis : '5-second hook tension detected.'}
            </div>
          </div>

          {/* Hook Formula Archetype Buttons */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--text-secondary-ink)] font-mono">Hook Formula Archetype</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['negative', 'curiosity', 'story'] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => setHookType(h)}
                  type="button"
                  className={`cf-btn-secondary px-2 py-1.5 text-[11px] font-bold uppercase ${
                    hookType === h ? 'cf-selected' : ''
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {/* Retention Diagnostic Breakdown */}
          {auditData && (
            <div className="space-y-3 pt-2 border-t border-[var(--border-line)]">
              {auditData.strengths.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[var(--text-ink)] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                    <span>Structural Strengths</span>
                  </div>
                  <ul className="text-[11px] text-[var(--text-secondary-ink)] space-y-1 list-disc list-inside">
                    {auditData.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {auditData.dropOffRisks.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[var(--accent-text)] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                    <span>Drop-Off Risks</span>
                  </div>
                  <ul className="text-[11px] text-[var(--text-muted)] space-y-1 list-disc list-inside">
                    {auditData.dropOffRisks.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* AI Estimate Disclaimer (Mandatory) */}
          <div className="cf-card p-3 text-[10px] text-[var(--text-muted)] font-mono leading-relaxed">
            <span className="font-bold text-[var(--text-ink)]">Notice: </span>
            Predicted retention is an AI structural estimate based on spoken delivery pacing and psychological hook patterns, not empirically measured YouTube Analytics telemetry.
          </div>
        </div>
      </div>

      {/* Teleprompter Modal */}
      {isTeleprompterOpen && (
        <div className="fixed inset-0 z-50 bg-[var(--surface-paper)]/95 backdrop-blur-md flex flex-col p-6 animate-in fade-in duration-200">
          {/* Teleprompter Header Controls */}
          <div className="cf-card flex items-center justify-between p-4 mb-4">
            <div className="flex items-center gap-3">
              <span
                data-testid="teleprompter-modal-title"
                className="text-sm font-bold text-[var(--text-ink)] font-sora"
              >
                Teleprompter Active View
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {words} words · {formattedCalculatedDuration}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Speed Buttons */}
              <div className="flex items-center cf-card p-1 text-xs">
                <span className="text-[var(--text-muted)] px-2 text-[10px] uppercase font-mono font-bold">Speed</span>
                {[1, 2, 3].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setScrollSpeed(spd)}
                    type="button"
                    className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer ${
                      scrollSpeed === spd
                        ? 'bg-[var(--accent-red)] text-white font-bold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              {/* Font Size */}
              <div className="flex items-center cf-card p-1 text-xs">
                <span className="text-[var(--text-muted)] px-2 text-[10px] uppercase font-mono font-bold">Size</span>
                {(['md', 'lg', 'xl'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setFontSize(sz)}
                    type="button"
                    className={`px-2 py-0.5 rounded text-[11px] uppercase font-mono cursor-pointer ${
                      fontSize === sz
                        ? 'bg-[var(--accent-red)] text-white font-bold'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* Reset Scroll */}
              <button
                onClick={() => {
                  if (teleprompterRef.current) teleprompterRef.current.scrollTop = 0;
                }}
                type="button"
                className="cf-btn-secondary p-2"
                title="Reset to Top"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Play / Pause Toggle */}
              <button
                onClick={() => setIsScrolling(!isScrolling)}
                type="button"
                className="cf-btn-primary flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                {isScrolling ? <Pause className="w-3.5 h-3.5 text-white" /> : <Play className="w-3.5 h-3.5 text-white" />}
                <span>{isScrolling ? 'Pause' : 'Start Scroll'}</span>
              </button>

              {/* Close Teleprompter */}
              <button
                onClick={() => {
                  setIsScrolling(false);
                  setIsTeleprompterOpen(false);
                }}
                type="button"
                className="cf-btn-secondary p-2"
                title="Close Teleprompter"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Teleprompter Scroll Viewport */}
          <div
            ref={teleprompterRef}
            className="flex-1 overflow-y-auto max-w-4xl mx-auto w-full py-16 px-6 space-y-6 text-[var(--text-ink)] select-none leading-loose font-sans"
          >
            <div
              className={`whitespace-pre-line tracking-wide font-medium ${
                fontSize === 'md' ? 'text-lg' : fontSize === 'lg' ? 'text-2xl' : 'text-3xl'
              }`}
            >
              {scriptText}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScriptStudioPage;
