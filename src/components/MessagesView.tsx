import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Inbox,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { JOB_PRESETS } from '../data/mvpData';
import { ConversationThread } from '../types';
import {
  MessagePlatform,
  PLATFORM_META,
  PlatformIcon,
  normalizePlatform,
} from './PlatformIcon';

export interface MessagesViewProps {
  conversations: ConversationThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onCreateTaskFromThread: (thread: ConversationThread) => void;
}

interface JobOption {
  id: string;
  label: string;
  shortTag: string;
  screeningLabel: string;
}

const BASE_JOB_OPTIONS: JobOption[] = [
  {
    id: 'all',
    label: 'All Jobs',
    shortTag: 'All',
    screeningLabel: 'This Role',
  },
  {
    id: 'job-hvac-s2',
    label: 'HVAC Tech (S-2/D-2)',
    shortTag: 'HVAC Tech',
    screeningLabel: 'HVAC Service Tech',
  },
  {
    id: 'job-plumber-p2',
    label: 'Plumber (P-2)',
    shortTag: 'Plumber',
    screeningLabel: 'Journeyman Plumber',
  },
  {
    id: 'job-apprentice',
    label: 'Apprentice',
    shortTag: 'Apprentice',
    screeningLabel: 'Apprentice',
  },
];

const CORE_PLATFORMS: MessagePlatform[] = [
  'Facebook',
  'Reddit',
  'Indeed',
  'LinkedIn',
];

function formatShortTime(ts: string): string {
  return ts.replace(/\s*ago$/i, '').trim();
}

function getRoleTag(jobId: string, jobTitle: string): string {
  const found = BASE_JOB_OPTIONS.find((j) => j.id === jobId);
  if (found) return found.shortTag;
  return jobTitle.split('(')[0].trim();
}

function getScreeningRoleLabel(jobId: string, jobTitle: string): string {
  const found = BASE_JOB_OPTIONS.find((j) => j.id === jobId);
  if (found) return found.screeningLabel;
  return jobTitle.split('(')[0].trim();
}

export function MessagesView({
  conversations,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onCreateTaskFromThread,
}: MessagesViewProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | MessagePlatform>('all');
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('all');
  const [screeningOpen, setScreeningOpen] = useState(true);
  const [draftText, setDraftText] = useState('');
  const [taskAdded, setTaskAdded] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const jobOptions = useMemo(() => {
    const known = new Set(BASE_JOB_OPTIONS.map((j) => j.id));
    const extras: JobOption[] = [];
    conversations.forEach((c) => {
      if (!known.has(c.jobId)) {
        known.add(c.jobId);
        extras.push({
          id: c.jobId,
          label: c.jobTitle,
          shortTag: c.jobTitle.split('(')[0].trim(),
          screeningLabel: c.jobTitle.split('(')[0].trim(),
        });
      }
    });
    return [...BASE_JOB_OPTIONS, ...extras];
  }, [conversations]);

  const platformList = useMemo<MessagePlatform[]>(() => {
    const hasEmail = conversations.some(
      (c) => normalizePlatform(c.primaryChannel) === 'Email'
    );
    return hasEmail ? [...CORE_PLATFORMS, 'Email'] : CORE_PLATFORMS;
  }, [conversations]);

  const jobFilteredThreads = useMemo(() => {
    if (selectedJobFilter === 'all') return conversations;
    return conversations.filter((t) => t.jobId === selectedJobFilter);
  }, [conversations, selectedJobFilter]);

  const countsByPlatform = useMemo(() => {
    const counts: Record<string, number> = { all: jobFilteredThreads.length };
    platformList.forEach((p) => {
      counts[p] = 0;
    });
    jobFilteredThreads.forEach((t) => {
      const p = normalizePlatform(t.primaryChannel);
      counts[p] = (counts[p] ?? 0) + 1;
    });
    return counts;
  }, [jobFilteredThreads, platformList]);

  const visibleThreads = useMemo(() => {
    if (selectedPlatform === 'all') return jobFilteredThreads;
    return jobFilteredThreads.filter(
      (t) => normalizePlatform(t.primaryChannel) === selectedPlatform
    );
  }, [jobFilteredThreads, selectedPlatform]);

  const activeThread = useMemo(() => {
    const direct = visibleThreads.find((t) => t.id === activeThreadId);
    if (direct) return direct;
    return visibleThreads[0] ?? null;
  }, [visibleThreads, activeThreadId]);

  const activePlatform = activeThread
    ? normalizePlatform(activeThread.primaryChannel)
    : 'Facebook';

  const screeningItems = useMemo(() => {
    if (!activeThread) return [];
    const preset = JOB_PRESETS.find((j) => j.id === activeThread.jobId);
    if (!preset) {
      return activeThread.screeningQA.map((qa, idx) => ({
        id: `qa-${idx}`,
        question: qa.question,
        answer: qa.answer,
        verified: qa.verified,
      }));
    }

    return preset.screeningQuestions.map((sq, idx) => {
      const matched = activeThread.screeningQA[idx];
      return {
        id: sq.id,
        question: matched ? matched.question : sq.question,
        answer: matched ? matched.answer : 'Pending response',
        verified: matched ? matched.verified : false,
      };
    });
  }, [activeThread]);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [activeThread?.id, activeThread?.messages.length]);

  useEffect(() => {
    setDraftText('');
  }, [activeThread?.id]);

  const handleSelectPlatform = (platform: 'all' | MessagePlatform) => {
    setSelectedPlatform(platform);
    const nextList =
      platform === 'all'
        ? jobFilteredThreads
        : jobFilteredThreads.filter(
            (t) => normalizePlatform(t.primaryChannel) === platform
          );
    if (nextList.length > 0 && !nextList.some((t) => t.id === activeThreadId)) {
      onSelectThread(nextList[0].id);
    }
  };

  const handleSelectJob = (jobId: string) => {
    setSelectedJobFilter(jobId);
    const byJob =
      jobId === 'all'
        ? conversations
        : conversations.filter((t) => t.jobId === jobId);
    const nextList =
      selectedPlatform === 'all'
        ? byJob
        : byJob.filter(
            (t) => normalizePlatform(t.primaryChannel) === selectedPlatform
          );
    if (nextList.length > 0 && !nextList.some((t) => t.id === activeThreadId)) {
      onSelectThread(nextList[0].id);
    }
  };

  const handleResetFilters = () => {
    setSelectedPlatform('all');
    setSelectedJobFilter('all');
    if (conversations[0]) {
      onSelectThread(conversations[0].id);
    }
  };

  const handleSend = () => {
    if (!activeThread) return;
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onSendMessage(activeThread.id, trimmed);
    setDraftText('');
    inputRef.current?.focus();
  };

  const handleUseSuggestedReply = () => {
    if (!activeThread || activeThread.suggestedReplies.length === 0) return;
    setDraftText(activeThread.suggestedReplies[0]);
    inputRef.current?.focus();
  };

  const handleAddTask = (thread: ConversationThread) => {
    onCreateTaskFromThread(thread);
    setTaskAdded(true);
    window.setTimeout(() => setTaskAdded(false), 2000);
  };

  const verifiedCount = screeningItems.filter((i) => i.verified).length;

  return (
    <div className="space-y-4">
      {/* Top Category Bar: Actual App Icons on Left + Clean Job Role Dropdown on Right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter messages by platform"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedPlatform === 'all'}
            onClick={() => handleSelectPlatform('all')}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] transition-all ${
              selectedPlatform === 'all'
                ? 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5] font-semibold shadow-xs'
                : 'border-[#EBEBEB] bg-white text-slate-700 hover:bg-slate-50 font-medium'
            }`}
          >
            <Inbox className="h-4 w-4 shrink-0" />
            <span>All</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                selectedPlatform === 'all'
                  ? 'bg-[#0E6BB5]/15 text-[#0E6BB5]'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {countsByPlatform.all ?? 0}
            </span>
          </button>

          {platformList.map((platform) => {
            const active = selectedPlatform === platform;
            const count = countsByPlatform[platform] ?? 0;
            const meta = PLATFORM_META[platform];
            return (
              <button
                key={platform}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPlatform(platform)}
                style={
                  active
                    ? {
                        borderColor: meta.color,
                        backgroundColor: meta.bgSoft,
                      }
                    : undefined
                }
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] transition-all ${
                  active
                    ? 'text-slate-900 font-semibold shadow-xs'
                    : 'border-[#EBEBEB] bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <PlatformIcon channel={platform} size={18} />
                <span>{meta.shortLabel}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                    active
                      ? 'bg-white/90 text-slate-800 font-semibold'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Job Role Dropdown */}
        <div className="relative inline-flex items-center shrink-0">
          <Briefcase className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
          <select
            aria-label="Filter by job role"
            value={selectedJobFilter}
            onChange={(e) => handleSelectJob(e.target.value)}
            className="appearance-none rounded-lg border border-[#EBEBEB] bg-white pl-8 pr-8 py-2 text-[13px] font-medium text-slate-700 hover:border-slate-300 focus:border-[#0E6BB5] focus:outline-none transition-colors cursor-pointer"
          >
            {jobOptions.map((job) => (
              <option key={job.id} value={job.id}>
                {job.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>

      {/* Clean 2-Column Workspace Card */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:h-[680px]">
        {/* Left (4 cols): Thread List with Real App Icon Avatars */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#EBEBEB] flex flex-col min-h-0 max-h-[380px] lg:max-h-none lg:h-full bg-white overflow-hidden">
          {visibleThreads.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-[13.5px] font-medium text-slate-700">
                No conversations match these filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-3 rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#0E6BB5] hover:bg-[#F8FBFF] transition-colors"
              >
                Show all messages
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
              {visibleThreads.map((thread) => {
                const isActive = activeThread?.id === thread.id;
                const isUnread = thread.unreadCount > 0;
                const platform = normalizePlatform(thread.primaryChannel);
                const roleTag = getRoleTag(thread.jobId, thread.jobTitle);

                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className={`relative w-full text-left px-4 py-3.5 transition-colors focus:outline-none ${
                      isActive ? 'bg-[#F8FBFF]' : 'bg-white hover:bg-[#FAFAFA]'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#0E6BB5]"
                      />
                    )}

                    <div className="flex items-start gap-3">
                      {/* Candidate Avatar with Real Full-Color App Icon Badge */}
                      <div className="relative shrink-0 mt-0.5">
                        <div className="h-10 w-10 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center text-[12.5px] font-semibold text-slate-700">
                          {thread.candidateInitials}
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 rounded-[5px] ring-2 ring-white bg-white flex items-center justify-center">
                          <PlatformIcon channel={platform} size={17} />
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`text-[13.5px] truncate ${
                                isUnread
                                  ? 'font-semibold text-slate-900'
                                  : 'font-medium text-slate-800'
                              }`}
                            >
                              {thread.candidateName}
                            </span>
                            {isUnread && (
                              <span
                                aria-label="Unread"
                                className="h-2 w-2 rounded-full bg-[#0E6BB5] shrink-0"
                              />
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatShortTime(thread.lastTimestamp)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5 min-w-0">
                          <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 shrink-0">
                            {roleTag}
                          </span>
                          <span className="text-[11px] text-slate-400 truncate">
                            {platform}
                          </span>
                        </div>

                        <p
                          className={`mt-1.5 text-[12.5px] truncate ${
                            isUnread ? 'text-slate-700' : 'text-slate-500'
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
          )}
        </aside>

        {/* Right (8 cols): Clean Conversation Workspace (strict flex-col, zero overlap) */}
        <section className="lg:col-span-8 flex flex-col min-h-0 h-[620px] lg:h-full bg-white overflow-hidden">
          {activeThread ? (
            <>
              {/* Clean Top Header */}
              <header className="shrink-0 px-5 py-3.5 border-b border-[#EBEBEB] flex items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformIcon channel={activePlatform} size={28} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="text-[15px] font-semibold text-slate-900 truncate">
                        {activeThread.candidateName}
                      </h2>
                      <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11.5px] font-semibold text-emerald-700 tabular-nums shrink-0">
                        {activeThread.matchScore}%
                      </span>
                    </div>
                    <p className="text-[12.5px] text-slate-500 truncate">
                      via {activePlatform} · {activeThread.sourceGroup}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddTask(activeThread)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 hover:bg-[#FAFAFA] transition-colors shrink-0"
                >
                  {taskAdded ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Task Added</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 text-slate-400" />
                      Add Task
                    </>
                  )}
                </button>
              </header>

              {/* Clean Collapsible Screening Q&A Accordion (strict shrink-0) */}
              <div className="shrink-0 border-b border-[#EBEBEB] bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setScreeningOpen((prev) => !prev)}
                  className="w-full px-5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-[12.5px] font-semibold text-slate-800 truncate">
                      Screening Answers for{' '}
                      {getScreeningRoleLabel(activeThread.jobId, activeThread.jobTitle)}
                    </span>
                    <span className="text-[12px] font-medium text-emerald-700 tabular-nums shrink-0">
                      ({verifiedCount}/{screeningItems.length} passed)
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500 shrink-0">
                    {screeningOpen ? 'Hide' : 'Show'}
                    {screeningOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>

                {screeningOpen && (
                  <div className="px-5 pb-3.5 pt-0.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {screeningItems.map((item) => (
                      <div
                        key={item.id}
                        className="min-w-0 rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                      >
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.question}
                        </p>
                        <p className="mt-0.5 text-[12.5px] font-medium text-slate-900 truncate">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Clean Scrollable Chat Stream */}
              <div
                ref={chatScrollRef}
                className="flex-1 overflow-y-auto min-h-[240px] px-5 py-5 space-y-4 bg-white"
              >
                {activeThread.messages.map((msg) => {
                  const isMatt = msg.sender === 'matt';
                  const isAi = msg.sender === 'ai-auto';
                  const msgPlatform = normalizePlatform(msg.channel);

                  if (isMatt) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <span className="mb-1 text-[11px] text-slate-400 tabular-nums">
                          Matt Villegas · {msg.timestamp}
                        </span>
                        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#EFF6FF] border border-[#DBEAFE] px-4 py-2.5 text-[13.5px] leading-relaxed text-slate-900">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  if (isAi) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <span className="mb-1 text-[11px] text-slate-400 tabular-nums">
                          Auto-Qualifier · {msg.timestamp}
                        </span>
                        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 text-[13px] leading-relaxed text-slate-600">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex flex-col items-start">
                      <span className="mb-1 inline-flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                        <PlatformIcon channel={msgPlatform} size={14} />
                        <span className="font-medium text-slate-600">
                          {activeThread.candidateName}
                        </span>
                        <span className="text-slate-400">· {msg.timestamp}</span>
                      </span>
                      <div className="max-w-[78%] rounded-2xl rounded-tl-sm bg-[#F3F4F6] px-4 py-2.5 text-[13.5px] leading-relaxed text-slate-800">
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clean Bottom Composer (strict shrink-0) */}
              <div className="shrink-0 border-t border-[#EBEBEB] bg-white px-5 py-3.5 space-y-2.5">
                {activeThread.suggestedReplies.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUseSuggestedReply}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-[#FAFAFA] hover:border-[#0E6BB5]/40 hover:bg-[#F8FBFF] px-3 py-1 text-[12px] font-medium text-slate-700 transition-colors max-w-full"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#0E6BB5] shrink-0" />
                    <span className="text-[#0E6BB5] shrink-0">
                      Use suggested reply
                    </span>
                    <span className="text-slate-400 truncate">
                      — {activeThread.suggestedReplies[0]}
                    </span>
                  </button>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1 flex items-center">
                    <span className="pointer-events-none absolute left-3 flex items-center">
                      <PlatformIcon channel={activePlatform} size={17} />
                    </span>
                    <input
                      ref={inputRef}
                      type="text"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder={`Reply on ${activePlatform}...`}
                      className="w-full rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] pl-10 pr-3.5 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!draftText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#09528D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-[13.5px] text-slate-500">
              Select a conversation to view messages.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
