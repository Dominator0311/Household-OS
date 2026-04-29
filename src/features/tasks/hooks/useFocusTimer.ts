import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useTasksUiStore } from '~/stores/useTasksUiStore';
import { FOCUS_DURATIONS } from '~/features/tasks/types';
import type { FocusTimerConfig, FocusTimerMode } from '~/features/tasks/types';

export type FocusTimerApi = {
  isRunning: boolean;
  isPaused: boolean;
  isIdle: boolean;
  displaySeconds: number;
  currentMode: FocusTimerMode;
  boundTaskId: string | null;
  ambient: string;
  start: (taskId: string) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skip: () => void;
  setMode: (mode: FocusTimerMode) => void;
  setAmbient: (sound: string) => void;
  close: () => void;
};

/**
 * Focus timer hook using `startedAt` timestamp strategy.
 * Resilient to app backgrounding — remaining time is recomputed
 * from `Date.now() - startedAt` on every tick and on foreground.
 */
export function useFocusTimer(): FocusTimerApi {
  const config = useTasksUiStore((s) => s.focusTimerConfig);
  const setConfig = useTasksUiStore((s) => s.setTimerConfig);
  const [tick, setTick] = useState(0); // force re-render on interval
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const duration = config ? FOCUS_DURATIONS[config.mode] : 0;

  // Compute remaining seconds from startedAt
  const computeRemaining = useCallback((): number => {
    if (!config) return 0;
    if (config.pausedRemaining !== null) return config.pausedRemaining;
    if (config.startedAt === null) return duration;
    const elapsed = Math.floor((Date.now() - config.startedAt) / 1000);
    return Math.max(0, duration - elapsed);
  }, [config, duration]);

  const isRunning = config !== null && config.startedAt !== null && config.pausedRemaining === null;
  const isPaused = config !== null && config.pausedRemaining !== null;
  const isIdle = config === null;

  // Tick interval — only runs when timer is active
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setTick((t) => t + 1), 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  // AppState listener — recalculate on foreground
  useEffect(() => {
    const handler = (state: AppStateStatus) => {
      if (state === 'active' && isRunning) {
        setTick((t) => t + 1); // force re-render to recompute from startedAt
      }
    };
    const sub = AppState.addEventListener('change', handler);
    return () => sub.remove();
  }, [isRunning]);

  // Auto-complete when time runs out
  const remaining = computeRemaining();
  useEffect(() => {
    if (isRunning && remaining <= 0 && config) {
      setConfig({ ...config, pausedRemaining: 0, startedAt: null });
    }
  }, [isRunning, remaining, config, setConfig]);

  const start = useCallback((taskId: string) => {
    setConfig({
      taskId,
      mode: 'focus',
      startedAt: Date.now(),
      pausedRemaining: null,
      ambient: 'Rain',
    });
  }, [setConfig]);

  const pause = useCallback(() => {
    if (!config || !isRunning) return;
    setConfig({ ...config, pausedRemaining: computeRemaining(), startedAt: null });
  }, [config, isRunning, computeRemaining, setConfig]);

  const resume = useCallback(() => {
    if (!config || !isPaused || config.pausedRemaining === null) return;
    const newStartedAt = Date.now() - (duration - config.pausedRemaining) * 1000;
    setConfig({ ...config, startedAt: newStartedAt, pausedRemaining: null });
  }, [config, isPaused, duration, setConfig]);

  const reset = useCallback(() => {
    if (!config) return;
    setConfig({ ...config, startedAt: null, pausedRemaining: null });
  }, [config, setConfig]);

  const skip = useCallback(() => {
    if (!config) return;
    const nextMode: FocusTimerMode = config.mode === 'focus' ? 'short' : 'focus';
    setConfig({
      ...config,
      mode: nextMode,
      startedAt: null,
      pausedRemaining: null,
    });
  }, [config, setConfig]);

  const setMode = useCallback((mode: FocusTimerMode) => {
    if (!config) return;
    setConfig({ ...config, mode, startedAt: null, pausedRemaining: null });
  }, [config, setConfig]);

  const setAmbient = useCallback((sound: string) => {
    if (!config) return;
    setConfig({ ...config, ambient: sound });
  }, [config, setConfig]);

  const close = useCallback(() => {
    setConfig(null);
  }, [setConfig]);

  return {
    isRunning,
    isPaused,
    isIdle,
    displaySeconds: remaining,
    currentMode: config?.mode ?? 'focus',
    boundTaskId: config?.taskId ?? null,
    ambient: config?.ambient ?? 'Rain',
    start,
    pause,
    resume,
    reset,
    skip,
    setMode,
    setAmbient,
    close,
  };
}
