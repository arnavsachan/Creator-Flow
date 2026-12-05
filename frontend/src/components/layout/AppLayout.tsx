import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAppMode } from '../../context/AppModeContext';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { dashboardSync } from '../../services/dashboardSync';

export const AppLayout: React.FC = () => {
  const { syncTelemetry, connectedChannel } = useAppMode();
  const [isSyncing, setIsSyncing] = useState<boolean>(dashboardSync.getIsSyncing());

  useEffect(() => {
    const unsubSyncing = dashboardSync.subscribeIsSyncing(setIsSyncing);
    return () => {
      unsubSyncing();
    };
  }, []);

  const handleSync = async () => {
    if (connectedChannel) {
      try {
        await syncTelemetry();
      } catch (err) {
        console.warn('[AppLayout] Global sync error:', err);
      }
    } else {
      dashboardSync.triggerSync();
    }
  };

  return (
    <div className="flex flex-col min-[860px]:flex-row h-screen w-screen overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] antialiased font-sans">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Global Topbar Header */}
        <Topbar onRefresh={handleSync} isSyncing={isSyncing} />

        {/* Scrollable Main Viewport */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-[var(--color-paper)] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
