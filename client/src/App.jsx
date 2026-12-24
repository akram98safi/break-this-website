import { useCallback, useEffect, useRef, useState } from 'react';
import TopHud from './components/TopHud.jsx';
import HeroStage from './components/HeroStage.jsx';
import HallOfFame from './components/HallOfFame.jsx';
import EmojiStormCanvas from './components/EmojiStormCanvas.jsx';
import QuackPopLayer from './components/QuackPopLayer.jsx';
import NukeOverlay from './components/NukeOverlay.jsx';
import SafetyDock from './components/SafetyDock.jsx';
import PaymentModal from './components/PaymentModal.jsx';
import { useChaosState } from './hooks/useChaosState.js';
import { playDuckQuack, unlockAudio } from './utils/audioEngine.js';

const QUACK_LABELS = ['QUACK! 🦆', 'quack.', 'HONK! 🦆', 'QUACK!'];

const readStoredBool = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    if (val === null) return fallback;
    return val === 'true';
  } catch {
    return fallback;
  }
};

export default function App() {
  const [isMuted, setIsMuted] = useState(() => readStoredBool('btw_muted', false));
  const [reduceMotion, setReduceMotion] = useState(() => {
    const stored = window.localStorage?.getItem?.('btw_reduce_motion');
    if (stored !== null && stored !== undefined) return stored === 'true';
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [devMode, setDevMode] = useState(() =>
    readStoredBool(
      'btw_dev_mode',
      String(import.meta.env.VITE_DEV_MODE_ENABLED ?? 'true').toLowerCase() === 'true'
    )
  );
  const [modalTier, setModalTier] = useState(null); // null | 'sabotage' | 'nuke'
  const [quackPops, setQuackPops] = useState([]);

  const popTimersRef = useRef([]);

  const {
    state,
    connected,
    devSimulationEnabled,
    nukeOverlay,
    emojiBurstSignal,
    applyPublicState,
  } = useChaosState(isMuted);

  const activeEffects = state.activeEffects || {};

  // Persist user safety preferences locally
  useEffect(() => {
    try {
      window.localStorage.setItem('btw_muted', String(isMuted));
    } catch {
      // Ignore storage errors
    }
  }, [isMuted]);

  useEffect(() => {
    try {
      window.localStorage.setItem('btw_reduce_motion', String(reduceMotion));
    } catch {
      // Ignore storage errors
    }
  }, [reduceMotion]);

  useEffect(() => {
    try {
      window.localStorage.setItem('btw_dev_mode', String(devMode));
    } catch {
      // Ignore storage errors
    }
  }, [devMode]);

  // Global Duck Quack click/tap handler + Web Audio unlock
  useEffect(() => {
    const handlePointerDown = (event) => {
      unlockAudio();
      const quackStacks = activeEffects.duck_quack || 0;
      if (quackStacks <= 0) return;

      // Keep Mute button, safety dock, and payment modal calm so paying stays effortless
      if (event.target instanceof Element && event.target.closest('[data-no-quack="true"]')) {
        return;
      }

      playDuckQuack(quackStacks, isMuted);

      if (!reduceMotion) {
        const popId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const label = QUACK_LABELS[Math.floor(Math.random() * QUACK_LABELS.length)];
        setQuackPops((prev) => [
          ...prev.slice(-14),
          { id: popId, x: event.clientX, y: event.clientY, label },
        ]);

        const timer = window.setTimeout(() => {
          setQuackPops((prev) => prev.filter((item) => item.id !== popId));
          popTimersRef.current = popTimersRef.current.filter((t) => t !== timer);
        }, 720);
        popTimersRef.current.push(timer);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [activeEffects.duck_quack, isMuted, reduceMotion]);

  useEffect(
    () => () => {
      popTimersRef.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  // Close modal with Escape key
  useEffect(() => {
    if (!modalTier) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalTier(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalTier]);

  const openSabotage = useCallback(() => setModalTier('sabotage'), []);
  const openNuke = useCallback(() => setModalTier('nuke'), []);
  const closeModal = useCallback(() => setModalTier(null), []);

  // Compute stacked CSS class names per isolated chaos layer
  const filterClasses = ['chaos-layer-filter'];
  if ((activeEffects.deep_fry || 0) >= 2) {
    filterClasses.push('chaos-deep-fry-2');
  } else if ((activeEffects.deep_fry || 0) === 1) {
    filterClasses.push('chaos-deep-fry-1');
  }
  if ((activeEffects.unreadable_font || 0) >= 2) {
    filterClasses.push('chaos-unreadable-2');
  } else if ((activeEffects.unreadable_font || 0) === 1) {
    filterClasses.push('chaos-unreadable-1');
  }

  const rotateClasses = ['chaos-layer-rotate'];
  const flipStacks = activeEffects.upside_down || 0;
  if (flipStacks >= 3) {
    rotateClasses.push('chaos-upside-down-3');
  } else if (flipStacks === 2) {
    rotateClasses.push('chaos-upside-down-2');
  } else if (flipStacks === 1) {
    rotateClasses.push('chaos-upside-down-1');
  }

  const shakeClasses = ['chaos-layer-shake'];
  const quakeStacks = activeEffects.earthquake || 0;
  if (quakeStacks >= 3) {
    shakeClasses.push('chaos-earthquake-3');
  } else if (quakeStacks === 2) {
    shakeClasses.push('chaos-earthquake-2');
  } else if (quakeStacks === 1) {
    shakeClasses.push('chaos-earthquake-1');
  }

  return (
    <div className={reduceMotion ? 'reduce-motion' : ''}>
      {/* ==============================================================
          CHAOS LAYERS — isolated transforms/filters so effects stack!
         ============================================================== */}
      <div className={filterClasses.join(' ')}>
        <div className={rotateClasses.join(' ')}>
          <div className={shakeClasses.join(' ')}>
            <TopHud
              onlineCount={state.onlineCount}
              chaosLevel={state.chaosLevel}
              totalRuined={state.totalRuined}
              connected={connected}
              feed={state.feed}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted((prev) => !prev)}
            />

            <main>
              <HeroStage
                activeEffects={activeEffects}
                chaosLevel={state.chaosLevel}
                emojiCount={state.emojiCount}
                currentSavior={state.currentSavior}
                onOpenSabotage={openSabotage}
                onOpenNuke={openNuke}
              />

              <HallOfFame
                hallOfSaviors={state.hallOfSaviors}
                hallOfShame={state.hallOfShame}
                feed={state.feed}
              />
            </main>

            <footer className="border-t border-neutral-200 py-8 px-6 text-center text-[11px] font-mono text-neutral-400">
              <span>Break This Website — Real-time global social experiment</span>
              <span className="mx-2">•</span>
              <span>Sound synthesized via Web Audio API</span>
            </footer>
          </div>
        </div>
      </div>

      {/* ==============================================================
          SAFE & OVERLAY LAYERS — OUTSIDE transformed ancestors so fixed
          controls, modals, and physics canvas stay crisp and clickable.
         ============================================================== */}
      <EmojiStormCanvas
        emojiCount={state.emojiCount}
        burstSignal={emojiBurstSignal}
        reduceMotion={reduceMotion}
      />

      <QuackPopLayer pops={quackPops} reduceMotion={reduceMotion} />

      <NukeOverlay overlay={nukeOverlay} reduceMotion={reduceMotion} />

      <SafetyDock
        isMuted={isMuted}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        reduceMotion={reduceMotion}
        onToggleReduceMotion={() => setReduceMotion((prev) => !prev)}
        devSimulationEnabled={devSimulationEnabled}
        devMode={devMode}
        onToggleDevMode={() => setDevMode((prev) => !prev)}
        chaosLevel={state.chaosLevel}
        onOpenSabotage={openSabotage}
        onOpenNuke={openNuke}
      />

      <PaymentModal
        isOpen={Boolean(modalTier)}
        tier={modalTier || 'sabotage'}
        activeEffects={activeEffects}
        devSimulationEnabled={devSimulationEnabled}
        devMode={devMode}
        onClose={closeModal}
        onStateUpdate={applyPublicState}
      />
    </div>
  );
}
