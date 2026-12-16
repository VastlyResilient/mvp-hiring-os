import { useCallback, useMemo, useState } from 'react';
import { CheckCircle2, Lightbulb, MapPin, Menu, X } from 'lucide-react';
import {
  ActivityPost,
  Candidate,
  ConversationThread,
  TabId,
  TaskCategory,
  TodoTask,
} from './types';
import {
  INITIAL_ACTIVITY_POSTS,
  INITIAL_CANDIDATES,
  INITIAL_CONVERSATIONS,
  INITIAL_TASKS,
  JOB_PRESETS,
  LIGHTBULB_GUIDES,
} from './data/mvpData';
import { Sidebar } from './components/Sidebar';
import { DemoModeBar } from './components/DemoModeBar';
import { LightBulbModal } from './components/LightBulbModal';
import { JobStudioView } from './components/JobStudioView';
import { CandidatesView } from './components/CandidatesView';
import { MessagesView } from './components/MessagesView';
import { ActivityView } from './components/ActivityView';
import { TasksView } from './components/TasksView';
import { HiringPulseView } from './components/HiringPulseView';

interface ToastNotice {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const TAB_TITLES: Record<TabId, { title: string; subtitle: string }> = {
  studio: {
    title: 'Job Studio',
    subtitle: 'Automated LinkedIn parsing & CT platform-native distribution',
  },
  candidates: {
    title: 'Candidates',
    subtitle: 'AI Talent Radar & Fairfield County HVAC retention analytics',
  },
  messages: {
    title: 'Messages',
    subtitle: 'Job-listing-organized inbox with pinned screening Q&A',
  },
  activity: {
    title: 'Activity',
    subtitle: 'Post engagement ratings, CT reach & live community comments',
  },
  tasks: {
    title: 'To-Do Tasks',
    subtitle: 'Who texted, messaged, or needs a callback from Matt or Office',
  },
  pulse: {
    title: 'Hiring Pulse',
    subtitle: 'Pipeline velocity, Fairfield County CT wage benchmarks & interviews',
  },
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [lightBulbOpen, setLightBulbOpen] = useState<boolean>(false);

  // Demo Mode & Job Studio automation controls
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string>(JOB_PRESETS[0].id);
  const [automationTrigger, setAutomationTrigger] = useState<number>(0);
  const [isAutomating, setIsAutomating] = useState<boolean>(false);

  // Core shared application state across all 6 screens
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    INITIAL_CANDIDATES[0].id
  );
  const [conversations, setConversations] = useState<ConversationThread[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(
    INITIAL_CONVERSATIONS[0].id
  );
  const [posts, setPosts] = useState<ActivityPost[]>(INITIAL_ACTIVITY_POSTS);
  const [tasks, setTasks] = useState<TodoTask[]>(INITIAL_TASKS);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      const id = Date.now();
      setToast({ id, message, actionLabel, onAction });
      window.setTimeout(() => {
        setToast((current) => (current && current.id === id ? null : current));
      }, 4200);
    },
    []
  );

  // Live sidebar badges
  const badges = useMemo(() => {
    const unreadMessages = conversations.reduce((sum, c) => sum + c.unreadCount, 0);
    const openUrgentOrAllTasks = tasks.filter((t) => !t.completed).length;
    const topCandidates = candidates.filter((c) => c.matchScore >= 90).length;
    const unansweredComments = posts.reduce(
      (sum, p) => sum + p.comments.filter((cm) => !cm.replied).length,
      0
    );
    return {
      candidates: topCandidates,
      messages: unreadMessages,
      activity: unansweredComments,
      tasks: openUrgentOrAllTasks,
    };
  }, [candidates, conversations, posts, tasks]);

  // Demo bar actions
  const handleSelectPreset = useCallback((presetId: string) => {
    setActivePresetId(presetId);
    setActiveTab('studio');
  }, []);

  const handleWatchLiveAutomation = useCallback(() => {
    setActiveTab('studio');
    setAutomationTrigger((n) => n + 1);
  }, []);

  // Job Studio publish -> pushes real posts into Activity
  const handlePublishDrafts = useCallback(
    (newPosts: ActivityPost[]) => {
      if (newPosts.length === 0) return;
      setPosts((prev) => [...newPosts, ...prev]);
      showToast(
        `Added ${newPosts.length} live local campaigns to Activity`,
        'Open Activity',
        () => setActiveTab('activity')
      );
    },
    [showToast]
  );

  // Candidates handlers
  const handleStageChange = useCallback(
    (id: string, stage: Candidate['stage']) => {
      setCandidates((prev) =>
        prev.map((c) => (c.id === id ? { ...c, stage } : c))
      );
      const found = candidates.find((c) => c.id === id);
      if (found) {
        showToast(`${found.name} moved to "${stage}"`);
      }
    },
    [candidates, showToast]
  );

  const handleOpenThread = useCallback(
    (candidateId: string) => {
      const existing = conversations.find((t) => t.candidateId === candidateId);
      if (existing) {
        setActiveThreadId(existing.id);
        setConversations((prev) =>
          prev.map((t) => (t.id === existing.id ? { ...t, unreadCount: 0 } : t))
        );
        setActiveTab('messages');
        return;
      }

      const cand = candidates.find((c) => c.id === candidateId);
      if (!cand) {
        setActiveTab('messages');
        return;
      }

      const newThread: ConversationThread = {
        id: `conv-${Date.now()}`,
        candidateId: cand.id,
        candidateName: cand.name,
        candidateInitials: cand.initials,
        candidateTown: `${cand.town} (${cand.commuteMinutes} min)`,
        matchScore: cand.matchScore,
        jobId: cand.jobId,
        jobTitle: cand.roleApplied,
        primaryChannel: cand.sourcePlatform,
        sourceGroup: cand.sourceGroup,
        unreadCount: 0,
        lastMessagePreview: `Started new conversation with ${cand.name}`,
        lastTimestamp: 'Just now',
        screeningQA: cand.screeningQA.map((qa) => ({
          question: qa.question,
          answer: qa.answer,
          verified: qa.passed,
        })),
        messages: [
          {
            id: `m-init-${Date.now()}`,
            sender: 'ai-auto',
            channel: cand.sourcePlatform,
            text: `Synced ${cand.name}'s screening answers (${cand.licenseBadge}, ${cand.commuteMinutes} min from Trumbull). Ready for Matt to reach out.`,
            timestamp: 'Just now',
          },
        ],
        suggestedReplies: [
          `Hey ${cand.name.split(' ')[0]}! Matt from MVP Plumbing & Heating in Trumbull here. Saw your ${cand.licenseBadge} background — free for a quick 10-min call after 4:30 PM?`,
        ],
      };

      setConversations((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      setActiveTab('messages');
    },
    [candidates, conversations]
  );

  const handleAddTaskFromCandidate = useCallback(
    (candidate: Candidate, category: TaskCategory) => {
      const labelMap: Record<TaskCategory, { channel: string; prefix: string }> = {
        call: { channel: 'Outbound Call', prefix: 'Call' },
        'sms-inbound': { channel: 'Text Matt (SMS)', prefix: 'Text' },
        'message-inbound': { channel: `Message (${candidate.sourcePlatform})`, prefix: 'Reply to' },
        email: { channel: 'Email Follow-Up', prefix: 'Email' },
      };

      const meta = labelMap[category];
      const newTask: TodoTask = {
        id: `task-${Date.now()}`,
        title: `${meta.prefix} ${candidate.name} (${candidate.licenseBadge}) — ${candidate.town}`,
        category,
        channelLabel: meta.channel,
        candidateName: candidate.name,
        candidateTown: `${candidate.town} (${candidate.commuteMinutes} min)`,
        matchScore: candidate.matchScore,
        jobTitle: candidate.roleApplied,
        contactInfo: category === 'email' ? candidate.email : candidate.phone,
        contextNote: candidate.availability,
        receivedAgo: 'Just now',
        dueLabel: 'Today · Priority',
        priority: candidate.matchScore >= 93 ? 'Urgent' : 'Today',
        assignee: 'Matt Villegas',
        completed: false,
      };

      setTasks((prev) => [newTask, ...prev]);
      showToast(
        `Added ${meta.channel} task for ${candidate.name}`,
        'View Tasks',
        () => setActiveTab('tasks')
      );
    },
    [showToast]
  );

  // Messages handlers
  const handleSelectThread = useCallback((id: string) => {
    setActiveThreadId(id);
    setConversations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unreadCount: 0 } : t))
    );
  }, []);

  const handleSendMessage = useCallback((threadId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          unreadCount: 0,
          lastMessagePreview: trimmed,
          lastTimestamp: 'Just now',
          messages: [
            ...t.messages,
            {
              id: `msg-${Date.now()}`,
              sender: 'matt',
              channel: t.primaryChannel,
              text: trimmed,
              timestamp: 'Just now',
            },
          ],
        };
      })
    );
  }, []);

  const handleCreateTaskFromThread = useCallback(
    (thread: ConversationThread) => {
      const category: TaskCategory =
        thread.primaryChannel === 'SMS'
          ? 'sms-inbound'
          : thread.primaryChannel === 'Email'
            ? 'email'
            : 'message-inbound';

      const newTask: TodoTask = {
        id: `task-thr-${Date.now()}`,
        title: `Follow up with ${thread.candidateName} (${thread.primaryChannel})`,
        category,
        channelLabel:
          thread.primaryChannel === 'SMS'
            ? 'Texted Matt (SMS)'
            : `Messaged on ${thread.primaryChannel}`,
        candidateName: thread.candidateName,
        candidateTown: thread.candidateTown,
        matchScore: thread.matchScore,
        jobTitle: thread.jobTitle,
        contactInfo: thread.sourceGroup,
        contextNote: thread.lastMessagePreview,
        receivedAgo: thread.lastTimestamp,
        dueLabel: 'Today · Follow-Up',
        priority: thread.matchScore >= 94 ? 'Urgent' : 'Today',
        assignee: 'Matt Villegas',
        completed: false,
      };

      setTasks((prev) => [newTask, ...prev]);
      showToast(
        `Created follow-up task for ${thread.candidateName}`,
        'View Tasks',
        () => setActiveTab('tasks')
      );
    },
    [showToast]
  );

  // Activity handlers
  const handleReplyComment = useCallback(
    (postId: string, commentId: string, replyText: string) => {
      const trimmed = replyText.trim();
      if (!trimmed) return;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          return {
            ...post,
            interactions: post.interactions + 1,
            comments: post.comments.map((cm) =>
              cm.id === commentId
                ? { ...cm, replied: true, replyText: trimmed }
                : cm
            ),
          };
        })
      );
      showToast('Reply posted to community thread');
    },
    [showToast]
  );

  // Tasks handlers
  const handleToggleTask = useCallback((taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const handleAddTask = useCallback(
    (task: Omit<TodoTask, 'id'>) => {
      const created: TodoTask = { ...task, id: `task-${Date.now()}` };
      setTasks((prev) => [created, ...prev]);
      showToast(`Added task for ${task.candidateName}`);
    },
    [showToast]
  );

  const handleAssignTask = useCallback(
    (taskId: string, assignee: TodoTask['assignee']) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, assignee } : t))
      );
      showToast(`Assigned task to ${assignee}`);
    },
    [showToast]
  );

  // Contextual "Try this now" inside LightBulbModal
  const handleLightBulbQuickAction = useCallback(
    (tab: TabId) => {
      setActiveTab(tab);
      if (tab === 'studio') {
        setAutomationTrigger((n) => n + 1);
      } else if (tab === 'candidates') {
        setSelectedCandidateId(candidates[0]?.id || INITIAL_CANDIDATES[0].id);
      } else if (tab === 'messages') {
        const unread = conversations.find((c) => c.unreadCount > 0) || conversations[0];
        if (unread) {
          setActiveThreadId(unread.id);
        }
      } else if (tab === 'pulse') {
        setActiveTab('studio');
      }
    },
    [candidates, conversations]
  );

  const headerMeta = TAB_TITLES[activeTab];
  const currentGuide = LIGHTBULB_GUIDES[activeTab];

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      {/* Left Sidebar Rail (248px fixed on desktop, drawer on mobile) */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        badges={badges}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenLightBulb={() => setLightBulbOpen(true)}
      />

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        {/* Persistent Sleek Demo Mode Bar */}
        <DemoModeBar
          demoMode={demoMode}
          onToggleDemoMode={() => setDemoMode((prev) => !prev)}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          onWatchLiveAutomation={handleWatchLiveAutomation}
          isAutomating={isAutomating}
        />

        {/* Crisp White Top Header */}
        <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-[18px] font-semibold tracking-tight text-[#0F172A]">
                    {headerMeta.title}
                  </h1>
                  <span className="hidden rounded-md bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
                    MVP Plumbing &amp; Heating
                  </span>
                </div>
                <p className="truncate text-[12.5px] text-slate-500">
                  {headerMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {/* Trumbull HQ Status Pill */}
              <div className="hidden items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-[12px] text-slate-600 md:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <MapPin className="h-3.5 w-3.5 text-[#DC1B16]" />
                <span className="font-medium text-[#0F172A]">Trumbull HQ</span>
                <span className="text-slate-400">·</span>
                <span>383 Unity Rd</span>
              </div>

              {/* Prominent Contextual Light Bulb Button */}
              <button
                type="button"
                onClick={() => setLightBulbOpen(true)}
                title={currentGuide?.headline || 'What does this screen do?'}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300/90 bg-amber-50/70 px-3 py-1.5 text-[12.5px] font-semibold text-amber-900 shadow-subtle transition-colors hover:border-amber-400 hover:bg-amber-100/80"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/25 text-amber-700">
                  <Lightbulb className="h-3.5 w-3.5" />
                </span>
                <span className="hidden sm:inline">What does this screen do?</span>
                <span className="sm:hidden">Guide</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Screen Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-[1440px]">
            {activeTab === 'studio' && (
              <JobStudioView
                demoMode={demoMode}
                activePresetId={activePresetId}
                onSelectPreset={setActivePresetId}
                automationTrigger={automationTrigger}
                onAutomationStateChange={setIsAutomating}
                onPublishDrafts={handlePublishDrafts}
                onNavigateActivity={() => setActiveTab('activity')}
              />
            )}

            {activeTab === 'candidates' && (
              <CandidatesView
                candidates={candidates}
                selectedCandidateId={selectedCandidateId}
                onSelectCandidate={setSelectedCandidateId}
                onStageChange={handleStageChange}
                onOpenThread={handleOpenThread}
                onAddTaskFromCandidate={handleAddTaskFromCandidate}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesView
                conversations={conversations}
                activeThreadId={activeThreadId}
                onSelectThread={handleSelectThread}
                onSendMessage={handleSendMessage}
                onCreateTaskFromThread={handleCreateTaskFromThread}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityView
                posts={posts}
                onReplyComment={handleReplyComment}
                onNavigateStudio={() => setActiveTab('studio')}
              />
            )}

            {activeTab === 'tasks' && (
              <TasksView
                tasks={tasks}
                onToggleTask={handleToggleTask}
                onAddTask={handleAddTask}
                onAssignTask={handleAssignTask}
              />
            )}

            {activeTab === 'pulse' && (
              <HiringPulseView
                candidates={candidates}
                posts={posts}
                tasks={tasks}
                onNavigateTab={setActiveTab}
              />
            )}
          </div>
        </main>
      </div>

      {/* Contextual Light Bulb Modal */}
      <LightBulbModal
        isOpen={lightBulbOpen}
        activeTab={activeTab}
        onClose={() => setLightBulbOpen(false)}
        onNavigateTab={setActiveTab}
        onTryQuickAction={handleLightBulbQuickAction}
      />

      {/* Clean Non-Intrusive Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-elevated">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="text-[13px] font-medium text-[#0F172A]">
            {toast.message}
          </span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[12px] font-semibold text-[#0E6BB5] hover:bg-[#0E6BB5] hover:text-white"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
