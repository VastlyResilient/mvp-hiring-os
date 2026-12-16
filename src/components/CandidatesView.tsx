import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { HISTORICAL_HVAC_INSIGHTS, JOB_PRESETS } from '../data/mvpData';
import { Candidate, ChannelType, TaskCategory } from '../types';

export interface CandidatesViewProps {
  candidates: Candidate[];
  selectedCandidateId: string;
  onSelectCandidate: (id: string) => void;
  onStageChange: (id: string, stage: Candidate['stage']) => void;
  onOpenThread: (candidateId: string) => void;
  onAddTaskFromCandidate: (candidate: Candidate, category: TaskCategory) => void;
}

const STAGES: Candidate['stage'][] = [
  'Top Match',
  'Phone Screen',
  'Ride-Along',
  'Offer Ready',
];

function getStageStyles(stage: Candidate['stage']): string {
  switch (stage) {
    case 'Offer Ready':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Ride-Along':
      return 'bg-[#EFF6FF] text-[#0E6BB5] border-[#BFDBFE]';
    case 'Phone Screen':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Top Match':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getChannelPillStyles(channel: ChannelType): string {
  switch (channel) {
    case 'Reddit':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Facebook':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Indeed':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'LinkedIn':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'SMS':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Email':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getScoreTone(score: number): {
  badge: string;
  bar: string;
  text: string;
} {
  if (score >= 95) {
    return {
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      bar: 'bg-emerald-600',
      text: 'text-emerald-700',
    };
  }
  if (score >= 90) {
    return {
      badge: 'bg-[#EFF6FF] text-[#0E6BB5] border-[#BFDBFE]',
      bar: 'bg-[#0E6BB5]',
      text: 'text-[#0E6BB5]',
    };
  }
  return {
    badge: 'bg-slate-100 text-slate-800 border-slate-200',
    bar: 'bg-slate-600',
    text: 'text-slate-700',
  };
}

function getCallbackRiskStyles(risk: Candidate['callbackRisk']): {
  pill: string;
  dot: string;
} {
  switch (risk) {
    case 'Very Low':
      return {
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
      };
    case 'Low':
      return {
        pill: 'bg-[#EFF6FF] text-[#0E6BB5] border-[#BFDBFE]',
        dot: 'bg-[#0E6BB5]',
      };
    case 'Moderate':
    default:
      return {
        pill: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
      };
  }
}

const INSIGHT_ICONS = [Clock, ShieldCheck, TrendingUp, Award];

export function CandidatesView({
  candidates,
  selectedCandidateId,
  onSelectCandidate,
  onStageChange,
  onOpenThread,
  onAddTaskFromCandidate,
}: CandidatesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<'All' | Candidate['stage']>('All');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const sortedAll = useMemo(() => {
    return [...candidates].sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.commuteMinutes - b.commuteMinutes;
    });
  }, [candidates]);

  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    sortedAll.forEach((cand, idx) => {
      map.set(cand.id, idx + 1);
    });
    return map;
  }, [sortedAll]);

  const roleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    JOB_PRESETS.forEach((job) => {
      seen.set(job.id, job.title);
    });
    candidates.forEach((c) => {
      if (!seen.has(c.jobId)) {
        seen.set(c.jobId, c.roleApplied);
      }
    });
    return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
  }, [candidates]);

  const searchAndRoleFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedAll.filter((c) => {
      if (roleFilter !== 'all' && c.jobId !== roleFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.town.toLowerCase().includes(q) ||
        c.roleApplied.toLowerCase().includes(q) ||
        c.licenseBadge.toLowerCase().includes(q) ||
        c.sourceGroup.toLowerCase().includes(q) ||
        c.whyTopRanked.toLowerCase().includes(q) ||
        c.equipmentMastery.some((eq) => eq.toLowerCase().includes(q))
      );
    });
  }, [sortedAll, searchQuery, roleFilter]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = { All: searchAndRoleFiltered.length };
    STAGES.forEach((st) => {
      counts[st] = searchAndRoleFiltered.filter((c) => c.stage === st).length;
    });
    return counts;
  }, [searchAndRoleFiltered]);

  const filteredCandidates = useMemo(() => {
    if (stageFilter === 'All') return searchAndRoleFiltered;
    return searchAndRoleFiltered.filter((c) => c.stage === stageFilter);
  }, [searchAndRoleFiltered, stageFilter]);

  const selectedCandidate = useMemo(() => {
    const direct = candidates.find((c) => c.id === selectedCandidateId);
    if (direct) return direct;
    return filteredCandidates[0] ?? sortedAll[0] ?? null;
  }, [candidates, selectedCandidateId, filteredCandidates, sortedAll]);

  const triggerTaskAction = (candidate: Candidate, category: TaskCategory) => {
    onAddTaskFromCandidate(candidate, category);
    const label =
      category === 'call'
        ? `Call task queued for ${candidate.name}`
        : `SMS follow-up logged for ${candidate.name}`;
    setActionFeedback(label);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === label ? null : prev));
    }, 2600);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStageFilter('All');
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || roleFilter !== 'all' || stageFilter !== 'All';

  return (
    <div className="space-y-5">
      {/* Top Strip: Historical Fairfield County HVAC Hiring DNA */}
      <section aria-label="Historical Fairfield County HVAC Hiring DNA">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#0E6BB5] border border-[#BFDBFE]">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-[13px] font-semibold tracking-tight text-slate-900">
              Historical Fairfield County HVAC Hiring DNA
            </h2>
            <span className="hidden sm:inline-flex items-center rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Calibrated for 383 Unity Rd, Trumbull · CT S-2 / D-2 / P-2
            </span>
          </div>
          <span className="text-[12px] text-slate-500 tabular-nums">
            {candidates.length} active scored candidates · Top match{' '}
            <strong className="font-semibold text-slate-900">
              {sortedAll[0]?.matchScore ?? 0}/100
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {HISTORICAL_HVAC_INSIGHTS.map((insight, idx) => {
            const Icon = INSIGHT_ICONS[idx % INSIGHT_ICONS.length];
            const isRedAccent = idx === 2;
            return (
              <div
                key={insight.label}
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-subtle hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span
                    className={`text-[18px] font-bold tracking-tight tabular-nums leading-none ${
                      isRedAccent ? 'text-[#DC1B16]' : 'text-[#0E6BB5]'
                    }`}
                  >
                    {insight.metric}
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                      isRedAccent
                        ? 'bg-[#FEF2F2] text-[#DC1B16] border-red-200'
                        : 'bg-[#EFF6FF] text-[#0E6BB5] border-[#BFDBFE]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="text-[12.5px] font-semibold text-slate-900 leading-snug mb-1">
                  {insight.label}
                </p>
                <p className="text-[11.5px] leading-relaxed text-slate-500">
                  {insight.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search + Role Filter + Stage Filter Bar */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-subtle">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, CT license, town, group, or brand (Viessmann, Navien)..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] pl-9 pr-8 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Role dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <Briefcase className="h-4 w-4 text-slate-400 hidden sm:block" />
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full sm:w-auto rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] font-medium text-slate-700 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
            >
              <option value="all">All Open Roles ({candidates.length})</option>
              {roleOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stage filter pills */}
        <div className="mt-3 pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...STAGES] as const).map((stage) => {
              const active = stageFilter === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-[#E5E7EB] hover:bg-[#F9FAFB] hover:text-slate-900'
                  }`}
                >
                  <span>{stage}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.2 text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {stageCounts[stage] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[12px] text-slate-500">
            <span className="tabular-nums">
              Showing <strong className="text-slate-900">{filteredCandidates.length}</strong> of{' '}
              {candidates.length} · Ranked by AI Match Score
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[12px] font-medium text-[#0E6BB5] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Split-View: Ranked List (Left) + Candidate Intelligence Panel (Right Sticky) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Ranked Candidate Queue */}
        <div className="lg:col-span-5 space-y-2.5">
          {filteredCandidates.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 text-center">
              <p className="text-[14px] font-semibold text-slate-900 mb-1">
                No candidates match these filters
              </p>
              <p className="text-[12.5px] text-slate-500 mb-4">
                Try clearing your search term or switching back to All Stages.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#09528D] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredCandidates.map((candidate) => {
              const isSelected = selectedCandidate?.id === candidate.id;
              const rank = rankById.get(candidate.id) ?? 1;
              const scoreTone = getScoreTone(candidate.matchScore);
              const fastCommute = candidate.commuteMinutes <= 22;

              return (
                <div
                  key={candidate.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectCandidate(candidate.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCandidate(candidate.id);
                    }
                  }}
                  className={`group relative rounded-xl border bg-white p-4 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/30 ${
                    isSelected
                      ? 'border-[#0E6BB5] ring-1 ring-[#0E6BB5]/20 shadow-card'
                      : 'border-[#E5E7EB] hover:border-slate-300 shadow-subtle'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-[#0E6BB5]"
                    />
                  )}

                  {/* Row 1: Rank + Identity + Match Score */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg text-[13px] font-bold tracking-tight border ${
                            isSelected
                              ? 'bg-[#0E6BB5] text-white border-[#0E6BB5]'
                              : 'bg-slate-50 text-slate-700 border-[#E5E7EB]'
                          }`}
                        >
                          {candidate.initials}
                        </div>
                        <span
                          className={`absolute -top-1.5 -left-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-md px-1 text-[10px] font-bold tabular-nums border ${
                            rank === 1
                              ? 'bg-[#DC1B16] text-white border-[#DC1B16]'
                              : 'bg-white text-slate-700 border-[#E5E7EB]'
                          }`}
                        >
                          #{rank}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[14px] font-semibold text-slate-900 truncate">
                            {candidate.name}
                          </h3>
                          <span className="text-[11.5px] text-slate-500 tabular-nums">
                            {candidate.yearsExp} yrs exp
                          </span>
                        </div>
                        <p className="text-[12px] text-slate-500 truncate mt-0.5">
                          {candidate.roleApplied}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`shrink-0 inline-flex flex-col items-end rounded-lg border px-2.5 py-1 ${scoreTone.badge}`}
                    >
                      <span className="text-[15px] font-bold leading-none tabular-nums">
                        {candidate.matchScore}
                        <span className="text-[10.5px] font-medium opacity-75">/100</span>
                      </span>
                      <span className="text-[9.5px] uppercase tracking-wider font-semibold mt-0.5 opacity-80">
                        AI Match
                      </span>
                    </div>
                  </div>

                  {/* Row 2: License + Commute + Source Group */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                      <ShieldCheck className="h-3 w-3 text-[#0E6BB5]" />
                      {candidate.licenseBadge}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                        fastCommute
                          ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80'
                          : 'bg-slate-50 text-slate-600 border-[#E5E7EB]'
                      }`}
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      {candidate.commuteMinutes} min · {candidate.town}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${getChannelPillStyles(
                        candidate.sourcePlatform
                      )}`}
                    >
                      {candidate.sourcePlatform} · {candidate.sourceGroup}
                    </span>
                  </div>

                  {/* Row 3: Concise Why Ranked Top */}
                  <p className="mt-2.5 text-[12px] leading-relaxed text-slate-600 line-clamp-2">
                    <span className="font-semibold text-slate-800">Why top: </span>
                    {candidate.whyTopRanked}
                  </p>

                  {/* Row 4: Stage Selector & Last Active */}
                  <div className="mt-3 pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      Active {candidate.lastActive}
                    </span>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <label
                        htmlFor={`stage-card-${candidate.id}`}
                        className="sr-only"
                      >
                        Stage for {candidate.name}
                      </label>
                      <select
                        id={`stage-card-${candidate.id}`}
                        value={candidate.stage}
                        onChange={(e) =>
                          onStageChange(
                            candidate.id,
                            e.target.value as Candidate['stage']
                          )
                        }
                        className={`rounded-md border px-2 py-1 text-[11.5px] font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/20 ${getStageStyles(
                          candidate.stage
                        )}`}
                      >
                        {STAGES.map((st) => (
                          <option
                            key={st}
                            value={st}
                            className="bg-white text-slate-900"
                          >
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Sticky Candidate Intelligence Panel */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          {selectedCandidate ? (
            (() => {
              const rank = rankById.get(selectedCandidate.id) ?? 1;
              const scoreTone = getScoreTone(selectedCandidate.matchScore);
              const riskTone = getCallbackRiskStyles(selectedCandidate.callbackRisk);
              const passedCount = selectedCandidate.screeningQA.filter(
                (q) => q.passed
              ).length;

              return (
                <article className="bg-white border border-[#E5E7EB] rounded-xl shadow-card overflow-hidden">
                  {/* Top Header Block */}
                  <div className="p-5 border-b border-[#E5E7EB]">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0E6BB5] text-white text-[15px] font-bold tracking-tight">
                          {selectedCandidate.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-[18px] font-bold tracking-tight text-slate-900">
                              {selectedCandidate.name}
                            </h2>
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                rank === 1
                                  ? 'bg-[#DC1B16] text-white'
                                  : 'bg-slate-900 text-white'
                              }`}
                            >
                              Ranked #{rank}
                            </span>
                            {selectedCandidate.epaCertified && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                EPA 608 Univ.
                              </span>
                            )}
                          </div>
                          <p className="text-[13px] font-medium text-slate-700 mt-0.5">
                            {selectedCandidate.roleApplied}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px] text-slate-500">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {selectedCandidate.town} ({selectedCandidate.commuteMinutes} min to Unity Rd)
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              {selectedCandidate.phone}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5 text-slate-400" />
                              {selectedCandidate.email}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Score & Stage Progression */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div
                          className={`inline-flex items-baseline gap-1 rounded-xl border px-3.5 py-2 ${scoreTone.badge}`}
                        >
                          <span className="text-[24px] font-bold leading-none tabular-nums">
                            {selectedCandidate.matchScore}
                          </span>
                          <span className="text-[12px] font-semibold opacity-75 tabular-nums">
                            / 100
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor="detail-stage-select"
                            className="text-[11px] font-medium text-slate-500"
                          >
                            Stage:
                          </label>
                          <select
                            id="detail-stage-select"
                            value={selectedCandidate.stage}
                            onChange={(e) =>
                              onStageChange(
                                selectedCandidate.id,
                                e.target.value as Candidate['stage']
                              )
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[12px] font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/20 ${getStageStyles(
                              selectedCandidate.stage
                            )}`}
                          >
                            {STAGES.map((st) => (
                              <option
                                key={st}
                                value={st}
                                className="bg-white text-slate-900"
                              >
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Availability Banner + 1-Click Action Buttons */}
                    <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                          <Clock className="h-3.5 w-3.5 text-[#0E6BB5]" />
                          Availability:{' '}
                          <span className="font-semibold text-slate-900">
                            {selectedCandidate.availability}
                          </span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${getChannelPillStyles(
                            selectedCandidate.sourcePlatform
                          )}`}
                        >
                          Source: {selectedCandidate.sourcePlatform} ·{' '}
                          {selectedCandidate.sourceGroup}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenThread(selectedCandidate.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#09528D] transition-colors shadow-subtle"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Open Messages Thread
                        </button>

                        <button
                          type="button"
                          onClick={() => triggerTaskAction(selectedCandidate, 'call')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1B16] px-3.5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#B81410] transition-colors shadow-subtle"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          Schedule Call Task
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            triggerTaskAction(selectedCandidate, 'sms-inbound')
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 hover:bg-[#F9FAFB] hover:border-slate-300 transition-colors"
                        >
                          <Check className="h-3.5 w-3.5 text-[#0E6BB5]" />
                          Log SMS Follow-Up
                        </button>

                        {actionFeedback && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {actionFeedback}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Body Sections */}
                  <div className="p-5 space-y-5">
                    {/* Retention, Callback Risk & License KPI Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Predicted Retention
                        </p>
                        <p className="mt-1 text-[14px] font-bold text-slate-900 tabular-nums">
                          {selectedCandidate.predictedRetention}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Fairfield County commute model
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Callback Risk
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[12px] font-semibold ${riskTone.pill}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${riskTone.dot}`}
                            />
                            {selectedCandidate.callbackRisk}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Diagnostic independence score
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Verified Credential
                        </p>
                        <p className="mt-1 text-[13px] font-bold text-slate-900 truncate">
                          {selectedCandidate.licenseBadge}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {selectedCandidate.yearsExp} yrs field experience
                        </p>
                      </div>
                    </div>

                    {/* Plain-English "Why AI Ranked Them #1" Analysis */}
                    <div className="rounded-xl border border-[#DBEAFE] bg-[#F8FBFF] p-4">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-[#0E6BB5]" />
                          <h3 className="text-[13px] font-semibold text-slate-900">
                            {rank === 1
                              ? 'Why AI Ranked Them #1'
                              : `Why AI Ranked Them #${rank}`}
                          </h3>
                        </div>
                        <span className="text-[11px] font-medium text-[#0E6BB5]">
                          Plain-English Owner Brief
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-slate-700">
                        {selectedCandidate.whyTopRanked}
                      </p>
                    </div>

                    {/* Weighted Score Breakdown Horizontal Bars */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[13px] font-semibold text-slate-900">
                          Weighted Score Breakdown
                        </h3>
                        <span className="text-[11.5px] text-slate-500 tabular-nums">
                          Composite: {selectedCandidate.matchScore}/100
                        </span>
                      </div>
                      <div className="space-y-3">
                        {selectedCandidate.scoreBreakdown.map((factor) => {
                          const tone = getScoreTone(factor.score);
                          return (
                            <div key={factor.label}>
                              <div className="flex items-baseline justify-between gap-2 mb-1">
                                <span className="text-[12.5px] font-semibold text-slate-800">
                                  {factor.label}
                                </span>
                                <span
                                  className={`text-[12.5px] font-bold tabular-nums ${tone.text}`}
                                >
                                  {factor.score}/100
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                                  style={{
                                    width: `${Math.min(100, Math.max(0, factor.score))}%`,
                                  }}
                                />
                              </div>
                              <p className="mt-1 text-[11.5px] text-slate-500">
                                {factor.detail}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Historical Fit Signals + Equipment Mastery */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E7EB]">
                      <div>
                        <h3 className="text-[13px] font-semibold text-slate-900 mb-2.5">
                          Historical Fit Signals
                        </h3>
                        <ul className="space-y-2">
                          {selectedCandidate.historicalSignals.map((signal) => (
                            <li
                              key={signal}
                              className="flex items-start gap-2 text-[12.5px] text-slate-700 leading-snug"
                            >
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{signal}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-[13px] font-semibold text-slate-900 mb-2.5 flex items-center gap-1.5">
                          <Wrench className="h-3.5 w-3.5 text-slate-500" />
                          Equipment & Brand Mastery
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedCandidate.equipmentMastery.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[12px] font-medium text-slate-800"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Full Screening Q&A Verification List */}
                    <div className="pt-3 border-t border-[#E5E7EB]">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-[13px] font-semibold text-slate-900">
                          Screening Q&amp;A Verification
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          <CheckCircle2 className="h-3 w-3" />
                          {passedCount}/{selectedCandidate.screeningQA.length} Passed
                        </span>
                      </div>

                      <div className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] bg-[#F9FAFB]/60 overflow-hidden">
                        {selectedCandidate.screeningQA.map((qa, index) => (
                          <div
                            key={qa.question}
                            className="p-3.5 bg-white hover:bg-[#F9FAFB] transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-[12px] font-medium text-slate-500 leading-snug">
                                <span className="font-mono text-[11px] font-semibold text-slate-400 mr-1.5">
                                  Q{index + 1}
                                </span>
                                {qa.question}
                              </p>
                              {qa.passed ? (
                                <span className="shrink-0 inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                                  <Check className="h-3 w-3" />
                                  Verified
                                </span>
                              ) : (
                                <span className="shrink-0 inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                                  <AlertCircle className="h-3 w-3" />
                                  Review
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-[13px] font-medium text-slate-900 leading-snug pl-5">
                              {qa.answer}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center text-[13px] text-slate-500">
              Select a candidate from the ranked queue to inspect their AI intelligence profile.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
