import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  ListChecks,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import {
  ActivityPost,
  ParsedJobSummary,
  PlatformDraft,
  PlatformKey,
} from '../types';
import { JOB_PRESETS, MVP_COMPANY } from '../data/mvpData';
import { generatePlatformDrafts, parseLinkedInPost } from '../utils/copyGenerator';

export interface JobStudioViewProps {
  demoMode: boolean;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  automationTrigger: number;
  onAutomationStateChange: (running: boolean) => void;
  onPublishDrafts: (newPosts: ActivityPost[]) => void;
  onNavigateActivity: () => void;
}

type StageStatus = 'idle' | 'queued' | 'running' | 'completed';

interface AgentStage {
  id: string;
  step: number;
  name: string;
  shortRole: string;
  status: StageStatus;
  durationMs: number;
  summary: string;
}

interface TraceEntry {
  id: string;
  time: string;
  agent: string;
  message: string;
  tone: 'info' | 'success' | 'metric';
}

type HubTab = 'all' | PlatformKey;

const PLATFORM_TABS: { id: HubTab; label: string; dotColor?: string }[] = [
  { id: 'all', label: 'All Platforms' },
  { id: 'reddit', label: 'Reddit', dotColor: '#FF4500' },
  { id: 'facebook', label: 'Facebook Groups', dotColor: '#1877F2' },
  { id: 'indeed', label: 'Indeed', dotColor: '#2164F3' },
  { id: 'linkedin', label: 'LinkedIn', dotColor: '#0A66C2' },
  { id: 'local', label: 'CT Local & Trade', dotColor: '#0E6BB5' },
];

const INITIAL_STAGES: AgentStage[] = [
  {
    id: 'parser',
    step: 1,
    name: 'JD & License Parser',
    shortRole: 'Extracts CT licenses, pay band & perks',
    status: 'completed',
    durationMs: 284,
    summary: 'Parsed pay range, CT credentials & non-PE differentiators',
  },
  {
    id: 'scout',
    step: 2,
    name: 'CT Locality & Real Group Scout',
    shortRole: 'Maps Fairfield County groups around 06611',
    status: 'completed',
    durationMs: 392,
    summary: 'Ranked 20 verified CT & trade communities by Trumbull distance',
  },
  {
    id: 'copywriter',
    step: 3,
    name: 'Platform Algorithm Copywriter',
    shortRole: 'Tailors wording to each feed algorithm',
    status: 'completed',
    durationMs: 468,
    summary: 'Generated 5 native drafts tuned for Reddit, FB, Indeed, LI & Local',
  },
  {
    id: 'screener',
    step: 4,
    name: 'Job Screening Q&A Builder',
    shortRole: 'Pins weighted dealbreaker checks',
    status: 'completed',
    durationMs: 245,
    summary: 'Built weighted screening gate attached to Quick-Apply & SMS',
  },
  {
    id: 'matcher',
    step: 5,
    name: 'Historical Candidate Matcher',
    shortRole: 'Applies Fairfield County retention DNA',
    status: 'completed',
    durationMs: 311,
    summary: 'Calibrated <22 min commute & hydronics scoring weights',
  },
];

const SHORT_PRESET_TITLES: Record<string, string> = {
  'job-hvac-s2': 'HVAC S-2 Tech',
  'job-plumber-p2': 'Plumber P-2',
  'job-apprentice': 'Apprentice',
};

function buildInitialTrace(parsed: ParsedJobSummary, drafts: PlatformDraft[]): TraceEntry[] {
  const totalSelected = drafts.reduce(
    (sum, d) => sum + d.groups.filter((g) => g.selected).length,
    0
  );
  return [
    {
      id: 'init-1',
      time: '00:00.284',
      agent: 'jd-license-parser',
      message: `Detected "${parsed.title}" · Pay: ${parsed.payRange} · Credentials: [${parsed.licenses.join(', ')}]`,
      tone: 'info',
    },
    {
      id: 'init-2',
      time: '00:00.676',
      agent: 'ct-locality-scout',
      message: `Geo-fenced 25 mi around 383 Unity Rd (Trumbull 06611) -> Selected ${totalSelected} high-intent CT & trade communities`,
      tone: 'info',
    },
    {
      id: 'init-3',
      time: '00:01.144',
      agent: 'algo-copywriter',
      message: `Compiled 5 platform-native variants (avg algorithm fit: 95/100) with zero corporate HR phrasing`,
      tone: 'metric',
    },
    {
      id: 'init-4',
      time: '00:01.389',
      agent: 'screening-qa-builder',
      message: `Attached ${parsed.screeningQuestions.length} weighted screening questions to Job Listing inbox & Indeed Quick-Apply`,
      tone: 'info',
    },
    {
      id: 'init-5',
      time: '00:01.700',
      agent: 'historical-matcher',
      message: `Synced Fairfield County HVAC retention weights (2.4x retention <22 min commute) — ready to publish`,
      tone: 'success',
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
  const [activeHubTab, setActiveHubTab] = useState<HubTab>('reddit');

  const [stages, setStages] = useState<AgentStage[]>(INITIAL_STAGES);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [totalMs, setTotalMs] = useState<number>(1700);
  const [traceLog, setTraceLog] = useState<TraceEntry[]>(() =>
    buildInitialTrace(initialParsed, initialDrafts)
  );
  const [showTrace, setShowTrace] = useState<boolean>(false);
  const [showScreeningPreview, setShowScreeningPreview] = useState<boolean>(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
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
      setShowTrace(true);
      onAutomationStateChange(true);

      const nextParsed = parseLinkedInPost(effectiveText);
      const nextDrafts = generatePlatformDrafts(effectiveText, nextParsed);
      const totalSelectedCount = nextDrafts.reduce(
        (sum, d) => sum + d.groups.filter((g) => g.selected).length,
        0
      );

      const stepDurations = [295, 380, 460, 265, 320];

      setStages(
        INITIAL_STAGES.map((s) => ({
          ...s,
          status: 'queued',
          durationMs: 0,
        }))
      );
      setTotalMs(0);
      setTraceLog([
        {
          id: `t-start-${Date.now()}`,
          time: '00:00.012',
          agent: 'orchestrator',
          message: `Ingested LinkedIn job post (${effectiveText.length} chars) · Dispatching 5 specialized hiring agents...`,
          tone: 'info',
        },
      ]);

      const stepMessages: { agent: string; message: string; summary: string; tone: TraceEntry['tone'] }[] = [
        {
          agent: 'jd-license-parser',
          message: `Extracted "${nextParsed.title}" · Pay: ${nextParsed.payRange} · Credentials: [${nextParsed.licenses.join(', ')}]`,
          summary: `${nextParsed.licenses.length} CT credentials & pay band locked`,
          tone: 'info',
        },
        {
          agent: 'ct-locality-scout',
          message: `Mapped ${totalSelectedCount} verified local CT groups within 0–26 min of 383 Unity Rd (Trumbull 06611)`,
          summary: `${totalSelectedCount} real CT & trade groups prioritized`,
          tone: 'info',
        },
        {
          agent: 'algo-copywriter',
          message: `Wrote 5 platform-native posts (Reddit anti-PE hook, FB neighbor tag, Indeed salary index, LinkedIn founder story, Local trade board)`,
          summary: '5 algorithm-tuned posts generated (avg 95/100 fit)',
          tone: 'metric',
        },
        {
          agent: 'screening-qa-builder',
          message: `Compiled ${nextParsed.screeningQuestions.length} weighted dealbreaker questions pinned to job inbox & Quick-Apply`,
          summary: `${nextParsed.screeningQuestions.length} weighted screening Q&As pinned`,
          tone: 'info',
        },
        {
          agent: 'historical-matcher',
          message: `Applied Fairfield County retention DNA (<22 min commute = 2.4x tenure) · All campaigns ready to publish`,
          summary: 'Fairfield County retention & license weights synced',
          tone: 'success',
        },
      ];

      let cumulativeDelay = 60;
      let cumulativeLoggedMs = 0;

      stepDurations.forEach((dur, idx) => {
        const startTimer = window.setTimeout(() => {
          setStages((prev) =>
            prev.map((s, i) =>
              i === idx ? { ...s, status: 'running', durationMs: Math.round(dur * 0.45) } : s
            )
          );
        }, cumulativeDelay);
        timersRef.current.push(startTimer);

        cumulativeDelay += dur;
        cumulativeLoggedMs += dur;
        const finishedMs = cumulativeLoggedMs;

        const finishTimer = window.setTimeout(() => {
          const formattedTime = `00:0${(finishedMs / 1000).toFixed(3)}`;
          setStages((prev) =>
            prev.map((s, i) =>
              i === idx
                ? {
                    ...s,
                    status: 'completed',
                    durationMs: dur,
                    summary: stepMessages[idx].summary,
                  }
                : s
            )
          );
          setTotalMs(finishedMs);
          setTraceLog((prev) => [
            ...prev,
            {
              id: `t-${idx}-${Date.now()}`,
              time: formattedTime,
              agent: stepMessages[idx].agent,
              message: stepMessages[idx].message,
              tone: stepMessages[idx].tone,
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

  // React to top DemoModeBar "Watch Live Agent Automation" trigger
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

  // React to preset changes from DemoModeBar or inline selector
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

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {
        // Ignore clipboard errors in restricted previews
      });
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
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

  const handleResetDraft = (platform: PlatformKey) => {
    const fresh = generatePlatformDrafts(rawLinkedInText, parsedJob).find(
      (d) => d.platform === platform
    );
    if (!fresh) return;
    setDrafts((prev) =>
      prev.map((d) =>
        d.platform === platform
          ? { ...d, headline: fresh.headline, body: fresh.body }
          : d
      )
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

  const totalAvailableGroups = useMemo(
    () => drafts.reduce((sum, d) => sum + d.groups.length, 0),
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
        // Push up to 2 highest-match selected communities per platform into Activity so Activity feels rich & realistic without flooding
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
                text: `Published with ${draft.algorithmScore}/100 algorithm fit for ${group.name}. Monitoring incoming comments & DMs automatically.`,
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
    }, 650);
  };

  const activeSingleDraft =
    activeHubTab === 'all'
      ? null
      : drafts.find((d) => d.platform === activeHubTab) || drafts[0];

  const completedCount = stages.filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* SECTION 1: LinkedIn Paste Field + 5-Stage Backend Multi-Agent Pipeline */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-card">
        {/* Top Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#0E6BB5]">
                <FileText className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                LinkedIn Job Description Intake
              </h2>
              {demoMode && (
                <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Demo Auto-Populate On
                </span>
              )}
            </div>
            <p className="mt-1 text-[12.5px] text-slate-500">
              Paste your LinkedIn job post once — our 5 backend agents extract CT licenses, map real Fairfield County groups, and tailor copy for every platform algorithm.
            </p>
          </div>

          {/* Preset Pills inside Card */}
          <div className="flex flex-wrap items-center gap-1.5">
            {JOB_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    selected
                      ? 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5]'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {SHORT_PRESET_TITLES[preset.id] || preset.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paste Textarea & Action Bar */}
        <div className="p-5">
          <div className="relative">
            <label
              htmlFor="linkedin-jd-input"
              className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-slate-700"
            >
              <span>Source LinkedIn Job Post (editable — paste any role)</span>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="tabular-nums">{rawLinkedInText.length} chars</span>
                {rawLinkedInText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawLinkedInText('');
                      demoFocusTriggeredRef.current = false;
                    }}
                    className="font-medium text-slate-500 hover:text-[#DC1B16]"
                  >
                    Clear field
                  </button>
                )}
              </div>
            </label>
            <textarea
              id="linkedin-jd-input"
              rows={6}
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
              placeholder="Paste any LinkedIn job description here — or in Demo Mode, click inside this box to auto-load a real MVP Plumbing & Heating role and watch all 5 agents run..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-[13px] leading-relaxed text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#0E6BB5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F9FAFB] px-2 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-[#E5E7EB]">
                <MapPin className="h-3 w-3 text-[#DC1B16]" />
                Geo-Center: 383 Unity Rd, Trumbull 06611
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F9FAFB] px-2 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-[#E5E7EB]">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Zero corporate fluff · Verified CT Groups
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const preset =
                    JOB_PRESETS.find((p) => p.id === activePresetId) ||
                    JOB_PRESETS[0];
                  setRawLinkedInText(preset.linkedInRawText);
                  runAutomationPipeline(preset.linkedInRawText);
                }}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#0E6BB5]" />
                <span>Load Sample &amp; Run Agents</span>
              </button>

              <button
                type="button"
                onClick={() => runAutomationPipeline(rawLinkedInText)}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-[12.5px] font-semibold text-white shadow-subtle transition-colors hover:bg-slate-800 disabled:cursor-wait disabled:opacity-75"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Running 5 Agents...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" />
                    <span>Run 5-Agent Pipeline</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 5-Stage Backend Multi-Agent Automation Pipeline */}
          <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isRunning ? 'animate-live-dot bg-[#0E6BB5]' : 'bg-emerald-500'
                  }`}
                />
                <span className="text-[12.5px] font-semibold text-[#0F172A]">
                  Backend Multi-Agent Automation Pipeline
                </span>
                <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-600 ring-1 ring-[#E5E7EB]">
                  {isRunning
                    ? `Executing ${completedCount}/5 agents...`
                    : `5/5 Complete · ${totalMs.toLocaleString()}ms`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowTrace((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Terminal className="h-3.5 w-3.5 text-slate-500" />
                <span>{showTrace ? 'Hide Backend Trace' : 'Inspect Backend Trace'}</span>
                {showTrace ? (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
            </div>

            {/* 5 Stage Stepper Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {stages.map((stage) => {
                const isStageRunning = stage.status === 'running';
                const isStageDone = stage.status === 'completed';

                return (
                  <div
                    key={stage.id}
                    className={`relative flex flex-col justify-between rounded-lg border p-3 transition-all ${
                      isStageRunning
                        ? 'border-[#0E6BB5] bg-white ring-2 ring-[#0E6BB5]/15'
                        : isStageDone
                          ? 'border-[#E5E7EB] bg-white'
                          : 'border-dashed border-slate-200 bg-white/60 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                          Agent 0{stage.step}
                        </span>
                        {isStageRunning ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#0E6BB5]">
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            {stage.durationMs}ms
                          </span>
                        ) : isStageDone ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-emerald-700">
                            <Check className="h-2.5 w-2.5" />
                            {stage.durationMs}ms
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-400">
                            queued
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 text-[12.5px] font-semibold leading-snug text-[#0F172A]">
                        {stage.name}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {isStageDone ? stage.summary : stage.shortRole}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extracted Signal Badges Strip */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Extracted Signals:
                </span>
                <span className="inline-flex items-center rounded-md bg-[#0F172A] px-2 py-0.5 text-[11.5px] font-semibold text-white">
                  {parsedJob.title}
                </span>
                <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  {parsedJob.payRange}
                </span>
                {parsedJob.licenses.map((lic) => (
                  <span
                    key={lic}
                    className="inline-flex items-center rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11.5px] font-medium text-[#0E6BB5] ring-1 ring-inset ring-[#0E6BB5]/20"
                  >
                    {lic}
                  </span>
                ))}
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] font-medium text-slate-700">
                  {parsedJob.workType}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowScreeningPreview((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0E6BB5] hover:text-[#09528D]"
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>
                  {parsedJob.screeningQuestions.length} Auto-Generated Screening Q&amp;As
                </span>
                {showScreeningPreview ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {/* Expandable Generated Screening Q&A Preview */}
            {showScreeningPreview && (
              <div className="mt-2.5 rounded-lg border border-[#E5E7EB] bg-white p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold text-[#0F172A]">
                    Auto-Pinned Screening Questions for This Listing (synced to Indeed Quick-Apply &amp; Messages Inbox)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Weighted for Fairfield County HVAC/Plumbing fit
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {parsedJob.screeningQuestions.map((sq, i) => (
                    <div
                      key={sq.id}
                      className="flex items-start justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2"
                    >
                      <div className="text-[12px] text-slate-700">
                        <span className="mr-1.5 font-semibold text-[#0E6BB5]">
                          Q{i + 1}.
                        </span>
                        {sq.question}
                      </div>
                      <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-slate-600 ring-1 ring-[#E5E7EB]">
                        {sq.weight}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Expandable Live Backend Execution Log / Trace */}
            {showTrace && (
              <div className="mt-2.5 overflow-hidden rounded-lg border border-slate-800 bg-[#0F172A] font-mono text-[11.5px] text-slate-200">
                <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2 text-[11px] text-slate-400">
                  <span>mvp-hiring-os :: live-agent-trace (Trumbull 06611 worker)</span>
                  <span className="tabular-nums text-emerald-400">
                    {isRunning ? 'STREAMING' : 'READY'}
                  </span>
                </div>
                <div className="max-h-44 space-y-1.5 overflow-y-auto px-3.5 py-2.5">
                  {traceLog.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="shrink-0 tabular-nums text-slate-500">
                        [{entry.time}]
                      </span>
                      <span className="shrink-0 text-sky-400">
                        [{entry.agent}]
                      </span>
                      <span
                        className={
                          entry.tone === 'success'
                            ? 'text-emerald-300'
                            : entry.tone === 'metric'
                              ? 'text-amber-200'
                              : 'text-slate-200'
                        }
                      >
                        {entry.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Published Confirmation Banner */}
      {publishedBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-[13px] text-emerald-950">
              <span className="font-semibold">
                Published &amp; Auto-Scheduled across {publishedBanner.count} verified CT communities
              </span>{' '}
              for <span className="font-medium">{publishedBanner.roleTitle}</span>. Live engagement tracking is now active in Activity.
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateActivity}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <span>View Live in Activity</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* SECTION 2: Platform-Organized & Labeled Copy Hub */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-card">
        {/* Hub Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Platform-Organized Copy &amp; Verified CT Communities
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Every post is rewritten for its platform’s ranking algorithm and mapped to real local Connecticut communities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-[12px] tabular-nums text-slate-700">
              <span className="font-semibold text-[#0F172A]">{totalSelectedGroups}</span>{' '}
              of {totalAvailableGroups} CT communities selected
            </div>

            <button
              type="button"
              onClick={handlePublishSelected}
              disabled={totalSelectedGroups === 0 || isPublishing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC1B16] px-4 py-2 text-[12.5px] font-semibold text-white shadow-subtle transition-colors hover:bg-[#B81410] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Publish / Auto-Schedule Selected ({totalSelectedGroups})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Platform Filter Tabs */}
        <div className="overflow-x-auto border-b border-[#E5E7EB] bg-[#F9FAFB] px-5">
          <div className="flex items-center gap-1 pt-2">
            {PLATFORM_TABS.map((tab) => {
              const isSelected = activeHubTab === tab.id;
              const matchingDraft =
                tab.id === 'all'
                  ? null
                  : drafts.find((d) => d.platform === tab.id);
              const selectedCount = matchingDraft
                ? matchingDraft.groups.filter((g) => g.selected).length
                : totalSelectedGroups;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveHubTab(tab.id)}
                  className={`relative inline-flex shrink-0 items-center gap-2 rounded-t-lg border-x border-t px-3.5 py-2.5 text-[12.5px] font-medium transition-colors ${
                    isSelected
                      ? '-mb-px border-[#E5E7EB] bg-white font-semibold text-[#0F172A]'
                      : 'border-transparent bg-transparent text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.dotColor && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: tab.dotColor }}
                    />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                      isSelected
                        ? 'bg-[#EFF6FF] text-[#0E6BB5]'
                        : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {selectedCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hub Content Body */}
        <div className="p-5">
          {activeHubTab === 'all' ? (
            /* ALL PLATFORMS OVERVIEW GRID */
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {drafts.map((draft) => {
                const selectedGroups = draft.groups.filter((g) => g.selected);
                const fullCopy = `${draft.headline}\n\n${draft.body}`;
                const isCopied = copiedId === `all-${draft.platform}`;

                return (
                  <div
                    key={draft.platform}
                    className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-4 transition-colors hover:border-slate-300"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: draft.badgeColor }}
                          />
                          <span className="text-[13.5px] font-semibold text-[#0F172A]">
                            {draft.platformLabel}
                          </span>
                          {draft.status === 'published' && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              Published
                            </span>
                          )}
                        </div>
                        <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0E6BB5]">
                          {draft.algorithmScore}/100 Algo Fit
                        </span>
                      </div>

                      <div className="mt-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                        <div className="text-[12.5px] font-semibold text-[#0F172A]">
                          {draft.headline}
                        </div>
                        <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-[12px] leading-relaxed text-slate-600">
                          {draft.body}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {draft.bestTime}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {draft.estimatedReach}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {selectedGroups.slice(0, 4).map((g) => (
                          <span
                            key={g.id}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            <Check className="h-3 w-3 text-emerald-600" />
                            {g.name}
                          </span>
                        ))}
                        {selectedGroups.length > 4 && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            +{selectedGroups.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(`all-${draft.platform}`, fullCopy)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        {isCopied ? (
                          <>
                            <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied Post</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-slate-500" />
                            <span>Copy Wording</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveHubTab(draft.platform)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0E6BB5] hover:text-[#09528D]"
                      >
                        <span>Edit Copy &amp; Groups ({draft.groups.length})</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* DEDICATED PLATFORM EDITOR + ALGORITHM PANEL + VERIFIED CT COMMUNITIES */
            activeSingleDraft && (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Left Column (7 cols): Editable Platform Copy */}
                <div className="space-y-4 xl:col-span-7">
                  {/* Platform Meta Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-semibold text-white"
                        style={{ backgroundColor: activeSingleDraft.badgeColor }}
                      >
                        {activeSingleDraft.platformLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11.5px] font-semibold tabular-nums text-[#0E6BB5] ring-1 ring-[#E5E7EB]">
                        <TrendingUp className="h-3.5 w-3.5" />
                        {activeSingleDraft.algorithmScore}/100 Algorithm Score
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11.5px] font-medium text-slate-700 ring-1 ring-[#E5E7EB]">
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                        Optimal: {activeSingleDraft.bestTime}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResetDraft(activeSingleDraft.platform)}
                        title="Reset to AI-generated copy"
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `draft-${activeSingleDraft.platform}`,
                            `${activeSingleDraft.headline}\n\n${activeSingleDraft.body}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#0E6BB5] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#09528D]"
                      >
                        {copiedId === `draft-${activeSingleDraft.platform}` ? (
                          <>
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Post</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Editable Headline */}
                  <div>
                    <label
                      htmlFor={`headline-${activeSingleDraft.platform}`}
                      className="mb-1 block text-[12px] font-semibold text-slate-700"
                    >
                      Platform-Optimized Headline / Hook
                    </label>
                    <input
                      id={`headline-${activeSingleDraft.platform}`}
                      type="text"
                      value={activeSingleDraft.headline}
                      onChange={(e) =>
                        handleUpdateDraftField(
                          activeSingleDraft.platform,
                          'headline',
                          e.target.value
                        )
                      }
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[13.5px] font-semibold text-[#0F172A] focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
                    />
                  </div>

                  {/* Editable Body */}
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor={`body-${activeSingleDraft.platform}`}
                        className="text-[12px] font-semibold text-slate-700"
                      >
                        Editable Post Body (Tailored for {activeSingleDraft.platformLabel})
                      </label>
                      <span className="text-[11px] tabular-nums text-slate-400">
                        Est. Reach: {activeSingleDraft.estimatedReach}
                      </span>
                    </div>
                    <textarea
                      id={`body-${activeSingleDraft.platform}`}
                      rows={13}
                      value={activeSingleDraft.body}
                      onChange={(e) =>
                        handleUpdateDraftField(
                          activeSingleDraft.platform,
                          'body',
                          e.target.value
                        )
                      }
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-3 text-[13px] leading-relaxed text-[#0F172A] focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
                    />
                  </div>

                  {/* Tags / Keywords Row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Platform Tags:
                    </span>
                    {activeSingleDraft.hashtagsOrTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11.5px] font-medium text-slate-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Column (5 cols): Algorithm Why + Verified Real CT Communities */}
                <div className="space-y-4 xl:col-span-5">
                  {/* Why This Thrives on Platform's Algorithm */}
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#0E6BB5]" />
                      <h3 className="text-[13px] font-semibold text-[#0F172A]">
                        Why This Thrives on {activeSingleDraft.platformLabel}’s Algorithm
                      </h3>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600">
                      {activeSingleDraft.algorithmWhy}
                    </p>

                    <div className="mt-3 space-y-2">
                      {activeSingleDraft.signals.map((sig) => (
                        <div
                          key={sig.label}
                          className="flex items-start gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <div className="text-[12px] leading-snug">
                            <span className="font-semibold text-[#0F172A]">
                              {sig.label}:
                            </span>{' '}
                            <span className="text-slate-600">{sig.detail}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Verified Real CT Communities Checklist */}
                  <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                    <div className="flex items-center justify-between gap-2 pb-3">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-[13px] font-semibold text-[#0F172A]">
                            Verified Real CT Communities
                          </h3>
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            100% Real Links
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-slate-500">
                          {
                            activeSingleDraft.groups.filter((g) => g.selected)
                              .length
                          }{' '}
                          of {activeSingleDraft.groups.length} selected for{' '}
                          {MVP_COMPANY.name}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-[11.5px] font-medium">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleAllGroupsForPlatform(
                              activeSingleDraft.platform,
                              true
                            )
                          }
                          className="text-[#0E6BB5] hover:underline"
                        >
                          All
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleAllGroupsForPlatform(
                              activeSingleDraft.platform,
                              false
                            )
                          }
                          className="text-slate-500 hover:underline"
                        >
                          None
                        </button>
                      </div>
                    </div>

                    <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                      {activeSingleDraft.groups.map((group) => {
                        const groupCopyId = `grp-${group.id}`;
                        const isGrpCopied = copiedId === groupCopyId;
                        return (
                          <div
                            key={group.id}
                            className={`rounded-lg border p-3 transition-colors ${
                              group.selected
                                ? 'border-[#0E6BB5]/40 bg-[#EFF6FF]/25'
                                : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={group.selected}
                                onChange={() =>
                                  handleToggleGroup(
                                    activeSingleDraft.platform,
                                    group.id
                                  )
                                }
                                aria-label={`Select ${group.name}`}
                                className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 text-[#0E6BB5] focus:ring-[#0E6BB5]"
                              />

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <a
                                      href={group.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0F172A] hover:text-[#0E6BB5] hover:underline"
                                    >
                                      <span>{group.name}</span>
                                      <ExternalLink className="h-3 w-3 text-slate-400" />
                                    </a>
                                  </div>
                                  <span className="rounded bg-white px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-[#0E6BB5] ring-1 ring-[#E5E7EB]">
                                    {group.matchScore}% match
                                  </span>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
                                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                                    <Users className="h-3 w-3 text-slate-400" />
                                    {group.members}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3 text-[#DC1B16]" />
                                    {group.distanceFromTrumbull}
                                  </span>
                                </div>

                                <p className="mt-1.5 text-[11.5px] leading-snug text-slate-600">
                                  {group.postingRule}
                                </p>

                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10.5px] font-medium text-slate-600 ring-1 ring-[#E5E7EB]">
                                    <Clock className="h-2.5 w-2.5 text-amber-600" />
                                    {group.recommendedWindow}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(
                                        groupCopyId,
                                        `${activeSingleDraft.headline}\n\n${activeSingleDraft.body}`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    {isGrpCopied ? (
                                      <>
                                        <Check className="h-3 w-3 text-emerald-600" />
                                        <span className="text-emerald-700">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3 text-slate-400" />
                                        <span>Copy for Group</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
