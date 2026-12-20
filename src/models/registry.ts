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

export type ScaleReferenceAxis = 'alto' | 'largo';
export type ScaleMeasureMode = 'box3' | 'interna';
export type ScaleReferenceType = 'real' | 'diseño' | null;

export interface ScaleReferenceMeta {
  etiqueta: string;
  etiquetaEn: string;
  valorM: number | null;
  eje: ScaleReferenceAxis;
  tipoMedida: ScaleMeasureMode;
  tipo: ScaleReferenceType;
}

export interface BlenderModelMeta {
  id: BuiltinModelId;
  title: string;
  category: string;
  fileName: string;
  relativePath: string;
  /** Factor manual/calibrado para modelos con referencia interna (ej. apartamento). */
  unitScale?: number;
  /** Referencia métrica real o de diseño usada para que 1 unidad de escena = 1 metro. */
  referencia: ScaleReferenceMeta;
  fileSizeBytes: number;
  upAxis: 'Y' | 'Z';
  yawDeg: number;
  description: string;
}

export const BLENDER_MODELS_REGISTRY: Record<BuiltinModelId, BlenderModelMeta> = {
  TERMINAL: {
    id: 'TERMINAL',
    title: 'Teléfono Inteligente',
    category: 'Dispositivo Móvil & Hardware Retrofuturista',
    fileName: 'newsovphone.glb',
    relativePath: 'assets/models/newsovphone.glb',
    referencia: {
      etiqueta: 'Teléfono inteligente estándar, alto',
      etiquetaEn: 'Standard smartphone, height',
      valorM: 0.15,
      eje: 'alto',
      tipoMedida: 'box3',
      tipo: 'real'
    },
    fileSizeBytes: 328616,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Smartphone modular retrofuturista modelado a mano en Blender con acabado negro titanio, pantalla táctil y botones laterales.'
  },
  DRONE: {
    id: 'DRONE',
    title: 'Iguana',
    category: 'Mascota Cibernética & Escultura 3D',
    fileName: 'iguana.glb',
    relativePath: 'assets/models/iguana.glb',
    referencia: {
      etiqueta: 'Iguana verde adulta, longitud total',
      etiquetaEn: 'Adult green iguana, total length',
      valorM: 1.45,
      eje: 'largo',
      tipoMedida: 'box3',
      tipo: 'real'
    },
    fileSizeBytes: 7968244,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Escultura emblemática de la Iguana modelada a mano en Blender con cresta bioluminiscente y topología anatómica en tiempo real.'
  },
  ARCHVIZ: {
    id: 'ARCHVIZ',
    title: 'Plato Arqueológico',
    category: 'Patrimonio Cultural & Arqueología',
    fileName: 'plato_arqueologico.glb',
    relativePath: 'assets/models/plato_arqueologico.glb',
    referencia: {
      etiqueta: 'Plato ceremonial arqueológico (estimado de diseño)',
      etiquetaEn: 'Ceremonial archaeological plate (design estimate)',
      valorM: 0.3,
      eje: 'largo',
      tipoMedida: 'box3',
      tipo: 'diseño'
    },
    fileSizeBytes: 225764,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Reconstrucción arqueológica de plato ceremonial con iconografía ancestral, pátina porosa y compresión DRACO aplicada en Blender.'
  },
  FUSION_CORE: {
    id: 'FUSION_CORE',
    title: 'Apartamento Retrofuturista',
    category: 'ArchViz Modular Concept',
    fileName: 'modapar.glb',
    relativePath: 'assets/models/modapar.glb',
    // Guardar unitScale calibrado aquí tras usar "Calibrar" con piso a piso 2.75 m
    unitScale: 1.0,
    referencia: {
      etiqueta: 'Edificio de 2 plantas, piso a piso 2.75 m',
      etiquetaEn: '2-story building, floor-to-floor 2.75 m',
      valorM: 2.75,
      eje: 'alto',
      tipoMedida: 'interna',
      tipo: 'real'
    },
    fileSizeBytes: 1633864,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Concepto de apartamento modular con arquitectura retrofuturista, grandes ventanales y compresión DRACO v1.5.6.'
  },
  MICROWAVE: {
    id: 'MICROWAVE',
    title: 'Microondas Futurista',
    category: 'Electrodoméstico Sci-Fi & Props',
    fileName: 'ftrmicrowave.glb',
    relativePath: 'assets/models/ftrmicrowave.glb',
    referencia: {
      etiqueta: 'Microondas de mostrador (estimado de diseño)',
      etiquetaEn: 'Countertop microwave (design estimate)',
      valorM: 0.52,
      eje: 'largo',
      tipoMedida: 'box3',
      tipo: 'diseño'
    },
    fileSizeBytes: 493796,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Unidad de microondas retrofuturista con interfaz digital táctil, cámara interna reforzada y acabado industrial.'
  },
  GARITA: {
    id: 'GARITA',
    title: 'Garita Histórica Sci-Fi',
    category: 'Patrimonio Cultural & ArchViz Prop',
    fileName: 'garita.glb',
    relativePath: 'assets/models/garita.glb',
    referencia: {
      etiqueta: 'Garita colonial española (altura exterior ref. NPS/HABS)',
      etiquetaEn: 'Spanish colonial sentry box (exterior height, NPS/HABS ref.)',
      valorM: 3.3,
      eje: 'alto',
      tipoMedida: 'box3',
      tipo: 'real'
    },
    fileSizeBytes: 4383428,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Garita emblemática de inspiración colonial puertorriqueña reconstruida con mampostería texturizada PBR y acabado clearcoat.'
  },
  ATM: {
    id: 'ATM',
    title: 'Terminal ATM / Ticket Machine',
    category: 'Hard Surface & Prop Urbano',
    fileName: 'newatm.glb',
    relativePath: 'assets/models/newatm.glb',
    referencia: {
      etiqueta: 'Terminal ATM / quiosco urbano (estimado de diseño)',
      etiquetaEn: 'ATM / urban kiosk terminal (design estimate)',
      valorM: 1.75,
      eje: 'alto',
      tipoMedida: 'box3',
      tipo: 'diseño'
    },
    fileSizeBytes: 529064,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Terminal interactiva multiservicio y cajero automático retrofuturista con ranuras holográficas, pantalla curva y 3 sets UDIM.'
  },
  ROBOT: {
    id: 'ROBOT',
    title: 'Robot Mecatrónico Y2K',
    category: 'Personaje & Droide Cibernético',
    fileName: 'y2krobo.glb',
    relativePath: 'assets/models/y2krobo.glb',
    referencia: {
      etiqueta: 'Robot mecatrónico Y2K, altura de diseño',
      etiquetaEn: 'Y2K mechatronic robot, design height',
      valorM: 1.8,
      eje: 'alto',
      tipoMedida: 'box3',
      tipo: 'diseño'
    },
    fileSizeBytes: 1753536,
    upAxis: 'Y',
    yawDeg: 0,
    description:
      'Droide bípedo estilizado estética Y2K modelado en 6 módulos desacoplables (brazos, manos, cabeza, cuello, torso, piernas) con juntas bioluminiscentes.'
  },
  FOUNTAIN: {
    id: 'FOUNTAIN',
    title: 'Fuente de Centro Comercial Muerto',
    category: 'ArchViz & Escenografía Liminal',
    fileName: 'mallfountain.glb',
    relativePath: 'assets/models/mallfountain.glb',
    referencia: {
      etiqueta: 'Fuente de centro comercial (estimado de diseño)',
      etiquetaEn: 'Mall fountain (design estimate)',
      valorM: 3.2,
      eje: 'largo',
      tipoMedida: 'box3',
      tipo: 'diseño'
    },
    fileSizeBytes: 1056640,
    upAxis: 'Y',
    yawDeg: 0,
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
