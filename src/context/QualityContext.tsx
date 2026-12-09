/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Global Rendering Quality Context with matchMedia('(pointer: coarse)') startup detection,
 * manual override (disables auto mode), and adaptive hysteresis integration.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode
} from 'react';
import {
  detectCoarsePointer,
  getDefaultQualityTier,
  QUALITY_PROFILES,
  QualityProfileConfig,
  QualitySelectionMode,
  QualityTier
} from '../quality/qualityProfiles';
import {
  AdaptiveHysteresisState,
  createInitialHysteresisState,
  evaluateAdaptiveHysteresis
} from '../quality/adaptiveHysteresis';

interface QualityContextType {
  mode: QualitySelectionMode;
  tier: QualityTier;
  profile: QualityProfileConfig;
  isCoarsePointer: boolean;
  sessionContextLossCount: number;
  isAutoUpscaleLocked: boolean;
  lowDowngradeNoticeVisible: boolean;
  selectManualTier: (tier: QualityTier) => void;
  enableAutoMode: () => void;
  reportFpsSample: (avgFps: number, nowMs?: number) => void;
  reportWebglContextLoss: () => void;
  dismissLowDowngradeNotice: () => void;
}

const QualityContext = createContext<QualityContextType | undefined>(undefined);

export const QualityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() => detectCoarsePointer());
  const [mode, setMode] = useState<QualitySelectionMode>('auto');
  const [tier, setTier] = useState<QualityTier>(() =>
    getDefaultQualityTier(detectCoarsePointer())
  );
  const [sessionContextLossCount, setSessionContextLossCount] = useState<number>(0);
  const [isAutoUpscaleLocked, setIsAutoUpscaleLocked] = useState<boolean>(false);
  const [lowDowngradeNoticeVisible, setLowDowngradeNoticeVisible] = useState<boolean>(false);

  const modeRef = useRef<QualitySelectionMode>(mode);
  const tierRef = useRef<QualityTier>(tier);
  const lossCountRef = useRef<number>(0);
  const autoUpscaleLockedRef = useRef<boolean>(false);
  const hysteresisRef = useRef<AdaptiveHysteresisState>(
    createInitialHysteresisState(typeof performance !== 'undefined' ? performance.now() : 0)
  );

  modeRef.current = mode;
  tierRef.current = tier;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const syncPointer = () => {
      const coarse = mq.matches;
      setIsCoarsePointer(coarse);
      if (modeRef.current === 'auto' && !autoUpscaleLockedRef.current) {
        setTier(getDefaultQualityTier(coarse));
        hysteresisRef.current = createInitialHysteresisState(performance.now());
      }
    };
    syncPointer();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncPointer);
      return () => mq.removeEventListener('change', syncPointer);
    }
    return undefined;
  }, []);

  const selectManualTier = useCallback((nextTier: QualityTier) => {
    setMode('manual');
    modeRef.current = 'manual';
    setTier(nextTier);
    tierRef.current = nextTier;
    if (nextTier !== 'LOW') {
      setLowDowngradeNoticeVisible(false);
    }
    hysteresisRef.current = createInitialHysteresisState(
      typeof performance !== 'undefined' ? performance.now() : 0
    );
  }, []);

  const enableAutoMode = useCallback(() => {
    const coarse = detectCoarsePointer();
    setIsCoarsePointer(coarse);
    if (autoUpscaleLockedRef.current) {
      setMode('manual');
      modeRef.current = 'manual';
      setTier('LOW');
      tierRef.current = 'LOW';
      return;
    }
    setMode('auto');
    modeRef.current = 'auto';
    const defaultTier = getDefaultQualityTier(coarse);
    setTier(defaultTier);
    tierRef.current = defaultTier;
    hysteresisRef.current = createInitialHysteresisState(
      typeof performance !== 'undefined' ? performance.now() : 0
    );
  }, []);

  const reportFpsSample = useCallback((avgFps: number, nowMs?: number) => {
    if (modeRef.current !== 'auto' || autoUpscaleLockedRef.current) return;
    const timestamp =
      typeof nowMs === 'number'
        ? nowMs
        : typeof performance !== 'undefined'
          ? performance.now()
          : Date.now();
    const { nextTier, nextState } = evaluateAdaptiveHysteresis(
      tierRef.current,
      avgFps,
      timestamp,
      hysteresisRef.current
    );
    hysteresisRef.current = nextState;
    if (nextTier !== tierRef.current) {
      tierRef.current = nextTier;
      setTier(nextTier);
    }
  }, []);

  const reportWebglContextLoss = useCallback(() => {
    const nextCount = lossCountRef.current + 1;
    lossCountRef.current = nextCount;
    setSessionContextLossCount(nextCount);

    if (nextCount > 2) {
      const alreadyLockedAndLow =
        autoUpscaleLockedRef.current && tierRef.current === 'LOW';
      autoUpscaleLockedRef.current = true;
      setIsAutoUpscaleLocked(true);
      setMode('manual');
      modeRef.current = 'manual';
      setTier('LOW');
      tierRef.current = 'LOW';
      if (!alreadyLockedAndLow) {
        setLowDowngradeNoticeVisible(true);
      }
      hysteresisRef.current = createInitialHysteresisState(
        typeof performance !== 'undefined' ? performance.now() : 0
      );
    }
  }, []);

  const dismissLowDowngradeNotice = useCallback(() => {
    setLowDowngradeNoticeVisible(false);
  }, []);

  const value = useMemo<QualityContextType>(
    () => ({
      mode,
      tier,
      profile: QUALITY_PROFILES[tier],
      isCoarsePointer,
      sessionContextLossCount,
      isAutoUpscaleLocked,
      lowDowngradeNoticeVisible,
      selectManualTier,
      enableAutoMode,
      reportFpsSample,
      reportWebglContextLoss,
      dismissLowDowngradeNotice
    }),
    [
      mode,
      tier,
      isCoarsePointer,
      sessionContextLossCount,
      isAutoUpscaleLocked,
      lowDowngradeNoticeVisible,
      selectManualTier,
      enableAutoMode,
      reportFpsSample,
      reportWebglContextLoss,
      dismissLowDowngradeNotice
    ]
  );

  return <QualityContext.Provider value={value}>{children}</QualityContext.Provider>;
};

export const useQuality = (): QualityContextType => {
  const ctx = useContext(QualityContext);
  if (!ctx) {
    throw new Error('useQuality must be used within a QualityProvider');
  }
  return ctx;
};
