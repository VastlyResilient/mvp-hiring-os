import { Fragment, ReactNode } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Repeat2,
  Search,
  Send,
  Share2,
  Smile,
  Sparkles,
  Star,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import { PlatformDraft, PlatformKey, PostComment } from '../types';
import { MVP_COMPANY, REAL_CT_GROUPS } from '../data/mvpData';
import {
  getCommenterAvatar,
  MATT_AVATAR,
  RedditSnooAvatar,
} from '../utils/avatars';

export interface TopCommentOverride {
  author: string;
  handle: string;
  text: string;
  timestamp?: string;
}

export interface LiveAgentState {
  active: boolean;
  stage: 'typing-headline' | 'typing-body' | 'clicking-submit' | 'submitted';
  headlineProgress: number; // 0..1
  bodyProgress: number; // 0..1
  algorithmKeywordBadge?: string;
}

export interface PlatformPostMockupProps {
  draft: PlatformDraft;
  companyLogoWide?: string;
  companyLogoSquare?: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  interactionsOverride?: number;
  commentsCountOverride?: number;
  topCommentOverride?: TopCommentOverride;
  commentsOverride?: PostComment[];
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}

const DEFAULT_REDDIT_COMMENTS: PostComment[] = [
  {
    id: 'default-rd-1',
    author: 'u/CT_Hydronics88',
    handle: 'Verified Tech · CT',
    timestamp: '3h ago',
    text: 'Finally a CT contractor actually posting the hourly rate and not hiding behind "competitive pay." Are you guys running ServiceTitan or Housecall, and what’s the on-call split?',
    sentiment: 'question',
    replied: false,
  },
  {
    id: 'default-rd-2',
    author: 'u/FairfieldWrench',
    handle: 'CT S-2 Tech',
    timestamp: '6h ago',
    text: 'Can vouch for MVP — see their clean white vans around Trumbull & Fairfield all the time. Solid rep in the local supply houses.',
    sentiment: 'referral',
    replied: true,
    replyText: 'Really appreciate the kind words! Always glad to hear that from fellow local techs.',
  },
  {
    id: 'default-rd-3',
    author: 'u/MonroeHeatPump',
    handle: 'D-2 Tech · Monroe CT',
    timestamp: '9h ago',
    text: 'DM’d you — live 9 mins away in Monroe and looking to leave a PE shop.',
    sentiment: 'high-intent',
    replied: true,
    replyText: 'Got your DM Devon — just replied with Matt’s direct line!',
  },
  {
    id: 'default-rd-4',
    author: 'u/NewHavenTinKnocker',
    handle: 'CT S-2 · New Haven',
    timestamp: '1h ago',
    text: 'Wait — stocked Sprinters AND no private equity sales scripts? Send me a DM if you need a lead service tech next month.',
    sentiment: 'high-intent',
    replied: false,
  },
];

const DEFAULT_FACEBOOK_COMMENTS: PostComment[] = [
  {
    id: 'default-fb-1',
    author: 'Lisa Russo-Keller',
    handle: 'Shelton Resident',
    timestamp: '16h',
    text: 'Tagging my brother @Mike Russo!! You literally said last Sunday you wanted a local family shop closer to Huntington instead of driving to Norwalk.',
    sentiment: 'referral',
    replied: true,
    replyText: 'Thank you Lisa! Mike already texted Matt and we’re meeting tomorrow morning!',
  },
  {
    id: 'default-fb-2',
    author: 'Mike Russo',
    handle: 'Shelton, CT',
    timestamp: '14h',
    text: 'Haha thanks sis — just messaged Matt, heading down Unity Rd tomorrow morning!',
    sentiment: 'high-intent',
    replied: true,
    replyText: 'See you at 7:30 AM tomorrow Mike! Coffee will be ready.',
  },
  {
    id: 'default-fb-3',
    author: 'Dan Kowalczyk',
    handle: 'Shelton, CT',
    timestamp: '5h',
    text: 'Do you guys ever take on recent Lincoln Tech Shelton grads as helpers? My nephew just passed his EPA 608.',
    sentiment: 'question',
    replied: false,
  },
];

const DEFAULT_LINKEDIN_COMMENTS: PostComment[] = [
  {
    id: 'default-li-1',
    author: 'Anthony DeLuca',
    handle: 'Senior HVAC Tech · Trumbull, CT',
    timestamp: '1d',
    text: 'Spot on Matt. Sent you an email — live right in Nichols and tired of the Stamford commute.',
    sentiment: 'high-intent',
    replied: true,
    replyText: 'Great connecting Anthony — looking forward to our call Thursday!',
  },
  {
    id: 'default-li-2',
    author: 'Greg Torrance',
    handle: 'Custom Home Builder · Westport, CT',
    timestamp: '18h',
    text: 'Couldn’t agree more Matt. Seeing PE roll-ups ruin good mechanical shops across Fairfield County. Shared this with two senior guys in Norwalk.',
    sentiment: 'referral',
    replied: true,
    replyText: 'Thank you Greg — really appreciate the share!',
  },
];

function resolveCommentsList(
  commentsOverride: PostComment[] | undefined,
  topCommentOverride: TopCommentOverride | undefined,
  fallbackComments: PostComment[]
): PostComment[] {
  if (commentsOverride && commentsOverride.length > 0) {
    return commentsOverride;
  }
  if (topCommentOverride) {
    return [
      {
        id: 'top-comment-override',
        author: topCommentOverride.author,
        handle: topCommentOverride.handle,
        timestamp: topCommentOverride.timestamp || '1h ago',
        text: topCommentOverride.text,
        sentiment: 'question',
        replied: false,
      },
    ];
  }
  return fallbackComments;
}

function formatCompactTimestamp(timestamp?: string): string {
  if (!timestamp) return '42m';
  return timestamp.replace(/\s*ago$/i, '').trim() || '1h';
}

function formatReplyTimestamp(parentTimestamp?: string, includeAgo = false): string {
  const compact = formatCompactTimestamp(parentTimestamp).toLowerCase();
  const suffix = includeAgo ? ' ago' : '';
  const match = compact.match(/^(\d+)\s*([mhd])/);
  if (!match) return includeAgo ? 'Just now' : '1m';
  const amount = Number(match[1]);
  const unit = match[2];
  if (unit === 'd') {
    const hours = amount <= 1 ? 20 : Math.max(1, amount - 1) * 24;
    return amount <= 1 ? `${hours}h${suffix}` : `${Math.max(1, amount - 1)}d${suffix}`;
  }
  if (unit === 'h') {
    if (amount <= 1) return `35m${suffix}`;
    return `${Math.max(1, amount - 1)}h${suffix}`;
  }
  if (unit === 'm') {
    if (amount <= 3) return 'Just now';
    return `${Math.max(1, Math.floor(amount / 2))}m${suffix}`;
  }
  return `15m${suffix}`;
}

function getAuthorInitials(author: string): string {
  const cleaned = author.replace(/^u\//i, '').trim();
  if (!cleaned) return 'CT';
  const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const caps = cleaned.match(/[A-Z]/g);
  if (caps && caps.length >= 2) {
    return `${caps[0]}${caps[1]}`;
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function renderTextWithMentions(text: string): ReactNode[] {
  const parts = text.split(/(@[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?|@[A-Za-z0-9_.-]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('@') && part.length > 1) {
      return (
        <span key={idx} className="font-semibold text-[#1877F2]">
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function formatGroupMembersLabel(groupName: string, fallback: string): string {
  const matched = REAL_CT_GROUPS.find(
    (g) => g.name.toLowerCase() === groupName.toLowerCase()
  );
  if (!matched) return fallback;
  const numMatch = matched.members.match(/^([\d.]+[kK]\+?)/);
  if (numMatch) {
    return `${numMatch[1].toUpperCase()} members`;
  }
  return matched.members;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function slicePlainText(text: string, progress: number): string {
  const p = clamp01(progress);
  if (p >= 1) return text;
  if (p <= 0) return '';
  return text.slice(0, Math.floor(text.length * p));
}

/**
 * Slices markdown text with **bold** pairs cleanly so zero stray asterisks ever flash.
 */
function sliceMarkdownSafely(raw: string, progress: number): string {
  const p = clamp01(progress);
  if (p >= 1) return raw;
  if (p <= 0) return '';

  const plainLen = raw.replace(/\*\*/g, '').length;
  const targetVisible = Math.floor(plainLen * p);
  if (targetVisible <= 0) return '';

  let visibleCount = 0;
  let i = 0;
  let out = '';
  let inBold = false;

  while (i < raw.length && visibleCount < targetVisible) {
    if (raw[i] === '*' && raw[i + 1] === '*') {
      inBold = !inBold;
      out += '**';
      i += 2;
    } else {
      out += raw[i];
      visibleCount += 1;
      i += 1;
    }
  }

  if (inBold) {
    out += '**';
  }
  return out;
}

function TypingCaret({ colorClass = 'bg-emerald-500' }: { colorClass?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] animate-pulse rounded-full align-baseline ${colorClass}`}
    />
  );
}

function LiveAgentComposerBanner({
  liveAgentState,
  targetLabel,
}: {
  liveAgentState: LiveAgentState;
  targetLabel: string;
}) {
  const isSubmitted = liveAgentState.stage === 'submitted';
  const isClicking = liveAgentState.stage === 'clicking-submit';

  const statusText =
    liveAgentState.stage === 'typing-headline'
      ? `AI Agent writing headline for ${targetLabel}...`
      : liveAgentState.stage === 'typing-body'
        ? `AI Agent writing for ${targetLabel}...`
        : isClicking
          ? `AI Agent submitting to ${targetLabel}...`
          : `Posted live to ${targetLabel}`;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11.5px] transition-colors ${
        isSubmitted
          ? 'border-emerald-200 bg-[#ECFDF3] text-[#15803D]'
          : 'border-[#E7ECEF] bg-[#F7FAF9] text-[#1A1D1F]'
      }`}
    >
      <div className="inline-flex items-center gap-2 font-semibold">
        {isSubmitted ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
        ) : (
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
        )}
        <span>{statusText}</span>
      </div>

      {liveAgentState.algorithmKeywordBadge && (
        <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-emerald-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1F2937] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" />
          <span className="truncate">{liveAgentState.algorithmKeywordBadge}</span>
        </span>
      )}
    </div>
  );
}

function LiveSubmitFooter({
  platform,
  liveAgentState,
  buttonLabel,
  submittedLabel,
  buttonStyleClass,
  helperNote,
}: {
  platform: PlatformKey;
  liveAgentState: LiveAgentState;
  buttonLabel: string;
  submittedLabel: string;
  buttonStyleClass: string;
  helperNote: string;
}) {
  const isClicking = liveAgentState.stage === 'clicking-submit';
  const isSubmitted = liveAgentState.stage === 'submitted';
  const isReadyToSubmit = isClicking || isSubmitted;

  return (
    <div
      data-live-submit-bar="true"
      data-live-platform={platform}
      className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-all duration-300 ${
        isSubmitted
          ? 'border-emerald-200 bg-[#ECFDF3]'
          : isClicking
            ? 'border-emerald-300 bg-[#F3FBF7]'
            : 'border-[#E6E8EB] bg-[#F8F9FA]'
      }`}
    >
      <div className="min-w-0 flex-1 text-[12px]">
        {isSubmitted ? (
          <div className="flex items-center gap-2 font-semibold text-[#15803D]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>{submittedLabel}</span>
          </div>
        ) : (
          <span className="text-[#5F6670]">
            {isClicking ? 'AI Agent clicking Submit button...' : helperNote}
          </span>
        )}
      </div>

      {isSubmitted ? (
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-2 text-[12.5px] font-bold text-white shadow-sm">
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Submitted &amp; Live!</span>
        </span>
      ) : (
        <div className="relative inline-flex shrink-0">
          <span
            className={`inline-flex items-center gap-2 px-4 py-2 text-[13px] shadow-sm transition-all duration-200 ${buttonStyleClass} ${
              isClicking
                ? 'scale-95 ring-4 ring-emerald-400/40 brightness-95'
                : isReadyToSubmit
                  ? 'opacity-100'
                  : 'opacity-85'
            }`}
          >
            {isClicking ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>{buttonLabel}</span>
              </>
            )}
          </span>

          {/* Animated AI Cursor clicking the Submit button */}
          {isClicking && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2.5 -right-2 z-10 flex items-center justify-center"
            >
              <span className="absolute h-7 w-7 animate-ping rounded-full bg-emerald-400/45" />
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                className="relative drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
              >
                <path
                  d="M5 3L19 12.2L12.6 13.7L9.6 19.8L5 3Z"
                  fill="#111111"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Renders inline **bold** segments without ever leaking raw markdown asterisks.
 */
function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-inherit">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const cleaned = part.replace(/\*\*/g, '');
    return <Fragment key={idx}>{cleaned}</Fragment>;
  });
}

/**
 * Renders multi-paragraph body text cleanly with parsed **bold** spans.
 */
function FormattedBody({
  text,
  paragraphClassName,
  headingClassName,
  detectUppercaseHeadings = false,
  showCaret = false,
  caretColorClass,
}: {
  text: string;
  paragraphClassName: string;
  headingClassName?: string;
  detectUppercaseHeadings?: boolean;
  showCaret?: boolean;
  caretColorClass?: string;
}) {
  const trimmed = text.trim();
  if (!trimmed) {
    return showCaret ? (
      <div className={paragraphClassName}>
        <TypingCaret colorClass={caretColorClass} />
      </div>
    ) : null;
  }

  const blocks = trimmed.split(/\n\s*\n/);

  return (
    <div className="space-y-3">
      {blocks.map((block, blockIdx) => {
        const isLastBlock = blockIdx === blocks.length - 1;
        const lines = block.split('\n');
        const firstLine = lines[0]?.trim() || '';
        const isHeadingBlock =
          detectUppercaseHeadings &&
          firstLine.length > 2 &&
          firstLine.length < 70 &&
          firstLine === firstLine.toUpperCase() &&
          /[A-Z]/.test(firstLine) &&
          !firstLine.startsWith('•') &&
          !firstLine.startsWith('MVP PLUMBING');

        if (isHeadingBlock) {
          const restLines = lines.slice(1);
          return (
            <div key={blockIdx} className="space-y-1.5">
              <div className={headingClassName || 'text-[13px] font-bold uppercase tracking-wide text-[#2D2D2D]'}>
                {firstLine}
                {showCaret && isLastBlock && restLines.length === 0 && (
                  <TypingCaret colorClass={caretColorClass} />
                )}
              </div>
              {restLines.length > 0 && (
                <div className={paragraphClassName}>
                  {restLines.map((line, lineIdx) => {
                    const isLastLine = isLastBlock && lineIdx === restLines.length - 1;
                    return (
                      <div key={lineIdx} className={line.trim().startsWith('•') ? 'pl-1' : ''}>
                        {renderInlineBold(line)}
                        {showCaret && isLastLine && (
                          <TypingCaret colorClass={caretColorClass} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        }

        return (
          <div key={blockIdx} className={paragraphClassName}>
            {lines.map((line, lineIdx) => {
              const isLastLine = isLastBlock && lineIdx === lines.length - 1;
              return (
                <div key={lineIdx}>
                  {renderInlineBold(line)}
                  {showCaret && isLastLine && (
                    <TypingCaret colorClass={caretColorClass} />
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Extracts a clean pay string from draft headline or body, defaulting to "$42 – $54/hr".
 */
function extractPaySnippet(draft: PlatformDraft): string {
  const combined = `${draft.headline} ${draft.body}`;
  const match = combined.match(/\$\d{2,3}\s*(?:–|-|to)\s*\$\d{2,3}\s*(?:\/\s*hr|per\s*hour|an\s*hour)?/i);
  if (!match) return '$42 – $54/hr';
  const normalized = match[0]
    .replace(/\s*\/\s*hr/i, '/hr')
    .replace(/\s*per\s*hour/i, '/hr')
    .replace(/\s*an\s*hour/i, '/hr')
    .replace(/\s*-\s*/g, ' – ')
    .trim();
  return normalized.includes('/hr') ? normalized : `${normalized}/hr`;
}

/**
 * Extracts the clean core role title for attached hiring cards.
 */
function extractRoleTitle(draft: PlatformDraft): string {
  const combined = `${draft.headline} ${draft.body}`;
  if (/journeyman plumber|p-2/i.test(combined)) {
    return 'Licensed Journeyman Plumber (CT P-2)';
  }
  if (/apprentice|helper/i.test(combined)) {
    return 'HVAC & Hydronics Helper / Registered Apprentice';
  }
  return 'Licensed HVAC Service Technician (CT S-2 / D-2)';
}

/* -------------------------------------------------------------------------- */
/* 1. REDDIT — Exact Authentic Reddit Post UI (Light Mode)                    */
/* -------------------------------------------------------------------------- */
function RedditPostMockup({
  draft,
  companyLogoWide,
  groupNameOverride,
  postedAtOverride,
  interactionsOverride,
  commentsCountOverride,
  topCommentOverride,
  commentsOverride,
  compact = false,
  liveAgentState,
}: {
  draft: PlatformDraft;
  companyLogoWide: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  interactionsOverride?: number;
  commentsCountOverride?: number;
  topCommentOverride?: TopCommentOverride;
  commentsOverride?: PostComment[];
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}) {
  const isLive = Boolean(liveAgentState?.active);
  const showPublishedEngagement = !isLive || liveAgentState?.stage === 'submitted';
  const selectedSub =
    draft.groups.find((g) => g.selected && g.name === 'r/HVAC') ||
    draft.groups.find((g) => g.selected && g.name === 'r/Plumbing') ||
    draft.groups.find((g) => g.selected) ||
    draft.groups[0];
  const subredditName = groupNameOverride || selectedSub?.name || 'r/HVAC';
  const postedAt = isLive
    ? liveAgentState?.stage === 'submitted'
      ? 'Just now · Live'
      : 'Drafting now...'
    : postedAtOverride || '18h ago';
  const upvotesCount = interactionsOverride ?? 64;
  const commentsList = resolveCommentsList(
    commentsOverride,
    topCommentOverride,
    DEFAULT_REDDIT_COMMENTS
  );
  const commentsCount = Math.max(commentsCountOverride ?? 24, commentsList.length);
  const payCompact = extractPaySnippet(draft).replace(/\s+/g, '');

  const displayedHeadline = isLive
    ? slicePlainText(draft.headline, liveAgentState!.headlineProgress)
    : draft.headline;
  const displayedBody = isLive
    ? sliceMarkdownSafely(draft.body, liveAgentState!.bodyProgress)
    : draft.body;
  const showHeadlineCaret = isLive && liveAgentState?.stage === 'typing-headline';
  const showBodyCaret = isLive && liveAgentState?.stage === 'typing-body';

  const redditVotesByIdx = [24, 19, 14, 11, 9];
  const redditFlairStyles = [
    'bg-[#E8F5E9] text-[#1B5E20]',
    'bg-[#E3F2FD] text-[#0D47A1]',
    'bg-[#FFF3E0] text-[#E65100]',
    'bg-[#F3E5F5] text-[#6A1B9A]',
  ];

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[#D9DDE0] bg-white font-sans text-[#0F1A1C] ${
        compact
          ? 'shadow-[0_2px_12px_rgba(15,23,42,0.06)]'
          : 'shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Authentic Reddit Top Chrome Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#EDEFF1] bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          {/* Official Reddit Orange-Red Circle Emblem */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="16" cy="16" r="16" fill="#FF4500" />
            <circle cx="22.8" cy="11.2" r="1.9" fill="#FFFFFF" />
            <path
              d="M16.2 12.2L17.9 7.6L21.5 8.5"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <ellipse cx="16" cy="18.2" rx="7.6" ry="5.5" fill="#FFFFFF" />
            <circle cx="9.2" cy="16.5" r="2.1" fill="#FFFFFF" />
            <circle cx="22.8" cy="16.5" r="2.1" fill="#FFFFFF" />
            <circle cx="13.2" cy="17.5" r="1.35" fill="#FF4500" />
            <circle cx="18.8" cy="17.5" r="1.35" fill="#FF4500" />
            <path
              d="M13 20.6C14 21.5 18 21.5 19 20.6"
              stroke="#FF4500"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-[18px] font-bold tracking-tight text-[#FF4500]">
            reddit
          </span>
        </div>

        {/* Reddit Search Pill */}
        <div className="flex max-w-[300px] flex-1 items-center gap-2 rounded-full border border-[#EDEFF1] bg-[#E5EBEE] px-3.5 py-1.5 text-[12.5px] text-[#576F76]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#576F76]" />
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11.5px] font-semibold text-[#0F1A1C] shadow-sm">
            {subredditName}
          </span>
          <span className="truncate text-[#6E8289]">Search in {subredditName}</span>
        </div>

        {/* Reddit Create Pill */}
        <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D9DDE0] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F1A1C]">
          <span className="text-[15px] leading-none font-normal">+</span>
          <span>Create</span>
        </div>
      </div>

      {isLive && liveAgentState && (
        <LiveAgentComposerBanner
          liveAgentState={liveAgentState}
          targetLabel={subredditName}
        />
      )}

      {/* Main Post Container */}
      <div className={compact ? 'p-4' : 'p-5'}>
        {/* Subreddit Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E6BB5] text-[12px] font-bold text-white ring-2 ring-[#FF4500]/20">
              r/
            </div>
            <div className="min-w-0 text-[12.5px] leading-tight">
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-bold text-[#0F1A1C]">{subredditName}</span>
                <span className="text-[#576F76]">•</span>
                <span className="text-[#576F76]">{postedAt}</span>
              </div>
              <div className="mt-0.5 text-[12px] text-[#576F76]">
                Posted by <span className="font-medium text-[#33464C]">u/MVP_Trumbull_CT</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#FF4500] px-3.5 py-1 text-[12px] font-bold text-white">
              Join
            </span>
            <MoreHorizontal className="h-4 w-4 text-[#576F76]" />
          </div>
        </div>

        {/* Post Title + Flair Pill */}
        <div className="mt-3">
          <h3 className="min-h-[1.3em] text-[19px] leading-[1.3] font-bold tracking-[-0.01em] text-[#0F1A1C]">
            {displayedHeadline}
            {showHeadlineCaret && <TypingCaret colorClass="bg-[#FF4500]" />}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-[#0E6BB5]/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0E6BB5] ring-1 ring-[#0E6BB5]/20">
              Trumbull, CT · {payCompact}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FFF1EE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#DC1B16] ring-1 ring-[#DC1B16]/20">
              Verified Local Shop
            </span>
          </div>
        </div>

        {/* Clean Formatted Body Copy */}
        <div className="mt-3.5 min-h-[28px]">
          <FormattedBody
            text={displayedBody}
            paragraphClassName="text-[13.5px] leading-[1.58] text-[#1C282B] space-y-1"
            showCaret={showBodyCaret}
            caretColorClass="bg-[#FF4500]"
          />
        </div>

        {/* Attached Branded MVP Banner Inside Reddit Post */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE1E5] bg-white shadow-sm">
          {/* MVP Red + MVP Blue Brand Accent Stripe */}
          <div className="flex h-1.5 w-full">
            <div className="w-1/2 bg-[#DC1B16]" />
            <div className="w-1/2 bg-[#0E6BB5]" />
          </div>
          <div
            className={`flex flex-col items-center justify-center text-center ${
              compact ? 'px-5 py-4' : 'px-6 py-5'
            }`}
          >
            <img
              src={companyLogoWide}
              alt="MVP Plumbing & Heating official logo"
              className={
                compact
                  ? 'h-12 w-auto object-contain sm:h-14'
                  : 'h-16 w-auto object-contain sm:h-[72px]'
              }
            />
            <div className="mt-3 h-px w-full max-w-[460px] bg-[#ECEFF1]" />
            <p className="mt-3 text-[12.5px] font-semibold tracking-[0.01em] text-[#1C282B]">
              4th-Generation Family Shop · 383 Unity Rd, Trumbull, CT ·{' '}
              <span className="text-[#DC1B16]">Now Hiring</span> ·{' '}
              <span className="text-[#0E6BB5]">{MVP_COMPANY.phone}</span>
            </p>
          </div>
        </div>

        {/* Live Composer Submit Bar */}
        {isLive && liveAgentState && (
          <LiveSubmitFooter
            platform="reddit"
            liveAgentState={liveAgentState}
            buttonLabel={`Post to ${subredditName}`}
            submittedLabel={`✓ Submitted & Live on Reddit (${subredditName})!`}
            buttonStyleClass="rounded-full bg-[#FF4500] font-bold text-white"
            helperNote={`Ready to publish to ${subredditName} + selected CT subreddits`}
          />
        )}

        {/* Authentic Reddit Bottom Action Pills & Full Threaded Comments (hidden while still drafting) */}
        {showPublishedEngagement && (
          <>
            {/* Authentic Reddit Bottom Action Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-[#0F1A1C]">
              {/* Vote Pill */}
              <div className="inline-flex items-center rounded-full bg-[#EAEDEF] px-2.5 py-1.5">
                <svg width="15" height="15" viewBox="0 0 20 20" fill="#FF4500" aria-hidden="true">
                  <path d="M10 2.5L3 10.5H7.2V17.5H12.8V10.5H17L10 2.5Z" />
                </svg>
                <span className="mx-1.5 tabular-nums text-[#FF4500]">{upvotesCount}</span>
                <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="#576F76" strokeWidth="1.6" aria-hidden="true">
                  <path d="M10 17.5L17 9.5H12.8V2.5H7.2V9.5H3L10 17.5Z" />
                </svg>
              </div>

              {/* Comments Pill */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAEDEF] px-3 py-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-[#33464C]" />
                <span>
                  {commentsCount} {commentsCount === 1 ? 'Comment' : 'Comments'}
                </span>
              </div>

              {/* Share Pill */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAEDEF] px-3 py-1.5">
                <Share2 className="h-3.5 w-3.5 text-[#33464C]" />
                <span>Share</span>
              </div>

              {/* Save Pill */}
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAEDEF] px-3 py-1.5">
                <Bookmark className="h-3.5 w-3.5 text-[#33464C]" />
                <span>Save</span>
              </div>
            </div>

            {/* Authentic Reddit Add a Comment Bar + Sort by Best */}
            <div className="mt-4 border-t border-[#EDEFF1] pt-3.5">
              <div className="flex items-center justify-between gap-2 rounded-full border border-[#D9DDE0] bg-white px-4 py-2 text-[12.5px] text-[#576F76]">
                <span>Add a comment</span>
                <span className="text-[11px] font-semibold text-[#87999F]">Markdown</span>
              </div>

              <div className="mt-3 flex items-center justify-between text-[12px] text-[#576F76]">
                <div className="inline-flex items-center gap-1 font-semibold">
                  <span>Sort by:</span>
                  <span className="inline-flex items-center gap-0.5 text-[#0F1A1C]">
                    Best
                    <ChevronDown className="h-3.5 w-3.5" />
                  </span>
                </div>
                <span className="text-[11.5px] text-[#7A8C92]">
                  Showing {commentsList.length} of {commentsCount} comments
                </span>
              </div>

              {/* All Threaded Reddit Comments */}
              <div className="mt-3.5 space-y-4">
                {commentsList.map((comment, idx) => {
                  const voteCount = redditVotesByIdx[idx % redditVotesByIdx.length];
                  const flairClass = redditFlairStyles[idx % redditFlairStyles.length];
                  const hasReply = Boolean(comment.replied && comment.replyText);

                  return (
                    <div key={comment.id} className="flex items-stretch gap-2.5">
                      {/* Left Snoo Avatar + Continuous Vertical Thread Line */}
                      <div className="flex flex-col items-center">
                        <RedditSnooAvatar handle={comment.author} size={28} />
                        <div className="mt-1.5 w-[2px] flex-1 rounded-full bg-[#EDEFF1]" />
                      </div>

                      {/* Right Comment Body + Nested OP Reply */}
                      <div className="min-w-0 flex-1 pb-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                          <span className="font-bold text-[#0F1A1C]">{comment.author}</span>
                          {comment.handle && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${flairClass}`}
                            >
                              {comment.handle}
                            </span>
                          )}
                          <span className="text-[#576F76]">• {comment.timestamp}</span>
                        </div>

                        <p className="mt-1 text-[13px] leading-[1.48] text-[#1C282B]">
                          {comment.text}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-[#576F76]">
                          <span className="inline-flex items-center gap-1 text-[#0F1A1C]">
                            <span className="text-[#FF4500]">▲</span>
                            <span className="tabular-nums">{voteCount}</span>
                            <span className="text-[#576F76]">▼</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            Reply
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Share2 className="h-3 w-3" />
                            Share
                          </span>
                        </div>

                        {/* Indented Nested OP Reply from u/MVP_Trumbull_CT */}
                        {hasReply && (
                          <div className="mt-3 flex items-stretch gap-2.5 border-l-2 border-[#EDEFF1] pl-3">
                            <div className="flex flex-col items-center">
                              <RedditSnooAvatar handle="u/MVP_Trumbull_CT" size={24} />
                              <div className="mt-1 w-[2px] flex-1 rounded-full bg-[#F1F3F5]" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                                <span className="font-bold text-[#0F1A1C]">
                                  u/MVP_Trumbull_CT
                                </span>
                                <span className="rounded bg-[#0079D3]/12 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#0079D3]">
                                  OP
                                </span>
                                <span className="text-[#576F76]">
                                  • {formatReplyTimestamp(comment.timestamp, true)}
                                </span>
                              </div>
                              <p className="mt-1 text-[12.5px] leading-[1.46] text-[#1C282B]">
                                {comment.replyText}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#576F76]">
                                <span className="inline-flex items-center gap-1 text-[#0F1A1C]">
                                  <span className="text-[#FF4500]">▲</span>
                                  <span className="tabular-nums">8</span>
                                  <span className="text-[#576F76]">▼</span>
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="h-3 w-3" />
                                  Reply
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Share2 className="h-3 w-3" />
                                  Share
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. FACEBOOK — Exact Authentic Facebook Group Post UI                       */
/* -------------------------------------------------------------------------- */
function FacebookPostMockup({
  draft,
  companyLogoWide,
  companyLogoSquare,
  groupNameOverride,
  postedAtOverride,
  interactionsOverride,
  commentsCountOverride,
  topCommentOverride,
  commentsOverride,
  compact = false,
  liveAgentState,
}: {
  draft: PlatformDraft;
  companyLogoWide: string;
  companyLogoSquare: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  interactionsOverride?: number;
  commentsCountOverride?: number;
  topCommentOverride?: TopCommentOverride;
  commentsOverride?: PostComment[];
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}) {
  const isLive = Boolean(liveAgentState?.active);
  const showPublishedEngagement = !isLive || liveAgentState?.stage === 'submitted';
  const selectedGroup =
    draft.groups.find((g) => g.selected && g.id === 'fb-shelton-community') ||
    draft.groups.find((g) => g.selected) ||
    draft.groups[0];
  const groupName = groupNameOverride || selectedGroup?.name || 'Shelton, CT Community Group';
  const defaultMembers =
    selectedGroup?.id === 'fb-shelton-community'
      ? '24.6K members'
      : selectedGroup?.members || '24.6K members';
  const membersText = groupNameOverride
    ? formatGroupMembersLabel(groupNameOverride, defaultMembers)
    : defaultMembers;
  const postedAt = isLive
    ? liveAgentState?.stage === 'submitted'
      ? 'Just now · Live'
      : 'Drafting now...'
    : postedAtOverride
      ? postedAtOverride.replace(/\s*ago$/i, '').trim()
      : '1d';
  const reactionsCount = interactionsOverride ?? 47;
  const commentsList = resolveCommentsList(
    commentsOverride,
    topCommentOverride,
    DEFAULT_FACEBOOK_COMMENTS
  );
  const commentsCount = Math.max(commentsCountOverride ?? 19, commentsList.length);
  const sharesCount =
    interactionsOverride !== undefined
      ? Math.max(4, Math.round(interactionsOverride * 0.14))
      : 11;
  const payRange = extractPaySnippet(draft);
  const roleTitle = extractRoleTitle(draft);

  const displayedHeadline = isLive
    ? slicePlainText(draft.headline, liveAgentState!.headlineProgress)
    : draft.headline;
  const displayedBody = isLive
    ? sliceMarkdownSafely(draft.body, liveAgentState!.bodyProgress)
    : draft.body;
  const showHeadlineCaret = isLive && liveAgentState?.stage === 'typing-headline';
  const showBodyCaret = isLive && liveAgentState?.stage === 'typing-body';

  const fbReactionCounts = [6, 4, 3, 5];

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#DADDE1] bg-white font-sans text-[#050505] ${
        compact
          ? 'shadow-[0_2px_12px_rgba(15,23,42,0.06)]'
          : 'shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Authentic Facebook Group Header Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E4E6EB] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Official Facebook Blue Circle 'f' Mark */}
          <svg
            width="30"
            height="30"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="18" cy="18" r="18" fill="#1877F2" />
            <path
              d="M24.2 23.2L25 18H20V14.6C20 13.1 20.7 11.7 23 11.7H25.3V7.3C25.3 7.3 23.2 6.9 21.2 6.9C17 6.9 14.3 9.4 14.3 14.1V18H9.8V23.2H14.3V35.6C15.5 35.8 16.7 36 18 36C18.7 36 19.4 35.9 20 35.8V23.2H24.2Z"
              fill="#FFFFFF"
            />
          </svg>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-bold leading-tight text-[#050505]">
              {groupName}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[12px] text-[#65676B]">
              <Globe className="h-3 w-3 shrink-0" />
              <span>Public group</span>
              <span>·</span>
              <span>{membersText}</span>
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-md bg-[#E7F3FF] px-3 py-1.5 text-[12px] font-semibold text-[#1877F2]">
          Joined
        </span>
      </div>

      {isLive && liveAgentState && (
        <LiveAgentComposerBanner
          liveAgentState={liveAgentState}
          targetLabel={groupName}
        />
      )}

      {/* Author Row — Matt Villegas real portrait + crisp MVP logo corner badge */}
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative h-11 w-11 shrink-0">
            <img
              src={MATT_AVATAR}
              alt="Matt Villegas"
              className="h-11 w-11 rounded-full object-cover object-top ring-1 ring-black/10"
            />
            <span className="absolute -right-0.5 -bottom-0.5 flex h-[19px] w-[19px] items-center justify-center overflow-hidden rounded-full border border-[#DADDE1] bg-white p-[2px] ring-2 ring-white shadow-sm">
              <img
                src={companyLogoSquare}
                alt="MVP badge"
                className="h-full w-full object-contain"
              />
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14.5px] font-semibold leading-tight text-[#050505]">
                Matt Villegas
              </span>
              <span className="rounded bg-[#E7F3FF] px-1.5 py-0.5 text-[11px] font-semibold text-[#1877F2]">
                Admin / Local Business
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[12px] text-[#65676B]">
              <span>{postedAt}</span>
              <span>·</span>
              <Globe className="h-3 w-3" />
              <span>Trumbull, CT</span>
            </div>
          </div>
        </div>

        <MoreHorizontal className="h-5 w-5 text-[#65676B]" />
      </div>

      {/* Post Copy */}
      <div className="px-4 pt-3 pb-3.5">
        {isLive && (
          <p className="mb-2 min-h-[1.35em] text-[14.5px] font-bold leading-[1.4] text-[#050505]">
            {displayedHeadline}
            {showHeadlineCaret && <TypingCaret colorClass="bg-[#1877F2]" />}
          </p>
        )}
        <div className={isLive ? 'min-h-[24px]' : ''}>
          <FormattedBody
            text={displayedBody}
            paragraphClassName="text-[14px] leading-[1.48] text-[#050505] space-y-1"
            showCaret={showBodyCaret}
            caretColorClass="bg-[#1877F2]"
          />
        </div>
      </div>

      {/* Crisp Branded MVP Hiring Graphic Card Embedded Inside Facebook Post */}
      <div className="mx-4 overflow-hidden rounded-xl border border-[#DCE1E8] bg-white shadow-sm">
        {/* Split MVP Blue & MVP Red Top Accent Bar */}
        <div className="flex h-2 w-full">
          <div className="w-1/2 bg-[#0E6BB5]" />
          <div className="w-1/2 bg-[#DC1B16]" />
        </div>

        <div className={compact ? 'px-5 py-4 text-center' : 'px-6 py-5 text-center'}>
          <img
            src={companyLogoWide}
            alt="MVP Plumbing & Heating official logo"
            className={
              compact
                ? 'mx-auto h-12 w-auto object-contain sm:h-14'
                : 'mx-auto h-16 w-auto object-contain sm:h-[76px]'
            }
          />

          <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#DC1B16] px-3.5 py-1 text-[11.5px] font-bold tracking-[0.06em] text-white uppercase">
            NOW HIRING · TRUMBULL, CT
          </div>

          <div className="mt-2.5 text-[17px] font-bold tracking-tight text-[#0F172A]">
            {roleTitle}
          </div>

          <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-[13px] font-semibold text-[#0F172A]">
            <span className="text-[#0E6BB5]">{payRange}</span>
            <span className="text-slate-300">·</span>
            <span>Take-Home Van</span>
            <span className="text-slate-300">·</span>
            <span>Mon–Fri 7–5</span>
          </div>
        </div>

        {/* Bottom Contact Strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#0E6BB5] px-4 py-2.5 text-[12.5px] font-semibold text-white">
          <span>Call or Text Matt: {MVP_COMPANY.phone}</span>
          <span className="opacity-60">·</span>
          <span>mvpplumb.com</span>
        </div>
      </div>

      {/* Live Composer Submit Bar */}
      {isLive && liveAgentState && (
        <div className="px-4 pb-3">
          <LiveSubmitFooter
            platform="facebook"
            liveAgentState={liveAgentState}
            buttonLabel={
              groupName.toLowerCase().includes('shelton')
                ? 'Post to Shelton Group'
                : `Post to ${groupName}`
            }
            submittedLabel={`✓ Submitted & Live on Facebook (${groupName})!`}
            buttonStyleClass="rounded-lg bg-[#1877F2] font-bold text-white"
            helperNote={`Auto-queuing across ${draft.groups.filter((g) => g.selected).length} verified CT Facebook groups`}
          />
        </div>
      )}

      {/* Authentic Facebook Reaction & Full Comments Section (hidden while still drafting) */}
      {showPublishedEngagement && (
        <>
          {/* Authentic Facebook Reaction Summary Bar */}
          <div className="flex items-center justify-between px-4 py-2.5 text-[13px] text-[#65676B]">
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1">
                <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#1877F2] text-white ring-2 ring-white">
                  <ThumbsUp className="h-2.5 w-2.5 fill-white" />
                </span>
                <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#F33E58] text-[10px] leading-none text-white ring-2 ring-white">
                  ❤
                </span>
                <span className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#F7B928] text-[10px] leading-none ring-2 ring-white">
                  😮
                </span>
              </div>
              <span className="tabular-nums">{reactionsCount}</span>
            </div>
            <div className="flex items-center gap-2 text-[12.5px]">
              <span>
                {commentsCount} {commentsCount === 1 ? 'comment' : 'comments'}
              </span>
              <span>·</span>
              <span>{sharesCount} shares</span>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="mx-4 grid grid-cols-3 border-y border-[#E4E6EB] py-1 text-[13.5px] font-semibold text-[#65676B]">
            <div className="flex items-center justify-center gap-2 rounded-md py-1.5">
              <ThumbsUp className="h-4 w-4" />
              <span>Like</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-md py-1.5">
              <MessageCircle className="h-4 w-4" />
              <span>Comment</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-md py-1.5">
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </div>
          </div>

          {/* Most Relevant Sort Header + All Realistic Facebook Comments */}
          <div className="px-4 pt-2.5 pb-3.5">
            <div className="mb-2.5 flex items-center justify-between text-[12.5px] font-semibold text-[#65676B]">
              <span className="inline-flex items-center gap-0.5">
                Most relevant
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
              {commentsCount > commentsList.length && (
                <span className="text-[12px] font-medium text-[#65676B]">
                  View more comments ({commentsCount - commentsList.length})
                </span>
              )}
            </div>

            <div className="space-y-3.5">
              {commentsList.map((comment, idx) => {
                const avatarSrc = getCommenterAvatar(comment.author);
                const shortTime = formatCompactTimestamp(comment.timestamp);
                const reactCount = fbReactionCounts[idx % fbReactionCounts.length];
                const hasReply = Boolean(comment.replied && comment.replyText);

                return (
                  <div key={comment.id}>
                    <div className="flex items-stretch gap-2">
                      {/* Left Avatar + Vertical Connector Stem if Replied */}
                      <div className="flex flex-col items-center">
                        {avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={comment.author}
                            className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-[11px] font-bold text-white">
                            {getAuthorInitials(comment.author)}
                          </div>
                        )}
                        {hasReply && (
                          <div className="mt-1 w-[2px] flex-1 bg-[#CED0D4]" />
                        )}
                      </div>

                      {/* Right Comment Bubble + Footer + Indented Matt Reply */}
                      <div className="min-w-0 flex-1">
                        <div className="relative inline-block max-w-full rounded-[18px] bg-[#F0F2F5] px-3.5 py-2">
                          <div className="text-[12.5px] font-semibold leading-tight text-[#050505]">
                            {comment.author}
                          </div>
                          <p className="mt-0.5 text-[13.5px] leading-[1.38] text-[#050505]">
                            {renderTextWithMentions(comment.text)}
                          </p>
                          {/* Authentic Floating Mini Reaction Pill */}
                          <span className="absolute -right-2 -bottom-2 flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#65676B] shadow-sm ring-1 ring-black/5">
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1877F2] text-white">
                              <ThumbsUp className="h-2 w-2 fill-white" />
                            </span>
                            {idx % 2 === 0 && (
                              <span className="-ml-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#F33E58] text-[8px] leading-none text-white ring-1 ring-white">
                                ❤
                              </span>
                            )}
                            <span className="ml-0.5 tabular-nums">{reactCount}</span>
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center gap-3 pl-3 text-[11.5px] font-semibold text-[#65676B]">
                          <span>Like</span>
                          <span>Reply</span>
                          <span className="font-normal">{shortTime}</span>
                        </div>

                        {/* Indented Nested Reply from Matt Villegas with Curved Thread Connector */}
                        {hasReply && (
                          <div className="relative mt-2.5 flex items-start gap-2 pl-2">
                            {/* Thin Curved Left Thread Line */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-2.5 -left-[22px] h-6 w-5 rounded-bl-xl border-b-2 border-l-2 border-[#CED0D4]"
                            />
                            <img
                              src={MATT_AVATAR}
                              alt="Matt Villegas"
                              className="h-7 w-7 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="relative inline-block max-w-full rounded-[18px] bg-[#F0F2F5] px-3 py-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[12px] font-semibold leading-tight text-[#050505]">
                                    Matt Villegas
                                  </span>
                                  <span className="rounded bg-[#E4E6EB] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#65676B]">
                                    Author
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[13px] leading-[1.38] text-[#050505]">
                                  {comment.replyText}
                                </p>
                                <span className="absolute -right-2 -bottom-2 flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#65676B] shadow-sm ring-1 ring-black/5">
                                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1877F2] text-white">
                                    <ThumbsUp className="h-2 w-2 fill-white" />
                                  </span>
                                  <span className="tabular-nums">2</span>
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-center gap-3 pl-3 text-[11px] font-semibold text-[#65676B]">
                                <span>Like</span>
                                <span>Reply</span>
                                <span className="font-normal">
                                  {formatReplyTimestamp(comment.timestamp)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Realistic Facebook "Write a public comment..." Pill Input */}
            <div className="mt-4 flex items-center gap-2 border-t border-[#E4E6EB] pt-3">
              <img
                src={MATT_AVATAR}
                alt="Matt Villegas"
                className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
              />
              <div className="flex flex-1 items-center justify-between rounded-full bg-[#F0F2F5] px-3.5 py-2 text-[13px] text-[#65676B]">
                <span>Write a public comment...</span>
                <div className="flex items-center gap-2 text-[#65676B]">
                  <Smile className="h-4 w-4" />
                  <Camera className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. INDEED — Exact Authentic Indeed Job Listing UI                          */
/* -------------------------------------------------------------------------- */
function IndeedPostMockup({
  draft,
  companyLogoSquare,
  groupNameOverride,
  postedAtOverride,
  compact = false,
  liveAgentState,
}: {
  draft: PlatformDraft;
  companyLogoSquare: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}) {
  const isLive = Boolean(liveAgentState?.active);
  const showPublishedEngagement = !isLive || liveAgentState?.stage === 'submitted';
  const payRange = extractPaySnippet(draft).replace('/hr', ' an hour');
  const feedPillLabel = groupNameOverride
    ? groupNameOverride.replace(/^Indeed\s*·\s*/i, '')
    : 'Jobs in Trumbull, CT 06611';

  const displayedHeadline = isLive
    ? slicePlainText(draft.headline, liveAgentState!.headlineProgress)
    : draft.headline;
  const displayedBody = isLive
    ? sliceMarkdownSafely(draft.body, liveAgentState!.bodyProgress)
    : draft.body;
  const showHeadlineCaret = isLive && liveAgentState?.stage === 'typing-headline';
  const showBodyCaret = isLive && liveAgentState?.stage === 'typing-body';

  const benefits = [
    '401(k) matching',
    'Company truck',
    'Health insurance',
    'Paid time off',
    'Tool allowance',
  ];

  const isPlumbing = /plumber|p-2/i.test(`${draft.headline} ${draft.body}`);
  const isApprentice = /apprentice|helper/i.test(`${draft.headline} ${draft.body}`);

  const screeningQuestions = isApprentice
    ? [
        'Have you completed HVAC/Plumbing trade school (Porter & Chester, Lincoln Tech, Bullard-Havens) or logged helper hours?',
        'Do you currently hold an EPA Section 608 certification or OSHA-10 card?',
        'Can you commute reliably to 383 Unity Rd, Trumbull, CT 06611 by 7:00 AM Mon–Fri?',
      ]
    : isPlumbing
      ? [
          'Do you currently hold an active Connecticut P-2 or P-1 plumbing license?',
          'How many years of residential boiler, tankless water heater & finish experience do you have?',
          'What town do you commute from (to Trumbull, CT 06611) and is your driving record clean?',
        ]
      : [
          'Do you currently hold an active CT S-2, D-2, or B-2 license and EPA 608 Universal?',
          'How many years of independent residential boiler, heat pump & A/C diagnostic experience do you have?',
          'What town do you commute from (to Trumbull, CT 06611), and do you have a clean CT driving record?',
        ];

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#D4D2D0] bg-white font-sans text-[#2D2D2D] ${
        compact
          ? 'shadow-[0_2px_12px_rgba(15,23,42,0.06)]'
          : 'shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Authentic Indeed Header Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E2E0] bg-white ${
          compact ? 'px-4 py-2.5' : 'px-5 py-3'
        }`}
      >
        <div className="flex items-center gap-5">
          {/* Classic Indeed Blue Wordmark */}
          <div className="relative flex items-baseline">
            <svg
              width="78"
              height="24"
              viewBox="0 0 92 28"
              fill="none"
              aria-label="indeed"
              className="shrink-0"
            >
              <path
                d="M7.5 6.8C10.5 2.4 17.5 1.4 22.8 4.4"
                stroke="#2557A7"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="14.2" cy="7.2" r="2.5" fill="#2557A7" />
              <text
                x="11"
                y="24"
                fill="#2557A7"
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight="800"
                fontSize="21"
                letterSpacing="-0.6"
              >
                indeed
              </text>
            </svg>
          </div>
          <span className="hidden border-b-2 border-[#2557A7] pb-0.5 text-[12.5px] font-semibold text-[#2D2D2D] sm:inline">
            Find jobs
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2D0] bg-[#F8F7F6] px-3 py-1 text-[12px] font-medium text-[#4B4B4B]">
          <MapPin className="h-3.5 w-3.5 text-[#2557A7]" />
          <span>{feedPillLabel}</span>
        </div>
      </div>

      {isLive && liveAgentState && (
        <LiveAgentComposerBanner
          liveAgentState={liveAgentState}
          targetLabel="Indeed · Trumbull 06611"
        />
      )}

      {/* Job Header Card */}
      <div className={`border-b border-[#E4E2E0] ${compact ? 'p-4' : 'p-5'}`}>
        <div className="flex items-start gap-3.5">
          {/* Exact MVP Square Company Logo */}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E4E2E0] bg-white p-1.5 shadow-sm">
            <img
              src={companyLogoSquare}
              alt="MVP Plumbing & Heating logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="min-h-[1.3em] text-[19px] leading-[1.28] font-bold text-[#2D2D2D]">
              {displayedHeadline}
              {showHeadlineCaret && <TypingCaret colorClass="bg-[#2557A7]" />}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
              <span className="font-semibold text-[#2557A7] underline decoration-[#2557A7]/40 underline-offset-2">
                {MVP_COMPANY.legalName}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#2D2D2D]">
                5.0
                <Star className="h-3.5 w-3.5 fill-[#2D2D2D] text-[#2D2D2D]" />
                <span className="font-normal text-[#595959]">(84 reviews)</span>
              </span>
              <span className="text-[#767676]">·</span>
              <span className="text-[#4B4B4B]">Trumbull, CT 06611</span>
              {postedAtOverride && (
                <>
                  <span className="text-[#767676]">·</span>
                  <span className="text-[#6F6F6F]">
                    {/^posted\s/i.test(postedAtOverride)
                      ? postedAtOverride
                      : `Posted ${postedAtOverride}`}
                  </span>
                </>
              )}
            </div>

            {/* Indeed Key Fact Badges */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12.5px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#E8F5E9] px-2.5 py-1 text-[#1B5E20]">
                <Check className="h-3.5 w-3.5" />
                {payRange}
              </span>
              <span className="rounded-md bg-[#F3F2F1] px-2.5 py-1 text-[#2D2D2D]">
                Full-time
              </span>
              <span className="rounded-md bg-[#F3F2F1] px-2.5 py-1 text-[#2D2D2D]">
                Monday to Friday
              </span>
            </div>
          </div>
        </div>

        {/* Apply Now CTA + Responsive Employer */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center justify-center rounded-lg bg-[#2557A7] px-5 py-2.5 text-[14px] font-bold text-white shadow-sm">
            Apply now
          </span>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E4E2E0] text-[#2D2D2D]">
            <Bookmark className="h-4 w-4" />
          </span>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#EEF4FB] px-3 py-1.5 text-[12px] font-medium text-[#1D478A]">
            <Zap className="h-3.5 w-3.5 fill-[#2557A7] text-[#2557A7]" />
            <span>Responsive employer · Typically responds within 1 day</span>
          </div>
        </div>
      </div>

      {/* Structured Indeed Body Sections */}
      <div className="divide-y divide-[#E4E2E0]">
        {/* Pay & Benefits */}
        <div className={compact ? 'px-4 py-3.5' : 'px-5 py-4'}>
          <h4 className="text-[15px] font-bold text-[#2D2D2D]">Pay &amp; Benefits</h4>
          <p className="mt-0.5 text-[12px] text-[#767676]">
            Pulled from the full job description
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {benefits.map((benefit) => (
              <span
                key={benefit}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D2D0] bg-[#FAF9F8] px-2.5 py-1 text-[12px] font-semibold text-[#2D2D2D]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E6BB5]" />
                {benefit}
              </span>
            ))}
          </div>
        </div>

        {/* Job Details & Full Description */}
        <div className={compact ? 'px-4 py-3.5' : 'px-5 py-4'}>
          <h4 className="mb-3 text-[15px] font-bold text-[#2D2D2D]">
            Full job description
          </h4>
          <div className={isLive ? 'min-h-[28px]' : ''}>
            <FormattedBody
              text={displayedBody}
              detectUppercaseHeadings
              headingClassName="text-[12.5px] font-bold uppercase tracking-wide text-[#0E6BB5]"
              paragraphClassName="text-[13.5px] leading-[1.55] text-[#2D2D2D] space-y-1"
              showCaret={showBodyCaret}
              caretColorClass="bg-[#2557A7]"
            />
          </div>
        </div>

        {/* Application Questions Box */}
        <div className={`bg-[#FAF9F8] ${compact ? 'px-4 py-3.5' : 'px-5 py-4'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[14px] font-bold text-[#2D2D2D]">
              Application Questions
            </h4>
            <span className="rounded bg-[#E8F0FE] px-2 py-0.5 text-[11px] font-semibold text-[#2557A7]">
              MVP CT License Screening · Quick Apply
            </span>
          </div>
          <ul className="mt-2.5 space-y-2">
            {screeningQuestions.map((q, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-lg border border-[#E4E2E0] bg-white px-3 py-2 text-[12.5px] text-[#2D2D2D]"
              >
                <span>
                  <span className="mr-1.5 font-semibold text-[#2557A7]">{i + 1}.</span>
                  {q}
                </span>
                <span className="shrink-0 rounded bg-[#F3F2F1] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#595959]">
                  Required
                </span>
              </li>
            ))}
          </ul>

          {isLive && liveAgentState && (
            <LiveSubmitFooter
              platform="indeed"
              liveAgentState={liveAgentState}
              buttonLabel="Publish Job on Indeed"
              submittedLabel="✓ Submitted & Live on Indeed (Trumbull 06611)!"
              buttonStyleClass="rounded-lg bg-[#2557A7] font-bold text-white"
              helperNote="Quick-Apply CT license gate & salary index ready to publish"
            />
          )}
        </div>

        {/* Realistic Compact Indeed Employee Reviews Box */}
        {showPublishedEngagement && (
          <div className={`bg-white ${compact ? 'px-4 py-3.5' : 'px-5 py-4'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-[14px] font-bold text-[#2D2D2D]">
                Employee Reviews at MVP Plumbing &amp; Heating
              </h4>
              <div className="inline-flex items-center gap-1.5 text-[12.5px]">
                <span className="font-bold text-[#2D2D2D]">5.0</span>
                <span className="tracking-tight text-[#9D2B6B]" aria-label="5 out of 5 stars">
                  ★★★★★
                </span>
                <span className="text-[#767676]">(84 reviews)</span>
              </div>
            </div>

            <div className="mt-2.5 rounded-lg border border-[#E4E2E0] bg-[#FAF9F8] px-3.5 py-2.5">
              <p className="text-[13px] italic leading-[1.45] text-[#2D2D2D]">
                “Best shop in Fairfield County — stocked Sprinters, no pushy sales quotas, paid
                every Friday.”
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#595959]">
                <span className="font-semibold text-[#2D2D2D]">
                  Current HVAC Service Tech
                </span>
                <span>·</span>
                <span>Trumbull, CT</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E20]">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified Employee
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. LINKEDIN — Exact Authentic LinkedIn Feed Post UI                        */
/* -------------------------------------------------------------------------- */
function LinkedInPostMockup({
  draft,
  companyLogoWide,
  groupNameOverride,
  postedAtOverride,
  interactionsOverride,
  commentsCountOverride,
  topCommentOverride,
  commentsOverride,
  compact = false,
  liveAgentState,
}: {
  draft: PlatformDraft;
  companyLogoWide: string;
  companyLogoSquare: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  interactionsOverride?: number;
  commentsCountOverride?: number;
  topCommentOverride?: TopCommentOverride;
  commentsOverride?: PostComment[];
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}) {
  const isLive = Boolean(liveAgentState?.active);
  const showPublishedEngagement = !isLive || liveAgentState?.stage === 'submitted';
  const roleTitle = extractRoleTitle(draft);
  const payRange = extractPaySnippet(draft);
  const feedContextLabel = groupNameOverride
    ? groupNameOverride.replace(/^LinkedIn\s*·\s*/i, '')
    : 'MVP Plumbing & Heating · Trumbull, CT';
  const postedAt = isLive
    ? liveAgentState?.stage === 'submitted'
      ? 'Just now · Live'
      : 'Drafting now...'
    : postedAtOverride
      ? postedAtOverride.replace(/\s*ago$/i, '').trim()
      : '3d';
  const reactionsCount = interactionsOverride ?? 53;
  const commentsList = resolveCommentsList(
    commentsOverride,
    topCommentOverride,
    DEFAULT_LINKEDIN_COMMENTS
  );
  const commentsCount = Math.max(commentsCountOverride ?? 8, commentsList.length);
  const repostsCount =
    interactionsOverride !== undefined
      ? Math.max(2, Math.round(interactionsOverride * 0.11))
      : 6;

  const displayedHeadline = isLive
    ? slicePlainText(draft.headline, liveAgentState!.headlineProgress)
    : draft.headline;
  const displayedBody = isLive
    ? sliceMarkdownSafely(draft.body, liveAgentState!.bodyProgress)
    : draft.body;
  const showHeadlineCaret = isLive && liveAgentState?.stage === 'typing-headline';
  const showBodyCaret = isLive && liveAgentState?.stage === 'typing-body';

  const liLikeCounts = [5, 3, 4];

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#E0DFDC] bg-white font-sans text-[#191919] ${
        compact
          ? 'shadow-[0_2px_12px_rgba(15,23,42,0.06)]'
          : 'shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Authentic LinkedIn Top Accent Bar */}
      <div className="flex items-center justify-between border-b border-[#EBEBEB] bg-white px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          {/* Official LinkedIn Blue 'in' Badge */}
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="4" fill="#0A66C2" />
            <circle cx="8.2" cy="8.2" r="2" fill="#FFFFFF" />
            <rect x="6.5" y="11.5" width="3.4" height="10.2" fill="#FFFFFF" />
            <path
              d="M12.5 11.5H15.8V13C16.5 11.9 17.8 11.2 19.4 11.2C22.4 11.2 23.5 13 23.5 16V21.7H20.1V16.6C20.1 15 19.5 14.1 18.1 14.1C16.6 14.1 15.9 15.1 15.9 16.6V21.7H12.5V11.5Z"
              fill="#FFFFFF"
            />
          </svg>
          <span className="text-[13.5px] font-semibold text-[#191919]">Feed</span>
        </div>

        <div className="flex items-center gap-2 rounded-md bg-[#EDF3F8] px-3 py-1 text-[12px] text-[#5E6D77]">
          <Search className="h-3.5 w-3.5" />
          <span>{feedContextLabel}</span>
        </div>
      </div>

      {isLive && liveAgentState && (
        <LiveAgentComposerBanner
          liveAgentState={liveAgentState}
          targetLabel="LinkedIn Feed"
        />
      )}

      {/* Author Row — Matt Villegas photorealistic profile photo */}
      <div
        className={`flex items-start justify-between gap-3 ${
          compact ? 'px-4 pt-3.5' : 'px-5 pt-4'
        }`}
      >
        <div className="flex items-start gap-3">
          <img
            src={MATT_AVATAR}
            alt="Matt Villegas — MVP Plumbing & Heating"
            className="h-12 w-12 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14.5px] font-semibold text-[#191919]">
                Matt Villegas
              </span>
              <span className="text-[12.5px] text-[#666666]">• 1st</span>
            </div>
            <p className="text-[12px] leading-snug text-[#666666]">
              Owner at MVP Plumbing &amp; Heating, LLC · 4th-Gen Craftsmanship (Trumbull, CT)
            </p>
            <div className="mt-0.5 flex items-center gap-1 text-[12px] text-[#666666]">
              <span>{postedAt}</span>
              <span>•</span>
              <Globe className="h-3 w-3" />
            </div>
          </div>
        </div>

        <span className="shrink-0 rounded-full px-2.5 py-1 text-[13.5px] font-semibold text-[#0A66C2]">
          + Follow
        </span>
      </div>

      {/* Founder Post Copy */}
      <div className={compact ? 'px-4 pt-3 pb-3.5' : 'px-5 pt-3.5 pb-4'}>
        {isLive && (
          <p className="mb-2.5 min-h-[1.35em] text-[14.5px] font-bold leading-[1.42] text-[#191919]">
            {displayedHeadline}
            {showHeadlineCaret && <TypingCaret colorClass="bg-[#0A66C2]" />}
          </p>
        )}
        <div className={isLive ? 'min-h-[24px]' : ''}>
          <FormattedBody
            text={displayedBody}
            paragraphClassName="text-[14px] leading-[1.52] text-[#191919] space-y-1"
            showCaret={showBodyCaret}
            caretColorClass="bg-[#0A66C2]"
          />
        </div>
        {draft.hashtagsOrTags.length > 0 && (!isLive || (liveAgentState?.bodyProgress ?? 0) > 0.85) && (
          <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-[13px] font-semibold text-[#0A66C2]">
            {draft.hashtagsOrTags.map((tag) => (
              <span key={tag}>{tag.startsWith('#') ? tag : `#${tag.replace(/\s+/g, '')}`}</span>
            ))}
          </div>
        )}
      </div>

      {/* Attached LinkedIn Hiring Card */}
      <div
        className={`${
          compact ? 'mx-4' : 'mx-5'
        } overflow-hidden rounded-xl border border-[#DCE1E8] bg-white`}
      >
        <div className="flex h-1 w-full">
          <div className="w-1/2 bg-[#0E6BB5]" />
          <div className="w-1/2 bg-[#DC1B16]" />
        </div>
        <div className="flex flex-col items-start justify-between gap-4 bg-[#F8FAFD] px-5 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <img
                src={companyLogoWide}
                alt="MVP Plumbing & Heating official logo"
                className="h-11 w-auto object-contain"
              />
              <span className="rounded bg-[#DC1B16]/10 px-2 py-0.5 text-[10.5px] font-bold tracking-wider text-[#DC1B16] uppercase">
                Hiring
              </span>
            </div>
            <div className="mt-2.5 text-[15px] font-bold leading-snug text-[#191919]">
              {roleTitle} · <span className="text-[#0E6BB5]">{payRange}</span>
            </div>
            <div className="mt-0.5 text-[12.5px] text-[#666666]">
              MVP Plumbing &amp; Heating · Trumbull, CT (On-site / Fairfield County Routes)
            </div>
          </div>

          <span className="shrink-0 rounded-full bg-[#0A66C2] px-4 py-1.5 text-[13px] font-semibold text-white">
            View job
          </span>
        </div>
      </div>

      {/* Live Composer Submit Bar */}
      {isLive && liveAgentState && (
        <div className={compact ? 'px-4 pb-3' : 'px-5 pb-4'}>
          <LiveSubmitFooter
            platform="linkedin"
            liveAgentState={liveAgentState}
            buttonLabel="Post to LinkedIn Feed"
            submittedLabel="✓ Submitted & Live on LinkedIn!"
            buttonStyleClass="rounded-full bg-[#0A66C2] font-semibold text-white"
            helperNote="Founder post + Job Link pinned in Comment #1 (zero outbound link penalty)"
          />
        </div>
      )}

      {/* Authentic LinkedIn Reactions, Action Bar, Input & All Native Comments (hidden while drafting) */}
      {showPublishedEngagement && (
        <>
          {/* LinkedIn Reaction Summary Row */}
          <div
            className={`flex items-center justify-between py-2.5 text-[12px] text-[#666666] ${
              compact ? 'px-4' : 'px-5'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1">
                <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#378FE9] text-[10px] text-white ring-2 ring-white">
                  👍
                </span>
                <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#6DAE4F] text-[10px] text-white ring-2 ring-white">
                  👏
                </span>
                <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F5BB5C] text-[10px] text-white ring-2 ring-white">
                  💡
                </span>
              </div>
              <span className="tabular-nums font-medium">{reactionsCount}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>
                {commentsCount} {commentsCount === 1 ? 'comment' : 'comments'}
              </span>
              <span>•</span>
              <span>{repostsCount} reposts</span>
            </div>
          </div>

          {/* LinkedIn Action Bar */}
          <div className="mx-4 grid grid-cols-4 border-t border-[#EBEBEB] py-1.5 text-[13px] font-semibold text-[#666666]">
            <div className="flex items-center justify-center gap-1.5 rounded py-1.5">
              <ThumbsUp className="h-4 w-4" />
              <span>Like</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded py-1.5">
              <MessageSquare className="h-4 w-4" />
              <span>Comment</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded py-1.5">
              <Repeat2 className="h-4 w-4" />
              <span>Repost</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 rounded py-1.5">
              <Send className="h-4 w-4" />
              <span>Send</span>
            </div>
          </div>

          {/* LinkedIn "Add a comment..." Input + All Realistic Comments */}
          <div
            className={`border-t border-[#EBEBEB] py-3.5 ${
              compact ? 'px-4' : 'px-5'
            }`}
          >
            {/* Add a comment bar with Matt's real portrait */}
            <div className="flex items-center gap-2.5">
              <img
                src={MATT_AVATAR}
                alt="Matt Villegas"
                className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
              />
              <div className="flex flex-1 items-center justify-between rounded-full border border-[#B2B2B2] bg-white px-4 py-2 text-[13px] text-[#666666]">
                <span>Add a comment...</span>
                <div className="flex items-center gap-2.5 text-[#666666]">
                  <Smile className="h-4 w-4" />
                  <ImageIcon className="h-4 w-4" />
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-[#666666]">
              <span className="inline-flex items-center gap-0.5">
                Most relevant
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
              {commentsCount > commentsList.length && (
                <span className="font-normal text-[#666666]">
                  Showing {commentsList.length} of {commentsCount} comments
                </span>
              )}
            </div>

            {/* All LinkedIn Comments + Indented Matt Author Replies */}
            <div className="mt-3 space-y-4">
              {commentsList.map((comment, idx) => {
                const avatarSrc = getCommenterAvatar(comment.author);
                const shortTime = formatCompactTimestamp(comment.timestamp);
                const likes = liLikeCounts[idx % liLikeCounts.length];
                const hasReply = Boolean(comment.replied && comment.replyText);

                return (
                  <div key={comment.id} className="flex items-start gap-2.5">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={comment.author}
                        className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A66C2]/12 text-[11.5px] font-bold text-[#0A66C2]">
                        {getAuthorInitials(comment.author)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="rounded-lg rounded-tl-none bg-[#F2F2F2] px-3.5 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-[13px] font-semibold text-[#191919]">
                                {comment.author}
                              </span>
                              <span className="text-[11.5px] font-normal text-[#666666]">
                                • 2nd
                              </span>
                            </div>
                            {comment.handle && (
                              <div className="truncate text-[11.5px] text-[#666666]">
                                {comment.handle}
                              </div>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-[11.5px] text-[#666666]">
                            <span>{shortTime}</span>
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </div>
                        </div>

                        <p className="mt-1.5 text-[13px] leading-[1.45] text-[#191919]">
                          {comment.text}
                        </p>
                      </div>

                      <div className="mt-1 flex items-center gap-2 pl-2 text-[11.5px] font-semibold text-[#666666]">
                        <span>Like</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-normal">
                          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#378FE9] text-[8px] text-white">
                            👍
                          </span>
                          <span className="tabular-nums">{likes}</span>
                        </span>
                        <span className="text-[#CCCCCC]">|</span>
                        <span>Reply</span>
                        {hasReply && (
                          <>
                            <span>•</span>
                            <span className="font-normal">1 reply</span>
                          </>
                        )}
                      </div>

                      {/* Indented Nested Matt Villegas Author Reply */}
                      {hasReply && (
                        <div className="mt-3 flex items-start gap-2.5">
                          <img
                            src={MATT_AVATAR}
                            alt="Matt Villegas"
                            className="h-7 w-7 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="rounded-lg rounded-tl-none bg-[#F2F2F2] px-3 py-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[12.5px] font-semibold text-[#191919]">
                                      Matt Villegas
                                    </span>
                                    <span className="rounded bg-[#5E6D77] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                                      Author
                                    </span>
                                  </div>
                                  <div className="truncate text-[11px] text-[#666666]">
                                    Owner at MVP Plumbing &amp; Heating, LLC
                                  </div>
                                </div>
                                <span className="shrink-0 text-[11px] text-[#666666]">
                                  {formatReplyTimestamp(comment.timestamp)}
                                </span>
                              </div>
                              <p className="mt-1 text-[12.5px] leading-[1.45] text-[#191919]">
                                {comment.replyText}
                              </p>
                            </div>
                            <div className="mt-1 flex items-center gap-2 pl-2 text-[11px] font-semibold text-[#666666]">
                              <span>Like</span>
                              <span className="text-[#CCCCCC]">|</span>
                              <span>Reply</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. LOCAL — Exact Authentic Craigslist Fairfield County + CT Trade Board UI */
/* -------------------------------------------------------------------------- */
function LocalCraigslistPostMockup({
  draft,
  companyLogoWide,
  groupNameOverride,
  postedAtOverride,
  compact = false,
  liveAgentState,
}: {
  draft: PlatformDraft;
  companyLogoWide: string;
  groupNameOverride?: string;
  postedAtOverride?: string;
  compact?: boolean;
  liveAgentState?: LiveAgentState;
}) {
  const isLive = Boolean(liveAgentState?.active);
  const showPublishedEngagement = !isLive || liveAgentState?.stage === 'submitted';
  const payRange = extractPaySnippet(draft);
  const postedLabel = isLive
    ? liveAgentState?.stage === 'submitted'
      ? 'posted just now · live'
      : 'drafting listing...'
    : postedAtOverride
      ? /^posted\s/i.test(postedAtOverride)
        ? postedAtOverride
        : `posted ${postedAtOverride}`
      : 'posted 2 hours ago';

  const displayedHeadline = isLive
    ? slicePlainText(draft.headline, liveAgentState!.headlineProgress)
    : draft.headline;
  const displayedBody = isLive
    ? sliceMarkdownSafely(draft.body, liveAgentState!.bodyProgress)
    : draft.body;
  const showHeadlineCaret = isLive && liveAgentState?.stage === 'typing-headline';
  const showBodyCaret = isLive && liveAgentState?.stage === 'typing-body';

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#CCCCCC] bg-white font-sans text-[#222222] ${
        compact
          ? 'shadow-[0_2px_12px_rgba(15,23,42,0.06)]'
          : 'shadow-[0_8px_28px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Authentic Craigslist Header Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#CCCCCC] bg-[#F4F4F4] px-4 py-2.5 text-[13px]">
        {/* Classic CL Circle Badge */}
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#CCCCCC] bg-white text-[12px] font-bold text-[#551A8B]">
          CL
        </span>
        <span className="text-[#888888]">&gt;</span>
        <span className="rounded border border-[#D4D4D4] bg-white px-2 py-0.5 text-[12.5px] font-medium text-[#0000EE]">
          fairfield county, CT
        </span>
        <span className="text-[#888888]">&gt;</span>
        <span className="rounded border border-[#D4D4D4] bg-white px-2 py-0.5 text-[12.5px] font-medium text-[#0000EE]">
          jobs
        </span>
        <span className="text-[#888888]">&gt;</span>
        <span className="rounded border border-[#D4D4D4] bg-white px-2 py-0.5 text-[12.5px] font-medium text-[#551A8B]">
          {groupNameOverride || 'skilled trades / artisan'}
        </span>
      </div>

      {isLive && liveAgentState && (
        <LiveAgentComposerBanner
          liveAgentState={liveAgentState}
          targetLabel="Fairfield County CT & Trade Boards"
        />
      )}

      {/* Main Listing Content */}
      <div className={compact ? 'p-4' : 'p-5'}>
        {/* Reply Button + Favorite + Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded bg-[#2E7D32] px-4 py-1.5 text-[13.5px] font-bold text-white shadow-sm">
              reply
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-[#D4D4D4] bg-[#FAFAFA] px-2.5 py-1 text-[12.5px] text-[#444444]">
              <Star className="h-3.5 w-3.5 text-[#D97706]" />
              <span>favorite</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#666666]">
            <span>{postedLabel}</span>
            <span>·</span>
            <span className="font-medium text-[#222222]">
              Trumbull, CT (383 Unity Rd)
            </span>
          </div>
        </div>

        {/* Listing Headline */}
        <h3 className="mt-4 min-h-[1.3em] text-[19px] leading-[1.3] font-bold text-[#222222]">
          {displayedHeadline}
          {showHeadlineCaret && <TypingCaret colorClass="bg-[#2E7D32]" />}
          {(!isLive || (liveAgentState?.headlineProgress ?? 0) >= 0.95) && (
            <>
              {' '}
              <span className="text-[15px] font-normal text-[#555555]">(Trumbull, CT)</span>
            </>
          )}
        </h3>

        {/* Branded MVP Company Card at Top of Listing */}
        <div className="mt-4 overflow-hidden rounded-lg border border-[#DCDCDC] bg-white">
          <div className="flex h-1.5 w-full">
            <div className="w-1/2 bg-[#DC1B16]" />
            <div className="w-1/2 bg-[#0E6BB5]" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
            <img
              src={companyLogoWide}
              alt="MVP Plumbing & Heating official logo"
              className="h-12 w-auto object-contain"
            />
            <div className="flex flex-col items-start gap-1 text-[12.5px] sm:items-end">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8E1] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#92400E] ring-1 ring-[#F59E0B]/30">
                <span>5.0★ Local Family Shop</span>
              </div>
              <div className="font-semibold text-[#0F172A]">
                <span className="text-[#0E6BB5]">{MVP_COMPANY.phone}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="text-[#475569]">mvpplumb.com</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Classic Craigslist Body + Right Attributes Box */}
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Left: Clean Listing Copy */}
          <div className="min-h-[28px] md:col-span-7">
            <FormattedBody
              text={displayedBody}
              detectUppercaseHeadings
              headingClassName="text-[12.5px] font-bold uppercase tracking-wide text-[#0E6BB5]"
              paragraphClassName="text-[13.5px] leading-[1.56] text-[#222222] space-y-1"
              showCaret={showBodyCaret}
              caretColorClass="bg-[#2E7D32]"
            />
          </div>

          {/* Right: Authentic Craigslist Attributes Box + Mini Trumbull Map */}
          <div className="md:col-span-5">
            <div className="rounded-lg border border-[#DCDCDC] bg-[#F9F9F9] p-3.5">
              {/* Realistic Trumbull Mini Map Preview Box */}
              <div className="mb-3 overflow-hidden rounded border border-[#D4D4D4] bg-white">
                <div className="relative h-28 w-full overflow-hidden bg-[#E9EFE6]">
                  <svg
                    viewBox="0 0 280 120"
                    className="h-full w-full"
                    aria-label="Map of 383 Unity Rd, Trumbull, CT 06611"
                  >
                    {/* Soft Fairfield County residential blocks & park greenery */}
                    <rect width="280" height="120" fill="#EDF2EA" />
                    <rect x="14" y="12" width="66" height="40" rx="4" fill="#DCE9D5" />
                    <rect x="188" y="62" width="76" height="44" rx="4" fill="#DCE9D5" />
                    {/* Pequonnock River accent */}
                    <path
                      d="M48 0 C54 34, 42 74, 58 120"
                      stroke="#BDD8F0"
                      strokeWidth="7"
                      fill="none"
                    />
                    {/* Route 25 / Route 8 / Main St corridors */}
                    <path
                      d="M0 92 L280 42"
                      stroke="#FFFFFF"
                      strokeWidth="7"
                      fill="none"
                    />
                    <path
                      d="M0 92 L280 42"
                      stroke="#F6CF65"
                      strokeWidth="3"
                      fill="none"
                    />
                    <path
                      d="M110 0 L152 120"
                      stroke="#FFFFFF"
                      strokeWidth="6"
                      fill="none"
                    />
                    <path
                      d="M110 0 L152 120"
                      stroke="#D8DEE6"
                      strokeWidth="2"
                      fill="none"
                    />
                    {/* Unity Rd */}
                    <path
                      d="M62 56 L220 74"
                      stroke="#FFFFFF"
                      strokeWidth="5"
                      fill="none"
                    />
                    <path
                      d="M62 56 L220 74"
                      stroke="#CBD5E1"
                      strokeWidth="1.5"
                      fill="none"
                    />
                    {/* Map Labels */}
                    <text
                      x="22"
                      y="28"
                      fill="#5F7464"
                      fontSize="7.5"
                      fontWeight="600"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      Trumbull
                    </text>
                    <text
                      x="196"
                      y="38"
                      fill="#7A6526"
                      fontSize="7"
                      fontWeight="700"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      CT-8 / Merritt
                    </text>
                    <text
                      x="154"
                      y="82"
                      fill="#475569"
                      fontSize="7"
                      fontWeight="600"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      Unity Rd
                    </text>
                    {/* Crisp Pin Marker at 383 Unity Rd */}
                    <circle cx="136" cy="64" r="14" fill="rgba(220, 27, 22, 0.16)" />
                    <circle
                      cx="136"
                      cy="64"
                      r="5.5"
                      fill="#DC1B16"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </svg>
                  <span className="absolute right-2 bottom-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[9.5px] font-medium text-[#555555] shadow-sm">
                    © OpenStreetMap
                  </span>
                </div>
                <div className="border-t border-[#E4E4E4] bg-white px-2.5 py-2 text-[11.5px]">
                  <div className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC1B16]" />
                    <span className="font-semibold leading-snug text-[#111111]">
                      383 Unity Rd, Trumbull, CT 06611
                    </span>
                  </div>
                  <div className="mt-1 pl-5">
                    <a
                      href="https://maps.google.com/?q=383+Unity+Rd,+Trumbull,+CT+06611"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0000EE] hover:underline"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-[12px]">
                <div className="rounded border border-[#E4E4E4] bg-white px-2.5 py-1.5">
                  <span className="text-[#666666]">compensation: </span>
                  <strong className="font-bold text-[#111111]">{payRange} + van</strong>
                </div>
                <div className="rounded border border-[#E4E4E4] bg-white px-2.5 py-1.5">
                  <span className="text-[#666666]">employment type: </span>
                  <strong className="font-bold text-[#111111]">full-time</strong>
                </div>
                <div className="rounded border border-[#E4E4E4] bg-white px-2.5 py-1.5">
                  <span className="text-[#666666]">location: </span>
                  <strong className="font-bold text-[#111111]">Trumbull, CT 06611</strong>
                </div>
                <div className="rounded border border-[#E4E4E4] bg-white px-2.5 py-1.5">
                  <span className="text-[#666666]">CTDOL Sponsor: </span>
                  <strong className="font-bold text-[#0E6BB5]">Yes</strong>
                </div>
              </div>

              <div className="mt-3 border-t border-[#E4E4E4] pt-2.5 text-[11px] leading-relaxed text-[#666666]">
                Cross-posted to <strong className="text-[#333333]">CHCC / CT-PHCC</strong> &amp;{' '}
                <strong className="text-[#333333]">Porter &amp; Chester / Lincoln Tech</strong>{' '}
                trade boards.
              </div>
            </div>
          </div>
        </div>

        {isLive && liveAgentState && (
          <LiveSubmitFooter
            platform="local"
            liveAgentState={liveAgentState}
            buttonLabel="Publish to Fairfield County CT"
            submittedLabel="✓ Submitted & Live on Fairfield County CT & Trade Boards!"
            buttonStyleClass="rounded bg-[#2E7D32] font-bold text-white"
            helperNote="Publishing to Craigslist Fairfield CT + CHCC + Porter & Chester / Lincoln Tech"
          />
        )}

        {/* Authentic Craigslist Footer Metadata Bar */}
        {showPublishedEngagement && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] pt-3 text-[11.5px] text-[#666666]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>post id: 7849201843</span>
              <span>·</span>
              <span>posted: 2 hours ago</span>
              <span>·</span>
              <span>updated: 42 minutes ago</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded border border-[#DCDCDC] bg-[#F7F7F7] px-2 py-0.5 text-[11px] font-medium text-[#551A8B]">
              <span>♥ best of</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function PlatformPostMockup({
  draft,
  companyLogoWide = './mvp-logo-wide.webp',
  companyLogoSquare = './mvp-logo.png',
  groupNameOverride,
  postedAtOverride,
  interactionsOverride,
  commentsCountOverride,
  topCommentOverride,
  commentsOverride,
  compact = false,
  liveAgentState,
}: PlatformPostMockupProps) {
  switch (draft.platform) {
    case 'reddit':
      return (
        <RedditPostMockup
          draft={draft}
          companyLogoWide={companyLogoWide}
          groupNameOverride={groupNameOverride}
          postedAtOverride={postedAtOverride}
          interactionsOverride={interactionsOverride}
          commentsCountOverride={commentsCountOverride}
          topCommentOverride={topCommentOverride}
          commentsOverride={commentsOverride}
          compact={compact}
          liveAgentState={liveAgentState}
        />
      );
    case 'facebook':
      return (
        <FacebookPostMockup
          draft={draft}
          companyLogoWide={companyLogoWide}
          companyLogoSquare={companyLogoSquare}
          groupNameOverride={groupNameOverride}
          postedAtOverride={postedAtOverride}
          interactionsOverride={interactionsOverride}
          commentsCountOverride={commentsCountOverride}
          topCommentOverride={topCommentOverride}
          commentsOverride={commentsOverride}
          compact={compact}
          liveAgentState={liveAgentState}
        />
      );
    case 'indeed':
      return (
        <IndeedPostMockup
          draft={draft}
          companyLogoSquare={companyLogoSquare}
          groupNameOverride={groupNameOverride}
          postedAtOverride={postedAtOverride}
          compact={compact}
          liveAgentState={liveAgentState}
        />
      );
    case 'linkedin':
      return (
        <LinkedInPostMockup
          draft={draft}
          companyLogoWide={companyLogoWide}
          companyLogoSquare={companyLogoSquare}
          groupNameOverride={groupNameOverride}
          postedAtOverride={postedAtOverride}
          interactionsOverride={interactionsOverride}
          commentsCountOverride={commentsCountOverride}
          topCommentOverride={topCommentOverride}
          commentsOverride={commentsOverride}
          compact={compact}
          liveAgentState={liveAgentState}
        />
      );
    case 'local':
      return (
        <LocalCraigslistPostMockup
          draft={draft}
          companyLogoWide={companyLogoWide}
          groupNameOverride={groupNameOverride}
          postedAtOverride={postedAtOverride}
          compact={compact}
          liveAgentState={liveAgentState}
        />
      );
  }
}
