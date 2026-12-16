import { Lightbulb, Loader2, Menu, Play } from 'lucide-react';

export interface DemoModeBarProps {
  pageTitle: string;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onWatchLiveAutomation: () => void;
  isAutomating: boolean;
  onOpenLightBulb: () => void;
  onOpenMobileMenu: () => void;
  guideTooltip?: string;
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
}: DemoModeBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center border-b border-[#EBEBEB] bg-white px-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4">
        {/* Left: Mobile Menu Button + Clean Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EBEBEB] bg-white text-slate-600 hover:bg-[#FAFAFA] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <h1 className="truncate text-[16px] font-semibold tracking-tight text-[#0F172A]">
            {pageTitle}
          </h1>
        </div>

        {/* Right: Compact Demo Mode Switch, Run Demo Button, and Screen Guide */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="hidden text-[12.5px] font-medium text-slate-500 sm:inline">
              Demo Mode
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              aria-label="Toggle Demo Mode"
              onClick={onToggleDemoMode}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/25 ${
                demoMode ? 'bg-[#0E6BB5]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                  demoMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>

          {demoMode && (
            <button
              type="button"
              onClick={onWatchLiveAutomation}
              disabled={isAutomating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#09528D] disabled:cursor-wait disabled:opacity-75"
            >
              {isAutomating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Running...</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  <span>Run Demo</span>
                </>
              )}
            </button>
          )}

          <div className="hidden h-4 w-px bg-[#EBEBEB] sm:block" />

          <button
            type="button"
            onClick={onOpenLightBulb}
            title={guideTooltip || 'Screen Guide'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EBEBEB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-[#FAFAFA]"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden sm:inline">Screen Guide</span>
            <span className="sm:hidden">Guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
