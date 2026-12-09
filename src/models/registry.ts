/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Lightweight 3D asset registry shared across Catalog, Inspection Bay, and Lazy Loaders.
 * Contains zero Three.js imports so the initial bundle stays minimal.
 */

import { BYTES_PER_MB } from '../audit/profiles';

export type BuiltinModelId =
  | 'TERMINAL'
  | 'DRONE'
  | 'ARCHVIZ'
  | 'FUSION_CORE'
  | 'MICROWAVE'
  | 'GARITA'
  | 'ATM'
  | 'ROBOT'
  | 'FOUNTAIN';

export const HEAVY_MODEL_THRESHOLD_BYTES = 3 * BYTES_PER_MB; // 3,145,728 bytes

export const isBuiltinModelId = (value: string | null | undefined): value is BuiltinModelId => {
  return (
    value === 'TERMINAL' ||
    value === 'DRONE' ||
    value === 'ARCHVIZ' ||
    value === 'FUSION_CORE' ||
    value === 'MICROWAVE' ||
    value === 'GARITA' ||
    value === 'ATM' ||
    value === 'ROBOT' ||
    value === 'FOUNTAIN'
  );
};

export const NON_INSPECTABLE_MODELS: BuiltinModelId[] = [];

export interface BlenderModelMeta {
  id: BuiltinModelId;
  title: string;
  category: string;
  fileName: string;
  relativePath: string;
  targetScale: number;
  fileSizeBytes: number;
  description: string;
}

export const BLENDER_MODELS_REGISTRY: Record<BuiltinModelId, BlenderModelMeta> = {
  TERMINAL: {
    id: 'TERMINAL',
    title: 'Teléfono Inteligente',
    category: 'Dispositivo Móvil & Hardware Retrofuturista',
    fileName: 'newsovphone.glb',
    relativePath: 'assets/models/newsovphone.glb',
    targetScale: 3.2,
    fileSizeBytes: 328616,
    description:
      'Smartphone modular retrofuturista modelado a mano en Blender con acabado negro titanio, pantalla táctil y botones laterales.'
  },
  DRONE: {
    id: 'DRONE',
    title: 'Iguana',
    category: 'Mascota Cibernética & Escultura 3D',
    fileName: 'iguana.glb',
    relativePath: 'assets/models/iguana.glb',
    targetScale: 3.3,
    fileSizeBytes: 7968244,
    description:
      'Escultura emblemática de la Iguana modelada a mano en Blender con cresta bioluminiscente y topología anatómica en tiempo real.'
  },
  ARCHVIZ: {
    id: 'ARCHVIZ',
    title: 'Plato Arqueológico',
    category: 'Patrimonio Cultural & Arqueología',
    fileName: 'plato_arqueologico.glb',
    relativePath: 'assets/models/plato_arqueologico.glb',
    targetScale: 3.0,
    fileSizeBytes: 225764,
    description:
      'Reconstrucción arqueológica de plato ceremonial con iconografía ancestral, pátina porosa y compresión DRACO aplicada en Blender.'
  },
  FUSION_CORE: {
    id: 'FUSION_CORE',
    title: 'Apartamento Retrofuturista',
    category: 'ArchViz Modular Concept',
    fileName: 'modapar.glb',
    relativePath: 'assets/models/modapar.glb',
    targetScale: 3.2,
    fileSizeBytes: 1633864,
    description:
      'Concepto de apartamento modular con arquitectura retrofuturista, grandes ventanales y compresión DRACO v1.5.6.'
  },
  MICROWAVE: {
    id: 'MICROWAVE',
    title: 'Microondas Futurista',
    category: 'Electrodoméstico Sci-Fi & Props',
    fileName: 'ftrmicrowave.glb',
    relativePath: 'assets/models/ftrmicrowave.glb',
    targetScale: 3.2,
    fileSizeBytes: 493796,
    description:
      'Unidad de microondas retrofuturista con interfaz digital táctil, cámara interna reforzada y acabado industrial.'
  },
  GARITA: {
    id: 'GARITA',
    title: 'Garita Histórica Sci-Fi',
    category: 'Patrimonio Cultural & ArchViz Prop',
    fileName: 'garita.glb',
    relativePath: 'assets/models/garita.glb',
    targetScale: 3.2,
    fileSizeBytes: 4383428,
    description:
      'Garita emblemática de inspiración colonial puertorriqueña reconstruida con mampostería texturizada PBR y acabado clearcoat.'
  },
  ATM: {
    id: 'ATM',
    title: 'Terminal ATM / Ticket Machine',
    category: 'Hard Surface & Prop Urbano',
    fileName: 'newatm.glb',
    relativePath: 'assets/models/newatm.glb',
    targetScale: 3.2,
    fileSizeBytes: 529064,
    description:
      'Terminal interactiva multiservicio y cajero automático retrofuturista con ranuras holográficas, pantalla curva y 3 sets UDIM.'
  },
  ROBOT: {
    id: 'ROBOT',
    title: 'Robot Mecatrónico Y2K',
    category: 'Personaje & Droide Cibernético',
    fileName: 'y2krobo.glb',
    relativePath: 'assets/models/y2krobo.glb',
    targetScale: 3.5,
    fileSizeBytes: 1753536,
    description:
      'Droide bípedo estilizado estética Y2K modelado en 6 módulos desacoplables (brazos, manos, cabeza, cuello, torso, piernas) con juntas bioluminiscentes.'
  },
  FOUNTAIN: {
    id: 'FOUNTAIN',
    title: 'Fuente de Centro Comercial Muerto',
    category: 'ArchViz & Escenografía Liminal',
    fileName: 'mallfountain.glb',
    relativePath: 'assets/models/mallfountain.glb',
    targetScale: 3.2,
    fileSizeBytes: 1056640,
    description:
      'Fuente arquitectónica modular de centro comercial retro con brocal de piedra turquesa, pileta escalonada coral y columnas centrales PBR.'
  }
};

export const resolveModelUrl = (relativePath: string): string => {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${cleanBase}${cleanPath}`;
};
