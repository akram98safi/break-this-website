export default function QuackPopLayer({ pops, reduceMotion }) {
  if (reduceMotion || !pops.length) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
      {pops.map((pop) => (
        <span
          key={pop.id}
          className="quack-pop-anim fixed font-mono font-bold text-xs tracking-wider text-neutral-900 bg-amber-300 border border-neutral-900 px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap select-none"
          style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
        >
          {pop.label}
        </span>
      ))}
    </div>
  );
}
