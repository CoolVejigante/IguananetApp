/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure Khronos 3D Commerce Budget Evaluator
 */

import { AuditBudgetProfile, AuditProfileId } from './profiles';

export type AuditCriterionStatus = 'pass' | 'warn' | 'fail' | 'unknown';
export type AuditGlobalVerdict = 'pass' | 'warn' | 'fail' | 'unknown';

export interface AssetAuditMetrics {
  fileSizeBytes: number | null;
  triangles: number | null;
  drawCalls: number | null;
  maxTextureResolution: number | null;
  gltfErrors: number | null;
}

export interface AuditCriterionResult {
  value: number | null;
  limit: number;
  target?: number;
  status: AuditCriterionStatus;
}

export interface AuditCriteriaBreakdown {
  fileSizeBytes: AuditCriterionResult;
  triangles: AuditCriterionResult;
  drawCalls: AuditCriterionResult;
  maxTextureResolution: AuditCriterionResult;
  gltfErrors: AuditCriterionResult;
}

export interface AuditEvaluation<TId extends string = AuditProfileId> {
  profileId: TId;
  globalVerdict: AuditGlobalVerdict;
  criteria: AuditCriteriaBreakdown;
}

const isValidMetric = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const evaluateUpperBound = (
  value: number | null | undefined,
  limit: number
): AuditCriterionResult => {
  if (!isValidMetric(value)) {
    return { value: null, limit, status: 'unknown' };
  }
  return {
    value,
    limit,
    status: value <= limit ? 'pass' : 'fail'
  };
};

const evaluateDrawCalls = (
  value: number | null | undefined,
  target: number,
  max: number
): AuditCriterionResult => {
  if (!isValidMetric(value)) {
    return { value: null, limit: max, target, status: 'unknown' };
  }
  let status: AuditCriterionStatus;
  if (value < target) {
    status = 'pass';
  } else if (value <= max) {
    status = 'warn';
  } else {
    status = 'fail';
  }
  return {
    value,
    limit: max,
    target,
    status
  };
};

export function evaluate<TId extends string = AuditProfileId>(
  profile: AuditBudgetProfile<TId>,
  metrics: AssetAuditMetrics
): AuditEvaluation<TId> {
  const criteria: AuditCriteriaBreakdown = {
    fileSizeBytes: evaluateUpperBound(metrics.fileSizeBytes, profile.maxFileBytes),
    triangles: evaluateUpperBound(metrics.triangles, profile.maxTriangles),
    drawCalls: evaluateDrawCalls(
      metrics.drawCalls,
      profile.targetDrawCalls,
      profile.maxDrawCalls
    ),
    maxTextureResolution: evaluateUpperBound(
      metrics.maxTextureResolution,
      profile.maxTextureResolution
    ),
    gltfErrors: evaluateUpperBound(metrics.gltfErrors, 0)
  };

  const statuses: readonly AuditCriterionStatus[] = [
    criteria.fileSizeBytes.status,
    criteria.triangles.status,
    criteria.drawCalls.status,
    criteria.maxTextureResolution.status,
    criteria.gltfErrors.status
  ];

  let globalVerdict: AuditGlobalVerdict;
  if (statuses.some((s) => s === 'fail')) {
    globalVerdict = 'fail';
  } else if (statuses.some((s) => s === 'warn')) {
    globalVerdict = 'warn';
  } else if (statuses.some((s) => s === 'unknown')) {
    globalVerdict = 'unknown';
  } else {
    globalVerdict = 'pass';
  }

  return {
    profileId: profile.id,
    globalVerdict,
    criteria
  };
}
