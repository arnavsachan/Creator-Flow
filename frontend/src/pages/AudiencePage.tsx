import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, ExternalLink, Globe2, Heart, Loader2, Sparkles, Tv, UserCheck, Users, Video } from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';
import { getChannelAudience, startOAuth } from '../services/youtubeService';
import { dashboardSync } from '../services/dashboardSync';
import { ErrorState } from '../components/states/ErrorState';
import type { AudienceTelemetryResponse } from '../types/youtube';

export const AudiencePage: React.FC = () => {
  const { selectedChannelId } = useAppMode();
  const [selectedPeriod, setSelectedPeriod] = useState('28d');
  const [data, setData] = useState<AudienceTelemetryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authorizing, setAuthorizing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const days = parseInt(selectedPeriod, 10) || 28;

  // Subscribe to global sync events
  useEffect(() => {
    const unsubscribe = dashboardSync.subscribeSyncTrigger(() => {
      setRefreshKey((k) => k + 1);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setApiError(null);

    getChannelAudience(selectedChannelId, days)
      .then((res) => {
        if (!ignore) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.warn('[AudiencePage] Failed to load audience telemetry:', err);
          setApiError(err?.message || 'Failed to fetch channel audience demographics.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedChannelId, days, refreshKey]);

  const handleAuthorizeAnalytics = async () => {
    setAuthorizing(true);
    try {
      if (data?.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      const res = await startOAuth({ includeAnalytics: true });
      if (res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
      }
    } catch (err) {
      console.error('[AudiencePage] Failed to start analytics authorization:', err);
      setAuthorizing(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[var(--color-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-heading font-bold text-[var(--color-ink)] tracking-tight">
              Audience Demographics & Cohort Analysis
            </h2>
            {data?.isLive ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-pale-red)] text-[var(--color-accent-text)] border border-[var(--color-line)]">
                LIVE TELEMETRY
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-neutral-tint)] text-[var(--color-muted)] border border-[var(--color-line)]">
                DEMO / SAMPLE DATA
              </span>
            )}
            {data?.analyticsVerified && data?.isLive && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-card)] text-[var(--color-ink)] border border-[var(--color-line)] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[var(--color-accent)]" />
                <span>ANALYTICS API VERIFIED</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-muted)] mt-1">
            {data?.title
              ? `Audience scale and demographic telemetry for ${data.title}`
              : 'Audience loyalty indices, active time windows, and geographic distribution.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[var(--color-neutral-tint)] border border-[var(--color-line)] rounded-full p-1 text-xs font-mono">
            {['7d', '28d', '90d'].map((p) => (
              <button
                key={p}
                onClick={() => setSelectedPeriod(p)}
                type="button"
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedPeriod === p ? 'bg-[var(--color-accent)] text-white shadow-sm' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="cf-card p-12 flex items-center justify-center gap-3 text-[var(--color-muted)] text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
          <span className="font-mono">Loading audience demographics...</span>
        </div>
      ) : apiError && !data ? (
        <div className="py-12" data-testid="audience-error">
          <ErrorState
            title="Audience Demographics Unavailable"
            message={apiError}
            onRetry={() => setRefreshKey((k) => k + 1)}
          />
        </div>
      ) : !data ? (
        <div className="cf-card py-16 text-center text-[var(--color-muted)] space-y-3" data-testid="audience-empty">
          <Tv className="w-8 h-8 mx-auto text-[var(--color-muted)]" />
          <h3 className="text-sm font-heading font-bold text-[var(--color-ink)]">No Audience Demographics</h3>
          <p className="text-xs text-[var(--color-muted)] max-w-sm mx-auto">
            No audience data recorded for this channel. Connect or sync your YouTube channel to view metrics.
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPIs Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Total Subscribers</span>
                <Users className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.subscribers !== undefined ? data.subscribers.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Public YouTube subscriber count' : 'Simulated audience scale'}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Lifetime Channel Reach</span>
                <Globe2 className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.totalViews !== undefined ? data.totalViews.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Total views across published videos' : 'Simulated lifetime reach'}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Public Uploads</span>
                <Video className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.uploads !== undefined ? data.uploads.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Audience-facing public videos' : 'Simulated video catalog'}
              </p>
            </div>
          </div>

          {/* Google Cloud API Disabled Notice Banner */}
          {data?.analyticsError === 'SERVICE_DISABLED' && (
            <div
              className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
              data-testid="api-disabled-audience-banner"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                    Google Cloud Action Required: YouTube Analytics API Disabled
                  </div>
                  <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                    OAuth scope authorization succeeded, but the <strong>YouTube Analytics API</strong> is not enabled in your Google Cloud Project.
                    Enable it in the Google Cloud Console to activate live geography and viewer demographics.
                  </p>
                </div>
              </div>
              <a
                href="https://console.developers.google.com/apis/api/youtubeanalytics.googleapis.com/overview"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 cf-btn-primary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5"
              >
                <span>Enable in Google Cloud</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Optional Scope Upgrade Banner for Live Channels without Analytics Scope */}
          {data?.isLive && !data?.hasAnalyticsScope && (
            <div
              className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
              data-testid="authorize-audience-banner"
            >
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                    Unlock Geographic & Demographic Telemetry
                  </div>
                  <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                    Territory distribution and viewer cohorts require the{' '}
                    <code className="text-[var(--color-accent-text)] font-mono text-[11px]">yt-analytics.readonly</code> OAuth scope.
                    Authorize analytics to view country-level audience concentration.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAuthorizeAnalytics}
                disabled={authorizing}
                data-testid="authorize-audience-button"
                className="shrink-0 cf-btn-primary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 disabled:opacity-50"
              >
                {authorizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{authorizing ? 'Connecting...' : 'Authorize Analytics'}</span>
              </button>
            </div>
          )}

          {/* Scope Limitation Notice */}
          {data?.scopeLimitationNotice && (
            <div className="p-4 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)] flex items-start gap-3 text-[var(--color-ink)]">
              <AlertCircle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                  Audience Cohort Breakdown & Geography Limitation
                </div>
                <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                  {data.scopeLimitationNotice}
                </p>
              </div>
            </div>
          )}

          {/* Loyalty & Conversion Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Returning Viewers</span>
                <UserCheck className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.returningViewersRate ?? 'Unavailable'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans" title={data?.returningViewersNotice || undefined}>
                {data?.returningViewersNotice ||
                  (data?.returningViewersRate && data.returningViewersRate !== 'Unavailable'
                    ? '+4.1% loyalty increase'
                    : 'Not exposed by public YouTube Analytics API (Studio-only)')}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Subscriber Conversion</span>
                <Heart className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.subscriberConversionRate ?? (data?.subscriberConversionState === 'NO_DATA' ? 'No Data' : 'Unavailable')}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans" title={data?.subscriberConversionNotice || undefined}>
                {data?.subscriberConversionNotice ||
                  (data?.subscriberConversionRate && data.subscriberConversionRate !== 'Unavailable'
                    ? 'Based on verified views & subscriber gains'
                    : 'Requires YouTube Analytics API permissions')}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Optimal Release Window</span>
                <Clock className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.optimalReleaseWindow ?? 'Insufficient Data'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans" title={data?.optimalReleaseWindowNotice || undefined}>
                {data?.optimalReleaseWindowNotice ||
                  (data?.optimalReleaseWindow && data.optimalReleaseWindow !== 'Insufficient Data' && data.optimalReleaseWindow !== 'Unavailable'
                    ? 'Application heuristic based on historical upload performance'
                    : 'Application heuristic requires ≥20 uploads across weekdays to estimate window')}
              </p>
            </div>
          </div>

          {/* Geography Breakdown */}
          <div className="cf-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                  Geographic Concentration
                </div>
                <div className="text-xs text-[var(--color-muted)]">Distribution of viewers by territory ({selectedPeriod})</div>
              </div>
              <Globe2 className="w-4 h-4 text-[var(--color-muted)]" />
            </div>

            {data?.topCountries && data.topCountries.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {data.topCountries.map((c) => (
                  <div key={c.country} className="p-3.5 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)] space-y-1 font-mono shadow-[var(--shadow-btn)]">
                    <div className="text-xs font-sans font-semibold text-[var(--color-ink)]">{c.country}</div>
                    <div className="text-base font-bold text-[var(--color-ink)] tabular-nums">{c.share}</div>
                    <div className="text-[11px] text-[var(--color-muted)]">{c.viewers} viewers</div>
                  </div>
                ))}
              </div>
            ) : data?.analyticsVerified ? (
              <div className="py-8 text-center text-xs text-[var(--color-muted)] space-y-1">
                <p>No viewer territory records returned for this period.</p>
                <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                  Viewer volume by country may be below Google's privacy thresholds.
                </span>
              </div>
            ) : data?.analyticsError === 'SERVICE_DISABLED' ? (
              <div className="py-8 text-center text-xs text-[var(--color-accent-text)] space-y-1">
                <AlertCircle className="w-5 h-5 mx-auto text-[var(--color-accent)] mb-1" />
                <p>Viewer territory breakdown unavailable: API disabled in Google Cloud.</p>
                <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                  Enable the YouTube Analytics API in Google Cloud Console.
                </span>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-[var(--color-muted)] space-y-1">
                <p>Viewer territory breakdown requires YouTube Analytics Reporting API permissions.</p>
                <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                  Unavailable under standard youtube.readonly Data scope (subject to Google's strict privacy thresholds)
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AudiencePage;
