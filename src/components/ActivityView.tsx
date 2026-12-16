import React, { useMemo, useState } from 'react';
import {
  ActivityPost,
  PlatformKey,
  PostComment,
} from '../types';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

export interface ActivityViewProps {
  posts: ActivityPost[];
  onReplyComment: (postId: string, commentId: string, replyText: string) => void;
  onNavigateStudio: () => void;
}

type PlatformFilter = 'all' | PlatformKey;
type StatusFilter = 'all' | ActivityPost['status'] | 'unanswered';

const PLATFORM_STYLES: Record<
  PlatformKey,
  { label: string; badgeBg: string; badgeText: string; barColor: string; dotColor: string }
> = {
  reddit: {
    label: 'Reddit',
    badgeBg: 'bg-orange-50 border-orange-200',
    badgeText: 'text-orange-700',
    barColor: 'bg-orange-500',
    dotColor: 'bg-orange-500',
  },
  facebook: {
    label: 'Facebook Groups',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-[#0E6BB5]',
    barColor: 'bg-[#0E6BB5]',
    dotColor: 'bg-[#0E6BB5]',
  },
  indeed: {
    label: 'Indeed',
    badgeBg: 'bg-indigo-50 border-indigo-200',
    badgeText: 'text-indigo-700',
    barColor: 'bg-indigo-600',
    dotColor: 'bg-indigo-600',
  },
  linkedin: {
    label: 'LinkedIn',
    badgeBg: 'bg-sky-50 border-sky-200',
    badgeText: 'text-sky-700',
    barColor: 'bg-sky-600',
    dotColor: 'bg-sky-600',
  },
  local: {
    label: 'CT Local & Trade',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-700',
    barColor: 'bg-emerald-600',
    dotColor: 'bg-emerald-600',
  },
};

const SENTIMENT_META: Record<
  PostComment['sentiment'],
  { label: string; className: string }
> = {
  'high-intent': {
    label: 'High-Intent',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  referral: {
    label: 'Referral Tag',
    className: 'bg-blue-50 text-[#0E6BB5] border-blue-200',
  },
  question: {
    label: 'Tech Question',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

function generateAiReplyDraft(post: ActivityPost, comment: PostComment): string {
  const firstName = comment.author.startsWith('u/')
    ? comment.author
    : comment.author.split(' ')[0];
  const lower = comment.text.toLowerCase();

  if (lower.includes('on-call') || lower.includes('servicetitan') || lower.includes('housecall')) {
    return `Great question ${firstName} — Matt (owner at MVP) here. We run ServiceTitan on iPads, every Sprinter is heavily stocked so you aren't burning hours at supply houses, and on-call is a fair 1-week-in-5 rotation for true no-heat emergencies only. Happy to chat confidentially at (203) 443-6685.`;
  }
  if (lower.includes('lincoln tech') || lower.includes('nephew') || lower.includes('epa 608') || lower.includes('helper')) {
    return `Thanks for reaching out ${firstName}! Yes — we love hiring sharp Lincoln Tech Shelton and Porter & Chester grads with their EPA 608. We officially sponsor and log CTDOL apprenticeship hours starting right at $23–$29/hr. Have your nephew text Matt directly at (203) 443-6685!`;
  }
  if (lower.includes('ctdol') || lower.includes('apprentice')) {
    return `Appreciate that ${firstName}! We register CTDOL hours right after your 30-day check-in so every single field hour counts toward your CT S-2 or P-2. Swing by 383 Unity Rd or text (203) 443-6685 and we'll get you on the calendar.`;
  }
  if (comment.sentiment === 'referral') {
    return `Thank you so much ${firstName} — word-of-mouth from Trumbull & Fairfield County neighbors means everything to our 4th-gen family shop! Feel free to pass along our direct shop line (203) 443-6685 anytime.`;
  }
  if (comment.sentiment === 'high-intent') {
    return `Appreciate you reaching out ${firstName}! Sent over the quick screening link for our ${post.jobTitle} opening — or text Matt directly at (203) 443-6685 to grab a quick coffee at 383 Unity Rd in Trumbull.`;
  }
  return `Thanks for commenting ${firstName}! Matt Villegas here at MVP Plumbing & Heating (383 Unity Rd, Trumbull). Happy to share exact pay, van stock, and schedule details — shoot us a DM or call/text (203) 443-6685.`;
}

export function ActivityView({
  posts,
  onReplyComment,
  onNavigateStudio,
}: ActivityViewProps) {
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    posts.forEach((p, idx) => {
      const hasUnanswered = p.comments.some((c) => !c.replied);
      if (idx === 0 || hasUnanswered) {
        initial[p.id] = true;
      }
    });
    return initial;
  });
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const metrics = useMemo(() => {
    const totalPosts = posts.length;
    const avgEngagement =
      totalPosts > 0
        ? posts.reduce((acc, p) => acc + p.engagementRating, 0) / totalPosts
        : 0;
    const totalViews = posts.reduce((acc, p) => acc + p.views, 0);
    const totalInteractions = posts.reduce((acc, p) => acc + p.interactions, 0);
    const totalComments = posts.reduce((acc, p) => acc + p.commentsCount, 0);
    const totalApplicants = posts.reduce((acc, p) => acc + p.applicantsCount, 0);
    const totalQualified = posts.reduce((acc, p) => acc + p.qualifiedCount, 0);
    const organicQualified = posts
      .filter((p) => p.platform !== 'indeed')
      .reduce((acc, p) => acc + p.qualifiedCount, 0);
    const paidQualified = posts
      .filter((p) => p.platform === 'indeed')
      .reduce((acc, p) => acc + p.qualifiedCount, 0);
    const trendingCount = posts.filter((p) => p.status === 'Trending').length;
    const unansweredComments = posts.reduce(
      (acc, p) => acc + p.comments.filter((c) => !c.replied).length,
      0
    );

    return {
      totalPosts,
      avgEngagement,
      totalViews,
      totalInteractions,
      totalComments,
      totalApplicants,
      totalQualified,
      organicQualified,
      paidQualified,
      organicSharePct:
        totalQualified > 0 ? Math.round((organicQualified / totalQualified) * 100) : 0,
      trendingCount,
      unansweredComments,
    };
  }, [posts]);

  const channelComparison = useMemo(() => {
    const baseChannels: PlatformKey[] = ['reddit', 'facebook', 'indeed', 'linkedin'];
    const extraLocal = posts.some((p) => p.platform === 'local');
    const channelKeys: PlatformKey[] = extraLocal
      ? [...baseChannels, 'local']
      : baseChannels;

    return channelKeys
      .map((key) => {
        const subset = posts.filter((p) => p.platform === key);
        const avgRating =
          subset.length > 0
            ? subset.reduce((sum, p) => sum + p.engagementRating, 0) / subset.length
            : 0;
        const views = subset.reduce((sum, p) => sum + p.views, 0);
        const interactions = subset.reduce((sum, p) => sum + p.interactions, 0);
        const qualified = subset.reduce((sum, p) => sum + p.qualifiedCount, 0);
        const applicants = subset.reduce((sum, p) => sum + p.applicantsCount, 0);
        return {
          key,
          label: PLATFORM_STYLES[key].label,
          barColor: PLATFORM_STYLES[key].barColor,
          dotColor: PLATFORM_STYLES[key].dotColor,
          postCount: subset.length,
          avgRating,
          views,
          interactions,
          qualified,
          applicants,
          qualRate: applicants > 0 ? Math.round((qualified / applicants) * 100) : 0,
        };
      })
      .sort((a, b) => b.avgRating - a.avgRating);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (platformFilter !== 'all' && post.platform !== platformFilter) {
        return false;
      }
      if (statusFilter === 'unanswered') {
        return post.comments.some((c) => !c.replied);
      }
      if (statusFilter !== 'all' && post.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [posts, platformFilter, statusFilter]);

  const toggleComments = (postId: string) => {
    setExpandedPostIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleDraftChange = (commentId: string, value: string) => {
    setReplyDrafts((prev) => ({ ...prev, [commentId]: value }));
  };

  const handleAiDraft = (post: ActivityPost, comment: PostComment) => {
    const draft = generateAiReplyDraft(post, comment);
    setReplyDrafts((prev) => ({ ...prev, [comment.id]: draft }));
  };

  const handleSubmitReply = (postId: string, commentId: string) => {
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) return;
    onReplyComment(postId, commentId, text);
    setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
  };

  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    posts.forEach((p) => {
      counts[p.platform] = (counts[p.platform] || 0) + 1;
    });
    return counts;
  }, [posts]);

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Avg Engagement Rating
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <Flame className="h-3 w-3" />
              {metrics.trendingCount} Trending
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {metrics.avgEngagement.toFixed(1)}
            </span>
            <span className="text-sm font-medium text-gray-400">/ 10</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-[#0E6BB5]"
              style={{ width: `${Math.min(100, (metrics.avgEngagement / 10) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Scored on CT reach, reply velocity &amp; license quality
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Total Local CT Reach
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-600">
              <Eye className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {metrics.totalViews.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-emerald-600">+28% vs 30d</span>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Across{' '}
            <span className="font-medium text-gray-700 tabular-nums">
              {metrics.totalPosts} live placements
            </span>{' '}
            in Fairfield &amp; New Haven County
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Interactions &amp; Comments
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-600">
              <MessageSquare className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {metrics.totalInteractions.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-gray-500">
              · {metrics.totalComments} comments
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            {metrics.unansweredComments > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === 'unanswered' ? 'all' : 'unanswered')
                }
                className="inline-flex items-center gap-1.5 font-medium text-[#DC1B16] hover:underline"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC1B16]" />
                {metrics.unansweredComments} awaiting owner reply
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All live comments answered
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Qualified Licensed Leads
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-[#0E6BB5]">
              <UserCheck className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold tracking-tight text-gray-900">
              {metrics.totalQualified}
            </span>
            <span className="text-xs font-medium text-gray-500">
              of {metrics.totalApplicants} applicants
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
              Organic {metrics.organicQualified} ({metrics.organicSharePct}%)
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-medium text-gray-600">
              Paid {metrics.paidQualified}
            </span>
          </div>
        </div>
      </div>

      {/* Channel Engagement Comparison Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-subtle lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3.5">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#0E6BB5]" />
              <h2 className="text-sm font-semibold text-gray-900">
                Channel Engagement Comparison
              </h2>
            </div>
            <span className="text-xs text-gray-500">
              Engagement Rating (0–10) · Reach &amp; Qualified Lead Yield
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {channelComparison.map((ch) => (
              <div key={ch.key} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${ch.dotColor}`} />
                    <span className="font-semibold text-gray-900">{ch.label}</span>
                    <span className="text-gray-400">
                      ({ch.postCount} {ch.postCount === 1 ? 'post' : 'posts'})
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-gray-600 tabular-nums">
                    <span>
                      <strong className="font-semibold text-gray-900">
                        {ch.views.toLocaleString()}
                      </strong>{' '}
                      views
                    </span>
                    <span>
                      <strong className="font-semibold text-gray-900">{ch.qualified}</strong>{' '}
                      qual. ({ch.qualRate}%)
                    </span>
                    <span className="inline-flex w-16 justify-end font-semibold text-gray-900">
                      {ch.avgRating.toFixed(1)} / 10
                    </span>
                  </div>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${ch.barColor}`}
                    style={{ width: `${Math.max(4, (ch.avgRating / 10) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Subtle Scale Ticks */}
          <div className="mt-4 flex justify-between border-t border-gray-100 pt-2 text-[11px] text-gray-400 tabular-nums">
            <span>0.0</span>
            <span>2.5</span>
            <span>5.0</span>
            <span>7.5</span>
            <span>10.0 Max Score</span>
          </div>
        </div>

        {/* Organic Algorithm Performance Note */}
        <div className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-subtle lg:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#DC1B16]" />
              <h3 className="text-sm font-semibold text-gray-900">
                Why Local CT Groups Are Winning
              </h3>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-gray-600">
              Peer trade threads (<span className="font-medium text-gray-900">r/HVAC</span>,{' '}
              <span className="font-medium text-gray-900">r/Connecticut</span>) and Trumbull /
              Shelton family referrals are generating{' '}
              <span className="font-semibold text-gray-900 tabular-nums">
                {metrics.organicSharePct}%
              </span>{' '}
              of MVP’s licensed applicants at <span className="font-semibold text-gray-900">$0 ad spend</span>.
            </p>
            <div className="mt-4 space-y-2.5 border-t border-gray-100 pt-3.5 text-xs">
              <div className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span className="text-gray-600">
                  <strong className="font-medium text-gray-900">Owner Reply Boost:</strong>{' '}
                  Replying publicly within 2 hrs keeps posts pinned at the top of Facebook &amp; Reddit feeds.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0E6BB5]" />
                <span className="text-gray-600">
                  <strong className="font-medium text-gray-900">Refresh Ready:</strong>{' '}
                  LinkedIn founder post is 3 days old — re-angle around hydronic craftsmanship to spark a second wave.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateStudio}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-900 transition-colors hover:border-gray-300 hover:bg-gray-100"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0E6BB5]" />
            Refresh or Launch New Post in Studio
          </button>
        </div>
      </div>

      {/* Filters + Generate New Post CTA */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Platform Pills */}
          {(
            [
              { id: 'all', label: 'All Channels' },
              { id: 'reddit', label: 'Reddit' },
              { id: 'facebook', label: 'Facebook Groups' },
              { id: 'indeed', label: 'Indeed' },
              { id: 'linkedin', label: 'LinkedIn' },
              ...(platformCounts['local'] ? [{ id: 'local', label: 'CT Local' }] : []),
            ] as { id: PlatformFilter; label: string }[]
          ).map((item) => {
            const active = platformFilter === item.id;
            const count = platformCounts[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPlatformFilter(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {item.label}
                <span
                  className={`rounded px-1 py-0.5 text-[11px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <div className="mx-1 hidden h-5 w-px bg-gray-200 sm:block" />

          {/* Status Pills */}
          {(
            [
              { id: 'all', label: 'All Status' },
              { id: 'Trending', label: 'Trending' },
              { id: 'Live', label: 'Live' },
              { id: 'Refresh Ready', label: 'Refresh Ready' },
              { id: 'unanswered', label: `Needs Reply (${metrics.unansweredComments})` },
            ] as { id: StatusFilter; label: string }[]
          ).map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? st.id === 'unanswered'
                      ? 'border-[#DC1B16] bg-[#FEF2F2] text-[#DC1B16]'
                      : 'border-[#0E6BB5] bg-[#EFF6FF] text-[#0E6BB5]'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNavigateStudio}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3.5 py-2 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-[#09528D]"
        >
          <Plus className="h-3.5 w-3.5" />
          Generate New Post
        </button>
      </div>

      {/* Live Posts Feed */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-gray-900">
              No posts match this filter combination.
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Clear your filters or launch a fresh post from Job Studio.
            </p>
            <button
              type="button"
              onClick={() => {
                setPlatformFilter('all');
                setStatusFilter('all');
              }}
              className="mt-3 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const style = PLATFORM_STYLES[post.platform];
            const isExpanded = !!expandedPostIds[post.id];
            const unansweredCount = post.comments.filter((c) => !c.replied).length;
            const qualPct =
              post.applicantsCount > 0
                ? Math.round((post.qualifiedCount / post.applicantsCount) * 100)
                : 0;

            return (
              <div
                key={post.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-subtle transition-colors hover:border-gray-300"
              >
                {/* Card Header */}
                <div className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badgeBg} ${style.badgeText}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${style.dotColor}`} />
                          {post.platformLabel}
                        </span>

                        <a
                          href={post.groupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-semibold text-gray-900 hover:text-[#0E6BB5] hover:underline"
                        >
                          {post.groupName}
                          <ArrowUpRight className="h-3.5 w-3.5 text-gray-400" />
                        </a>

                        <span className="text-xs text-gray-400">·</span>
                        <span className="text-xs text-gray-500">{post.postedAt}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                          Role: {post.jobTitle}
                        </span>
                      </div>
                    </div>

                    {/* Engagement Rating Badge */}
                    <div className="flex shrink-0 items-center gap-2">
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                          post.status === 'Trending'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : post.status === 'Refresh Ready'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-blue-200 bg-blue-50 text-[#0E6BB5]'
                        }`}
                      >
                        {post.status === 'Trending' && <Flame className="h-3.5 w-3.5" />}
                        {post.status === 'Refresh Ready' && (
                          <RefreshCw className="h-3 w-3" />
                        )}
                        <span>{post.engagementRating.toFixed(1)} / 10</span>
                        <span className="opacity-50">·</span>
                        <span>{post.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Post Snippet */}
                  <div className="mt-3.5 rounded-lg border border-gray-100 bg-[#F9FAFB] px-3.5 py-2.5 text-xs leading-relaxed text-gray-700">
                    “{post.snippet}”
                  </div>

                  {/* Metrics Row */}
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3.5 sm:grid-cols-4">
                    <div>
                      <div className="text-[11px] font-medium text-gray-500">Views / Reach</div>
                      <div className="mt-0.5 text-sm font-semibold text-gray-900 tabular-nums">
                        {post.views.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-gray-500">Interactions</div>
                      <div className="mt-0.5 text-sm font-semibold text-gray-900 tabular-nums">
                        {post.interactions.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-gray-500">Comments</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-gray-900 tabular-nums">
                        <span>{post.commentsCount}</span>
                        {unansweredCount > 0 && (
                          <span className="rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#DC1B16]">
                            {unansweredCount} new
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-gray-500">
                        Applicants / Qualified
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-gray-900 tabular-nums">
                        <span>
                          {post.applicantsCount} / {post.qualifiedCount}
                        </span>
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {qualPct}% qual
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expandable Comments Footer Bar */}
                <div className="border-t border-gray-200 bg-[#F9FAFB]">
                  <button
                    type="button"
                    onClick={() => toggleComments(post.id)}
                    className="flex w-full items-center justify-between px-5 py-2.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100/70"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-gray-500" />
                      <span>
                        Live Community Comments ({post.comments.length}{' '}
                        {post.comments.length === 1 ? 'captured' : 'captured'} ·{' '}
                        {post.commentsCount} total)
                      </span>
                      {unansweredCount > 0 && (
                        <span className="rounded-full border border-red-200 bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC1B16]">
                          {unansweredCount} awaiting reply
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-gray-500">
                      {isExpanded ? 'Hide' : 'Inspect & Reply'}
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-gray-200 bg-white px-5 py-4">
                      {post.comments.length === 0 ? (
                        <div className="flex items-center gap-2 rounded-lg border border-gray-100 bg-[#F9FAFB] px-3.5 py-3 text-xs text-gray-500">
                          <Users className="h-4 w-4 text-gray-400" />
                          Direct job board listing — applicants apply privately via Quick-Apply and flow straight into Candidates &amp; Messages.
                        </div>
                      ) : (
                        post.comments.map((comment) => {
                          const sentiment = SENTIMENT_META[comment.sentiment];
                          const draftValue = replyDrafts[comment.id] ?? '';

                          return (
                            <div
                              key={comment.id}
                              className="rounded-lg border border-gray-200 bg-[#F9FAFB] p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-semibold text-gray-900">
                                    {comment.author}
                                  </span>
                                  <span className="text-[11px] text-gray-500">
                                    {comment.handle}
                                  </span>
                                  <span className="text-[11px] text-gray-400">
                                    · {comment.timestamp}
                                  </span>
                                </div>
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${sentiment.className}`}
                                >
                                  {sentiment.label}
                                </span>
                              </div>

                              <p className="mt-2 text-xs leading-relaxed text-gray-800">
                                {comment.text}
                              </p>

                              {comment.replied && comment.replyText ? (
                                <div className="mt-3 rounded-lg border border-emerald-200 bg-white px-3 py-2.5">
                                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    MVP Plumbing &amp; Heating (Matt Villegas) · Replied
                                  </div>
                                  <p className="mt-1 text-xs leading-relaxed text-gray-700">
                                    {comment.replyText}
                                  </p>
                                </div>
                              ) : (
                                <div className="mt-3 space-y-2">
                                  <div className="flex flex-col gap-2 sm:flex-row">
                                    <input
                                      type="text"
                                      value={draftValue}
                                      onChange={(e) =>
                                        handleDraftChange(comment.id, e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSubmitReply(post.id, comment.id);
                                        }
                                      }}
                                      placeholder={`Reply publicly as Matt Villegas on ${post.groupName}...`}
                                      className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0E6BB5] focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/15"
                                    />
                                    <div className="flex shrink-0 items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleAiDraft(post, comment)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#0E6BB5] transition-colors hover:bg-blue-100"
                                      >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        AI Draft Reply
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSubmitReply(post.id, comment.id)}
                                        disabled={!draftValue.trim()}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Send className="h-3 w-3" />
                                        Post Reply
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
