/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Single y = 0 floor grid with adaptive metric cell size, model orientation,
 * rest-pose grounding, and contact shadow plane helpers.
 */

import * as THREE from 'three';
import { type UnitSystem, formatGridStepLabelBySystem } from './units';

export type ModelUpAxis = 'Y' | 'Z';

export const GRID_STEP_CANDIDATES_METERS = [0.01, 0.05, 0.1, 0.5, 1, 5] as const;

export interface AdaptiveGridSpec {
  stepMeters: number;
  labelEs: string;
  labelEn: string;
  totalSizeMeters: number;
  divisions: number;
}

export interface GroundModelResult {
  offset: THREE.Vector3;
  restBox: THREE.Box3;
  baseClearanceMeters: number;
}

export function formatGridStepLabel(stepMeters: number, language: 'es' | 'en'): string {
  const prefix = language === 'es' ? 'Celda' : 'Cell';
  if (stepMeters < 1) {
    const cm = Math.round(stepMeters * 100);
    return `${prefix}: ${cm} cm`;
  }
  const m = Number.isInteger(stepMeters) ? `${stepMeters}` : stepMeters.toFixed(1);
  return `${prefix}: ${m} m`;
}

/**
 * Picks a metric grid step from {1 cm, 5 cm, 10 cm, 50 cm, 1 m, 5 m} so the model
 * footprint spans at least 5 cells and the total grid size is roughly 3x the footprint.
 */
export function chooseAdaptiveGridSpec(footprintMeters: number): AdaptiveGridSpec {
  const safeFootprint =
    Number.isFinite(footprintMeters) && footprintMeters > 0 ? footprintMeters : 1.0;
  const maxStepForFiveCells = safeFootprint / 5;

  // Largest candidate step <= footprint / 5, or smallest candidate (1 cm) for tiny assets.
  let stepMeters: number = GRID_STEP_CANDIDATES_METERS[0];
  for (const candidate of GRID_STEP_CANDIDATES_METERS) {
    if (candidate <= maxStepForFiveCells) {
      stepMeters = candidate;
    }
  }

  // Target total size ≈ 3× footprint, snapped to an even multiple of stepMeters for centered origin lines.
  const rawTotal = Math.max(safeFootprint * 3, stepMeters * 10);
  let divisions = Math.ceil(rawTotal / (stepMeters * 2)) * 2;
  if (divisions < 10) divisions = 10;

  // Guard against overly dense grids for extreme outliers (e.g., 2 cm phone vs 200 m tower)
  if (divisions > 60) {
    divisions = 60;
  }

  const totalSizeMeters = divisions * stepMeters;

  return {
    stepMeters,
    labelEs: formatGridStepLabel(stepMeters, 'es'),
    labelEn: formatGridStepLabel(stepMeters, 'en'),
    totalSizeMeters,
    divisions
  };
}

/**
 * Creates a floor grid group strictly at y = 0 with depthWrite=false and low renderOrder
 * to prevent z-fighting with model bases, plus a readable edge label ("Celda: X cm/m").
 */
export function buildAdaptiveFloorGrid(
  spec: AdaptiveGridSpec,
  unitScale: number,
  language: 'es' | 'en',
  unitSystem: UnitSystem = 'metric'
): THREE.Group {
  const safeScale = unitScale > 0 && Number.isFinite(unitScale) ? unitScale : 1;
  const totalSizeScene = Math.max(spec.totalSizeMeters * safeScale, 0.12);

  const group = new THREE.Group();
  group.name = 'adaptiveFloorGrid';
  group.position.set(0, 0, 0);

  const grid = new THREE.GridHelper(totalSizeScene, spec.divisions, 0xf57e00, 0x244156);
  grid.position.set(0, 0, 0);
  grid.renderOrder = -1;

  const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const mat of mats) {
    mat.depthWrite = false;
    mat.transparent = true;
    mat.opacity = 0.72;
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = 1;
    mat.polygonOffsetUnits = 1;
  }
  group.add(grid);

  // Edge cell ruler label ("Celda: 10 cm" / "Cell: 3.9 in")
  const text = formatGridStepLabelBySystem(spec.stepMeters, unitSystem, language);
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(14, 27, 36, 0.9)';
    ctx.fillRect(4, 4, 312, 60);
    ctx.strokeStyle = '#99EEFF';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 312, 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 160, 35);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const spriteMat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(spriteMat);
  const spriteW = Math.max(totalSizeScene * 0.24, 0.05);
  const spriteH = spriteW * (68 / 320);
  sprite.scale.set(spriteW, spriteH, 1);
  sprite.position.set(
    totalSizeScene * 0.5 - spriteW * 0.55,
    spriteH * 0.55,
    totalSizeScene * 0.5 + spriteH * 0.35
  );
  sprite.renderOrder = 2;
  group.add(sprite);

  return group;
}

/**
 * Creates a transparent ShadowMaterial contact shadow plane strictly at y = 0.
 */
export function buildContactShadowPlane(sizeScene = 16): THREE.Mesh {
  const safeSize = sizeScene > 0 && Number.isFinite(sizeScene) ? sizeScene : 16;
  const geo = new THREE.PlaneGeometry(safeSize, safeSize);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShadowMaterial({
    color: 0x000000,
    opacity: 0.35,
    transparent: true,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'contactShadowPlane';
  mesh.position.set(0, 0, 0);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.renderOrder = -2;
  return mesh;
}

/**
 * Disposes geometry, materials, and canvas textures inside a floor grid group.
 */
export function disposeFloorGridGroup(group: THREE.Group | null): void {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    if ((child as THREE.Group).isGroup) {
      disposeFloorGridGroup(child as THREE.Group);
    } else if ((child as THREE.GridHelper).isLineSegments) {
      const line = child as THREE.LineSegments;
      line.geometry?.dispose();
      const mats = Array.isArray(line.material) ? line.material : [line.material];
      mats.forEach((m) => m?.dispose());
    } else if ((child as THREE.Sprite).isSprite) {
      const sprite = child as THREE.Sprite;
      sprite.material.map?.dispose();
      sprite.material.dispose();
    } else if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m?.dispose());
    }
  }
}

/**
 * Applies upAxis ('Y' or 'Z') and yawDeg around vertical Y to the inner model object.
 * Using 'YXZ' order stands Z-up models upright on +Y before spinning around vertical Y.
 */
export function applyModelOrientation(
  innerObject: THREE.Object3D,
  upAxis: ModelUpAxis,
  yawDeg: number
): void {
  innerObject.rotation.order = 'YXZ';
  innerObject.rotation.set(
    upAxis === 'Z' ? -Math.PI / 2 : 0,
    THREE.MathUtils.degToRad(((yawDeg % 360) + 360) % 360),
    0
  );
  innerObject.updateMatrixWorld(true);
}

const _exactBoxVertex = new THREE.Vector3();
const _exactBoxInstanceMat = new THREE.Matrix4();
const _exactBoxWorldMat = new THREE.Matrix4();

/**
 * Computes a tight, vertex-accurate world-space Box3 for `root` by transforming every
 * actual geometry vertex by `mesh.matrixWorld` (instead of transforming local AABB corners,
 * which inflates rotated/tilted meshes like `plato_arqueologico.glb` and makes them float).
 */
export function computeExactWorldBox3(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  let foundVertex = false;

  root.traverse((node) => {
    if (node.userData?.isScaleReference || !node.visible) return;
    if (!(node as THREE.Mesh).isMesh) return;

    const mesh = node as THREE.Mesh;
    const pos = mesh.geometry?.attributes?.position;
    if (!pos || pos.count === 0) return;

    if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
      const inst = mesh as THREE.InstancedMesh;
      for (let instanceIdx = 0; instanceIdx < inst.count; instanceIdx++) {
        inst.getMatrixAt(instanceIdx, _exactBoxInstanceMat);
        _exactBoxWorldMat.multiplyMatrices(inst.matrixWorld, _exactBoxInstanceMat);
        for (let i = 0; i < pos.count; i++) {
          _exactBoxVertex.fromBufferAttribute(pos, i).applyMatrix4(_exactBoxWorldMat);
          box.expandByPoint(_exactBoxVertex);
          foundVertex = true;
        }
      }
      return;
    }

    const mw = mesh.matrixWorld;
    for (let i = 0; i < pos.count; i++) {
      _exactBoxVertex.fromBufferAttribute(pos, i).applyMatrix4(mw);
      box.expandByPoint(_exactBoxVertex);
      foundVertex = true;
    }
  });

  if (!foundVertex) {
    box.setFromObject(root);
  }
  return box;
}

/**
 * Single authoritative grounding function:
 * Computes the tight vertex-accurate rest-pose Box3 of `wrapper` (after scaling and orientation),
 * shifts `wrapper.position` so the actual lowest vertex sits at `y === 0` and X/Z center sits at the origin,
 * and returns the applied offset, grounded Box3, and base clearance in meters.
 *
 * NEVER call this while exploded — pass/use the rest pose only.
 */
export function groundModel(
  wrapper: THREE.Group,
  unitScale: number,
  restBoxOverride?: THREE.Box3 | null
): GroundModelResult {
  const safeScale = unitScale > 0 && Number.isFinite(unitScale) ? unitScale : 1;
  wrapper.updateMatrixWorld(true);

  const box = restBoxOverride ? restBoxOverride.clone() : computeExactWorldBox3(wrapper);
  if (box.isEmpty() || !isFinite(box.min.x) || !isFinite(box.min.y) || !isFinite(box.min.z)) {
    return {
      offset: wrapper.position.clone(),
      restBox: new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)),
      baseClearanceMeters: 0
    };
  }

  const centerX = (box.min.x + box.max.x) * 0.5;
  const centerZ = (box.min.z + box.max.z) * 0.5;
  const deltaY = -box.min.y;

  wrapper.position.x -= centerX;
  wrapper.position.y += deltaY;
  wrapper.position.z -= centerZ;
  wrapper.updateMatrixWorld(true);

  const groundedBox = box.clone().translate(new THREE.Vector3(-centerX, deltaY, -centerZ));

  const rawClearance = groundedBox.min.y / safeScale;
  const baseClearanceMeters =
    !Number.isFinite(rawClearance) || Math.abs(rawClearance) < 0.0005 ? 0 : rawClearance;

  return {
    offset: wrapper.position.clone(),
    restBox: groundedBox,
    baseClearanceMeters
  };
}
