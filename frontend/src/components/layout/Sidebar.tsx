import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  FileText,
  Film,
  Image,
  LayoutDashboard,
  Lightbulb,
  Moon,
  Scissors,
  Settings,
  Sun,
  Target,
  Tv,
  Users,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

interface NavSection {
  label: string;
  items: {
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'WORKSPACE',
    items: [
      { label: 'Overview', to: '/', icon: LayoutDashboard },
      { label: 'Analytics', to: '/analytics', icon: BarChart3 },
      { label: 'Audience', to: '/audience-insights', icon: Users },
      { label: 'Content Library', to: '/content-library', icon: Film },
      { label: 'Channels', to: '/channels', icon: Tv },
    ],
  },
  {
    label: 'CREATION SUITE',
    items: [
      { label: 'Video Ideas & SEO', to: '/video-ideas', icon: Lightbulb },
      { label: 'Script Studio', to: '/script-generator', icon: FileText },
      { label: 'Thumbnail Lab', to: '/thumbnail-analyzer', icon: Image },
      { label: 'Shorts Clipper', to: '/shorts-generator', icon: Scissors },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { label: 'Competitors', to: '/competitors', icon: Target },
      { label: 'Content Calendar', to: '/content-planner', icon: Calendar },
    ],
  },
  {
    label: 'SYSTEM',
    items: [{ label: 'Settings', to: '/settings', icon: Settings }],
  },
];

export const Sidebar: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <aside className="w-full min-[860px]:w-[248px] shrink-0 bg-[var(--color-card)] border-b min-[860px]:border-b-0 min-[860px]:border-r-[1.5px] border-[var(--color-line)] flex flex-col justify-between select-none z-20">
      {/* Brand Header */}
      <div>
        <div className="h-16 px-5 border-b-[1.5px] border-[var(--color-line)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[10px] bg-[var(--color-accent)] border-[1.5px] border-[var(--color-line)] shadow-[2px_2px_0_var(--color-shadow)] flex items-center justify-center text-white font-heading font-extrabold text-sm">
              CF
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-sm tracking-tight text-[var(--color-ink)]">
                Creator-Flow
              </span>
              <span className="meta-label text-[9px] -mt-0.5">Creator OS</span>
            </div>
          </div>
          <span className="cf-badge font-mono text-[10px] font-semibold">
            v0.3
          </span>
        </div>

        {/* Navigation Section */}
        <nav className="p-3 space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto overflow-x-hidden">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="space-y-1">
              <div className="px-3 pb-1 meta-label text-[10px] text-[var(--color-muted)]">
                {section.label}
              </div>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between px-3 min-h-[44px] rounded-[12px] text-xs transition-all duration-150',
                          isActive
                            ? 'bg-[var(--color-accent)] text-white font-semibold border-[1.5px] border-[var(--color-line)] shadow-[3px_3px_0_var(--color-shadow)] translate-x-[2px]'
                            : 'text-[var(--color-secondary-ink)] hover:text-white hover:bg-[var(--color-accent)] hover:border-[var(--color-line)] font-medium border border-transparent'
                        )
                      }
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink)]">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer Controls: Meters & Theme Toggle */}
      <div className="p-4 border-t-[1.5px] border-[var(--color-line)] bg-[var(--color-card)] space-y-3">
        {/* API Quota Meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="meta-label text-[10px]">API Quota</span>
            <span className="font-mono text-[var(--color-secondary-ink)] tabular-nums text-xs">
              1,420 / 10k
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--color-paper)] border border-[var(--color-line)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-accent)] rounded-full transition-all"
              style={{ width: '14.2%' }}
            />
          </div>
        </div>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={resolvedTheme === 'dark'}
          aria-label="Toggle theme"
          className="cf-btn-secondary w-full justify-between px-3 text-xs font-mono"
        >
          <span className="flex items-center gap-2">
            {resolvedTheme === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            )}
            <span className="capitalize">{resolvedTheme} Theme</span>
          </span>
          <span className="meta-label text-[10px] text-[var(--color-muted)]">
            TOGGLE
          </span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
