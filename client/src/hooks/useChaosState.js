import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl, getSocket } from '../utils/socket.js';
import { playNukeSequence, playSabotageSting } from '../utils/audioEngine.js';

const INITIAL_STATE = {
  onlineCount: 1,
  activeEffects: {
    upside_down: 0,
    earthquake: 0,
    duck_quack: 0,
    emoji_storm: 0,
    unreadable_font: 0,
    deep_fry: 0,
  },
  emojiCount: 0,
  emojiBurstNonce: 0,
  maxEmojis: 120,
  chaosLevel: 0,
  totalRuined: 0,
  totalSabotages: 0,
  totalNukes: 0,
  currentSavior: null,
  hallOfSaviors: [],
  hallOfShame: [],
  feed: [],
};

export const useChaosState = (isMuted) => {
  const [state, setState] = useState(INITIAL_STATE);
  const [connected, setConnected] = useState(false);
  const [devSimulationEnabled, setDevSimulationEnabled] = useState(
    String(import.meta.env.VITE_DEV_MODE_ENABLED ?? 'true').toLowerCase() === 'true'
  );
  const [lastEvent, setLastEvent] = useState(null);
  const [nukeOverlay, setNukeOverlay] = useState(null);
  const [emojiBurstSignal, setEmojiBurstSignal] = useState(0);

  const mutedRef = useRef(isMuted);
  mutedRef.current = isMuted;

  const nukeTimerRef = useRef(null);

  const applyPublicState = useCallback((incoming) => {
    if (!incoming || typeof incoming !== 'object') return;
    setState((prev) => ({
      ...prev,
      ...incoming,
      activeEffects: {
        ...INITIAL_STATE.activeEffects,
        ...(incoming.activeEffects || {}),
      },
    }));
    if (typeof incoming.devSimulationEnabled === 'boolean') {
      setDevSimulationEnabled(incoming.devSimulationEnabled);
    }
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/state'));
      if (!res.ok) return;
      const data = await res.json();
      applyPublicState(data);
    } catch {
      // Socket reconnection will restore live state once backend is reachable.
    }
  }, [applyPublicState]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setConnected(true);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleStateSync = (nextState) => {
      applyPublicState(nextState);
    };

    const handleOnlineUpdate = ({ onlineCount }) => {
      if (typeof onlineCount === 'number') {
        setState((prev) => ({ ...prev, onlineCount }));
      }
    };

    const handleSabotage = ({ event, state: nextState }) => {
      applyPublicState(nextState);
      setLastEvent(event);
      if (event?.effectId === 'emoji_storm') {
        setEmojiBurstSignal((n) => n + 1);
      }
      playSabotageSting(mutedRef.current);
    };

    const handleNuke = ({ event, state: nextState }) => {
      applyPublicState(nextState);
      setLastEvent(event);
      setNukeOverlay({
        id: event?.id || `${Date.now()}`,
        nickname: event?.nickname || 'Anonymous',
        chaosCleared: event?.chaosCleared ?? 0,
      });
      playNukeSequence(mutedRef.current);

      if (nukeTimerRef.current) {
        clearTimeout(nukeTimerRef.current);
      }
      nukeTimerRef.current = setTimeout(() => {
        setNukeOverlay(null);
        nukeTimerRef.current = null;
      }, 3050);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('state:sync', handleStateSync);
    socket.on('online:update', handleOnlineUpdate);
    socket.on('sabotage:triggered', handleSabotage);
    socket.on('nuke:triggered', handleNuke);

    if (socket.connected) {
      setConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('state:sync', handleStateSync);
      socket.off('online:update', handleOnlineUpdate);
      socket.off('sabotage:triggered', handleSabotage);
      socket.off('nuke:triggered', handleNuke);
      if (nukeTimerRef.current) {
        clearTimeout(nukeTimerRef.current);
      }
    };
  }, [applyPublicState]);

  return {
    state,
    connected,
    devSimulationEnabled,
    lastEvent,
    nukeOverlay,
    emojiBurstSignal,
    refreshState,
    applyPublicState,
  };
};
