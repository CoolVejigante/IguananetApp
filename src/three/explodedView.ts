/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Exploded view vector engine and CAD guide line renderer.
 */

import * as THREE from 'three';

export interface ExplodedComponent {
  mesh: THREE.Object3D;
  originalPosition: THREE.Vector3;
  direction: THREE.Vector3;
  distance: number;
  name: string;
}

export function applyExplosionToGroup(
  comps: ExplodedComponent[],
  factor: number,
  linesGroup: THREE.Group | null,
  showGuideLines: boolean
): void {
  if (!comps || comps.length === 0) return;

  comps.forEach((comp) => {
    const offset = comp.direction.clone().multiplyScalar(comp.distance * factor);
    comp.mesh.position.copy(comp.originalPosition).add(offset);
  });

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

  if (factor > 0.02 && showGuideLines) {
    const points: THREE.Vector3[] = [];
    comps.forEach((comp) => {
      const p0 = new THREE.Vector3();
      const p1 = new THREE.Vector3();

      const parentMat = comp.mesh.parent ? comp.mesh.parent.matrixWorld : new THREE.Matrix4();
      p0.copy(comp.originalPosition).applyMatrix4(parentMat);
      comp.mesh.getWorldPosition(p1);

      points.push(p0);
      points.push(p1);
    });

    if (points.length > 0) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineDashedMaterial({
        color: 0x99eeff,
        dashSize: 0.12,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.75
      });
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      lines.computeLineDistances();
      linesGroup.add(lines);
    }
  }
}

export function computeExplodedComponents(
  object: THREE.Object3D,
  language: 'es' | 'en'
): ExplodedComponent[] {
  const comps: ExplodedComponent[] = [];
  const modelBox = new THREE.Box3().setFromObject(object);
  const modelCenter = modelBox.getCenter(new THREE.Vector3());

  const meshes: THREE.Mesh[] = [];
  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshes.push(child as THREE.Mesh);
    }
  });

  if (meshes.length > 1) {
    meshes.forEach((mesh, index) => {
      const rawName = (mesh.name || '').toLowerCase();
      const dir = new THREE.Vector3();
      let dist = 1.8;
      let label = mesh.name || `Componente ${index + 1}`;

      if (rawName.includes('cube.042') || rawName.includes('body') || rawName.includes('chassis') || rawName.includes('chasis')) {
        dir.set(0, 0, -0.7);
        dist = 1.3;
        label = language === 'es' ? 'Chasis Principal Unibody (Titanio)' : 'Titanium Unibody Chassis';
      } else if (rawName.includes('cylinder.034') || (rawName.includes('button') && index === 1)) {
        dir.set(1.8, -0.35, 0);
        dist = 2.2;
        label = language === 'es' ? 'Botón Inferior Lateral (Volumen)' : 'Lower Lateral Button (Volume)';
      } else if (rawName.includes('cylinder.036') || (rawName.includes('button') && index === 2)) {
        dir.set(1.8, 0.35, 0);
        dist = 2.2;
        label = language === 'es' ? 'Botón Superior Lateral (Power)' : 'Upper Lateral Button (Power)';
      } else if (rawName.includes('cylinder.035') || rawName.includes('dial') || rawName.includes('antenna')) {
        dir.set(-0.4, 2.0, 0.3);
        dist = 2.5;
        label = language === 'es' ? 'Selector Giratorio / Antena Óptica' : 'Rotary Selector / Optical Antenna';
      } else if (rawName.includes('screen') || rawName.includes('pantalla')) {
        dir.set(0, 0, 1.8);
        dist = 2.2;
        label = language === 'es' ? 'Display Táctil OLED Retro' : 'Retro OLED Touch Display';
      } else if (rawName.includes('bezel') || rawName.includes('hood') || rawName.includes('marco')) {
        dir.set(0, 0, 0.9);
        dist = 1.2;
        label = language === 'es' ? 'Marco Biselado Frontal' : 'Front Beveled Bezel';
      } else if (rawName.includes('kb') || rawName.includes('teclado')) {
        dir.set(0, -0.9, 1.3);
        dist = 1.6;
        label = language === 'es' ? 'Módulo Teclado Táctil' : 'Tactile Keyboard Module';
      } else if (rawName.includes('slab') || rawName.includes('cimentacion')) {
        dir.set(0, -1.8, 0);
        dist = 1.8;
        label = language === 'es' ? 'Losa de Cimentación & Suelo' : 'Foundation Slab & Floor';
      } else if (rawName.includes('mod') || rawName.includes('habitat')) {
        dir.set(0.4, 0.4, -0.8);
        dist = 1.6;
        label = language === 'es' ? 'Pabellón Habitacional Cantilever' : 'Cantilever Habitat Pavilion';
      } else if (rawName.includes('glass') || rawName.includes('vidrio')) {
        dir.set(0.4, 0.4, 2.0);
        dist = 2.4;
        label = language === 'es' ? 'Muro Cortina Panorámico de Vidrio' : 'Panoramic Glass Curtain Wall';
      } else if (rawName.includes('col') || rawName.includes('pilar')) {
        const colCenter = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
        dir.set(colCenter.x > 0 ? 1.5 : -1.5, -0.4, colCenter.z > 0 ? 1.5 : -1.5);
        dist = 2.0;
        label = language === 'es' ? 'Pilar Espacial Estructural' : 'Structural Spaceframe Column';
      } else if (rawName.includes('louver') || rawName.includes('pergola')) {
        dir.set(0.3, 2.2, 0.6);
        dist = 2.5;
        label = language === 'es' ? 'Lamas de Protección Solar' : 'Solar Shading Louvers';
      } else if (rawName.includes('tube') || rawName.includes('diodo')) {
        dir.set(0, 2.0, -0.3);
        dist = 2.2;
        label = language === 'es' ? 'Diodos de Vacío Lumínicos' : 'Vacuum Tube Diodes';
      } else if (rawName.includes('fin') || rawName.includes('aleta')) {
        dir.set(-1.8, 0, 0);
        dist = 2.0;
        label = language === 'es' ? 'Aleta Disipadora Térmica' : 'Thermal Dissipation Fin';
      } else if (rawName.includes('microwave.001') || rawName.includes('puerta') || rawName.includes('door')) {
        dir.set(0, 0, 2.0);
        dist = 2.2;
        label = language === 'es' ? 'Puerta / Enclosure Frontal' : 'Front Door / Enclosure';
      } else if (rawName.includes('microwave.002') || rawName.includes('panel') || rawName.includes('dial')) {
        dir.set(1.8, 0.4, 0.8);
        dist = 2.0;
        label = language === 'es' ? 'Bandeja & Interfaz Control' : 'Turntable & Control Panel';
      } else if (rawName.includes('microwave')) {
        dir.set(0, 0, -0.6);
        dist = 1.0;
        label = language === 'es' ? 'Chasis Cavidad Reforzada' : 'Reinforced Cavity Chassis';
      } else if (rawName.includes('pcylinder') || rawName.includes('cupula') || rawName.includes('dome')) {
        dir.set(0, 2.4, 0);
        dist = 2.4;
        label = language === 'es' ? 'Cúpula & Remate Superior' : 'Dome & Upper Pinnacle';
      } else if (rawName.includes('polysurface') || rawName.includes('muro') || rawName.includes('base')) {
        dir.set(0, -1.2, 0);
        dist = 1.4;
        label = language === 'es' ? 'Cuerpo Garita & Aspilleras' : 'Sentry Watchtower & Loophole Base';
      } else if (rawName.includes('head') || rawName.includes('cabeza')) {
        dir.set(0, 2.6, 0);
        dist = 2.6;
        label = language === 'es' ? 'Módulo Craneal & Sensores' : 'Cranial Module & Sensors';
      } else if (rawName.includes('neck') || rawName.includes('cuello')) {
        dir.set(0, 1.2, 0);
        dist = 1.4;
        label = language === 'es' ? 'Cuello Articulado' : 'Articulated Neck';
      } else if (rawName.includes('arm') || rawName.includes('brazo')) {
        dir.set(2.0, 0.3, 0);
        dist = 2.2;
        label = language === 'es' ? 'Extremidades Superiores (Brazos)' : 'Upper Limbs (Arms)';
      } else if (rawName.includes('hand') || rawName.includes('mano')) {
        dir.set(2.8, -0.2, 0.4);
        dist = 2.8;
        label = language === 'es' ? 'Efectores Finales (Manos)' : 'End Effectors (Hands)';
      } else if (rawName.includes('leg') || rawName.includes('feet') || rawName.includes('pierna') || rawName.includes('pie')) {
        dir.set(0, -2.4, 0);
        dist = 2.4;
        label = language === 'es' ? 'Locomoción & Pies' : 'Locomotion & Feet';
      } else if (rawName.includes('torso')) {
        dir.set(0, 0, 0);
        dist = 0;
        label = language === 'es' ? 'Chasis Torso Central' : 'Central Torso Chassis';
      } else {
        const b = new THREE.Box3().setFromObject(mesh);
        const c = b.getCenter(new THREE.Vector3());
        dir.copy(c).sub(modelCenter);
        if (dir.lengthSq() < 0.001) {
          dir.set((index % 2 === 0 ? 1 : -1) * 0.8, 1.2, (index % 3 === 0 ? 1 : -1) * 0.8);
        } else {
          dir.normalize();
        }
        dist = 1.8;
      }

      comps.push({
        mesh,
        originalPosition: mesh.position.clone(),
        direction: dir,
        distance: dist,
        name: label
      });
    });
  }

  return comps;
}
