import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  MapPin,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
  Square,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityPost,
  ParsedJobSummary,
  PlatformDraft,
  PlatformKey,
} from '../types';
import { JOB_PRESETS } from '../data/mvpData';
import { generatePlatformDrafts, parseLinkedInPost } from '../utils/copyGenerator';
import { LiveAgentState, PlatformPostMockup } from './PlatformPostMockup';

export interface JobStudioViewProps {
  demoMode: boolean;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  automationTrigger: number;
  pendingAutomationRun?: boolean;
  onConsumeAutomationRun?: () => void;
  onAutomationStateChange: (running: boolean) => void;
  onPublishDrafts: (newPosts: ActivityPost[]) => void;
  onNavigateActivity: () => void;
  onNavigateCandidates?: () => void;
}

type StageStatus = 'queued' | 'running' | 'completed';
type DirectorStatus = 'idle' | 'running' | 'paused' | 'completed';

interface AgentStep {
  id: string;
  step: number;
  label: string;
  runningNote: string;
  status: StageStatus;
}

interface TraceEntry {
  id: string;
  time: string;
  agent: string;
  message: string;
}

const PLATFORM_TABS: { id: PlatformKey; label: string }[] = [
  { id: 'reddit', label: 'Reddit' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'indeed', label: 'Indeed' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'local', label: 'Local CT' },
];

const PLATFORM_ORDER: PlatformKey[] = [
  'reddit',
  'facebook',
  'indeed',
  'linkedin',
  'local',
];

const SAMPLE_LABELS: Record<string, string> = {
  'job-hvac-s2': 'HVAC Tech',
  'job-plumber-p2': 'Plumber',
  'job-apprentice': 'Apprentice',
};

// Exact paced ~95-second (1:35) timeline at 1x speed (~48s at 2x speed)
const STEP_A_END_MS = 8_000; // 0s -> 8s: Intake & Paste
const AGENT_STEP_MS = 3_000; // 3s per agent * 5 = 15s
const STEP_B_END_MS = STEP_A_END_MS + AGENT_STEP_MS * 5; // 23s
const PLATFORM_SLOT_MS = 14_000; // 14s per platform * 5 = 70s
const HEADLINE_PHASE_MS = 2_500; // +0.0s -> +2.5s
const BODY_PHASE_END_MS = 10_000; // +2.5s -> +10.0s (7.5s)
const SUBMIT_CLICK_END_MS = 11_800; // +10.0s -> +11.8s (1.8s)
// +11.8s -> +14.0s (2.2s): submitted & live confirmation
const STEP_C_END_MS = STEP_B_END_MS + PLATFORM_SLOT_MS * PLATFORM_ORDER.length; // 93s
const TOTAL_DEMO_MS = 95_000; // 1:35 total

const SKIP_MILESTONES_MS: number[] = [
  STEP_A_END_MS, // Jump to Step B Agent 1
  STEP_A_END_MS + AGENT_STEP_MS, // Agent 2
  STEP_A_END_MS + AGENT_STEP_MS * 2, // Agent 3
  STEP_A_END_MS + AGENT_STEP_MS * 3, // Agent 4
  STEP_A_END_MS + AGENT_STEP_MS * 4, // Agent 5
  STEP_B_END_MS, // Reddit
  STEP_B_END_MS + PLATFORM_SLOT_MS, // Facebook
  STEP_B_END_MS + PLATFORM_SLOT_MS * 2, // Indeed
  STEP_B_END_MS + PLATFORM_SLOT_MS * 3, // LinkedIn
  STEP_B_END_MS + PLATFORM_SLOT_MS * 4, // Local CT
  STEP_C_END_MS, // Complete
];

const INITIAL_STEPS: AgentStep[] = [
  {
    id: 'parser',
    step: 1,
    label: 'Parse Role',
    runningNote: 'Extracting CT S-2/D-2 license, EPA 608 & $42–$54/hr pay band...',
    status: 'completed',
  },
  {
    id: 'scout',
    step: 2,
    label: 'Find CT Groups',
    runningNote: 'Locating 17 real Fairfield County groups within 25 min of 383 Unity Rd...',
    status: 'completed',
  },
  {
    id: 'copywriter',
    step: 3,
    label: 'Write Copy',
    runningNote: 'Tailoring algorithm keywords & native tone for Reddit, Facebook, Indeed, LinkedIn & CT boards...',
    status: 'completed',
  },
  {
    id: 'screener',
    step: 4,
    label: 'Build Questions',
    runningNote: 'Pinning 4 CT license & commute screening questions to every inbox thread...',
    status: 'completed',
  },
  {
    id: 'matcher',
    step: 5,
    label: 'Match Techs',
    runningNote: 'Cross-checking historical Fairfield County retention signals...',
    status: 'completed',
  },
];

function formatClock(ms: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DEMO_MS, ms));
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatTraceTime(ms: number): string {
  const sec = (ms / 1000).toFixed(2);
  const parts = sec.split('.');
  const totalSec = Number(parts[0]);
  const mins = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  return `${mins.toString().padStart(2, '0')}:${remSec.toString().padStart(2, '0')}.${parts[1]}`;
}

function buildInitialTrace(
  parsed: ParsedJobSummary,
  drafts: PlatformDraft[]
): TraceEntry[] {
  const totalSelected = drafts.reduce(
    (sum, d) => sum + d.groups.filter((g) => g.selected).length,
    0
  );
  return [
    {
      id: 'init-1',
      time: '00:11.00',
      agent: 'parse-role',
      message: `Detected "${parsed.title}" · ${parsed.payRange} · ${parsed.licenses.join(', ')}`,
    },
    {
      id: 'init-2',
      time: '00:14.00',
      agent: 'find-ct-groups',
      message: `Matched ${totalSelected} verified communities around Trumbull, CT (25 mi radius)`,
    },
    {
      id: 'init-3',
      time: '00:17.00',
      agent: 'write-copy',
      message: `Drafted 5 platform-native posts tuned for local trade engagement`,
    },
    {
      id: 'init-4',
      time: '00:20.00',
      agent: 'build-questions',
      message: `Pinned ${parsed.screeningQuestions.length} screening questions to Messages & Quick-Apply`,
    },
    {
      id: 'init-5',
      time: '00:23.00',
      agent: 'match-techs',
      message: `Fairfield County retention & license scoring active — ready to post`,
    },
  ];
}

function buildAgentRunningNotes(
  parsed: ParsedJobSummary,
  totalGroups: number
): string[] {
  const lic = parsed.licenses.slice(0, 2).join('/');
  const hasEpa = parsed.licenses.some((l) => /epa/i.test(l));
  const payClean = parsed.payRange.replace(/\s*\/\s*hr/i, '/hr').replace(/\s+–\s+/g, '–');
  const qCount = parsed.screeningQuestions.length;

  return [
    `Extracting ${lic} license${hasEpa ? ', EPA 608' : ''} & ${payClean} pay band...`,
    `Locating ${totalGroups} real Fairfield County groups within 25 min of 383 Unity Rd...`,
    'Tailoring algorithm keywords & native tone for Reddit, Facebook, Indeed, LinkedIn & CT boards...',
    `Pinning ${qCount} CT license & commute screening questions to every inbox thread...`,
    'Cross-checking historical Fairfield County retention signals...',
  ];
}

function getAlgorithmKeywordBadge(
  platform: PlatformKey,
  parsed: ParsedJobSummary
): string {
  const payCompact = parsed.payRange
    .replace(/\s*\/\s*hr/i, '/hr')
    .replace(/\s*–\s*/g, '–');
  const lic = parsed.licenses[0] || 'CT S-2';

  switch (platform) {
    case 'reddit':
      return `Keywords: [Trumbull, CT] + "${payCompact}" + "ZERO Private Equity"`;
    case 'facebook':
      return `Keywords: "Tag them below!" + "383 Unity Rd" + "home for dinner"`;
    case 'indeed':
      return `Keywords: "${lic}" + "${payCompact}" + "ZIP 06611 Quick-Apply"`;
    case 'linkedin':
      return `Keywords: "1923 family craft" + "2-line hook" + "Link in Comment #1"`;
    case 'local':
      return `Keywords: "383 Unity Rd" + "Direct Owner Line" + "Porter & Chester / Lincoln Tech"`;
  }
}

function getPlatformNarration(
  platform: PlatformKey,
  platformIndex: number,
  stage: LiveAgentState['stage'],
  draft: PlatformDraft | undefined
): string {
  const stepNum = `${platformIndex + 1}/5`;
  const selectedCount = draft
    ? draft.groups.filter((g) => g.selected).length
    : 1;

  switch (platform) {
    case 'reddit': {
      const sub =
        draft?.groups.find((g) => g.selected && g.name === 'r/HVAC')?.name ||
        draft?.groups.find((g) => g.selected)?.name ||
        'r/HVAC';
      if (stage === 'typing-headline') {
        return `Reddit (${stepNum}): Typing [Trumbull, CT] + exact hourly pay bracket to prevent auto-downvotes...`;
      }
      if (stage === 'typing-body') {
        return `Reddit (${stepNum}): Injecting anti-PE family proof & open-comment trigger — 4.2x Hot-feed boost`;
      }
      if (stage === 'clicking-submit') {
        return `Reddit (${stepNum}): Submitting post to ${sub} & ${selectedCount} CT subreddits...`;
      }
      return `✓ Live on Reddit (${sub}) — switching to Facebook Groups next...`;
    }
    case 'facebook': {
      const grp =
        draft?.groups.find((g) => g.selected && g.id === 'fb-shelton-community')
          ?.name ||
        draft?.groups.find((g) => g.selected)?.name ||
        'Shelton, CT Community Group';
      if (stage === 'typing-headline') {
        return `Facebook (${stepNum}): Writing neighbor referral hook to spark @mention tags in ${grp}...`;
      }
      if (stage === 'typing-body') {
        return `Facebook (${stepNum}): Adding Shelton/Monroe commute perks & direct text CTA — 3.4x organic reach`;
      }
      if (stage === 'clicking-submit') {
        return `Facebook (${stepNum}): Posting to ${grp} + ${selectedCount} CT community groups...`;
      }
      return `✓ Live on Facebook Groups — switching to Indeed next...`;
    }
    case 'indeed': {
      if (stage === 'typing-headline') {
        return `Indeed (${stepNum}): Indexing exact CT license + hourly wage in title for +42% search impressions...`;
      }
      if (stage === 'typing-body') {
        return `Indeed (${stepNum}): Formatting W-2 benefit tags & Quick-Apply license gate to filter unqualified clicks`;
      }
      if (stage === 'clicking-submit') {
        return `Indeed (${stepNum}): Publishing job to Indeed Trumbull 06611 HVAC/Plumbing feed...`;
      }
      return `✓ Live on Indeed (06611) — switching to LinkedIn next...`;
    }
    case 'linkedin': {
      if (stage === 'typing-headline') {
        return `LinkedIn (${stepNum}): Writing 2-line scroll-stopper hook to lift "See More" dwell rate...`;
      }
      if (stage === 'typing-body') {
        return `LinkedIn (${stepNum}): Putting job URL in Comment #1 to bypass LinkedIn's 40% link reach penalty`;
      }
      if (stage === 'clicking-submit') {
        return `LinkedIn (${stepNum}): Posting Matt Villegas's 4th-gen founder post to Fairfield County feed...`;
      }
      return `✓ Live on LinkedIn — switching to CT Local & Trade Boards next...`;
    }
    case 'local': {
      if (stage === 'typing-headline') {
        return `Local CT (${stepNum}): Writing plain-text no-fluff headline for veteran Fairfield County tradespeople...`;
      }
      if (stage === 'typing-body') {
        return `Local CT (${stepNum}): Adding direct cell text-to-apply + CHCC & Lincoln Tech / Porter & Chester callouts`;
      }
      if (stage === 'clicking-submit') {
        return `Local CT (${stepNum}): Publishing to Craigslist Fairfield County & CT trade school boards...`;
      }
      return `✓ Live on Fairfield County CT & Trade Boards — wrapping up all 5 channels!`;
    }
  }
}

function buildActivityPostsForDraft(
  draft: PlatformDraft,
  jobId: string,
  roleTitle: string,
  nowStamp: number
): ActivityPost[] {
  const chosen = draft.groups.filter((g) => g.selected);
  return chosen.slice(0, 2).map((group, idx) => ({
    id: `pub-${draft.platform}-${nowStamp}-${idx}`,
    jobId,
    jobTitle: roleTitle,
    platform: draft.platform,
    platformLabel:
      draft.platform === 'facebook'
        ? 'Facebook Groups'
        : draft.platform === 'reddit'
          ? 'Reddit'
          : draft.platform === 'indeed'
            ? 'Indeed'
            : draft.platform === 'linkedin'
              ? 'LinkedIn'
              : 'CT Local Board',
    groupName: group.name,
    groupUrl: group.url,
    postedAt: `Just now · Auto-Scheduled (${group.recommendedWindow})`,
    status: 'Live',
    engagementRating: Number(((draft.algorithmScore / 10) * 0.96).toFixed(1)),
    views: 140 + idx * 45,
    interactions: 9 + idx * 4,
    commentsCount: 1,
    applicantsCount: 0,
    qualifiedCount: 0,
    snippet: draft.headline,
    comments: [
      {
        id: `pub-c-${nowStamp}-${draft.platform}-${idx}`,
        author: 'MVP Auto-Monitor',
        handle: `${group.locality} · Live`,
        timestamp: 'Just now',
        text: `Published with ${draft.algorithmScore}/100 fit for ${group.name}. Monitoring incoming comments & DMs automatically.`,
        sentiment: 'high-intent',
        replied: false,
      },
    ],
  }));
}

export function JobStudioView({
  demoMode,
  activePresetId,
  onSelectPreset,
  automationTrigger,
  pendingAutomationRun = false,
  onConsumeAutomationRun,
  onAutomationStateChange,
  onPublishDrafts,
  onNavigateActivity,
  onNavigateCandidates,
}: JobStudioViewProps) {
  const initialPreset =
    JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];

  const initialParsed = useMemo(
    () => parseLinkedInPost(initialPreset.linkedInRawText),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialDrafts = useMemo(
    () => generatePlatformDrafts(initialPreset.linkedInRawText, initialParsed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [rawLinkedInText, setRawLinkedInText] = useState<string>(
    initialPreset.linkedInRawText
  );
  const [parsedJob, setParsedJob] = useState<ParsedJobSummary>(initialParsed);
  const [drafts, setDrafts] = useState<PlatformDraft[]>(initialDrafts);
  const [activePlatform, setActivePlatform] = useState<PlatformKey>('reddit');
  const [postViewMode, setPostViewMode] = useState<'preview' | 'edit'>('preview');

  const [steps, setSteps] = useState<AgentStep[]>(INITIAL_STEPS);
  const [traceLog, setTraceLog] = useState<TraceEntry[]>(() =>
    buildInitialTrace(initialParsed, initialDrafts)
  );
  const [showTrace, setShowTrace] = useState<boolean>(false);

  // Autonomous Live AI Agent Director state
  const [directorStatus, setDirectorStatus] = useState<DirectorStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);

  const [copiedPlatform, setCopiedPlatform] = useState<PlatformKey | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedBanner, setPublishedBanner] = useState<{
    count: number;
    roleTitle: string;
  } | null>(null);

  // DOM section refs for smooth autonomous scrolling
  const step1Ref = useRef<HTMLElement | null>(null);
  const step2Ref = useRef<HTMLElement | null>(null);
  const step3Ref = useRef<HTMLElement | null>(null);
  const previewCardRef = useRef<HTMLDivElement | null>(null);

  // Refs for deterministic timeline execution & de-duplication
  const runTargetTextRef = useRef<string>(initialPreset.linkedInRawText);
  const runParsedRef = useRef<ParsedJobSummary>(initialParsed);
  const runDraftsRef = useRef<PlatformDraft[]>(initialDrafts);
  const runPresetIdRef = useRef<string>(activePresetId);
  const runPublishedThisRunRef = useRef<Set<PlatformKey>>(new Set());
  const globalPublishedKeysRef = useRef<Set<string>>(new Set());
  const loggedMilestonesRef = useRef<Set<string>>(new Set());
  const scrolledMilestonesRef = useRef<Set<string>>(new Set());
  const lastTriggerRef = useRef<number>(automationTrigger);
  const lastPresetRef = useRef<string>(activePresetId);
  const scrollTimerRef = useRef<number | null>(null);

  const isDirectorActive =
    directorStatus === 'running' || directorStatus === 'paused';

  const clearScrollTimer = useCallback(() => {
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScrollTimer();
      onAutomationStateChange(false);
    };
  }, [clearScrollTimer, onAutomationStateChange]);

  const scrollSubmitBarIfNeeded = useCallback((forceCenter = false) => {
    const container = previewCardRef.current;
    if (!container) return;
    const submitEl = container.querySelector<HTMLElement>(
      '[data-live-submit-bar="true"]'
    );
    const target = submitEl || container;
    const rect = target.getBoundingClientRect();
    const safeBottom = window.innerHeight - 110;
    const safeTop = 96;
    if (forceCenter || rect.bottom > safeBottom || rect.top < safeTop) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  // Stop the live agent cleanly and hand instant control back to Matt
  const stopDirectorAndRestore = useCallback(
    (preserveBanner = false) => {
      clearScrollTimer();
      setDirectorStatus('idle');
      setElapsedMs(0);
      setRawLinkedInText(runTargetTextRef.current);
      setParsedJob(runParsedRef.current);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
      if (!preserveBanner) {
        setPublishedBanner(null);
      }
      onAutomationStateChange(false);
    },
    [clearScrollTimer, onAutomationStateChange]
  );

  // Launch the full ~95-second autonomous Live AI Agent Director
  const startLiveAgentDirector = useCallback(
    (sourceText: string, presetIdOverride?: string) => {
      const targetPresetId = presetIdOverride || activePresetId;
      const preset =
        JOB_PRESETS.find((p) => p.id === targetPresetId) || JOB_PRESETS[0];
      const effectiveText =
        sourceText.trim().length > 12 ? sourceText : preset.linkedInRawText;

      clearScrollTimer();

      const nextParsed = parseLinkedInPost(effectiveText);
      const nextDrafts = generatePlatformDrafts(effectiveText, nextParsed);
      const totalSelectedCount = nextDrafts.reduce(
        (sum, d) => sum + d.groups.filter((g) => g.selected).length,
        0
      );
      const runningNotes = buildAgentRunningNotes(nextParsed, totalSelectedCount);

      runTargetTextRef.current = effectiveText;
      runParsedRef.current = nextParsed;
      runDraftsRef.current = nextDrafts;
      runPresetIdRef.current = targetPresetId;
      runPublishedThisRunRef.current = new Set();
      loggedMilestonesRef.current = new Set();
      scrolledMilestonesRef.current = new Set();

      setPublishedBanner(null);
      setPostViewMode('preview');
      setActivePlatform('reddit');
      setRawLinkedInText('');
      setParsedJob(nextParsed);
      setDrafts(nextDrafts);
      setSteps(
        INITIAL_STEPS.map((s, idx) => ({
          ...s,
          runningNote: runningNotes[idx] || s.runningNote,
          status: 'queued',
        }))
      );
      setTraceLog([
        {
          id: `t-start-${Date.now()}`,
          time: '00:00.00',
          agent: 'orchestrator',
          message: `Autonomous AI Agent started — reading Matt's LinkedIn post (${effectiveText.length} chars) for Trumbull, CT...`,
        },
      ]);

      setElapsedMs(0);
      setDirectorStatus('running');
      onAutomationStateChange(true);

      // Immediately smooth-scroll to Step 1 for Intake & Paste
      scrolledMilestonesRef.current.add('step-a');
      window.requestAnimationFrame(() => {
        step1Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    },
    [activePresetId, clearScrollTimer, onAutomationStateChange]
  );

  // Virtual clock ticker (50ms granularity scaled by 1x / 2x speed)
  useEffect(() => {
    if (directorStatus !== 'running') return;

    let lastTick = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(180, now - lastTick);
      lastTick = now;

      setElapsedMs((prev) => {
        const next = prev + delta * speedMultiplier;
        return next >= TOTAL_DEMO_MS ? TOTAL_DEMO_MS : next;
      });
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [directorStatus, speedMultiplier]);

  // Synchronize all UI state, typing progress, scrolling, and per-platform submissions to elapsedMs
  useEffect(() => {
    if (directorStatus !== 'running' && directorStatus !== 'paused') return;

    const fullText = runTargetTextRef.current;
    const nextParsed = runParsedRef.current;
    const nextDrafts = runDraftsRef.current;
    const totalSelectedCount = nextDrafts.reduce(
      (sum, d) => sum + d.groups.filter((g) => g.selected).length,
      0
    );

    // 1. Step A: Stream LinkedIn post into textarea (0 -> 7.2s, hold -> 8s)
    if (elapsedMs < STEP_A_END_MS) {
      const streamProgress = Math.min(1, elapsedMs / 7_200);
      const nextSlice = fullText.slice(
        0,
        Math.floor(fullText.length * streamProgress)
      );
      setRawLinkedInText(nextSlice);
    } else {
      setRawLinkedInText((prev) => (prev === fullText ? prev : fullText));
    }

    // 2. Step B: 5-Stage Agent Stepper (8s -> 23s, 3s each)
    if (elapsedMs >= STEP_A_END_MS && !scrolledMilestonesRef.current.has('step-b')) {
      scrolledMilestonesRef.current.add('step-b');
      step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const agentTraceMessages: { agent: string; message: string }[] = [
      {
        agent: 'parse-role',
        message: `Extracted ${nextParsed.licenses.join(' / ')} · ${nextParsed.payRange} for "${nextParsed.title}"`,
      },
      {
        agent: 'find-ct-groups',
        message: `Located ${totalSelectedCount} verified Fairfield County groups within 25 min of 383 Unity Rd`,
      },
      {
        agent: 'write-copy',
        message: `Tailored algorithm keywords & native copy for Reddit, Facebook, Indeed, LinkedIn & CT boards`,
      },
      {
        agent: 'build-questions',
        message: `Pinned ${nextParsed.screeningQuestions.length} CT license & commute screening questions to every inbox thread`,
      },
      {
        agent: 'match-techs',
        message: `Cross-checked Fairfield County commute & retention signals — launching autonomous posting`,
      },
    ];

    setSteps((prev) => {
      let changed = false;
      const updated = prev.map((step, idx) => {
        const agentStart = STEP_A_END_MS + idx * AGENT_STEP_MS;
        const agentEnd = agentStart + AGENT_STEP_MS;
        let nextStatus: StageStatus = 'queued';
        if (elapsedMs >= agentEnd) {
          nextStatus = 'completed';
        } else if (elapsedMs >= agentStart) {
          nextStatus = 'running';
        }
        if (step.status !== nextStatus) {
          changed = true;
          return { ...step, status: nextStatus };
        }
        return step;
      });
      return changed ? updated : prev;
    });

    agentTraceMessages.forEach((entry, idx) => {
      const agentEnd = STEP_A_END_MS + (idx + 1) * AGENT_STEP_MS;
      const key = `agent-done-${idx}`;
      if (elapsedMs >= agentEnd && !loggedMilestonesRef.current.has(key)) {
        loggedMilestonesRef.current.add(key);
        setTraceLog((prev) => [
          ...prev,
          {
            id: `${key}-${Date.now()}`,
            time: formatTraceTime(agentEnd),
            agent: entry.agent,
            message: entry.message,
          },
        ]);
      }
    });

    // 3. Step C: Autonomous Multi-Platform Typing & Submitting (23s -> 93s)
    if (elapsedMs >= STEP_B_END_MS) {
      if (!scrolledMilestonesRef.current.has('step-c-enter')) {
        scrolledMilestonesRef.current.add('step-c-enter');
        setPostViewMode('preview');
        step3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      const platformOffsetMs = elapsedMs - STEP_B_END_MS;
      const currentPlatformIdx = Math.min(
        PLATFORM_ORDER.length - 1,
        Math.floor(platformOffsetMs / PLATFORM_SLOT_MS)
      );
      const currentPlatform = PLATFORM_ORDER[currentPlatformIdx];
      const slotElapsed = platformOffsetMs - currentPlatformIdx * PLATFORM_SLOT_MS;

      setActivePlatform((prev) =>
        prev === currentPlatform ? prev : currentPlatform
      );

      // Smoothly frame the platform preview card when entering each platform
      const startScrollKey = `platform-start-${currentPlatformIdx}`;
      if (!scrolledMilestonesRef.current.has(startScrollKey)) {
        scrolledMilestonesRef.current.add(startScrollKey);
        clearScrollTimer();
        scrollTimerRef.current = window.setTimeout(
          () => {
            previewCardRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          },
          currentPlatformIdx === 0 ? 450 : 120
        );
      }

      // Gentle mid-body scroll nudge so typing caret stays comfortably visible
      const midBodyKey = `platform-mid-${currentPlatformIdx}`;
      if (
        slotElapsed >= 6_200 &&
        slotElapsed < BODY_PHASE_END_MS &&
        !scrolledMilestonesRef.current.has(midBodyKey)
      ) {
        scrolledMilestonesRef.current.add(midBodyKey);
        scrollSubmitBarIfNeeded(false);
      }

      // Ensure Submit button is clearly centered right before clicking Submit
      const submitScrollKey = `platform-submit-${currentPlatformIdx}`;
      if (
        slotElapsed >= BODY_PHASE_END_MS - 200 &&
        !scrolledMilestonesRef.current.has(submitScrollKey)
      ) {
        scrolledMilestonesRef.current.add(submitScrollKey);
        scrollSubmitBarIfNeeded(true);
      }

      // Publish each platform live at the exact moment clicking-submit completes
      PLATFORM_ORDER.forEach((platform, idx) => {
        const submitDoneAt =
          STEP_B_END_MS + idx * PLATFORM_SLOT_MS + SUBMIT_CLICK_END_MS;
        if (
          elapsedMs >= submitDoneAt &&
          !runPublishedThisRunRef.current.has(platform)
        ) {
          runPublishedThisRunRef.current.add(platform);

          // Mark draft as published in Studio UI
          setDrafts((prev) =>
            prev.map((d) =>
              d.platform === platform ? { ...d, status: 'published' } : d
            )
          );

          const draftForPlatform = nextDrafts.find(
            (d) => d.platform === platform
          );
          const dedupeKey = `${runPresetIdRef.current}:${platform}`;
          if (draftForPlatform && !globalPublishedKeysRef.current.has(dedupeKey)) {
            globalPublishedKeysRef.current.add(dedupeKey);
            const newPosts = buildActivityPostsForDraft(
              draftForPlatform,
              runPresetIdRef.current,
              nextParsed.title,
              Date.now() + idx
            );
            if (newPosts.length > 0) {
              onPublishDrafts(newPosts);
            }
          }

          const traceKey = `platform-pub-${platform}`;
          if (!loggedMilestonesRef.current.has(traceKey)) {
            loggedMilestonesRef.current.add(traceKey);
            const selectedForPlat = draftForPlatform
              ? draftForPlatform.groups.filter((g) => g.selected).length
              : 1;
            setTraceLog((prev) => [
              ...prev,
              {
                id: `${traceKey}-${Date.now()}`,
                time: formatTraceTime(submitDoneAt),
                agent: `post-${platform}`,
                message: `Submitted & Live on ${draftForPlatform?.platformLabel || platform} (${selectedForPlat} CT target${selectedForPlat === 1 ? '' : 's'})`,
              },
            ]);
          }
        }
      });
    }

    // 4. Step D: Completion Summary (~93s -> 95s)
    if (elapsedMs >= STEP_C_END_MS) {
      setPublishedBanner({
        count: totalSelectedCount,
        roleTitle: nextParsed.title,
      });
    }

    if (elapsedMs >= TOTAL_DEMO_MS) {
      setDirectorStatus('completed');
      onAutomationStateChange(false);
    }
  }, [
    clearScrollTimer,
    directorStatus,
    elapsedMs,
    onAutomationStateChange,
    onPublishDrafts,
    scrollSubmitBarIfNeeded,
  ]);

  // React to pending automation runs triggered from Dashboard or Top Header "Run Demo"
  useEffect(() => {
    if (pendingAutomationRun) {
      onConsumeAutomationRun?.();
      lastTriggerRef.current = automationTrigger;
      lastPresetRef.current = activePresetId;
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      startLiveAgentDirector(preset.linkedInRawText, preset.id);
    }
  }, [
    pendingAutomationRun,
    onConsumeAutomationRun,
    automationTrigger,
    activePresetId,
    startLiveAgentDirector,
  ]);

  // React to top header "Run Demo" trigger when already mounted on Post Jobs
  useEffect(() => {
    if (automationTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = automationTrigger;
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      const textToUse =
        rawLinkedInText.trim().length > 20
          ? rawLinkedInText
          : preset.linkedInRawText;
      startLiveAgentDirector(textToUse, preset.id);
    }
  }, [
    automationTrigger,
    activePresetId,
    rawLinkedInText,
    startLiveAgentDirector,
  ]);

  // React to manual sample preset clicks inside Step 1 (instant responsive switch without hijacking scroll)
  useEffect(() => {
    if (activePresetId !== lastPresetRef.current) {
      lastPresetRef.current = activePresetId;
      const preset = JOB_PRESETS.find((p) => p.id === activePresetId);
      if (preset) {
        clearScrollTimer();
        setDirectorStatus('idle');
        setElapsedMs(0);
        onAutomationStateChange(false);

        const nextParsed = parseLinkedInPost(preset.linkedInRawText);
        const nextDrafts = generatePlatformDrafts(
          preset.linkedInRawText,
          nextParsed
        );
        runTargetTextRef.current = preset.linkedInRawText;
        runParsedRef.current = nextParsed;
        runDraftsRef.current = nextDrafts;
        runPresetIdRef.current = preset.id;

        setRawLinkedInText(preset.linkedInRawText);
        setParsedJob(nextParsed);
        setDrafts(nextDrafts);
        setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: 'completed' })));
        setTraceLog(buildInitialTrace(nextParsed, nextDrafts));
        setPublishedBanner(null);
      }
    }
  }, [activePresetId, clearScrollTimer, onAutomationStateChange]);

  const handleSkipStep = () => {
    if (!isDirectorActive) return;
    const nextMilestone = SKIP_MILESTONES_MS.find((m) => m > elapsedMs + 150);
    if (nextMilestone !== undefined) {
      setElapsedMs(nextMilestone);
      if (directorStatus === 'paused') {
        setDirectorStatus('running');
      }
    } else {
      setElapsedMs(TOTAL_DEMO_MS);
    }
  };

  const handleTogglePause = () => {
    if (directorStatus === 'running') {
      setDirectorStatus('paused');
    } else if (directorStatus === 'paused') {
      setDirectorStatus('running');
    }
  };

  const handleNavigateCandidatesClick = () => {
    if (onNavigateCandidates) {
      onNavigateCandidates();
      return;
    }
    const navButtons = Array.from(
      document.querySelectorAll('nav[aria-label="Main navigation"] button')
    );
    const candBtn = navButtons.find((btn) =>
      btn.textContent?.toLowerCase().includes('candidates')
    ) as HTMLButtonElement | undefined;
    candBtn?.click();
  };

  const handleManualPlatformSelect = (platform: PlatformKey) => {
    if (isDirectorActive) {
      stopDirectorAndRestore(true);
    }
    setActivePlatform(platform);
  };

  const handleManualViewModeChange = (mode: 'preview' | 'edit') => {
    if (isDirectorActive) {
      stopDirectorAndRestore(true);
    }
    setPostViewMode(mode);
  };

  const handleTextareaFocusOrClick = () => {
    if (isDirectorActive) {
      stopDirectorAndRestore(true);
      return;
    }
    if (!demoMode) return;
    if (rawLinkedInText.trim().length === 0) {
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      setRawLinkedInText(preset.linkedInRawText);
    }
  };

  const handleCopyPost = (draft: PlatformDraft) => {
    const fullCopy = `${draft.headline}\n\n${draft.body}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fullCopy).catch(() => {
        // Ignore clipboard errors in restricted previews
      });
    }
    setCopiedPlatform(draft.platform);
    window.setTimeout(() => {
      setCopiedPlatform((current) =>
        current === draft.platform ? null : current
      );
    }, 1800);
  };

  const handleUpdateDraftField = (
    platform: PlatformKey,
    field: 'headline' | 'body',
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.platform === platform ? { ...d, [field]: value } : d))
    );
  };

  const handleToggleGroup = (platform: PlatformKey, groupId: string) => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.platform === platform
          ? {
              ...d,
              groups: d.groups.map((g) =>
                g.id === groupId ? { ...g, selected: !g.selected } : g
              ),
            }
          : d
      )
    );
  };

  const handleToggleAllGroupsForPlatform = (
    platform: PlatformKey,
    selectAll: boolean
  ) => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.platform === platform
          ? {
              ...d,
              groups: d.groups.map((g) => ({ ...g, selected: selectAll })),
            }
          : d
      )
    );
  };

  const totalSelectedGroups = useMemo(
    () =>
      drafts.reduce(
        (sum, d) => sum + d.groups.filter((g) => g.selected).length,
        0
      ),
    [drafts]
  );

  const handlePublishSelected = () => {
    if (totalSelectedGroups === 0 || isPublishing) return;
    if (isDirectorActive) {
      stopDirectorAndRestore(true);
    }
    setIsPublishing(true);

    window.setTimeout(() => {
      const nowStamp = Date.now();
      const newActivityPosts: ActivityPost[] = [];

      drafts.forEach((draft, dIdx) => {
        const dedupeKey = `${activePresetId}:${draft.platform}`;
        if (globalPublishedKeysRef.current.has(dedupeKey)) {
          return;
        }
        const chosen = draft.groups.filter((g) => g.selected);
        if (chosen.length > 0) {
          globalPublishedKeysRef.current.add(dedupeKey);
          newActivityPosts.push(
            ...buildActivityPostsForDraft(
              draft,
              activePresetId,
              parsedJob.title,
              nowStamp + dIdx
            )
          );
        }
      });

      setDrafts((prev) =>
        prev.map((d) =>
          d.groups.some((g) => g.selected) ? { ...d, status: 'published' } : d
        )
      );
      if (newActivityPosts.length > 0) {
        onPublishDrafts(newActivityPosts);
      }
      setPublishedBanner({
        count: totalSelectedGroups,
        roleTitle: parsedJob.title,
      });
      setIsPublishing(false);
    }, 550);
  };

  const activeDraft =
    drafts.find((d) => d.platform === activePlatform) || drafts[0];

  // Derive liveAgentState for the currently displayed PlatformPostMockup
  const liveAgentState: LiveAgentState | undefined = useMemo(() => {
    if (!isDirectorActive) return undefined;
    if (elapsedMs < STEP_B_END_MS) return undefined;

    if (elapsedMs >= STEP_C_END_MS) {
      return {
        active: true,
        stage: 'submitted',
        headlineProgress: 1,
        bodyProgress: 1,
        algorithmKeywordBadge: getAlgorithmKeywordBadge(
          activePlatform,
          parsedJob
        ),
      };
    }

    const platformOffsetMs = elapsedMs - STEP_B_END_MS;
    const currentIdx = Math.min(
      PLATFORM_ORDER.length - 1,
      Math.floor(platformOffsetMs / PLATFORM_SLOT_MS)
    );
    const currentPlatform = PLATFORM_ORDER[currentIdx];

    if (activePlatform !== currentPlatform) {
      return undefined;
    }

    const slotElapsed = platformOffsetMs - currentIdx * PLATFORM_SLOT_MS;
    const badge = getAlgorithmKeywordBadge(currentPlatform, parsedJob);

    if (slotElapsed < HEADLINE_PHASE_MS) {
      return {
        active: true,
        stage: 'typing-headline',
        headlineProgress: Math.max(0.02, slotElapsed / HEADLINE_PHASE_MS),
        bodyProgress: 0,
        algorithmKeywordBadge: badge,
      };
    }

    if (slotElapsed < BODY_PHASE_END_MS) {
      const bodyElapsed = slotElapsed - HEADLINE_PHASE_MS;
      const bodyDur = BODY_PHASE_END_MS - HEADLINE_PHASE_MS;
      return {
        active: true,
        stage: 'typing-body',
        headlineProgress: 1,
        bodyProgress: Math.max(0.01, bodyElapsed / bodyDur),
        algorithmKeywordBadge: badge,
      };
    }

    if (slotElapsed < SUBMIT_CLICK_END_MS) {
      return {
        active: true,
        stage: 'clicking-submit',
        headlineProgress: 1,
        bodyProgress: 1,
        algorithmKeywordBadge: badge,
      };
    }

    return {
      active: true,
      stage: 'submitted',
      headlineProgress: 1,
      bodyProgress: 1,
      algorithmKeywordBadge: badge,
    };
  }, [activePlatform, elapsedMs, isDirectorActive, parsedJob]);

  // Derive clear real-time narration for the Floating Bento Director Bar
  const directorNarration = useMemo(() => {
    if (directorStatus === 'completed' || elapsedMs >= STEP_C_END_MS) {
      return `All 5 Platforms Posted Across ${totalSelectedGroups} CT Groups (1:35)`;
    }
    if (elapsedMs < STEP_A_END_MS) {
      return "AI Agent reading Matt's LinkedIn job post for Trumbull, CT...";
    }
    if (elapsedMs < STEP_B_END_MS) {
      const agentIdx = Math.min(
        4,
        Math.floor((elapsedMs - STEP_A_END_MS) / AGENT_STEP_MS)
      );
      const step = steps[agentIdx];
      return step
        ? `Agent ${agentIdx + 1}/5 (${step.label}): ${step.runningNote}`
        : 'Analyzing role & matching Fairfield County trade groups...';
    }

    const platformOffsetMs = elapsedMs - STEP_B_END_MS;
    const currentIdx = Math.min(
      PLATFORM_ORDER.length - 1,
      Math.floor(platformOffsetMs / PLATFORM_SLOT_MS)
    );
    const currentPlatform = PLATFORM_ORDER[currentIdx];
    const slotElapsed = platformOffsetMs - currentIdx * PLATFORM_SLOT_MS;
    const stage: LiveAgentState['stage'] =
      slotElapsed < HEADLINE_PHASE_MS
        ? 'typing-headline'
        : slotElapsed < BODY_PHASE_END_MS
          ? 'typing-body'
          : slotElapsed < SUBMIT_CLICK_END_MS
            ? 'clicking-submit'
            : 'submitted';
    const currentDraft = drafts.find((d) => d.platform === currentPlatform);
    return getPlatformNarration(currentPlatform, currentIdx, stage, currentDraft);
  }, [directorStatus, drafts, elapsedMs, steps, totalSelectedGroups]);

  const runningStep = steps.find((s) => s.status === 'running');
  const licenseSummary = parsedJob.licenses.slice(0, 2).join('/');
  const liveStatusLine = isDirectorActive
    ? elapsedMs < STEP_A_END_MS
      ? "Reading Matt's LinkedIn job post for Trumbull, CT..."
      : runningStep
        ? runningStep.runningNote
        : directorNarration
    : `Found ${licenseSummary} + ${parsedJob.payRange} · Matched ${totalSelectedGroups} real CT groups · Ready to post`;

  const progressPct = Math.min(100, (elapsedMs / TOTAL_DEMO_MS) * 100);
  const showFloatingDirectorBar = directorStatus !== 'idle';

  return (
    <div className={`space-y-5 ${showFloatingDirectorBar ? 'pb-24' : ''}`}>
      {/* Compact Notion Editorial Header Strip */}
      <section className="overflow-hidden rounded-[24px] border border-[#EFEFEF] bg-white px-6 py-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F6F6] px-3 py-1 text-[11.5px] font-medium text-[#6F767E]">
              <Sparkles className="h-3 w-3 text-[#111111]" />
              <span>One Paste · Five CT Trade Channels</span>
            </span>
            <h2 className="text-[20px] font-bold tracking-tight text-[#111111]">
              Turn one LinkedIn job ad into native local CT posts
            </h2>
            <p className="max-w-[580px] text-[13px] leading-relaxed text-[#6F767E]">
              Paste your job post once—5 AI agents extract CT licenses, map real
              Trumbull &amp; Shelton groups, type every native post live, and hit
              submit automatically.
            </p>
          </div>
          <img
            src="./assets/notion-hiring-crew.jpg"
            alt="MVP local trade hiring studio illustration"
            className="hidden h-24 w-36 shrink-0 object-contain mix-blend-multiply md:block"
          />
        </div>
      </section>

      {/* STEP 1: Paste LinkedIn Job Post */}
      <section
        ref={step1Ref}
        className={`scroll-mt-24 rounded-[24px] border bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all ${
          isDirectorActive && elapsedMs < STEP_A_END_MS
            ? 'border-emerald-300 ring-2 ring-emerald-500/15'
            : 'border-[#EFEFEF]'
        }`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[16px] font-semibold tracking-tight text-[#111111]">
              1. Paste a LinkedIn job post
            </h2>
            {isDirectorActive && elapsedMs < STEP_A_END_MS && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span>AI reading job post...</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
            <span className="mr-1 text-[#6F767E]">Try sample:</span>
            {JOB_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                    isSelected
                      ? 'bg-[#1A1D1F] text-white shadow-sm'
                      : 'border border-[#E5E7EB] bg-white text-[#6F767E] hover:border-[#D0D4D9] hover:text-[#111111]'
                  }`}
                >
                  {SAMPLE_LABELS[preset.id] || preset.title}
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          id="linkedin-jd-input"
          rows={5}
          value={rawLinkedInText}
          onFocus={handleTextareaFocusOrClick}
          onClick={handleTextareaFocusOrClick}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (pasted && pasted.trim().length > 20) {
              window.setTimeout(() => startLiveAgentDirector(pasted), 60);
            }
          }}
          onChange={(e) => {
            if (isDirectorActive) {
              stopDirectorAndRestore(true);
            }
            setRawLinkedInText(e.target.value);
          }}
          placeholder="Paste a LinkedIn job post here — or pick a sample above to watch the AI Agent work live."
          className="w-full rounded-[18px] border border-[#EBEBEB] bg-[#F8F8F8] px-4 py-3.5 text-[13.5px] leading-relaxed text-[#111111] placeholder:text-[#8C939B] transition-colors focus:border-[#1A1D1F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/5"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F6F6] px-3.5 py-1.5 text-[12.5px] font-medium text-[#6F767E]">
            <MapPin className="h-3.5 w-3.5 text-[#6F767E]" />
            <span>Trumbull, CT · 25 mi radius</span>
          </div>

          <button
            type="button"
            onClick={() => startLiveAgentDirector(rawLinkedInText)}
            disabled={isDirectorActive}
            className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13.5px] font-medium text-white shadow-sm transition-all hover:bg-black active:scale-[0.98] disabled:cursor-wait disabled:opacity-75"
          >
            {isDirectorActive ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                <span>AI Agent Working Live...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Watch Live AI Agent (~1:35)</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* STEP 2: Clean Visual Backend Agent Stepper */}
      <section
        ref={step2Ref}
        className={`scroll-mt-24 rounded-[24px] border bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all ${
          isDirectorActive &&
          elapsedMs >= STEP_A_END_MS &&
          elapsedMs < STEP_B_END_MS
            ? 'border-emerald-300 ring-2 ring-emerald-500/15'
            : 'border-[#EFEFEF]'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold tracking-tight text-[#111111]">
            2. AI Agent Progress
          </h2>

          <button
            type="button"
            onClick={() => setShowTrace((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#6F767E] transition-colors hover:border-[#D5D8DC] hover:text-[#111111]"
          >
            <span>{showTrace ? 'Hide agent trace' : 'Show agent trace'}</span>
            {showTrace ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* 5-Step Horizontal Progress Line */}
        <div className="mt-5 overflow-x-auto pb-1">
          <div className="flex min-w-[600px] items-center">
            {steps.map((step, idx) => {
              const isDone = step.status === 'completed';
              const isActive = step.status === 'running';
              const isLast = idx === steps.length - 1;

              return (
                <Fragment key={step.id}>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
                        isDone
                          ? 'bg-[#22C55E] text-white shadow-[0_4px_12px_rgba(34,197,94,0.28)]'
                          : isActive
                            ? 'border-2 border-[#1A1D1F] bg-[#F4F4F4] text-[#111111] shadow-[0_0_0_4px_rgba(34,197,94,0.16)]'
                            : 'border border-[#EBEBEB] bg-[#F8F8F8] text-[#8C939B]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        step.step
                      )}
                    </span>
                    <span
                      className={`whitespace-nowrap text-[13px] transition-colors ${
                        isActive
                          ? 'font-semibold text-[#111111]'
                          : isDone
                            ? 'font-semibold text-[#111111]'
                            : 'font-medium text-[#8C939B]'
                      }`}
                    >
                      {step.step}. {step.label}
                    </span>
                  </div>

                  {!isLast && (
                    <div className="mx-3 h-[2px] flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isDone ? 'w-full bg-[#22C55E]' : 'w-0 bg-[#22C55E]'
                        }`}
                      />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>

        {/* Clean 1-Line Live Status Readout */}
        <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#F6F6F6] px-4 py-3 text-[13px] text-[#4B5563]">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              isDirectorActive
                ? 'animate-live-dot bg-[#10B981]'
                : 'bg-[#22C55E]'
            }`}
          />
          <span className="truncate font-medium text-[#111111]">
            {liveStatusLine}
          </span>
        </div>

        {/* Optional Collapsed-by-Default Agent Trace */}
        {showTrace && (
          <div className="mt-4 space-y-1.5 rounded-[18px] border border-[#EBEBEB] bg-[#F8F8F8] p-4 font-mono text-[11.5px] text-[#4B5563]">
            {traceLog.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-2.5 leading-relaxed"
              >
                <span className="shrink-0 tabular-nums text-[#8C939B]">
                  {entry.time}
                </span>
                <span className="shrink-0 font-semibold text-[#0E6BB5]">
                  {entry.agent}
                </span>
                <span className="text-[#4B5563]">{entry.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Published Confirmation Notice */}
      {publishedBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-emerald-200 bg-[#ECFDF3] px-5 py-4">
          <div className="flex items-center gap-2.5 text-[13.5px] text-emerald-950">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>
              Posted across all 5 platforms to{' '}
              <span className="font-semibold">
                {publishedBanner.count} CT communities
              </span>{' '}
              for {publishedBanner.roleTitle}.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNavigateActivity}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-[#15803D] shadow-sm transition-colors hover:bg-emerald-50"
            >
              <span>View in Activity</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNavigateCandidatesClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#166534]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>See Top Candidates</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Platform-Organized Posts (One Platform at a Time) */}
      <section
        ref={step3Ref}
        className={`scroll-mt-24 rounded-[24px] border bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all ${
          isDirectorActive && elapsedMs >= STEP_B_END_MS
            ? 'border-emerald-300 ring-2 ring-emerald-500/15'
            : 'border-[#EFEFEF]'
        }`}
      >
        {/* Clean Header + Bento Pill Platform Tabs */}
        <div className="border-b border-[#F2F2F2] px-6 pb-4 pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-semibold tracking-tight text-[#111111]">
                3. Review &amp; post by platform
              </h2>
              {isDirectorActive && elapsedMs >= STEP_B_END_MS && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>Live Typing &amp; Auto-Submitting</span>
                </span>
              )}
            </div>
            <span className="rounded-full bg-[#F6F6F6] px-3 py-1 text-[12px] font-medium tabular-nums text-[#6F767E]">
              {totalSelectedGroups} CT groups selected
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {PLATFORM_TABS.map((tab) => {
              const isSelected = activePlatform === tab.id;
              const draftForTab = drafts.find((d) => d.platform === tab.id);
              const count = draftForTab
                ? draftForTab.groups.filter((g) => g.selected).length
                : 0;
              const isPublished = draftForTab?.status === 'published';
              const isTypingNow =
                isDirectorActive &&
                elapsedMs >= STEP_B_END_MS &&
                elapsedMs < STEP_C_END_MS &&
                isSelected &&
                !isPublished;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleManualPlatformSelect(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-all ${
                    isSelected
                      ? 'bg-[#1A1D1F] text-white shadow-sm'
                      : 'bg-[#F6F6F6] text-[#6F767E] hover:bg-[#ECECEC] hover:text-[#111111]'
                  }`}
                >
                  {isTypingNow && (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  )}
                  {isPublished && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-emerald-400' : 'text-[#22C55E]'
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-white text-[#6F767E]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Platform Body */}
        {activeDraft && (
          <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-12">
            {/* Left (7 cols): Platform Preview / Edit Text Toggle, Actions, 2-Line Why */}
            <div className="space-y-5 lg:col-span-7">
              {/* Clean 2-Option Segmented Pill Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Post view mode"
                  className="inline-flex rounded-full bg-[#F4F4F4] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={postViewMode === 'preview'}
                    onClick={() => handleManualViewModeChange('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                      postViewMode === 'preview'
                        ? 'bg-white text-[#111111] shadow-sm'
                        : 'text-[#6F767E] hover:text-[#111111]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Platform Preview</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={postViewMode === 'edit'}
                    onClick={() => handleManualViewModeChange('edit')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                      postViewMode === 'edit'
                        ? 'bg-white text-[#111111] shadow-sm'
                        : 'text-[#6F767E] hover:text-[#111111]'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Text</span>
                  </button>
                </div>

                <span className="text-[12px] text-[#8C939B]">
                  {liveAgentState?.active
                    ? 'AI Agent typing live inside native UI'
                    : postViewMode === 'preview'
                      ? 'Exact native UI · MVP branded'
                      : 'Edits sync live to preview'}
                </span>
              </div>

              {postViewMode === 'preview' ? (
                <div
                  ref={previewCardRef}
                  className={`scroll-mt-24 rounded-[20px] border p-3 transition-all sm:p-4 ${
                    liveAgentState?.active
                      ? 'border-emerald-200 bg-[#F3F8F5]'
                      : 'border-[#EFEFEF] bg-[#F6F6F6]'
                  }`}
                >
                  <PlatformPostMockup
                    draft={activeDraft}
                    liveAgentState={liveAgentState}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor={`headline-${activeDraft.platform}`}
                      className="mb-1.5 block text-[12px] font-medium text-[#6F767E]"
                    >
                      Headline
                    </label>
                    <input
                      id={`headline-${activeDraft.platform}`}
                      type="text"
                      value={activeDraft.headline}
                      onChange={(e) =>
                        handleUpdateDraftField(
                          activeDraft.platform,
                          'headline',
                          e.target.value
                        )
                      }
                      className="w-full rounded-2xl border border-[#EBEBEB] bg-white px-4 py-2.5 text-[14px] font-medium text-[#111111] transition-colors focus:border-[#1A1D1F] focus:outline-none focus:ring-2 focus:ring-black/5"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`body-${activeDraft.platform}`}
                      className="mb-1.5 block text-[12px] font-medium text-[#6F767E]"
                    >
                      Ready-to-post body
                    </label>
                    <textarea
                      id={`body-${activeDraft.platform}`}
                      rows={10}
                      value={activeDraft.body}
                      onChange={(e) =>
                        handleUpdateDraftField(
                          activeDraft.platform,
                          'body',
                          e.target.value
                        )
                      }
                      className="w-full rounded-2xl border border-[#EBEBEB] bg-white px-4 py-3 text-[13.5px] leading-relaxed text-[#111111] transition-colors focus:border-[#1A1D1F] focus:outline-none focus:ring-2 focus:ring-black/5"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyPost(activeDraft)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#FAFAFA]"
                >
                  {copiedPlatform === activeDraft.platform ? (
                    <>
                      <ClipboardCheck className="h-3.5 w-3.5 text-[#15803D]" />
                      <span className="text-[#15803D]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#6F767E]" />
                      <span>Copy Post</span>
                    </>
                  )}
                </button>

                <a
                  href={`./previews/${activeDraft.platform}-post.png`}
                  download={`${activeDraft.platform}-post.png`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#FAFAFA]"
                >
                  <Download className="h-3.5 w-3.5 text-[#6F767E]" />
                  <span>Download Image</span>
                </a>

                <button
                  type="button"
                  onClick={handlePublishSelected}
                  disabled={totalSelectedGroups === 0 || isPublishing}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Posting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Auto-Post</span>
                    </>
                  )}
                </button>
              </div>

              {/* Concise 2-Line Callout */}
              <div className="rounded-2xl bg-[#F6F6F6] px-4 py-3.5">
                <div className="text-[12.5px] font-semibold text-[#111111]">
                  Why this works on {activeDraft.platformLabel}
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#6F767E]">
                  {activeDraft.algorithmWhy}
                </p>
              </div>
            </div>

            {/* Right (5 cols): Clean Verified CT Communities List */}
            <div className="lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#111111]">
                  Verified CT communities
                </h3>
                <div className="flex items-center gap-2 text-[12px]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleAllGroupsForPlatform(activeDraft.platform, true)
                    }
                    className="font-semibold text-[#111111] hover:underline"
                  >
                    All
                  </button>
                  <span className="text-[#D4D6D9]">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleAllGroupsForPlatform(
                        activeDraft.platform,
                        false
                      )
                    }
                    className="font-medium text-[#6F767E] hover:text-[#111111]"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#F2F2F2] overflow-hidden rounded-[20px] border border-[#EFEFEF] bg-white">
                {activeDraft.groups.map((group) => (
                  <label
                    key={group.id}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors hover:bg-[#F8F8F8]"
                  >
                    <input
                      type="checkbox"
                      checked={group.selected}
                      onChange={() =>
                        handleToggleGroup(activeDraft.platform, group.id)
                      }
                      aria-label={`Select ${group.name}`}
                      className="mt-0.5 h-4 w-4 cursor-pointer rounded border-[#D0D4D9] accent-[#1A1D1F] focus:ring-[#1A1D1F]"
                    />
                    <div className="min-w-0 flex-1">
                      <a
                        href={group.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#111111] hover:underline"
                      >
                        <span className="truncate">{group.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#8C939B]" />
                      </a>
                      <p className="mt-0.5 text-[12px] text-[#6F767E]">
                        {group.members} · {group.distanceFromTrumbull}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sleek Floating Bento AI Director Bar (aligned cleanly clear of bottom-right toasts) */}
      {showFloatingDirectorBar && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-1/2 z-40 w-[min(94vw,700px)] -translate-x-1/2 rounded-2xl px-4 py-2.5 text-white shadow-2xl ring-1 backdrop-blur-md transition-all sm:rounded-full lg:left-[268px] lg:translate-x-0 ${
            directorStatus === 'completed'
              ? 'bg-[#12261C]/95 ring-emerald-400/35'
              : 'bg-[#1A1D1F]/95 ring-white/10'
          }`}
        >
          {directorStatus === 'completed' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="h-3 w-3 stroke-[2.8]" />
                </span>
                <span className="truncate text-[12px] font-semibold text-white">
                  All 5 Posted · {totalSelectedGroups} CT Groups (1:35)
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onNavigateActivity}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#111111] transition-colors hover:bg-neutral-100"
                >
                  <span>View Live in Activity</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleNavigateCandidatesClick}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-400"
                >
                  <Users className="h-3 w-3" />
                  <span>See Top Candidates</span>
                </button>
                <button
                  type="button"
                  onClick={() => startLiveAgentDirector(runTargetTextRef.current)}
                  title="Replay Live AI Agent"
                  aria-label="Replay Live AI Agent"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDirectorStatus('idle')}
                  title="Close Director Bar"
                  aria-label="Close Director Bar"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              {/* Left + Center: Status Dot, Clock, Narration & Hairline Progress */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      directorStatus === 'paused'
                        ? 'bg-amber-400'
                        : 'animate-pulse bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                    }`}
                  />
                  <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
                    {formatClock(elapsedMs)} / 1:35
                  </span>
                  <span className="truncate text-[12px] font-medium text-white/95">
                    {directorNarration}
                  </span>
                </div>
                <div className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="h-full rounded-full bg-emerald-400 transition-[width] duration-150"
                  />
                </div>
              </div>

              {/* Right: Crisp Minimalist Controls */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/20"
                >
                  {directorStatus === 'paused' ? (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))
                  }
                  title="Toggle playback speed"
                  className={`inline-flex items-center rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold tabular-nums transition-colors ${
                    speedMultiplier === 2
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white/12 text-white hover:bg-white/20'
                  }`}
                >
                  {speedMultiplier}x
                </button>

                <button
                  type="button"
                  onClick={handleSkipStep}
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <span>Skip</span>
                  <SkipForward className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => stopDirectorAndRestore(false)}
                  title="Stop Live AI Agent"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11.5px] font-semibold text-white/80 transition-colors hover:bg-red-500/80 hover:text-white"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
