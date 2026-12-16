import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { TabId } from '../types';
import { LIGHTBULB_GUIDES } from '../data/mvpData';

export interface LightBulbModalProps {
  isOpen: boolean;
  activeTab: TabId;
  onClose: () => void;
  onNavigateTab: (tab: TabId) => void;
  onTryQuickAction: (tab: TabId) => void;
}

const FIVE_SCREENS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'studio', label: 'Post Jobs', icon: Sparkles },
  { id: 'candidates', label: 'Candidates', icon: Users },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
];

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

  const currentTab: TabId = activeTab === 'pulse' ? 'studio' : activeTab;
  const guide = LIGHTBULB_GUIDES[currentTab] || LIGHTBULB_GUIDES.studio;
  const currentMeta = FIVE_SCREENS.find((s) => s.id === currentTab) || FIVE_SCREENS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbulb-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#EBEBEB] bg-white shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between border-b border-[#EBEBEB] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Lightbulb className="h-4 w-4" />
            </span>
            <h2
              id="lightbulb-modal-title"
              className="text-[15px] font-semibold text-[#0F172A]"
            >
              {currentMeta.label}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Airy Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* 2-Sentence Summary */}
          <p className="text-[13.5px] leading-relaxed text-slate-600">
            {guide.summary}
          </p>

          {/* 3 Crisp Bullet Points */}
          <ul className="space-y-3">
            {guide.responsibilities.slice(0, 3).map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0E6BB5]" />
                <div className="min-w-0">
                  <span className="text-[13.5px] font-medium text-[#0F172A]">
                    {item.title}
                  </span>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* 1 Subtle One-Line Tip for Matt */}
          <div className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-4 py-3 text-[12.5px] leading-relaxed text-slate-600">
            <span className="font-medium text-[#0F172A]">Tip for Matt: </span>
            {guide.bottleneckTip}
          </div>

          {/* Optional Simple 5-Row Screen List */}
          {showAllScreens && (
            <div className="divide-y divide-[#F3F4F6] rounded-xl border border-[#EBEBEB] bg-white">
              {FIVE_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const isCurrent = screen.id === currentTab;
                const screenGuide = LIGHTBULB_GUIDES[screen.id];

                return (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => {
                      onNavigateTab(screen.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isCurrent ? 'text-[#0E6BB5]' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#0F172A]">
                            {screen.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-medium text-[#0E6BB5]">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] text-slate-500">
                          {screenGuide.headline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Bottom Row */}
        <div className="flex items-center justify-between border-t border-[#EBEBEB] bg-[#FAFAFA] px-6 py-3.5">
          <button
            type="button"
            onClick={() => setShowAllScreens((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-slate-500 transition-colors hover:text-[#0F172A]"
          >
            <span>{showAllScreens ? 'Hide all 5 screens' : 'See all 5 screens'}</span>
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
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-[#0F172A]"
            >
              Got it
            </button>
            <button
              type="button"
              onClick={() => {
                onTryQuickAction(currentTab);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-4 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#09528D]"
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
