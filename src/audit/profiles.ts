/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Khronos 3D Commerce (Realtime Asset Creation Guidelines) Budget Profiles
 */

export type AuditProfileId = 'web_ar_single' | 'web_planner' | 'banner';

export const BYTES_PER_MB = 1024 * 1024;

export interface AuditBudgetProfile<TId extends string = string> {
  id: TId;
  labelEs: string;
  labelEn: string;
  descriptionEs: string;
  descriptionEn: string;
  maxFileBytes: number;
  maxTriangles: number;
  targetDrawCalls: number;
  maxDrawCalls: number;
  maxTextureResolution: number;
}

export type AuditProfile = AuditBudgetProfile<AuditProfileId>;

export const DEFAULT_AUDIT_PROFILE_ID: AuditProfileId = 'web_ar_single';

export const AUDIT_PROFILES: Record<AuditProfileId, AuditProfile> = {
  web_ar_single: {
    id: 'web_ar_single',
    labelEs: 'Web / AR Producto Único',
    labelEn: 'Web / AR Single Product',
    descriptionEs: 'Khronos 3D Commerce · Producto principal',
    descriptionEn: 'Khronos 3D Commerce · Hero asset',
    maxFileBytes: 3 * BYTES_PER_MB,
    maxTriangles: 150_000,
    targetDrawCalls: 20,
    maxDrawCalls: 500,
    maxTextureResolution: 2048
  },
  web_planner: {
    id: 'web_planner',
    labelEs: 'Web Planner / Multi-Objeto',
    labelEn: 'Web Planner / Multi-Asset',
    descriptionEs: 'Khronos 3D Commerce · Escena interactiva',
    descriptionEn: 'Khronos 3D Commerce · Interactive scene',
    maxFileBytes: 1 * BYTES_PER_MB,
    maxTriangles: 40_000,
    targetDrawCalls: 5,
    maxDrawCalls: 50,
    maxTextureResolution: 1024
  },
  banner: {
    id: 'banner',
    labelEs: 'Banner / Anuncio Ligero',
    labelEn: 'Banner / Lightweight Ad',
    descriptionEs: 'Khronos 3D Commerce · Carga ultrarrápida',
    descriptionEn: 'Khronos 3D Commerce · Fast initial load',
    maxFileBytes: 0.5 * BYTES_PER_MB,
    maxTriangles: 30_000,
    targetDrawCalls: 5,
    maxDrawCalls: 100,
    maxTextureResolution: 512
  }
};

export const AUDIT_PROFILE_LIST: readonly AuditProfile[] = [
  AUDIT_PROFILES.web_ar_single,
  AUDIT_PROFILES.web_planner,
  AUDIT_PROFILES.banner
];

export const isAuditProfileId = (value: string | null | undefined): value is AuditProfileId => {
  return value === 'web_ar_single' || value === 'web_planner' || value === 'banner';
};
