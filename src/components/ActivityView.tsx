import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
} from 'lucide-react';
import { ActivityPost, PlatformKey, PostComment } from '../types';

export interface ActivityViewProps {
  posts: ActivityPost[];
  onReplyComment: (postId: string, commentId: string, replyText: string) => void;
  onNavigateStudio: () => void;
}

type PlatformFilter = 'all' | PlatformKey;

const PLATFORM_SHORT_LABEL: Record<PlatformKey, string> = {
  reddit: 'Reddit',
  facebook: 'Facebook',
  indeed: 'Indeed',
  linkedin: 'LinkedIn',
  local: 'CT Local',
};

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

export function ActivityView({
  posts,
  onReplyComment,
  onNavigateStudio,
}: ActivityViewProps) {
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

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

  const toggleComments = (postId: string) => {
    setExpandedPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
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
      {/* ONE clean 3-stat horizontal bar */}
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

      {/* Simple 1-row filter tabs + subtle + New Post link */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEBEB]">
        <div className="flex items-center gap-6 overflow-x-auto">
          {filterTabs.map((tab) => {
            const active = platformFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlatformFilter(tab.id)}
                className={`pb-3 text-[13.5px] whitespace-nowrap transition-colors border-b-2 -mb-px ${
                  active
                    ? 'border-[#0E6BB5] text-[#0E6BB5] font-medium'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNavigateStudio}
          className="pb-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#0E6BB5] hover:text-[#09528D] transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New Post
        </button>
      </div>

      {/* Clean white list of live posts */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden divide-y divide-[#F1F5F9]">
        {filteredPosts.length === 0 ? (
          <div className="p-10 text-center text-[13.5px] text-slate-500">
            No live posts on this channel yet.
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isExpanded = !!expandedPostIds[post.id];
            const unansweredCount = post.comments.filter((c) => !c.replied).length;

            return (
              <div key={post.id}>
                <div className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#FAFAFA]/70 transition-colors">
                  {/* Left: Group link + Platform label */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={post.groupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[14px] font-semibold text-slate-900 hover:text-[#0E6BB5] transition-colors"
                      >
                        {post.groupName}
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                      </a>
                      <span className="text-[12px] text-slate-400">
                        {PLATFORM_SHORT_LABEL[post.platform]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-slate-500 truncate">
                      {post.jobTitle}
                    </p>
                  </div>

                  {/* Right: Engagement Rating, Views, Interactions, Comments toggle */}
                  <div className="flex flex-wrap items-center gap-5 text-[13px] tabular-nums shrink-0">
                    <span
                      className={`font-semibold ${
                        post.engagementRating >= 9.0
                          ? 'text-emerald-600'
                          : 'text-[#0E6BB5]'
                      }`}
                    >
                      {post.engagementRating.toFixed(1)} / 10
                    </span>

                    <span className="text-slate-600">
                      <span className="font-medium text-slate-900">
                        {post.views.toLocaleString()}
                      </span>{' '}
                      views
                    </span>

                    <span className="text-slate-600">
                      <span className="font-medium text-slate-900">
                        {post.interactions}
                      </span>{' '}
                      interactions
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleComments(post.id)}
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-700 hover:text-[#0E6BB5] transition-colors"
                    >
                      {unansweredCount > 0 && (
                        <span
                          aria-label={`${unansweredCount} unanswered`}
                          className="h-1.5 w-1.5 rounded-full bg-[#DC1B16]"
                        />
                      )}
                      <span>
                        {post.commentsCount}{' '}
                        {post.commentsCount === 1 ? 'comment' : 'comments'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded clean comment rows */}
                {isExpanded && (
                  <div className="bg-[#FAFAFA] border-t border-[#F1F5F9] px-5 py-4 space-y-4">
                    {post.comments.length === 0 ? (
                      <p className="text-[12.5px] text-slate-500">
                        Direct job board listing — applicants apply privately and appear in Candidates.
                      </p>
                    ) : (
                      post.comments.map((comment) => {
                        const draft = replyDrafts[comment.id] ?? '';
                        return (
                          <div
                            key={comment.id}
                            className="space-y-2 pb-4 last:pb-0 border-b last:border-b-0 border-[#EBEBEB]/80"
                          >
                            <div className="flex items-center gap-2 text-[12px]">
                              <span className="font-medium text-slate-900">
                                {comment.author}
                              </span>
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
                                  value={draft}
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
                                    disabled={!draft.trim()}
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
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
