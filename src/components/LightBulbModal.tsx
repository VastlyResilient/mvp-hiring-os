import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { LightBulbGuide, TabId } from '../types';
import { LIGHTBULB_GUIDES } from '../data/mvpData';

export interface LightBulbModalProps {
  isOpen: boolean;
  activeTab: TabId;
  onClose: () => void;
  onNavigateTab: (tab: TabId) => void;
  onTryQuickAction: (tab: TabId) => void;
}

const ALL_SCREENS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'pulse', label: 'Dashboard', icon: LayoutGrid },
  { id: 'studio', label: 'Post Jobs', icon: Sparkles },
  { id: 'candidates', label: 'Candidates', icon: Users },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
];

const DASHBOARD_GUIDE: LightBulbGuide = {
  tabId: 'pulse',
  screenName: 'Dashboard · Hiring Overview',
  headline: 'Your 30-Second Morning Command Center for Fairfield County Hiring',
  summary:
    'Everything Matt needs in one calm view: qualified licensed techs ready today, organic local reach across Trumbull, Shelton, and Monroe groups, active job posts, and live technician messages.',
  responsibilities: [
    {
      title: 'Overview & Top Local Techs',
      description:
        'Toggle 30-day vs. 7-day hiring velocity and click any verified local technician portrait to jump straight into their CT license match breakdown.',
    },
    {
      title: 'Interactive Reach Chart & Active Job Posts',
      description:
        'Hover any day bar to see which CT community drove peak organic reach ($0 ad spend), or click an active job card to launch its AI campaign in Job Studio.',
    },
    {
      title: 'Recent Messages Feed',
      description:
        'Spot new replies from Facebook Groups, r/HVAC, and Indeed instantly—click any thread to answer with screening Q&A pinned right above the chat.',
    },
  ],
  bottleneckTip:
    'Click any technician portrait in the top row or hit "Run Demo" to watch all 5 AI agents rewrite one LinkedIn post for every local CT community.',
  quickActionLabel: 'Launch Job Studio Demo',
};

export function LightBulbModal({
  isOpen,
  activeTab,
  onClose,
  onNavigateTab,
  onTryQuickAction,
}: LightBulbModalProps) {
  const [showAllScreens, setShowAllScreens] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setShowAllScreens(false);
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const guide =
    activeTab === 'pulse'
      ? DASHBOARD_GUIDE
      : LIGHTBULB_GUIDES[activeTab] || DASHBOARD_GUIDE;
  const currentMeta =
    ALL_SCREENS.find((s) => s.id === activeTab) || ALL_SCREENS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbulb-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[540px] flex-col overflow-hidden rounded-[28px] border border-[#EFEFEF] bg-white shadow-[0_24px_64px_rgba(15,23,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between border-b border-[#F2F2F2] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500 ring-1 ring-amber-200/60">
              <Lightbulb className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="lightbulb-modal-title"
                className="text-[16px] font-semibold tracking-tight text-[#111111]"
              >
                {currentMeta.label} Guide
              </h2>
              <p className="text-[12px] text-[#6F767E]">
                MVP Plumbing &amp; Heating · Screen walkthrough
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F6F6] text-[#6F767E] transition-colors hover:bg-[#EAEAEA] hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Airy Bento + Notion Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Compact Notion Editorial Strip */}
          <div className="flex items-center gap-4 rounded-[20px] border border-[#F0F0F0] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold leading-snug text-[#111111]">
                {guide.headline}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6F767E]">
                {guide.summary}
              </p>
            </div>
            <img
              src="./assets/notion-hiring-crew.jpg"
              alt="MVP hiring workflow illustration"
              className="hidden h-20 w-24 shrink-0 object-contain mix-blend-multiply sm:block"
            />
          </div>

          {/* 3 Crisp Bullet Points */}
          <ul className="space-y-3">
            {guide.responsibilities.slice(0, 3).map((item) => (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-2xl bg-[#F8F8F8] px-4 py-3"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1A1D1F]" />
                <div className="min-w-0">
                  <span className="text-[13.5px] font-semibold text-[#111111]">
                    {item.title}
                  </span>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6F767E]">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* 1 Subtle Tip for Matt */}
          <div className="rounded-2xl border border-[#EBEBEB] bg-white px-4 py-3 text-[12.5px] leading-relaxed text-[#6F767E]">
            <span className="font-semibold text-[#111111]">Tip for Matt: </span>
            {guide.bottleneckTip}
          </div>

          {/* Expandable 6-Screen Directory */}
          {showAllScreens && (
            <div className="divide-y divide-[#F2F2F2] overflow-hidden rounded-[20px] border border-[#EBEBEB] bg-white">
              {ALL_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const isCurrent = screen.id === activeTab;
                const screenGuide =
                  screen.id === 'pulse'
                    ? DASHBOARD_GUIDE
                    : LIGHTBULB_GUIDES[screen.id];

                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => {
                      onNavigateTab(screen.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F7F7F7]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isCurrent
                            ? 'bg-[#1A1D1F] text-white'
                            : 'bg-[#F4F4F4] text-[#6F767E]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#111111]">
                            {screen.label}
                          </span>
                          {isCurrent && (
                            <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10.5px] font-semibold text-[#15803D]">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] text-[#6F767E]">
                          {screenGuide.headline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8C939B]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Bento Bottom Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2F2F2] bg-[#FAFAFA] px-6 py-4">
          <button
            type="button"
            onClick={() => setShowAllScreens((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6F767E] transition-colors hover:text-[#111111]"
          >
            <span>
              {showAllScreens ? 'Hide all 6 screens' : 'See all 6 screens'}
            </span>
            {showAllScreens ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#F4F4F4]"
            >
              Got it
            </button>
            <button
              type="button"
              onClick={() => {
                onTryQuickAction(activeTab);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1D1F] px-5 py-2 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-black"
            >
              <span>Try it now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
