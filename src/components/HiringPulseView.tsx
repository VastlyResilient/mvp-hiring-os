import React, { useMemo, useState } from 'react';
import { ActivityPost, Candidate, TabId, TodoTask } from '../types';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';

export interface HiringPulseViewProps {
  candidates: Candidate[];
  posts: ActivityPost[];
  tasks: TodoTask[];
  onNavigateTab: (tab: TabId) => void;
}

interface BenchmarkRow {
  id: string;
  role: string;
  license: string;
  mvpOffer: string;
  mvpPerks: string;
  marketMedian: string;
  marketAreas: string;
  edgeLabel: string;
  edgeDetail: string;
}

interface ScheduleSlot {
  id: string;
  candidateName: string;
  initials: string;
  license: string;
  town: string;
  matchScore: number;
  dayTime: string;
  sessionType: string;
  locationOrChannel: string;
  notes: string;
  defaultConfirmed: boolean;
}

const FAIRFIELD_WAGE_BENCHMARKS: BenchmarkRow[] = [
  {
    id: 'bench-s2',
    role: 'Licensed HVAC Service Tech',
    license: 'CT S-2 / D-2 + EPA 608',
    mvpOffer: '$42 – $54 / hr',
    mvpPerks: 'Take-home Sprinter van · 1-in-5 on-call · Zero PE sales quotas',
    marketMedian: '$39 – $48 / hr',
    marketAreas: 'Trumbull / Stamford / Bridgeport median',
    edgeLabel: '+$4.50/hr Top-End Edge',
    edgeDetail: 'Top 10% Fairfield pay + craft-first retention draw',
  },
  {
    id: 'bench-p2',
    role: 'Licensed Journeyman Plumber',
    license: 'CT P-2 / P-1 Active',
    mvpOffer: '$40 – $50 / hr',
    mvpPerks: 'Stocked Sprinter · ProPress/specialty tools · Mon–Fri 7–5',
    marketMedian: '$37 – $46 / hr',
    marketAreas: 'Trumbull / Fairfield / Stamford median',
    edgeLabel: '+$3.50/hr + Luxury Routes',
    edgeDetail: 'Beats PE shops on hourly base & family-hours predictability',
  },
  {
    id: 'bench-app',
    role: 'HVAC & Hydronics Apprentice',
    license: 'EPA 608 Pref. · CTDOL Track',
    mvpOffer: '$23 – $29 / hr',
    mvpPerks: 'Official CTDOL S-2/P-2 hour logging · 6-mo structured raises',
    marketMedian: '$20 – $25 / hr',
    marketAreas: 'Bridgeport / Stratford / Shelton median',
    edgeLabel: 'CTDOL Sponsor Advantage',
    edgeDetail: '#1 deciding factor for Porter & Chester & Lincoln Tech grads',
  },
];

const UNITY_RD_SCHEDULE: ScheduleSlot[] = [
  {
    id: 'sched-mike',
    candidateName: 'Mike Russo',
    initials: 'MR',
    license: 'CT S-2 Active',
    town: 'Shelton, CT · 11 min',
    matchScore: 97,
    dayTime: 'Tomorrow · 7:30 AM',
    sessionType: 'Shop Coffee & Sprinter Walkthrough',
    locationOrChannel: '383 Unity Rd, Trumbull',
    notes: 'Leaving regional PE shop — Offer Ready after 20-min shop meet.',
    defaultConfirmed: false,
  },
  {
    id: 'sched-devon',
    candidateName: 'Devon Kowalski',
    initials: 'DK',
    license: 'CT D-2 Active',
    town: 'Monroe, CT · 9 min',
    matchScore: 94,
    dayTime: 'Today · 4:30 PM',
    sessionType: '20-Min Tech Screen + Ride-Along Prep',
    locationOrChannel: 'Phone · (203) 555-0192',
    notes: 'Sourced via r/HVAC · Wants to review winter on-call & van stock.',
    defaultConfirmed: false,
  },
  {
    id: 'sched-carlos',
    candidateName: 'Carlos Mendoza',
    initials: 'CM',
    license: 'CT P-2 Active',
    town: 'Fairfield, CT · 13 min',
    matchScore: 95,
    dayTime: 'Today · 5:15 PM',
    sessionType: 'Journeyman Phone Screen',
    locationOrChannel: 'Phone · (203) 555-0163',
    notes: 'Sent 3 Viessmann copper boiler wall photos · Bilingual crew lead.',
    defaultConfirmed: false,
  },
  {
    id: 'sched-anthony',
    candidateName: 'Anthony DeLuca',
    initials: 'AD',
    license: 'CT S-2 + B-2',
    town: 'Trumbull (Nichols) · 6 min',
    matchScore: 93,
    dayTime: 'Thu · 6:00 PM',
    sessionType: 'Confidential Senior Tech Call',
    locationOrChannel: 'Confidential Call · (203) 555-0129',
    notes: 'Lives 6 mins from HQ · Tired of daily I-95 commute to Stamford.',
    defaultConfirmed: true,
  },
];

export function HiringPulseView({
  candidates,
  posts,
  tasks,
  onNavigateTab,
}: HiringPulseViewProps) {
  const [confirmedSlots, setConfirmedSlots] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    UNITY_RD_SCHEDULE.forEach((slot) => {
      initial[slot.id] = slot.defaultConfirmed;
    });
    return initial;
  });

  const stats = useMemo(() => {
    const totalReach = posts.reduce((sum, p) => sum + p.views, 0);
    const totalQualified = posts.reduce((sum, p) => sum + p.qualifiedCount, 0);
    const interviewsCount = candidates.filter(
      (c) => c.stage === 'Phone Screen' || c.stage === 'Ride-Along'
    ).length;
    const offerReadyCount = candidates.filter((c) => c.stage === 'Offer Ready').length;
    const avgCommute =
      candidates.length > 0
        ? Math.round(
            candidates.reduce((sum, c) => sum + c.commuteMinutes, 0) / candidates.length
          )
        : 0;
    const urgentOpenTasks = tasks.filter(
      (t) => !t.completed && t.priority === 'Urgent'
    ).length;
    const confirmedCount = Object.values(confirmedSlots).filter(Boolean).length;

    return {
      totalReach,
      totalQualified,
      interviewsCount,
      offerReadyCount,
      avgCommute,
      urgentOpenTasks,
      confirmedCount,
    };
  }, [candidates, posts, tasks, confirmedSlots]);

  const toggleConfirmSlot = (slotId: string) => {
    setConfirmedSlots((prev) => ({ ...prev, [slotId]: !prev[slotId] }));
  };

  const funnelStages = [
    {
      step: '01',
      label: 'Local CT Reach',
      value: stats.totalReach.toLocaleString(),
      subtext: `${posts.length} active CT groups & boards`,
      barPct: 100,
      barColor: 'bg-[#0E6BB5]',
      ctaLabel: 'Open Activity',
      targetTab: 'activity' as TabId,
    },
    {
      step: '02',
      label: 'Qualified Screenings',
      value: String(stats.totalQualified),
      subtext: `${candidates.length} top-scored in AI Radar`,
      barPct: 68,
      barColor: 'bg-sky-600',
      ctaLabel: 'View Candidates',
      targetTab: 'candidates' as TabId,
    },
    {
      step: '03',
      label: 'Interviews / Ride-Alongs',
      value: String(stats.interviewsCount),
      subtext: 'Phone screens & Unity Rd meets',
      barPct: 42,
      barColor: 'bg-emerald-600',
      ctaLabel: 'Open Messages',
      targetTab: 'messages' as TabId,
    },
    {
      step: '04',
      label: 'Offer Ready',
      value: String(stats.offerReadyCount),
      subtext: 'Mike Russo · 97% CT S-2 Match',
      barPct: 24,
      barColor: 'bg-[#DC1B16]',
      ctaLabel: 'Review Offer Match',
      targetTab: 'candidates' as TabId,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Bottleneck Health Banner */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-subtle">
        <div className="h-1 w-full bg-gradient-to-r from-[#0E6BB5] via-[#0E6BB5] to-[#DC1B16]" />
        <div className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-live-dot" />
                  Bottleneck Health: Optimal
                </span>
                <span className="text-xs text-gray-500">
                  383 Unity Rd, Trumbull · Fairfield County Hiring Engine
                </span>
              </div>
              <h2 className="text-base font-semibold tracking-tight text-gray-900">
                MVP Plumbing &amp; Heating Hiring Velocity Snapshot
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('tasks')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#DC1B16] transition-colors hover:bg-red-100/70"
              >
                <Zap className="h-3.5 w-3.5" />
                {stats.urgentOpenTasks} Urgent Follow-Ups
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('studio')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09528D]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Launch Role Campaign
              </button>
            </div>
          </div>

          {/* 4 Velocity Metrics */}
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-gray-200 bg-[#F9FAFB] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-500">
                <span>Time-to-First-Qualified-Tech</span>
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-semibold text-gray-900">19 hrs</span>
                <span className="text-xs font-medium text-gray-400">vs 14 days avg</span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                17.6x faster than CT HVAC industry baseline
              </p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-[#F9FAFB] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-500">
                <span>Zero-Cost Organic Group Share</span>
                <ShieldCheck className="h-3.5 w-3.5 text-[#0E6BB5]" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-semibold text-gray-900">76%</span>
                <span className="text-xs font-medium text-gray-400">30-day rolling</span>
              </div>
              <p className="mt-1 text-[11px] text-gray-600">
                r/HVAC, r/Connecticut &amp; Shelton/Trumbull FB referrals
              </p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-[#F9FAFB] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-500">
                <span>Avg Candidate Commute</span>
                <MapPin className="h-3.5 w-3.5 text-[#0E6BB5]" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-semibold text-gray-900">
                  {stats.avgCommute} min
                </span>
                <span className="text-xs font-medium text-gray-400">to 383 Unity Rd</span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                Under 22-min retention sweet spot (2.4x tenure)
              </p>
            </div>

            <div className="rounded-lg border border-gray-200 bg-[#F9FAFB] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-500">
                <span>Active Vetted CT Bench</span>
                <Users className="h-3.5 w-3.5 text-gray-600" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-semibold text-gray-900">
                  {candidates.length} techs
                </span>
                <span className="text-xs font-medium text-gray-400">S-2 · D-2 · P-2</span>
              </div>
              <p className="mt-1 text-[11px] text-gray-600">
                All licenses verified · Ready before seasonal rush
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Visual 4-Stage Hiring Funnel */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-subtle">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3.5">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">
              4-Stage Trumbull Hiring Funnel
            </h3>
            <p className="text-xs text-gray-500">
              Live conversion from local CT group visibility to licensed techs ready for an offer.
            </p>
          </div>
          <span className="text-xs font-medium text-gray-500">
            Click any stage to jump straight into action
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {funnelStages.map((stage) => (
            <div
              key={stage.step}
              className="flex flex-col justify-between rounded-xl border border-gray-200 bg-[#F9FAFB] p-4 transition-colors hover:border-gray-300"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-gray-400">
                    STAGE {stage.step}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-500 tabular-nums">
                    {stage.barPct}%
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-gray-700">
                  {stage.label}
                </div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
                  {stage.value}
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full ${stage.barColor}`}
                    style={{ width: `${stage.barPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">{stage.subtext}</p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab(stage.targetTab)}
                className="mt-4 inline-flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 transition-colors hover:border-[#0E6BB5] hover:text-[#0E6BB5]"
              >
                <span>{stage.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2-Column Grid: Wage Benchmarks + Unity Rd Schedule */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Fairfield County CT Wage & Package Benchmark Table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-subtle xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#0E6BB5]" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Fairfield County CT Wage &amp; Package Benchmark
                </h3>
                <p className="text-xs text-gray-500">
                  MVP’s Trumbull offer vs. Trumbull / Stamford / Bridgeport market medians
                </p>
              </div>
            </div>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              All 3 Roles Competitive
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3">Role &amp; CT License</th>
                  <th className="px-4 py-3">MVP Package</th>
                  <th className="px-4 py-3">CT Market Median</th>
                  <th className="px-5 py-3">Competitive Edge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-xs">
                {FAIRFIELD_WAGE_BENCHMARKS.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-[#F9FAFB]">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-gray-900">{row.role}</div>
                      <div className="mt-0.5 text-[11px] font-medium text-gray-500">
                        {row.license}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-gray-900 tabular-nums">
                        {row.mvpOffer}
                      </div>
                      <div className="mt-1 max-w-[200px] text-[11px] leading-snug text-gray-500">
                        {row.mvpPerks}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-gray-700 tabular-nums">
                        {row.marketMedian}
                      </div>
                      <div className="mt-1 text-[11px] text-gray-400">
                        {row.marketAreas}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {row.edgeLabel}
                      </span>
                      <div className="mt-1.5 max-w-[190px] text-[11px] leading-snug text-gray-500">
                        {row.edgeDetail}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-200 bg-[#F9FAFB] px-5 py-3 text-xs text-gray-600">
            <strong className="font-semibold text-gray-900">Trumbull Commute Bonus:</strong>{' '}
            Local Shelton, Monroe &amp; Fairfield techs save ~50 mins/day vs. I-95 Stamford routes —
            worth <span className="font-semibold text-gray-900 tabular-nums">~$6,400/yr</span> in
            unpaid drive time on top of MVP’s hourly band.
          </div>
        </div>

        {/* This Week's Unity Rd Interview & Ride-Along Schedule */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-subtle xl:col-span-5">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#DC1B16]" />
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  This Week’s Unity Rd Schedule
                </h3>
                <p className="text-xs text-gray-500">
                  Shop coffees, confidential screens &amp; ride-alongs
                </p>
              </div>
            </div>
            <span className="rounded-full border border-gray-200 bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-gray-700 tabular-nums">
              {stats.confirmedCount} / {UNITY_RD_SCHEDULE.length} Confirmed
            </span>
          </div>

          <div className="flex-1 divide-y divide-gray-200">
            {UNITY_RD_SCHEDULE.map((slot) => {
              const isConfirmed = !!confirmedSlots[slot.id];

              return (
                <div
                  key={slot.id}
                  className="p-4 transition-colors hover:bg-[#F9FAFB]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-[#F9FAFB] text-xs font-semibold text-gray-800">
                        {slot.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-gray-900">
                            {slot.candidateName}
                          </span>
                          <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 tabular-nums">
                            {slot.matchScore}%
                          </span>
                          <span className="text-[11px] text-gray-400">·</span>
                          <span className="text-[11px] font-medium text-gray-600">
                            {slot.license}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-gray-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-gray-800">
                            <Clock className="h-3 w-3 text-[#0E6BB5]" />
                            {slot.dayTime}
                          </span>
                          <span>{slot.sessionType}</span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-gray-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-gray-400" />
                            {slot.locationOrChannel}
                          </span>
                          <span className="text-gray-300">·</span>
                          <span>{slot.town}</span>
                        </div>

                        <p className="mt-1.5 text-[11px] leading-snug text-gray-500">
                          {slot.notes}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleConfirmSlot(slot.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-[#0E6BB5] hover:text-[#0E6BB5]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isConfirmed ? 'Confirmed' : 'Confirm Slot'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 bg-[#F9FAFB] px-5 py-3">
            <span className="text-[11px] text-gray-500">
              HQ: 383 Unity Rd, Trumbull, CT 06611
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('messages')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E6BB5] hover:underline"
            >
              Message Candidates
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
