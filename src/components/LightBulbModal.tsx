import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Gauge,
  LayoutGrid,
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

const TAB_ORDER: { id: TabId; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'studio', shortLabel: 'Job Studio', icon: Sparkles },
  { id: 'candidates', shortLabel: 'Candidates', icon: Users },
  { id: 'messages', shortLabel: 'Messages', icon: MessageSquare },
  { id: 'activity', shortLabel: 'Activity', icon: Activity },
  { id: 'tasks', shortLabel: 'To-Do Tasks', icon: CheckSquare },
  { id: 'pulse', shortLabel: 'Hiring Pulse', icon: Gauge },
];

export function LightBulbModal({
  isOpen,
  activeTab,
  onClose,
  onNavigateTab,
  onTryQuickAction,
}: LightBulbModalProps) {
  const [viewMode, setViewMode] = useState<'current' | 'all'>('current');
  const [inspectedTab, setInspectedTab] = useState<TabId>(activeTab);

  useEffect(() => {
    if (isOpen) {
      setInspectedTab(activeTab);
      setViewMode('current');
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

  const guide = LIGHTBULB_GUIDES[inspectedTab] || LIGHTBULB_GUIDES.studio;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbulb-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                Interactive Screen Guide
              </div>
              <h2 id="lightbulb-modal-title" className="text-[15px] font-semibold text-[#0F172A]">
                {viewMode === 'all' ? 'All 6 MVP Hiring OS Screens' : guide.screenName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Switcher between Current Screen and View All 6 Screens */}
            <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('current')}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  viewMode === 'current'
                    ? 'bg-white text-[#0F172A] shadow-subtle ring-1 ring-[#E5E7EB]'
                    : 'text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                This Screen
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  viewMode === 'all'
                    ? 'bg-white text-[#0F172A] shadow-subtle ring-1 ring-[#E5E7EB]'
                    : 'text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>View All 6 Screens</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {viewMode === 'current' ? (
            <div className="space-y-5">
              {/* Quick Screen Switcher Strip */}
              <div className="flex flex-wrap gap-1.5">
                {TAB_ORDER.map((tab) => {
                  const Icon = tab.icon;
                  const isInspected = inspectedTab === tab.id;
                  const isLiveActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInspectedTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isInspected
                          ? 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5]'
                          : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{tab.shortLabel}</span>
                      {isLiveActive && (
                        <span className="ml-0.5 rounded bg-[#0E6BB5]/15 px-1 text-[9px] font-semibold uppercase text-[#0E6BB5]">
                          Open
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Headline & Summary */}
              <div>
                <h3 className="text-[17px] font-semibold leading-snug text-[#0F172A]">
                  {guide.headline}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                  {guide.summary}
                </p>
              </div>

              {/* Bulleted Breakdown of Sections */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  What This Screen Handles
                </div>
                <div className="space-y-2">
                  {guide.responsibilities.map((item, idx) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-semibold tabular-nums text-[#0E6BB5] ring-1 ring-[#E5E7EB]">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#0F172A]">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottleneck Tip */}
              <div className="rounded-lg border border-amber-200/80 border-l-4 border-l-amber-500 bg-amber-50/60 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                  <span>Hiring Bottleneck Tip for Matt</span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                  {guide.bottleneckTip}
                </p>
              </div>
            </div>
          ) : (
            /* View All 6 Screens Directory */
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TAB_ORDER.map((tab) => {
                const Icon = tab.icon;
                const itemGuide = LIGHTBULB_GUIDES[tab.id];
                const isLive = activeTab === tab.id;
                return (
                  <div
                    key={tab.id}
                    className={`flex flex-col justify-between rounded-lg border p-4 transition-colors ${
                      isLive
                        ? 'border-[#0E6BB5] bg-[#EFF6FF]/40'
                        : 'border-[#E5E7EB] bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#0E6BB5]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-[13px] font-semibold text-[#0F172A]">
                            {tab.shortLabel}
                          </span>
                        </div>
                        {isLive && (
                          <span className="rounded-full bg-[#0E6BB5] px-2 py-0.5 text-[10px] font-semibold text-white">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 text-[12.5px] font-medium leading-snug text-[#0F172A]">
                        {itemGuide.headline}
                      </p>
                      <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-slate-500">
                        {itemGuide.summary}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#E5E7EB] pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedTab(tab.id);
                          setViewMode('current');
                        }}
                        className="text-[12px] font-medium text-slate-600 hover:text-[#0F172A]"
                      >
                        Read breakdown
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab(tab.id);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0E6BB5] hover:text-[#09528D]"
                      >
                        <span>Open screen</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Close Guide
          </button>

          {viewMode === 'current' && (
            <button
              type="button"
              onClick={() => {
                onTryQuickAction(inspectedTab);
                onClose();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0E6BB5] px-4 py-2 text-[12.5px] font-semibold text-white shadow-subtle transition-colors hover:bg-[#09528D]"
            >
              <span>Try this now: {guide.quickActionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
