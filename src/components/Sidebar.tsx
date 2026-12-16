import React from 'react';
import {
  Activity,
  CheckSquare,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { TabId } from '../types';
import { MVP_COMPANY } from '../data/mvpData';

export interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  badges: {
    candidates: number;
    messages: number;
    activity: number;
    tasks: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  onOpenLightBulb?: () => void;
}

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: keyof SidebarProps['badges'];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'pulse',
    label: 'Dashboard',
    icon: LayoutGrid,
  },
  {
    id: 'studio',
    label: 'Post Jobs',
    icon: Sparkles,
  },
  {
    id: 'candidates',
    label: 'Candidates',
    icon: Users,
    badgeKey: 'candidates',
  },
  {
    id: 'messages',
    label: 'Messages',
    icon: MessageSquare,
    badgeKey: 'messages',
  },
  {
    id: 'activity',
    label: 'Activity',
    icon: Activity,
    badgeKey: 'activity',
  },
  {
    id: 'tasks',
    label: 'Tasks',
    icon: CheckSquare,
    badgeKey: 'tasks',
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  badges,
  mobileOpen,
  onCloseMobile,
  demoMode = true,
  onToggleDemoMode,
  onOpenLightBulb,
}: SidebarProps) {
  const handleSelect = (tab: TabId) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex h-full w-[236px] flex-col bg-[#F4F4F4] px-4 py-5">
      {/* Brand Header */}
      <div className="mb-6 flex items-start justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => handleSelect('pulse')}
          className="group min-w-0 text-left focus:outline-none"
        >
          <div className="inline-flex items-center rounded-2xl bg-white px-3 py-2 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ring-1 ring-black/[0.04] transition-shadow group-hover:shadow-[0_4px_14px_rgba(15,23,42,0.07)]">
            <img
              src="./mvp-logo-wide.webp"
              alt={MVP_COMPANY.name}
              className="h-9 w-auto max-w-[164px] object-contain object-left"
            />
          </div>
          <p className="mt-2 pl-1 text-[11.5px] font-medium tracking-tight text-[#6F767E]">
            Trumbull, CT · 4th Gen
          </p>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6F767E] shadow-sm hover:text-[#111111] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Navigation — 6 Ultra-Clean Bento Pill Items */}
      <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeValue = item.badgeKey ? badges[item.badgeKey] : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-[14px] transition-all duration-150 ${
                isActive
                  ? 'bg-white font-semibold text-[#111111] shadow-[0_2px_10px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.03]'
                  : 'font-medium text-[#6F767E] hover:bg-white/60 hover:text-[#111111]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#111111]'
                      : 'text-[#8C939B] group-hover:text-[#111111]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {badgeValue > 0 && (
                <span
                  className={`ml-2 inline-flex min-w-[22px] items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                    isActive
                      ? 'bg-[#F4F4F4] text-[#111111]'
                      : 'bg-[#E9EAEB] text-[#6F767E] group-hover:bg-white group-hover:text-[#111111]'
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Floating Utility Icons + Matt Villegas Owner Mini Row */}
      <div className="mt-6 space-y-3 pt-2">
        <div className="flex items-center gap-2 px-1">
          {onOpenLightBulb && (
            <button
              type="button"
              onClick={() => {
                onOpenLightBulb();
                onCloseMobile();
              }}
              title="Open Screen Guide"
              aria-label="Open Screen Guide"
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EBEBEB] bg-white text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all hover:scale-[1.03] hover:border-[#DCDCDC]"
            >
              <Lightbulb className="h-4 w-4 text-amber-500" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-400" />
            </button>
          )}

          {onToggleDemoMode && (
            <button
              type="button"
              onClick={onToggleDemoMode}
              title={demoMode ? 'Demo Mode active' : 'Demo Mode paused'}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-[#EBEBEB] bg-white px-3 text-[12px] font-medium text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all hover:border-[#DCDCDC]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  demoMode
                    ? 'animate-live-dot bg-emerald-500 shadow-[0_0_8px_rgba(34,197,94,0.65)]'
                    : 'bg-[#C4C8CE]'
                }`}
              />
              <span className="truncate text-[#6F767E]">
                {demoMode ? 'Demo live' : 'Demo off'}
              </span>
            </button>
          )}
        </div>

        {/* Owner Mini Card */}
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/80 px-3 py-2.5 ring-1 ring-black/[0.04]">
          <img
            src="./assets/avatar-matt.jpg"
            alt={MVP_COMPANY.owner}
            className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-tight text-[#111111]">
              {MVP_COMPANY.owner}
            </p>
            <p className="truncate text-[11px] font-medium text-[#6F767E]">
              Owner · 383 Unity Rd
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Borderless Alabaster Rail */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
