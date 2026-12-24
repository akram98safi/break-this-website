import { Zap, ShieldCheck, Crown } from 'lucide-react';
import { EFFECT_BY_ID, formatRelativeTime } from '../constants/effects.js';

export default function HeroStage({
  activeEffects,
  chaosLevel,
  emojiCount,
  currentSavior,
  onOpenSabotage,
  onOpenNuke,
}) {
  const activeEntries = Object.entries(activeEffects || {}).filter(([, count]) => count > 0);
  const totalStacks = activeEntries.reduce((sum, [, count]) => sum + count, 0);
  const isPristine = chaosLevel === 0;

  return (
    <section className="relative max-w-4xl mx-auto px-6 pt-20 pb-20 sm:pt-28 sm:pb-24 text-center">
      {/* Gallery placard eyebrow */}
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-neutral-200 bg-white/80 text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 mb-9">
        <span className={`w-1.5 h-1.5 rounded-full ${isPristine ? 'bg-neutral-400' : 'bg-red-500'}`} />
        {isPristine
          ? 'Exhibit No. 001 — Pristine State'
          : `Active Chaos — ${totalStacks} Sabotage${totalStacks === 1 ? '' : 's'} Stacked`}
      </div>

      {/* Centered museum headline */}
      <h1 className="font-serif text-[2.8rem] leading-[1.06] sm:text-6xl md:text-[4.5rem] tracking-[-0.02em] text-[#111111] max-w-3xl mx-auto">
        This website is way too clean... Pay $1 to break it.
      </h1>

      <p className="mt-6 text-sm sm:text-base text-neutral-500 max-w-xl mx-auto leading-relaxed">
        Every sabotage hits every visitor simultaneously in real time. Effects stack into pure
        absurdity—until someone pays $5 to nuke it all and claim the throne.
      </p>

      {/* Primary Action Buttons */}
      <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={onOpenSabotage}
          className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-full bg-[#111111] text-[#FAFAFA] text-sm font-medium tracking-tight hover:bg-neutral-800 hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-sm"
        >
          <Zap className="w-4 h-4 text-amber-300 group-hover:scale-110 transition-transform" />
          <span>Break It ($1)</span>
        </button>

        <button
          type="button"
          onClick={onOpenNuke}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-full text-sm font-medium tracking-tight border transition-all hover:-translate-y-0.5 active:translate-y-0 ${
            isPristine
              ? 'bg-white border-neutral-300 text-neutral-900 hover:border-neutral-900'
              : 'bg-amber-50 border-amber-500 text-amber-950 hover:bg-amber-100 shadow-[0_0_0_4px_rgba(245,158,11,0.14)]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          <span>Nuke &amp; Save ($5)</span>
        </button>
      </div>

      {/* Active Sabotage Pills */}
      {activeEntries.length > 0 && (
        <div className="mt-9 flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
          {activeEntries.map(([effectId, count]) => {
            const meta = EFFECT_BY_ID[effectId];
            if (!meta) return null;
            return (
              <span
                key={effectId}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-200 text-xs font-mono text-neutral-800 shadow-sm"
              >
                <span aria-hidden="true">{meta.emoji}</span>
                <span>{meta.name}</span>
                <span className="text-neutral-400">
                  {effectId === 'emoji_storm' ? `(${emojiCount}/120)` : `×${count}`}
                </span>
              </span>
            );
          })}
        </div>
      )}

      {/* Prestigious Savior Banner (Prominent when website is pristine after a save) */}
      {currentSavior && isPristine && (
        <div className="mt-12 max-w-lg mx-auto rounded-2xl border border-amber-200/90 bg-gradient-to-b from-amber-50/70 to-white px-6 py-5 shadow-sm">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-700 font-semibold">
            <Crown className="w-3.5 h-3.5 text-amber-600" />
            The Savior of the Website
          </div>
          <p className="mt-2 font-serif text-2xl sm:text-3xl text-neutral-900">
            Saved from chaos by <span className="italic underline decoration-amber-400 underline-offset-4">{currentSavior.nickname}</span>
          </p>
          <p className="mt-1.5 text-[11px] font-mono text-neutral-500">
            Cleared {currentSavior.chaosCleared}% chaos • {formatRelativeTime(currentSavior.timestamp)} •{' '}
            {new Date(currentSavior.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      )}

      {/* Subtle note if a previous savior's peace was broken */}
      {currentSavior && !isPristine && (
        <p className="mt-6 text-[11px] font-mono text-neutral-400">
          Last saved by {currentSavior.nickname} — their peace lasted until chaos returned.
        </p>
      )}
    </section>
  );
}
