import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
  Tag,
  ThumbsUp,
  Tv,
  X,
} from 'lucide-react';
import { useAppMode } from '../context/AppModeContext';
import { getChannelDetails, getContentLibrary, startOAuth } from '../services/youtubeService';
import { dashboardSync } from '../services/dashboardSync';
import { ErrorState } from '../components/states/ErrorState';
import type {
  ChannelDetailsResponse,
  ContentLibraryResponse,
  ContentVideoItem,
} from '../types/youtube';

type SortOrder = 'date' | 'views' | 'likes' | 'title';

export const ContentLibraryPage: React.FC = () => {
  const { selectedChannelId } = useAppMode();

  // Channel details & content library state
  const [channelDetails, setChannelDetails] = useState<ChannelDetailsResponse | null>(null);
  const [libraryData, setLibraryData] = useState<ContentLibraryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingVideos, setLoadingVideos] = useState<boolean>(false);
  const [authorizing, setAuthorizing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const hasLoadedRef = useRef<boolean>(false);

  // Search, filter, and sort state
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('date');

  // Pagination page token & stack
  const [currentPageToken, setCurrentPageToken] = useState<string | undefined>(undefined);
  const [tokenHistory, setTokenHistory] = useState<string[]>([]);

  // Subscribe to global sync events
  useEffect(() => {
    const unsubscribe = dashboardSync.subscribeSyncTrigger(() => {
      setRefreshKey((k) => k + 1);
    });
    return unsubscribe;
  }, []);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      // Reset page token when search term changes
      setCurrentPageToken(undefined);
      setTokenHistory([]);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset pagination when sort order or channel changes
  useEffect(() => {
    setCurrentPageToken(undefined);
    setTokenHistory([]);
  }, [sortOrder, selectedChannelId]);

  // Load Channel Details
  useEffect(() => {
    let ignore = false;
    getChannelDetails(selectedChannelId)
      .then((res) => {
        if (!ignore) {
          setChannelDetails(res);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.warn('[ContentLibraryPage] Failed to load channel details:', err);
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedChannelId, refreshKey]);

  // Load Content Library Videos
  useEffect(() => {
    let ignore = false;
    if (!hasLoadedRef.current) {
      setLoading(true);
    } else {
      setLoadingVideos(true);
    }
    setApiError(null);
    setIsQuotaError(false);

    getContentLibrary({
      channelId: selectedChannelId,
      pageToken: currentPageToken,
      maxResults: 24,
      q: debouncedQuery || undefined,
      order: sortOrder,
    })
      .then((res) => {
        if (!ignore) {
          hasLoadedRef.current = true;
          setLibraryData(res);
          setLoading(false);
          setLoadingVideos(false);
        }
      })
      .catch((err: any) => {
        if (!ignore) {
          console.warn('[ContentLibraryPage] Failed to load content library:', err);
          const errorMsg: string = err?.message || 'Failed to fetch uploaded videos from YouTube Data API.';
          setApiError(errorMsg);
          if (
            err?.status === 429 ||
            errorMsg.toLowerCase().includes('quota') ||
            errorMsg.toLowerCase().includes('rate limit')
          ) {
            setIsQuotaError(true);
          }
          setLoading(false);
          setLoadingVideos(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [selectedChannelId, currentPageToken, debouncedQuery, sortOrder, refreshKey]);

  const handleAuthorizeDataApi = async () => {
    setAuthorizing(true);
    try {
      if (channelDetails?.authorizationUrl) {
        window.location.href = channelDetails.authorizationUrl;
        return;
      }
      if (libraryData?.authorizationUrl) {
        window.location.href = libraryData.authorizationUrl;
        return;
      }
      const res = await startOAuth();
      if (res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
      }
    } catch (err) {
      console.error('[ContentLibraryPage] Failed to start OAuth authorization:', err);
      setAuthorizing(false);
    }
  };

  const handleNextPage = () => {
    if (libraryData?.nextPageToken) {
      setTokenHistory((prev) => [...prev, currentPageToken || '']);
      setCurrentPageToken(libraryData.nextPageToken);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (tokenHistory.length > 0) {
      const prevToken = tokenHistory[tokenHistory.length - 1];
      setTokenHistory((prev) => prev.slice(0, -1));
      setCurrentPageToken(prevToken || undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (libraryData?.prevPageToken) {
      setCurrentPageToken(libraryData.prevPageToken);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setCurrentPageToken(undefined);
    setTokenHistory([]);
  };

  const isLive = libraryData?.isLive ?? channelDetails?.isLive ?? false;
  const isServiceDisabled =
    libraryData?.dataState === 'SERVICE_DISABLED' || channelDetails?.dataState === 'SERVICE_DISABLED';
  const isAuthRequired =
    libraryData?.dataState === 'AUTHORIZATION_REQUIRED' ||
    channelDetails?.dataState === 'AUTHORIZATION_REQUIRED' ||
    channelDetails?.hasDataScope === false;

  const videos: ContentVideoItem[] = libraryData?.videos || [];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-heading font-bold text-[var(--color-ink)] tracking-tight flex items-center gap-2">
              <Film className="w-5 h-5 text-[var(--color-accent)]" />
              <span>YouTube Content Library</span>
            </h2>

            {isLive ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-pale-red)] text-[var(--color-accent-text)] border border-[var(--color-line)]">
                LIVE TELEMETRY
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-neutral-tint)] text-[var(--color-muted)] border border-[var(--color-line)]">
                DEMO / SAMPLE DATA
              </span>
            )}

            {isLive && !isServiceDisabled && !isAuthRequired && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--color-card)] text-[var(--color-ink)] border border-[var(--color-line)] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[var(--color-accent)]" />
                <span>YOUTUBE DATA API v3</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-muted)] mt-1">
            {channelDetails?.title
              ? `Browse, filter, and inspect public video uploads for ${channelDetails.title}.`
              : 'Public video uploads, durations, and statistics fetched via YouTube Data API v3 uploads playlist.'}
          </p>
        </div>

        {/* Quick Refresh */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            disabled={loading || loadingVideos}
            className="cf-btn-secondary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 font-semibold"
            title="Refresh video catalog"
          >
            <Loader2 className={`w-3.5 h-3.5 ${loadingVideos ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Channel Summary Card (if details available) */}
      {channelDetails && !isAuthRequired && !isServiceDisabled && (
        <div className="cf-card p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {channelDetails.thumbnailUrl ? (
              <img
                src={channelDetails.thumbnailUrl}
                alt={channelDetails.title}
                className="w-12 h-12 rounded-full border border-[var(--color-line)] object-cover shrink-0 shadow-[var(--shadow-btn)]"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[var(--color-neutral-tint)] border border-[var(--color-line)] flex items-center justify-center shrink-0 text-[var(--color-ink)]">
                <Tv className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-heading font-bold text-[var(--color-ink)] truncate">{channelDetails.title}</h3>
                {channelDetails.customUrl && (
                  <span className="text-xs font-mono text-[var(--color-muted)]">{channelDetails.customUrl}</span>
                )}
              </div>
              <p className="text-xs text-[var(--color-muted)] line-clamp-1 mt-0.5 max-w-xl">
                {channelDetails.description || 'Official creator channel connected via Google OAuth.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0 text-right self-stretch md:self-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-dashed border-[var(--color-line)]">
            <div>
              <div className="text-[10px] text-[var(--color-muted)] uppercase font-mono tracking-wider">Subscribers</div>
              <div className="text-sm font-bold font-mono text-[var(--color-ink)] tabular-nums">
                {channelDetails.subscriberCount.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-muted)] uppercase font-mono tracking-wider">Videos</div>
              <div className="text-sm font-bold font-mono text-[var(--color-ink)] tabular-nums">
                {channelDetails.videoCount.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--color-muted)] uppercase font-mono tracking-wider">Lifetime Views</div>
              <div className="text-sm font-bold font-mono text-[var(--color-ink)] tabular-nums">
                {channelDetails.viewCount.toLocaleString('en-US')}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API Disabled Notice Banner */}
      {isServiceDisabled && (
        <div
          className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
          data-testid="api-disabled-banner"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-heading font-bold text-[var(--color-ink)]">YouTube Data API v3 Not Enabled</div>
              <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                YouTube Data API v3 is disabled in your Google Cloud Project. Please enable it in the Google Cloud
                Console to query public channel uploads, metadata, durations, and statistics.
              </p>
            </div>
          </div>
          <a
            href="https://console.developers.google.com/apis/api/youtube.googleapis.com/overview"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 cf-btn-primary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5"
          >
            <span>Enable in Google Cloud</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Quota Error Notice Banner */}
      {isQuotaError && (
        <div
          className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex items-start gap-3 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
          data-testid="quota-error-banner"
        >
          <AlertTriangle className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-heading font-bold text-[var(--color-ink)]">YouTube Data API Quota Limit Exceeded</div>
            <p className="text-xs text-[var(--color-muted)] leading-relaxed">
              Google Cloud YouTube Data API v3 rate limit or daily quota (10,000 units/day) has been reached. Please try
              again after quota resets at midnight Pacific Time.
            </p>
          </div>
        </div>
      )}

      {/* Re-authorization / Missing Scope Banner */}
      {isAuthRequired && (
        <div
          className="p-4 rounded-xl bg-[var(--color-pale-red)] border border-[var(--color-line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[var(--color-ink)] shadow-[var(--shadow-btn)]"
          data-testid="authorize-banner"
        >
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-heading font-bold text-[var(--color-ink)]">
                Grant YouTube Data API Read Permissions
              </div>
              <p className="text-xs text-[var(--color-muted)] leading-relaxed">
                Reading video uploads and durations requires the{' '}
                <code className="text-[var(--color-accent-text)] font-mono text-[11px]">youtube.readonly</code> OAuth scope. Re-authorize
                your Google connection to view full uploaded content.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAuthorizeDataApi}
            disabled={authorizing}
            data-testid="authorize-data-api-button"
            className="shrink-0 cf-btn-primary !min-h-[36px] !h-9 text-xs px-3.5 flex items-center gap-1.5 disabled:opacity-50"
          >
            <span>{authorizing ? 'Redirecting to Google...' : 'Authorize YouTube Access'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 cf-card p-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--color-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, description, or tags..."
            data-testid="search-input"
            className="cf-input !h-10 !min-h-[40px] pl-10 pr-9 text-xs w-full"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 justify-end">
          <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--color-muted)]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--color-muted)]" />
            <span className="hidden sm:inline">Sort:</span>
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            data-testid="sort-select"
            className="cf-input !h-10 !min-h-[40px] px-3 py-1 text-xs text-[var(--color-ink)] cursor-pointer"
          >
            <option value="date">Newest First (Upload Date)</option>
            <option value="views">Most Views</option>
            <option value="likes">Most Likes</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div
          className="cf-card p-16 flex flex-col items-center justify-center gap-3 text-xs text-[var(--text-muted)]"
          data-testid="content-library-loading"
        >
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-red)]" />
          <span className="font-mono">Fetching uploaded videos from YouTube Data API...</span>
        </div>
      ) : apiError && !libraryData ? (
        <div className="py-12" data-testid="content-library-error">
          <ErrorState
            title="Unable to Load Content Library"
            message={apiError}
            onRetry={() => setRefreshKey((k) => k + 1)}
          />
        </div>
      ) : videos.length === 0 ? (
        <div
          className="cf-card py-16 text-center space-y-3 p-6"
          data-testid="content-library-empty"
        >
          <Film className="w-10 h-10 mx-auto text-[var(--text-muted)]" />
          <h3 className="text-sm font-bold text-[var(--text-ink)] font-sora">
            {debouncedQuery ? `No videos match "${debouncedQuery}"` : 'No Uploaded Videos Found'}
          </h3>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            {debouncedQuery
              ? 'Try modifying your search keywords or clear the filter to view all channel uploads.'
              : 'This channel currently has no public uploads in its default uploads playlist.'}
          </p>
          {debouncedQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-2 cf-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Search Filter</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Results count indicator */}
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
            <span>
              Showing <span className="font-mono text-[var(--text-ink)] font-bold">{videos.length}</span>{' '}
              {debouncedQuery ? `results for "${debouncedQuery}"` : 'uploaded videos'}
              {libraryData?.totalResults ? (
                <span>
                  {' '}
                  (of <span className="font-mono text-[var(--text-muted)]">{libraryData.totalResults}</span> total)
                </span>
              ) : null}
            </span>
            {loadingVideos && (
              <span className="flex items-center gap-1.5 text-[11px] text-[var(--accent-red)] font-mono">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Updating slice...</span>
              </span>
            )}
          </div>

          {/* Videos Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="videos-grid">
            {videos.map((vid) => (
              <div
                key={vid.videoId}
                data-testid={`video-card-${vid.videoId}`}
                className="cf-card p-0 overflow-hidden flex flex-col justify-between group transition-all hover:-translate-y-1"
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-video w-full bg-[var(--surface-paper)] border-b border-[var(--border-line)] overflow-hidden">
                  {vid.thumbnailUrl ? (
                    <img
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <Film className="w-8 h-8" />
                    </div>
                  )}

                  {/* Duration Badge */}
                  {vid.duration && (
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[var(--surface-card)]/90 backdrop-blur-xs text-[var(--text-ink)] border border-[var(--border-line)] font-mono text-[11px] font-semibold flex items-center gap-1 shadow-xs">
                      <Clock className="w-3 h-3 text-[var(--accent-red)]" />
                      <span>{vid.duration}</span>
                    </div>
                  )}

                  {/* HD / 4K Definition Badge */}
                  {vid.definition && (
                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[var(--surface-card)]/90 backdrop-blur-xs text-[var(--text-ink)] border border-[var(--border-line)] font-mono text-[9px] uppercase font-bold shadow-xs">
                      {vid.definition}
                    </div>
                  )}
                </div>

                {/* Video Info Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className="text-xs font-bold text-[var(--text-ink)] line-clamp-2 group-hover:text-[var(--accent-red)] leading-snug transition-colors"
                        title={vid.title}
                      >
                        {vid.title}
                      </h4>
                      <a
                        href={`https://www.youtube.com/watch?v=${vid.videoId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--text-muted)] hover:text-[var(--accent-red)] shrink-0 p-1 transition-colors"
                        title="Watch on YouTube"
                        aria-label={`Watch ${vid.title} on YouTube`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-mono">
                      <span>{vid.relativePublished}</span>
                      {vid.privacyStatus && (
                        <>
                          <span>•</span>
                          <span className="capitalize">{vid.privacyStatus}</span>
                        </>
                      )}
                    </div>

                    {vid.description && (
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                        {vid.description}
                      </p>
                    )}
                  </div>

                  {/* Public Statistics Row */}
                  <div className="pt-2 border-t border-[var(--border-line)]/40 flex items-center justify-between text-xs font-mono text-[var(--text-secondary-ink)]">
                    <div className="flex items-center gap-1.5" title="Views">
                      <Eye className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                      <span>{vid.viewCount.toLocaleString('en-US')}</span>
                    </div>

                    <div className="flex items-center gap-1.5" title="Likes">
                      <ThumbsUp className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                      <span>{vid.likeCount !== null && vid.likeCount !== undefined ? vid.likeCount.toLocaleString('en-US') : '—'}</span>
                    </div>

                    <div className="flex items-center gap-1.5" title="Comments">
                      <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-red)]" />
                      <span>{vid.commentCount !== null && vid.commentCount !== undefined ? vid.commentCount.toLocaleString('en-US') : '—'}</span>
                    </div>
                  </div>

                  {/* Tags Row */}
                  {vid.tags && vid.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <Tag className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                      {vid.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-line)] text-[var(--text-secondary-ink)] font-mono truncate max-w-[120px]"
                        >
                          #{tag}
                        </span>
                      ))}
                      {vid.tags.length > 3 && (
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">+{vid.tags.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {(libraryData?.nextPageToken || tokenHistory.length > 0 || libraryData?.prevPageToken) && (
            <div className="flex items-center justify-between pt-4 border-t border-[var(--border-line)]" data-testid="pagination-controls">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={tokenHistory.length === 0 && !libraryData?.prevPageToken}
                data-testid="prev-page-btn"
                className="cf-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="text-xs text-[var(--text-muted)] font-mono font-medium">
                Page {tokenHistory.length + 1}
              </div>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={!libraryData?.nextPageToken}
                data-testid="next-page-btn"
                className="cf-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ContentLibraryPage;
