import React from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown, RefreshCw, Tv } from 'lucide-react';
import { useAppMode } from '../../context/AppModeContext';
import { cn } from '../../utils/cn';

interface TopbarProps {
  onRefresh?: () => void;
  isSyncing?: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ onRefresh, isSyncing = false }) => {
  const location = useLocation();
  const {
    selectedChannelId,
    setSelectedChannelId,
    connectedChannel,
  } = useAppMode();

  // Map route to breadcrumb label
  const getPageTitle = (path: string): string => {
    switch (path) {
      case '/':
        return 'Overview';
      case '/analytics':
        return 'Analytics & Telemetry';
      case '/audience-insights':
        return 'Audience Insights';
      case '/channels':
        return 'Connected Channels';
      case '/content-library':
        return 'Content Library';
      case '/video-ideas':
        return 'Video Ideas & SEO';
      case '/script-generator':
        return 'Script Studio';
      case '/thumbnail-analyzer':
        return 'Thumbnail Lab';
      case '/shorts-generator':
        return 'Shorts Clipper';
      case '/competitors':
        return 'Competitor Intelligence';
      case '/content-planner':
        return 'Content Calendar';
      case '/settings':
        return 'Settings';
      default:
        return 'Workspace';
    }
  };

  return (
    <header className="h-16 px-6 border-b-[1.5px] border-[var(--color-line)] bg-[var(--color-card)] flex items-center justify-between gap-4 sticky top-0 z-30 select-none">
      {/* Left: Breadcrumbs & Channel Selector */}
      <div className="flex items-center gap-3">
        <span className="meta-label text-[10px] hidden sm:inline">Workspace</span>
        <span className="text-[var(--color-muted)] hidden sm:inline">/</span>
        <h1 className="font-heading font-bold text-xs tracking-tight text-[var(--color-ink)]">
          {getPageTitle(location.pathname)}
        </h1>

        <div className="h-4 w-px bg-[var(--color-line)] hidden md:block" />

        {/* Channel Switcher Pill */}
        <div className="relative flex items-center">
          <div className="flex items-center gap-2 border-[1.5px] border-[var(--color-line)] bg-[var(--color-paper)] text-xs text-[var(--color-ink)] rounded-[12px] px-3 py-1.5 shadow-[2px_2px_0_var(--color-shadow)] transition-all">
            <Tv className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            <select
              value={selectedChannelId}
              onChange={(e) => setSelectedChannelId(e.target.value)}
              className="appearance-none bg-transparent text-xs text-[var(--color-ink)] focus:outline-none cursor-pointer pr-4 font-semibold"
            >
              {connectedChannel ? (
                <>
                  <optgroup label="Connected Channel (Live)">
                    <option
                      value={connectedChannel.channelId}
                      className="bg-[var(--color-card)] text-[var(--color-accent-text)] font-medium"
                    >
                      {connectedChannel.title} (Live)
                    </option>
                  </optgroup>
                  <optgroup label="Simulated Sandbox (Demo Profiles)">
                    <option
                      value="demo-channel-1"
                      className="bg-[var(--color-card)] text-[var(--color-secondary-ink)]"
                    >
                      [Demo] Tech Pulse (Simulated)
                    </option>
                    <option
                      value="demo-channel-2"
                      className="bg-[var(--color-card)] text-[var(--color-secondary-ink)]"
                    >
                      [Demo] Gaming Frontier (Simulated)
                    </option>
                  </optgroup>
                </>
              ) : (
                <optgroup label="Simulated Sandbox Profiles">
                  <option
                    value="demo-channel-1"
                    className="bg-[var(--color-card)] text-[var(--color-ink)]"
                  >
                    [Demo] Tech Pulse (Simulated)
                  </option>
                  <option
                    value="demo-channel-2"
                    className="bg-[var(--color-card)] text-[var(--color-ink)]"
                  >
                    [Demo] Gaming Frontier (Simulated)
                  </option>
                </optgroup>
              )}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--color-muted)] absolute right-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        {/* Sync Button */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            type="button"
            disabled={isSyncing}
            className="cf-btn-primary min-h-[36px] py-1 px-3 text-xs font-mono flex items-center gap-1.5"
            title="Sync telemetry data"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default Topbar;
