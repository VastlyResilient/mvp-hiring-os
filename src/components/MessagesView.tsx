import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Inbox,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { JOB_PRESETS, MVP_COMPANY } from '../data/mvpData';
import { ChannelType, ConversationThread } from '../types';

export interface MessagesViewProps {
  conversations: ConversationThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onCreateTaskFromThread: (thread: ConversationThread) => void;
}

interface JobFilterDef {
  id: string;
  shortLabel: string;
  fullTitle: string;
}

const JOB_FILTER_TABS: JobFilterDef[] = [
  {
    id: 'all',
    shortLabel: 'All Listings',
    fullTitle: 'All Active Job Listings',
  },
  {
    id: 'job-hvac-s2',
    shortLabel: 'Licensed HVAC Service Tech (S-2/D-2)',
    fullTitle: 'Licensed HVAC Service Technician (CT S-2 / D-2)',
  },
  {
    id: 'job-plumber-p2',
    shortLabel: 'Licensed Journeyman Plumber (P-2)',
    fullTitle: 'Licensed Journeyman Plumber (CT P-2)',
  },
  {
    id: 'job-apprentice',
    shortLabel: 'HVAC & Hydronics Helper / Apprentice',
    fullTitle: 'HVAC & Hydronics Helper / Registered Apprentice',
  },
];

function getChannelBadgeStyle(channel: ChannelType): string {
  switch (channel) {
    case 'SMS':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Facebook':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Reddit':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Indeed':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'LinkedIn':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Email':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getMatchScoreBadge(score: number): string {
  if (score >= 95) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (score >= 90) return 'bg-[#EFF6FF] text-[#0E6BB5] border-[#BFDBFE]';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export function MessagesView({
  conversations,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onCreateTaskFromThread,
}: MessagesViewProps) {
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [screeningExpanded, setScreeningExpanded] = useState(true);
  const [draftText, setDraftText] = useState('');
  const [taskAddedFeedback, setTaskAddedFeedback] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  // Compute job listing tabs (including any dynamic extra jobIds if present)
  const jobTabs = useMemo(() => {
    const knownIds = new Set(JOB_FILTER_TABS.map((t) => t.id));
    const extras: JobFilterDef[] = [];
    conversations.forEach((c) => {
      if (!knownIds.has(c.jobId)) {
        knownIds.add(c.jobId);
        extras.push({
          id: c.jobId,
          shortLabel: c.jobTitle,
          fullTitle: c.jobTitle,
        });
      }
    });
    return [...JOB_FILTER_TABS, ...extras];
  }, [conversations]);

  // Compute unread & thread counts per job listing
  const countsByJob = useMemo(() => {
    const map: Record<string, { threads: number; unread: number }> = {
      all: { threads: conversations.length, unread: 0 },
    };
    conversations.forEach((c) => {
      map.all.unread += c.unreadCount;
      if (!map[c.jobId]) {
        map[c.jobId] = { threads: 0, unread: 0 };
      }
      map[c.jobId].threads += 1;
      map[c.jobId].unread += c.unreadCount;
    });
    return map;
  }, [conversations]);

  // Filtered conversations by job tab + search
  const visibleThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((thread) => {
      if (selectedJobFilter !== 'all' && thread.jobId !== selectedJobFilter) {
        return false;
      }
      if (!q) return true;
      return (
        thread.candidateName.toLowerCase().includes(q) ||
        thread.candidateTown.toLowerCase().includes(q) ||
        thread.sourceGroup.toLowerCase().includes(q) ||
        thread.primaryChannel.toLowerCase().includes(q) ||
        thread.jobTitle.toLowerCase().includes(q) ||
        thread.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, selectedJobFilter, searchQuery]);

  // Group visible threads strictly by job listing preserving canonical order
  const groupedThreads = useMemo(() => {
    const order = jobTabs.filter((t) => t.id !== 'all');
    const groups: {
      jobId: string;
      label: string;
      fullTitle: string;
      unreadCount: number;
      threads: ConversationThread[];
    }[] = [];

    order.forEach((tab) => {
      const matching = visibleThreads.filter((t) => t.jobId === tab.id);
      if (matching.length > 0) {
        groups.push({
          jobId: tab.id,
          label: tab.shortLabel,
          fullTitle: tab.fullTitle,
          unreadCount: matching.reduce((sum, t) => sum + t.unreadCount, 0),
          threads: matching,
        });
      }
    });

    return groups;
  }, [visibleThreads, jobTabs]);

  // Active thread resolution
  const activeThread = useMemo(() => {
    const direct = conversations.find((t) => t.id === activeThreadId);
    if (direct && (selectedJobFilter === 'all' || direct.jobId === selectedJobFilter)) {
      return direct;
    }
    return visibleThreads[0] ?? direct ?? conversations[0] ?? null;
  }, [conversations, activeThreadId, selectedJobFilter, visibleThreads]);

  // Build exact screening Q&A items for the active thread's job listing
  const screeningItems = useMemo(() => {
    if (!activeThread) return [];
    const preset = JOB_PRESETS.find((j) => j.id === activeThread.jobId);
    if (!preset) {
      return activeThread.screeningQA.map((qa, idx) => ({
        id: `qa-${idx}`,
        question: qa.question,
        answer: qa.answer,
        verified: qa.verified,
        weight: undefined as string | undefined,
        required: true,
      }));
    }

    const items: {
      id: string;
      question: string;
      answer: string;
      verified: boolean;
      weight?: string;
      required: boolean;
    }[] = preset.screeningQuestions.map((sq, idx) => {
      const matched = activeThread.screeningQA[idx];
      return {
        id: sq.id,
        question: sq.question,
        answer: matched ? matched.answer : 'Pending candidate response',
        verified: matched ? matched.verified : false,
        weight: sq.weight,
        required: sq.required,
      };
    });

    if (activeThread.screeningQA.length > preset.screeningQuestions.length) {
      activeThread.screeningQA
        .slice(preset.screeningQuestions.length)
        .forEach((extra, idx) => {
          items.push({
            id: `extra-${idx}`,
            question: extra.question,
            answer: extra.answer,
            verified: extra.verified,
            weight: undefined,
            required: false,
          });
        });
    }

    return items;
  }, [activeThread]);

  // Scroll message stream to bottom on thread switch or new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.id, activeThread?.messages.length]);

  // Reset draft text when switching threads
  useEffect(() => {
    setDraftText('');
  }, [activeThread?.id]);

  const handleSend = () => {
    if (!activeThread) return;
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onSendMessage(activeThread.id, trimmed);
    setDraftText('');
    composerRef.current?.focus();
  };

  const handleQuickSendSuggested = (replyText: string) => {
    if (!activeThread) return;
    onSendMessage(activeThread.id, replyText);
    setDraftText('');
  };

  const handlePopulateSuggested = (replyText: string) => {
    setDraftText(replyText);
    composerRef.current?.focus();
  };

  const handleCreateTask = (thread: ConversationThread) => {
    onCreateTaskFromThread(thread);
    const label = `To-Do added for ${thread.candidateName}`;
    setTaskAddedFeedback(label);
    window.setTimeout(() => {
      setTaskAddedFeedback((prev) => (prev === label ? null : prev));
    }, 2600);
  };

  const handleSelectJobTab = (jobId: string) => {
    setSelectedJobFilter(jobId);
    if (jobId !== 'all') {
      const firstInJob = conversations.find((c) => c.jobId === jobId);
      if (firstInJob && activeThread?.jobId !== jobId) {
        onSelectThread(firstInJob.id);
      }
    }
  };

  const verifiedCount = screeningItems.filter((item) => item.verified).length;

  return (
    <div className="space-y-4">
      {/* Top Job-Listing Filter Bar */}
      <section
        aria-label="Filter inbox by job listing"
        className="bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-subtle"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {jobTabs.map((tab) => {
              const stats = countsByJob[tab.id] ?? { threads: 0, unread: 0 };
              const active = selectedJobFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectJobTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium border transition-all ${
                    active
                      ? 'bg-[#0E6BB5] text-white border-[#0E6BB5] shadow-subtle'
                      : 'bg-white text-slate-700 border-[#E5E7EB] hover:bg-[#F9FAFB] hover:border-slate-300'
                  }`}
                >
                  {tab.id === 'all' ? (
                    <Inbox className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate max-w-[230px]">{tab.shortLabel}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {stats.threads}
                  </span>
                  {stats.unread > 0 && (
                    <span
                      title={`${stats.unread} unread`}
                      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums leading-none ${
                        active
                          ? 'bg-white text-[#DC1B16]'
                          : 'bg-[#DC1B16] text-white'
                      }`}
                    >
                      {stats.unread} new
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact Search */}
          <div className="relative w-full xl:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate, group, channel..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] pl-8 pr-7 py-1.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear inbox search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Split Inbox Shell */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* Left Grouped Thread List */}
        <aside className="lg:col-span-4 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col max-h-[760px]">
          <div className="px-4 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-slate-500">
                Grouped by Job Listing
              </span>
            </div>
            <span className="text-[11.5px] font-medium text-slate-500 tabular-nums">
              {visibleThreads.length} {visibleThreads.length === 1 ? 'thread' : 'threads'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
            {groupedThreads.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                <p className="text-[13px] font-semibold text-slate-800">
                  No matching conversations
                </p>
                <p className="text-[12px] text-slate-500 mt-1">
                  Switch job listings or clear your search filter.
                </p>
              </div>
            ) : (
              groupedThreads.map((group) => (
                <div key={group.jobId}>
                  {/* Job Listing Group Header */}
                  <div className="sticky top-0 z-10 bg-[#F9FAFB] border-b border-[#E5E7EB] px-4 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Briefcase className="h-3.5 w-3.5 text-[#0E6BB5] shrink-0" />
                      <span className="text-[11.5px] font-semibold text-slate-800 truncate">
                        {group.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {group.unreadCount > 0 && (
                        <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-1.5 py-0.5 text-[10px] font-bold text-[#0E6BB5] tabular-nums leading-none">
                          {group.unreadCount} unread
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                        {group.threads.length}
                      </span>
                    </div>
                  </div>

                  {/* Threads under this job listing */}
                  <div className="divide-y divide-[#E5E7EB]">
                    {group.threads.map((thread) => {
                      const isActive = activeThread?.id === thread.id;
                      const isUnread = thread.unreadCount > 0;

                      return (
                        <button
                          key={thread.id}
                          type="button"
                          onClick={() => onSelectThread(thread.id)}
                          className={`relative w-full text-left px-4 py-3.5 transition-colors focus:outline-none ${
                            isActive
                              ? 'bg-[#F8FBFF]'
                              : 'bg-white hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#0E6BB5]"
                            />
                          )}

                          <div className="flex items-start gap-3">
                            {/* Avatar + Unread Blue Dot */}
                            <div className="relative shrink-0 mt-0.5">
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-lg text-[12px] font-bold border ${
                                  isActive
                                    ? 'bg-[#0E6BB5] text-white border-[#0E6BB5]'
                                    : 'bg-slate-50 text-slate-700 border-[#E5E7EB]'
                                }`}
                              >
                                {thread.candidateInitials}
                              </div>
                              {isUnread && (
                                <span
                                  aria-label={`${thread.unreadCount} unread messages`}
                                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#0E6BB5] ring-2 ring-white"
                                />
                              )}
                            </div>

                            {/* Thread Meta + Preview */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`text-[13.5px] truncate ${
                                      isUnread
                                        ? 'font-bold text-slate-900'
                                        : 'font-semibold text-slate-800'
                                    }`}
                                  >
                                    {thread.candidateName}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums leading-none ${getMatchScoreBadge(
                                      thread.matchScore
                                    )}`}
                                  >
                                    {thread.matchScore}/100
                                  </span>
                                </div>
                                <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                                  {thread.lastTimestamp}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${getChannelBadgeStyle(
                                    thread.primaryChannel
                                  )}`}
                                >
                                  {thread.primaryChannel}
                                </span>
                                <span className="text-[11px] text-slate-500 truncate">
                                  {thread.sourceGroup}
                                </span>
                              </div>

                              <p
                                className={`mt-1.5 text-[12px] leading-snug line-clamp-2 ${
                                  isUnread
                                    ? 'text-slate-800 font-medium'
                                    : 'text-slate-500'
                                }`}
                              >
                                {thread.lastMessagePreview}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 xl:col-span-8 flex flex-col max-h-[760px] bg-white">
          {activeThread ? (
            <>
              {/* Conversation Header */}
              <header className="px-5 py-3.5 border-b border-[#E5E7EB] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0E6BB5] text-white text-[13px] font-bold">
                    {activeThread.candidateInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15px] font-bold text-slate-900">
                        {activeThread.candidateName}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums ${getMatchScoreBadge(
                          activeThread.matchScore
                        )}`}
                      >
                        {activeThread.matchScore}/100 Match
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getChannelBadgeStyle(
                          activeThread.primaryChannel
                        )}`}
                      >
                        {activeThread.primaryChannel} · {activeThread.sourceGroup}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-slate-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {activeThread.candidateTown}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{activeThread.jobTitle}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {taskAddedFeedback && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Added
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCreateTask(activeThread)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1B16] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#B81410] transition-colors shadow-subtle"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add To-Do Call/Text
                  </button>
                </div>
              </header>

              {/* Pinned Collapsible Exact Screening Questions Panel */}
              <div className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                <button
                  type="button"
                  onClick={() => setScreeningExpanded((prev) => !prev)}
                  className="w-full px-5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ClipboardCheck className="h-4 w-4 text-[#0E6BB5] shrink-0" />
                    <span className="text-[12.5px] font-semibold text-slate-900 truncate">
                      Exact Screening Questions for {activeThread.jobTitle}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 tabular-nums">
                      <CheckCircle2 className="h-3 w-3" />
                      {verifiedCount}/{screeningItems.length} Verified
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 shrink-0">
                    {screeningExpanded ? 'Collapse' : 'Expand'}
                    {screeningExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {screeningExpanded && (
                  <div className="px-5 pb-3.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {screeningItems.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[11px] font-medium text-slate-500 leading-snug">
                              <span className="font-mono font-semibold text-slate-400 mr-1">
                                Q{idx + 1}
                              </span>
                              {item.question}
                            </p>
                            {item.verified && (
                              <span
                                title="Verified candidate answer"
                                className="shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200"
                              >
                                <Check className="h-3 w-3 stroke-[2.5]" />
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <p className="text-[12.5px] font-semibold text-slate-900 leading-snug">
                              {item.answer}
                            </p>
                            {item.weight && (
                              <span className="shrink-0 text-[10px] font-medium text-slate-400 tabular-nums">
                                {item.weight.replace(' Match Weight', '')}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Crisp Chat Message Stream */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 bg-[#F9FAFB]/60">
                {activeThread.messages.map((msg) => {
                  const isMatt = msg.sender === 'matt';
                  const isAi = msg.sender === 'ai-auto';

                  if (isMatt) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[11px] font-semibold text-slate-700">
                            {MVP_COMPANY.owner}
                          </span>
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getChannelBadgeStyle(
                              msg.channel
                            )}`}
                          >
                            {msg.channel}
                          </span>
                          <span className="text-[10.5px] text-slate-400 tabular-nums">
                            {msg.timestamp}
                          </span>
                        </div>
                        <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#0E6BB5] px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-subtle">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  if (isAi) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E6BB5]">
                            <Bot className="h-3.5 w-3.5" />
                            AI Auto-Qualifier
                          </span>
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getChannelBadgeStyle(
                              msg.channel
                            )}`}
                          >
                            {msg.channel}
                          </span>
                          <span className="text-[10.5px] text-slate-400 tabular-nums">
                            {msg.timestamp}
                          </span>
                        </div>
                        <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-2.5 text-[12.5px] leading-relaxed text-slate-800">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  // Candidate message
                  return (
                    <div key={msg.id} className="flex flex-col items-start">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-semibold text-slate-800">
                          {activeThread.candidateName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] font-semibold ${getChannelBadgeStyle(
                            msg.channel
                          )}`}
                        >
                          {msg.channel}
                        </span>
                        <span className="text-[10.5px] text-slate-400 tabular-nums">
                          {msg.timestamp}
                        </span>
                      </div>
                      <div className="max-w-[82%] rounded-2xl rounded-tl-sm bg-white border border-[#E5E7EB] px-4 py-2.5 text-[13px] leading-relaxed text-slate-800 shadow-subtle">
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* 1-Click AI Smart Reply Chips + Interactive Composer */}
              <div className="border-t border-[#E5E7EB] bg-white px-5 py-3.5 space-y-3">
                {activeThread.suggestedReplies.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0E6BB5]">
                        <Sparkles className="h-3.5 w-3.5" />
                        AI Smart Replies · Matt&apos;s Voice
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Click to draft or send in 1 click
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {activeThread.suggestedReplies.map((reply) => (
                        <div
                          key={reply}
                          className="group flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#0E6BB5]/50 hover:bg-[#F8FBFF] transition-colors px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => handlePopulateSuggested(reply)}
                            className="flex-1 text-left text-[12px] text-slate-700 group-hover:text-slate-900 leading-snug"
                          >
                            &ldquo;{reply}&rdquo;
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickSendSuggested(reply)}
                            title="Send this reply immediately"
                            className="shrink-0 inline-flex items-center gap-1 rounded-md bg-white border border-[#E5E7EB] group-hover:border-[#0E6BB5] group-hover:bg-[#0E6BB5] group-hover:text-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors"
                          >
                            <Send className="h-3 w-3" />
                            Send
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Composer Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] focus-within:bg-white focus-within:border-[#0E6BB5] focus-within:ring-2 focus-within:ring-[#0E6BB5]/15 transition-all p-2.5"
                >
                  <textarea
                    ref={composerRef}
                    rows={2}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Reply to ${activeThread.candidateName} as Matt via ${activeThread.primaryChannel}...`}
                    className="w-full resize-none bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none leading-relaxed"
                  />
                  <div className="mt-2 pt-2 border-t border-[#E5E7EB]/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getChannelBadgeStyle(
                          activeThread.primaryChannel
                        )}`}
                      >
                        Via {activeThread.primaryChannel}
                      </span>
                      <span className="hidden sm:inline">
                        From {MVP_COMPANY.owner} · {MVP_COMPANY.phone}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={!draftText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#09528D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send Reply
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <MessageSquare className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-[14px] font-semibold text-slate-800">
                Select a conversation to view screening Q&amp;A and reply
              </p>
              <p className="text-[12.5px] text-slate-500 mt-1">
                Every SMS, Facebook, Reddit, Indeed, and Email thread is organized by job listing.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
