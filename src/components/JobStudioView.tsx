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
  Pencil,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  ActivityPost,
  ParsedJobSummary,
  PlatformDraft,
  PlatformKey,
} from '../types';
import { JOB_PRESETS } from '../data/mvpData';
import { generatePlatformDrafts, parseLinkedInPost } from '../utils/copyGenerator';
import { PlatformPostMockup } from './PlatformPostMockup';

export interface JobStudioViewProps {
  demoMode: boolean;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  automationTrigger: number;
  onAutomationStateChange: (running: boolean) => void;
  onPublishDrafts: (newPosts: ActivityPost[]) => void;
  onNavigateActivity: () => void;
}

type StageStatus = 'queued' | 'running' | 'completed';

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

const INITIAL_STEPS: AgentStep[] = [
  {
    id: 'parser',
    step: 1,
    label: 'Parse Role',
    runningNote: 'Extracting CT licenses, pay band, and core perks...',
    status: 'completed',
  },
  {
    id: 'scout',
    step: 2,
    label: 'Find CT Groups',
    runningNote: 'Matching verified communities within 25 mi of Trumbull...',
    status: 'completed',
  },
  {
    id: 'copywriter',
    step: 3,
    label: 'Write Copy',
    runningNote: 'Tailoring posts for Reddit, Facebook, Indeed, LinkedIn & Local CT...',
    status: 'completed',
  },
  {
    id: 'screener',
    step: 4,
    label: 'Build Questions',
    runningNote: 'Generating screening questions for your inbox...',
    status: 'completed',
  },
  {
    id: 'matcher',
    step: 5,
    label: 'Match Techs',
    runningNote: 'Syncing Fairfield County commute & license weights...',
    status: 'completed',
  },
];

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
      time: '00:00.28',
      agent: 'parse-role',
      message: `Detected "${parsed.title}" · ${parsed.payRange} · ${parsed.licenses.join(', ')}`,
    },
    {
      id: 'init-2',
      time: '00:00.67',
      agent: 'find-ct-groups',
      message: `Matched ${totalSelected} verified communities around Trumbull, CT (25 mi radius)`,
    },
    {
      id: 'init-3',
      time: '00:01.14',
      agent: 'write-copy',
      message: `Drafted 5 platform-native posts tuned for local trade engagement`,
    },
    {
      id: 'init-4',
      time: '00:01.39',
      agent: 'build-questions',
      message: `Pinned ${parsed.screeningQuestions.length} screening questions to Messages & Quick-Apply`,
    },
    {
      id: 'init-5',
      time: '00:01.70',
      agent: 'match-techs',
      message: `Fairfield County retention & license scoring active — ready to post`,
    },
  ];
}

export function JobStudioView({
  demoMode,
  activePresetId,
  onSelectPreset,
  automationTrigger,
  onAutomationStateChange,
  onPublishDrafts,
  onNavigateActivity,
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
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [traceLog, setTraceLog] = useState<TraceEntry[]>(() =>
    buildInitialTrace(initialParsed, initialDrafts)
  );
  const [showTrace, setShowTrace] = useState<boolean>(false);

  const [copiedPlatform, setCopiedPlatform] = useState<PlatformKey | null>(null);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishedBanner, setPublishedBanner] = useState<{
    count: number;
    roleTitle: string;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const demoFocusTriggeredRef = useRef<boolean>(false);
  const lastTriggerRef = useRef<number>(automationTrigger);
  const lastPresetRef = useRef<string>(activePresetId);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, [clearScheduledTimers]);

  const runAutomationPipeline = useCallback(
    (sourceText: string) => {
      const effectiveText =
        sourceText.trim().length > 12
          ? sourceText
          : (JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0])
              .linkedInRawText;

      if (sourceText.trim().length <= 12) {
        setRawLinkedInText(effectiveText);
      }

      clearScheduledTimers();
      setPublishedBanner(null);
      setIsRunning(true);
      onAutomationStateChange(true);

      const nextParsed = parseLinkedInPost(effectiveText);
      const nextDrafts = generatePlatformDrafts(effectiveText, nextParsed);
      const totalSelectedCount = nextDrafts.reduce(
        (sum, d) => sum + d.groups.filter((g) => g.selected).length,
        0
      );

      const stepDurations = [300, 380, 440, 280, 320];

      setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: 'queued' })));
      setTraceLog([
        {
          id: `t-start-${Date.now()}`,
          time: '00:00.01',
          agent: 'orchestrator',
          message: `Reading LinkedIn post (${effectiveText.length} chars) and running 5 agents...`,
        },
      ]);

      const stepTraceMessages: { agent: string; message: string }[] = [
        {
          agent: 'parse-role',
          message: `Found ${nextParsed.licenses.join(' / ')} · ${nextParsed.payRange} for "${nextParsed.title}"`,
        },
        {
          agent: 'find-ct-groups',
          message: `Matched ${totalSelectedCount} verified CT & trade communities around Trumbull`,
        },
        {
          agent: 'write-copy',
          message: `Generated 5 platform-native drafts for Reddit, Facebook, Indeed, LinkedIn & Local CT`,
        },
        {
          agent: 'build-questions',
          message: `Created ${nextParsed.screeningQuestions.length} screening questions for Messages & Quick-Apply`,
        },
        {
          agent: 'match-techs',
          message: `Synced local commute & license weights — ready to post`,
        },
      ];

      let cumulativeDelay = 60;
      let cumulativeLoggedMs = 0;

      stepDurations.forEach((dur, idx) => {
        const startTimer = window.setTimeout(() => {
          setSteps((prev) =>
            prev.map((s, i) => (i === idx ? { ...s, status: 'running' } : s))
          );
        }, cumulativeDelay);
        timersRef.current.push(startTimer);

        cumulativeDelay += dur;
        cumulativeLoggedMs += dur;
        const finishedMs = cumulativeLoggedMs;

        const finishTimer = window.setTimeout(() => {
          const formattedTime = `00:0${(finishedMs / 1000).toFixed(2)}`;
          setSteps((prev) =>
            prev.map((s, i) => (i === idx ? { ...s, status: 'completed' } : s))
          );
          setTraceLog((prev) => [
            ...prev,
            {
              id: `t-${idx}-${Date.now()}`,
              time: formattedTime,
              agent: stepTraceMessages[idx].agent,
              message: stepTraceMessages[idx].message,
            },
          ]);

          if (idx === 0) {
            setParsedJob(nextParsed);
          }
          if (idx === 2) {
            setDrafts(nextDrafts);
          }
          if (idx === stepDurations.length - 1) {
            setIsRunning(false);
            onAutomationStateChange(false);
          }
        }, cumulativeDelay);
        timersRef.current.push(finishTimer);
      });
    },
    [activePresetId, clearScheduledTimers, onAutomationStateChange]
  );

  // React to top header "Run Demo" trigger
  useEffect(() => {
    if (automationTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = automationTrigger;
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      const textToUse =
        rawLinkedInText.trim().length > 20
          ? rawLinkedInText
          : preset.linkedInRawText;
      setRawLinkedInText(textToUse);
      runAutomationPipeline(textToUse);
    }
  }, [automationTrigger, activePresetId, rawLinkedInText, runAutomationPipeline]);

  // React to sample preset clicks
  useEffect(() => {
    if (activePresetId !== lastPresetRef.current) {
      lastPresetRef.current = activePresetId;
      const preset = JOB_PRESETS.find((p) => p.id === activePresetId);
      if (preset) {
        setRawLinkedInText(preset.linkedInRawText);
        runAutomationPipeline(preset.linkedInRawText);
      }
    }
  }, [activePresetId, runAutomationPipeline]);

  const handleTextareaFocusOrClick = () => {
    if (!demoMode || isRunning) return;
    if (rawLinkedInText.trim().length === 0) {
      const preset =
        JOB_PRESETS.find((p) => p.id === activePresetId) || JOB_PRESETS[0];
      setRawLinkedInText(preset.linkedInRawText);
      runAutomationPipeline(preset.linkedInRawText);
      demoFocusTriggeredRef.current = true;
    } else if (!demoFocusTriggeredRef.current) {
      demoFocusTriggeredRef.current = true;
      runAutomationPipeline(rawLinkedInText);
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
    setIsPublishing(true);

    window.setTimeout(() => {
      const nowStamp = Date.now();
      const newActivityPosts: ActivityPost[] = [];

      drafts.forEach((draft) => {
        const chosen = draft.groups.filter((g) => g.selected);
        chosen.slice(0, 2).forEach((group, idx) => {
          newActivityPosts.push({
            id: `pub-${draft.platform}-${nowStamp}-${idx}`,
            jobId: activePresetId,
            jobTitle: parsedJob.title,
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
            engagementRating: Number(
              ((draft.algorithmScore / 10) * 0.96).toFixed(1)
            ),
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
          });
        });
      });

      setDrafts((prev) =>
        prev.map((d) =>
          d.groups.some((g) => g.selected) ? { ...d, status: 'published' } : d
        )
      );
      onPublishDrafts(newActivityPosts);
      setPublishedBanner({
        count: totalSelectedGroups,
        roleTitle: parsedJob.title,
      });
      setIsPublishing(false);
    }, 550);
  };

  const activeDraft =
    drafts.find((d) => d.platform === activePlatform) || drafts[0];

  const runningStep = steps.find((s) => s.status === 'running');
  const licenseSummary = parsedJob.licenses.slice(0, 2).join('/');
  const liveStatusLine = runningStep
    ? runningStep.runningNote
    : `Found ${licenseSummary} + ${parsedJob.payRange} · Matched ${totalSelectedGroups} real CT groups · Ready to post`;

  return (
    <div className="space-y-6">
      {/* STEP 1: Paste LinkedIn Job Post */}
      <section className="rounded-xl border border-[#EBEBEB] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            1. Paste a LinkedIn job post
          </h2>

          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="text-slate-400">Try sample:</span>
            {JOB_PRESETS.map((preset, idx) => {
              const isSelected = activePresetId === preset.id;
              return (
                <Fragment key={preset.id}>
                  {idx > 0 && <span className="text-slate-300">·</span>}
                  <button
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`transition-colors ${
                      isSelected
                        ? 'font-semibold text-[#0E6BB5]'
                        : 'font-medium text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    {SAMPLE_LABELS[preset.id] || preset.title}
                  </button>
                </Fragment>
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
              window.setTimeout(() => runAutomationPipeline(pasted), 60);
            }
          }}
          onChange={(e) => setRawLinkedInText(e.target.value)}
          placeholder="Paste a LinkedIn job post here — or pick a sample above to run the AI agents."
          className="w-full rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-4 py-3 text-[13.5px] leading-relaxed text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#0E6BB5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/10"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[12.5px] text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span>Trumbull, CT · 25 mi radius</span>
          </div>

          <button
            type="button"
            onClick={() => runAutomationPipeline(rawLinkedInText)}
            disabled={isRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0E6BB5] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#09528D] disabled:cursor-wait disabled:opacity-75"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Running AI Agents...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Run AI Agents</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* STEP 2: Clean Visual Backend Agent Stepper */}
      <section className="rounded-xl border border-[#EBEBEB] bg-white p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold text-[#0F172A]">
            2. AI Agent Progress
          </h2>

          <button
            type="button"
            onClick={() => setShowTrace((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-400 transition-colors hover:text-slate-700"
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
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition-all duration-300 ${
                        isDone
                          ? 'bg-emerald-500 text-white'
                          : isActive
                            ? 'border-2 border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5]'
                            : 'border border-[#EBEBEB] bg-[#FAFAFA] text-slate-400'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : isActive ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        step.step
                      )}
                    </span>
                    <span
                      className={`text-[12.5px] whitespace-nowrap transition-colors ${
                        isActive
                          ? 'font-semibold text-[#0E6BB5]'
                          : isDone
                            ? 'font-medium text-[#0F172A]'
                            : 'font-medium text-slate-400'
                      }`}
                    >
                      {step.step}. {step.label}
                    </span>
                  </div>

                  {!isLast && (
                    <div className="mx-3 h-[1.5px] flex-1 bg-[#EBEBEB]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isDone ? 'w-full bg-emerald-500' : 'w-0 bg-emerald-500'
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
        <div className="mt-5 flex items-center gap-2 border-t border-[#F3F4F6] pt-4 text-[13px] text-slate-600">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isRunning ? 'animate-live-dot bg-[#0E6BB5]' : 'bg-emerald-500'
            }`}
          />
          <span className="truncate">{liveStatusLine}</span>
        </div>

        {/* Optional Collapsed-by-Default Agent Trace */}
        {showTrace && (
          <div className="mt-4 space-y-1.5 rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] p-4 font-mono text-[11.5px] text-slate-600">
            {traceLog.map((entry) => (
              <div key={entry.id} className="flex items-start gap-2.5 leading-relaxed">
                <span className="shrink-0 tabular-nums text-slate-400">
                  {entry.time}
                </span>
                <span className="shrink-0 font-medium text-[#0E6BB5]">
                  {entry.agent}
                </span>
                <span className="text-slate-600">{entry.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Published Confirmation Notice */}
      {publishedBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-[13px] text-emerald-950">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Posted to{' '}
              <span className="font-semibold">
                {publishedBanner.count} CT communities
              </span>{' '}
              for {publishedBanner.roleTitle}.
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateActivity}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-emerald-800 hover:underline"
          >
            <span>View in Activity</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* STEP 3: Platform-Organized Posts (One Platform at a Time) */}
      <section className="rounded-xl border border-[#EBEBEB] bg-white">
        {/* Clean Header + Underline Tab Bar */}
        <div className="border-b border-[#EBEBEB] px-6 pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              3. Review &amp; post by platform
            </h2>
            <span className="text-[12.5px] tabular-nums text-slate-400">
              {totalSelectedGroups} CT groups selected
            </span>
          </div>

          <div className="-mb-px flex items-center gap-6 overflow-x-auto">
            {PLATFORM_TABS.map((tab) => {
              const isSelected = activePlatform === tab.id;
              const draftForTab = drafts.find((d) => d.platform === tab.id);
              const count = draftForTab
                ? draftForTab.groups.filter((g) => g.selected).length
                : 0;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePlatform(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-3 text-[13.5px] transition-colors ${
                    isSelected
                      ? 'border-[#0E6BB5] font-semibold text-[#0E6BB5]'
                      : 'border-transparent font-medium text-slate-500 hover:text-[#0F172A]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11.5px] tabular-nums ${
                      isSelected ? 'text-[#0E6BB5]/75' : 'text-slate-400'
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
              {/* Clean 2-Option Segmented Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Post view mode"
                  className="inline-flex rounded-lg border border-[#EBEBEB] bg-[#F5F6F8] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={postViewMode === 'preview'}
                    onClick={() => setPostViewMode('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                      postViewMode === 'preview'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Platform Preview</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={postViewMode === 'edit'}
                    onClick={() => setPostViewMode('edit')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                      postViewMode === 'edit'
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-slate-500 hover:text-[#0F172A]'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Text</span>
                  </button>
                </div>

                <span className="text-[12px] text-slate-400">
                  {postViewMode === 'preview'
                    ? 'Exact native UI · MVP branded'
                    : 'Edits sync live to preview'}
                </span>
              </div>

              {postViewMode === 'preview' ? (
                <div className="rounded-xl border border-[#EBEBEB] bg-[#F3F4F6] p-3 sm:p-4">
                  <PlatformPostMockup draft={activeDraft} />
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor={`headline-${activeDraft.platform}`}
                      className="mb-1.5 block text-[12px] font-medium text-slate-500"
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
                      className="w-full rounded-lg border border-[#EBEBEB] bg-white px-3.5 py-2.5 text-[14px] font-medium text-[#0F172A] transition-colors focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`body-${activeDraft.platform}`}
                      className="mb-1.5 block text-[12px] font-medium text-slate-500"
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
                      className="w-full rounded-lg border border-[#EBEBEB] bg-white px-3.5 py-3 text-[13.5px] leading-relaxed text-[#0F172A] transition-colors focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/10"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyPost(activeDraft)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-4 py-2 text-[13px] font-medium text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-[#FAFAFA]"
                >
                  {copiedPlatform === activeDraft.platform ? (
                    <>
                      <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                      <span>Copy Post</span>
                    </>
                  )}
                </button>

                <a
                  href={`./previews/${activeDraft.platform}-post.png`}
                  download={`${activeDraft.platform}-post.png`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-4 py-2 text-[13px] font-medium text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-[#FAFAFA]"
                >
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                  <span>Download Image</span>
                </a>

                <button
                  type="button"
                  onClick={handlePublishSelected}
                  disabled={totalSelectedGroups === 0 || isPublishing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#09528D] disabled:cursor-not-allowed disabled:opacity-50"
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
              <div className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] px-4 py-3">
                <div className="text-[12px] font-semibold text-[#0F172A]">
                  Why this works on {activeDraft.platformLabel}
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                  {activeDraft.algorithmWhy}
                </p>
              </div>
            </div>

            {/* Right (5 cols): Clean Verified CT Communities List */}
            <div className="lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[13px] font-semibold text-[#0F172A]">
                  Verified CT communities
                </h3>
                <div className="flex items-center gap-2 text-[12px]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleAllGroupsForPlatform(activeDraft.platform, true)
                    }
                    className="font-medium text-[#0E6BB5] hover:underline"
                  >
                    All
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleAllGroupsForPlatform(
                        activeDraft.platform,
                        false
                      )
                    }
                    className="font-medium text-slate-400 hover:text-slate-600"
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#F3F4F6] rounded-xl border border-[#EBEBEB] bg-white">
                {activeDraft.groups.map((group) => (
                  <label
                    key={group.id}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFA]"
                  >
                    <input
                      type="checkbox"
                      checked={group.selected}
                      onChange={() =>
                        handleToggleGroup(activeDraft.platform, group.id)
                      }
                      aria-label={`Select ${group.name}`}
                      className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 text-[#0E6BB5] focus:ring-[#0E6BB5]"
                    />
                    <div className="min-w-0 flex-1">
                      <a
                        href={group.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0F172A] hover:text-[#0E6BB5] hover:underline"
                      >
                        <span className="truncate">{group.name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                      </a>
                      <p className="mt-0.5 text-[12px] text-slate-500">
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
  );
}
