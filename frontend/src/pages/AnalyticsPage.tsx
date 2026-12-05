import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Download, ExternalLink, Eye, Filter, Loader2, RefreshCw, Sparkles, Tv, Users, Video } from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';
import { getChannelAnalytics, startOAuth } from '../services/youtubeService';
import { dashboardSync } from '../services/dashboardSync';
import { ErrorState } from '../components/states/ErrorState';
import type { AnalyticsTelemetryResponse } from '../types/youtube';

export const AnalyticsPage: React.FC = () => {
  const { selectedChannelId, connectedChannel, syncTelemetry } = useAppMode();
  const [selectedPeriod, setSelectedPeriod] = useState('28d');
  const [data, setData] = useState<AnalyticsTelemetryResponse | null>(null);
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

    getChannelAnalytics(selectedChannelId, days)
      .then((res) => {
        if (!ignore) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.warn('[AnalyticsPage] Failed to load analytics:', err);
          setApiError(err?.message || 'Failed to fetch channel analytics telemetry.');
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
      console.error('[AnalyticsPage] Failed to start analytics authorization:', err);
      setAuthorizing(false);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const syncedTimestamp = dashboardSync.getLastSyncedAt() || new Date().toISOString();
    const rows = [
      ['Metric', 'Value', 'Source', 'Sync Timestamp'],
      ['Channel Title', `"${data.title.replace(/"/g, '""')}"`, data.isLive ? 'Live YouTube Channel' : 'Simulated Sandbox', syncedTimestamp],
      ['Channel ID', `"${data.channelId}"`, data.isLive ? 'YouTube Data API v3' : 'Simulated Sandbox', syncedTimestamp],
      ['Lifetime Views', data.totalViews.toString(), data.isLive ? 'YouTube Data API v3 (Verified)' : 'Simulated Sandbox', syncedTimestamp],
      ['Total Subscribers', data.totalSubscribers.toString(), data.isLive ? 'YouTube Data API v3 (Verified)' : 'Simulated Sandbox', syncedTimestamp],
      ['Public Uploads', data.totalVideos.toString(), data.isLive ? 'YouTube Data API v3 (Verified)' : 'Simulated Sandbox', syncedTimestamp],
    ];

    if (data.hasAnalyticsScope && data.trafficSources && data.trafficSources.length > 0) {
      data.trafficSources.forEach((ts) => {
        rows.push([`Traffic Source: ${ts.source}`, `${ts.views} views (${ts.percentage})`, 'YouTube Analytics API v2 (Verified)', syncedTimestamp]);
      });
    } else {
      rows.push([
        'Inbound Traffic Sources',
        data.hasAnalyticsScope ? 'No data for period' : 'Unavailable',
        data.hasAnalyticsScope ? 'YouTube Analytics API v2' : 'Requires yt-analytics.readonly scope',
        syncedTimestamp,
      ]);
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `youtube-channel-${data.channelId}-telemetry.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-heading font-bold text-[var(--color-ink)] tracking-tight">
              Channel Telemetry & Deep Analytics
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
              ? `Channel metrics and traffic telemetry for ${data.title}`
              : 'Traffic discovery vectors, retention curves, and device distribution metrics.'}
            {data?.isLive && (
              <span className="text-[var(--color-muted)] block text-[11px] mt-0.5 font-mono">
                Verified channel metrics shown • Lookback window ({selectedPeriod}) applied
                {dashboardSync.getLastSyncedAt() ? ` • Synced ${dashboardSync.getLastSyncedAt()}` : ''}.
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Working Date Range Selector */}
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

          {/* Page-level Sync Button */}
          <button
            type="button"
            onClick={async () => {
              if (connectedChannel) {
                try {
                  await syncTelemetry();
                } catch (err) {
                  console.warn('[AnalyticsPage] sync error:', err);
                }
              } else {
                dashboardSync.triggerSync();
              }
              setRefreshKey((k) => k + 1);
            }}
            disabled={loading}
            data-testid="analytics-sync-button"
            className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold"
            title="Sync analytics telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          {/* Page-level Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || loading}
            data-testid="export-csv-button"
            className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="cf-card p-12 flex items-center justify-center gap-3 text-[var(--color-muted)] text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
          <span className="font-mono">Loading channel analytics...</span>
        </div>
      ) : apiError && !data ? (
        <div className="py-12" data-testid="analytics-error">
          <ErrorState
            title="Channel Analytics Unavailable"
            message={apiError}
            onRetry={() => setRefreshKey((k) => k + 1)}
          />
        </div>
      ) : !data ? (
        <div className="cf-card py-16 text-center text-[var(--color-muted)] space-y-3" data-testid="analytics-empty">
          <Tv className="w-8 h-8 mx-auto text-[var(--color-muted)]" />
          <h3 className="text-sm font-heading font-bold text-[var(--color-ink)]">No Analytics Telemetry</h3>
          <p className="text-xs text-[var(--color-muted)] max-w-sm mx-auto">
            No analytics data found for this channel. Connect or sync your YouTube channel to load live metrics.
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPIs Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Lifetime Views</span>
                <Eye className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.totalViews !== undefined ? data.totalViews.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Verified via YouTube Data API v3' : 'Sample demo channel telemetry'}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Total Subscribers</span>
                <Users className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.totalSubscribers !== undefined ? data.totalSubscribers.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Current public subscriber count' : 'Simulated audience scale'}
              </p>
            </div>

            <div className="cf-card p-5 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                <span>Public Uploads</span>
                <Video className="w-4 h-4 text-[var(--color-muted)]" />
              </div>
              <div className="text-2xl font-mono font-bold text-[var(--color-ink)] tabular-nums">
                {data?.totalVideos !== undefined ? data.totalVideos.toLocaleString('en-US') : '—'}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] font-sans">
                {data?.isLive ? 'Published videos on channel' : 'Simulated content count'}
              </p>
            </div>
          </div>

          {/* Google Cloud API Disabled Notice Banner */}
          {data?.analyticsError === 'SERVICE_DISABLED' && (
            <div
              className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
              data-testid="api-disabled-banner"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                    Google Cloud Action Required: YouTube Analytics API Disabled
                  </div>
                  <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                    OAuth scope authorization succeeded, but the <strong>YouTube Analytics API</strong> is not enabled in your Google Cloud Project.
                    Enable it in the Google Cloud Console to activate live reports.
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
              data-testid="authorize-analytics-banner"
            >
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                    Unlock YouTube Analytics Reporting
                  </div>
                  <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                    Granular discovery vectors, daily view trajectories, and watch-time analytics require the{' '}
                    <code className="text-[var(--color-accent-text)] font-mono text-[11px]">yt-analytics.readonly</code> OAuth scope.
                    Authorize analytics to unlock verified reports.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAuthorizeAnalytics}
                disabled={authorizing}
                data-testid="authorize-analytics-button"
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
                  Granular Traffic Vectors & Retention API Limitation
                </div>
                <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                  {data.scopeLimitationNotice}
                </p>
              </div>
            </div>
          )}

          {/* Traffic Sources & Retention Curve Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Traffic Sources Table (6 cols) */}
            <div className="lg:col-span-6 cf-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                    Discovery Vectors
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">Breakdown of inbound traffic algorithms ({selectedPeriod})</div>
                </div>
                <Filter className="w-4 h-4 text-[var(--color-muted)]" />
              </div>

              {data?.trafficSources && data.trafficSources.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-[var(--color-line)] text-[var(--color-muted)] font-mono text-[10px] uppercase font-semibold">
                        <th className="pb-2.5">Source</th>
                        <th className="pb-2.5 text-right">Views</th>
                        <th className="pb-2.5 text-right">Share</th>
                        <th className="pb-2.5 text-right">Trend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dashed divide-[var(--color-line)]/50 font-mono">
                      {data.trafficSources.map((item) => (
                        <tr key={item.source} className="hover:bg-[var(--color-neutral-tint)]/60 transition-colors">
                          <td className="py-3 text-[var(--color-ink)] font-sans font-semibold">{item.source}</td>
                          <td className="py-3 text-right text-[var(--color-ink)] tabular-nums">{item.views.toLocaleString()}</td>
                          <td className="py-3 text-right text-[var(--color-muted)] tabular-nums">{item.percentage}</td>
                          <td className="py-3 text-right text-[var(--color-accent-text)] tabular-nums font-bold">{item.change || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : data?.analyticsVerified ? (
                <div className="py-12 text-center text-xs text-[var(--color-muted)] space-y-2">
                  <Tv className="w-6 h-6 mx-auto text-[var(--color-muted)]" />
                  <p>0 traffic source records returned for this period.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Data may be below Google's privacy aggregation thresholds.
                  </span>
                </div>
              ) : data?.analyticsError === 'SERVICE_DISABLED' ? (
                <div className="py-12 text-center text-xs text-[var(--color-accent-text)] space-y-2">
                  <AlertCircle className="w-6 h-6 mx-auto text-[var(--color-accent)]" />
                  <p>Discovery vectors unavailable: API disabled in Google Cloud.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Enable the YouTube Analytics API in Google Cloud Console.
                  </span>
                </div>
              ) : data?.hasAnalyticsScope ? (
                <div className="py-12 text-center text-xs text-[var(--color-muted)] space-y-2">
                  <Tv className="w-6 h-6 mx-auto text-[var(--color-muted)]" />
                  <p>Traffic source data temporarily unavailable from upstream service.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Retry or check API quota status.
                  </span>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-[var(--color-muted)] space-y-2">
                  <Tv className="w-6 h-6 mx-auto text-[var(--color-muted)]" />
                  <p>Inbound traffic vectors require YouTube Analytics Reporting API permissions.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Unavailable under standard youtube.readonly Data scope (subject to Google's privacy thresholds)
                  </span>
                </div>
              )}
            </div>

            {/* Retention Curve / Daily Performance Chart (6 cols) */}
            <div className="lg:col-span-6 cf-card p-6 space-y-4">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-[0.09em] text-[var(--color-muted)]">
                  {data?.timeSeries && data.timeSeries.length > 0 ? 'Daily Views Performance' : 'Audience Retention Decay Curve'}
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {data?.timeSeries && data.timeSeries.length > 0
                    ? `Verified daily views over the last ${selectedPeriod}`
                    : 'Long-form retention benchmark vs Shorts'}
                </div>
              </div>

              {data?.timeSeries && data.timeSeries.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" strokeOpacity={0.15} vertical={false} />
                      <XAxis dataKey="date" stroke="var(--color-muted)" fontSize={10} tickLine={false} tickFormatter={(d) => d.slice(5)} />
                      <YAxis stroke="var(--color-muted)" fontSize={11} tickLine={false} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="cf-card p-2.5 rounded-xl shadow-xl text-xs space-y-1">
                                <div className="text-[var(--color-muted)] font-mono">{label}</div>
                                <div className="text-[var(--color-accent-text)] font-mono font-bold">Views: {payload[0]?.value?.toLocaleString()}</div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="views" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : data?.retentionChart ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.retentionChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" strokeOpacity={0.15} vertical={false} />
                      <XAxis dataKey="timestamp" stroke="var(--color-muted)" fontSize={11} tickLine={false} />
                      <YAxis stroke="var(--color-muted)" fontSize={11} tickLine={false} tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="cf-card p-2.5 rounded-xl shadow-xl text-xs space-y-1">
                                <div className="text-[var(--color-muted)] font-mono">{label}</div>
                                <div className="text-[var(--color-accent-text)] font-mono font-bold">Long-form: {payload[0]?.value}%</div>
                                <div className="text-[var(--color-ink)] font-mono">Shorts: {payload[1]?.value}%</div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="longForm" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="shortForm" fill="var(--color-ink)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : data?.analyticsVerified ? (
                <div className="py-12 text-center text-xs text-[var(--color-muted)] space-y-2">
                  <div className="w-6 h-6 mx-auto text-[var(--color-muted)] font-mono font-bold">%</div>
                  <p>0 daily performance records returned for this period.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    No time-series analytics recorded for this channel during the requested period.
                  </span>
                </div>
              ) : data?.analyticsError === 'SERVICE_DISABLED' ? (
                <div className="py-12 text-center text-xs text-[var(--color-accent-text)] space-y-2">
                  <AlertCircle className="w-6 h-6 mx-auto text-[var(--color-accent)]" />
                  <p>Daily performance unavailable: API disabled in Google Cloud.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Enable the YouTube Analytics API in Google Cloud Console.
                  </span>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-[var(--color-muted)] space-y-2">
                  <div className="w-6 h-6 mx-auto text-[var(--color-muted)] font-mono font-bold">%</div>
                  <p>Daily performance metrics require YouTube Analytics Reporting API permissions.</p>
                  <span className="text-[10px] text-[var(--color-muted)] font-mono block">
                    Unavailable under standard youtube.readonly Data scope (subject to Google's privacy thresholds)
                  </span>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AnalyticsPage;
