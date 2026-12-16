import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Phone,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { HISTORICAL_HVAC_INSIGHTS, JOB_PRESETS } from '../data/mvpData';
import { Candidate, TaskCategory } from '../types';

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

function shortenRole(role: string): string {
  if (role.includes('S-2') || role.includes('HVAC Service')) {
    return 'HVAC Tech (S-2/D-2)';
  }
  if (role.includes('Plumber') || role.includes('P-2')) {
    return 'Plumber (P-2)';
  }
  if (role.includes('Apprentice') || role.includes('Helper')) {
    return 'Apprentice';
  }
  return role;
}

function getScoreTextColor(score: number): string {
  if (score >= 95) return 'text-emerald-600';
  if (score >= 90) return 'text-[#0E6BB5]';
  return 'text-slate-700';
}

function getScoreBarColor(score: number): string {
  if (score >= 95) return 'bg-emerald-500';
  if (score >= 90) return 'bg-[#0E6BB5]';
  return 'bg-slate-400';
}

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
  const [showHistorical, setShowHistorical] = useState(false);
  const [showScreening, setShowScreening] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const sortedAll = useMemo(() => {
    return [...candidates].sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.commuteMinutes - b.commuteMinutes;
    });
  }, [candidates]);

  const roleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    JOB_PRESETS.forEach((job) => {
      seen.set(job.id, shortenRole(job.title));
    });
    candidates.forEach((c) => {
      if (!seen.has(c.jobId)) {
        seen.set(c.jobId, shortenRole(c.roleApplied));
      }
    });
    return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedAll.filter((c) => {
      if (roleFilter !== 'all' && c.jobId !== roleFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.town.toLowerCase().includes(q) ||
        c.roleApplied.toLowerCase().includes(q) ||
        c.licenseBadge.toLowerCase().includes(q) ||
        c.equipmentMastery.some((eq) => eq.toLowerCase().includes(q))
      );
    });
  }, [sortedAll, searchQuery, roleFilter]);

  const selectedCandidate = useMemo(() => {
    const direct = candidates.find((c) => c.id === selectedCandidateId);
    if (direct && (roleFilter === 'all' || direct.jobId === roleFilter)) {
      return direct;
    }
    return filteredCandidates[0] ?? sortedAll[0] ?? null;
  }, [candidates, selectedCandidateId, roleFilter, filteredCandidates, sortedAll]);

  const triggerTaskAction = (candidate: Candidate, category: TaskCategory) => {
    onAddTaskFromCandidate(candidate, category);
    const label =
      category === 'call' ? 'Call task added' : 'Text task added';
    setActionFeedback(label);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === label ? null : prev));
    }, 2200);
  };

  return (
    <div className="space-y-5">
      {/* Single-line collapsible AI Hiring Insight bar */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-4 w-4 text-[#0E6BB5] shrink-0" />
            <p className="text-[13px] text-slate-700 truncate">
              <span className="font-medium text-slate-900">AI Hiring Insight:</span>{' '}
              CT-licensed techs within 20 min of Trumbull stay 2.4x longer
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHistorical((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-slate-500 hover:text-slate-900 transition-colors shrink-0"
          >
            {showHistorical ? 'Hide historical data' : 'View historical data'}
            {showHistorical ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {showHistorical && (
          <div className="border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#F1F5F9] bg-[#FAFAFA]">
            {HISTORICAL_HVAC_INSIGHTS.map((insight) => (
              <div key={insight.label} className="px-4 py-3.5">
                <div className="text-[16px] font-semibold text-slate-900 tabular-nums">
                  {insight.metric}
                </div>
                <div className="mt-0.5 text-[12.5px] font-medium text-slate-800">
                  {insight.label}
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  {insight.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simple 1-row toolbar: Search + Role dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidates by name, town, or license..."
            className="w-full rounded-xl border border-[#EBEBEB] bg-white pl-10 pr-8 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#0E6BB5] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-[#EBEBEB] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-slate-700 focus:border-[#0E6BB5] focus:outline-none sm:w-56"
        >
          <option value="all">All Roles ({candidates.length})</option>
          {roleOptions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      </div>

      {/* Clean 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left (5 cols): Calm ranked list */}
        <div className="lg:col-span-5 bg-white border border-[#EBEBEB] rounded-xl overflow-hidden divide-y divide-[#F1F5F9]">
          {filteredCandidates.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[14px] font-medium text-slate-900">No candidates found</p>
              <p className="mt-1 text-[12.5px] text-slate-500">
                Try clearing your search or selecting All Roles.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('all');
                }}
                className="mt-4 text-[13px] font-medium text-[#0E6BB5] hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredCandidates.map((candidate) => {
              const isSelected = selectedCandidate?.id === candidate.id;
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => onSelectCandidate(candidate.id)}
                  className={`relative w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors focus:outline-none ${
                    isSelected ? 'bg-[#F8FBFF]' : 'bg-white hover:bg-[#FAFAFA]'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-0 bottom-0 w-[2.5px] bg-[#0E6BB5]"
                    />
                  )}

                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                        isSelected
                          ? 'bg-[#0E6BB5] text-white'
                          : 'bg-[#F3F4F6] text-slate-700'
                      }`}
                    >
                      {candidate.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold text-slate-900 truncate">
                          {candidate.name}
                        </span>
                        <span className="text-[12px] text-slate-400 truncate">
                          {shortenRole(candidate.roleApplied)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-slate-500 truncate tabular-nums">
                        {candidate.town} ({candidate.commuteMinutes} min) · {candidate.licenseBadge}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 text-[14px] font-semibold tabular-nums ${getScoreTextColor(
                      candidate.matchScore
                    )}`}
                  >
                    {candidate.matchScore}%
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Right (7 cols): Clean detail panel */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          {selectedCandidate ? (
            <article className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden">
              {/* Header */}
              <div className="p-6 border-b border-[#F1F5F9]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                        {selectedCandidate.name}
                      </h2>
                      <span
                        className={`text-[13px] font-semibold tabular-nums ${getScoreTextColor(
                          selectedCandidate.matchScore
                        )}`}
                      >
                        {selectedCandidate.matchScore}% match
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-slate-500 tabular-nums">
                      {selectedCandidate.town} ({selectedCandidate.commuteMinutes} min) ·{' '}
                      {selectedCandidate.phone}
                    </p>
                  </div>

                  <select
                    aria-label="Candidate stage"
                    value={selectedCandidate.stage}
                    onChange={(e) =>
                      onStageChange(
                        selectedCandidate.id,
                        e.target.value as Candidate['stage']
                      )
                    }
                    className="rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 focus:border-[#0E6BB5] focus:outline-none cursor-pointer"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3 clean action buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenThread(selectedCandidate.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#09528D] transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Message
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerTaskAction(selectedCandidate, 'call')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-[#FAFAFA] transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    Call Task
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerTaskAction(selectedCandidate, 'sms-inbound')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-[#FAFAFA] transition-colors"
                  >
                    Text Task
                  </button>

                  {actionFeedback && (
                    <span className="ml-1 inline-flex items-center gap-1 text-[12px] font-medium text-emerald-600">
                      <Check className="h-3.5 w-3.5" />
                      {actionFeedback}
                    </span>
                  )}
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6">
                {/* Why they're a top match */}
                <div>
                  <h3 className="text-[12px] font-medium uppercase tracking-wider text-slate-400">
                    Why they&apos;re a top match
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-slate-700 line-clamp-2">
                    {selectedCandidate.whyTopRanked}
                  </p>
                </div>

                {/* Score Breakdown — 4 thin progress bars */}
                <div>
                  <h3 className="text-[12px] font-medium uppercase tracking-wider text-slate-400 mb-3">
                    Score Breakdown
                  </h3>
                  <div className="space-y-3">
                    {selectedCandidate.scoreBreakdown.slice(0, 4).map((factor) => (
                      <div key={factor.label}>
                        <div className="flex items-center justify-between text-[13px] mb-1.5">
                          <span className="text-slate-700">{factor.label}</span>
                          <span className="font-medium text-slate-900 tabular-nums">
                            {factor.score}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getScoreBarColor(
                              factor.score
                            )}`}
                            style={{
                              width: `${Math.min(100, Math.max(0, factor.score))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Collapsible Screening Answers & Equipment */}
                <div className="border-t border-[#F1F5F9] pt-5">
                  <button
                    type="button"
                    onClick={() => setShowScreening((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-medium text-slate-900">
                        Screening Answers &amp; Equipment
                      </span>
                      <span className="text-[12px] font-medium text-emerald-600 tabular-nums">
                        {selectedCandidate.screeningQA.filter((q) => q.passed).length}/
                        {selectedCandidate.screeningQA.length} verified
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12px] text-slate-400 hover:text-slate-700">
                      {showScreening ? 'Hide' : 'Show'}
                      {showScreening ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>

                  {showScreening && (
                    <div className="mt-4 space-y-4">
                      <div className="space-y-3">
                        {selectedCandidate.screeningQA.map((qa) => (
                          <div
                            key={qa.question}
                            className="flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12px] text-slate-500">{qa.question}</p>
                              <p className="mt-0.5 text-[13px] font-medium text-slate-900">
                                {qa.answer}
                              </p>
                            </div>
                            {qa.passed && (
                              <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                          </div>
                        ))}
                      </div>

                      {selectedCandidate.equipmentMastery.length > 0 && (
                        <div className="pt-3 border-t border-[#F1F5F9]">
                          <p className="text-[12px] text-slate-400 mb-1.5">Equipment</p>
                          <p className="text-[13px] text-slate-700">
                            {selectedCandidate.equipmentMastery.join(' · ')}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="bg-white border border-[#EBEBEB] rounded-xl p-12 text-center text-[13.5px] text-slate-500">
              Select a candidate to view details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
