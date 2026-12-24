import { Crown, Skull, Clock } from 'lucide-react';
import { formatRelativeTime } from '../constants/effects.js';

export default function HallOfFame({ hallOfSaviors = [], hallOfShame = [], feed = [] }) {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-28">
      <div className="border-t border-neutral-200 pt-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Hall of Saviors */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-600" />
                <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-900">
                  Hall of Saviors
                </h2>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">$5 Nuke Heroes</span>
            </div>

            {hallOfSaviors.length === 0 ? (
              <p className="text-sm text-neutral-400 py-8 text-center border border-dashed border-neutral-200 rounded-xl">
                No heroes yet. Be the first to Nuke &amp; Save.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {hallOfSaviors.slice(0, 6).map((savior, idx) => (
                  <li key={`${savior.nickname}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-xs font-mono text-neutral-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {savior.nickname}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums">
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70">
                        {savior.saves} {savior.saves === 1 ? 'save' : 'saves'}
                      </span>
                      <span className="text-neutral-400 hidden sm:inline">
                        {formatRelativeTime(savior.lastSavedAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Hall of Shame */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Skull className="w-4 h-4 text-neutral-700" />
                <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-900">
                  Hall of Shame
                </h2>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">$1 Top Saboteurs</span>
            </div>

            {hallOfShame.length === 0 ? (
              <p className="text-sm text-neutral-400 py-8 text-center border border-dashed border-neutral-200 rounded-xl">
                No vandals yet. Everything is suspiciously peaceful.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {hallOfShame.slice(0, 6).map((villain, idx) => (
                  <li key={`${villain.nickname}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-xs font-mono text-neutral-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {villain.nickname}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs font-mono tabular-nums">
                      <span className="text-neutral-500">
                        {villain.sabotages}×
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-800 border border-neutral-200">
                        ${villain.totalSpent}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Recent Activity Log */}
        {feed.length > 0 && (
          <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-3.5 h-3.5 text-neutral-500" />
              <h3 className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-neutral-600">
                Recent Global Activity
              </h3>
            </div>
            <ul className="divide-y divide-neutral-100">
              {feed.slice(0, 8).map((item) => (
                <li key={item.id} className="py-2 flex items-center justify-between gap-4 text-xs font-mono">
                  <span className={item.type === 'nuke' ? 'text-amber-800 font-medium' : 'text-neutral-700'}>
                    {item.message}
                  </span>
                  <span className="text-neutral-400 shrink-0 tabular-nums">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
