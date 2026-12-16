import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckSquare,
  Clock,
  Compass,
  LayoutGrid,
  Lightbulb,
  MapPin,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { TabId } from '../types';
import { LIGHTBULB_GUIDES } from '../data/mvpData';
import { PlatformIcon, MessagePlatform } from './PlatformIcon';

export interface LightBulbModalProps {
  isOpen: boolean;
  activeTab: TabId;
  onClose: () => void;
  onNavigateTab: (tab: TabId) => void;
  onTryQuickAction: (tab: TabId) => void;
}

type ModalSection = 'this-screen' | 'algorithm' | 'all-screens';

const ALL_SCREENS: {
  id: TabId;
  label: string;
  shortRole: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'pulse',
    label: 'Dashboard',
    shortRole: '30-second morning view of top CT techs, organic reach & messages',
    icon: LayoutGrid,
  },
  {
    id: 'studio',
    label: 'Post Jobs',
    shortRole: 'Rewrites 1 job post into algorithm-tuned posts for every CT feed',
    icon: Sparkles,
  },
  {
    id: 'candidates',
    label: 'Candidates',
    shortRole: 'Ranks licensed CT S-2, D-2 & P-2 techs by commute & stay power',
    icon: Users,
  },
  {
    id: 'messages',
    label: 'Messages',
    shortRole: 'Facebook, Reddit, Indeed & LinkedIn replies grouped with screening Q&A',
    icon: MessageSquare,
  },
  {
    id: 'activity',
    label: 'Activity',
    shortRole: 'Tracks live group reach & lets you reply to comments in 1 click',
    icon: Activity,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    shortRole: 'Daily checklist of urgent callbacks, texts & Sarah handoffs',
    icon: CheckSquare,
  },
];

interface PlatformCheatSheet {
  platform: MessagePlatform;
  title: string;
  reachBadge: string;
  whereAiPosts: string;
  keywords: string[];
  whyBoosted: string;
}

const ALGORITHM_CHEAT_SHEET: PlatformCheatSheet[] = [
  {
    platform: 'Reddit',
    title: 'Reddit Trade & Local Feeds',
    reachBadge: 'High-trust peer upvotes',
    whereAiPosts: 'r/HVAC · r/Connecticut · r/Plumbing · r/Fairfield',
    keywords: [
      '[Trumbull, CT]',
      '$42–$54/hr',
      'Zero Private Equity',
      'CT S-2 / EPA 608',
      'Take-Home Van',
    ],
    whyBoosted:
      'Reddit rewards honest tech-to-tech posts with upfront hourly pay and zero corporate fluff, pushing your post to the top of "Hot" feeds for 24–48 hours with $0 extra ad spend.',
  },
  {
    platform: 'Facebook',
    title: 'Local CT Facebook Groups',
    reachBadge: '3x neighbor referral tags',
    whereAiPosts:
      'Trumbull Community Board · Shelton, CT Community Group · Monroe CT Community Group · HVAC Tech Talk',
    keywords: [
      'Tag a neighbor',
      '4th-Gen Family Shop',
      '10-min commute',
      'Take-Home Van',
      'No Sales Quotas',
    ],
    whyBoosted:
      'Facebook’s feed surges whenever locals comment or tag a spouse, brother, or friend in the first hour—turning one free post into neighborhood-wide organic reach across Fairfield County.',
  },
  {
    platform: 'Indeed',
    title: 'Indeed Local Search Feed',
    reachBadge: 'Top mobile search match',
    whereAiPosts: 'Indeed 06611 · 25-mile Trumbull & Fairfield County Feed',
    keywords: [
      'CT S-2 / EPA 608',
      '$42–$54/hr',
      'Trumbull, CT 06611',
      'Take-Home Van',
      '3-Tap Quick Apply',
    ],
    whyBoosted:
      'Indeed’s matching algorithm prioritizes listings with exact CT license codes, clear W-2 hourly wages, and 3 or fewer screening questions—boosting organic alert placement at $0 extra spend.',
  },
  {
    platform: 'LinkedIn',
    title: 'LinkedIn Founder & Job Feed',
    reachBadge: 'Reaches passive senior techs',
    whereAiPosts: 'LinkedIn Founder Feed (Matt Villegas) · Fairfield Job Slot',
    keywords: [
      '4th-Gen Family Shop',
      'Zero Private Equity',
      '[Trumbull, CT]',
      'Craft-First Crew',
      'Take-Home Van',
    ],
    whyBoosted:
      'Short 2-line founder story posts with no external link in the body hold reader dwell time longer, prompting LinkedIn to show MVP to senior CT techs who are not browsing job boards.',
  },
];

export function LightBulbModal({
  isOpen,
  activeTab,
  onClose,
  onNavigateTab,
  onTryQuickAction,
}: LightBulbModalProps) {
  const [modalTab, setModalTab] = useState<ModalSection>('this-screen');

  useEffect(() => {
    if (isOpen) {
      setModalTab('this-screen');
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

  const guide = LIGHTBULB_GUIDES[activeTab] || LIGHTBULB_GUIDES.pulse;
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
        className="flex max-h-[88vh] w-full max-w-[650px] flex-col overflow-hidden rounded-[28px] border border-[#EFEFEF] bg-white shadow-[0_24px_64px_rgba(15,23,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Branded Header */}
        <div className="border-b border-[#F2F2F2] px-6 pb-4 pt-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 ring-1 ring-amber-200/70">
                <Lightbulb className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="lightbulb-modal-title"
                    className="truncate text-[16px] font-semibold tracking-tight text-[#111111]"
                  >
                    {currentMeta.label} Guide
                  </h2>
                  <span className="hidden rounded-full bg-[#F4F4F4] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#525866] sm:inline-flex">
                    Hiring Week Playbook
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-[#6F767E]">
                  Built for Matt Villegas · MVP Plumbing &amp; Heating (Trumbull, CT)
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <div className="hidden items-center rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] px-2.5 py-1 sm:flex">
                <img
                  src="./mvp-logo-wide.webp"
                  alt="MVP Plumbing & Heating"
                  className="h-5 w-auto object-contain"
                />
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
          </div>

          {/* Sleek 3-Pill Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Screen guide sections"
            className="mt-4 flex items-center gap-1 rounded-full bg-[#F4F4F4] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modalTab === 'this-screen'}
              onClick={() => setModalTab('this-screen')}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-semibold transition-all ${
                modalTab === 'this-screen'
                  ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                  : 'text-[#6F767E] hover:text-[#111111]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
              <span>This Screen</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modalTab === 'algorithm'}
              onClick={() => setModalTab('algorithm')}
              className={`flex flex-[1.35] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition-all ${
                modalTab === 'algorithm'
                  ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                  : 'text-[#6F767E] hover:text-[#111111]'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              <span>Algorithm &amp; Keywords</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modalTab === 'all-screens'}
              onClick={() => setModalTab('all-screens')}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-semibold transition-all ${
                modalTab === 'all-screens'
                  ? 'bg-white text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                  : 'text-[#6F767E] hover:text-[#111111]'
              }`}
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>All 6 Screens</span>
            </button>
          </div>
        </div>

        {/* Scrollable Bento Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* TAB 1: THIS SCREEN */}
          {modalTab === 'this-screen' && (
            <div className="space-y-4">
              {/* Editorial Overview Card with Hiring Crew Illustration */}
              <div className="flex items-center gap-4 rounded-[22px] border border-[#EFEFEF] bg-[#FAFAFA] px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6F767E]">
                    What’s happening on this screen
                  </p>
                  <p className="mt-1 text-[14.5px] font-semibold leading-snug text-[#111111]">
                    {guide.headline}
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#525866]">
                    {guide.summary}
                  </p>
                </div>
                <img
                  src="./assets/notion-hiring-crew.jpg"
                  alt="MVP Plumbing & Heating hiring workflow"
                  className="hidden h-20 w-24 shrink-0 rounded-xl object-contain mix-blend-multiply sm:block"
                />
              </div>

              {/* 3 Clear Benefits for Matt's Hiring Week */}
              <div>
                <p className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6F767E]">
                  3 Ways This Automates Your Hiring Week
                </p>
                <ul className="space-y-2.5">
                  {guide.responsibilities.slice(0, 3).map((item, idx) => (
                    <li
                      key={item.title}
                      className="flex items-start gap-3 rounded-2xl bg-[#F8F8F8] px-4 py-3"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1A1D1F] text-[11px] font-semibold text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#111111]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6F767E]">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Highlighted "Why This Matters During Hiring Week" Card */}
              <div className="rounded-[20px] border border-amber-200/80 bg-amber-50/70 px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#111111]">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    <span>Why This Matters During Hiring Week</span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80">
                    Saves 8–10 hrs/week
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3F454D]">
                  {guide.bottleneckTip}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: ALGORITHM & KEYWORDS */}
          {modalTab === 'algorithm' && (
            <div className="space-y-3.5">
              {/* Plain-English Intro */}
              <div className="flex items-center justify-between gap-3 rounded-[20px] border border-[#EFEFEF] bg-[#FAFAFA] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-[#111111]">
                    How AI Wins Every Social Feed Algorithm ($0 Extra Ad Spend)
                  </p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[#6F767E]">
                    Instead of posting the same generic ad everywhere, AI picks the exact CT groups and keywords each feed rewards with higher reach and comments.
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-[11px] font-semibold text-[#15803D] sm:inline-flex">
                  Organic Boost
                </span>
              </div>

              {/* 4 Platform Cheat-Sheet Cards */}
              <div className="space-y-3">
                {ALGORITHM_CHEAT_SHEET.map((item) => (
                  <div
                    key={item.platform}
                    className="rounded-[20px] border border-[#ECECEC] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <PlatformIcon channel={item.platform} size={22} />
                        <h3 className="text-[13.5px] font-semibold text-[#111111]">
                          {item.title}
                        </h3>
                      </div>
                      <span className="rounded-full bg-[#F4F4F4] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#525866]">
                        {item.reachBadge}
                      </span>
                    </div>

                    {/* Where AI Posts */}
                    <div className="mt-2.5 flex items-start gap-1.5 text-[12px] text-[#525866]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C939B]" />
                      <span>
                        <strong className="font-semibold text-[#111111]">
                          Where AI Posts:{' '}
                        </strong>
                        {item.whereAiPosts}
                      </span>
                    </div>

                    {/* Winning Keywords Pills */}
                    <div className="mt-2.5">
                      <p className="mb-1.5 text-[11px] font-semibold text-[#6F767E]">
                        Winning Keywords AI Inserts:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full border border-[#E5E7EB] bg-[#F8F8F8] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#111111]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Why the Algorithm Boosts It */}
                    <p className="mt-2.5 rounded-xl bg-[#FAFAFA] px-3 py-2 text-[12px] leading-relaxed text-[#525866]">
                      <strong className="font-semibold text-[#111111]">
                        Why the algorithm boosts it:{' '}
                      </strong>
                      {item.whyBoosted}
                    </p>
                  </div>
                ))}
              </div>

              {/* Compact Candidate Selection Logic Footer Card */}
              <div className="rounded-2xl border border-[#EBEBEB] bg-[#F8F8F8] px-4 py-3 text-[12px] leading-relaxed text-[#525866]">
                <strong className="font-semibold text-[#111111]">
                  How AI picks top CT techs:{' '}
                </strong>
                Prioritizes verified <strong className="text-[#111111]">CT S-2 / D-2 / P-2</strong> licenses and techs living under 22 minutes from Trumbull (Shelton, Monroe, Fairfield, Stratford)—proven to stay <strong className="text-[#111111]">2.4x longer</strong>.
              </div>
            </div>
          )}

          {/* TAB 3: ALL 6 SCREENS */}
          {modalTab === 'all-screens' && (
            <div className="space-y-3">
              <p className="px-1 text-[12.5px] text-[#6F767E]">
                Jump straight to any screen in Matt’s Hiring Week workflow:
              </p>

              <div className="divide-y divide-[#F2F2F2] overflow-hidden rounded-[22px] border border-[#EBEBEB] bg-white">
                {ALL_SCREENS.map((screen) => {
                  const Icon = screen.icon;
                  const isCurrent = screen.id === activeTab;

                  return (
                    <button
                      key={screen.id}
                      type="button"
                      onClick={() => {
                        onNavigateTab(screen.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F7F7F7]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            isCurrent
                              ? 'bg-[#1A1D1F] text-white'
                              : 'bg-[#F4F4F4] text-[#6F767E]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[13.5px] font-semibold text-[#111111]">
                              {screen.label}
                            </span>
                            {isCurrent && (
                              <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10.5px] font-semibold text-[#15803D]">
                                You are here
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] text-[#6F767E]">
                            {screen.shortRole}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#8C939B]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Clean Bento Bottom Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2F2F2] bg-[#FAFAFA] px-6 py-4">
          {modalTab === 'this-screen' ? (
            <button
              type="button"
              onClick={() => setModalTab('algorithm')}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#525866] transition-colors hover:text-[#111111]"
            >
              <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
              <span>See algorithm &amp; keywords</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setModalTab('this-screen')}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6F767E] transition-colors hover:text-[#111111]"
            >
              <span>Back to {currentMeta.label} guide</span>
            </button>
          )}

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
              <span>{guide.quickActionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
