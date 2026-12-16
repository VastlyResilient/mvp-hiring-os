import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { HISTORICAL_HVAC_INSIGHTS, JOB_PRESETS } from '../data/mvpData';
import { Candidate, TaskCategory } from '../types';
import { getCandidateAvatar, getNameInitials } from '../utils/avatars';
import { PlatformIcon, normalizePlatform } from './PlatformIcon';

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

function getRolePillTag(role: string): string {
  if (role.includes('S-2') || role.includes('HVAC Service')) {
    return 'HVAC Tech';
  }
  if (role.includes('Plumber') || role.includes('P-2')) {
    return 'Plumber';
  }
  if (role.includes('Apprentice') || role.includes('Helper')) {
    return 'Apprentice';
  }
  return role.split('(')[0].trim();
}

function shortenLicense(licenseBadge: string): string {
  return licenseBadge.split('·')[0].trim();
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 95) return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
  if (score >= 90) return 'bg-emerald-50/70 text-emerald-700 border-emerald-200/50';
  return 'bg-[#F6F6F6] text-[#111111] border-[#EFEFEF]';
}

function getEmeraldBarColor(score: number): string {
  if (score >= 95) return 'bg-gradient-to-r from-emerald-500 to-emerald-400';
  if (score >= 88) return 'bg-emerald-500';
  return 'bg-emerald-400/90';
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
  const [dcpExpandedId, setDcpExpandedId] = useState<string | null>(null);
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
    const label = category === 'call' ? 'Call task added' : 'Follow-up task added';
    setActionFeedback(label);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === label ? null : prev));
    }, 2200);
  };

  const selectedAvatar = selectedCandidate
    ? getCandidateAvatar(selectedCandidate.id) || getCandidateAvatar(selectedCandidate.name)
    : null;
  const selectedPlatform = selectedCandidate
    ? normalizePlatform(selectedCandidate.sourcePlatform)
    : 'Facebook';
  const isDcpExpanded =
    selectedCandidate !== null && dcpExpandedId === selectedCandidate.id;

  return (
    <div className="space-y-5">
      {/* Bento Local Hiring Insight Strip */}
      <div className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-2">
        <div className="rounded-[18px] bg-[#F6F6F6] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm border border-[#EFEFEF] text-[#0E6BB5]">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="text-[13.5px] text-[#6F767E] truncate">
              <span className="font-semibold text-[#111111]">Local Hiring Data:</span>{' '}
              CT-licensed techs within 20 min of Trumbull stay 2.4x longer
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHistorical((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#EFEFEF] px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111] hover:bg-[#FAFAFA] shadow-sm transition-colors shrink-0"
          >
            {showHistorical ? 'Hide historical data' : 'View historical data'}
            {showHistorical ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#6F767E]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#6F767E]" />
            )}
          </button>
        </div>

        {showHistorical && (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-1">
            {HISTORICAL_HVAC_INSIGHTS.map((insight, idx) => (
              <div
                key={insight.label}
                className={`rounded-[16px] p-4 transition-colors ${
                  idx === 0
                    ? 'bg-white border border-[#EFEFEF] shadow-[0_4px_14px_rgba(15,23,42,0.04)]'
                    : 'bg-[#F6F6F6]'
                }`}
              >
                <div className="text-[19px] font-semibold text-[#111111] tracking-tight tabular-nums">
                  {insight.metric}
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#111111]">
                  {insight.label}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#6F767E]">
                  {insight.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clean Pill Toolbar: Search Pill + Role Pill Dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F767E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidates by name, town, or license..."
            className="w-full rounded-full border border-[#EFEFEF] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] pl-11 pr-10 py-2.5 text-[13.5px] text-[#111111] placeholder:text-[#9A9FA5] focus:border-[#1A1D1F]/30 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-[#F6F6F6] text-[#6F767E] hover:text-[#111111]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="relative sm:w-60 shrink-0">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full appearance-none rounded-full border border-[#EFEFEF] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] pl-4 pr-10 py-2.5 text-[13.5px] font-medium text-[#111111] focus:border-[#1A1D1F]/30 focus:outline-none cursor-pointer transition-colors"
          >
            <option value="all">All Roles ({candidates.length})</option>
            {roleOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6F767E]" />
        </div>
      </div>

      {/* Bento 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (5 cols): Pure-White Bento Ranked Candidate List */}
        <div className="lg:col-span-5 bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-2.5">
          {filteredCandidates.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[14.5px] font-semibold text-[#111111]">No candidates found</p>
              <p className="mt-1 text-[13px] text-[#6F767E]">
                Try clearing your search or selecting All Roles.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('all');
                }}
                className="mt-4 inline-flex items-center rounded-full bg-[#1A1D1F] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#111315] transition-colors"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredCandidates.map((candidate) => {
                const isSelected = selectedCandidate?.id === candidate.id;
                const platform = normalizePlatform(candidate.sourcePlatform);
                const avatarSrc =
                  getCandidateAvatar(candidate.id) || getCandidateAvatar(candidate.name);

                return (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => onSelectCandidate(candidate.id)}
                    className={`w-full text-left px-3.5 py-3.5 rounded-[18px] flex items-center justify-between gap-3 transition-colors focus:outline-none ${
                      isSelected ? 'bg-[#F6F6F6]' : 'bg-white hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Circular Photorealistic Portrait + Crisp White-Ringed Platform Badge */}
                      <div className="relative shrink-0">
                        {avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={candidate.name}
                            className="h-11 w-11 rounded-full object-cover object-top ring-2 ring-white shadow-sm"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F6F6F6] ring-2 ring-white shadow-sm text-[13px] font-semibold text-[#111111]">
                            {getNameInitials(candidate.name)}
                          </div>
                        )}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center bg-white ring-2 ring-white shadow-[0_2px_6px_rgba(15,23,42,0.14)] ${
                            platform === 'Reddit' ? 'rounded-full' : 'rounded-[5px]'
                          }`}
                        >
                          <PlatformIcon channel={platform} size={17} />
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        {/* Line 1: Name + Clean Role Pill */}
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[14px] font-semibold text-[#111111] truncate">
                            {candidate.name}
                          </span>
                          <span
                            className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-[#6F767E] ${
                              isSelected
                                ? 'bg-white'
                                : 'bg-[#F6F6F6]'
                            }`}
                          >
                            {getRolePillTag(candidate.roleApplied)}
                          </span>
                        </div>

                        {/* Line 2: Clean Town · Commute · Short CT License (zero ugly cutoffs) */}
                        <p className="mt-1 text-[12px] text-[#6F767E] truncate tabular-nums">
                          {candidate.town} · {candidate.commuteMinutes} min ·{' '}
                          {shortenLicense(candidate.licenseBadge)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-semibold tabular-nums ${getScoreBadgeClasses(
                        candidate.matchScore
                      )}`}
                    >
                      {candidate.matchScore}%
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right (7 cols): Pure-White Bento Detail Card */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          {selectedCandidate ? (
            <article className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
              {/* Header */}
              <div className="p-6 sm:p-7 border-b border-[#F3F4F6]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="relative shrink-0 mt-0.5">
                      {selectedAvatar ? (
                        <img
                          src={selectedAvatar}
                          alt={selectedCandidate.name}
                          className="h-14 w-14 rounded-full object-cover object-top ring-2 ring-white shadow-sm"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F6F6F6] ring-2 ring-white shadow-sm text-[15px] font-semibold text-[#111111]">
                          {getNameInitials(selectedCandidate.name)}
                        </div>
                      )}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center bg-white ring-2 ring-white shadow-[0_2px_6px_rgba(15,23,42,0.16)] ${
                          selectedPlatform === 'Reddit' ? 'rounded-full' : 'rounded-[6px]'
                        }`}
                      >
                        <PlatformIcon channel={selectedPlatform} size={19} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-[20px] font-semibold tracking-tight text-[#111111]">
                          {selectedCandidate.name}
                        </h2>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold tabular-nums ${getScoreBadgeClasses(
                            selectedCandidate.matchScore
                          )}`}
                        >
                          {selectedCandidate.matchScore}% fit score
                        </span>
                      </div>

                      <p className="mt-1 text-[13px] text-[#6F767E] tabular-nums">
                        {selectedCandidate.town} ({selectedCandidate.commuteMinutes} min) ·{' '}
                        {selectedCandidate.phone}
                      </p>

                      {/* Full CT License Number + Clickable CT DCP Verified Badge */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-[12.5px] font-medium text-[#111111] tabular-nums">
                          {selectedCandidate.licenseBadge}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDcpExpandedId((prev) =>
                              prev === selectedCandidate.id ? null : selectedCandidate.id
                            )
                          }
                          aria-expanded={isDcpExpanded}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold transition-colors ${
                            isDcpExpanded
                              ? 'border-emerald-300 bg-emerald-100/80 text-emerald-800'
                              : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                          }`}
                        >
                          <span>CT DCP Verified ✓</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="relative shrink-0">
                    <select
                      aria-label="Candidate stage"
                      value={selectedCandidate.stage}
                      onChange={(e) =>
                        onStageChange(
                          selectedCandidate.id,
                          e.target.value as Candidate['stage']
                        )
                      }
                      className="appearance-none rounded-full border border-[#EFEFEF] bg-[#F6F6F6] pl-4 pr-9 py-2 text-[12.5px] font-semibold text-[#111111] hover:bg-[#EFEFEF]/80 focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none cursor-pointer transition-colors"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6F767E]" />
                  </div>
                </div>

                {/* Crisp 1-Strip CT DCP Verification Box */}
                {isDcpExpanded && (
                  <div className="mt-4 rounded-[14px] border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0 text-[12.5px] font-medium text-emerald-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="truncate">
                        Connecticut eLicense · Active · Verified for Trumbull 06611 ·{' '}
                        {selectedCandidate.epaCertified
                          ? 'EPA 608 Confirmed'
                          : 'CT DCP Standing Confirmed'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDcpExpandedId(null)}
                      aria-label="Close license verification"
                      className="text-emerald-700/70 hover:text-emerald-900 shrink-0 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Charcoal Pill Primary Message CTA + Soft Pill Secondary Actions */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenThread(selectedCandidate.id)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#111315] shadow-sm transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Message
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerTaskAction(selectedCandidate, 'call')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2.5 text-[13px] font-medium text-[#111111] hover:bg-[#ECEEEF] transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#6F767E]" />
                    Call Task
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerTaskAction(selectedCandidate, 'message-inbound')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2.5 text-[13px] font-medium text-[#111111] hover:bg-[#ECEEEF] transition-colors"
                  >
                    Follow-Up Task
                  </button>

                  {actionFeedback && (
                    <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-medium text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      {actionFeedback}
                    </span>
                  )}
                </div>
              </div>

              {/* Body */}
              <div className="p-6 sm:p-7 space-y-6">
                {/* Soft #F6F6F6 Nested Insight Callout */}
                <div className="rounded-[20px] bg-[#F6F6F6] p-5">
                  <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6F767E]">
                    Key highlights for your review
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#111111]">
                    {selectedCandidate.whyTopRanked}
                  </p>
                </div>

                {/* Score Breakdown — Smooth Emerald Progress Bars */}
                <div>
                  <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6F767E] mb-4">
                    Score Breakdown
                  </h3>
                  <div className="space-y-4">
                    {selectedCandidate.scoreBreakdown.slice(0, 4).map((factor) => (
                      <div key={factor.label}>
                        <div className="flex items-center justify-between text-[13.5px] mb-2">
                          <span className="font-medium text-[#111111]">{factor.label}</span>
                          <span className="font-semibold text-emerald-600 tabular-nums">
                            {factor.score}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ease-out ${getEmeraldBarColor(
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
                <div className="border-t border-[#F3F4F6] pt-5">
                  <button
                    type="button"
                    onClick={() => setShowScreening((prev) => !prev)}
                    className="w-full flex items-center justify-between text-left group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[14px] font-semibold text-[#111111]">
                        Screening Answers &amp; Equipment
                      </span>
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-700 tabular-nums">
                        {selectedCandidate.screeningQA.filter((q) => q.passed).length}/
                        {selectedCandidate.screeningQA.length} verified
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F6F6] px-3 py-1 text-[12px] font-medium text-[#6F767E] group-hover:text-[#111111] transition-colors">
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
                      <div className="grid grid-cols-1 gap-2.5">
                        {selectedCandidate.screeningQA.map((qa) => (
                          <div
                            key={qa.question}
                            className="rounded-[16px] bg-[#F6F6F6] px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12px] text-[#6F767E]">{qa.question}</p>
                              <p className="mt-0.5 text-[13.5px] font-medium text-[#111111]">
                                {qa.answer}
                              </p>
                            </div>
                            {qa.passed && (
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 mt-0.5">
                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {selectedCandidate.equipmentMastery.length > 0 && (
                        <div className="pt-1">
                          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6F767E] mb-2.5">
                            Equipment Mastery
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {selectedCandidate.equipmentMastery.map((item) => (
                              <span
                                key={item}
                                className="inline-flex items-center rounded-full border border-[#EFEFEF] bg-[#FAFAFA] px-3 py-1 text-[12.5px] font-medium text-[#111111]"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-12 text-center text-[14px] text-[#6F767E]">
              Select a candidate to view details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
