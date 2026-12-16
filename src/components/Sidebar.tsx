import React from 'react';
import {
  Activity,
  CheckSquare,
  Gauge,
  Lightbulb,
  MapPin,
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
  onOpenLightBulb: () => void;
}

interface NavItem {
  id: TabId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: keyof SidebarProps['badges'];
  badgeTone?: 'blue' | 'red' | 'neutral';
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'studio',
    label: 'Job Studio',
    description: 'Auto-distribute & copy',
    icon: Sparkles,
  },
  {
    id: 'candidates',
    label: 'Candidates',
    description: 'AI talent radar',
    icon: Users,
    badgeKey: 'candidates',
    badgeTone: 'neutral',
  },
  {
    id: 'messages',
    label: 'Messages',
    description: 'Job-grouped inbox',
    icon: MessageSquare,
    badgeKey: 'messages',
    badgeTone: 'blue',
  },
  {
    id: 'activity',
    label: 'Activity',
    description: 'Engagement & comments',
    icon: Activity,
    badgeKey: 'activity',
    badgeTone: 'neutral',
  },
  {
    id: 'tasks',
    label: 'To-Do Tasks',
    description: 'Calls, texts & emails',
    icon: CheckSquare,
    badgeKey: 'tasks',
    badgeTone: 'red',
  },
  {
    id: 'pulse',
    label: 'Hiring Pulse',
    description: 'CT benchmarks & funnel',
    icon: Gauge,
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  badges,
  mobileOpen,
  onCloseMobile,
  onOpenLightBulb,
}: SidebarProps) {
  const handleSelect = (tab: TabId) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex h-full w-[248px] flex-col border-r border-[#E5E7EB] bg-white">
      {/* Brand Header */}
      <div className="flex items-start justify-between border-b border-[#E5E7EB] px-4 py-4">
        <div className="min-w-0">
          <img
            src="./mvp-logo-wide.webp"
            alt={MVP_COMPANY.name}
            className="h-9 w-auto max-w-[186px] object-contain object-left"
          />
          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Trumbull, CT · Hiring OS</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </div>
        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badgeValue = item.badgeKey ? badges[item.badgeKey] : 0;

            let badgeClasses = 'bg-slate-100 text-slate-600';
            if (item.badgeTone === 'blue') {
              badgeClasses = isActive
                ? 'bg-[#0E6BB5] text-white'
                : 'bg-[#EFF6FF] text-[#0E6BB5] ring-1 ring-inset ring-[#0E6BB5]/20';
            } else if (item.badgeTone === 'red') {
              badgeClasses = isActive
                ? 'bg-[#DC1B16] text-white'
                : 'bg-[#FEF2F2] text-[#DC1B16] ring-1 ring-inset ring-[#DC1B16]/20';
            } else if (isActive) {
              badgeClasses = 'bg-slate-200/80 text-slate-800';
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group relative flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors ${
                  isActive
                    ? 'bg-[#F3F4F6] text-[#0F172A]'
                    : 'text-slate-600 hover:bg-[#F9FAFB] hover:text-[#0F172A]'
                }`}
              >
                {isActive && (
                  <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-[#0E6BB5]" />
                )}
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#0E6BB5]'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[13px] leading-tight ${
                        isActive ? 'font-semibold text-[#0F172A]' : 'font-medium'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      {item.description}
                    </div>
                  </div>
                </div>

                {badgeValue > 0 && (
                  <span
                    className={`ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClasses}`}
                  >
                    {badgeValue}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Contextual Quick Help Card */}
        <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#0F172A]">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-100 text-amber-700">
              <Lightbulb className="h-3.5 w-3.5" />
            </span>
            <span>Need a walkthrough?</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            Click the Light Bulb guide anytime to see what each screen does and test it live.
          </p>
          <button
            type="button"
            onClick={() => {
              onOpenLightBulb();
              onCloseMobile();
            }}
            className="mt-2.5 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-subtle transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Open Screen Guide
          </button>
        </div>
      </div>

      {/* HQ & Owner Profile Footer */}
      <div className="border-t border-[#E5E7EB] bg-white p-3">
        <div className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] text-slate-500">
          <MapPin className="h-3 w-3 shrink-0 text-[#DC1B16]" />
          <span className="truncate">383 Unity Rd, Trumbull · {MVP_COMPANY.googleRating}</span>
        </div>
        <div className="flex items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[12px] font-semibold text-white">
            MV
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-[#0F172A]">
              {MVP_COMPANY.owner}
            </div>
            <div className="truncate text-[11px] tabular-nums text-slate-500">
              Owner · {MVP_COMPANY.phone}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
