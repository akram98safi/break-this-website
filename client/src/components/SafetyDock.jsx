import { Volume2, VolumeX, Accessibility, FlaskConical, Zap, ShieldCheck } from 'lucide-react';

export default function SafetyDock({
  isMuted,
  onToggleMute,
  reduceMotion,
  onToggleReduceMotion,
  devSimulationEnabled,
  devMode,
  onToggleDevMode,
  chaosLevel,
  onOpenSabotage,
  onOpenNuke,
}) {
  return (
    <div
      data-no-quack="true"
      className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]"
    >
      {/* Always-upright emergency action buttons during chaos */}
      {chaosLevel > 0 && (
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md border border-neutral-300 rounded-full p-1 shadow-lg">
          <button
            type="button"
            onClick={onOpenSabotage}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
          >
            <Zap className="w-3 h-3 text-amber-300" />
            <span>Break $1</span>
          </button>
          <button
            type="button"
            onClick={onOpenNuke}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-amber-100 text-amber-950 border border-amber-400 text-xs font-medium hover:bg-amber-200 transition-colors"
          >
            <ShieldCheck className="w-3 h-3 text-amber-700" />
            <span>Nuke $5</span>
          </button>
        </div>
      )}

      {/* Safety, Accessibility & Dev Mode Pill */}
      <div className="flex flex-wrap items-center justify-end gap-1.5 bg-white/95 backdrop-blur-md border border-neutral-200 rounded-full p-1.5 shadow-md">
        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={isMuted}
          title={isMuted ? 'Unmute audio effects' : 'Mute audio effects'}
          className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-mono transition-colors ${
            isMuted
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
          }`}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Audio'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleReduceMotion}
          aria-pressed={reduceMotion}
          title="Toggle Reduce Motion accessibility mode"
          className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-mono transition-colors ${
            reduceMotion
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
          }`}
        >
          <Accessibility className="w-3.5 h-3.5" />
          <span>Reduce Motion</span>
        </button>

        {devSimulationEnabled && (
          <button
            type="button"
            onClick={onToggleDevMode}
            aria-pressed={devMode}
            title="Toggle Dev Test Mode (simulate payments without real crypto)"
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11px] font-mono transition-colors border ${
              devMode
                ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                : 'border-transparent text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Dev Mode: {devMode ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
