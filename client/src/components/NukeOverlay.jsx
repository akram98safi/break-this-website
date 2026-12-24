import { Crown } from 'lucide-react';

export default function NukeOverlay({ overlay, reduceMotion }) {
  if (!overlay) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
    >
      {/* Full-screen flash backdrop */}
      <div
        key={`bg-${overlay.id}`}
        className={`absolute inset-0 ${reduceMotion ? 'nuke-flash-reduced' : 'nuke-flash-overlay'}`}
      />

      {/* Expanding shockwave ring */}
      {!reduceMotion && (
        <div
          key={`ring-${overlay.id}`}
          className="nuke-shockwave absolute left-1/2 top-1/2 w-64 h-64 rounded-full border-[6px] border-amber-400/90 shadow-[0_0_80px_rgba(245,158,11,0.7)]"
        />
      )}

      {/* Savior announcement */}
      <div key={`txt-${overlay.id}`} className="nuke-caption relative z-10 text-center px-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-neutral-900 text-amber-300 text-[11px] font-mono uppercase tracking-[0.2em] mb-4">
          <Crown className="w-3.5 h-3.5" />
          Nuke &amp; Save Initiated
        </div>
        <h2 className="font-serif text-4xl sm:text-6xl text-neutral-950 tracking-tight">
          Saved from chaos by <span className="italic">{overlay.nickname}</span>
        </h2>
        <p className="mt-3 text-xs font-mono uppercase tracking-[0.16em] text-neutral-600">
          Restoring pristine state • Cleared {overlay.chaosCleared}% chaos
        </p>
      </div>
    </div>
  );
}
