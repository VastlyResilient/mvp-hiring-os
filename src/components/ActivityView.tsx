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
import {
  getCommenterAvatar,
  MATT_AVATAR,
  RedditSnooAvatar,
} from '../utils/avatars';
import { generatePlatformDrafts, parseLinkedInPost } from '../utils/copyGenerator';
import { MessagePlatform, PlatformIcon } from './PlatformIcon';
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
  if (lower.includes('stocked sprinters') || lower.includes('lead service tech')) {
    return `Just sent you a DM ${firstName}! Zero PE scripts, heavily stocked Sprinters, and always happy to meet an experienced CT lead service tech — text Matt directly anytime at (203) 443-6685.`;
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
      {/* Signature Bento Pro Overview Card: #F6F6F6 Nested 3-Stat Strip (First Stat Elevated White) */}
      <section className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[16px] font-semibold tracking-tight text-[#1A1D1F]">
            Live Reach Overview
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F6F6] px-3 py-1 text-[12px] font-medium text-[#6F767E]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-live-dot" />
            {posts.length} active channels
          </span>
        </div>

        <div className="rounded-[20px] bg-[#F6F6F6] p-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Stat 1: Elevated Pure-White Inner Card */}
          <div className="rounded-[16px] bg-white border border-[#EFEFEF]/80 shadow-[0_4px_16px_rgba(15,23,42,0.05)] px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#6F767E]">Avg Engagement</span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Top 5% CT
              </span>
            </div>
            <div className="mt-2.5 text-[28px] font-semibold tracking-tight text-[#1A1D1F] tabular-nums leading-none">
              {metrics.avgEngagement.toFixed(1)}
              <span className="ml-1 text-[15px] font-normal text-[#9A9FA5]">/ 10</span>
            </div>
          </div>

          {/* Stat 2: Soft Recessed on #F6F6F6 */}
          <div className="rounded-[16px] px-5 py-4">
            <div className="text-[13px] font-medium text-[#6F767E]">Local CT Views</div>
            <div className="mt-2.5 text-[28px] font-semibold tracking-tight text-[#1A1D1F] tabular-nums leading-none">
              {metrics.totalViews.toLocaleString()}
            </div>
          </div>

          {/* Stat 3: Soft Recessed on #F6F6F6 */}
          <div className="rounded-[16px] px-5 py-4">
            <div className="text-[13px] font-medium text-[#6F767E]">Qualified Applicants</div>
            <div className="mt-2.5 text-[28px] font-semibold tracking-tight text-[#1A1D1F] tabular-nums leading-none">
              {metrics.totalQualified}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Pill Platform Filter Bar with Real PlatformIcons + Charcoal New Post Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter published posts by platform"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const active = platformFilter === tab.id;
            const count = countsByPlatform[tab.id] ?? 0;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatformFilter(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] transition-all ${
                  active
                    ? 'border-[#1A1D1F] bg-[#1A1D1F] text-white font-semibold shadow-sm'
                    : 'border-[#EFEFEF] bg-white text-[#1A1D1F] hover:bg-[#F6F6F6] font-medium shadow-[0_2px_8px_rgba(15,23,42,0.03)]'
                }`}
              >
                {tab.id === 'all' ? (
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                ) : (
                  renderPlatformBadgeIcon(tab.id, 18)
                )}
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums leading-none ${
                    active
                      ? 'bg-white/20 text-white font-semibold'
                      : 'bg-[#F6F6F6] text-[#6F767E]'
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
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1D1F] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#111315] shadow-sm transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New Post
        </button>
      </div>

      {/* Published Posts List — Generous Pure-White Bento Cards */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-12 text-center text-[14px] text-[#6F767E]">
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
                className="bg-white border border-[#EFEFEF] rounded-[24px] shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden"
              >
                {/* Clean Post Card Header Row */}
                <div className="px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Platform Icon + Group Name + Job Role + Timestamp */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="mt-0.5 shrink-0">
                      {renderPlatformBadgeIcon(post.platform, 32)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <a
                          href={post.groupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[15px] font-semibold text-[#1A1D1F] hover:text-[#0E6BB5] transition-colors"
                        >
                          <span className="truncate">{post.groupName}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9A9FA5]" />
                        </a>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#6F767E]">
                        <span className="truncate">{post.jobTitle}</span>
                        <span className="text-[#D1D5DB]">·</span>
                        <span className="whitespace-nowrap text-[#9A9FA5]">
                          {shortTime}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Clean Tabular Metrics */}
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] tabular-nums shrink-0 pl-11 lg:pl-0">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 font-semibold ${
                        post.engagementRating >= 9.0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#EFF6FF] text-[#0E6BB5]'
                      }`}
                    >
                      {post.engagementRating.toFixed(1)} / 10
                    </span>

                    <span className="inline-flex items-center rounded-full bg-[#F6F6F6] px-3 py-1 text-[#6F767E]">
                      <span className="font-semibold text-[#1A1D1F] mr-1">
                        {post.views.toLocaleString()}
                      </span>
                      views
                    </span>

                    <span className="inline-flex items-center rounded-full bg-[#F6F6F6] px-3 py-1 text-[#6F767E]">
                      <span className="font-semibold text-[#1A1D1F] mr-1">
                        {post.interactions}
                      </span>
                      interactions
                    </span>

                    <span className="inline-flex items-center rounded-full bg-[#F6F6F6] px-3 py-1 text-[#6F767E]">
                      <span className="font-semibold text-[#1A1D1F] mr-1">
                        {post.qualifiedCount}
                      </span>
                      qualified
                    </span>
                  </div>
                </div>

                {/* Clean Pill Action Strip: View Actual Post / Hide Post + Comments (N) */}
                <div className="px-6 py-3 border-t border-[#F3F4F6] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePostPreview(post.id)}
                      aria-expanded={isPostVisible}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                        isPostVisible
                          ? 'border-[#1A1D1F] bg-[#1A1D1F] text-white'
                          : 'border-[#EFEFEF] bg-[#F6F6F6] text-[#1A1D1F] hover:bg-[#ECEEEF]'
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
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                        isCommentsOpen
                          ? 'border-[#1A1D1F]/20 bg-[#EFEFEF] text-[#1A1D1F]'
                          : 'border-[#EFEFEF] bg-white text-[#1A1D1F] hover:bg-[#F6F6F6]'
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#6F767E]" />
                      <span>Comments ({post.commentsCount})</span>
                      {unansweredCount > 0 && (
                        <span
                          aria-label={`${unansweredCount} unanswered`}
                          className="h-1.5 w-1.5 rounded-full bg-[#DC1B16]"
                        />
                      )}
                      {isCommentsOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-[#6F767E]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#6F767E]" />
                      )}
                    </button>
                  </div>

                  {unansweredCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-3 py-1 text-[12px] font-medium text-[#DC1B16]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#DC1B16]" />
                      {unansweredCount}{' '}
                      {unansweredCount === 1 ? 'comment needs' : 'comments need'} reply
                    </span>
                  )}
                </div>

                {/* Actual Published Post Showcase (Full Native Platform UI inside Soft Bento Frame) */}
                {isPostVisible && (
                  <div className="px-5 pb-5 pt-2 sm:px-6 sm:pb-6">
                    <div className="rounded-[20px] bg-[#F6F6F6] p-4 sm:p-5">
                      <div className="mx-auto max-w-[740px]">
                        <PlatformPostMockup
                          draft={draft}
                          groupNameOverride={post.groupName}
                          postedAtOverride={shortTime}
                          interactionsOverride={post.interactions}
                          commentsCountOverride={post.commentsCount}
                          topCommentOverride={topComment}
                          commentsOverride={post.comments}
                          compact
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Expandable Inline Comments & Reply Drawer */}
                {isCommentsOpen && (
                  <div className="px-5 pb-5 pt-1 sm:px-6 sm:pb-6">
                    <div className="rounded-[20px] bg-[#F6F6F6] p-4 sm:p-5 space-y-4">
                      {post.comments.length === 0 ? (
                        <p className="text-[13px] text-[#6F767E]">
                          Direct job board listing — applicants apply privately and appear in
                          Candidates.
                        </p>
                      ) : (
                        post.comments.map((comment) => {
                          const commentDraft = replyDrafts[comment.id] ?? '';
                          const isRedditHandle =
                            post.platform === 'reddit' ||
                            comment.author.toLowerCase().startsWith('u/');
                          const commenterPhoto = getCommenterAvatar(comment.author);
                          return (
                            <div
                              key={comment.id}
                              className="rounded-[16px] bg-white border border-[#EFEFEF] p-4 space-y-2.5"
                            >
                              <div className="flex items-start gap-3">
                                {commenterPhoto && !isRedditHandle ? (
                                  <img
                                    src={commenterPhoto}
                                    alt={comment.author}
                                    className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                                  />
                                ) : isRedditHandle ? (
                                  <RedditSnooAvatar
                                    handle={comment.author}
                                    size={34}
                                    className="mt-0.5"
                                  />
                                ) : commenterPhoto ? (
                                  <img
                                    src={commenterPhoto}
                                    alt={comment.author}
                                    className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-1 ring-black/10"
                                  />
                                ) : (
                                  <RedditSnooAvatar
                                    handle={comment.author}
                                    size={34}
                                    className="mt-0.5"
                                  />
                                )}

                                <div className="min-w-0 flex-1 space-y-2">
                                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                                    <span className="font-semibold text-[#1A1D1F]">
                                      {comment.author}
                                    </span>
                                    {comment.handle && (
                                      <span className="text-[#9A9FA5]">· {comment.handle}</span>
                                    )}
                                    <span className="text-[#9A9FA5]">· {comment.timestamp}</span>
                                  </div>

                                  <p className="text-[13.5px] leading-relaxed text-[#1A1D1F]">
                                    {comment.text}
                                  </p>

                                  {comment.replied && comment.replyText ? (
                                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/60 px-3.5 py-2.5 text-[12.5px] text-[#1A1D1F] flex items-start gap-2.5">
                                      <img
                                        src={MATT_AVATAR}
                                        alt="Matt Villegas"
                                        className="h-6 w-6 rounded-full object-cover object-top ring-1 ring-white shrink-0 mt-0.5"
                                      />
                                      <div className="min-w-0">
                                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 mr-1.5">
                                          <Check className="h-3 w-3" />
                                          Matt replied:
                                        </span>
                                        <span className="text-slate-700">{comment.replyText}</span>
                                      </div>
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
                                        className="flex-1 rounded-full border border-[#EFEFEF] bg-[#F6F6F6] px-4 py-2 text-[13px] text-[#1A1D1F] placeholder:text-[#9A9FA5] focus:bg-white focus:border-[#1A1D1F]/30 focus:outline-none transition-colors"
                                      />
                                      <div className="flex items-center gap-2 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => handleDraftReply(post, comment)}
                                          className="rounded-full border border-[#EFEFEF] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1A1D1F] hover:bg-[#F6F6F6] transition-colors"
                                        >
                                          Draft reply
                                        </button>
                                        <button
                                          type="submit"
                                          disabled={!commentDraft.trim()}
                                          className="rounded-full bg-[#1A1D1F] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#111315] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                        >
                                          Reply
                                        </button>
                                      </div>
                                    </form>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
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
