/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Real-meter scale resolution (1 scene unit = 1 meter), OBJ/STL source unit factors,
 * and movable multi-part procedural comparison props: Human (1.75 m) & Average Skyscraper (150 m).
 */

import * as THREE from 'three';
import type { ScaleReferenceMeta } from '../models/registry';
import {
  type UnitSystem,
  HUMAN_HEIGHT_METERS,
  SKYSCRAPER_HEIGHT_METERS,
  formatHumanHeightBadge,
  formatSkyscraperHeightBadge
} from './units';

export type SourceUnitId = 'm' | 'cm' | 'mm' | 'in';
export type ComparisonPropId = 'human' | 'skyscraper';

export const SOURCE_UNIT_FACTORS: Record<SourceUnitId, number> = {
  m: 1,
  cm: 0.01,
  mm: 0.001,
  in: 0.0254
};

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
  isUploaded: boolean;
  fileExt?: string;
  uploadSourceUnit?: SourceUnitId;
}): number {
  const {
    rawOrientedSize,
    referencia,
    registryUnitScale,
    isUploaded,
    fileExt,
    uploadSourceUnit = 'm'
  } = options;

  if (isUploaded) {
    const ext = (fileExt || '').toLowerCase();
    if (ext === 'obj' || ext === 'stl') {
      return SOURCE_UNIT_FACTORS[uploadSourceUnit] ?? 1;
    }
    return 1;
  }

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

function drawLabelCanvas(canvas: HTMLCanvasElement, text: string, strokeColor: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(14, 27, 36, 0.92)';
  ctx.fillRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = '#99EEFF';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
}

function createLabelSprite(text: string, width: number, height: number, strokeColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  drawLabelCanvas(canvas, text, strokeColor);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 3;
  sprite.userData.isScaleReference = true;
  sprite.userData.isComparisonLabel = true;
  sprite.userData.labelCanvas = canvas;
  sprite.userData.labelStroke = strokeColor;
  sprite.raycast = () => {};
  return sprite;
}

/**
 * Updates the text on a comparison prop's top label sprite in place (zero geometry churn).
 */
export function updateComparisonLabel(
  group: THREE.Group | null,
  propId: ComparisonPropId,
  unitSystem: UnitSystem
): void {
  if (!group) return;
  const text =
    propId === 'human'
      ? formatHumanHeightBadge(unitSystem)
      : formatSkyscraperHeightBadge(unitSystem);

  group.traverse((child) => {
    if ((child as THREE.Sprite).isSprite && child.userData?.isComparisonLabel) {
      const sprite = child as THREE.Sprite;
      const canvas = sprite.userData.labelCanvas as HTMLCanvasElement | undefined;
      const stroke = (sprite.userData.labelStroke as string | undefined) ?? '#F57E00';
      if (canvas && sprite.material.map) {
        drawLabelCanvas(canvas, text, stroke);
        sprite.material.map.needsUpdate = true;
      }
    }
  });
}

function createDragHitbox(
  width: number,
  height: number,
  depth: number,
  centerY: number,
  comparisonId: ComparisonPropId
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });
  const box = new THREE.Mesh(geo, mat);
  box.position.set(0, centerY, 0);
  box.name = `comparisonHitbox_${comparisonId}`;
  box.userData.isScaleReference = true;
  box.userData.isComparisonHitbox = true;
  box.userData.comparisonId = comparisonId;
  box.castShadow = false;
  box.receiveShadow = false;
  return box;
}

/**
 * Builds a composite procedural human silhouette of EXACTLY 1.75 m height,
 * standing flush on y = 0. Excluded from Box3, surface area, and MEDIR raycasting.
 */
export function buildHumanScaleSilhouette(unitSystem: UnitSystem = 'metric'): THREE.Group {
  const root = new THREE.Group();
  root.name = 'humanScaleReference_1_75m';
  root.userData.isScaleReference = true;
  root.userData.comparisonId = 'human';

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
    opacity: 0.48,
    depthWrite: false
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf57e00,
    emissive: 0xf57e00,
    emissiveIntensity: 0.3,
    roughness: 0.4,
    metalness: 0.2,
    transparent: true,
    opacity: 0.7,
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

  // Feet
  const footGeo = new THREE.BoxGeometry(0.09, 0.075, 0.22);
  const leftFoot = new THREE.Mesh(footGeo, bodyMat);
  leftFoot.position.set(-0.095, 0.0375, 0.04);
  const rightFoot = new THREE.Mesh(footGeo, bodyMat);
  rightFoot.position.set(0.095, 0.0375, 0.04);
  addPart(leftFoot);
  addPart(rightFoot);

  // Calves
  const calfGeo = new THREE.CylinderGeometry(0.056, 0.042, 0.4, 12);
  const leftCalf = new THREE.Mesh(calfGeo, bodyMat);
  leftCalf.position.set(-0.095, 0.27, 0);
  const rightCalf = new THREE.Mesh(calfGeo, bodyMat);
  rightCalf.position.set(0.095, 0.27, 0);
  addPart(leftCalf);
  addPart(rightCalf);

  // Thighs
  const thighGeo = new THREE.CylinderGeometry(0.078, 0.058, 0.43, 12);
  const leftThigh = new THREE.Mesh(thighGeo, bodyMat);
  leftThigh.position.set(-0.095, 0.675, 0);
  const rightThigh = new THREE.Mesh(thighGeo, bodyMat);
  rightThigh.position.set(0.095, 0.675, 0);
  addPart(leftThigh);
  addPart(rightThigh);

  // Pelvis
  const pelvisGeo = new THREE.CylinderGeometry(0.145, 0.165, 0.16, 14);
  pelvisGeo.scale(1.12, 1, 0.68);
  const pelvis = new THREE.Mesh(pelvisGeo, bodyMat);
  pelvis.position.set(0, 0.925, 0);
  addPart(pelvis);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.195, 0.142, 0.43, 14);
  torsoGeo.scale(1.06, 1, 0.6);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 1.205, 0);
  addPart(torso);

  // Shoulders
  const shoulderGeo = new THREE.CapsuleGeometry(0.062, 0.34, 6, 12);
  shoulderGeo.rotateZ(Math.PI / 2);
  const shoulders = new THREE.Mesh(shoulderGeo, bodyMat);
  shoulders.position.set(0, 1.39, 0);
  addPart(shoulders);

  // Arms
  const upperArmGeo = new THREE.CylinderGeometry(0.048, 0.04, 0.3, 10);
  const forearmGeo = new THREE.CylinderGeometry(0.039, 0.03, 0.28, 10);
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
    fArm.rotation.x = -0.1;
    addPart(fArm);

    const hand = new THREE.Mesh(handGeo, bodyMat);
    hand.position.set(side * 0.274, 0.77, 0.038);
    addPart(hand);
  }

  // Neck
  const neckGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.1, 12);
  const neck = new THREE.Mesh(neckGeo, bodyMat);
  neck.position.set(0, 1.48, 0);
  addPart(neck);

  // Head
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
    const s = HUMAN_HEIGHT_METERS / rawH;
    body.scale.setScalar(s);
    body.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(body);
    body.position.y -= scaledBox.min.y;
  }
  root.add(body);

  // Ground footprint ring
  const ringGeo = new THREE.RingGeometry(0.24, 0.28, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, accentMat);
  ring.position.y = 0.003;
  ring.raycast = noopRaycast;
  ring.castShadow = false;
  ring.receiveShadow = false;
  ring.userData.isScaleReference = true;
  root.add(ring);

  // Dynamic height badge
  const sprite = createLabelSprite(formatHumanHeightBadge(unitSystem), 0.46, 0.122, '#F57E00');
  sprite.position.set(0, 1.91, 0);
  root.add(sprite);

  // Dedicated drag hitbox (only queried by comparison drag raycaster)
  root.add(createDragHitbox(0.68, 1.85, 0.56, 0.925, 'human'));

  return root;
}

function createCurtainWallTexture(floors: number, cols: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e1b24';
    ctx.fillRect(0, 0, 256, 512);
    const rowH = 512 / floors;
    const colW = 256 / cols;
    for (let r = 0; r < floors; r++) {
      // Floor slab spandrel band
      ctx.fillStyle = '#1b3140';
      ctx.fillRect(0, r * rowH, 256, Math.max(2, rowH * 0.28));
      for (let c = 0; c < cols; c++) {
        const lit = ((r * 7 + c * 13) % 5) === 0;
        ctx.fillStyle = lit ? 'rgba(153, 238, 255, 0.72)' : 'rgba(56, 114, 140, 0.42)';
        ctx.fillRect(
          c * colW + 2,
          r * rowH + rowH * 0.32,
          Math.max(2, colW - 4),
          Math.max(2, rowH * 0.58)
        );
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a composite procedural average skyscraper of EXACTLY 150.0 m height (CTBUH standard),
 * grounded flush at y = 0. Excluded from Box3, surface area, and MEDIR raycasting.
 */
export function buildSkyscraperComparisonProp(unitSystem: UnitSystem = 'metric'): THREE.Group {
  const root = new THREE.Group();
  root.name = 'skyscraperScaleReference_150m';
  root.userData.isScaleReference = true;
  root.userData.comparisonId = 'skyscraper';

  const tower = new THREE.Group();
  tower.name = 'skyscraperBody';
  tower.userData.isScaleReference = true;

  const facadeTexLower = createCurtainWallTexture(28, 8);
  const facadeTexUpper = createCurtainWallTexture(10, 6);

  const glassMatLower = new THREE.MeshStandardMaterial({
    map: facadeTexLower,
    color: 0x99eeff,
    emissive: 0x0e3b4f,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.55,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });

  const glassMatUpper = new THREE.MeshStandardMaterial({
    map: facadeTexUpper,
    color: 0x99eeff,
    emissive: 0x0e3b4f,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.55,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x244156,
    emissive: 0x0c1b26,
    emissiveIntensity: 0.25,
    roughness: 0.72,
    metalness: 0.15,
    transparent: true,
    opacity: 0.82,
    depthWrite: false
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf57e00,
    emissive: 0xf57e00,
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.45,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });

  const noopRaycast = () => {};
  const addPart = (mesh: THREE.Mesh) => {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.raycast = noopRaycast;
    mesh.userData.isScaleReference = true;
    tower.add(mesh);
  };

  // Plaza / podium base (y: 0 -> 2 m)
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(30, 2, 30), concreteMat);
  plaza.position.set(0, 1, 0);
  addPart(plaza);

  // Lobby podium (y: 2 -> 10 m)
  const podium = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 24), concreteMat);
  podium.position.set(0, 6, 0);
  addPart(podium);

  // Lower main shaft (y: 10 -> 102 m)
  const lowerShaft = new THREE.Mesh(new THREE.BoxGeometry(20, 92, 20), glassMatLower);
  lowerShaft.position.set(0, 56, 0);
  addPart(lowerShaft);

  // Structural corner fins
  const finGeo = new THREE.BoxGeometry(1.1, 92, 1.1);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, concreteMat);
      fin.position.set(sx * 9.8, 56, sz * 9.8);
      addPart(fin);
    }
  }

  // Mid setback collar (y: 102 -> 104 m)
  const collar = new THREE.Mesh(new THREE.BoxGeometry(21.2, 2, 21.2), concreteMat);
  collar.position.set(0, 103, 0);
  addPart(collar);

  // Upper setback shaft (y: 104 -> 132 m)
  const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(15.5, 28, 15.5), glassMatUpper);
  upperShaft.position.set(0, 118, 0);
  addPart(upperShaft);

  // Mechanical penthouse core (y: 132 -> 140 m)
  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(10.5, 8, 10.5), concreteMat);
  penthouse.position.set(0, 136, 0);
  addPart(penthouse);

  // Crown rim beacon strip
  const crownRim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.8, 11.1), accentMat);
  crownRim.position.set(0, 140, 0);
  addPart(crownRim);

  // Tapered rooftop spire / mast reaching 150.0 m
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.9, 9.6, 10), accentMat);
  spire.position.set(0, 145.2, 0);
  addPart(spire);

  // Normalize EXACTLY to 150.000 m standing flush at y = 0
  tower.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(tower);
  const rawH = rawBox.max.y - rawBox.min.y;
  if (rawH > 0 && Number.isFinite(rawH)) {
    const s = SKYSCRAPER_HEIGHT_METERS / rawH;
    tower.scale.setScalar(s);
    tower.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(tower);
    tower.position.y -= scaledBox.min.y;
  }
  root.add(tower);

  // Ground footprint ring
  const ringGeo = new THREE.RingGeometry(18.5, 19.8, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, accentMat);
  ring.position.y = 0.04;
  ring.raycast = noopRaycast;
  ring.castShadow = false;
  ring.receiveShadow = false;
  ring.userData.isScaleReference = true;
  root.add(ring);

  // Dynamic top label sprite
  const sprite = createLabelSprite(formatSkyscraperHeightBadge(unitSystem), 28, 7.5, '#F57E00');
  sprite.position.set(0, 159, 0);
  root.add(sprite);

  // Dedicated drag hitbox
  root.add(createDragHitbox(30, 150, 30, 75, 'skyscraper'));

  return root;
}

/**
 * Places movable comparison props cleanly beside the active model footprint at y = 0
 * without overlapping the model or each other.
 */
export function positionComparisonProps(
  human: THREE.Group | null,
  skyscraper: THREE.Group | null,
  modelRestBox: THREE.Box3 | null,
  onlyProp?: ComparisonPropId
): void {
  const hasBox = Boolean(modelRestBox && !modelRestBox.isEmpty());
  const maxX = hasBox ? modelRestBox!.max.x : 0.8;
  const minX = hasBox ? modelRestBox!.min.x : -0.8;
  const size = hasBox ? modelRestBox!.getSize(new THREE.Vector3()) : new THREE.Vector3(1.6, 1.6, 1.6);
  const zCenter = hasBox ? (modelRestBox!.min.z + modelRestBox!.max.z) * 0.5 : 0;
  const footprint = Math.max(size.x, size.z, 0.2);

  if (human && (!onlyProp || onlyProp === 'human')) {
    const gap = Math.max(0.24, Math.min(footprint * 0.22, 0.9));
    human.rotation.set(0, 0, 0);
    human.position.set(maxX + gap + 0.32, 0, zCenter);
  }

  if (skyscraper && (!onlyProp || onlyProp === 'skyscraper')) {
    // Place skyscraper comfortably to the left/back so podium (30×30 m) never swallows the model
    const offsetLeft = Math.max(18 + footprint * 0.6, 22);
    skyscraper.position.set(minX - offsetLeft, 0, zCenter - 16);
  }
}

/**
 * Seats the lowest point of the human comparison silhouette body flush on y = 0,
 * preserving its current X/Z position and 3D rotation.
 */
export function groundHumanComparisonProp(human: THREE.Group | null): number {
  if (!human) return 0;
  human.updateMatrixWorld(true);
  const body = human.getObjectByName('humanSilhouetteBody') ?? human;
  const bodyBox = new THREE.Box3().setFromObject(body);
  if (!bodyBox.isEmpty() && Number.isFinite(bodyBox.min.y)) {
    human.position.y -= bodyBox.min.y;
    human.updateMatrixWorld(true);
  } else {
    human.position.y = 0;
  }
  return human.position.y;
}

/**
 * Disposes all geometries, materials, and textures inside a comparison prop group.
 */
export function disposeComparisonProp(group: THREE.Group | null): void {
  if (!group) return;
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedMaps = new Set<THREE.Texture>();
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.geometry && !disposedGeos.has(m.geometry)) {
        m.geometry.dispose();
        disposedGeos.add(m.geometry);
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (mat && !disposedMats.has(mat)) {
          const withMap = mat as THREE.MeshStandardMaterial;
          if (withMap.map && !disposedMaps.has(withMap.map)) {
            withMap.map.dispose();
            disposedMaps.add(withMap.map);
          }
          mat.dispose();
          disposedMats.add(mat);
        }
      }
    } else if ((child as THREE.Sprite).isSprite) {
      const sp = child as THREE.Sprite;
      if (sp.material.map && !disposedMaps.has(sp.material.map)) {
        sp.material.map.dispose();
        disposedMaps.add(sp.material.map);
      }
      sp.material.dispose();
    }
  });
}
