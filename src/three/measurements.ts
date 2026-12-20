/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure helpers for persistent mesh-anchored 3D measurements and non-destructive material quality LOD.
 */

import * as THREE from 'three';
import type { MeasurementAnchor } from '../context/InspectionDataContext';

const _invRoot = new THREE.Matrix4();
const _relMatrix = new THREE.Matrix4();
const _normalMatrix = new THREE.Matrix3();
const _invMeshWorld = new THREE.Matrix4();
const _tmpPoint = new THREE.Vector3();
const _tmpNormal = new THREE.Vector3();

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
  'specularMap'
] as const;

export interface MaterialQualityBackup {
  envMapIntensity?: number;
  flatShading?: boolean;
}

export interface TextureQualityBackup {
  anisotropy: number;
}

function getSegmentToken(parent: THREE.Object3D, child: THREE.Object3D): string {
  const idx = parent.children.indexOf(child);
  const safeName = (child.name || child.type || 'node').replace(/[/[\]]/g, '_');
  return `${safeName}[${idx >= 0 ? idx : 0}]`;
}

/**
 * Builds a deterministic hierarchy path from `root` to `target` using node names and sibling indices.
 */
export function buildMeshPath(root: THREE.Object3D, target: THREE.Object3D): string {
  if (target === root) return '';
  const segments: string[] = [];
  let cursor: THREE.Object3D | null = target;
  while (cursor && cursor !== root) {
    const parent: THREE.Object3D | null = cursor.parent;
    if (!parent) {
      return '';
    }
    segments.push(getSegmentToken(parent, cursor));
    cursor = parent;
  }
  if (cursor !== root) return '';
  segments.reverse();
  return segments.join('/');
}

/**
 * Resolves a hierarchy path built by `buildMeshPath` back to an Object3D inside `root`.
 * Returns `null` if the hierarchy changed or the mesh no longer exists.
 */
export function resolveMeshByPath(root: THREE.Object3D, path: string): THREE.Object3D | null {
  if (!path) return root;
  const parts = path.split('/');
  let cursor: THREE.Object3D = root;
  for (const part of parts) {
    const openIdx = part.lastIndexOf('[');
    const closeIdx = part.endsWith(']') ? part.length - 1 : -1;
    if (openIdx <= 0 || closeIdx <= openIdx + 1) {
      return null;
    }
    const expectedName = part.slice(0, openIdx);
    const index = Number.parseInt(part.slice(openIdx + 1, closeIdx), 10);
    if (!Number.isInteger(index) || index < 0) {
      return null;
    }

    const byIndex = cursor.children[index];
    if (byIndex) {
      const candidateName = (byIndex.name || byIndex.type || 'node').replace(/[/[\]]/g, '_');
      if (candidateName === expectedName) {
        cursor = byIndex;
        continue;
      }
    }

    // Fallback: match by sanitized name if sibling ordering changed slightly.
    const byName = cursor.children.find(
      (child) => (child.name || child.type || 'node').replace(/[/[\]]/g, '_') === expectedName
    );
    if (!byName) {
      return null;
    }
    cursor = byName;
  }
  return cursor;
}

const _rootWorldPos = new THREE.Vector3();
const _rootWorldQuat = new THREE.Quaternion();
const _rootWorldScale = new THREE.Vector3();
const _unitScaleVec = new THREE.Vector3(1, 1, 1);
const _rootRigidMatrix = new THREE.Matrix4();

function getRootRigidMatrix(root: THREE.Object3D, out: THREE.Matrix4): THREE.Matrix4 {
  root.updateMatrixWorld(true);
  root.matrixWorld.decompose(_rootWorldPos, _rootWorldQuat, _rootWorldScale);
  return out.compose(_rootWorldPos, _rootWorldQuat, _unitScaleVec);
}

/**
 * Captures each descendant mesh's rest matrix relative to `root`'s rigid pose
 * (position & rotation removed, root `unitScale` PRESERVED so positions are in real meters
 * when 1 scene unit = 1 m).
 */
export function captureRestMatrices(root: THREE.Object3D): Map<string, THREE.Matrix4> {
  const map = new Map<string, THREE.Matrix4>();
  root.updateMatrixWorld(true);
  getRootRigidMatrix(root, _invRoot).invert();

  root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh && !node.userData?.isScaleReference) {
      const path = buildMeshPath(root, node);
      if (path) {
        const rel = new THREE.Matrix4().multiplyMatrices(_invRoot, node.matrixWorld);
        map.set(path, rel);
      }
    }
  });
  return map;
}

/**
 * Single authoritative distance conversion used by MEDIR, telemetry, and Audit Report.
 * When `1 scene unit = 1 meter`, pass `sceneUnitsPerMeter = 1` (default).
 */
export function distanceToMeters(
  a: THREE.Vector3,
  b: THREE.Vector3,
  sceneUnitsPerMeter = 1
): number {
  const safeScale =
    sceneUnitsPerMeter > 0 && Number.isFinite(sceneUnitsPerMeter) ? sceneUnitsPerMeter : 1;
  return a.distanceTo(b) / safeScale;
}

/**
 * Builds a persistent anchor from a raycast hit on `hitObject` within `root`.
 * Stores both mesh-local coordinates (follows rotation, explode, and re-calibration)
 * and fallback rest coordinates in real meters.
 */
export function createMeasurementAnchor(
  root: THREE.Object3D,
  hitObject: THREE.Object3D,
  worldPoint: THREE.Vector3,
  worldNormal: THREE.Vector3 | null,
  sceneUnitsPerMeter: number,
  restMatrices: Map<string, THREE.Matrix4>
): MeasurementAnchor {
  root.updateMatrixWorld(true);
  hitObject.updateMatrixWorld(true);

  const safeScale =
    sceneUnitsPerMeter > 0 && Number.isFinite(sceneUnitsPerMeter) ? sceneUnitsPerMeter : 1;
  const meshPath = buildMeshPath(root, hitObject);

  // Local point in the hit mesh's own coordinate frame (follows rotation, explode & re-scale).
  _invMeshWorld.copy(hitObject.matrixWorld).invert();
  const localPointMesh = worldPoint.clone().applyMatrix4(_invMeshWorld);

  // Local surface normal in the hit mesh's coordinate frame.
  const localNormalMesh = new THREE.Vector3(0, 1, 0);
  if (worldNormal && worldNormal.lengthSq() > 1e-8) {
    _normalMatrix.getNormalMatrix(_invMeshWorld);
    localNormalMesh.copy(worldNormal).applyMatrix3(_normalMatrix);
    if (localNormalMesh.lengthSq() > 1e-8) {
      localNormalMesh.normalize();
    } else {
      localNormalMesh.set(0, 1, 0);
    }
  }

  // Fallback point in model-root rigid space (already includes root unitScale => real meters).
  const restInRoot = restMatrices.get(meshPath);
  const rootPointScene = new THREE.Vector3();
  if (restInRoot) {
    rootPointScene.copy(localPointMesh).applyMatrix4(restInRoot);
  } else {
    getRootRigidMatrix(root, _invRoot).invert();
    rootPointScene.copy(worldPoint).applyMatrix4(_invRoot);
  }

  return {
    meshPath,
    localPointMesh: {
      x: localPointMesh.x,
      y: localPointMesh.y,
      z: localPointMesh.z
    },
    localNormalMesh: {
      x: localNormalMesh.x,
      y: localNormalMesh.y,
      z: localNormalMesh.z
    },
    rootPointMeters: {
      x: rootPointScene.x / safeScale,
      y: rootPointScene.y / safeScale,
      z: rootPointScene.z / safeScale
    }
  };
}

/**
 * Resolves an anchor to world coordinates. Uses mesh-local attachment if the mesh exists,
 * otherwise falls back to `rootPointMeters` transformed by the model root's rigid pose.
 * Optionally offsets the returned position by `normalOffsetMeters` along the surface normal.
 */
export function resolveAnchorWorld(
  root: THREE.Object3D,
  anchor: MeasurementAnchor,
  sceneUnitsPerMeter: number,
  normalOffsetMeters: number,
  outPos: THREE.Vector3,
  outNormal?: THREE.Vector3
): THREE.Vector3 {
  const safeScale =
    sceneUnitsPerMeter > 0 && Number.isFinite(sceneUnitsPerMeter) ? sceneUnitsPerMeter : 1;
  const mesh = anchor.meshPath ? resolveMeshByPath(root, anchor.meshPath) : null;

  if (mesh) {
    outPos.set(anchor.localPointMesh.x, anchor.localPointMesh.y, anchor.localPointMesh.z);
    mesh.localToWorld(outPos);

    _tmpNormal.set(anchor.localNormalMesh.x, anchor.localNormalMesh.y, anchor.localNormalMesh.z);
    _normalMatrix.getNormalMatrix(mesh.matrixWorld);
    _tmpNormal.applyMatrix3(_normalMatrix);
    if (_tmpNormal.lengthSq() > 1e-8) {
      _tmpNormal.normalize();
    } else {
      _tmpNormal.set(0, 1, 0);
    }
  } else {
    getRootRigidMatrix(root, _rootRigidMatrix);
    outPos.set(
      anchor.rootPointMeters.x * safeScale,
      anchor.rootPointMeters.y * safeScale,
      anchor.rootPointMeters.z * safeScale
    );
    outPos.applyMatrix4(_rootRigidMatrix);
    _tmpNormal.set(0, 1, 0);
  }

  if (outNormal) {
    outNormal.copy(_tmpNormal);
  }
  if (normalOffsetMeters !== 0) {
    outPos.addScaledVector(_tmpNormal, normalOffsetMeters * safeScale);
  }
  return outPos;
}

/**
 * Resolves an anchor's rest-state position in the model root's rigid space (real meters
 * when 1 scene unit = 1 m). Used to compute invariant rest distances even while exploded.
 */
export function resolveAnchorRestInRoot(
  restMatrices: Map<string, THREE.Matrix4>,
  anchor: MeasurementAnchor,
  sceneUnitsPerMeter: number,
  outPos: THREE.Vector3
): THREE.Vector3 {
  const safeScale =
    sceneUnitsPerMeter > 0 && Number.isFinite(sceneUnitsPerMeter) ? sceneUnitsPerMeter : 1;
  const restMatrix = anchor.meshPath ? restMatrices.get(anchor.meshPath) : undefined;
  if (restMatrix) {
    _tmpPoint.set(anchor.localPointMesh.x, anchor.localPointMesh.y, anchor.localPointMesh.z);
    return outPos.copy(_tmpPoint).applyMatrix4(restMatrix);
  }
  return outPos.set(
    anchor.rootPointMeters.x * safeScale,
    anchor.rootPointMeters.y * safeScale,
    anchor.rootPointMeters.z * safeScale
  );
}

/**
 * Mutates mesh materials and texture anisotropy in place according to quality profile settings,
 * preserving original values inside WeakMaps so switching HIGH -> LOW -> HIGH is lossless.
 */
export function applyMaterialQualityLod(
  root: THREE.Object3D,
  maxAnisotropy: number,
  useLowLod: boolean,
  materialBackups: WeakMap<THREE.Material, MaterialQualityBackup>,
  textureBackups: WeakMap<THREE.Texture, TextureQualityBackup>,
  extraMaterials?: Iterable<THREE.Material | THREE.Material[]>
): void {
  const visitedMats = new Set<THREE.Material>();

  const processMaterial = (mat: THREE.Material | undefined | null) => {
    if (!mat || visitedMats.has(mat)) return;
    visitedMats.add(mat);

    const std = mat as THREE.MeshStandardMaterial;
    if (!materialBackups.has(mat)) {
      materialBackups.set(mat, {
        envMapIntensity: typeof std.envMapIntensity === 'number' ? std.envMapIntensity : undefined,
        flatShading: typeof std.flatShading === 'boolean' ? std.flatShading : undefined
      });
    }
    const backup = materialBackups.get(mat);

    let needsUpdate = false;
    if (backup && typeof std.envMapIntensity === 'number' && backup.envMapIntensity !== undefined) {
      const targetEnv = useLowLod ? Math.min(backup.envMapIntensity, 0.55) : backup.envMapIntensity;
      if (Math.abs(std.envMapIntensity - targetEnv) > 1e-4) {
        std.envMapIntensity = targetEnv;
      }
    }
    if (backup && typeof std.flatShading === 'boolean' && backup.flatShading !== undefined) {
      const targetFlat = useLowLod ? true : backup.flatShading;
      if (std.flatShading !== targetFlat) {
        std.flatShading = targetFlat;
        needsUpdate = true;
      }
    }

    const record = mat as unknown as Record<string, unknown>;
    for (const key of TEXTURE_KEYS) {
      const tex = record[key] as THREE.Texture | undefined;
      if (tex && tex.isTexture) {
        if (!textureBackups.has(tex)) {
          textureBackups.set(tex, { anisotropy: tex.anisotropy || 1 });
        }
        const targetAniso = useLowLod ? 1 : Math.max(1, maxAnisotropy);
        if (tex.anisotropy !== targetAniso) {
          tex.anisotropy = targetAniso;
          tex.needsUpdate = true;
        }
      }
    }

    if (needsUpdate) {
      mat.needsUpdate = true;
    }
  };

  root.traverse((node) => {
    const withMat = node as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    if (!withMat.material) return;
    if (Array.isArray(withMat.material)) {
      withMat.material.forEach(processMaterial);
    } else {
      processMaterial(withMat.material);
    }
  });

  if (extraMaterials) {
    for (const entry of extraMaterials) {
      if (Array.isArray(entry)) {
        entry.forEach(processMaterial);
      } else {
        processMaterial(entry);
      }
    }
  }
}

/**
 * Helper to avoid unused variable warnings if needed when inspecting relative transforms.
 */
export function getRelativeMatrix(root: THREE.Object3D, target: THREE.Object3D): THREE.Matrix4 {
  root.updateMatrixWorld(true);
  target.updateMatrixWorld(true);
  _invRoot.copy(root.matrixWorld).invert();
  return _relMatrix.multiplyMatrices(_invRoot, target.matrixWorld).clone();
}
