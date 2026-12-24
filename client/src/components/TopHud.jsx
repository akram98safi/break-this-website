import { Volume2, VolumeX, Radio, Sparkles, Flame } from 'lucide-react';
import { formatRelativeTime } from '../constants/effects.js';

export default function TopHud({
  onlineCount,
  chaosLevel,
  totalRuined,
  connected,
  feed,
  isMuted,
  onToggleMute,
}) {
  const latestEvent = feed?.[0] || null;

  const chaosBarColor =
    chaosLevel === 0
      ? 'bg-neutral-300'
      : chaosLevel < 40
        ? 'bg-amber-500'
        : chaosLevel < 75
          ? 'bg-orange-500'
          : 'bg-red-600';

  const chaosTextColor =
    chaosLevel === 0
      ? 'text-neutral-600'
      : chaosLevel < 40
        ? 'text-amber-700'
        : chaosLevel < 75
          ? 'text-orange-700'
          : 'text-red-700';

  return (
    <header className="sticky top-0 z-20 w-full bg-[#FAFAFA]/90 backdrop-blur-md border-b border-neutral-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Left: Brand & Online count */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-block w-2 h-2 rounded-full bg-neutral-900" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-neutral-900 whitespace-nowrap">
              Break This Website
            </span>
          </div>

          <div
            className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-neutral-600 pl-4 border-l border-neutral-200"
            title={connected ? 'Live global sync active' : 'Reconnecting to live server...'}
          >
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                connected ? 'bg-emerald-500 online-dot-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="tabular-nums">Online Now: {onlineCount}</span>
          </div>
        </div>

        {/* Center: Chaos Level & Total Ruined */}
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <span className={`text-[11px] sm:text-xs font-mono font-medium tabular-nums ${chaosTextColor}`}>
              Chaos Level: {chaosLevel}%
            </span>
            <div className="hidden md:block w-20 h-1.5 rounded-full bg-neutral-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${chaosBarColor}`}
                style={{ width: `${chaosLevel}%` }}
              />
            </div>
          </div>

          <div className="hidden sm:block h-4 w-px bg-neutral-200" aria-hidden="true" />

          <div className="text-[11px] sm:text-xs font-mono font-medium text-neutral-900 tabular-nums whitespace-nowrap">
            Total Ruined: ${totalRuined.toLocaleString()}
          </div>
        </div>

        {/* Right: Mute Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-no-quack="true"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-900 transition-colors text-xs font-medium"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Sound'}</span>
          </button>
        </div>
      </div>

      {/* Live Chaos Feed Ticker Strip */}
      <div className="border-t border-neutral-200/70 bg-neutral-100/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-3 text-[11px] font-mono text-neutral-600">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 uppercase tracking-[0.14em] text-[10px] font-semibold text-neutral-500 shrink-0">
              <Radio className="w-3 h-3 text-neutral-500" />
              Live Chaos Feed
            </span>
            <span className="text-neutral-300 shrink-0">|</span>
            {latestEvent ? (
              <span
                key={latestEvent.id}
                className="truncate feed-item-enter inline-flex items-center gap-1.5 text-neutral-800"
              >
                {latestEvent.type === 'nuke' ? (
                  <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                ) : (
                  <Flame className="w-3 h-3 text-red-500 shrink-0" />
                )}
                <span className="truncate">{latestEvent.message}</span>
                <span className="hidden sm:inline text-neutral-400 shrink-0">
                  ({formatRelativeTime(latestEvent.timestamp)})
                </span>
              </span>
            ) : (
              <span className="truncate text-neutral-500">
                Gallery is pristine. No one has broken it yet.
              </span>
            )}
          </div>

          <span className="sm:hidden tabular-nums text-[10px] text-neutral-500 shrink-0">
            {onlineCount} live
          </span>
        </div>
      </div>
    </header>
  );
}
