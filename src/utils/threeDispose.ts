/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Deep GPU resource disposal utilities for Three.js meshes, lines, sprites, materials, and textures.
 */

import * as THREE from 'three';

export const ALL_MATERIAL_TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'displacementMap',
  'alphaMap',
  'lightMap',
  'envMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'specularColorMap',
  'specularIntensityMap',
  'transmissionMap',
  'thicknessMap',
  'iridescenceMap',
  'iridescenceThicknessMap',
  'anisotropyMap',
  'gradientMap',
  'matcap'
] as const;

export interface DisposeTrackingSets {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
}

const createTrackingSets = (): DisposeTrackingSets => ({
  geometries: new Set<THREE.BufferGeometry>(),
  materials: new Set<THREE.Material>(),
  textures: new Set<THREE.Texture>()
});

const disposeTextureSafe = (
  tex: THREE.Texture,
  disposedTextures: Set<THREE.Texture>
): void => {
  if (disposedTextures.has(tex)) return;
  disposedTextures.add(tex);
  tex.dispose();

  const img = tex.image as { close?: () => void } | null | undefined;
  if (
    img &&
    typeof ImageBitmap !== 'undefined' &&
    img instanceof ImageBitmap &&
    typeof img.close === 'function'
  ) {
    try {
      img.close();
    } catch {
      // Ignore already-closed ImageBitmap
    }
  }
};

export const disposeMaterialTree = (
  matOrArr: THREE.Material | THREE.Material[] | null | undefined,
  tracking: DisposeTrackingSets = createTrackingSets()
): void => {
  if (!matOrArr) return;
  const materials = Array.isArray(matOrArr) ? matOrArr : [matOrArr];

  for (const mat of materials) {
    if (!mat || tracking.materials.has(mat)) continue;
    tracking.materials.add(mat);

    const record = mat as unknown as Record<string, unknown>;
    for (const slot of ALL_MATERIAL_TEXTURE_SLOTS) {
      const candidate = record[slot];
      if (candidate && typeof candidate === 'object' && (candidate as THREE.Texture).isTexture) {
        disposeTextureSafe(candidate as THREE.Texture, tracking.textures);
      }
    }

    const shaderUniforms = (mat as unknown as { uniforms?: Record<string, { value?: unknown }> })
      .uniforms;
    if (shaderUniforms && typeof shaderUniforms === 'object') {
      for (const uniform of Object.values(shaderUniforms)) {
        const val = uniform?.value;
        if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
          disposeTextureSafe(val as THREE.Texture, tracking.textures);
        }
      }
    }

    mat.dispose();
  }
};

export const disposeObject3D = (
  root: THREE.Object3D | null | undefined,
  extraMaterials?: Iterable<THREE.Material | THREE.Material[]>,
  tracking: DisposeTrackingSets = createTrackingSets()
): DisposeTrackingSets => {
  if (root) {
    root.traverse((child) => {
      const withGeo = child as THREE.Object3D & { geometry?: THREE.BufferGeometry };
      if (withGeo.geometry && !tracking.geometries.has(withGeo.geometry)) {
        tracking.geometries.add(withGeo.geometry);
        withGeo.geometry.dispose();
      }

      const withMat = child as THREE.Object3D & {
        material?: THREE.Material | THREE.Material[];
      };
      if (withMat.material) {
        disposeMaterialTree(withMat.material, tracking);
      }
    });
  }

  if (extraMaterials) {
    for (const extra of extraMaterials) {
      disposeMaterialTree(extra, tracking);
    }
  }

  return tracking;
};

export const disposeGroupChildren = (
  group: THREE.Group | THREE.Scene | null | undefined,
  extraMaterials?: Iterable<THREE.Material | THREE.Material[]>
): DisposeTrackingSets => {
  const tracking = createTrackingSets();
  if (!group) {
    if (extraMaterials) {
      for (const extra of extraMaterials) {
        disposeMaterialTree(extra, tracking);
      }
    }
    return tracking;
  }

  while (group.children.length > 0) {
    const child = group.children[0];
    disposeObject3D(child, undefined, tracking);
    group.remove(child);
  }

  if (extraMaterials) {
    for (const extra of extraMaterials) {
      disposeMaterialTree(extra, tracking);
    }
  }

  return tracking;
};
