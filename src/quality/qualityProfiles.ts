/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Rendering Quality Profiles (ALTO / MEDIO / BAJO) for Mobile & Desktop WebGL.
 */

export type QualityTier = 'HIGH' | 'MEDIUM' | 'LOW';
export type QualitySelectionMode = 'auto' | 'manual';

export interface QualityProfileConfig {
  tier: QualityTier;
  maxPixelRatio: number;
  antialias: boolean;
  powerPreference: WebGLPowerPreference;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxAnisotropy: number;
  useLowMaterialLod: boolean;
  enableVoidCanvas: boolean;
  voidMaxPixelRatio: number;
  voidParticlesCount: number;
  animatedScanlines: boolean;
  debugLabel: string;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfileConfig> = {
  HIGH: {
    tier: 'HIGH',
    maxPixelRatio: 2,
    antialias: true,
    powerPreference: 'high-performance',
    shadowsEnabled: true,
    shadowMapSize: 2048,
    maxAnisotropy: 8,
    useLowMaterialLod: false,
    enableVoidCanvas: true,
    voidMaxPixelRatio: 1.5,
    voidParticlesCount: 240,
    animatedScanlines: true,
    debugLabel: 'ALTO · DPR<=2 · MSAA · PCFSoftShadow · Void 240'
  },
  MEDIUM: {
    tier: 'MEDIUM',
    maxPixelRatio: 1.5,
    antialias: false,
    powerPreference: 'default',
    shadowsEnabled: false,
    shadowMapSize: 1024,
    maxAnisotropy: 4,
    useLowMaterialLod: false,
    enableVoidCanvas: true,
    voidMaxPixelRatio: 1,
    voidParticlesCount: 60,
    animatedScanlines: true,
    debugLabel: 'MEDIO · DPR<=1.5 · Sin MSAA · Sin Sombras · Void 60'
  },
  LOW: {
    tier: 'LOW',
    maxPixelRatio: 1,
    antialias: false,
    powerPreference: 'default',
    shadowsEnabled: false,
    shadowMapSize: 512,
    maxAnisotropy: 1,
    useLowMaterialLod: true,
    enableVoidCanvas: false,
    voidMaxPixelRatio: 1,
    voidParticlesCount: 0,
    animatedScanlines: false,
    debugLabel: 'BAJO · DPR 1 · Sin MSAA · Sin Sombras · Sin Void · Sin Scanlines'
  }
};

export const QUALITY_TIER_ORDER: readonly QualityTier[] = ['LOW', 'MEDIUM', 'HIGH'];

export const detectCoarsePointer = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
};

export const getDefaultQualityTier = (isCoarsePointer: boolean): QualityTier => {
  return isCoarsePointer ? 'MEDIUM' : 'HIGH';
};
