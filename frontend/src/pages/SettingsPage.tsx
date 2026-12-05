import React, { useState } from 'react';
import { Check, Key, Save, Server, Sliders } from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';

export const SettingsPage: React.FC = () => {
  const { dataState, setDataState } = useAppMode();
  const [saved, setSaved] = useState(false);
  const [apiUrl, setApiUrl] = useState('http://127.0.0.1:8000/api/v1');
  const [quotaLimit, setQuotaLimit] = useState('10000');

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-[1000px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-line)]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.09em] text-[var(--accent-text-red)] font-semibold block mb-0.5">
            PREFERENCES
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-ink)] tracking-tight">
            System Preferences & Integrations
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-2xl leading-relaxed">
            Configure backend telemetry endpoints, YouTube Data API tokens, and AI model parameters.
          </p>
        </div>
        <button
          onClick={handleSave}
          type="button"
          className="cf-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer shadow-sm"
        >
          {saved ? <Check className="w-3.5 h-3.5 text-white" /> : <Save className="w-3.5 h-3.5" />}
          <span>{saved ? 'Saved' : 'Save Preferences'}</span>
        </button>
      </div>

      <div className="space-y-5">
        {/* Backend Endpoint Config */}
        <div className="cf-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-ink)] font-mono">
            <Server className="w-4 h-4 text-[var(--accent-red)]" />
            <span>Telemetry & Backend Ingestion API</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[var(--text-ink)] font-semibold text-xs">Backend Base URL</label>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="cf-input w-full font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[var(--text-ink)] font-semibold text-xs">Daily API Quota Limit (Units)</label>
              <input
                type="text"
                value={quotaLimit}
                onChange={(e) => setQuotaLimit(e.target.value)}
                className="cf-input w-full font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Environment Mode */}
        <div className="cf-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-ink)] font-mono">
            <Sliders className="w-4 h-4 text-[var(--accent-red)]" />
            <span>Developer Sandbox & Mock Data State</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-[var(--text-ink)]">Current Data State Mode</div>
              <div className="text-[var(--text-muted)] mt-0.5">Toggle between synthetic demo sandbox and live API streaming.</div>
            </div>

            <div className="flex items-center bg-[var(--paper-neutral-tint)] border border-[var(--border-line)] rounded-xl p-0.5 text-xs">
              {(['DEMO', 'LIVE', 'STALE', 'UNAVAILABLE'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setDataState(st)}
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                    dataState === st
                      ? 'bg-[var(--accent-pale-red)] text-[var(--accent-text-red)] border border-[var(--accent-red)] font-bold shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Security / Tokens */}
        <div className="cf-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-ink)] font-mono">
            <Key className="w-4 h-4 text-[var(--accent-red)]" />
            <span>YouTube Data API v3 OAuth Credentials</span>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--paper-neutral-tint)] border border-[var(--border-line)] text-xs text-[var(--text-secondary-ink)] font-mono flex items-center justify-between">
            <span className="font-semibold">OAuth 2.0 Web Application Client</span>
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
              Configured in backend/.env
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
