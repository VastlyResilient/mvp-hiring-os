import React from 'react';
import {
  Activity,
  CheckSquare,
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
}

interface NavItem {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: keyof SidebarProps['badges'];
}

const NAV_ITEMS: NavItem[] = [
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
}: SidebarProps) {
  const handleSelect = (tab: TabId) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex h-full w-[216px] flex-col border-r border-[#EBEBEB] bg-white">
      {/* Brand Header */}
      <div className="flex items-start justify-between px-5 pb-4 pt-5">
        <div className="min-w-0">
          <img
            src="./mvp-logo-wide.webp"
            alt={MVP_COMPANY.name}
            className="h-8 w-auto max-w-[162px] object-contain object-left"
          />
          <p className="mt-1.5 text-[11px] font-medium text-slate-400">
            Trumbull, CT
          </p>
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

      {/* Primary Navigation (5 clean single-line items) */}
      <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeValue = item.badgeKey ? badges[item.badgeKey] : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors ${
                isActive
                  ? 'bg-[#EFF6FF] font-semibold text-[#0E6BB5]'
                  : 'font-medium text-slate-600 hover:bg-[#FAFAFA] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#0E6BB5]'
                      : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {badgeValue > 0 && (
                <span
                  className={`ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    isActive
                      ? 'bg-[#0E6BB5]/10 text-[#0E6BB5]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Minimal 1-Line Owner Footer */}
      <div className="border-t border-[#EBEBEB] px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[11px] font-semibold text-white">
            MV
          </div>
          <span className="truncate text-[13px] font-medium text-[#0F172A]">
            {MVP_COMPANY.owner}
          </span>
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
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
