import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Plus,
} from 'lucide-react';
import {
  ActivityPost,
  PlatformDraft,
  PlatformKey,
  PostComment,
} from '../types';
import { JOB_PRESETS } from '../data/mvpData';
import { generatePlatformDrafts, parseLinkedInPost } from '../utils/copyGenerator';
import {
  MessagePlatform,
  PLATFORM_META,
  PlatformIcon,
} from './PlatformIcon';
import { PlatformPostMockup, TopCommentOverride } from './PlatformPostMockup';

export interface ActivityViewProps {
  posts: ActivityPost[];
  onReplyComment: (postId: string, commentId: string, replyText: string) => void;
  onNavigateStudio: () => void;
}

type PlatformFilter = 'all' | PlatformKey;

const PLATFORM_TO_META_KEY: Partial<Record<PlatformKey, MessagePlatform>> = {
  reddit: 'Reddit',
  facebook: 'Facebook',
  indeed: 'Indeed',
  linkedin: 'LinkedIn',
};

function extractShortPostedAt(postedAt: string): string {
  const firstSegment = postedAt.split('·')[0]?.trim() || postedAt;
  const cleaned = firstSegment.replace(/^posted\s+/i, '').trim();
  return cleaned || 'Just now';
}

function generateAiReplyDraft(post: ActivityPost, comment: PostComment): string {
  const firstName = comment.author.startsWith('u/')
    ? comment.author
    : comment.author.split(' ')[0];
  const lower = comment.text.toLowerCase();

  if (lower.includes('on-call') || lower.includes('servicetitan') || lower.includes('housecall')) {
    return `Great question ${firstName} — Matt here at MVP. We run ServiceTitan, every Sprinter is stocked so you aren't burning hours at supply houses, and on-call is 1 week in 5 for true no-heat emergencies only. Text me anytime at (203) 443-6685.`;
  }
  if (lower.includes('lincoln tech') || lower.includes('nephew') || lower.includes('epa 608')) {
    return `Thanks ${firstName}! Yes — we love hiring sharp Lincoln Tech Shelton grads with EPA 608 and we register CTDOL apprenticeship hours starting at $23–$29/hr. Have your nephew text Matt directly at (203) 443-6685.`;
  }
  if (comment.sentiment === 'referral') {
    return `Thank you ${firstName} — word-of-mouth from Trumbull & Fairfield County neighbors means everything to our family shop! Feel free to share our direct line (203) 443-6685.`;
  }
  return `Thanks for reaching out ${firstName}! Matt Villegas here at MVP Plumbing & Heating (383 Unity Rd, Trumbull). Happy to share exact pay & schedule details for our ${post.jobTitle} role — text (203) 443-6685 anytime.`;
}

function renderPlatformBadgeIcon(platform: PlatformKey, size: number) {
  const metaKey = PLATFORM_TO_META_KEY[platform];
  if (metaKey) {
    return <PlatformIcon channel={metaKey} size={size} />;
  }
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#0E6BB5] text-white"
      aria-label="CT Local"
    >
      <MapPin className="h-3.5 w-3.5" />
    </span>
  );
}

export function ActivityView({
  posts,
  onReplyComment,
  onNavigateStudio,
}: ActivityViewProps) {
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [openPostIds, setOpenPostIds] = useState<Record<string, boolean>>(() =>
    posts[0] ? { [posts[0].id]: true } : {}
  );
  const [openCommentIds, setOpenCommentIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Precompute authentic native drafts for each Job Preset once
  const draftsByJobId = useMemo(() => {
    const map: Record<string, PlatformDraft[]> = {};
    JOB_PRESETS.forEach((preset) => {
      const parsed = parseLinkedInPost(preset.linkedInRawText);
      map[preset.id] = generatePlatformDrafts(preset.linkedInRawText, parsed);
    });
    return map;
  }, []);

  const getDraftForPost = (post: ActivityPost): PlatformDraft => {
    const knownDrafts = draftsByJobId[post.jobId];
    if (knownDrafts) {
      return knownDrafts.find((d) => d.platform === post.platform) || knownDrafts[0];
    }
    const fallbackDrafts = draftsByJobId[JOB_PRESETS[0].id];
    const base =
      fallbackDrafts.find((d) => d.platform === post.platform) || fallbackDrafts[0];
    if (post.snippet) {
      return { ...base, headline: post.snippet };
    }
    return base;
  };

  const metrics = useMemo(() => {
    const totalPosts = posts.length;
    const avgEngagement =
      totalPosts > 0
        ? posts.reduce((sum, p) => sum + p.engagementRating, 0) / totalPosts
        : 0;
    const totalViews = posts.reduce((sum, p) => sum + p.views, 0);
    const totalQualified = posts.reduce((sum, p) => sum + p.qualifiedCount, 0);

    return { avgEngagement, totalViews, totalQualified };
  }, [posts]);

  const countsByPlatform = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    posts.forEach((p) => {
      counts[p.platform] = (counts[p.platform] ?? 0) + 1;
    });
    return counts;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (platformFilter === 'all') return posts;
    return posts.filter((p) => p.platform === platformFilter);
  }, [posts, platformFilter]);

  const filterTabs = useMemo(() => {
    const base: { id: PlatformFilter; label: string }[] = [
      { id: 'all', label: 'All' },
      { id: 'reddit', label: 'Reddit' },
      { id: 'facebook', label: 'Facebook' },
      { id: 'indeed', label: 'Indeed' },
      { id: 'linkedin', label: 'LinkedIn' },
    ];
    if (posts.some((p) => p.platform === 'local')) {
      base.push({ id: 'local', label: 'CT Local' });
    }
    return base;
  }, [posts]);

  const togglePostPreview = (postId: string) => {
    setOpenPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const toggleComments = (postId: string) => {
    setOpenCommentIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleDraftReply = (post: ActivityPost, comment: PostComment) => {
    setReplyDrafts((prev) => ({
      ...prev,
      [comment.id]: generateAiReplyDraft(post, comment),
    }));
  };

  const handleSubmitReply = (postId: string, commentId: string) => {
    const text = (replyDrafts[commentId] ?? '').trim();
    if (!text) return;
    onReplyComment(postId, commentId, text);
    setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
  };

  return (
    <div className="space-y-5">
      {/* Ultra-clean 3-stat horizontal summary bar */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#F1F5F9]">
        <div className="px-6 py-5">
          <div className="text-[24px] font-semibold tracking-tight text-slate-900 tabular-nums">
            {metrics.avgEngagement.toFixed(1)}{' '}
            <span className="text-[14px] font-normal text-slate-400">/ 10</span>
          </div>
          <div className="mt-1 text-[13px] text-slate-500">Avg Engagement</div>
        </div>

        <div className="px-6 py-5">
          <div className="text-[24px] font-semibold tracking-tight text-slate-900 tabular-nums">
            {metrics.totalViews.toLocaleString()}
          </div>
          <div className="mt-1 text-[13px] text-slate-500">Local CT Views</div>
        </div>

        <div className="px-6 py-5">
          <div className="text-[24px] font-semibold tracking-tight text-slate-900 tabular-nums">
            {metrics.totalQualified}
          </div>
          <div className="mt-1 text-[13px] text-slate-500">Qualified Applicants</div>
        </div>
      </div>

      {/* Platform Filter Tabs with Real Full-Color Platform Icons + New Post button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter published posts by platform"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const active = platformFilter === tab.id;
            const count = countsByPlatform[tab.id] ?? 0;

            if (tab.id === 'all') {
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPlatformFilter('all')}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] transition-all ${
                    active
                      ? 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5] font-semibold shadow-xs'
                      : 'border-[#EBEBEB] bg-white text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                      active
                        ? 'bg-[#0E6BB5]/15 text-[#0E6BB5]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            }

            const metaKey = PLATFORM_TO_META_KEY[tab.id];
            const meta = metaKey ? PLATFORM_META[metaKey] : null;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatformFilter(tab.id)}
                style={
                  active && meta
                    ? {
                        borderColor: meta.color,
                        backgroundColor: meta.bgSoft,
                      }
                    : undefined
                }
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] transition-all ${
                  active
                    ? meta
                      ? 'text-slate-900 font-semibold shadow-xs'
                      : 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5] font-semibold shadow-xs'
                    : 'border-[#EBEBEB] bg-white text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                {renderPlatformBadgeIcon(tab.id, 18)}
                <span>{tab.label}</span>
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

        <button
          type="button"
          onClick={onNavigateStudio}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#0E6BB5] hover:border-[#0E6BB5]/40 hover:bg-[#EFF6FF]/60 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New Post
        </button>
      </div>

      {/* Published Posts List — Pure white cards with hairline borders */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-[#EBEBEB] rounded-xl p-10 text-center text-[13.5px] text-slate-500">
          No live posts on this channel yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const isPostVisible = !!openPostIds[post.id];
            const isCommentsOpen = !!openCommentIds[post.id];
            const unansweredCount = post.comments.filter((c) => !c.replied).length;
            const shortTime = extractShortPostedAt(post.postedAt);
            const draft = getDraftForPost(post);
            const topComment: TopCommentOverride | undefined = post.comments[0]
              ? {
                  author: post.comments[0].author,
                  handle: post.comments[0].handle,
                  text: post.comments[0].text,
                  timestamp: post.comments[0].timestamp,
                }
              : undefined;

            return (
              <article
                key={post.id}
                className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden"
              >
                {/* Clean Post Card Header Row */}
                <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Platform Icon + Group Name + Job Role + Timestamp */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="mt-0.5 shrink-0">
                      {renderPlatformBadgeIcon(post.platform, 28)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <a
                          href={post.groupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-slate-900 hover:text-[#0E6BB5] transition-colors"
                        >
                          <span className="truncate">{post.groupName}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </a>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-slate-500">
                        <span className="truncate">{post.jobTitle}</span>
                        <span className="text-slate-300">·</span>
                        <span className="whitespace-nowrap text-slate-400">
                          {shortTime}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Engagement Rating, Views, Interactions, Qualified */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] tabular-nums shrink-0 pl-10 lg:pl-0">
                    <span
                      className={`font-semibold ${
                        post.engagementRating >= 9.0
                          ? 'text-emerald-600'
                          : 'text-[#0E6BB5]'
                      }`}
                    >
                      {post.engagementRating.toFixed(1)} / 10
                    </span>

                    <span className="text-slate-500">
                      <span className="font-medium text-slate-900">
                        {post.views.toLocaleString()}
                      </span>{' '}
                      views
                    </span>

                    <span className="text-slate-500">
                      <span className="font-medium text-slate-900">
                        {post.interactions}
                      </span>{' '}
                      interactions
                    </span>

                    <span className="text-slate-500">
                      <span className="font-medium text-slate-900">
                        {post.qualifiedCount}
                      </span>{' '}
                      qualified
                    </span>
                  </div>
                </div>

                {/* Clean Action Strip: View Actual Post / Hide Post + Comments (N) */}
                <div className="px-5 py-2.5 border-t border-[#F1F5F9] bg-[#FCFCFD] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePostPreview(post.id)}
                      aria-expanded={isPostVisible}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                        isPostVisible
                          ? 'border-[#0E6BB5]/30 bg-[#EFF6FF] text-[#0E6BB5]'
                          : 'border-[#EBEBEB] bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {isPostVisible ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide Post</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Actual Post</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleComments(post.id)}
                      aria-expanded={isCommentsOpen}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                        isCommentsOpen
                          ? 'border-slate-300 bg-slate-100/80 text-slate-900'
                          : 'border-[#EBEBEB] bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                      <span>Comments ({post.commentsCount})</span>
                      {unansweredCount > 0 && (
                        <span
                          aria-label={`${unansweredCount} unanswered`}
                          className="h-1.5 w-1.5 rounded-full bg-[#DC1B16]"
                        />
                      )}
                      {isCommentsOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </button>
                  </div>

                  {unansweredCount > 0 && (
                    <span className="text-[12px] font-medium text-[#DC1B16]">
                      {unansweredCount} {unansweredCount === 1 ? 'comment needs' : 'comments need'} reply
                    </span>
                  )}
                </div>

                {/* Actual Published Post Showcase (Full Native Platform UI) */}
                {isPostVisible && (
                  <div className="border-t border-[#F1F5F9] bg-[#F8FAFC] px-4 py-5 sm:px-6">
                    <div className="mx-auto max-w-[740px]">
                      <PlatformPostMockup
                        draft={draft}
                        groupNameOverride={post.groupName}
                        postedAtOverride={shortTime}
                        interactionsOverride={post.interactions}
                        commentsCountOverride={post.commentsCount}
                        topCommentOverride={topComment}
                        compact
                      />
                    </div>
                  </div>
                )}

                {/* Expandable Inline Comments & Reply Drawer */}
                {isCommentsOpen && (
                  <div className="bg-[#FAFAFA] border-t border-[#F1F5F9] px-5 py-4 space-y-4">
                    {post.comments.length === 0 ? (
                      <p className="text-[12.5px] text-slate-500">
                        Direct job board listing — applicants apply privately and appear in Candidates.
                      </p>
                    ) : (
                      post.comments.map((comment) => {
                        const commentDraft = replyDrafts[comment.id] ?? '';
                        return (
                          <div
                            key={comment.id}
                            className="space-y-2 pb-4 last:pb-0 border-b last:border-b-0 border-[#EBEBEB]/80"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[12px]">
                              <span className="font-medium text-slate-900">
                                {comment.author}
                              </span>
                              {comment.handle && (
                                <span className="text-slate-400">
                                  · {comment.handle}
                                </span>
                              )}
                              <span className="text-slate-400">· {comment.timestamp}</span>
                            </div>

                            <p className="text-[13px] leading-relaxed text-slate-700">
                              {comment.text}
                            </p>

                            {comment.replied && comment.replyText ? (
                              <div className="pl-3 border-l-2 border-emerald-200 text-[12.5px] text-slate-600">
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 mr-1.5">
                                  <Check className="h-3 w-3" />
                                  Matt replied:
                                </span>
                                {comment.replyText}
                              </div>
                            ) : (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSubmitReply(post.id, comment.id);
                                }}
                                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1"
                              >
                                <input
                                  type="text"
                                  value={commentDraft}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [comment.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={`Reply to ${comment.author}...`}
                                  className="flex-1 rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#0E6BB5] focus:outline-none"
                                />
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleDraftReply(post, comment)}
                                    className="rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-[#FAFAFA] transition-colors"
                                  >
                                    Draft reply
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={!commentDraft.trim()}
                                    className="rounded-lg bg-[#0E6BB5] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#09528D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                  >
                                    Reply
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
