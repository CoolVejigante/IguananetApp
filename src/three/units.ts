/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure Metric / Imperial unit formatting, world-space mesh surface area calculation,
 * and descriptive scale comparison helpers (Human 1.75 m & Average Skyscraper 150 m).
 */

import * as THREE from 'three';

export type UnitSystem = 'metric' | 'imperial';

export const HUMAN_HEIGHT_METERS = 1.75;
export const SKYSCRAPER_HEIGHT_METERS = 150; // CTBUH minimum skyscraper threshold (~42 floors)
export const SKYSCRAPER_FLOORS_REF = 42;

const METERS_TO_FEET = 3.280839895013123;
const METERS_TO_INCHES = 39.37007874015748;
const SQ_METERS_TO_SQ_FEET = 10.763910416709722;
const SQ_METERS_TO_SQ_INCHES = 1550.0031000062;

export function formatLength(meters: number, unitSystem: UnitSystem): string {
  if (!Number.isFinite(meters)) return '—';
  const abs = Math.abs(meters);
  if (unitSystem === 'imperial') {
    if (abs < 0.3048) {
      return `${(meters * METERS_TO_INCHES).toFixed(2)} in`;
    }
    if (abs < 10) {
      return `${(meters * METERS_TO_FEET).toFixed(2)} ft`;
    }
    return `${(meters * METERS_TO_FEET).toFixed(1)} ft`;
  }
  if (abs < 1) {
    return `${(meters * 100).toFixed(1)} cm`;
  }
  if (abs < 10) {
    return `${meters.toFixed(3)} m`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatHeightPrimary(meters: number, unitSystem: UnitSystem): string {
  if (!Number.isFinite(meters)) return '—';
  if (unitSystem === 'imperial') {
    const feet = meters * METERS_TO_FEET;
    return Math.abs(meters) < 0.5
      ? `${(meters * METERS_TO_INCHES).toFixed(2)} in`
      : `${feet.toFixed(2)} ft`;
  }
  return Math.abs(meters) < 0.5 ? `${(meters * 100).toFixed(1)} cm` : `${meters.toFixed(2)} m`;
}

export function formatDistanceLabel(meters: number, unitSystem: UnitSystem): string {
  if (!Number.isFinite(meters)) return '—';
  if (unitSystem === 'imperial') {
    if (Math.abs(meters) < 0.3048) {
      return `${(meters * METERS_TO_INCHES).toFixed(2)} in`;
    }
    return `${(meters * METERS_TO_FEET).toFixed(2)} ft`;
  }
  if (Math.abs(meters) < 1) {
    return `${(meters * 100).toFixed(1)} cm`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatClearance(meters: number, unitSystem: UnitSystem): string {
  const clean = !Number.isFinite(meters) || Math.abs(meters) < 0.0005 ? 0 : meters;
  if (unitSystem === 'imperial') {
    return `${(clean * METERS_TO_FEET).toFixed(2)} ft`;
  }
  return `${clean.toFixed(3)} m`;
}

export function formatArea(m2: number, unitSystem: UnitSystem): string {
  if (!Number.isFinite(m2) || m2 < 0) return '—';
  if (unitSystem === 'imperial') {
    if (m2 < 0.092903) {
      return `${(m2 * SQ_METERS_TO_SQ_INCHES).toFixed(1)} in²`;
    }
    return `${(m2 * SQ_METERS_TO_SQ_FEET).toFixed(2)} ft²`;
  }
  if (m2 < 0.05) {
    return `${(m2 * 10000).toFixed(1)} cm²`;
  }
  return `${m2.toFixed(2)} m²`;
}

export function formatDimensionsTuple(
  dims: { x: number; y: number; z: number } | null,
  unitSystem: UnitSystem
): string {
  if (!dims) return '—';
  if (unitSystem === 'imperial') {
    const useInches = Math.max(dims.x, dims.y, dims.z) < 0.5;
    if (useInches) {
      return `${(dims.x * METERS_TO_INCHES).toFixed(1)} × ${(dims.y * METERS_TO_INCHES).toFixed(1)} × ${(dims.z * METERS_TO_INCHES).toFixed(1)} in`;
    }
    return `${(dims.x * METERS_TO_FEET).toFixed(2)} × ${(dims.y * METERS_TO_FEET).toFixed(2)} × ${(dims.z * METERS_TO_FEET).toFixed(2)} ft`;
  }
  return `${dims.x.toFixed(2)} × ${dims.y.toFixed(2)} × ${dims.z.toFixed(2)} m`;
}

export function formatHumanHeightBadge(unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    return "5' 9\"";
  }
  return '1.75 m';
}

export function formatSkyscraperHeightBadge(unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    return '492 ft';
  }
  return '150 m';
}

export function formatGridStepLabelBySystem(
  stepMeters: number,
  unitSystem: UnitSystem,
  language: 'es' | 'en'
): string {
  const prefix = language === 'es' ? 'Celda' : 'Cell';
  if (unitSystem === 'imperial') {
    if (stepMeters < 0.3048) {
      return `${prefix}: ${(stepMeters * METERS_TO_INCHES).toFixed(1)} in`;
    }
    return `${prefix}: ${(stepMeters * METERS_TO_FEET).toFixed(1)} ft`;
  }
  if (stepMeters < 1) {
    return `${prefix}: ${Math.round(stepMeters * 100)} cm`;
  }
  const m = Number.isInteger(stepMeters) ? `${stepMeters}` : stepMeters.toFixed(1);
  return `${prefix}: ${m} m`;
}

export interface ComparisonSummary {
  humanHeightRatio: number | null;
  skyscraperHeightRatio: number | null;
  humanTextEs: string;
  humanTextEn: string;
  skyscraperTextEs: string;
  skyscraperTextEn: string;
  humanRefLabel: string;
  skyscraperRefLabel: string;
}

function formatRatioValue(ratio: number): string {
  if (ratio >= 10) return ratio.toFixed(1);
  if (ratio >= 1) return ratio.toFixed(2);
  if (ratio >= 0.01) return ratio.toFixed(3);
  return ratio.toFixed(4);
}

export function computeComparisonSummary(
  heightMeters: number | null,
  unitSystem: UnitSystem
): ComparisonSummary {
  const humanRefLabel = unitSystem === 'imperial' ? "5' 9\" (1.75 m)" : '1.75 m';
  const skyscraperRefLabel = unitSystem === 'imperial' ? '492 ft (150 m)' : '150 m';

  if (heightMeters === null || !Number.isFinite(heightMeters) || heightMeters <= 0) {
    return {
      humanHeightRatio: null,
      skyscraperHeightRatio: null,
      humanTextEs: '—',
      humanTextEn: '—',
      skyscraperTextEs: '—',
      skyscraperTextEn: '—',
      humanRefLabel,
      skyscraperRefLabel
    };
  }

  const humanRatio = heightMeters / HUMAN_HEIGHT_METERS;
  const skyRatio = heightMeters / SKYSCRAPER_HEIGHT_METERS;
  const humanPct = humanRatio * 100;
  const skyPct = skyRatio * 100;

  const humanTextEs =
    humanRatio >= 1
      ? `${formatRatioValue(humanRatio)}× una persona (${humanRefLabel})`
      : `${humanPct.toFixed(1)}% de una persona (${humanRefLabel})`;
  const humanTextEn =
    humanRatio >= 1
      ? `${formatRatioValue(humanRatio)}× a person (${humanRefLabel})`
      : `${humanPct.toFixed(1)}% of a person (${humanRefLabel})`;

  const skyFloorsApprox = (heightMeters / SKYSCRAPER_HEIGHT_METERS) * SKYSCRAPER_FLOORS_REF;
  const skyscraperTextEs =
    skyRatio >= 0.1
      ? `${formatRatioValue(skyRatio)}× un rascacielos (${skyscraperRefLabel}, ~${Math.max(1, Math.round(skyFloorsApprox))} pisos)`
      : `${skyPct < 0.1 ? skyPct.toFixed(3) : skyPct.toFixed(2)}% de un rascacielos (${skyscraperRefLabel})`;
  const skyscraperTextEn =
    skyRatio >= 0.1
      ? `${formatRatioValue(skyRatio)}× a skyscraper (${skyscraperRefLabel}, ~${Math.max(1, Math.round(skyFloorsApprox))} floors)`
      : `${skyPct < 0.1 ? skyPct.toFixed(3) : skyPct.toFixed(2)}% of a skyscraper (${skyscraperRefLabel})`;

  return {
    humanHeightRatio: humanRatio,
    skyscraperHeightRatio: skyRatio,
    humanTextEs,
    humanTextEn,
    skyscraperTextEs,
    skyscraperTextEn,
    humanRefLabel,
    skyscraperRefLabel
  };
}

const _areaA = new THREE.Vector3();
const _areaB = new THREE.Vector3();
const _areaC = new THREE.Vector3();
const _areaAB = new THREE.Vector3();
const _areaAC = new THREE.Vector3();
const _areaCross = new THREE.Vector3();
const _areaInstMat = new THREE.Matrix4();
const _areaWorldMat = new THREE.Matrix4();

/**
 * Computes exact total triangle surface area of `root` in square meters (when 1u = 1 m),
 * skipping scale-reference props and invisible nodes.
 */
export function computeMeshSurfaceAreaM2(root: THREE.Object3D): number | null {
  root.updateMatrixWorld(true);
  let totalArea = 0;
  let foundTriangles = false;

  const accumulateMatrix = (
    pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
    index: THREE.BufferAttribute | null,
    matrix: THREE.Matrix4
  ) => {
    const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      _areaA.fromBufferAttribute(pos, i0).applyMatrix4(matrix);
      _areaB.fromBufferAttribute(pos, i1).applyMatrix4(matrix);
      _areaC.fromBufferAttribute(pos, i2).applyMatrix4(matrix);
      _areaAB.subVectors(_areaB, _areaA);
      _areaAC.subVectors(_areaC, _areaA);
      _areaCross.crossVectors(_areaAB, _areaAC);
      const triArea = 0.5 * _areaCross.length();
      if (Number.isFinite(triArea)) {
        totalArea += triArea;
        foundTriangles = true;
      }
    }
  };

  root.traverse((node) => {
    if (node.userData?.isScaleReference || !node.visible) return;
    if (!(node as THREE.Mesh).isMesh) return;
    const mesh = node as THREE.Mesh;
    const geo = mesh.geometry;
    const pos = geo?.attributes?.position;
    if (!pos || pos.count < 3) return;
    const index = geo.index;

    if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
      const inst = mesh as THREE.InstancedMesh;
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, _areaInstMat);
        _areaWorldMat.multiplyMatrices(inst.matrixWorld, _areaInstMat);
        accumulateMatrix(pos, index, _areaWorldMat);
      }
      return;
    }

    accumulateMatrix(pos, index, mesh.matrixWorld);
  });

  return foundTriangles && Number.isFinite(totalArea) ? totalArea : null;
}

export interface AssetMeshMetrics {
  vertices: number;
  triangles: number;
  drawCalls: number;
}

/**
 * Counts vertices, triangles, and draw calls strictly for the active asset root,
 * excluding floor grids, contact shadows, comparison props, and TransformControls gizmos.
 */
export function computeAssetMeshMetrics(root: THREE.Object3D | null): AssetMeshMetrics {
  if (!root) return { vertices: 0, triangles: 0, drawCalls: 0 };
  let vertices = 0;
  let triangles = 0;
  let drawCalls = 0;

  root.traverse((node) => {
    if (node.userData?.isScaleReference || !node.visible) return;
    if (!(node as THREE.Mesh).isMesh) return;
    const mesh = node as THREE.Mesh;
    const geo = mesh.geometry;
    if (!geo) return;

    const instanceCount = (mesh as THREE.InstancedMesh).isInstancedMesh
      ? Math.max(0, (mesh as THREE.InstancedMesh).count)
      : 1;
    if (instanceCount === 0) return;

    const pos = geo.attributes?.position;
    const idx = geo.index;
    const vertCount = pos ? pos.count : 0;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(vertCount / 3);

    vertices += vertCount * instanceCount;
    triangles += triCount * instanceCount;

    const matCount = Array.isArray(mesh.material) && geo.groups?.length ? geo.groups.length : 1;
    drawCalls += matCount;
  });

  return { vertices, triangles, drawCalls };
}

