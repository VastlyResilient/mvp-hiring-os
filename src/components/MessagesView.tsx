import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { JOB_PRESETS } from '../data/mvpData';
import { ConversationThread } from '../types';

export interface MessagesViewProps {
  conversations: ConversationThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onCreateTaskFromThread: (thread: ConversationThread) => void;
}

interface JobTabDef {
  id: string;
  label: string;
}

const JOB_TABS: JobTabDef[] = [
  { id: 'all', label: 'All' },
  { id: 'job-hvac-s2', label: 'HVAC Tech (S-2/D-2)' },
  { id: 'job-plumber-p2', label: 'Plumber (P-2)' },
  { id: 'job-apprentice', label: 'Apprentice' },
];

function shortTown(town: string): string {
  return town.replace(/,?\s*CT\b/i, '').trim();
}

export function MessagesView({
  conversations,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onCreateTaskFromThread,
}: MessagesViewProps) {
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('all');
  const [screeningOpen, setScreeningOpen] = useState(true);
  const [draftText, setDraftText] = useState('');
  const [taskAdded, setTaskAdded] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const jobTabs = useMemo(() => {
    const known = new Set(JOB_TABS.map((t) => t.id));
    const extras: JobTabDef[] = [];
    conversations.forEach((c) => {
      if (!known.has(c.jobId)) {
        known.add(c.jobId);
        extras.push({ id: c.jobId, label: c.jobTitle });
      }
    });
    return [...JOB_TABS, ...extras];
  }, [conversations]);

  const countsByJob = useMemo(() => {
    const map: Record<string, number> = { all: conversations.length };
    conversations.forEach((c) => {
      map[c.jobId] = (map[c.jobId] ?? 0) + 1;
    });
    return map;
  }, [conversations]);

  const visibleThreads = useMemo(() => {
    if (selectedJobFilter === 'all') return conversations;
    return conversations.filter((t) => t.jobId === selectedJobFilter);
  }, [conversations, selectedJobFilter]);

  const groupedThreads = useMemo(() => {
    const order = jobTabs.filter((t) => t.id !== 'all');
    const groups: { jobId: string; label: string; threads: ConversationThread[] }[] = [];
    order.forEach((tab) => {
      const matching = visibleThreads.filter((t) => t.jobId === tab.id);
      if (matching.length > 0) {
        groups.push({ jobId: tab.id, label: tab.label, threads: matching });
      }
    });
    return groups;
  }, [visibleThreads, jobTabs]);

  const activeThread = useMemo(() => {
    const direct = conversations.find((t) => t.id === activeThreadId);
    if (direct && (selectedJobFilter === 'all' || direct.jobId === selectedJobFilter)) {
      return direct;
    }
    return visibleThreads[0] ?? direct ?? conversations[0] ?? null;
  }, [conversations, activeThreadId, selectedJobFilter, visibleThreads]);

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
        question: sq.question,
        answer: matched ? matched.answer : 'Pending response',
        verified: matched ? matched.verified : false,
      };
    });
  }, [activeThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.id, activeThread?.messages.length]);

  useEffect(() => {
    setDraftText('');
  }, [activeThread?.id]);

  const handleSelectJobTab = (jobId: string) => {
    setSelectedJobFilter(jobId);
    if (jobId !== 'all') {
      const firstInJob = conversations.find((c) => c.jobId === jobId);
      if (firstInJob && activeThread?.jobId !== jobId) {
        onSelectThread(firstInJob.id);
      }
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

  const handleUseAiReply = () => {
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
      {/* Clean top underline tab bar by Job Listing */}
      <div className="border-b border-[#EBEBEB] flex items-center gap-6 overflow-x-auto">
        {jobTabs.map((tab) => {
          const active = selectedJobFilter === tab.id;
          const count = countsByJob[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectJobTab(tab.id)}
              className={`relative pb-3 text-[13.5px] whitespace-nowrap transition-colors flex items-center gap-1.5 border-b-2 -mb-px ${
                active
                  ? 'border-[#0E6BB5] text-[#0E6BB5] font-medium'
                  : 'border-transparent text-slate-500 hover:text-slate-900 font-normal'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[12px] tabular-nums ${
                  active ? 'text-[#0E6BB5]/80' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean 2-column split inside one white bordered container */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* Left (4 cols): Simple grouped thread list */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#EBEBEB] flex flex-col max-h-[680px] overflow-y-auto">
          {groupedThreads.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-slate-500">
              No messages in this job listing yet.
            </div>
          ) : (
            groupedThreads.map((group) => (
              <div key={group.jobId}>
                <div className="sticky top-0 z-10 bg-[#FAFAFA] border-b border-[#F1F5F9] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {group.threads.map((thread) => {
                    const isActive = activeThread?.id === thread.id;
                    const isUnread = thread.unreadCount > 0;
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
                            className="absolute left-0 top-0 bottom-0 w-[2.5px] bg-[#0E6BB5]"
                          />
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {isUnread && (
                              <span
                                aria-label="Unread"
                                className="h-2 w-2 rounded-full bg-[#0E6BB5] shrink-0"
                              />
                            )}
                            <span
                              className={`text-[13.5px] truncate ${
                                isUnread
                                  ? 'font-semibold text-slate-900'
                                  : 'font-medium text-slate-800'
                              }`}
                            >
                              {thread.candidateName}
                            </span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              {thread.primaryChannel}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {thread.lastTimestamp}
                          </span>
                        </div>

                        <p
                          className={`mt-1 text-[12.5px] truncate ${
                            isUnread ? 'text-slate-700' : 'text-slate-500'
                          }`}
                        >
                          {thread.lastMessagePreview}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </aside>

        {/* Right (8 cols): Clean conversation workspace */}
        <section className="lg:col-span-8 flex flex-col max-h-[680px] bg-white">
          {activeThread ? (
            <>
              {/* Simple Header */}
              <header className="px-5 py-3.5 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2 className="text-[15px] font-semibold text-slate-900 truncate">
                    {activeThread.candidateName}
                  </h2>
                  <span className="text-[13px] text-slate-400 truncate">
                    {shortTown(activeThread.candidateTown)}
                  </span>
                  <span className="text-[12.5px] font-semibold text-emerald-600 tabular-nums shrink-0">
                    {activeThread.matchScore}%
                  </span>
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

              {/* Compact Collapsible Screening Questions bar */}
              <div className="border-b border-[#F1F5F9] bg-[#FAFAFA]/80">
                <button
                  type="button"
                  onClick={() => setScreeningOpen((prev) => !prev)}
                  className="w-full px-5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F3F4F6]/60 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[12.5px] font-medium text-slate-700 truncate">
                      Screening Questions for This Role
                    </span>
                    <span className="text-[12px] font-medium text-emerald-600 tabular-nums shrink-0">
                      ({verifiedCount}/{screeningItems.length} ✓)
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] text-slate-400 shrink-0">
                    {screeningOpen ? 'Hide' : 'Show'}
                    {screeningOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>

                {screeningOpen && (
                  <div className="px-5 pb-3.5 pt-0.5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                    {screeningItems.map((item) => (
                      <div key={item.id} className="min-w-0">
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.question}
                        </p>
                        <p className="text-[12.5px] font-medium text-slate-900 truncate">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Airy message thread */}
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-white">
                {activeThread.messages.map((msg) => {
                  const isMatt = msg.sender === 'matt';
                  const isAi = msg.sender === 'ai-auto';

                  if (isMatt) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <span className="mb-1 text-[11px] text-slate-400 tabular-nums">
                          Matt · {msg.timestamp}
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
                          Auto-qualifier · {msg.timestamp}
                        </span>
                        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#FAFAFA] border border-[#EBEBEB] px-4 py-2.5 text-[13px] leading-relaxed text-slate-600">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex flex-col items-start">
                      <span className="mb-1 text-[11px] text-slate-400 tabular-nums">
                        {activeThread.candidateName} · {msg.timestamp}
                      </span>
                      <div className="max-w-[78%] rounded-2xl rounded-tl-sm bg-[#F3F4F6] px-4 py-2.5 text-[13.5px] leading-relaxed text-slate-800">
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Bottom composer with ONE crisp 1-click "Use AI reply" chip */}
              <div className="border-t border-[#F1F5F9] bg-white px-5 py-3.5 space-y-2.5">
                {activeThread.suggestedReplies.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUseAiReply}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-[#FAFAFA] hover:border-[#0E6BB5]/40 hover:bg-[#F8FBFF] px-3 py-1 text-[12px] font-medium text-slate-700 transition-colors max-w-full"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#0E6BB5] shrink-0" />
                    <span className="text-[#0E6BB5] shrink-0">Use AI reply</span>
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
                  <input
                    ref={inputRef}
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={`Reply to ${activeThread.candidateName}...`}
                    className="flex-1 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-3.5 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E6BB5] focus:outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!draftText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#09528D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
