import { describe, expect, it, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppModeProvider } from '../../context/AppModeContext';
import { AppLayout } from './AppLayout';
import { DataStateBanner } from '../states/DataStateBanner';
import { dashboardSync } from '../../services/dashboardSync';

describe('AppLayout Layout', () => {
  it('renders topbar and main viewport without the redundant global data state banner', () => {
    render(
      <MemoryRouter>
        <AppModeProvider initialDataState="LIVE" initialChannelId="uc-live-001">
          <AppLayout />
        </AppModeProvider>
      </MemoryRouter>
    );

    // Global connection strip must NOT be present in AppLayout
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByText('Connected to active channel metrics via YouTube API')).not.toBeInTheDocument();
  });
});

describe('DataStateBanner Component', () => {
  it('renders "Not synced yet / unknown" initially with no fabricated timestamp like "Just now"', () => {
    dashboardSync.setLastSyncedAt(null);

    render(
      <DataStateBanner state="LIVE" lastSyncedAt={null} />
    );

    // Must not show fabricated 'Just now'
    expect(screen.queryByText(/Synced Just now/i)).not.toBeInTheDocument();
    // Must show explicit not synced yet / unknown state
    expect(screen.getByText('Not synced yet / unknown')).toBeInTheDocument();
  });

  it('displays real last_synced_at when notified by sync coordinator', () => {
    render(
      <DataStateBanner state="LIVE" lastSyncedAt="2026-10-19T03:00:00Z" />
    );

    expect(screen.getByText('Synced 2026-10-19T03:00:00Z')).toBeInTheDocument();
  });

  it('triggers real sync without fake 800ms timer and without switching to DEMO when UNAVAILABLE', () => {
    dashboardSync.setLastSyncedAt(null);
    const syncSpy = vi.fn();

    render(
      <DataStateBanner state="UNAVAILABLE" lastSyncedAt={null} onRefresh={syncSpy} />
    );

    // Reconnect stream button in banner
    const reconnectButton = screen.getByText('Reconnect Stream');
    act(() => {
      reconnectButton.click();
    });

    // Verify it called the coordinator directly without waiting 800ms
    expect(syncSpy).toHaveBeenCalledTimes(1);

    // Verify OFFLINE badge is still present in the banner and did NOT switch to DEMO
    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('OFFLINE');
    expect(banner).not.toHaveTextContent('DEMO');
  });
});
