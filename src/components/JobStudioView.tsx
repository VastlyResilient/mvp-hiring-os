import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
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
  MessageSquare,
  Pencil,
  Play,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityPost,
  ParsedJobSummary,
  PlatformDraft,
  PlatformKey,
  TabId,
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
  onNavigateTab?: (tab: TabId) => void;
}

type StageStatus = 'queued' | 'running' | 'completed';
type TourStep = 1 | 2 | 3 | 4 | 5;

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

const SAMPLE_LABELS: Record<string, string> = {
  'job-hvac-s2': 'HVAC Tech',
  'job-plumber-p2': 'Plumber',
  'job-apprentice': 'Apprentice',
};

// Calm, crisp per-step animation durations (ms) before pausing for Matt
const STEP_DURATION_MS: Record<TourStep, number> = {
  1: 1_500, // Paste LinkedIn job post cleanly
  2: 2_200, // Tick 5 green checkmarks sequentially
  3: 3_200, // Type & post Reddit r/HVAC -> Submitted & Live!
  4: 3_200, // Type & post Facebook Shelton Group -> Submitted & Live!
  5: 2_200, // Publish Indeed + mark LinkedIn & Local CT all Live!
};

const AUTO_PLAY_WAIT_SECONDS = 6;

const INITIAL_STEPS: AgentStep[] = [
  {
    id: 'parser',
    step: 1,
    label: 'Parse Role',
    runningNote: 'Reading your pay ($42–$54/hr), CT S-2 license & Trumbull address...',
    status: 'completed',
  },
  {
    id: 'scout',
    step: 2,
    label: 'Find CT Groups',
    runningNote: 'Picking 17 real local groups in Trumbull, Shelton, Monroe & CT forums...',
    status: 'completed',
  },
  {
    id: 'copywriter',
    step: 3,
    label: 'Write Copy',
    runningNote: 'Rewriting each post to fit Reddit, Facebook, Indeed, LinkedIn & CT boards...',
    status: 'completed',
  },
  {
    id: 'screener',
    step: 4,
    label: 'Build Questions',
    runningNote: 'Adding CT license & commute questions so you only talk to qualified techs...',
    status: 'completed',
  },
  {
    id: 'matcher',
    step: 5,
    label: 'Match Techs',
    runningNote: 'Setting up local Fairfield County reply tracking for your Messages tab...',
    status: 'completed',
  },
];

function formatPayCompact(payRange: string): string {
  return payRange
    .replace(/\s*\/\s*hr/i, '/hr')
    .replace(/\s*[–-]\s*/g, '–')
    .trim();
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
      time: 'Step 1',
      agent: 'parse-role',
      message: `Read "${parsed.title}" · ${formatPayCompact(parsed.payRange)} · ${parsed.licenses.join(', ')}`,
    },
    {
      id: 'init-2',
      time: 'Step 2',
      agent: 'find-ct-groups',
      message: `Matched ${totalSelected} real communities around Trumbull, CT (25 mi radius)`,
    },
    {
      id: 'init-3',
      time: 'Step 3',
      agent: 'write-copy',
      message: `Drafted 5 platform-native posts tuned for local CT trade engagement`,
    },
    {
      id: 'init-4',
      time: 'Step 4',
      agent: 'build-questions',
      message: `Pinned ${parsed.screeningQuestions.length} CT license & commute questions to Quick-Apply & Messages`,
    },
    {
      id: 'init-5',
      time: 'Step 5',
      agent: 'match-techs',
      message: `Ready to publish across all 5 channels — replies route to your Messages tab`,
    },
  ];
}

function buildAgentRunningNotes(
  parsed: ParsedJobSummary,
  totalGroups: number
): string[] {
  const lic = parsed.licenses.slice(0, 2).join('/');
  const payClean = formatPayCompact(parsed.payRange);
  const qCount = parsed.screeningQuestions.length;

  return [
    `Reading ${lic} license, ${payClean} pay & Trumbull address...`,
    `Picking ${totalGroups} real local groups in Trumbull, Shelton, Monroe & CT forums...`,
    'Rewriting each post natively for Reddit, Facebook, Indeed, LinkedIn & Local CT...',
    `Adding ${qCount} CT license & commute questions to every post...`,
    'Routing incoming replies straight into your Messages tab...',
  ];
}

function getAlgorithmKeywordBadge(
  platform: PlatformKey,
  parsed: ParsedJobSummary
): string {
  const payCompact = formatPayCompact(parsed.payRange);
  const lic = parsed.licenses[0] || 'CT S-2';

  switch (platform) {
    case 'reddit':
      return `Reddit Fit: [Trumbull, CT] + "${payCompact}" + "Zero Private Equity"`;
    case 'facebook':
      return `Facebook Fit: "Tag a friend" + "383 Unity Rd" + MVP Hiring Flyer`;
    case 'indeed':
      return `Indeed Fit: "${lic}" + "${payCompact}" + "Trumbull 06611 Quick-Apply"`;
    case 'linkedin':
      return `LinkedIn Fit: "4th-Gen Family Shop" + "2-line hook"`;
    case 'local':
      return `Local CT Fit: "383 Unity Rd" + "Direct Owner Line"`;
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
        text: `Published with ${draft.algorithmScore}/100 fit for ${group.name}. Monitoring incoming comments & replies automatically.`,
        sentiment: 'high-intent',
        replied: false,
      },
    ],
  }));
}

interface GuidedCoachmarkCardProps {
  step: TourStep;
  title: string;
  body: string;
  nextLabel?: string;
  statusRunningLabel: string;
  statusDoneLabel: string;
  animDone: boolean;
  autoPlay: boolean;
  autoPlayCountdown: number | null;
  arrowOffsetClass: string;
  onToggleAutoPlay: (checked: boolean) => void;
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
  onSeeMessages: () => void;
}

function GuidedCoachmarkCard({
  step,
  title,
  body,
  nextLabel,
  statusRunningLabel,
  statusDoneLabel,
  animDone,
  autoPlay,
  autoPlayCountdown,
  arrowOffsetClass,
  onToggleAutoPlay,
  onBack,
  onNext,
  onExit,
  onSeeMessages,
}: GuidedCoachmarkCardProps) {
  return (
    <div
      role="region"
      aria-label={`Guided Demo Step ${step} of 5`}
      className="relative z-10 mb-4 rounded-2xl border-2 border-[#0E6BB5] bg-white px-5 py-4 shadow-[0_14px_36px_rgba(14,107,181,0.16)]"
    >
      {/* Top Row: Step Pill + 5 Step Dots + Live Status + Auto-play + Exit */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#0E6BB5] px-2.5 py-0.5 text-[11.5px] font-bold tracking-tight text-white">
            Step {step} of 5
          </span>

          {/* 5 Step Dots */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {([1, 2, 3, 4, 5] as TourStep[]).map((dotStep) => {
              const isCurrent = dotStep === step;
              const isCompleted = dotStep < step;
              return (
                <span
                  key={dotStep}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'w-5 bg-[#0E6BB5]'
                      : isCompleted
                        ? 'w-2 bg-[#22C55E]'
                        : 'w-2 bg-[#D6E1EC]'
                  }`}
                />
              );
            })}
          </div>

          {/* Crisp Live Visual Indicator */}
          {animDone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{statusDoneLabel}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0E6BB5]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#0E6BB5]" />
              <span>{statusRunningLabel}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1 text-[11.5px] font-medium text-[#4B5563] transition-colors hover:bg-[#F1F5F9]">
            <input
              type="checkbox"
              checked={autoPlay}
              onChange={(e) => onToggleAutoPlay(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded accent-[#0E6BB5]"
            />
            <span>Auto-play</span>
          </label>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium text-[#6F767E] transition-colors hover:bg-[#F3F4F6] hover:text-[#111111]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Plain-English Title & 2 Short Everyday Sentences */}
      <h3 className="mt-2.5 text-[17px] font-bold leading-snug tracking-tight text-[#111111]">
        {title}
      </h3>
      <p className="mt-1 max-w-[780px] text-[13.5px] leading-relaxed text-[#4B5563]">
        {body}
      </p>

      {/* Bottom Row: Back + Next / Finish Actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3">
        <div className="flex items-center gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-[12.5px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#F8F9FA]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-[12px] text-[#6F767E]">
              {autoPlay && animDone && autoPlayCountdown !== null
                ? `Auto-advancing in ${autoPlayCountdown}s...`
                : 'Paused at your pace — click Next whenever you’re ready.'}
            </span>
          )}

          {step > 1 && step < 5 && autoPlay && animDone && autoPlayCountdown !== null && (
            <span className="text-[12px] font-medium text-[#0E6BB5]">
              Next step in {autoPlayCountdown}s...
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {step === 5 ? (
            <>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111111] transition-colors hover:border-[#D0D4D9] hover:bg-[#F8F9FA]"
              >
                <span>Finish Tour</span>
              </button>
              <button
                type="button"
                onClick={onSeeMessages}
                className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-black active:scale-[0.98]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>See Who Replied in Messages →</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-black active:scale-[0.98]"
            >
              <span>{nextLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Crisp Downward CSS Triangle Pointer Arrow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[11px] h-5 w-5 rotate-45 border-b-2 border-r-2 border-[#0E6BB5] bg-white ${arrowOffsetClass}`}
      />
    </div>
  );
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
  onNavigateTab,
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

  // Calm 5-Step Guided Walkthrough State (Auto-play OFF by default)
  const [tourStep, setTourStep] = useState<TourStep | null>(null);
  const [tourRunId, setTourRunId] = useState<number>(0);
  const [stepElapsedMs, setStepElapsedMs] = useState<number>(0);
  const [stepAnimDone, setStepAnimDone] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [autoPlayCountdown, setAutoPlayCountdown] = useState<number | null>(null);

  const [copiedPlatform, setCopiedPlatform] = useState<PlatformKey | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedBanner, setPublishedBanner] = useState<{
    count: number;
    roleTitle: string;
  } | null>(null);

  // Anchor refs (each wraps the Coachmark Callout + its highlighted section card)
  const step1AnchorRef = useRef<HTMLDivElement | null>(null);
  const step2AnchorRef = useRef<HTMLDivElement | null>(null);
  const step3AnchorRef = useRef<HTMLDivElement | null>(null);

  // Stable refs for clean step execution & deduped Activity publishing
  const runTargetTextRef = useRef<string>(initialPreset.linkedInRawText);
  const runParsedRef = useRef<ParsedJobSummary>(initialParsed);
  const runDraftsRef = useRef<PlatformDraft[]>(initialDrafts);
  const runPresetIdRef = useRef<string>(activePresetId);
  const globalPublishedKeysRef = useRef<Set<string>>(new Set());
  const lastTriggerRef = useRef<number>(automationTrigger);
  const lastPresetRef = useRef<string>(activePresetId);

  const isTourActive = tourStep !== null;

  useEffect(() => {
    return () => {
      onAutomationStateChange(false);
    };
  }, [onAutomationStateChange]);

  // Publish one or more platforms into Activity (deduped across replays)
  const publishPlatformsDeduped = useCallback(
    (platforms: PlatformKey[]) => {
      const currentDrafts = runDraftsRef.current;
      const currentParsed = runParsedRef.current;
      const currentPresetId = runPresetIdRef.current;
      const nowStamp = Date.now();
      const newActivityPosts: ActivityPost[] = [];

      platforms.forEach((platform, idx) => {
        const dedupeKey = `${currentPresetId}:${platform}`;
        if (globalPublishedKeysRef.current.has(dedupeKey)) return;
        const draftForPlatform = currentDrafts.find(
          (d) => d.platform === platform
        );
        if (!draftForPlatform) return;
        globalPublishedKeysRef.current.add(dedupeKey);
        newActivityPosts.push(
          ...buildActivityPostsForDraft(
            draftForPlatform,
            currentPresetId,
            currentParsed.title,
            nowStamp + idx
          )
        );
      });

      setDrafts((prev) =>
        prev.map((d) =>
          platforms.includes(d.platform) ? { ...d, status: 'published' } : d
        )
      );

      if (newActivityPosts.length > 0) {
        onPublishDrafts(newActivityPosts);
      }
    },
    [onPublishDrafts]
  );

  // Exit guided walkthrough cleanly and restore full interactive mode
  const exitGuidedTour = useCallback(
    (preserveBanner = false) => {
      setTourStep(null);
      setStepElapsedMs(0);
      setStepAnimDone(false);
      setAutoPlayCountdown(null);
      setRawLinkedInText(runTargetTextRef.current);
      setParsedJob(runParsedRef.current);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
      if (!preserveBanner) {
        setPublishedBanner(null);
      }
      onAutomationStateChange(false);
    },
    [onAutomationStateChange]
  );

  // Start the calm 5-Step Guided Walkthrough at Step 1
  const startGuidedTour = useCallback(
    (sourceText: string, presetIdOverride?: string) => {
      const targetPresetId = presetIdOverride || activePresetId;
      const preset =
        JOB_PRESETS.find((p) => p.id === targetPresetId) || JOB_PRESETS[0];
      const effectiveText =
        sourceText.trim().length > 12 ? sourceText : preset.linkedInRawText;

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

      setPublishedBanner(null);
      setPostViewMode('preview');
      setActivePlatform('reddit');
      setParsedJob(nextParsed);
      setDrafts(nextDrafts.map((d) => ({ ...d, status: 'ready' })));
      setSteps(
        INITIAL_STEPS.map((s, idx) => ({
          ...s,
          runningNote: runningNotes[idx] || s.runningNote,
          status: 'queued',
        }))
      );
      setTraceLog(buildInitialTrace(nextParsed, nextDrafts));
      setRawLinkedInText('');
      setStepElapsedMs(0);
      setStepAnimDone(false);
      setAutoPlayCountdown(null);
      setTourStep(1);
      setTourRunId((n) => n + 1);
      onAutomationStateChange(true);
    },
    [activePresetId, onAutomationStateChange]
  );

  // Run the crisp 1.5s–3.2s visual animation for the active tour step, then pause calmly
  useEffect(() => {
    if (tourStep === null) return;

    const duration = STEP_DURATION_MS[tourStep];
    const fullText = runTargetTextRef.current;
    const currentParsed = runParsedRef.current;
    const totalSelectedCount = runDraftsRef.current.reduce(
      (sum, d) => sum + d.groups.filter((g) => g.selected).length,
      0
    );

    setStepElapsedMs(0);
    setStepAnimDone(false);
    setAutoPlayCountdown(null);

    // Prepare crisp starting visual state for this step
    if (tourStep === 1) {
      setRawLinkedInText('');
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'queued' })));
      setDrafts((prev) => prev.map((d) => ({ ...d, status: 'ready' })));
      setPublishedBanner(null);
    } else if (tourStep === 2) {
      setRawLinkedInText(fullText);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'queued' })));
      setDrafts((prev) => prev.map((d) => ({ ...d, status: 'ready' })));
      setPublishedBanner(null);
    } else if (tourStep === 3) {
      setRawLinkedInText(fullText);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
      setPostViewMode('preview');
      setActivePlatform('reddit');
      setDrafts((prev) => prev.map((d) => ({ ...d, status: 'ready' })));
      setPublishedBanner(null);
    } else if (tourStep === 4) {
      setRawLinkedInText(fullText);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
      setPostViewMode('preview');
      setActivePlatform('facebook');
      publishPlatformsDeduped(['reddit']);
      setDrafts((prev) =>
        prev.map((d) => ({
          ...d,
          status: d.platform === 'reddit' ? 'published' : 'ready',
        }))
      );
      setPublishedBanner(null);
    } else if (tourStep === 5) {
      setRawLinkedInText(fullText);
      setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
      setPostViewMode('preview');
      setActivePlatform('indeed');
      publishPlatformsDeduped(['reddit', 'facebook']);
      setDrafts((prev) =>
        prev.map((d) => ({
          ...d,
          status:
            d.platform === 'reddit' || d.platform === 'facebook'
              ? 'published'
              : 'ready',
        }))
      );
    }

    // Smooth-scroll ONCE to frame the Coachmark Callout + its highlighted card
    const rafId = window.requestAnimationFrame(() => {
      const anchorEl =
        tourStep === 1
          ? step1AnchorRef.current
          : tourStep === 2
            ? step2AnchorRef.current
            : step3AnchorRef.current;
      anchorEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    const startTime = performance.now();
    let submittedFired = false;

    const intervalId = window.setInterval(() => {
      const elapsed = Math.min(duration, performance.now() - startTime);
      setStepElapsedMs(elapsed);

      if (tourStep === 1) {
        const progress = Math.min(1, elapsed / (duration - 120));
        setRawLinkedInText(
          fullText.slice(0, Math.floor(fullText.length * progress))
        );
      } else if (tourStep === 2) {
        const slot = duration / 5;
        setSteps((prev) =>
          prev.map((s, idx) => {
            const start = idx * slot;
            const end = start + slot * 0.85;
            const nextStatus: StageStatus =
              elapsed >= end
                ? 'completed'
                : elapsed >= start
                  ? 'running'
                  : 'queued';
            return s.status === nextStatus ? s : { ...s, status: nextStatus };
          })
        );
      } else if (tourStep === 3 && elapsed >= 2_900 && !submittedFired) {
        submittedFired = true;
        publishPlatformsDeduped(['reddit']);
      } else if (tourStep === 4 && elapsed >= 2_900 && !submittedFired) {
        submittedFired = true;
        publishPlatformsDeduped(['facebook']);
      } else if (tourStep === 5 && elapsed >= 1_850 && !submittedFired) {
        submittedFired = true;
        publishPlatformsDeduped(['indeed', 'linkedin', 'local']);
        setPublishedBanner({
          count: totalSelectedCount,
          roleTitle: currentParsed.title,
        });
      }

      if (elapsed >= duration) {
        window.clearInterval(intervalId);
        if (tourStep === 1) {
          setRawLinkedInText(fullText);
        } else if (tourStep === 2) {
          setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' })));
        } else if (tourStep === 3 && !submittedFired) {
          submittedFired = true;
          publishPlatformsDeduped(['reddit']);
        } else if (tourStep === 4 && !submittedFired) {
          submittedFired = true;
          publishPlatformsDeduped(['facebook']);
        } else if (tourStep === 5 && !submittedFired) {
          submittedFired = true;
          publishPlatformsDeduped(['indeed', 'linkedin', 'local']);
          setPublishedBanner({
            count: totalSelectedCount,
            roleTitle: currentParsed.title,
          });
        }
        setStepAnimDone(true);
      }
    }, 33);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
    };
  }, [tourStep, tourRunId, publishPlatformsDeduped]);

  // Optional gentle Auto-play (OFF by default; waits 6 full seconds after step animation finishes)
  useEffect(() => {
    if (!autoPlay || !stepAnimDone || tourStep === null || tourStep >= 5) {
      setAutoPlayCountdown(null);
      return;
    }

    let remaining = AUTO_PLAY_WAIT_SECONDS;
    setAutoPlayCountdown(remaining);

    const countdownId = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(countdownId);
        setAutoPlayCountdown(null);
        setTourStep((prev) =>
          prev !== null && prev < 5 ? ((prev + 1) as TourStep) : prev
        );
      } else {
        setAutoPlayCountdown(remaining);
      }
    }, 1_000);

    return () => {
      window.clearInterval(countdownId);
    };
  }, [autoPlay, stepAnimDone, tourStep]);

  // React to pending Run Demo triggered from Dashboard or Top Header
  useEffect(() => {
    if (pendingAutomationRun) {
      onConsumeAutomationRun?.();
      lastTriggerRef.current = automationTrigger;
      lastPresetRef.current = activePresetId;
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      startGuidedTour(preset.linkedInRawText, preset.id);
    }
  }, [
    pendingAutomationRun,
    onConsumeAutomationRun,
    automationTrigger,
    activePresetId,
    startGuidedTour,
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
      startGuidedTour(textToUse, preset.id);
    }
  }, [automationTrigger, activePresetId, rawLinkedInText, startGuidedTour]);

  // React to manual sample preset clicks inside Step 1
  useEffect(() => {
    if (activePresetId !== lastPresetRef.current) {
      lastPresetRef.current = activePresetId;
      const preset = JOB_PRESETS.find((p) => p.id === activePresetId);
      if (preset) {
        setTourStep(null);
        setStepElapsedMs(0);
        setStepAnimDone(false);
        setAutoPlayCountdown(null);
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
  }, [activePresetId, onAutomationStateChange]);

  const handleGoNextStep = () => {
    if (tourStep === null) return;
    if (tourStep < 5) {
      setTourStep((tourStep + 1) as TourStep);
    } else {
      exitGuidedTour(true);
    }
  };

  const handleGoBackStep = () => {
    if (tourStep === null || tourStep <= 1) return;
    setTourStep((tourStep - 1) as TourStep);
  };

  const handleNavigateMessagesClick = () => {
    exitGuidedTour(true);
    if (onNavigateTab) {
      onNavigateTab('messages');
      return;
    }
    const navButtons = Array.from(
      document.querySelectorAll('nav[aria-label="Main navigation"] button')
    );
    const msgBtn = navButtons.find((btn) =>
      btn.textContent?.toLowerCase().includes('messages')
    ) as HTMLButtonElement | undefined;
    msgBtn?.click();
  };

  const handleNavigateCandidatesClick = () => {
    if (onNavigateCandidates) {
      onNavigateCandidates();
      return;
    }
    if (onNavigateTab) {
      onNavigateTab('candidates');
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
    // On Step 5, allow Matt to freely click through all 5 live tabs without closing the completion callout
    if (isTourActive && tourStep !== 5) {
      exitGuidedTour(true);
    }
    setActivePlatform(platform);
  };

  const handleManualViewModeChange = (mode: 'preview' | 'edit') => {
    if (isTourActive) {
      exitGuidedTour(true);
    }
    setPostViewMode(mode);
  };

  const handleTextareaFocusOrClick = () => {
    if (isTourActive) {
      exitGuidedTour(true);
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
    if (isTourActive) {
      exitGuidedTour(true);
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

  // Derive crisp live typing & submit state inside PlatformPostMockup for Steps 3, 4, and 5
  const liveAgentState: LiveAgentState | undefined = useMemo(() => {
    if (tourStep === 3 && activePlatform === 'reddit') {
      const badge = getAlgorithmKeywordBadge('reddit', parsedJob);
      if (stepElapsedMs < 700) {
        return {
          active: true,
          stage: 'typing-headline',
          headlineProgress: Math.max(0.05, stepElapsedMs / 700),
          bodyProgress: 0,
          algorithmKeywordBadge: badge,
        };
      }
      if (stepElapsedMs < 2_300) {
        return {
          active: true,
          stage: 'typing-body',
          headlineProgress: 1,
          bodyProgress: Math.max(0.03, (stepElapsedMs - 700) / 1_600),
          algorithmKeywordBadge: badge,
        };
      }
      if (stepElapsedMs < 2_900) {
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
    }

    if (tourStep === 4 && activePlatform === 'facebook') {
      const badge = getAlgorithmKeywordBadge('facebook', parsedJob);
      if (stepElapsedMs < 650) {
        return {
          active: true,
          stage: 'typing-headline',
          headlineProgress: Math.max(0.05, stepElapsedMs / 650),
          bodyProgress: 0,
          algorithmKeywordBadge: badge,
        };
      }
      if (stepElapsedMs < 2_300) {
        return {
          active: true,
          stage: 'typing-body',
          headlineProgress: 1,
          bodyProgress: Math.max(0.03, (stepElapsedMs - 650) / 1_650),
          algorithmKeywordBadge: badge,
        };
      }
      if (stepElapsedMs < 2_900) {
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
    }

    if (tourStep === 5) {
      const badge = getAlgorithmKeywordBadge(activePlatform, parsedJob);
      if (activePlatform === 'indeed') {
        if (stepElapsedMs < 500) {
          return {
            active: true,
            stage: 'typing-headline',
            headlineProgress: Math.max(0.08, stepElapsedMs / 500),
            bodyProgress: 0,
            algorithmKeywordBadge: badge,
          };
        }
        if (stepElapsedMs < 1_350) {
          return {
            active: true,
            stage: 'typing-body',
            headlineProgress: 1,
            bodyProgress: Math.max(0.05, (stepElapsedMs - 500) / 850),
            algorithmKeywordBadge: badge,
          };
        }
        if (stepElapsedMs < 1_850) {
          return {
            active: true,
            stage: 'clicking-submit',
            headlineProgress: 1,
            bodyProgress: 1,
            algorithmKeywordBadge: badge,
          };
        }
      }
      return {
        active: true,
        stage: 'submitted',
        headlineProgress: 1,
        bodyProgress: 1,
        algorithmKeywordBadge: badge,
      };
    }

    return undefined;
  }, [activePlatform, parsedJob, stepElapsedMs, tourStep]);

  const payClean = formatPayCompact(parsedJob.payRange);
  const primaryLicense = parsedJob.licenses[0] || 'CT S-2';
  const licenseSummary = parsedJob.licenses.slice(0, 2).join('/');
  const runningStep = steps.find((s) => s.status === 'running');

  const liveStatusLine =
    tourStep === 1
      ? 'Waiting for your job post in Step 1...'
      : tourStep === 2 && runningStep
        ? runningStep.runningNote
        : `Found ${licenseSummary} + ${payClean} · Matched ${totalSelectedGroups} real CT groups · Ready to post`;

  const spotlightRingClass =
    'border-[#0E6BB5] ring-2 ring-[#0E6BB5]/40 shadow-[0_0_0_6px_rgba(14,107,181,0.08)]';

  return (
    <div className="space-y-5">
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
              Paste your job post once—we find local Trumbull &amp; Shelton
              groups, rewrite each post to fit the site, and gather every reply
              so you decide who to interview.
            </p>
          </div>
          <img
            src="./assets/notion-hiring-crew.jpg"
            alt="MVP local trade hiring studio illustration"
            className="hidden h-24 w-36 shrink-0 object-contain mix-blend-multiply md:block"
          />
        </div>
      </section>

      {/* STEP 1 ANCHOR: Coachmark Step 1 + Paste LinkedIn Job Post */}
      <div ref={step1AnchorRef} className="scroll-mt-20">
        {tourStep === 1 && (
          <GuidedCoachmarkCard
            step={1}
            title="1. You only paste your job post once"
            body="Drop in the same LinkedIn or Indeed job listing you already have. You never have to rewrite it five different times by hand."
            nextLabel="Next: See It Find CT Groups →"
            statusRunningLabel="Pasting your job post..."
            statusDoneLabel="Job post filled in"
            animDone={stepAnimDone}
            autoPlay={autoPlay}
            autoPlayCountdown={autoPlayCountdown}
            arrowOffsetClass="left-12 sm:left-16"
            onToggleAutoPlay={setAutoPlay}
            onBack={handleGoBackStep}
            onNext={handleGoNextStep}
            onExit={() => exitGuidedTour(false)}
            onSeeMessages={handleNavigateMessagesClick}
          />
        )}

        <section
          className={`rounded-[24px] border bg-white p-6 transition-all duration-300 ${
            tourStep === 1
              ? spotlightRingClass
              : 'border-[#EFEFEF] shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
          }`}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-semibold tracking-tight text-[#111111]">
                1. Paste a LinkedIn job post
              </h2>
              {tourStep === 1 && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                    stepAnimDone
                      ? 'bg-[#ECFDF3] text-[#15803D]'
                      : 'bg-[#EFF6FF] text-[#0E6BB5]'
                  }`}
                >
                  {stepAnimDone ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Pasted once</span>
                    </>
                  ) : (
                    <>
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#0E6BB5]" />
                      <span>Filling in your post...</span>
                    </>
                  )}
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
                window.setTimeout(() => startGuidedTour(pasted), 60);
              }
            }}
            onChange={(e) => {
              if (isTourActive) {
                exitGuidedTour(true);
              }
              setRawLinkedInText(e.target.value);
            }}
            placeholder="Paste a LinkedIn job post here — or pick a sample above to start the 5-step guided tour."
            className="w-full rounded-[18px] border border-[#EBEBEB] bg-[#F8F8F8] px-4 py-3.5 text-[13.5px] leading-relaxed text-[#111111] placeholder:text-[#8C939B] transition-colors focus:border-[#1A1D1F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/5"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F6F6] px-3.5 py-1.5 text-[12.5px] font-medium text-[#6F767E]">
              <MapPin className="h-3.5 w-3.5 text-[#6F767E]" />
              <span>Trumbull, CT · 25 mi radius</span>
            </div>

            <button
              type="button"
              onClick={() => startGuidedTour(rawLinkedInText)}
              className="inline-flex items-center gap-2 rounded-full bg-[#1A1D1F] px-5 py-2.5 text-[13.5px] font-medium text-white shadow-sm transition-all hover:bg-black active:scale-[0.98]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{isTourActive ? 'Restart Guided Demo' : 'Start Guided Demo'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* STEP 2 ANCHOR: Coachmark Step 2 + 5-Step Progress Rail */}
      <div ref={step2AnchorRef} className="scroll-mt-20">
        {tourStep === 2 && (
          <GuidedCoachmarkCard
            step={2}
            title="2. It finds the right Connecticut groups for you"
            body={`It reads your pay (${payClean}), ${primaryLicense} license, and Trumbull address—then picks ${totalSelectedGroups} real local groups in Trumbull, Shelton, Monroe, and CT trade forums automatically.`}
            nextLabel="Next: Watch It Post on Reddit →"
            statusRunningLabel="Matching Connecticut groups..."
            statusDoneLabel={`${totalSelectedGroups} real CT groups matched`}
            animDone={stepAnimDone}
            autoPlay={autoPlay}
            autoPlayCountdown={autoPlayCountdown}
            arrowOffsetClass="left-12 sm:left-16"
            onToggleAutoPlay={setAutoPlay}
            onBack={handleGoBackStep}
            onNext={handleGoNextStep}
            onExit={() => exitGuidedTour(false)}
            onSeeMessages={handleNavigateMessagesClick}
          />
        )}

        <section
          className={`rounded-[24px] border bg-white p-6 transition-all duration-300 ${
            tourStep === 2
              ? spotlightRingClass
              : 'border-[#EFEFEF] shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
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
                              ? 'border-2 border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5] shadow-[0_0_0_4px_rgba(14,107,181,0.14)]'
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
                tourStep === 2 && !stepAnimDone
                  ? 'animate-pulse bg-[#0E6BB5]'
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
      </div>

      {/* Published Confirmation Notice (shown outside active Step 5 tour so it doesn't compete with Step 5's Coachmark) */}
      {publishedBanner && !isTourActive && (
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
              onClick={handleNavigateMessagesClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#166534]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>See Replies in Messages</span>
            </button>
            <button
              type="button"
              onClick={handleNavigateCandidatesClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-4 py-1.5 text-[12.5px] font-semibold text-[#15803D] transition-colors hover:bg-emerald-50"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Candidates</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 ANCHOR: Coachmark Steps 3, 4 & 5 + Platform-Organized Posts */}
      <div ref={step3AnchorRef} className="scroll-mt-20">
        {tourStep === 3 && (
          <GuidedCoachmarkCard
            step={3}
            title="3. It rewrites it for Reddit — and hits Post"
            body={`Reddit techs ignore stiff corporate ads. So it puts "[Trumbull, CT]" and "${payClean}" right in the title and says "Family Shop, Zero Private Equity" so local techs actually upvote and reply.`}
            nextLabel="Next: Watch Facebook Groups →"
            statusRunningLabel="Writing & posting on Reddit (r/HVAC)..."
            statusDoneLabel="Submitted & Live on r/HVAC!"
            animDone={stepAnimDone}
            autoPlay={autoPlay}
            autoPlayCountdown={autoPlayCountdown}
            arrowOffsetClass="left-14 sm:left-20"
            onToggleAutoPlay={setAutoPlay}
            onBack={handleGoBackStep}
            onNext={handleGoNextStep}
            onExit={() => exitGuidedTour(false)}
            onSeeMessages={handleNavigateMessagesClick}
          />
        )}

        {tourStep === 4 && (
          <GuidedCoachmarkCard
            step={4}
            title="4. On Facebook, it talks like a Trumbull neighbor"
            body="Instead of a dry job ad, it asks local Shelton & Trumbull families to tag a brother or friend tired of long commutes—and attaches your branded MVP Plumbing & Heating flyer."
            nextLabel="Next: Post to Indeed, LinkedIn & Local CT →"
            statusRunningLabel="Writing & posting to Shelton, CT Group..."
            statusDoneLabel="Submitted & Live on Facebook!"
            animDone={stepAnimDone}
            autoPlay={autoPlay}
            autoPlayCountdown={autoPlayCountdown}
            arrowOffsetClass="left-28 sm:left-40"
            onToggleAutoPlay={setAutoPlay}
            onBack={handleGoBackStep}
            onNext={handleGoNextStep}
            onExit={() => exitGuidedTour(false)}
            onSeeMessages={handleNavigateMessagesClick}
          />
        )}

        {tourStep === 5 && (
          <GuidedCoachmarkCard
            step={5}
            title="5. All 5 platforms are live — replies come straight to you"
            body="Every site got its own algorithm-friendly post. When local techs reply on Facebook, Reddit, Indeed, or LinkedIn, they land in your Messages tab—and you decide who to interview."
            statusRunningLabel="Publishing Indeed, LinkedIn & Local CT..."
            statusDoneLabel="All 5 platforms are Live!"
            animDone={stepAnimDone}
            autoPlay={autoPlay}
            autoPlayCountdown={autoPlayCountdown}
            arrowOffsetClass="left-16 sm:left-28"
            onToggleAutoPlay={setAutoPlay}
            onBack={handleGoBackStep}
            onNext={handleGoNextStep}
            onExit={() => exitGuidedTour(true)}
            onSeeMessages={handleNavigateMessagesClick}
          />
        )}

        <section
          className={`rounded-[24px] border bg-white transition-all duration-300 ${
            tourStep === 3 || tourStep === 4 || tourStep === 5
              ? spotlightRingClass
              : 'border-[#EFEFEF] shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
          }`}
        >
          {/* Clean Header + Bento Pill Platform Tabs */}
          <div className="border-b border-[#F2F2F2] px-6 pb-4 pt-5">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[16px] font-semibold tracking-tight text-[#111111]">
                  3. Review &amp; post by platform
                </h2>
                {liveAgentState?.active && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                      liveAgentState.stage === 'submitted'
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#EFF6FF] text-[#0E6BB5]'
                    }`}
                  >
                    {liveAgentState.stage === 'submitted' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Submitted &amp; Live!</span>
                      </>
                    ) : (
                      <>
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#0E6BB5]" />
                        <span>
                          {liveAgentState.stage === 'clicking-submit'
                            ? 'Clicking Post...'
                            : 'Typing native post...'}
                        </span>
                      </>
                    )}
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
                  liveAgentState?.active &&
                  liveAgentState.stage !== 'submitted' &&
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
            <div
              className={`grid grid-cols-1 gap-8 lg:grid-cols-12 ${
                isTourActive ? 'p-5' : 'p-6'
              }`}
            >
              {/* Left (7 cols): Platform Preview / Edit Text Toggle, Actions, 2-Line Why */}
              <div className="space-y-4 lg:col-span-7">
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
                      ? liveAgentState.stage === 'submitted'
                        ? 'Live post preview · click any tab to inspect'
                        : 'Writing live inside native site preview'
                      : postViewMode === 'preview'
                        ? 'Exact native UI · MVP branded'
                        : 'Edits sync live to preview'}
                  </span>
                </div>

                {postViewMode === 'preview' ? (
                  <div
                    className={`rounded-[20px] border p-3 transition-all sm:p-4 ${
                      liveAgentState?.active
                        ? liveAgentState.stage === 'submitted'
                          ? 'border-emerald-200 bg-[#F3FBF7]'
                          : 'border-[#0E6BB5]/25 bg-[#F5F9FD]'
                        : 'border-[#EFEFEF] bg-[#F6F6F6]'
                    }`}
                  >
                    <PlatformPostMockup
                      draft={activeDraft}
                      compact={isTourActive}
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
                        handleToggleAllGroupsForPlatform(
                          activeDraft.platform,
                          true
                        )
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
      </div>
    </div>
  );
}
