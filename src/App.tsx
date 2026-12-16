import { useCallback, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  ActivityPost,
  Candidate,
  ConversationThread,
  PlatformKey,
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
import { generatePlatformDrafts, parseLinkedInPost } from './utils/copyGenerator';
import { Sidebar } from './components/Sidebar';
import { DemoModeBar } from './components/DemoModeBar';
import { LightBulbModal } from './components/LightBulbModal';
import { DashboardHomeView } from './components/DashboardHomeView';
import { JobStudioView } from './components/JobStudioView';
import { CandidatesView } from './components/CandidatesView';
import { MessagesView } from './components/MessagesView';
import { ActivityView } from './components/ActivityView';
import { TasksView } from './components/TasksView';
import { PlatformPostMockup } from './components/PlatformPostMockup';

const CAPTURE_PLATFORMS: PlatformKey[] = [
  'reddit',
  'facebook',
  'indeed',
  'linkedin',
  'local',
];

function CapturePreviewMode({ platform }: { platform: PlatformKey }) {
  const defaultPreset = JOB_PRESETS[0];
  const parsed = useMemo(
    () => parseLinkedInPost(defaultPreset.linkedInRawText),
    [defaultPreset.linkedInRawText]
  );
  const matchingDraft = useMemo(() => {
    const drafts = generatePlatformDrafts(defaultPreset.linkedInRawText, parsed);
    return drafts.find((d) => d.platform === platform) || drafts[0];
  }, [defaultPreset.linkedInRawText, parsed, platform]);

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#F3F4F6]">
      <div id="capture-root" className="w-full max-w-[760px] bg-[#F3F4F6] p-8">
        <PlatformPostMockup draft={matchingDraft} />
      </div>
    </div>
  );
}

interface ToastNotice {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const TAB_TITLES: Record<TabId, string> = {
  pulse: 'Dashboard',
  studio: 'Post Jobs',
  candidates: 'Candidates',
  messages: 'Messages',
  activity: 'Activity',
  tasks: 'Tasks',
};

export function App() {
  const captureParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('capture')
      : null;

  if (
    captureParam &&
    CAPTURE_PLATFORMS.includes(captureParam as PlatformKey)
  ) {
    return <CapturePreviewMode platform={captureParam as PlatformKey} />;
  }

  return <MainApp />;
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<TabId>('pulse');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [lightBulbOpen, setLightBulbOpen] = useState<boolean>(false);

  // Demo Mode & Job Studio automation controls
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string>(JOB_PRESETS[0].id);
  const [automationTrigger, setAutomationTrigger] = useState<number>(0);
  const [pendingAutomationRun, setPendingAutomationRun] = useState<boolean>(false);
  const [isAutomating, setIsAutomating] = useState<boolean>(false);

  // Core shared application state across screens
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
      }, 4000);
    },
    []
  );

  // Live sidebar badges
  const badges = useMemo(() => {
    const unreadMessages = conversations.reduce((sum, c) => sum + c.unreadCount, 0);
    const openTasks = tasks.filter((t) => !t.completed).length;
    const topCandidates = candidates.filter((c) => c.matchScore >= 90).length;
    const unansweredComments = posts.reduce(
      (sum, p) => sum + p.comments.filter((cm) => !cm.replied).length,
      0
    );
    return {
      candidates: topCandidates,
      messages: unreadMessages,
      activity: unansweredComments,
      tasks: openTasks,
    };
  }, [candidates, conversations, posts, tasks]);

  // Run Demo action in top bar (activates Demo Mode + navigates to Post Jobs + animates 5 agents)
  const handleWatchLiveAutomation = useCallback(() => {
    setDemoMode(true);
    setActiveTab('studio');
    setPendingAutomationRun(true);
    setAutomationTrigger((n) => n + 1);
  }, []);

  // Dashboard / preset launch handler
  const handleSelectPresetAndRun = useCallback((presetId: string) => {
    setDemoMode(true);
    setActivePresetId(presetId);
    setActiveTab('studio');
    setPendingAutomationRun(true);
    setAutomationTrigger((n) => n + 1);
  }, []);

  const handleConsumeAutomationRun = useCallback(() => {
    setPendingAutomationRun(false);
  }, []);

  // Select candidate from Dashboard or top search bar
  const handleSelectCandidateFromShell = useCallback((candidateId: string) => {
    setSelectedCandidateId(candidateId);
    setActiveTab('candidates');
  }, []);

  // Job Studio publish -> pushes live posts into Activity
  const handlePublishDrafts = useCallback(
    (newPosts: ActivityPost[]) => {
      if (newPosts.length === 0) return;
      setPosts((prev) => [...newPosts, ...prev]);
      showToast(
        `Added ${newPosts.length} live local posts to Activity`,
        'View Activity',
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
        showToast(`${found.name} moved to ${stage}`);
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
        'message-inbound': {
          channel: `Message (${candidate.sourcePlatform})`,
          prefix: 'Reply to',
        },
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
      showToast(`Assigned to ${assignee}`);
    },
    [showToast]
  );

  // Contextual "Try it now" inside LightBulbModal
  const handleLightBulbQuickAction = useCallback(
    (tab: TabId) => {
      if (tab === 'pulse' || tab === 'studio') {
        handleWatchLiveAutomation();
      } else if (tab === 'candidates') {
        setSelectedCandidateId(candidates[0]?.id || INITIAL_CANDIDATES[0].id);
        setActiveTab('candidates');
      } else if (tab === 'messages') {
        const unread =
          conversations.find((c) => c.unreadCount > 0) || conversations[0];
        if (unread) {
          setActiveThreadId(unread.id);
        }
        setActiveTab('messages');
      } else {
        setActiveTab(tab);
      }
    },
    [candidates, conversations, handleWatchLiveAutomation]
  );

  const currentGuide = LIGHTBULB_GUIDES[activeTab];

  return (
    <div className="min-h-screen bg-[#F4F4F4] text-[#111111]">
      {/* Borderless 236px Alabaster Bento Sidebar Rail */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        badges={badges}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        demoMode={demoMode}
        onToggleDemoMode={() => setDemoMode((prev) => !prev)}
        onOpenLightBulb={() => setLightBulbOpen(true)}
      />

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-[236px]">
        {/* Alabaster Top Header Bar */}
        <DemoModeBar
          pageTitle={TAB_TITLES[activeTab]}
          demoMode={demoMode}
          onToggleDemoMode={() => setDemoMode((prev) => !prev)}
          onWatchLiveAutomation={handleWatchLiveAutomation}
          isAutomating={isAutomating}
          onOpenLightBulb={() => setLightBulbOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          guideTooltip={currentGuide?.headline}
          candidates={candidates}
          onSelectCandidate={handleSelectCandidateFromShell}
          onNavigateTab={setActiveTab}
        />

        {/* Active Screen Viewport */}
        <main className="flex-1 px-4 pb-10 pt-3 sm:px-7">
          <div className="mx-auto max-w-[1360px]">
            {activeTab === 'pulse' && (
              <DashboardHomeView
                candidates={candidates}
                posts={posts}
                conversations={conversations}
                tasks={tasks}
                onNavigateTab={setActiveTab}
                onSelectPresetAndRun={handleSelectPresetAndRun}
                onSelectCandidate={handleSelectCandidateFromShell}
                onOpenThread={handleOpenThread}
              />
            )}

            {activeTab === 'studio' && (
              <JobStudioView
                demoMode={demoMode}
                activePresetId={activePresetId}
                onSelectPreset={setActivePresetId}
                automationTrigger={automationTrigger}
                pendingAutomationRun={pendingAutomationRun}
                onConsumeAutomationRun={handleConsumeAutomationRun}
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
          </div>
        </main>
      </div>

      {/* Bento Light Bulb Screen Guide Modal */}
      <LightBulbModal
        isOpen={lightBulbOpen}
        activeTab={activeTab}
        onClose={() => setLightBulbOpen(false)}
        onNavigateTab={setActiveTab}
        onTryQuickAction={handleLightBulbQuickAction}
      />

      {/* Minimal Floating Bento Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full border border-[#EBEBEB] bg-white px-5 py-3 shadow-[0_12px_36px_rgba(15,23,42,0.12)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E]" />
          <span className="text-[13px] font-medium text-[#111111]">
            {toast.message}
          </span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="rounded-full bg-[#F4F4F4] px-3 py-1 text-[12px] font-semibold text-[#111111] transition-colors hover:bg-[#EAEAEA]"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#8C939B] hover:text-[#111111]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
