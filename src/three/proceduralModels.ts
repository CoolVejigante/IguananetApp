/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pure Three.js procedural fallback models used when a .glb fails to fetch/parse
 * or when switching multi-layer decomposed inspection mode.
 */

import * as THREE from 'three';
import type { BuiltinModelId } from '../models/registry';

export interface CompositeModelBuildResult {
  group: THREE.Group;
  totalVertices: number;
  dimensionsMeters: { x: number; y: number; z: number } | null;
}

export function buildCompositeGroup(
  type: BuiltinModelId,
  wireframeMode: boolean
): CompositeModelBuildResult {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x244156,
    metalness: 0.88,
    roughness: 0.22,
    wireframe: wireframeMode
  });

  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: 0x111c24,
    metalness: 0.65,
    roughness: 0.45,
    wireframe: wireframeMode
  });

  const tealAccentMat = new THREE.MeshStandardMaterial({
    color: 0x99eeff,
    emissive: wireframeMode ? 0xf57e00 : 0x004455,
    emissiveIntensity: 0.6,
    metalness: 0.9,
    roughness: 0.15,
    wireframe: wireframeMode
  });

  const tangerineMat = new THREE.MeshStandardMaterial({
    color: 0xf57e00,
    emissive: 0xf57e00,
    emissiveIntensity: 0.7,
    metalness: 0.5,
    roughness: 0.3,
    wireframe: wireframeMode
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb87333,
    metalness: 0.95,
    roughness: 0.2,
    wireframe: wireframeMode
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x99eeff,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.9,
    thickness: 1.2,
    transparent: true,
    opacity: 0.8,
    wireframe: wireframeMode
  });

  if (type === 'TERMINAL') {
    const bodyGeo = new THREE.BoxGeometry(3.2, 1.4, 2.2);
    const body = new THREE.Mesh(bodyGeo, darkChassisMat);
    body.position.y = -0.4;
    body.name = 'Chasis Principal Unibody';
    group.add(body);

    const hoodGeo = new THREE.BoxGeometry(2.6, 2.0, 1.6);
    const hood = new THREE.Mesh(hoodGeo, steelMat);
    hood.position.set(0, 1.0, -0.2);
    hood.rotation.x = -0.12;
    hood.name = 'Marco Biselado Frontal';
    group.add(hood);

    const screenGeo = new THREE.CylinderGeometry(
      1.0,
      1.0,
      1.4,
      32,
      1,
      false,
      Math.PI * 0.7,
      Math.PI * 0.6
    );
    const screenMat = new THREE.MeshStandardMaterial({
      color: wireframeMode ? 0xf57e00 : 0x091c24,
      emissive: wireframeMode ? 0xf57e00 : 0x00ffff,
      emissiveIntensity: wireframeMode ? 0.9 : 0.45,
      roughness: 0.1,
      metalness: 0.3,
      wireframe: wireframeMode
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 1.05, 0.45);
    screen.rotation.y = Math.PI / 2;
    screen.name = 'Display Táctil OLED Retro';
    group.add(screen);

    const kbGeo = new THREE.BoxGeometry(2.8, 0.18, 1.2);
    const kb = new THREE.Mesh(kbGeo, steelMat);
    kb.position.set(0, 0.15, 1.1);
    kb.rotation.x = 0.15;
    kb.name = 'Módulo Teclado Táctil';
    group.add(kb);

    for (let i = -2; i <= 2; i++) {
      const tubeBaseGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.15, 16);
      const tubeBase = new THREE.Mesh(tubeBaseGeo, copperMat);
      tubeBase.position.set(i * 0.4, 2.05, -0.4);
      tubeBase.name = `Base Diodo ${i + 3}`;
      group.add(tubeBase);

      const glassBulbGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.45, 16);
      const glassBulb = new THREE.Mesh(glassBulbGeo, glassMat);
      glassBulb.position.set(i * 0.4, 2.3, -0.4);
      glassBulb.name = `Bulbo Cristal ${i + 3}`;
      group.add(glassBulb);

      const filamentGeo = new THREE.BoxGeometry(0.02, 0.25, 0.02);
      const filament = new THREE.Mesh(filamentGeo, tangerineMat);
      filament.position.set(i * 0.4, 2.3, -0.4);
      filament.name = `Filamento Lumínico ${i + 3}`;
      group.add(filament);
    }

    for (let j = 0; j < 8; j++) {
      const finGeo = new THREE.BoxGeometry(0.04, 0.8, 1.4);
      const fin = new THREE.Mesh(finGeo, tealAccentMat);
      fin.position.set(-1.45 + j * 0.12, 0.9, -0.9);
      fin.name = `Aleta Disipadora ${j + 1}`;
      group.add(fin);
    }
  } else if (type === 'DRONE') {
    const bodyGeo = new THREE.CapsuleGeometry(0.7, 1.8, 16, 24);
    const body = new THREE.Mesh(bodyGeo, steelMat);
    body.rotation.x = Math.PI / 2;
    body.name = 'Fuselaje Pod Central';
    group.add(body);

    const eyeGeo = new THREE.SphereGeometry(0.42, 24, 24);
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x99eeff,
      emissive: 0x99eeff,
      emissiveIntensity: 0.9,
      wireframe: wireframeMode
    });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0, 0, 1.15);
    eye.name = 'Sensor Gimbal Ocular';
    group.add(eye);

    const angles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
    angles.forEach((ang, idx) => {
      const armGeo = new THREE.BoxGeometry(1.6, 0.12, 0.35);
      const arm = new THREE.Mesh(armGeo, darkChassisMat);
      arm.position.set(Math.cos(ang) * 1.2, Math.sin(ang) * 0.6, 0);
      arm.rotation.z = ang;
      arm.name = `Brazo Outrigger ${idx + 1}`;
      group.add(arm);

      const podGeo = new THREE.CylinderGeometry(0.35, 0.38, 0.8, 18);
      const pod = new THREE.Mesh(podGeo, tealAccentMat);
      pod.position.set(Math.cos(ang) * 2.1, Math.sin(ang) * 1.0, 0);
      pod.name = `Turbina Pod ${idx + 1}`;
      group.add(pod);

      const flameGeo = new THREE.ConeGeometry(0.24, 0.6, 16);
      const flame = new THREE.Mesh(flameGeo, tangerineMat);
      flame.position.set(Math.cos(ang) * 2.1, Math.sin(ang) * 1.0 - 0.5, 0);
      flame.rotation.x = Math.PI;
      flame.name = `Tobera Propulsora ${idx + 1}`;
      group.add(flame);
    });

    const antennaGeo = new THREE.CylinderGeometry(0.04, 0.08, 1.6, 12);
    const antenna = new THREE.Mesh(antennaGeo, copperMat);
    antenna.position.set(0, 1.1, -0.6);
    antenna.rotation.x = -0.3;
    antenna.name = 'Antena Direccional';
    group.add(antenna);
  } else if (type === 'ARCHVIZ') {
    const plateRimGeo = new THREE.CylinderGeometry(2.4, 2.1, 0.22, 32);
    const plateRim = new THREE.Mesh(plateRimGeo, copperMat);
    plateRim.name = 'Borde Ceremonial Biselado';
    group.add(plateRim);

    const basinGeo = new THREE.CylinderGeometry(2.0, 1.8, 0.12, 32);
    const basin = new THREE.Mesh(basinGeo, darkChassisMat);
    basin.position.y = 0.08;
    basin.name = 'Cuenco Cerámico Ancestral';
    group.add(basin);

    const medallionGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.06, 24);
    const medallion = new THREE.Mesh(medallionGeo, tangerineMat);
    medallion.position.y = 0.15;
    medallion.name = 'Medallón Iconográfico Central';
    group.add(medallion);

    for (let g = 0; g < 8; g++) {
      const ang = (g * Math.PI) / 4;
      const glyphGeo = new THREE.BoxGeometry(0.3, 0.08, 0.2);
      const glyph = new THREE.Mesh(glyphGeo, tealAccentMat);
      glyph.position.set(Math.cos(ang) * 1.5, 0.16, Math.sin(ang) * 1.5);
      glyph.rotation.y = -ang;
      glyph.name = `Relieve Glífico ${g + 1}`;
      group.add(glyph);
    }
  } else if (type === 'FUSION_CORE') {
    const slabGeo = new THREE.BoxGeometry(4.5, 0.3, 4.5);
    const slab = new THREE.Mesh(slabGeo, darkChassisMat);
    slab.position.y = -1.4;
    slab.name = 'Losa de Cimentación & Suelo';
    group.add(slab);

    const moduleGeo = new THREE.BoxGeometry(3.6, 1.4, 2.4);
    const mod = new THREE.Mesh(moduleGeo, steelMat);
    mod.position.set(0.4, 0.4, 0);
    mod.name = 'Módulo Habitacional Cantilever';
    group.add(mod);

    const glassWallGeo = new THREE.BoxGeometry(3.4, 1.1, 0.1);
    const glassWall = new THREE.Mesh(glassWallGeo, glassMat);
    glassWall.position.set(0.4, 0.4, 1.22);
    glassWall.name = 'Muro Cortina Panorámico de Vidrio';
    group.add(glassWall);

    [
      [-1.6, -1.6],
      [-1.6, 1.6],
      [1.8, -1.6],
      [1.8, 1.6]
    ].forEach(([cx, cz], i) => {
      const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.2, 16);
      const col = new THREE.Mesh(colGeo, copperMat);
      col.position.set(cx, -0.3, cz);
      col.name = `Pilar Estructural ${i + 1}`;
      group.add(col);
    });

    for (let k = 0; k < 6; k++) {
      const louverGeo = new THREE.BoxGeometry(3.8, 0.05, 0.4);
      const louver = new THREE.Mesh(louverGeo, tangerineMat);
      louver.position.set(0.4, 1.25 + k * 0.12, 0.8 - k * 0.25);
      louver.rotation.x = 0.35;
      louver.name = `Persiana Louver Solar ${k + 1}`;
      group.add(louver);
    }
  } else if (type === 'MICROWAVE') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 1.6), darkChassisMat);
    body.name = 'Chasis Microondas';
    group.add(body);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.1), glassMat);
    door.position.set(-0.3, 0, 0.85);
    door.name = 'Puerta Translúcida Reforzada';
    group.add(door);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.15, 16), tangerineMat);
    dial.position.set(0.8, 0.2, 0.85);
    dial.rotation.x = Math.PI / 2;
    dial.name = 'Dial Selector Táctil';
    group.add(dial);
  } else if (type === 'GARITA') {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 2.2, 16), steelMat);
    turret.name = 'Cuerpo Cilindro Garita';
    group.add(turret);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      copperMat
    );
    dome.position.y = 1.1;
    dome.name = 'Cúpula Colonial Garita';
    group.add(dome);
  } else if (type === 'ATM') {
    const terminal = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 1.4), darkChassisMat);
    terminal.name = 'Chasis Terminal ATM';
    group.add(terminal);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.1), tealAccentMat);
    screen.position.set(0, 0.6, 0.72);
    screen.name = 'Pantalla Interfaz ATM';
    group.add(screen);
  } else if (type === 'ROBOT') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.9), darkChassisMat);
    torso.name = 'Torso Droide Y2K';
    group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), steelMat);
    head.position.y = 1.2;
    head.name = 'Cabeza Sensorial';
    group.add(head);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12), tangerineMat);
    eye.position.set(0, 1.2, 0.5);
    eye.rotation.x = Math.PI / 2;
    eye.name = 'Visor Óptico';
    group.add(eye);
  } else if (type === 'FOUNTAIN') {
    const basin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.2), tealAccentMat);
    basin.name = 'Brocal Exterior Turquesa';
    group.add(basin);
    const tier = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 2.0), tangerineMat);
    tier.position.y = 0.35;
    tier.name = 'Pileta Escalonada Coral';
    group.add(tier);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 0.45), darkChassisMat);
    pillar.position.y = 1.1;
    pillar.name = 'Columna Central Fuente';
    group.add(pillar);
  }

  let totalVertices = 0;
  group.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const pos = (node as THREE.Mesh).geometry?.attributes?.position;
      if (pos) totalVertices += pos.count;
    }
  });

  const fallbackSize = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
  const hasFallbackSize =
    isFinite(fallbackSize.x) &&
    isFinite(fallbackSize.y) &&
    isFinite(fallbackSize.z) &&
    (fallbackSize.x > 0 || fallbackSize.y > 0 || fallbackSize.z > 0);

  return {
    group,
    totalVertices,
    dimensionsMeters: hasFallbackSize
      ? { x: fallbackSize.x, y: fallbackSize.y, z: fallbackSize.z }
      : null
  };
}
