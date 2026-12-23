/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure deep exploded-view vector engine, hierarchy-safe world-to-local solver,
 * floor clamp (y = 0), and CAD guide line renderer.
 */

import * as THREE from 'three';

export type ExplodeMode = 'radial' | 'axial' | 'layers' | 'sequential' | 'groups';
export type AxialAxis = 'x' | 'y' | 'z';
export type ExplodeSpeed = 0.5 | 1 | 2;

export const EXPLODE_MAX_T = 3.0; // 300%
export const EXPLODE_DEFAULT_TARGET_T = 1.5; // 150%
export const EXPLODE_ANIM_BASE_MS = 1500; // 1.5s at 1x speed
export const MAX_UNMERGED_PIECES = 30;

/**
 * Smooth cubic ease-in-out curve for [0, 1].
 */
export function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export interface MeshRestState {
  mesh: THREE.Mesh;
  depth: number;
  restLocalPos: THREE.Vector3;
  restWorldPos: THREE.Vector3;
}

export interface ExplodedPiece {
  id: string;
  name: string;
  index: number;
  members: THREE.Mesh[];
  restStates: MeshRestState[];
  groupKey: string;
  materialKey: string;
  restWorldCenter: THREE.Vector3;
  restWorldBox: THREE.Box3;
  restSizeMeters: THREE.Vector3;
  restRadius: number;
  restDistanceFromCenter: number;
  radialDirection: THREE.Vector3;
}

export interface ExplodedAssembly {
  pieces: ExplodedPiece[];
  allMeshesByDepth: Array<{ pieceId: string; state: MeshRestState }>;
  assemblyBox: THREE.Box3;
  assemblyCenter: THREE.Vector3;
  assemblyRadius: number;
  isNestedHierarchy: boolean;
  isDisabled: boolean;
  disabledReason: string | null;
}

export interface ExplosionOptions {
  mode: ExplodeMode;
  axialAxis: AxialAxis;
  t: number; // 0.0 to 3.0 (0% to 300%)
  keepAboveFloor: boolean;
}

export interface ComputedExplosion {
  worldOffsets: Map<string, THREE.Vector3>;
  separationMeters: Map<string, number>;
  explodedBox: THREE.Box3;
}

/**
 * Friendly readable label cleanup for GLB node names.
 * Falls back to "Pieza 01" / "Part 01" when missing or generic.
 */
function formatReadablePieceName(
  rawName: string | undefined,
  index: number,
  language: 'es' | 'en'
): string {
  const fallback =
    language === 'es'
      ? `Pieza ${String(index + 1).padStart(2, '0')}`
      : `Part ${String(index + 1).padStart(2, '0')}`;

  if (!rawName) return fallback;
  const trimmed = rawName.trim();
  if (!trimmed || /^mesh(_\d+|\.\d+)?$/i.test(trimmed)) return fallback;

  // Clean underscores and Maya/Blender suffixes subtly while keeping original identity readable
  const cleaned = trimmed
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned || fallback;
}

function getMeshMaterialKey(mesh: THREE.Mesh): string {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!mat) return 'default';
  return (mat.name || mat.uuid || 'default').trim();
}

function getNodeDepth(node: THREE.Object3D, stopAt: THREE.Object3D): number {
  let d = 0;
  let cur: THREE.Object3D | null = node;
  while (cur && cur !== stopAt) {
    d += 1;
    cur = cur.parent;
  }
  return d;
}

function computeMeshesWorldBox(meshes: THREE.Mesh[]): THREE.Box3 {
  const box = new THREE.Box3();
  for (const m of meshes) {
    m.updateMatrixWorld(true);
    if (m.geometry) {
      if (!m.geometry.boundingBox) {
        m.geometry.computeBoundingBox();
      }
      if (m.geometry.boundingBox) {
        const mb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
        box.union(mb);
        continue;
      }
    }
    box.expandByObject(m);
  }
  return box;
}

function getMeshWorldCenter(mesh: THREE.Mesh): THREE.Vector3 {
  const box = computeMeshesWorldBox([mesh]);
  if (box.isEmpty()) {
    return mesh.getWorldPosition(new THREE.Vector3());
  }
  return box.getCenter(new THREE.Vector3());
}

/**
 * Computes a deterministic safe fallback direction when a piece lies at the assembly center.
 */
function fallbackDirection(index: number, total: number): THREE.Vector3 {
  if (index === 0) return new THREE.Vector3(0, 1, 0);
  const angle = index * 2.399963229728653; // golden angle
  const spread = Math.min(0.45, 0.15 + (index / Math.max(1, total)) * 0.25);
  return new THREE.Vector3(Math.cos(angle) * spread, 1, Math.sin(angle) * spread).normalize();
}

/**
 * Ensures pieces with nearly identical unit radial directions spread cleanly instead of stacking.
 * Uses deterministic iterative angular repulsion on the unit sphere.
 */
function stabilizeRadialDirections(rawDirs: THREE.Vector3[]): THREE.Vector3[] {
  const n = rawDirs.length;
  const out = rawDirs.map((d, i) => {
    const v = d.clone();
    if (v.lengthSq() < 1e-6) {
      return fallbackDirection(i, n);
    }
    return v.normalize();
  });

  if (n <= 1) return out;

  const minAngle = Math.min(0.72, Math.max(0.36, 1.95 / Math.sqrt(n)));
  const minDot = Math.cos(minAngle);
  const perp = new THREE.Vector3();
  const upRef = new THREE.Vector3(0, 1, 0);
  const sideRef = new THREE.Vector3(1, 0, 0);

  for (let pass = 0; pass < 10; pass++) {
    let adjusted = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dot = out[i].dot(out[j]);
        if (dot > minDot) {
          adjusted = true;
          perp.subVectors(out[j], out[i]);
          if (perp.lengthSq() < 1e-6) {
            const ref = Math.abs(out[i].dot(upRef)) < 0.85 ? upRef : sideRef;
            perp.crossVectors(out[i], ref);
            if (perp.lengthSq() < 1e-6) {
              const ang = (j + pass * 0.37) * 2.399963229728653;
              perp.set(Math.cos(ang), 0.25, Math.sin(ang));
            }
          }
          perp.normalize();
          const strength = Math.min(0.28, (dot - minDot) * 0.85 + 0.06);
          out[i].addScaledVector(perp, -strength).normalize();
          out[j].addScaledVector(perp, strength).normalize();
        }
      }
    }
    if (!adjusted) break;
  }
  return out;
}

interface RawPieceBucket {
  name: string;
  meshes: THREE.Mesh[];
  groupKey: string;
  materialKey: string;
}

/**
 * Extracts exploded pieces from the loaded object WITHOUT cloning any geometry.
 * Handles flat GLBs, nested parent-child mesh GLBs (via world-to-local compensation),
 * and smartly merges micro-meshes when a model has more than ~30 meshes.
 */
export function buildExplodedAssembly(
  rootObject: THREE.Object3D,
  language: 'es' | 'en',
  options?: { forceDisabled?: boolean; disabledReason?: string | null }
): ExplodedAssembly {
  rootObject.updateMatrixWorld(true);

  const allMeshes: THREE.Mesh[] = [];
  rootObject.traverse((node) => {
    if ((node as THREE.Mesh).isMesh && !(node as THREE.Object3D).userData?.isScaleReference) {
      allMeshes.push(node as THREE.Mesh);
    }
  });

  const assemblyBox = computeMeshesWorldBox(allMeshes);
  if (assemblyBox.isEmpty()) {
    assemblyBox.setFromCenterAndSize(new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(1, 1, 1));
  }
  const assemblyCenter = assemblyBox.getCenter(new THREE.Vector3());
  const sphere = assemblyBox.getBoundingSphere(new THREE.Sphere());
  const assemblyRadius = Math.max(sphere.radius, 0.05);

  const meshSet = new Set<THREE.Object3D>(allMeshes);
  let isNestedHierarchy = false;
  for (const mesh of allMeshes) {
    let p = mesh.parent;
    while (p && p !== rootObject) {
      if (meshSet.has(p)) {
        isNestedHierarchy = true;
        break;
      }
      p = p.parent;
    }
    if (isNestedHierarchy) break;
  }

  // Handle explicitly disabled models (e.g. ATM) or single-mesh models
  if (options?.forceDisabled || allMeshes.length < 2) {
    return {
      pieces: [],
      allMeshesByDepth: [],
      assemblyBox,
      assemblyCenter,
      assemblyRadius,
      isNestedHierarchy,
      isDisabled: true,
      disabledReason:
        options?.disabledReason ??
        (language === 'es'
          ? 'Este modelo no tiene piezas separadas'
          : 'This model has no separable parts')
    };
  }

  const buckets: RawPieceBucket[] = [];

  if (allMeshes.length <= MAX_UNMERGED_PIECES) {
    // Keep every real mesh as a distinct single-copy piece
    allMeshes.forEach((mesh, idx) => {
      const parentName =
        mesh.parent && mesh.parent !== rootObject && mesh.parent.name
          ? mesh.parent.name
          : 'root';
      buckets.push({
        name: formatReadablePieceName(mesh.name, idx, language),
        meshes: [mesh],
        groupKey: parentName,
        materialKey: getMeshMaterialKey(mesh)
      });
    });
  } else {
    // Merge micro-meshes deterministically so total pieces stay <= ~24 and super legible
    const meshEntries = allMeshes.map((mesh, idx) => {
      const box = computeMeshesWorldBox([mesh]);
      const size = box.getSize(new THREE.Vector3());
      const volume = Math.max(size.x * size.y * size.z, size.length() * 0.001);
      const center = box.getCenter(new THREE.Vector3());
      return {
        mesh,
        idx,
        center,
        volume,
        matKey: getMeshMaterialKey(mesh),
        parentKey:
          mesh.parent && mesh.parent !== rootObject && mesh.parent.name
            ? mesh.parent.name
            : 'root'
      };
    });

    // Always keep unique-material meshes and the largest 6 structural meshes standalone
    const matCounts = new Map<string, number>();
    meshEntries.forEach((e) => matCounts.set(e.matKey, (matCounts.get(e.matKey) ?? 0) + 1));

    const sortedBySize = [...meshEntries].sort((a, b) => b.volume - a.volume);
    const standaloneSet = new Set<THREE.Mesh>();
    for (const entry of meshEntries) {
      if ((matCounts.get(entry.matKey) ?? 0) <= 2) {
        standaloneSet.add(entry.mesh);
      }
    }
    for (const entry of sortedBySize) {
      if (standaloneSet.size >= 10) break;
      standaloneSet.add(entry.mesh);
    }

    const microEntries = meshEntries.filter((e) => !standaloneSet.has(e.mesh));
    for (const entry of meshEntries) {
      if (standaloneSet.has(entry.mesh)) {
        buckets.push({
          name: formatReadablePieceName(entry.mesh.name, entry.idx, language),
          meshes: [entry.mesh],
          groupKey: entry.parentKey,
          materialKey: entry.matKey
        });
      }
    }

    // Group micro-meshes by parent first so co-planar button strips (e.g. microwave keypad)
    // collapse into 2–4 clean non-overlapping banks instead of 8 crowded octants.
    const byParent = new Map<string, typeof meshEntries>();
    for (const entry of microEntries) {
      const list = byParent.get(entry.parentKey) ?? [];
      list.push(entry);
      byParent.set(entry.parentKey, list);
    }

    const sectorMap = new Map<string, typeof meshEntries>();
    byParent.forEach((entries, parentKey) => {
      if (entries.length <= 2) {
        entries.forEach((e) => {
          buckets.push({
            name: formatReadablePieceName(e.mesh.name, e.idx, language),
            meshes: [e.mesh],
            groupKey: e.parentKey,
            materialKey: e.matKey
          });
        });
        return;
      }

      const minP = new THREE.Vector3(Infinity, Infinity, Infinity);
      const maxP = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      const avg = new THREE.Vector3();
      for (const e of entries) {
        minP.min(e.center);
        maxP.max(e.center);
        avg.add(e.center);
      }
      avg.divideScalar(entries.length);
      const span = maxP.clone().sub(minP);
      const maxSpan = Math.max(span.x, span.y, span.z, 1e-4);

      // Co-planar cluster if one axis accounts for < 18% of spread
      const isCoplanar =
        span.x / maxSpan < 0.18 || span.y / maxSpan < 0.18 || span.z / maxSpan < 0.18;

      if (isCoplanar) {
        const dominantAxis: 'x' | 'y' | 'z' =
          span.x >= span.y && span.x >= span.z ? 'x' : span.y >= span.z ? 'y' : 'z';
        for (const e of entries) {
          const halfCode =
            dominantAxis === 'x'
              ? e.center.x >= avg.x
                ? 'BANK_R'
                : 'BANK_L'
              : dominantAxis === 'y'
                ? e.center.y >= avg.y
                  ? 'BANK_U'
                  : 'BANK_D'
                : e.center.z >= avg.z
                  ? 'BANK_F'
                  : 'BANK_B';
          const key = `${parentKey}|${halfCode}`;
          const list = sectorMap.get(key) ?? [];
          list.push(e);
          sectorMap.set(key, list);
        }
      } else {
        for (const e of entries) {
          const dx = e.center.x >= assemblyCenter.x ? 'R' : 'L';
          const dy = e.center.y >= assemblyCenter.y ? 'U' : 'D';
          const dz = e.center.z >= assemblyCenter.z ? 'F' : 'B';
          const key = `${parentKey}|${dx}${dy}${dz}`;
          const list = sectorMap.get(key) ?? [];
          list.push(e);
          sectorMap.set(key, list);
        }
      }
    });

    const sectorNames: Record<string, { es: string; en: string }> = {
      BANK_L: { es: 'Panel de Controles Izq.', en: 'Left Control Bank' },
      BANK_R: { es: 'Panel de Controles Der.', en: 'Right Control Bank' },
      BANK_U: { es: 'Panel de Controles Sup.', en: 'Upper Control Bank' },
      BANK_D: { es: 'Panel de Controles Inf.', en: 'Lower Control Bank' },
      BANK_F: { es: 'Panel de Controles Frontal', en: 'Front Control Bank' },
      BANK_B: { es: 'Panel de Controles Trasero', en: 'Rear Control Bank' },
      RUF: { es: 'Subconjunto Sup. Der. Frontal', en: 'Upper Right Front Cluster' },
      RUB: { es: 'Subconjunto Sup. Der. Trasero', en: 'Upper Right Rear Cluster' },
      LUF: { es: 'Subconjunto Sup. Izq. Frontal', en: 'Upper Left Front Cluster' },
      LUB: { es: 'Subconjunto Sup. Izq. Trasero', en: 'Upper Left Rear Cluster' },
      RDF: { es: 'Subconjunto Inf. Der. Frontal', en: 'Lower Right Front Cluster' },
      RDB: { es: 'Subconjunto Inf. Der. Trasero', en: 'Lower Right Rear Cluster' },
      LDF: { es: 'Subconjunto Inf. Izq. Frontal', en: 'Lower Left Front Cluster' },
      LDB: { es: 'Subconjunto Inf. Izq. Trasero', en: 'Lower Left Rear Cluster' }
    };

    sectorMap.forEach((entries, key) => {
      const code = key.split('|')[1] || 'RUF';
      const labelObj = sectorNames[code];
      const baseLabel = labelObj
        ? language === 'es'
          ? labelObj.es
          : labelObj.en
        : formatReadablePieceName(entries[0]?.mesh.name, buckets.length, language);
      buckets.push({
        name:
          entries.length > 1
            ? `${baseLabel} (${entries.length})`
            : formatReadablePieceName(entries[0].mesh.name, entries[0].idx, language),
        meshes: entries.map((e) => e.mesh),
        groupKey: code,
        materialKey: entries[0].matKey
      });
    });
  }

  // Assign meaningful groupKey fallback when all pieces share both 1 parent and 1 material
  const distinctParents = new Set(buckets.map((b) => b.groupKey));
  const distinctMats = new Set(buckets.map((b) => b.materialKey));
  const useParentGroups = distinctParents.size > 1;
  const useMaterialGroups = !useParentGroups && distinctMats.size > 1;

  // Build rest metadata per piece
  const rawRadialDirs: THREE.Vector3[] = [];
  const tempPieces = buckets.map((bucket, idx) => {
    const restWorldBox = computeMeshesWorldBox(bucket.meshes);
    const restWorldCenter = restWorldBox.isEmpty()
      ? getMeshWorldCenter(bucket.meshes[0])
      : restWorldBox.getCenter(new THREE.Vector3());
    const restSizeMeters = restWorldBox.isEmpty()
      ? new THREE.Vector3(0.1, 0.1, 0.1)
      : restWorldBox.getSize(new THREE.Vector3());
    const restRadius = Math.max(restSizeMeters.length() * 0.5, 0.02);
    const delta = restWorldCenter.clone().sub(assemblyCenter);
    const distFromCenter = delta.length();

    if (distFromCenter < assemblyRadius * 0.04) {
      rawRadialDirs.push(fallbackDirection(idx, buckets.length));
    } else {
      rawRadialDirs.push(delta.normalize());
    }

    const restStates: MeshRestState[] = bucket.meshes.map((mesh) => ({
      mesh,
      depth: getNodeDepth(mesh, rootObject),
      restLocalPos: mesh.position.clone(),
      restWorldPos: mesh.getWorldPosition(new THREE.Vector3())
    }));

    let finalGroupKey = bucket.groupKey;
    if (useMaterialGroups) {
      finalGroupKey = bucket.materialKey;
    } else if (!useParentGroups) {
      // Spatial sector grouping (e.g., modapar.glb, mallfountain.glb share 1 material & 1 parent)
      const relY = restWorldCenter.y - assemblyBox.min.y;
      const h = Math.max(assemblyBox.max.y - assemblyBox.min.y, 0.001);
      const band = relY / h < 0.33 ? 'base' : relY / h < 0.66 ? 'mid' : 'top';
      const side = restWorldCenter.x >= assemblyCenter.x ? 'R' : 'L';
      finalGroupKey = `${band}_${side}`;
    }

    return {
      id: bucket.meshes.length === 1 ? bucket.meshes[0].uuid : `group_${bucket.meshes[0].uuid}`,
      name: bucket.name,
      index: idx,
      members: bucket.meshes,
      restStates,
      groupKey: finalGroupKey,
      materialKey: bucket.materialKey,
      restWorldCenter,
      restWorldBox,
      restSizeMeters,
      restRadius,
      restDistanceFromCenter: distFromCenter
    };
  });

  const stableDirs = stabilizeRadialDirections(rawRadialDirs);
  const pieces: ExplodedPiece[] = tempPieces.map((p, idx) => ({
    ...p,
    radialDirection: stableDirs[idx]
  }));

  // Sort ALL member meshes strictly shallowest-first for world->local compensation
  const allMeshesByDepth: Array<{ pieceId: string; state: MeshRestState }> = [];
  for (const piece of pieces) {
    for (const state of piece.restStates) {
      allMeshesByDepth.push({ pieceId: piece.id, state });
    }
  }
  allMeshesByDepth.sort((a, b) => a.state.depth - b.state.depth);

  return {
    pieces,
    allMeshesByDepth,
    assemblyBox,
    assemblyCenter,
    assemblyRadius,
    isNestedHierarchy,
    isDisabled: false,
    disabledReason: null
  };
}

/**
 * Pure solver: computes world-space offset for every piece from its REST pose.
 * Non-cumulative! Range t in [0, 3.0] (0%–300%).
 */
export function computeExplosionOffsets(
  assembly: ExplodedAssembly,
  options: ExplosionOptions
): ComputedExplosion {
  const { mode, axialAxis, keepAboveFloor } = options;
  const t = Math.max(0, Math.min(EXPLODE_MAX_T, options.t));
  const R = assembly.assemblyRadius;
  const pieces = assembly.pieces;
  const n = pieces.length;

  const worldOffsets = new Map<string, THREE.Vector3>();
  const separationMeters = new Map<string, number>();

  if (n === 0 || t <= 1e-4) {
    for (const p of pieces) {
      worldOffsets.set(p.id, new THREE.Vector3(0, 0, 0));
      separationMeters.set(p.id, 0);
    }
    return {
      worldOffsets,
      separationMeters,
      explodedBox: assembly.assemblyBox.clone()
    };
  }

  if (mode === 'radial') {
    // Rank by radial distance so inner & outer shells never collapse on each other
    const ranked = [...pieces].sort((a, b) => a.restDistanceFromCenter - b.restDistanceFromCenter);
    const rankMap = new Map<string, number>();
    ranked.forEach((p, idx) => rankMap.set(p.id, idx));

    const radialOffArr: THREE.Vector3[] = pieces.map((p) => {
      const rank = rankMap.get(p.id) ?? 0;
      const rankNorm = n > 1 ? rank / (n - 1) : 0.5;
      // Wider shell spread: k ranges ~0.68 to ~1.58 so concentric pieces & large slabs clear out
      const k = 0.68 + rankNorm * 0.9;
      const dir = p.radialDirection.clone();
      // Gently bias downward vectors into the visible upper hemisphere when floor clamp is active
      if (keepAboveFloor && dir.y < -0.08) {
        dir.y = Math.abs(dir.y) * 0.45;
        if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
        else dir.normalize();
      }
      return dir.multiplyScalar(t * k * R);
    });

    // Deterministic pairwise AABB overlap-clearance solver (smoothly ramped from t=0)
    // Eliminates interlocking on concentric fountains and nested appliance bezels/buttons.
    const overlapRamp = Math.min(1, t / 0.35);
    if (n > 1 && overlapRamp > 1e-4) {
      const pad = Math.min(t, 2.0) * R * 0.065;
      const boxA = new THREE.Box3();
      const boxB = new THREE.Box3();
      const centerA = new THREE.Vector3();
      const centerB = new THREE.Vector3();
      const volumes = pieces.map((p) => {
        const s = p.restSizeMeters;
        return Math.max(s.x * s.y * s.z, 1e-4);
      });
      const horizTol = R * 0.14;

      const resolvePairwise = (upwardOnly: boolean, passes: number) => {
        for (let pass = 0; pass < passes; pass++) {
          let moved = false;
          for (let i = 0; i < n; i++) {
            const pA = pieces[i];
            const offA = radialOffArr[i];
            boxA.copy(pA.restWorldBox).translate(offA);
            boxA.min.x -= pad;
            boxA.min.y -= pad;
            boxA.min.z -= pad;
            boxA.max.x += pad;
            boxA.max.y += pad;
            boxA.max.z += pad;

            for (let j = i + 1; j < n; j++) {
              const pB = pieces[j];
              const offB = radialOffArr[j];
              boxB.copy(pB.restWorldBox).translate(offB);

              const ox = Math.min(boxA.max.x, boxB.max.x) - Math.max(boxA.min.x, boxB.min.x);
              const oy = Math.min(boxA.max.y, boxB.max.y) - Math.max(boxA.min.y, boxB.min.y);
              const oz = Math.min(boxA.max.z, boxB.max.z) - Math.max(boxA.min.z, boxB.min.z);

              if (ox <= 0 || oy <= 0 || oz <= 0) continue;
              moved = true;

              boxA.getCenter(centerA);
              boxB.getCenter(centerB);

              if (upwardOnly) {
                // Lift the piece that originally sits higher (or smaller if tied) strictly +Y
                // so its bottom clears the other piece's top (+ pad) in a single clean step.
                const bIsUpper =
                  Math.abs(pB.restWorldCenter.y - pA.restWorldCenter.y) > 1e-4
                    ? pB.restWorldCenter.y > pA.restWorldCenter.y
                    : volumes[j] < volumes[i] || (volumes[j] === volumes[i] && j > i);
                if (bIsUpper) {
                  const liftB = Math.max(0, boxA.max.y - boxB.min.y);
                  offB.y += liftB * overlapRamp;
                } else {
                  const liftA = Math.max(0, boxB.max.y - boxA.min.y);
                  offA.y += liftA * overlapRamp;
                  boxA.copy(pA.restWorldBox).translate(offA);
                  boxA.min.x -= pad;
                  boxA.min.y -= pad;
                  boxA.min.z -= pad;
                  boxA.max.x += pad;
                  boxA.max.y += pad;
                  boxA.max.z += pad;
                }
                continue;
              }

              // Heavier (larger) piece moves slightly less so base anchors stay composed
              const wA = 1 / Math.sqrt(Math.max(volumes[i], 1e-3));
              const wB = 1 / Math.sqrt(Math.max(volumes[j], 1e-3));
              const sumW = wA + wB;
              const shareA = Math.min(0.75, Math.max(0.25, wA / sumW));
              const shareB = 1 - shareA;

              // Detect concentric vertically stacked slabs/discs/jets
              const horizDist = Math.hypot(
                pB.restWorldCenter.x - pA.restWorldCenter.x,
                pB.restWorldCenter.z - pA.restWorldCenter.z
              );
              const isStacked = horizDist < horizTol;

              let axis: 'x' | 'y' | 'z';
              if (isStacked || (oy <= ox * 1.15 && oy <= oz * 1.15)) {
                axis = 'y';
              } else if (ox <= oz) {
                axis = 'x';
              } else {
                axis = 'z';
              }

              let sign =
                Math.abs(centerB[axis] - centerA[axis]) > 1e-4
                  ? centerB[axis] >= centerA[axis]
                    ? 1
                    : -1
                  : Math.abs(pB.restWorldCenter[axis] - pA.restWorldCenter[axis]) > 1e-4
                    ? pB.restWorldCenter[axis] >= pA.restWorldCenter[axis]
                      ? 1
                      : -1
                    : j > i
                      ? 1
                      : -1;

              const overlapAmt = (axis === 'x' ? ox : axis === 'y' ? oy : oz) * overlapRamp;
              offA[axis] -= sign * overlapAmt * shareA;
              offB[axis] += sign * overlapAmt * shareB;

              // Update boxA immediately for subsequent pairs in this pass
              boxA.copy(pA.restWorldBox).translate(offA);
              boxA.min.x -= pad;
              boxA.min.y -= pad;
              boxA.min.z -= pad;
              boxA.max.x += pad;
              boxA.max.y += pad;
              boxA.max.z += pad;
            }
          }
          if (!moved) break;
        }
      };

      resolvePairwise(false, 20);
      if (keepAboveFloor) {
        for (let i = 0; i < n; i++) {
          const shiftedMinY = pieces[i].restWorldBox.min.y + radialOffArr[i].y;
          if (shiftedMinY < 0) radialOffArr[i].y += -shiftedMinY;
        }
        // Final floor-safe upward-only clearance pass so floor clamping never re-intersects low discs
        resolvePairwise(true, 16);
      }
    }

    for (let i = 0; i < n; i++) {
      worldOffsets.set(pieces[i].id, radialOffArr[i]);
    }
  } else if (mode === 'axial') {
    const axisVec =
      axialAxis === 'x'
        ? new THREE.Vector3(1, 0, 0)
        : axialAxis === 'y'
          ? new THREE.Vector3(0, 1, 0)
          : new THREE.Vector3(0, 0, 1);

    const sorted = [...pieces].sort((a, b) => {
      const diff = a.restWorldCenter[axialAxis] - b.restWorldCenter[axialAxis];
      return Math.abs(diff) > 1e-5 ? diff : a.index - b.index;
    });

    // Guarantee non-overlapping clearance proportional to t along the selected axis
    const gapBase = Math.max(R * 0.24, (R * 1.15) / Math.max(n - 1, 2));
    const cumulativeTargets: number[] = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      const prevHalf = sorted[i - 1].restSizeMeters[axialAxis] * 0.5;
      const currHalf = sorted[i].restSizeMeters[axialAxis] * 0.5;
      const minStep = (prevHalf + currHalf) * 0.35 + gapBase;
      const restDelta = sorted[i].restWorldCenter[axialAxis] - sorted[i - 1].restWorldCenter[axialAxis];
      // Add clearance linearly in t so at t=0 exact rest position, at t=2 clearly spaced
      const extraStep = Math.max(minStep, restDelta * 0.45);
      cumulativeTargets[i] = cumulativeTargets[i - 1] + extraStep * t;
    }

    const avgShift = cumulativeTargets.reduce((sum, v) => sum + v, 0) / n;
    for (let i = 0; i < n; i++) {
      const p = sorted[i];
      const deltaAlongAxis = cumulativeTargets[i] - avgShift;
      worldOffsets.set(p.id, axisVec.clone().multiplyScalar(deltaAlongAxis));
    }
  } else if (mode === 'layers') {
    // Cluster pieces into horizontal Y bands (ideal for apartment slabs, balconies, roof)
    const assemblyH = Math.max(assembly.assemblyBox.max.y - assembly.assemblyBox.min.y, 0.05);
    const bandTol = Math.max(assemblyH * 0.09, 0.02);
    const sortedByY = [...pieces].sort((a, b) => a.restWorldCenter.y - b.restWorldCenter.y);

    const bands: ExplodedPiece[][] = [];
    for (const p of sortedByY) {
      const lastBand = bands[bands.length - 1];
      if (!lastBand) {
        bands.push([p]);
        continue;
      }
      const bandAvgY =
        lastBand.reduce((s, item) => s + item.restWorldCenter.y, 0) / lastBand.length;
      if (Math.abs(p.restWorldCenter.y - bandAvgY) <= bandTol) {
        lastBand.push(p);
      } else {
        bands.push([p]);
      }
    }

    const numBands = bands.length;
    const layerStep = Math.max(assemblyH / Math.max(numBands, 2) * 0.72, R * 0.28);

    bands.forEach((band, bandIdx) => {
      const liftY = bandIdx * layerStep * t;
      band.forEach((p, inBandIdx) => {
        const horiz = new THREE.Vector3(
          p.restWorldCenter.x - assembly.assemblyCenter.x,
          0,
          p.restWorldCenter.z - assembly.assemblyCenter.z
        );
        if (band.length > 1) {
          if (horiz.lengthSq() < 1e-4 * R * R) {
            const ang = (inBandIdx / band.length) * Math.PI * 2;
            horiz.set(Math.cos(ang), 0, Math.sin(ang));
          } else {
            horiz.normalize();
          }
          // Spread co-planar pieces radially inside their floor band
          horiz.multiplyScalar(t * R * 0.42);
        } else {
          horiz.set(0, 0, 0);
        }
        worldOffsets.set(p.id, new THREE.Vector3(horiz.x, liftY, horiz.z));
      });
    });
  } else if (mode === 'sequential') {
    // Staggered release ordered by distance from assembly center (outer shells peel away first)
    const sorted = [...pieces].sort((a, b) => b.restDistanceFromCenter - a.restDistanceFromCenter);
    const tNorm = t / EXPLODE_MAX_T; // 0..1
    const windowSpan = Math.min(0.45, Math.max(0.24, 1.35 / Math.max(n, 2)));

    sorted.forEach((p, idx) => {
      const delay = n > 1 ? (idx / (n - 1)) * (1 - windowSpan) : 0;
      const localProgress = Math.max(0, Math.min(1, (tNorm - delay) / windowSpan));
      // Smooth individual launch; at t=2.0 (~0.667) most pieces have expanded visibly
      const easedLocal = easeInOutCubic(localProgress);
      const k = 1.05 + (1 - idx / Math.max(1, n)) * 0.4;
      const offset = p.radialDirection.clone().multiplyScalar(easedLocal * k * R * (0.9 + 1.1 * tNorm));
      worldOffsets.set(p.id, offset);
    });
  } else {
    // 'groups': pieces in the same group move together as one solid unit
    const groupMap = new Map<string, ExplodedPiece[]>();
    for (const p of pieces) {
      const list = groupMap.get(p.groupKey) ?? [];
      list.push(p);
      groupMap.set(p.groupKey, list);
    }

    const groupKeys = Array.from(groupMap.keys());
    const groupRawDirs: THREE.Vector3[] = groupKeys.map((key, idx) => {
      const members = groupMap.get(key)!;
      const centroid = new THREE.Vector3();
      members.forEach((m) => centroid.add(m.restWorldCenter));
      centroid.divideScalar(members.length);
      const dir = centroid.sub(assembly.assemblyCenter);
      if (dir.lengthSq() < 1e-4 * R * R) {
        return fallbackDirection(idx, groupKeys.length);
      }
      return dir.normalize();
    });

    const stableGroupDirs = stabilizeRadialDirections(groupRawDirs);
    groupKeys.forEach((key, idx) => {
      const members = groupMap.get(key)!;
      const k = 0.85 + (idx % 3) * 0.18;
      const groupOffset = stableGroupDirs[idx].clone().multiplyScalar(t * k * R);
      members.forEach((m) => {
        worldOffsets.set(m.id, groupOffset.clone());
      });
    });
  }

  // Floor protection: clamp no piece below y = 0 (without mutating cached restBox!)
  if (keepAboveFloor) {
    if (mode === 'groups') {
      const groupMinY = new Map<string, number>();
      for (const p of pieces) {
        const off = worldOffsets.get(p.id) ?? new THREE.Vector3();
        const shiftedMinY = p.restWorldBox.min.y + off.y;
        const prev = groupMinY.get(p.groupKey);
        if (prev === undefined || shiftedMinY < prev) {
          groupMinY.set(p.groupKey, shiftedMinY);
        }
      }
      for (const p of pieces) {
        const minY = groupMinY.get(p.groupKey) ?? 0;
        if (minY < 0) {
          const off = worldOffsets.get(p.id);
          if (off) off.y += -minY;
        }
      }
    } else {
      for (const p of pieces) {
        const off = worldOffsets.get(p.id);
        if (!off) continue;
        const shiftedMinY = p.restWorldBox.min.y + off.y;
        if (shiftedMinY < 0) {
          off.y += -shiftedMinY;
        }
      }
    }
  }

  // Compute exploded bounding box & separation distances
  const explodedBox = new THREE.Box3();
  const tempBox = new THREE.Box3();
  for (const p of pieces) {
    const off = worldOffsets.get(p.id) ?? new THREE.Vector3();
    separationMeters.set(p.id, off.length());
    tempBox.copy(p.restWorldBox).translate(off);
    explodedBox.union(tempBox);
  }
  if (explodedBox.isEmpty()) {
    explodedBox.copy(assembly.assemblyBox);
  }

  return { worldOffsets, separationMeters, explodedBox };
}

/**
 * Removes and disposes all CAD guide lines from the guide lines group.
 * Call this unconditionally when switching models, collapsing, or disabling exploded view.
 */
export function clearGuideLinesGroup(linesGroup: THREE.Group | null): void {
  if (!linesGroup) return;
  while (linesGroup.children.length > 0) {
    const child = linesGroup.children[0] as THREE.LineSegments;
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
    linesGroup.remove(child);
  }
}

/**
 * Applies precomputed world-space offsets to the real scene meshes in ascending depth order,
 * converting each world target via parent.worldToLocal so nested GLBs NEVER drag their children.
 */
export function applyExplodedAssembly(
  assembly: ExplodedAssembly,
  rootObject: THREE.Object3D | null,
  options: ExplosionOptions,
  linesGroup: THREE.Group | null,
  showGuideLines: boolean,
  isLowQuality: boolean,
  hiddenPieceIds?: Set<string>
): ComputedExplosion {
  const result = computeExplosionOffsets(assembly, options);
  if (!assembly.pieces.length) {
    clearGuideLinesGroup(linesGroup);
    return result;
  }

  // Step 1: reset every mesh to exact rest local position (non-cumulative)
  for (const item of assembly.allMeshesByDepth) {
    item.state.mesh.position.copy(item.state.restLocalPos);
  }
  if (rootObject) {
    rootObject.updateMatrixWorld(true);
  }

  // Step 2: apply world offsets top-down (shallowest depth first) via parent.worldToLocal
  if (options.t > 1e-4) {
    const targetWorld = new THREE.Vector3();
    for (const item of assembly.allMeshesByDepth) {
      const mesh = item.state.mesh;
      const offset = result.worldOffsets.get(item.pieceId);
      if (!offset || offset.lengthSq() < 1e-10) continue;

      targetWorld.copy(item.state.restWorldPos).add(offset);
      const parent = mesh.parent;
      if (parent) {
        parent.updateWorldMatrix(true, false);
        parent.worldToLocal(targetWorld);
      }
      mesh.position.copy(targetWorld);
      mesh.updateMatrixWorld(false);
    }
  }

  // Update CAD dashed guide lines (rest center -> exploded center). Disabled on LOW quality.
  if (linesGroup) {
    clearGuideLinesGroup(linesGroup);

    if (options.t > 0.02 && showGuideLines && !isLowQuality) {
      const points: THREE.Vector3[] = [];
      const p1 = new THREE.Vector3();
      for (const piece of assembly.pieces) {
        if (hiddenPieceIds?.has(piece.id)) continue;
        const off = result.worldOffsets.get(piece.id);
        if (!off || off.lengthSq() < 1e-6) continue;
        p1.copy(piece.restWorldCenter).add(off);
        points.push(piece.restWorldCenter.clone(), p1.clone());
      }

      if (points.length > 0) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const lineMat = new THREE.LineDashedMaterial({
          color: 0x99eeff,
          dashSize: Math.max(0.04, assembly.assemblyRadius * 0.06),
          gapSize: Math.max(0.025, assembly.assemblyRadius * 0.04),
          transparent: true,
          opacity: 0.72
        });
        const lines = new THREE.LineSegments(lineGeo, lineMat);
        lines.computeLineDistances();
        lines.userData.isScaleReference = true;
        linesGroup.add(lines);
      }
    }
  }

  return result;
}
