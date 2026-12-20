/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Single-source-of-truth metric scale resolution (1 scene unit = 1 meter),
 * localStorage calibration overrides, OBJ/STL source unit factors, and
 * procedural 1.75 m human reference silhouette.
 */

import * as THREE from 'three';
import type { ScaleReferenceMeta } from '../models/registry';

export type SourceUnitId = 'm' | 'cm' | 'mm' | 'in';

export const SOURCE_UNIT_FACTORS: Record<SourceUnitId, number> = {
  m: 1,
  cm: 0.01,
  mm: 0.001,
  in: 0.0254
};

export interface CalibrationPreset {
  id: 'door' | 'ceiling' | 'floor_to_floor' | 'human' | 'custom';
  labelEs: string;
  labelEn: string;
  meters: number | null;
}

export const CALIBRATION_PRESETS: CalibrationPreset[] = [
  {
    id: 'door',
    labelEs: 'Puerta interior',
    labelEn: 'Interior door',
    meters: 2.03
  },
  {
    id: 'ceiling',
    labelEs: 'Altura libre de techo',
    labelEn: 'Ceiling clear height',
    meters: 2.44
  },
  {
    id: 'floor_to_floor',
    labelEs: 'Piso a piso',
    labelEn: 'Floor to floor',
    meters: 2.75
  },
  {
    id: 'human',
    labelEs: 'Figura humana',
    labelEn: 'Human figure',
    meters: 1.75
  },
  {
    id: 'custom',
    labelEs: 'Valor propio',
    labelEn: 'Custom value',
    meters: null
  }
];

export interface CalibrationOverride {
  unitScale: number;
  referenceLabelEs: string;
  referenceLabelEn: string;
  referenceMeters: number;
  calibratedAt: string;
}

export const CALIBRATION_STORAGE_KEY = 'sgx_scale_calibrations_v1';

export function loadCalibrationOverrides(): Record<string, CalibrationOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CalibrationOverride>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, CalibrationOverride> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (
        val &&
        typeof val.unitScale === 'number' &&
        Number.isFinite(val.unitScale) &&
        val.unitScale > 0 &&
        typeof val.referenceMeters === 'number' &&
        Number.isFinite(val.referenceMeters) &&
        val.referenceMeters > 0
      ) {
        clean[key] = val;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveCalibrationOverride(
  modelKey: string,
  override: CalibrationOverride
): Record<string, CalibrationOverride> {
  const current = loadCalibrationOverrides();
  const next = {
    ...current,
    [modelKey]: override
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }
  return next;
}

export function removeCalibrationOverride(
  modelKey: string
): Record<string, CalibrationOverride> {
  const current = loadCalibrationOverrides();
  if (!(modelKey in current)) return current;
  const next = { ...current };
  delete next[modelKey];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }
  return next;
}

/**
 * Extracts the relevant raw dimension from an oriented Box3 size vector:
 * - 'alto'  => vertical Y axis
 * - 'largo' => largest horizontal footprint axis (max(X, Z)), falling back to max(X, Y, Z)
 */
export function getAxisDimension(size: THREE.Vector3, axis: 'alto' | 'largo'): number {
  if (axis === 'alto') {
    return size.y > 0 && Number.isFinite(size.y) ? size.y : Math.max(size.x, size.y, size.z);
  }
  const horizMax = Math.max(size.x, size.z);
  return horizMax > 0 && Number.isFinite(horizMax) ? horizMax : Math.max(size.x, size.y, size.z);
}

/**
 * Resolves the single authoritative `unitScale` factor (applied ONCE on the model root
 * so 1 scene unit = 1 real meter).
 */
export function resolveModelUnitScale(options: {
  rawOrientedSize: THREE.Vector3;
  referencia: ScaleReferenceMeta | null | undefined;
  registryUnitScale?: number;
  calibrationOverride?: CalibrationOverride | null;
  isUploaded: boolean;
  fileExt?: string;
  uploadSourceUnit?: SourceUnitId;
}): number {
  const {
    rawOrientedSize,
    referencia,
    registryUnitScale,
    calibrationOverride,
    isUploaded,
    fileExt,
    uploadSourceUnit = 'm'
  } = options;

  // User-calibrated override takes highest precedence for the active model key
  if (
    calibrationOverride &&
    Number.isFinite(calibrationOverride.unitScale) &&
    calibrationOverride.unitScale > 0
  ) {
    return calibrationOverride.unitScale;
  }

  // Uploaded files
  if (isUploaded) {
    const ext = (fileExt || '').toLowerCase();
    if (ext === 'obj' || ext === 'stl') {
      return SOURCE_UNIT_FACTORS[uploadSourceUnit] ?? 1;
    }
    // glTF / GLB specification mandates meters
    return 1;
  }

  // Built-in registry models
  if (referencia) {
    if (referencia.tipoMedida === 'interna') {
      return typeof registryUnitScale === 'number' &&
        Number.isFinite(registryUnitScale) &&
        registryUnitScale > 0
        ? registryUnitScale
        : 1;
    }
    if (
      referencia.tipoMedida === 'box3' &&
      typeof referencia.valorM === 'number' &&
      Number.isFinite(referencia.valorM) &&
      referencia.valorM > 0
    ) {
      const rawDim = getAxisDimension(rawOrientedSize, referencia.eje);
      if (rawDim > 0 && Number.isFinite(rawDim)) {
        return referencia.valorM / rawDim;
      }
    }
  }

  return typeof registryUnitScale === 'number' &&
    Number.isFinite(registryUnitScale) &&
    registryUnitScale > 0
    ? registryUnitScale
    : 1;
}

export interface ResolvedScaleDisplay {
  label: string;
  valorM: number | null;
  tipo: 'real' | 'diseño' | null;
  tipoLabelEs: string;
  tipoLabelEn: string;
  badgeTextEs: string;
  badgeTextEn: string;
  reportTextEs: string;
  reportTextEn: string;
  isCalibratedOverride: boolean;
}

export function formatScaleDisplay(options: {
  referencia: ScaleReferenceMeta | null | undefined;
  calibrationOverride?: CalibrationOverride | null;
  isUploaded: boolean;
  fileExt?: string;
  uploadSourceUnit?: SourceUnitId;
}): ResolvedScaleDisplay {
  const {
    referencia,
    calibrationOverride,
    isUploaded,
    fileExt,
    uploadSourceUnit = 'm'
  } = options;

  if (calibrationOverride) {
    const valStr = calibrationOverride.referenceMeters.toFixed(2);
    return {
      label: `${calibrationOverride.referenceLabelEs} (${valStr} m)`,
      valorM: calibrationOverride.referenceMeters,
      tipo: 'real',
      tipoLabelEs: 'real · calibrada',
      tipoLabelEn: 'real · calibrated',
      badgeTextEs: `Escala: ${calibrationOverride.referenceLabelEs} = ${valStr} m (real)`,
      badgeTextEn: `Scale: ${calibrationOverride.referenceLabelEn} = ${valStr} m (real)`,
      reportTextEs: `${calibrationOverride.referenceLabelEs} = ${valStr} m (calibración manual)`,
      reportTextEn: `${calibrationOverride.referenceLabelEn} = ${valStr} m (manual calibration)`,
      isCalibratedOverride: true
    };
  }

  if (isUploaded) {
    const ext = (fileExt || '').toLowerCase();
    if (ext === 'obj' || ext === 'stl') {
      const unitNamesEs: Record<SourceUnitId, string> = {
        m: 'metros',
        cm: 'centímetros',
        mm: 'milímetros',
        in: 'pulgadas'
      };
      const unitNamesEn: Record<SourceUnitId, string> = {
        m: 'meters',
        cm: 'centimeters',
        mm: 'millimeters',
        in: 'inches'
      };
      const factor = SOURCE_UNIT_FACTORS[uploadSourceUnit];
      return {
        label: `Unidad declarada (${unitNamesEs[uploadSourceUnit]})`,
        valorM: factor,
        tipo: null,
        tipoLabelEs: 'sin verificar',
        tipoLabelEn: 'unverified',
        badgeTextEs: `Escala: Unidad ${uploadSourceUnit} (1 u = ${factor} m, sin verificar)`,
        badgeTextEn: `Scale: Unit ${uploadSourceUnit} (1 u = ${factor} m, unverified)`,
        reportTextEs: `Unidad de origen ${unitNamesEs[uploadSourceUnit]} (${uploadSourceUnit}) — sin verificar`,
        reportTextEn: `Source unit ${unitNamesEn[uploadSourceUnit]} (${uploadSourceUnit}) — unverified`,
        isCalibratedOverride: false
      };
    }
    return {
      label: 'Estándar glTF/GLB (1 u = 1 m)',
      valorM: 1,
      tipo: 'real',
      tipoLabelEs: 'real',
      tipoLabelEn: 'real',
      badgeTextEs: 'Escala: Estándar glTF/GLB = 1.00 m (real)',
      badgeTextEn: 'Scale: glTF/GLB spec = 1.00 m (real)',
      reportTextEs: 'Estándar glTF/GLB (metros)',
      reportTextEn: 'glTF/GLB specification (meters)',
      isCalibratedOverride: false
    };
  }

  if (!referencia || referencia.valorM === null || referencia.valorM === undefined) {
    return {
      label: 'Escala sin verificar',
      valorM: null,
      tipo: null,
      tipoLabelEs: 'sin verificar',
      tipoLabelEn: 'unverified',
      badgeTextEs: 'Escala sin verificar',
      badgeTextEn: 'Scale unverified',
      reportTextEs: 'Sin referencia verificada',
      reportTextEn: 'No verified reference',
      isCalibratedOverride: false
    };
  }

  const labelEs = referencia.etiqueta;
  const labelEn = referencia.etiquetaEn ?? referencia.etiqueta;
  const valStr = referencia.valorM.toFixed(2);
  const tipoEs =
    referencia.tipo === 'real'
      ? 'real'
      : referencia.tipo === 'diseño'
        ? 'diseño'
        : 'sin verificar';
  const tipoEn =
    referencia.tipo === 'real'
      ? 'real'
      : referencia.tipo === 'diseño'
        ? 'design'
        : 'unverified';

  return {
    label: labelEs,
    valorM: referencia.valorM,
    tipo: referencia.tipo,
    tipoLabelEs: tipoEs,
    tipoLabelEn: tipoEn,
    badgeTextEs: `Escala: ${labelEs} = ${valStr} m (${tipoEs})`,
    badgeTextEn: `Scale: ${labelEn} = ${valStr} m (${tipoEn})`,
    reportTextEs: `${labelEs} = ${valStr} m (${tipoEs})`,
    reportTextEn: `${labelEn} = ${valStr} m (${tipoEn})`,
    isCalibratedOverride: false
  };
}

export function formatRegistrySnippet(modelId: string, unitScale: number): string {
  const safe = Number.isFinite(unitScale) && unitScale > 0 ? unitScale : 1;
  return `${modelId}: { ..., unitScale: ${safe.toFixed(6)} }`;
}

/**
 * Builds a composite procedural human silhouette of EXACTLY 1.75 m height,
 * standing flush on y = 0. Excluded from Box3 calculations and raycasting.
 */
export function buildHumanScaleSilhouette(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'humanScaleReference_1_75m';
  root.userData.isScaleReference = true;

  const body = new THREE.Group();
  body.name = 'humanSilhouetteBody';
  body.userData.isScaleReference = true;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x99eeff,
    emissive: 0x164e63,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    metalness: 0.12,
    transparent: true,
    opacity: 0.46,
    depthWrite: false
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf57e00,
    emissive: 0xf57e00,
    emissiveIntensity: 0.25,
    roughness: 0.4,
    metalness: 0.2,
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  });

  const noopRaycast = () => {};
  const addPart = (mesh: THREE.Mesh) => {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.raycast = noopRaycast;
    mesh.userData.isScaleReference = true;
    body.add(mesh);
  };

  // Approximate real anatomical proportions summing to ~1.75 m before exact normalization
  // Feet (y: 0.00 -> 0.08)
  const footGeo = new THREE.BoxGeometry(0.09, 0.075, 0.22);
  const leftFoot = new THREE.Mesh(footGeo, bodyMat);
  leftFoot.position.set(-0.095, 0.0375, 0.04);
  const rightFoot = new THREE.Mesh(footGeo, bodyMat);
  rightFoot.position.set(0.095, 0.0375, 0.04);
  addPart(leftFoot);
  addPart(rightFoot);

  // Lower legs / calves (y: 0.07 -> 0.47)
  const calfGeo = new THREE.CylinderGeometry(0.056, 0.042, 0.40, 12);
  const leftCalf = new THREE.Mesh(calfGeo, bodyMat);
  leftCalf.position.set(-0.095, 0.27, 0);
  const rightCalf = new THREE.Mesh(calfGeo, bodyMat);
  rightCalf.position.set(0.095, 0.27, 0);
  addPart(leftCalf);
  addPart(rightCalf);

  // Upper legs / thighs (y: 0.46 -> 0.89)
  const thighGeo = new THREE.CylinderGeometry(0.078, 0.058, 0.43, 12);
  const leftThigh = new THREE.Mesh(thighGeo, bodyMat);
  leftThigh.position.set(-0.095, 0.675, 0);
  const rightThigh = new THREE.Mesh(thighGeo, bodyMat);
  rightThigh.position.set(0.095, 0.675, 0);
  addPart(leftThigh);
  addPart(rightThigh);

  // Pelvis / hips (y: 0.85 -> 1.00)
  const pelvisGeo = new THREE.CylinderGeometry(0.145, 0.165, 0.16, 14);
  pelvisGeo.scale(1.12, 1, 0.68);
  const pelvis = new THREE.Mesh(pelvisGeo, bodyMat);
  pelvis.position.set(0, 0.925, 0);
  addPart(pelvis);

  // Torso (y: 0.99 -> 1.41)
  const torsoGeo = new THREE.CylinderGeometry(0.195, 0.142, 0.43, 14);
  torsoGeo.scale(1.06, 1, 0.60);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 1.205, 0);
  addPart(torso);

  // Shoulders bar (y: 1.38)
  const shoulderGeo = new THREE.CapsuleGeometry(0.062, 0.34, 6, 12);
  shoulderGeo.rotateZ(Math.PI / 2);
  const shoulders = new THREE.Mesh(shoulderGeo, bodyMat);
  shoulders.position.set(0, 1.39, 0);
  addPart(shoulders);

  // Arms (left & right upper + forearm + hand)
  const upperArmGeo = new THREE.CylinderGeometry(0.048, 0.040, 0.30, 10);
  const forearmGeo = new THREE.CylinderGeometry(0.039, 0.030, 0.28, 10);
  const handGeo = new THREE.SphereGeometry(0.036, 10, 10);
  handGeo.scale(0.85, 1.25, 0.6);
  for (const side of [-1, 1]) {
    const uArm = new THREE.Mesh(upperArmGeo, bodyMat);
    uArm.position.set(side * 0.245, 1.22, 0);
    uArm.rotation.z = side * 0.09;
    addPart(uArm);

    const fArm = new THREE.Mesh(forearmGeo, bodyMat);
    fArm.position.set(side * 0.268, 0.94, 0.02);
    fArm.rotation.z = side * 0.04;
    fArm.rotation.x = -0.10;
    addPart(fArm);

    const hand = new THREE.Mesh(handGeo, bodyMat);
    hand.position.set(side * 0.274, 0.77, 0.038);
    addPart(hand);
  }

  // Neck (y: 1.43 -> 1.52)
  const neckGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.10, 12);
  const neck = new THREE.Mesh(neckGeo, bodyMat);
  neck.position.set(0, 1.48, 0);
  addPart(neck);

  // Head (y: 1.52 -> 1.75)
  const headGeo = new THREE.SphereGeometry(0.112, 16, 14);
  headGeo.scale(0.86, 1.06, 0.94);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.635, 0.008);
  addPart(head);

  // Normalize EXACTLY to 1.750 m tall standing flush on y = 0
  body.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(body);
  const rawH = rawBox.max.y - rawBox.min.y;
  if (rawH > 0 && Number.isFinite(rawH)) {
    const s = 1.75 / rawH;
    body.scale.setScalar(s);
    body.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(body);
    body.position.y -= scaledBox.min.y;
  }
  root.add(body);

  // Ground footprint ring at y = 0.002 (subtle reference halo)
  const ringGeo = new THREE.RingGeometry(0.24, 0.27, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, accentMat);
  ring.position.y = 0.002;
  ring.raycast = noopRaycast;
  ring.castShadow = false;
  ring.receiveShadow = false;
  ring.userData.isScaleReference = true;
  root.add(ring);

  // Top height tick & readable label sprite ("1.75 m")
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(14, 27, 36, 0.92)';
    ctx.fillRect(4, 4, 248, 60);
    ctx.strokeStyle = '#F57E00';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 60);
    ctx.fillStyle = '#99EEFF';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1.75 m', 128, 35);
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
  sprite.scale.set(0.46, 0.122, 1);
  sprite.position.set(0, 1.90, 0);
  sprite.renderOrder = 3;
  sprite.raycast = noopRaycast;
  sprite.userData.isScaleReference = true;
  root.add(sprite);

  return root;
}

/**
 * Places the 1.75 m human silhouette beside the active model footprint at y = 0.
 */
export function positionHumanSilhouette(
  silhouette: THREE.Group | null,
  modelRestBox: THREE.Box3 | null
): void {
  if (!silhouette) return;
  if (!modelRestBox || modelRestBox.isEmpty()) {
    silhouette.position.set(1.2, 0, 0);
    return;
  }
  const size = modelRestBox.getSize(new THREE.Vector3());
  const footprint = Math.max(size.x, size.z, 0.15);
  const gap = Math.max(0.22, Math.min(footprint * 0.22, 0.9));
  const xPos = modelRestBox.max.x + gap + 0.30;
  const zCenter = (modelRestBox.min.z + modelRestBox.max.z) * 0.5;
  silhouette.position.set(xPos, 0, zCenter);
}

/**
 * Disposes all geometries, materials, and textures in the human reference silhouette.
 */
export function disposeHumanSilhouette(silhouette: THREE.Group | null): void {
  if (!silhouette) return;
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  silhouette.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.geometry && !disposedGeos.has(m.geometry)) {
        m.geometry.dispose();
        disposedGeos.add(m.geometry);
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (mat && !disposedMats.has(mat)) {
          mat.dispose();
          disposedMats.add(mat);
        }
      }
    } else if ((child as THREE.Sprite).isSprite) {
      const sp = child as THREE.Sprite;
      sp.material.map?.dispose();
      sp.material.dispose();
    }
  });
}
