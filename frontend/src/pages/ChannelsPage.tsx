import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Tv,
  Unlink,
  X,
} from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';
import {
  disconnectChannel,
  getConnectionStatus,
  startOAuth,
  syncChannel,
} from '../services/youtubeService';
import { dashboardSync } from '../services/dashboardSync';
import type { ConnectedChannel } from '../types/youtube';


interface BannerState {
  type: 'success' | 'error';
  title: string;
  message: string;
}

function parseInitialBanner(): BannerState | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const successParam = searchParams.get('success');
  const errorParam = searchParams.get('error');
  const messageParam = searchParams.get('message');

  if (successParam === 'connected') {
    return {
      type: 'success',
      title: 'YouTube Channel Connected',
      message: 'Your official YouTube channel was connected successfully via Google OAuth 2.0.',
    };
  }
  if (errorParam) {
    let title = 'Connection Failed';
    if (errorParam === 'channel_already_connected') {
      title = 'Channel Already Connected';
    } else if (errorParam === 'no_channel_found') {
      title = 'No YouTube Channel Found';
    } else if (errorParam === 'access_denied') {
      title = 'Access Denied';
    }
    return {
      type: 'error',
      title,
      message: messageParam || 'Failed to authorize with Google or connect channel.',
    };
  }
  return null;
}

export const ChannelsPage: React.FC = () => {
  const { selectedChannelId, setSelectedChannelId, refreshConnection } = useAppMode();

  const [connectedChannel, setConnectedChannel] = useState<ConnectedChannel | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [connecting, setConnecting] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [disconnecting, setDisconnecting] = useState<boolean>(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState<boolean>(false);
  const [showSandboxProfiles, setShowSandboxProfiles] = useState<boolean>(false);
  const [banner, setBanner] = useState<BannerState | null>(parseInitialBanner);

  useEffect(() => {
    let ignore = false;
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('success') || searchParams.has('error')) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    getConnectionStatus()
      .then((data) => {
        if (!ignore) {
          if (data.connected && data.channel) {
            setConnectedChannel(data.channel);
            const channelIdParam = searchParams.get('channel_id');
            if (channelIdParam) {
              setSelectedChannelId(channelIdParam);
            }
          } else if (data.channel && data.channel.status === 'expired') {
            setConnectedChannel(data.channel);
          } else {
            setConnectedChannel(null);
          }
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          console.warn('Failed to load connection status:', err);
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [setSelectedChannelId]);

  const handleConnectClick = async () => {
    setConnecting(true);
    setBanner(null);
    try {
      const { authorizationUrl } = await startOAuth();
      window.location.href = authorizationUrl;
    } catch (err: any) {
      setConnecting(false);
      setBanner({
        type: 'error',
        title: 'OAuth Error',
        message: err.message || 'Could not initiate Google OAuth. Please check server configuration.',
      });
    }
  };

  const handleSyncClick = async () => {
    if (!connectedChannel) return;
    setSyncing(true);
    try {
      const updated = await syncChannel();
      setConnectedChannel(updated);
      dashboardSync.setLastSyncedAt(updated.lastSyncedAt ?? null);
      dashboardSync.triggerSync();
      await refreshConnection();
      setBanner({
        type: 'success',
        title: 'Channel Synchronized',
        message: 'Latest YouTube subscriber, video, and view counts were successfully refreshed.',
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        title: 'Sync Error',
        message: err?.message || 'Failed to sync latest telemetry from YouTube.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnectConfirm = async () => {
    setDisconnecting(true);
    try {
      await disconnectChannel();
      setConnectedChannel(null);
      dashboardSync.setLastSyncedAt(null);
      setShowDisconnectModal(false);
      setSelectedChannelId('demo-channel-1');
      await refreshConnection();
      setBanner({
        type: 'success',
        title: 'Channel Disconnected',
        message: 'YouTube channel was disconnected and credentials revoked successfully.',
      });
    } catch (err: any) {
      setBanner({
        type: 'error',
        title: 'Disconnect Error',
        message: err?.message || 'Failed to disconnect channel.',
      });
    } finally {
      setDisconnecting(false);
    }
  };


  const DEMO_CHANNELS = [
    {
      id: 'demo-channel-1',
      name: 'Tech Pulse',
      handle: '@TechPulseOfficial',
      subs: '48.2K',
      videos: 142,
      status: 'Active (Demo)',
    },
    {
      id: 'demo-channel-2',
      name: 'Gaming Frontier',
      handle: '@GamingFrontierHQ',
      subs: '124.5K',
      videos: 310,
      status: 'Active (Demo)',
    },
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-heading font-bold text-[var(--color-ink)] tracking-tight">
            Connected Channels & OAuth Profiles
          </h2>
          <p className="text-xs text-[var(--color-muted)] mt-1">
            Manage authenticated YouTube creator accounts, Google OAuth 2.0 privileges, and telemetry synchronization.
          </p>
        </div>
        {!connectedChannel && (
          <button
            type="button"
            onClick={handleConnectClick}
            disabled={connecting}
            className="cf-btn-primary !min-h-[40px] !h-10 text-xs px-4 flex items-center gap-2 font-semibold disabled:opacity-50"
          >
            {connecting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{connecting ? 'Redirecting to Google...' : 'Connect YouTube'}</span>
          </button>
        )}
      </div>

      {/* Notifications / Alert Banner */}
      {banner && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 shadow-[var(--shadow-btn)] ${
            banner.type === 'success'
              ? 'bg-[var(--color-card)] border-[var(--color-line)] text-[var(--color-ink)]'
              : 'bg-[var(--color-pale-red)] border-[var(--color-line)] text-[var(--color-ink)]'
          }`}
        >
          <div className="flex items-start gap-3">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-heading font-bold">{banner.title}</div>
              <div className="text-xs text-[var(--color-muted)] mt-0.5">{banner.message}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary YouTube Channel Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-semibold text-[var(--color-muted)] uppercase tracking-[0.09em]">
            Live YouTube Channel (OAuth 2.0)
          </h3>
          {connectedChannel && (
            <div className="flex items-center gap-2">
              {connectedChannel.status === 'expired' ? (
                <button
                  type="button"
                  onClick={handleConnectClick}
                  disabled={connecting}
                  className="cf-btn-primary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${connecting ? 'animate-spin' : ''}`} />
                  <span>{connecting ? 'Redirecting...' : 'Reconnect Channel'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSyncClick}
                  disabled={syncing}
                  className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing...' : 'Sync Telemetry'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowDisconnectModal(true)}
                className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold text-[var(--color-accent-text)]"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="cf-card p-12 flex items-center justify-center gap-3 text-[var(--color-muted)] text-xs font-mono">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
            <span>Verifying YouTube connection status...</span>
          </div>
        ) : connectedChannel ? (
          <div
            onClick={() => setSelectedChannelId(connectedChannel.channelId)}
            className={`cf-card p-6 cursor-pointer space-y-5 transition-all ${
              selectedChannelId === connectedChannel.channelId
                ? 'ring-2 ring-[var(--color-accent)] border-[var(--color-accent)] shadow-[var(--shadow-card)]'
                : 'hover:border-[var(--color-accent)]'
            }`}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                {connectedChannel.thumbnailUrl ? (
                  <img
                    src={connectedChannel.thumbnailUrl}
                    alt={connectedChannel.title}
                    className="w-14 h-14 rounded-full border border-[var(--color-line)] object-cover shadow-[var(--shadow-btn)]"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[var(--color-pale-red)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-accent)]">
                    <Tv className="w-7 h-7" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-heading font-bold text-[var(--color-ink)]">
                      {connectedChannel.title}
                    </span>
                    {connectedChannel.status === 'expired' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-pale-red)] text-[var(--color-accent-text)] border border-[var(--color-line)]">
                        EXPIRED
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-pale-red)] text-[var(--color-accent-text)] border border-[var(--color-line)]">
                        LIVE
                      </span>
                    )}
                    {selectedChannelId === connectedChannel.channelId && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--color-accent)] text-white border border-[var(--color-line)]">
                        CURRENTLY ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--color-muted)] font-mono mt-0.5">
                    {connectedChannel.customUrl || connectedChannel.channelId}
                  </div>
                </div>
              </div>

              <div className="text-right text-xs">
                <span className="text-[var(--color-muted)] block font-mono text-[10px] uppercase">External Channel ID</span>
                <span className="text-[var(--color-ink)] font-mono text-[11px] font-semibold">{connectedChannel.channelId}</span>
              </div>
            </div>

            {connectedChannel.status === 'expired' && (
              <div className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex items-center justify-between gap-3 text-xs text-[var(--color-ink)]">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                  <span>YouTube OAuth authorization has expired or was revoked. Reconnect your account to restore live metrics.</span>
                </div>
                <button
                  type="button"
                  onClick={handleConnectClick}
                  disabled={connecting}
                  className="cf-btn-primary !min-h-[32px] !h-8 text-xs px-3 shrink-0 disabled:opacity-50"
                >
                  {connecting ? 'Redirecting...' : 'Reconnect Now'}
                </button>
              </div>
            )}

            {/* Metrics Grid */}
            <div className="pt-4 border-t border-dashed border-[var(--color-line)] grid grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)]">
                <div className="text-xs font-mono text-[var(--color-muted)] uppercase tracking-wider">Subscribers</div>
                <div className="text-base font-mono font-bold text-[var(--color-ink)] tabular-nums mt-0.5">
                  {connectedChannel.subscriberCount.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-[var(--color-muted)] font-sans mt-0.5">Public count</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)]">
                <div className="text-xs font-mono text-[var(--color-muted)] uppercase tracking-wider">Total Uploads</div>
                <div className="text-base font-mono font-bold text-[var(--color-ink)] tabular-nums mt-0.5">
                  {connectedChannel.videoCount.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-[var(--color-muted)] font-sans mt-0.5">Public videos</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)]">
                <div className="text-xs font-mono text-[var(--color-muted)] uppercase tracking-wider">Total Views</div>
                <div className="text-base font-mono font-bold text-[var(--color-ink)] tabular-nums mt-0.5">
                  {connectedChannel.viewCount.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-[var(--color-muted)] font-sans mt-0.5">YouTube Data API v3</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-muted)] pt-1 flex-wrap gap-2">
              <span>Status: <strong className={connectedChannel.status === 'expired' ? 'text-[var(--color-accent-text)] font-semibold' : 'text-[var(--color-accent-text)] font-semibold'}>
                {connectedChannel.status === 'expired' ? 'Authorization Expired — Reconnect Required' : 'OAuth 2.0 Authenticated'}
              </strong></span>
              <span>
                Last Synced:{' '}
                {new Date(connectedChannel.lastSyncedAt).toLocaleString(undefined, {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </span>
            </div>
          </div>
        ) : (
          <div className="cf-card p-10 border-dashed text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[var(--color-pale-red)] border border-[var(--color-line)] mx-auto flex items-center justify-center text-[var(--color-accent)] shadow-[var(--shadow-btn)]">
              <Tv className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <div className="text-sm font-heading font-bold text-[var(--color-ink)]">
                No YouTube Channel Connected
              </div>
              <p className="text-xs text-[var(--color-muted)]">
                Connect your YouTube creator account using Google OAuth 2.0 to access live telemetry, views, and audience analytics.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConnectClick}
              disabled={connecting}
              className="cf-btn-primary !min-h-[44px] !h-11 text-xs px-5 inline-flex items-center gap-2 font-semibold disabled:opacity-50"
            >
              {connecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ExternalLink className="w-4 h-4" />
              )}
              <span>{connecting ? 'Redirecting to Google...' : 'Connect Channel with Google'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Sandbox / Demo Channels Section */}
      {connectedChannel ? (
        <div className="pt-4 border-t border-[var(--color-line)]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowSandboxProfiles((prev) => !prev)}
              className="text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors flex items-center gap-1.5 cursor-pointer font-mono font-semibold"
              data-testid="toggle-sandbox-profiles"
            >
              <span>
                {showSandboxProfiles
                  ? '▾ Hide Developer Sandbox Profiles'
                  : '▸ Show Developer Sandbox Profiles (Simulated)'}
              </span>
            </button>
            {showSandboxProfiles && (
              <span className="text-[10px] text-[var(--color-muted)] font-mono px-2.5 py-0.5 rounded-full bg-[var(--color-neutral-tint)] border border-[var(--color-line)] font-bold">
                Simulated Sandbox Only
              </span>
            )}
          </div>

          {showSandboxProfiles && (
            <div className="mt-4 space-y-3" data-testid="sandbox-profiles-section">
              <p className="text-xs text-[var(--color-muted)]">
                These are simulated creator profiles for offline development and testing. Selecting one will temporarily switch the active workspace to simulated telemetry.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {DEMO_CHANNELS.map((ch) => {
                  const isSelected = selectedChannelId === ch.id;
                  return (
                    <div
                      key={ch.id}
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={`cf-card p-5 cursor-pointer flex flex-col justify-between space-y-4 transition-all ${
                        isSelected
                          ? 'ring-2 ring-[var(--color-accent)] border-[var(--color-accent)] shadow-[var(--shadow-card)]'
                          : 'hover:border-[var(--color-accent)]'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[var(--color-neutral-tint)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)]">
                            <Tv className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-heading font-bold text-[var(--color-ink)] flex items-center gap-1.5">
                              {ch.name}
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                            </div>
                            <div className="text-xs text-[var(--color-muted)] font-mono">{ch.handle}</div>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--color-accent)] text-white border border-[var(--color-line)]">
                            ACTIVE
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-dashed border-[var(--color-line)] grid grid-cols-2 gap-2 text-xs font-mono">
                        <div>
                          <span className="text-[var(--color-muted)] uppercase text-[10px]">Subscribers</span>
                          <div className="text-[var(--color-ink)] font-bold">{ch.subs}</div>
                        </div>
                        <div>
                          <span className="text-[var(--color-muted)] uppercase text-[10px]">Uploads</span>
                          <div className="text-[var(--color-ink)] font-bold">{ch.videos}</div>
                        </div>
                      </div>

                      <div className="text-[11px] font-mono text-[var(--color-muted)] flex items-center justify-between">
                        <span>{ch.status}</span>
                        <span className="text-[10px]">{ch.id}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 pt-4 border-t border-[var(--color-line)]" data-testid="sandbox-profiles-section">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-semibold text-[var(--color-muted)] uppercase tracking-[0.09em]">
              Sample Demonstration Channels (Sandbox Testing)
            </h3>
            <span className="text-[10px] text-[var(--color-muted)] font-mono px-2.5 py-0.5 rounded-full bg-[var(--color-neutral-tint)] border border-[var(--color-line)] font-bold">
              Simulated Data Only
            </span>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            No live YouTube channel connected. You can test workspace features using the simulated sample profiles below:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DEMO_CHANNELS.map((ch) => {
              const isSelected = selectedChannelId === ch.id;
              return (
                <div
                  key={ch.id}
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`cf-card p-5 cursor-pointer flex flex-col justify-between space-y-4 transition-all ${
                    isSelected
                      ? 'ring-2 ring-[var(--color-accent)] border-[var(--color-accent)] shadow-[var(--shadow-card)]'
                      : 'hover:border-[var(--color-accent)]'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--color-neutral-tint)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-ink)]">
                        <Tv className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-heading font-bold text-[var(--color-ink)] flex items-center gap-1.5">
                          {ch.name}
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                        </div>
                        <div className="text-xs text-[var(--color-muted)] font-mono">{ch.handle}</div>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--color-accent)] text-white border border-[var(--color-line)]">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-dashed border-[var(--color-line)] grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      <span className="text-[var(--color-muted)] uppercase text-[10px]">Subscribers</span>
                      <div className="text-[var(--color-ink)] font-bold">{ch.subs}</div>
                    </div>
                    <div>
                      <span className="text-[var(--color-muted)] uppercase text-[10px]">Uploads</span>
                      <div className="text-[var(--color-ink)] font-bold">{ch.videos}</div>
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-[var(--color-muted)] flex items-center justify-between">
                    <span>{ch.status}</span>
                    <span className="text-[10px]">{ch.id}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Modal */}
      {showDisconnectModal && connectedChannel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="cf-card max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--color-pale-red)] border border-[var(--color-line)] flex items-center justify-center text-[var(--color-accent)] shrink-0">
                <Unlink className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-heading font-bold text-[var(--color-ink)]">
                  Disconnect YouTube Channel?
                </h4>
                <p className="text-xs text-[var(--color-muted)] mt-1 leading-relaxed">
                  Disconnecting <strong className="text-[var(--color-ink)]">{connectedChannel.title}</strong> will revoke OAuth access tokens with Google and remove stored credentials from the server.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--color-neutral-tint)] border border-[var(--color-line)] text-[11px] text-[var(--color-muted)] space-y-1 font-mono">
              <div>• Credentials will be immediately revoked with Google.</div>
              <div>• Stored OAuth tokens are permanently deleted.</div>
              <div>• Permitted historical channel metrics will remain preserved.</div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDisconnectModal(false)}
                disabled={disconnecting}
                className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDisconnectConfirm}
                disabled={disconnecting}
                className="cf-btn-primary !min-h-[36px] !h-9 text-xs px-4 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {disconnecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{disconnecting ? 'Disconnecting...' : 'Confirm Disconnect'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChannelsPage;
