import { Loader2, Play, Sparkles } from 'lucide-react';
import { JOB_PRESETS } from '../data/mvpData';

export interface DemoModeBarProps {
  demoMode: boolean;
  onToggleDemoMode: () => void;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  onWatchLiveAutomation: () => void;
  isAutomating: boolean;
}

const SHORT_PRESET_LABELS: Record<string, string> = {
  'job-hvac-s2': 'HVAC S-2 Tech',
  'job-plumber-p2': 'Plumber P-2',
  'job-apprentice': 'Apprentice',
};

export function DemoModeBar({
  demoMode,
  onToggleDemoMode,
  activePresetId,
  onSelectPreset,
  onWatchLiveAutomation,
  isAutomating,
}: DemoModeBarProps) {
  return (
    <div className="border-b border-[#E5E7EB] bg-white px-4 py-2 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
        {/* Left: Demo Mode Pill & Switch */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                demoMode
                  ? 'bg-[#EFF6FF] text-[#0E6BB5] ring-1 ring-inset ring-[#0E6BB5]/25'
                  : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  demoMode ? 'animate-live-dot bg-[#0E6BB5]' : 'bg-slate-400'
                }`}
              />
              {demoMode ? 'DEMO MODE ACTIVE' : 'DEMO MODE PAUSED'}
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              aria-label="Toggle Demo Mode"
              onClick={onToggleDemoMode}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#0E6BB5]/30 ${
                demoMode ? 'bg-[#0E6BB5]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                  demoMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>

          <span className="hidden text-[12px] text-slate-500 xl:inline">
            {demoMode
              ? 'Click the Job Studio paste box or trigger agents to watch real-time CT distribution.'
              : 'Paste any custom LinkedIn job description in Job Studio to generate live drafts.'}
          </span>
        </div>

        {/* Right: Quick Role Presets & 1-Click Automation Trigger */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5">
            <span className="hidden px-2 text-[11px] font-medium text-slate-400 sm:inline">
              Preset:
            </span>
            {JOB_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-white text-[#0F172A] shadow-subtle ring-1 ring-[#E5E7EB]'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {SHORT_PRESET_LABELS[preset.id] || preset.title}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onWatchLiveAutomation}
            disabled={isAutomating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E6BB5] px-3 py-1.5 text-[12px] font-semibold text-white shadow-subtle transition-colors hover:bg-[#09528D] disabled:cursor-wait disabled:opacity-80"
          >
            {isAutomating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Agents Running...</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>Watch Live Agent Automation</span>
                <Sparkles className="hidden h-3 w-3 opacity-80 sm:inline" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
