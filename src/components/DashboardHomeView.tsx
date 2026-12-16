import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Eye,
  Users,
} from 'lucide-react';
import {
  ActivityPost,
  Candidate,
  ConversationThread,
  TabId,
  TodoTask,
} from '../types';
import {
  MessagePlatform,
  PlatformIcon,
  normalizePlatform,
} from './PlatformIcon';

export interface DashboardHomeViewProps {
  candidates: Candidate[];
  posts: ActivityPost[];
  conversations: ConversationThread[];
  tasks: TodoTask[];
  onNavigateTab: (tab: TabId) => void;
  onSelectPresetAndRun: (presetId: string) => void;
  onSelectCandidate: (candidateId: string) => void;
  onOpenThread: (candidateId: string) => void;
}

interface FeaturedTech {
  candidateId: string;
  firstName: string;
  avatar: string;
  platform: MessagePlatform;
  sourceLabel: string;
  sourceDetail: string;
  fallbackTown: string;
}

const FEATURED_TECHS: FeaturedTech[] = [
  {
    candidateId: 'cand-1',
    firstName: 'Mike',
    avatar: './assets/avatar-mike.jpg',
    platform: 'Facebook',
    sourceLabel: 'Facebook',
    sourceDetail: 'Shelton FB',
    fallbackTown: 'Shelton',
  },
  {
    candidateId: 'cand-3',
    firstName: 'Carlos',
    avatar: './assets/avatar-carlos.jpg',
    platform: 'Indeed',
    sourceLabel: 'Indeed',
    sourceDetail: 'Indeed',
    fallbackTown: 'Fairfield',
  },
  {
    candidateId: 'cand-2',
    firstName: 'Devon',
    avatar: './assets/avatar-devon.jpg',
    platform: 'Reddit',
    sourceLabel: 'r/HVAC',
    sourceDetail: 'r/HVAC',
    fallbackTown: 'Monroe',
  },
  {
    candidateId: 'cand-5',
    firstName: 'Anthony',
    avatar: './assets/avatar-anthony.jpg',
    platform: 'LinkedIn',
    sourceLabel: 'LinkedIn',
    sourceDetail: 'LinkedIn',
    fallbackTown: 'Trumbull',
  },
  {
    candidateId: 'cand-4',
    firstName: 'Tyler',
    avatar: './assets/avatar-tyler.jpg',
    platform: 'Reddit',
    sourceLabel: 'r/CT',
    sourceDetail: 'r/Connecticut',
    fallbackTown: 'Stratford',
  },
];

interface ReachBarPoint {
  day: string;
  channel: string;
  reachLabel: string;
  value: number;
  heightPct: number;
  interactions: number;
}

const REACH_DATA_7D: ReachBarPoint[] = [
  {
    day: 'Mon',
    channel: 'r/Fairfield',
    reachLabel: '1.8k',
    value: 1800,
    heightPct: 40,
    interactions: 48,
  },
  {
    day: 'Tue',
    channel: 'Trumbull FB',
    reachLabel: '2.6k',
    value: 2640,
    heightPct: 58,
    interactions: 76,
  },
  {
    day: 'Wed',
    channel: 'Indeed CT',
    reachLabel: '2.1k',
    value: 2150,
    heightPct: 47,
    interactions: 64,
  },
  {
    day: 'Thu',
    channel: 'r/HVAC + Shelton FB',
    reachLabel: '4.8k',
    value: 4820,
    heightPct: 96,
    interactions: 142,
  },
  {
    day: 'Fri',
    channel: 'r/Connecticut',
    reachLabel: '3.9k',
    value: 3910,
    heightPct: 79,
    interactions: 118,
  },
  {
    day: 'Sat',
    channel: 'LinkedIn CT',
    reachLabel: '2.4k',
    value: 2400,
    heightPct: 53,
    interactions: 53,
  },
  {
    day: 'Sun',
    channel: 'Monroe FB',
    reachLabel: '3.5k',
    value: 3430,
    heightPct: 71,
    interactions: 98,
  },
];

const REACH_DATA_30D: ReachBarPoint[] = [
  {
    day: 'Wk 1',
    channel: 'Trumbull FB',
    reachLabel: '3.2k',
    value: 3200,
    heightPct: 44,
    interactions: 84,
  },
  {
    day: 'Wk 2',
    channel: 'Shelton FB',
    reachLabel: '4.6k',
    value: 4600,
    heightPct: 62,
    interactions: 119,
  },
  {
    day: 'Wk 3',
    channel: 'Indeed 06611',
    reachLabel: '3.8k',
    value: 3800,
    heightPct: 52,
    interactions: 96,
  },
  {
    day: 'Wk 4',
    channel: 'r/HVAC + r/CT',
    reachLabel: '7.4k',
    value: 7400,
    heightPct: 96,
    interactions: 224,
  },
  {
    day: 'Wk 5',
    channel: 'Monroe FB',
    reachLabel: '5.1k',
    value: 5100,
    heightPct: 68,
    interactions: 138,
  },
  {
    day: 'Wk 6',
    channel: 'LinkedIn CT',
    reachLabel: '4.1k',
    value: 4100,
    heightPct: 56,
    interactions: 102,
  },
  {
    day: 'Now',
    channel: 'CT Network',
    reachLabel: '6.3k',
    value: 6300,
    heightPct: 83,
    interactions: 176,
  },
];

interface ActiveJobCardItem {
  id: string;
  title: string;
  subtitle: string;
  metric?: string;
  badgeLabel: 'Active' | 'Live';
  thumb: string;
  isLogo?: boolean;
  action: 'preset' | 'activity';
  presetId?: string;
}

const ACTIVE_JOB_POSTS: ActiveJobCardItem[] = [
  {
    id: 'job-card-1',
    title: 'HVAC Service Tech',
    subtitle: 'S-2 / D-2 · Trumbull',
    metric: '$42–$54/hr',
    badgeLabel: 'Active',
    thumb: './assets/thumb-hvac-van.jpg',
    action: 'preset',
    presetId: 'job-hvac-s2',
  },
  {
    id: 'job-card-2',
    title: 'Journeyman Plumber',
    subtitle: 'P-2 · Fairfield County',
    metric: '$40–$50/hr',
    badgeLabel: 'Active',
    thumb: './assets/thumb-boiler.jpg',
    action: 'preset',
    presetId: 'job-plumber-p2',
  },
  {
    id: 'job-card-3',
    title: 'HVAC Apprentice',
    subtitle: 'CTDOL Hours · Trumbull',
    metric: '$23–$29/hr',
    badgeLabel: 'Active',
    thumb: './assets/thumb-apprentice.jpg',
    action: 'preset',
    presetId: 'job-apprentice',
  },
  {
    id: 'job-card-4',
    title: 'CT Group Network',
    subtitle: '17 local CT groups',
    badgeLabel: 'Live',
    thumb: './mvp-logo.png',
    isLogo: true,
    action: 'activity',
  },
];

const MESSAGE_AVATARS: Record<string, { avatar: string; channelLabel: string }> = {
  'cand-1': {
    avatar: './assets/avatar-mike.jpg',
    channelLabel: 'Facebook',
  },
  'cand-2': {
    avatar: './assets/avatar-devon.jpg',
    channelLabel: 'r/HVAC',
  },
  'cand-3': {
    avatar: './assets/avatar-carlos.jpg',
    channelLabel: 'Indeed',
  },
  'cand-4': {
    avatar: './assets/avatar-tyler.jpg',
    channelLabel: 'r/Connecticut',
  },
  'cand-5': {
    avatar: './assets/avatar-anthony.jpg',
    channelLabel: 'LinkedIn',
  },
};

export function DashboardHomeView({
  candidates,
  posts,
  conversations,
  tasks,
  onNavigateTab,
  onSelectPresetAndRun,
  onSelectCandidate,
  onOpenThread,
}: DashboardHomeViewProps) {
  const [overviewRange, setOverviewRange] = useState<'30d' | '7d'>('30d');
  const [overviewMenuOpen, setOverviewMenuOpen] = useState<boolean>(false);
  const [activeMetricSlot, setActiveMetricSlot] = useState<'techs' | 'reach'>('techs');

  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');
  const [activeBarIndex, setActiveBarIndex] = useState<number>(3);

  // Compute live 30d numbers from shared state with exact Bento visual fidelity
  const liveTotals = useMemo(() => {
    const qualifiedSum = posts.reduce((sum, p) => sum + p.qualifiedCount, 0);
    const totalViews = posts.reduce((sum, p) => sum + p.views, 0);
    const formattedReach =
      totalViews >= 1000
        ? `${(totalViews / 1000).toFixed(1)}k`
        : `${totalViews}`;
    return {
      qualified30d: qualifiedSum > 0 ? qualifiedSum : 20,
      reach30d: totalViews > 0 ? formattedReach : '21.1k',
    };
  }, [posts]);

  const overviewMetrics =
    overviewRange === '30d'
      ? {
          techs: String(liveTotals.qualified30d),
          techsDelta: '36.8%',
          reach: liveTotals.reach30d,
          reachDelta: '28.4%',
          compareLabel: 'vs last month',
        }
      : {
          techs: '8',
          techsDelta: '41.2%',
          reach: '7.4k',
          reachDelta: '19.6%',
          compareLabel: 'vs last week',
        };

  const chartData = chartRange === '7d' ? REACH_DATA_7D : REACH_DATA_30D;
  const activeBar = chartData[activeBarIndex] || chartData[3];

  // Featured 3 recent messages (Mike, Devon, Carlos) synchronized with live conversations state
  const featuredThreads = useMemo(() => {
    const preferredOrder = ['cand-1', 'cand-2', 'cand-3'];
    const picked: ConversationThread[] = [];
    preferredOrder.forEach((cid) => {
      const found = conversations.find((c) => c.candidateId === cid);
      if (found) picked.push(found);
    });
    if (picked.length < 3) {
      conversations.forEach((c) => {
        if (picked.length < 3 && !picked.some((p) => p.id === c.id)) {
          picked.push(c);
        }
      });
    }
    return picked;
  }, [conversations]);

  const openTasksCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_368px] 2xl:grid-cols-[minmax(0,1fr)_396px]">
      {/* LEFT COLUMN */}
      <div className="min-w-0 space-y-5">
        {/* CARD 1: OVERVIEW (Signature Bento Pro Nested Metric Inset + Photorealistic Tech Row) */}
        <section className="rounded-[24px] border border-[#EFEFEF] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold tracking-tight text-[#111111]">
              Overview
            </h2>

            {/* Interactive Time-Range Pill Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOverviewMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#FAFAFA]"
              >
                <span>
                  {overviewRange === '30d' ? 'Last 30 days' : 'Last 7 days'}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#6F767E] transition-transform ${
                    overviewMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {overviewMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-20 w-40 rounded-2xl border border-[#EBEBEB] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.1)]">
                  {(
                    [
                      { id: '30d', label: 'Last 30 days' },
                      { id: '7d', label: 'Last 7 days' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setOverviewRange(opt.id);
                        setOverviewMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                        overviewRange === opt.id
                          ? 'bg-[#F4F4F4] font-semibold text-[#111111]'
                          : 'font-medium text-[#6F767E] hover:bg-[#FAFAFA] hover:text-[#111111]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {overviewRange === opt.id && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Signature #F6F6F6 Nested Overview Metric Container */}
          <div className="mt-5 grid grid-cols-1 gap-2 rounded-[20px] bg-[#F6F6F6] p-2 sm:grid-cols-2">
            {/* Left Metric Card (Default Elevated Pure White) */}
            <button
              type="button"
              onClick={() => setActiveMetricSlot('techs')}
              className={`rounded-[16px] p-5 text-left transition-all duration-200 ${
                activeMetricSlot === 'techs'
                  ? 'bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.03]'
                  : 'bg-transparent hover:bg-white/60'
              }`}
            >
              <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#6F767E]">
                <Users className="h-4 w-4 text-[#6F767E]" />
                <span>Qualified Techs</span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3">
                <span className="text-[44px] font-semibold leading-none tracking-tight text-[#111111] tabular-nums">
                  {overviewMetrics.techs}
                </span>
                <div className="flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-[12px] font-semibold text-[#15803D] tabular-nums">
                    ↑ {overviewMetrics.techsDelta}
                  </span>
                  <span className="text-[11.5px] font-medium text-[#8C939B]">
                    {overviewMetrics.compareLabel}
                  </span>
                </div>
              </div>
            </button>

            {/* Right Metric Card (Stone Inset / Elevates on Click) */}
            <button
              type="button"
              onClick={() => setActiveMetricSlot('reach')}
              className={`rounded-[16px] p-5 text-left transition-all duration-200 ${
                activeMetricSlot === 'reach'
                  ? 'bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] ring-1 ring-black/[0.03]'
                  : 'bg-transparent hover:bg-white/60'
              }`}
            >
              <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#6F767E]">
                <Eye className="h-4 w-4 text-[#6F767E]" />
                <span>Local CT Reach</span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3">
                <span className="text-[44px] font-semibold leading-none tracking-tight text-[#111111] tabular-nums">
                  {overviewMetrics.reach}
                </span>
                <div className="flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-[12px] font-semibold text-[#15803D] tabular-nums">
                    ↑ {overviewMetrics.reachDelta}
                  </span>
                  <span className="text-[11.5px] font-medium text-[#8C939B]">
                    {overviewMetrics.compareLabel}
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Photorealistic Circular Techs Row (Who Replied + Platform Badges) */}
          <div className="mt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold tracking-tight text-[#111111]">
                  {FEATURED_TECHS.length} local techs replied today!
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[#6F767E]">
                  See who messaged back across your posts — you decide who to interview.
                </p>
              </div>
              {openTasksCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('tasks')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F6F6F6] px-3 py-1 text-[12px] font-medium text-[#6F767E] transition-colors hover:bg-[#ECECEC] hover:text-[#111111]"
                >
                  <span>{openTasksCount} follow-ups</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-6">
              {FEATURED_TECHS.map((tech) => {
                const liveCandidate = candidates.find(
                  (c) => c.id === tech.candidateId
                );
                const matchingThread = conversations.find(
                  (c) => c.candidateId === tech.candidateId
                );
                const town = liveCandidate
                  ? liveCandidate.town.replace(', CT', '')
                  : tech.fallbackTown;

                return (
                  <button
                    key={tech.candidateId}
                    type="button"
                    onClick={() => {
                      if (matchingThread) {
                        onOpenThread(tech.candidateId);
                      } else {
                        onSelectCandidate(tech.candidateId);
                      }
                    }}
                    title={`${liveCandidate?.name || tech.firstName} · Replied on ${tech.sourceDetail} · ${town}, CT`}
                    className="group flex flex-col items-center gap-1.5 focus:outline-none"
                  >
                    <div className="relative">
                      <img
                        src={tech.avatar}
                        alt={liveCandidate?.name || tech.firstName}
                        className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow-[0_4px_12px_rgba(15,23,42,0.08)] transition-transform duration-200 group-hover:scale-105"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center bg-white ring-2 ring-white shadow-[0_2px_6px_rgba(15,23,42,0.16)] ${
                          tech.platform === 'Reddit'
                            ? 'rounded-full'
                            : 'rounded-[5px]'
                        }`}
                      >
                        <PlatformIcon channel={tech.platform} size={20} />
                      </span>
                    </div>
                    <div className="flex flex-col items-center leading-tight">
                      <span className="text-[12.5px] font-semibold text-[#111111] transition-colors group-hover:text-black">
                        {tech.firstName}
                      </span>
                      <span className="mt-0.5 text-[11px] font-medium text-[#8C939B]">
                        {tech.sourceLabel}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Circular Bordered All Replies Button */}
              <button
                type="button"
                onClick={() => onNavigateTab('messages')}
                className="group flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111111] shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition-all duration-200 group-hover:scale-105 group-hover:border-[#D0D4D9] group-hover:bg-[#FAFAFA]">
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </span>
                <div className="flex flex-col items-center leading-tight">
                  <span className="text-[12.5px] font-medium text-[#6F767E] transition-colors group-hover:text-[#111111]">
                    View all
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-[#8C939B]">
                    All replies
                  </span>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* CARD 2: POST REACH & ENGAGEMENT (Emerald-Glow Vertical Bar Chart + Dark Tooltip) */}
        <section className="rounded-[24px] border border-[#EFEFEF] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold tracking-tight text-[#111111]">
                Post reach &amp; engagement
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#6F767E]">
                Hover any bar to inspect local CT trade group reach
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setChartRange((prev) => (prev === '7d' ? '30d' : '7d'))
              }
              className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#FAFAFA]"
            >
              <span>
                {chartRange === '7d' ? 'Last 7 days' : 'Last 30 days'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#6F767E]" />
            </button>
          </div>

          {/* Minimalist Vertical Rounded-Bar Chart */}
          <div className="mt-6 flex h-[228px] items-end gap-2.5 pt-10 sm:gap-4">
            {chartData.map((point, idx) => {
              const isActive = idx === activeBarIndex;

              return (
                <button
                  key={point.day}
                  type="button"
                  onMouseEnter={() => setActiveBarIndex(idx)}
                  onFocus={() => setActiveBarIndex(idx)}
                  onClick={() => setActiveBarIndex(idx)}
                  aria-label={`${point.day}: ${point.channel} reached ${point.reachLabel} locals`}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                >
                  {/* Bar Wrapper with Floating Tooltip + Hollow Green Ring */}
                  <div className="relative flex h-[168px] w-full items-end justify-center">
                    <div
                      style={{ height: `${point.heightPct}%` }}
                      className={`relative w-full max-w-[68px] rounded-[16px] transition-all duration-300 ${
                        isActive
                          ? 'bg-gradient-to-b from-[#22C55E] via-[#4ADE80] to-[#DCFCE7] shadow-[0_12px_28px_rgba(34,197,94,0.26)]'
                          : 'bg-gradient-to-b from-[#EAEAEA] to-[#F6F6F6] group-hover:from-[#E0E2E5] group-hover:to-[#F3F4F6]'
                      }`}
                    >
                      {/* Floating Charcoal Pill Tooltip + Hollow Green Ring Dot */}
                      {isActive && (
                        <div className="pointer-events-none absolute -top-11 left-1/2 flex -translate-x-1/2 flex-col items-center">
                          <div className="whitespace-nowrap rounded-full bg-[#1A1D1F] px-3 py-1 text-[12px] font-semibold text-white shadow-[0_6px_16px_rgba(15,23,42,0.18)] tabular-nums">
                            {point.reachLabel}
                          </div>
                          <span className="mt-1.5 h-3 w-3 rounded-full border-[2.5px] border-[#22C55E] bg-white shadow-sm" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Subtle Day Label */}
                  <span
                    className={`mt-2.5 text-[12px] transition-colors ${
                      isActive
                        ? 'font-semibold text-[#111111]'
                        : 'font-medium text-[#8C939B] group-hover:text-[#111111]'
                    }`}
                  >
                    {point.day}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Watermark Stat & Active Channel Context */}
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#F3F3F3] pt-4">
            <div className="flex items-baseline gap-3">
              <span className="text-[34px] font-semibold leading-none tracking-tight text-[#D4D6D9] tabular-nums">
                {chartRange === '7d' ? liveTotals.reach30d : '34.5k'}
              </span>
              <span className="text-[12.5px] font-medium text-[#6F767E]">
                Organic CT reach · $0 ad spend
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-[#F6F6F6] px-3.5 py-1.5 text-[12px] font-medium text-[#111111]">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
              <span>{activeBar.channel}</span>
              <span className="text-[#8C939B]">·</span>
              <span className="tabular-nums text-[#6F767E]">
                {activeBar.interactions} interactions
              </span>
            </div>
          </div>
        </section>

        {/* CARD 3: NOTION EDITORIAL HERO STRIP */}
        <section className="overflow-hidden rounded-[24px] border border-[#EFEFEF] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            {/* Left Copy & CTA */}
            <div className="space-y-3.5 md:col-span-7">
              <div className="flex items-center gap-2.5">
                <img
                  src="./mvp-logo-wide.webp"
                  alt="MVP Plumbing & Heating"
                  className="h-6 w-auto object-contain"
                />
                <span className="rounded-full bg-[#F6F6F6] px-2.5 py-0.5 text-[11px] font-medium text-[#6F767E]">
                  Fairfield County Hiring OS
                </span>
              </div>

              <h2 className="text-[26px] font-bold leading-[1.15] tracking-tight text-[#111111]">
                One hiring workspace. Every CT trade group.
              </h2>

              <p className="max-w-[460px] text-[13.5px] leading-relaxed text-[#6F767E]">
                Paste one LinkedIn post—AI tailors exact posts for Reddit,
                Facebook Groups, Indeed &amp; local Trumbull trade boards
                automatically.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectPresetAndRun('job-hvac-s2')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13.5px] font-medium text-white shadow-sm transition-all hover:bg-black active:scale-[0.98]"
                >
                  <span>Launch New Job Post</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab('activity')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#FAFAFA]"
                >
                  <span>View live posts</span>
                </button>
              </div>
            </div>

            {/* Right Notion Hand-Drawn Editorial Illustration */}
            <div className="flex items-center justify-center md:col-span-5">
              <img
                src="./assets/notion-hiring-crew.jpg"
                alt="MVP Plumbing and Heating CT hiring crew illustration"
                className="h-auto w-full max-w-[280px] object-contain mix-blend-multiply"
              />
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT COLUMN */}
      <div className="min-w-0 space-y-5">
        {/* CARD 1: ACTIVE JOB POSTS (Mirror of Reference 1's "Popular products" with 3D Thumbnails) */}
        <section className="rounded-[24px] border border-[#EFEFEF] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold tracking-tight text-[#111111]">
              Active job posts
            </h2>
            <span className="rounded-full bg-[#F6F6F6] px-2.5 py-1 text-[11.5px] font-medium text-[#6F767E]">
              4 live
            </span>
          </div>

          <div className="mt-4 space-y-1.5">
            {ACTIVE_JOB_POSTS.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => {
                  if (job.action === 'preset' && job.presetId) {
                    onSelectPresetAndRun(job.presetId);
                  } else {
                    onNavigateTab('activity');
                  }
                }}
                className="group -mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-[#F7F7F7]"
              >
                {job.isLogo ? (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#EFEFEF] bg-white p-1.5 shadow-sm transition-transform duration-200 group-hover:scale-[1.03]">
                    <img
                      src={job.thumb}
                      alt={job.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ) : (
                  <img
                    src={job.thumb}
                    alt={job.title}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-sm transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold leading-snug text-[#111111]">
                    {job.title}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#6F767E]">
                    {job.subtitle}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end justify-center gap-1">
                  {job.metric && (
                    <span className="whitespace-nowrap text-[12.5px] font-semibold text-[#111111] tabular-nums">
                      {job.metric}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      job.badgeLabel === 'Active'
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#EFF6FF] text-[#0E6BB5]'
                    }`}
                  >
                    {job.badgeLabel}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('studio')}
            className="mt-5 w-full rounded-full border border-[#E5E7EB] bg-white py-3 text-[13.5px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#FAFAFA]"
          >
            Open Job Studio
          </button>
        </section>

        {/* CARD 2: RECENT MESSAGES (Mirror of Reference 1's "Comments" Feed) */}
        <section className="rounded-[24px] border border-[#EFEFEF] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold tracking-tight text-[#111111]">
              Recent messages
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('messages')}
              className="text-[12.5px] font-medium text-[#6F767E] transition-colors hover:text-[#111111]"
            >
              Inbox
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#F3F3F3]">
            {featuredThreads.map((thread) => {
              const meta = MESSAGE_AVATARS[thread.candidateId] || {
                avatar: './assets/avatar-mike.jpg',
                channelLabel: thread.primaryChannel,
              };
              const platform = normalizePlatform(thread.primaryChannel);

              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => onOpenThread(thread.candidateId)}
                  className="group flex w-full items-start gap-3.5 py-4 text-left transition-colors first:pt-1 last:pb-1"
                >
                  <div className="relative shrink-0">
                    <img
                      src={meta.avatar}
                      alt={thread.candidateName}
                      className="h-11 w-11 rounded-full object-cover ring-2 ring-white shadow-sm transition-transform duration-200 group-hover:scale-105"
                    />
                    {thread.unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#22C55E] ring-2 ring-white" />
                    )}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center bg-white ring-2 ring-white shadow-sm ${
                        platform === 'Reddit'
                          ? 'rounded-full'
                          : 'rounded-[4.5px]'
                      }`}
                    >
                      <PlatformIcon channel={platform} size={17} />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <span className="text-[13.5px] font-semibold text-[#111111] group-hover:underline">
                        {thread.candidateName}
                      </span>
                      <span className="text-[12px] text-[#8C939B]">
                        on {meta.channelLabel} · {thread.lastTimestamp}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#4B5563]">
                      {thread.lastMessagePreview}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('messages')}
            className="mt-5 w-full rounded-full border border-[#E5E7EB] bg-white py-3 text-[13.5px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#FAFAFA]"
          >
            All messages
          </button>
        </section>
      </div>
    </div>
  );
}
