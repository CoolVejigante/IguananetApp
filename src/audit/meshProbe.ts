/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Real-Time Three.js Mesh, Material, UV & Watertight/Manifold Probe
 * Computes authentic geometric and shader topology stats directly from loaded assets.
 */

import * as THREE from 'three';

export type ManifoldStatus =
  | 'watertight'
  | 'open_edges'
  | 'non_manifold'
  | 'too_dense_skipped'
  | 'unknown';

export interface AssetTopologyProbe {
  meshCount: number;
  materialCount: number;
  hasTextures: boolean;
  hasUvMaps: boolean;
  uv2MeshCount: number;
  hasNormals: boolean;
  hasTransparency: boolean;
  nonIndexedMeshCount: number;
  manifoldStatus: ManifoldStatus;
  openEdgesCount: number;
  nonManifoldEdgesCount: number;
}

export const EMPTY_TOPOLOGY_PROBE: AssetTopologyProbe = {
  meshCount: 0,
  materialCount: 0,
  hasTextures: false,
  hasUvMaps: false,
  uv2MeshCount: 0,
  hasNormals: false,
  hasTransparency: false,
  nonIndexedMeshCount: 0,
  manifoldStatus: 'unknown',
  openEdgesCount: 0,
  nonManifoldEdgesCount: 0
};

const MAX_TRIANGLES_FOR_EDGE_SCAN = 90_000;

const MATERIAL_TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
  'specularColorMap',
  'clearcoatMap'
] as const;

function quantizeCoord(v: number): string {
  return `${Math.round(v * 10000)}`;
}

function analyzeGeometryManifold(geometry: THREE.BufferGeometry): {
  status: ManifoldStatus;
  openEdges: number;
  nonManifoldEdges: number;
} {
  const posAttr = geometry.attributes.position;
  if (!posAttr || posAttr.count < 3) {
    return { status: 'unknown', openEdges: 0, nonManifoldEdges: 0 };
  }

  const indexAttr = geometry.index;
  const triCount = indexAttr
    ? Math.floor(indexAttr.count / 3)
    : Math.floor(posAttr.count / 3);

  if (triCount <= 0) {
    return { status: 'unknown', openEdges: 0, nonManifoldEdges: 0 };
  }

  if (triCount > MAX_TRIANGLES_FOR_EDGE_SCAN) {
    return { status: 'too_dense_skipped', openEdges: 0, nonManifoldEdges: 0 };
  }

  // Weld coincident spatial vertices (ignoring UV/normal split seams) into canonical IDs
  const vertexIds = new Int32Array(posAttr.count);
  const spatialMap = new Map<string, number>();
  let nextId = 0;

  for (let i = 0; i < posAttr.count; i++) {
    const key = `${quantizeCoord(posAttr.getX(i))}|${quantizeCoord(posAttr.getY(i))}|${quantizeCoord(posAttr.getZ(i))}`;
    let id = spatialMap.get(key);
    if (id === undefined) {
      id = nextId++;
      spatialMap.set(key, id);
    }
    vertexIds[i] = id;
  }

  const edgeCounts = new Map<string, number>();

  const recordEdge = (a: number, b: number) => {
    if (a === b) return;
    const min = a < b ? a : b;
    const max = a < b ? b : a;
    const key = `${min}:${max}`;
    edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
  };

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

    const v0 = vertexIds[i0];
    const v1 = vertexIds[i1];
    const v2 = vertexIds[i2];

    recordEdge(v0, v1);
    recordEdge(v1, v2);
    recordEdge(v2, v0);
  }

  let openEdges = 0;
  let nonManifoldEdges = 0;

  for (const count of edgeCounts.values()) {
    if (count === 1) {
      openEdges++;
    } else if (count > 2) {
      nonManifoldEdges++;
    }
  }

  if (nonManifoldEdges > 0) {
    return { status: 'non_manifold', openEdges, nonManifoldEdges };
  }
  if (openEdges > 0) {
    return { status: 'open_edges', openEdges, nonManifoldEdges: 0 };
  }
  return { status: 'watertight', openEdges: 0, nonManifoldEdges: 0 };
}

export function probeObjectTopology(
  object: THREE.Object3D,
  originalMaterialsMap?: Map<THREE.Mesh, THREE.Material | THREE.Material[]>
): AssetTopologyProbe {
  let meshCount = 0;
  const uniqueMaterials = new Set<THREE.Material>();
  let hasTextures = false;
  let hasUvMaps = false;
  let uv2MeshCount = 0;
  let hasNormals = false;
  let hasTransparency = false;
  let nonIndexedMeshCount = 0;

  let totalOpenEdges = 0;
  let totalNonManifoldEdges = 0;
  let anyTooDense = false;
  let analyzedMeshes = 0;

  object.traverse((node) => {
    if (!(node as THREE.Mesh).isMesh) return;
    const mesh = node as THREE.Mesh;
    meshCount++;

    const rawMaterial = originalMaterialsMap?.get(mesh) ?? mesh.material;
    const mats = Array.isArray(rawMaterial) ? rawMaterial : rawMaterial ? [rawMaterial] : [];

    for (const mat of mats) {
      uniqueMaterials.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const slot of MATERIAL_TEXTURE_SLOTS) {
        if (record[slot]) {
          hasTextures = true;
          break;
        }
      }
      if (
        mat.transparent ||
        mat.alphaTest > 0 ||
        (typeof record.transmission === 'number' && record.transmission > 0)
      ) {
        hasTransparency = true;
      }
    }

    if (mesh.geometry) {
      const attrs = mesh.geometry.attributes;
      if (attrs.uv) hasUvMaps = true;
      if (attrs.uv1 || attrs.uv2) uv2MeshCount++;
      if (attrs.normal) hasNormals = true;
      if (!mesh.geometry.index) nonIndexedMeshCount++;

      const res = analyzeGeometryManifold(mesh.geometry);
      if (res.status === 'too_dense_skipped') {
        anyTooDense = true;
      } else if (res.status !== 'unknown') {
        analyzedMeshes++;
        totalOpenEdges += res.openEdges;
        totalNonManifoldEdges += res.nonManifoldEdges;
      }
    }
  });

  let manifoldStatus: ManifoldStatus = 'unknown';
  if (totalNonManifoldEdges > 0) {
    manifoldStatus = 'non_manifold';
  } else if (totalOpenEdges > 0) {
    manifoldStatus = 'open_edges';
  } else if (anyTooDense && analyzedMeshes === 0) {
    manifoldStatus = 'too_dense_skipped';
  } else if (analyzedMeshes > 0) {
    manifoldStatus = 'watertight';
  }

  return {
    meshCount,
    materialCount: uniqueMaterials.size,
    hasTextures,
    hasUvMaps,
    uv2MeshCount,
    hasNormals,
    hasTransparency,
    nonIndexedMeshCount,
    manifoldStatus,
    openEdgesCount: totalOpenEdges,
    nonManifoldEdgesCount: totalNonManifoldEdges
  };
}
