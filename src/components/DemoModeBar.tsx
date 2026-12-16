import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Lightbulb,
  Loader2,
  Menu,
  Play,
  Search,
  X,
} from 'lucide-react';
import { Candidate, TabId } from '../types';

const CANDIDATE_AVATARS: Record<string, string> = {
  'cand-1': './assets/avatar-mike.jpg',
  'cand-2': './assets/avatar-devon.jpg',
  'cand-3': './assets/avatar-carlos.jpg',
  'cand-4': './assets/avatar-tyler.jpg',
  'cand-5': './assets/avatar-anthony.jpg',
};

export interface DemoModeBarProps {
  pageTitle: string;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onWatchLiveAutomation: () => void;
  isAutomating: boolean;
  onOpenLightBulb: () => void;
  onOpenMobileMenu: () => void;
  guideTooltip?: string;
  candidates?: Candidate[];
  onSelectCandidate?: (candidateId: string) => void;
  onNavigateTab?: (tab: TabId) => void;
}

export function DemoModeBar({
  pageTitle,
  demoMode,
  onToggleDemoMode,
  onWatchLiveAutomation,
  isAutomating,
  onOpenLightBulb,
  onOpenMobileMenu,
  guideTooltip,
  candidates = [],
  onSelectCandidate,
  onNavigateTab,
}: DemoModeBarProps) {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const blurTimerRef = useRef<number | null>(null);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return candidates.slice(0, 4);
    return candidates
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.town.toLowerCase().includes(q) ||
          c.licenseBadge.toLowerCase().includes(q) ||
          c.roleApplied.toLowerCase().includes(q) ||
          c.sourceGroup.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [candidates, query]);

  const handlePickCandidate = (candidateId: string) => {
    setQuery('');
    setSearchFocused(false);
    if (onSelectCandidate) {
      onSelectCandidate(candidateId);
    } else if (onNavigateTab) {
      onNavigateTab('candidates');
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-[#F4F4F4]/90 px-4 pb-3 pt-5 backdrop-blur-md sm:px-7">
      <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4">
        {/* Left: Mobile Drawer Button + Bold 28px Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EBEBEB] bg-white text-[#111111] shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:bg-[#FAFAFA] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <h1 className="truncate text-[26px] font-semibold tracking-tight text-[#111111] sm:text-[28px]">
            {pageTitle}
          </h1>
        </div>

        {/* Right: Slim Search + Compact Demo Toggle + Primary Guided Demo CTA + Guide Pill */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Interactive Slim Pill Search Bar */}
          <div className="relative hidden md:block">
            <div className="flex h-10 w-56 items-center gap-2 rounded-full border border-[#EBEBEB] bg-white px-3.5 text-sm shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-all focus-within:w-64 focus-within:border-[#D0D4D9] focus-within:shadow-[0_4px_14px_rgba(15,23,42,0.06)]">
              <Search className="h-4 w-4 shrink-0 text-[#8C939B]" />
              <input
                type="text"
                value={query}
                onFocus={() => {
                  if (blurTimerRef.current) {
                    window.clearTimeout(blurTimerRef.current);
                  }
                  setSearchFocused(true);
                }}
                onBlur={() => {
                  blurTimerRef.current = window.setTimeout(() => {
                    setSearchFocused(false);
                  }, 160);
                }}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchMatches.length > 0) {
                    handlePickCandidate(searchMatches[0].id);
                  } else if (e.key === 'Escape') {
                    setSearchFocused(false);
                  }
                }}
                placeholder="Search techs, towns..."
                aria-label="Search technicians or roles"
                className="w-full bg-transparent text-[13px] text-[#111111] placeholder:text-[#8C939B] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-[#8C939B] hover:text-[#111111]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Instant Search Popover */}
            {searchFocused && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-[320px] overflow-hidden rounded-[22px] border border-[#EBEBEB] bg-white p-2 shadow-[0_16px_40px_rgba(15,23,42,0.12)]">
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C939B]">
                  {query.trim() ? 'Matching Fairfield Techs' : 'Top Verified Techs'}
                </div>
                {searchMatches.length === 0 ? (
                  <p className="px-3 py-4 text-[13px] text-[#6F767E]">
                    No local tech matched &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {searchMatches.map((cand) => {
                      const avatar = CANDIDATE_AVATARS[cand.id];
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handlePickCandidate(cand.id);
                          }}
                          className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-[#F6F6F6]"
                        >
                          {avatar ? (
                            <img
                              src={avatar}
                              alt={cand.name}
                              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-black/5"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1A1D1F] text-[12px] font-semibold text-white">
                              {cand.initials}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[#111111]">
                              {cand.name}
                            </p>
                            <p className="truncate text-[11.5px] text-[#6F767E]">
                              {cand.town} · {cand.licenseBadge.split('·')[0].trim()}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#15803D]">
                            {cand.matchScore}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {onNavigateTab && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchFocused(false);
                      onNavigateTab('candidates');
                    }}
                    className="mt-1 flex w-full items-center justify-between rounded-xl border-t border-[#F2F2F2] px-3 py-2 text-[12.5px] font-medium text-[#111111] hover:bg-[#F6F6F6]"
                  >
                    <span>Browse all candidates</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#6F767E]" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Subtle Compact Demo Toggle Pill */}
          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            aria-label="Toggle Demo Mode"
            onClick={onToggleDemoMode}
            title={demoMode ? 'Demo Mode is ON' : 'Demo Mode is OFF'}
            className="hidden h-10 items-center gap-2 rounded-full border border-[#EBEBEB] bg-white px-3 text-[12.5px] font-medium text-[#6F767E] shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-colors hover:border-[#D5D8DC] hover:text-[#111111] sm:inline-flex"
          >
            <span>Demo</span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                demoMode ? 'bg-emerald-500' : 'bg-[#D4D6D9]'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                  demoMode ? 'translate-x-[14px]' : 'translate-x-[2px]'
                }`}
              />
            </span>
          </button>

          {/* Primary Black Pill CTA: Guided Demo */}
          <button
            type="button"
            onClick={onWatchLiveAutomation}
            disabled={isAutomating}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1A1D1F] px-4 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-black active:scale-[0.98] disabled:cursor-wait disabled:opacity-75 sm:px-5"
          >
            {isAutomating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>Guided Demo</span>
              </>
            )}
          </button>

          {/* Crisp Pure-White Guide Pill with Amber Light Bulb */}
          <button
            type="button"
            onClick={onOpenLightBulb}
            title={guideTooltip || 'Screen Guide'}
            aria-label="Open Screen Guide"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-white px-3.5 text-[13px] font-medium text-[#111111] shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-all hover:border-[#D5D8DC] hover:bg-[#FAFAFA]"
          >
            <Lightbulb className="h-4 w-4 text-amber-500" />
            <span>Guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
