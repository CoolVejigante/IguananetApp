/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure adaptive quality hysteresis controller ready to step between HIGH / MEDIUM / LOW.
 * Prevents ping-pong oscillation across WebGL context switches using asymmetric FPS thresholds and cooldowns.
 */

import { QualityTier } from './qualityProfiles';

export interface AdaptiveHysteresisState {
  lowFpsSinceMs: number | null;
  highFpsSinceMs: number | null;
  lastTransitionAtMs: number;
}

export interface AdaptiveHysteresisThresholds {
  downgradeBelowFps: number;
  downgradeHoldMs: number;
  upgradeAtOrAboveFps: number;
  upgradeHoldMs: number;
  transitionCooldownMs: number;
}

export const DEFAULT_HYSTERESIS_THRESHOLDS: AdaptiveHysteresisThresholds = {
  downgradeBelowFps: 28,
  downgradeHoldMs: 4500,
  upgradeAtOrAboveFps: 54,
  upgradeHoldMs: 12000,
  transitionCooldownMs: 10000
};

export const createInitialHysteresisState = (nowMs = 0): AdaptiveHysteresisState => ({
  lowFpsSinceMs: null,
  highFpsSinceMs: null,
  lastTransitionAtMs: nowMs
});

export function evaluateAdaptiveHysteresis(
  currentTier: QualityTier,
  avgFps: number,
  nowMs: number,
  state: AdaptiveHysteresisState,
  thresholds: AdaptiveHysteresisThresholds = DEFAULT_HYSTERESIS_THRESHOLDS
): { nextTier: QualityTier; nextState: AdaptiveHysteresisState } {
  if (!Number.isFinite(avgFps) || avgFps <= 0) {
    return { nextTier: currentTier, nextState: state };
  }

  if (nowMs - state.lastTransitionAtMs < thresholds.transitionCooldownMs) {
    return {
      nextTier: currentTier,
      nextState: {
        ...state,
        lowFpsSinceMs: null,
        highFpsSinceMs: null
      }
    };
  }

  if (avgFps < thresholds.downgradeBelowFps && currentTier !== 'LOW') {
    const lowSince = state.lowFpsSinceMs ?? nowMs;
    if (nowMs - lowSince >= thresholds.downgradeHoldMs) {
      const nextTier: QualityTier = currentTier === 'HIGH' ? 'MEDIUM' : 'LOW';
      return {
        nextTier,
        nextState: {
          lowFpsSinceMs: null,
          highFpsSinceMs: null,
          lastTransitionAtMs: nowMs
        }
      };
    }
    return {
      nextTier: currentTier,
      nextState: {
        ...state,
        lowFpsSinceMs: lowSince,
        highFpsSinceMs: null
      }
    };
  }

  if (avgFps >= thresholds.upgradeAtOrAboveFps && currentTier !== 'HIGH') {
    const highSince = state.highFpsSinceMs ?? nowMs;
    if (nowMs - highSince >= thresholds.upgradeHoldMs) {
      const nextTier: QualityTier = currentTier === 'LOW' ? 'MEDIUM' : 'HIGH';
      return {
        nextTier,
        nextState: {
          lowFpsSinceMs: null,
          highFpsSinceMs: null,
          lastTransitionAtMs: nowMs
        }
      };
    }
    return {
      nextTier: currentTier,
      nextState: {
        ...state,
        lowFpsSinceMs: null,
        highFpsSinceMs: highSince
      }
    };
  }

  // Within deadband [downgradeBelowFps, upgradeAtOrAboveFps): reset timers
  return {
    nextTier: currentTier,
    nextState: {
      ...state,
      lowFpsSinceMs: null,
      highFpsSinceMs: null
    }
  };
}
