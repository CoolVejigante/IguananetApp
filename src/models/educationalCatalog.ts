/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Bilingual educational catalog and part-level learning knowledge base for IguanaNet 3D models.
 * Zero Three.js imports to keep bundle overhead minimal.
 */

import type { BuiltinModelId } from './registry';
import type { Language } from '../context/LanguageContext';

export interface LocalizedText {
  es: string;
  en: string;
}

export interface EngineeringTakeaway {
  label: LocalizedText;
  detail: LocalizedText;
}

export interface PartEducationRule {
  id: string;
  /** Case-insensitive substring or exact match patterns tested against raw Three.js mesh / node name */
  matchPatterns: string[];
  title: LocalizedText;
  role: LocalizedText;
  description: LocalizedText;
  materialNote: LocalizedText;
}

export interface ModelEducationProfile {
  id: BuiltinModelId;
  contextHeading: LocalizedText;
  storyText: LocalizedText;
  learningTip: LocalizedText;
  pipelineHighlights: EngineeringTakeaway[];
  partRules: PartEducationRule[];
}

export interface ResolvedPartEducation {
  title: string;
  role: string;
  description: string;
  materialNote: string;
  isCurated: boolean;
}

export interface InspectedPartSummary {
  /** Runtime mesh UUID or deterministic part id */
  id: string;
  /** Raw Three.js object name */
  rawName: string;
  /** Localized display title */
  title: string;
  /** Concise functional tag (e.g. Chasis, Cúpula, Sensor) */
  role: string;
  /** Detailed educational explanation */
  description: string;
  /** Material properties & PBR channels summary */
  materialSummary: string;
  /** Real normalized dimensions in meters (W x H x D) */
  dimensionsMeters: { x: number; y: number; z: number } | null;
  vertices: number;
  triangles: number;
  /** Center position in world coordinates for camera framing */
  centerWorld: { x: number; y: number; z: number } | null;
  /** Normalized height fraction [0..1] inside the model for spatial classification */
  normalizedY: number;
  /** True if part participates in vector explosion disassembly */
  canExplode: boolean;
}

export const MODEL_EDUCATION_CATALOG: Record<BuiltinModelId, ModelEducationProfile> = {
  TERMINAL: {
    id: 'TERMINAL',
    contextHeading: {
      es: 'Diseño Industrial Retrofuturista · Blender Hard-Surface',
      en: 'Retrofuturistic Industrial Design · Blender Hard-Surface'
    },
    storyText: {
      es: 'Inspirado en terminales portátiles tácticos de mediados de siglo XXI con nostalgia analógica. Su chasis compacto separa los actuadores laterales y el selector superior para inspección mecánica.',
      en: 'Inspired by tactical handheld terminals blending mid-21st-century ergonomics with analog hardware cues. Its modular chassis cleanly separates lateral actuators and the rotary selector for mechanical inspection.'
    },
    learningTip: {
      es: 'Haz clic sobre el chasis, los botones laterales o el selector superior en 3D, o activa Vista Explosionada para estudiar cómo encajan sus piezas.',
      en: 'Click the chassis, side buttons, or top rotary selector in 3D, or toggle Exploded View to see how its mechanical assembly fits together.'
    },
    pipelineHighlights: [
      {
        label: { es: 'Topología & Biseles', en: 'Topology & Bevels' },
        detail: {
          es: '1,712 triángulos con normado suave ponderado y chaflanes limpios para reflejos PBR sin baked normal pesado.',
          en: '1,712 triangles with clean weighted normals and crisp chamfers for PBR specular highlights without heavy normal maps.'
        }
      },
      {
        label: { es: 'Compresión WebGL', en: 'WebGL Compression' },
        detail: {
          es: 'GLB de 0.31 MB comprimido con DRACO v1.5.6, ideal para carga instantánea en redes móviles.',
          en: '0.31 MB GLB compressed with DRACO v1.5.6 for instant loading on mobile networks.'
        }
      },
      {
        label: { es: 'Anatomía Modular', en: 'Modular Anatomy' },
        detail: {
          es: '4 mallas separables en el GLB nativo más modo multicapa descompuesto con diodos y disipadores internos.',
          en: '4 separable meshes in the native GLB plus an extended multi-layer view exposing internal vacuum tubes and fins.'
        }
      }
    ],
    partRules: [
      {
        id: 'chassis',
        matchPatterns: ['cube.042', 'chasis', 'body', 'chassis'],
        title: { es: 'Chasis Principal Unibody', en: 'Titanium Unibody Chassis' },
        role: { es: 'Estructura Base', en: 'Core Structure' },
        description: {
          es: 'Bloque monocasco en acabado titanio oscuro que aloja el panel frontal y protege el núcleo electrónico.',
          en: 'Dark titanium monocoque shell housing the front display plane and shielding internal electronics.'
        },
        materialNote: { es: 'PBR titanio satinado + contraste de rugosidad', en: 'Satin titanium PBR + roughness contrast' }
      },
      {
        id: 'vol-btn',
        matchPatterns: ['cylinder.034', 'volumen', 'lower lateral button'],
        title: { es: 'Actuador Lateral Inferior', en: 'Lower Lateral Actuator' },
        role: { es: 'Control Táctil', en: 'Tactile Control' },
        description: {
          es: 'Botón cilíndrico moleteado en el flanco derecho diseñado para accionamiento a ciegas sin desviar la vista de la pantalla.',
          en: 'Knurled cylindrical button on the right flank engineered for blind tactile indexing without leaving the screen.'
        },
        materialNote: { es: 'Aleación anodizada de alta especularidad', en: 'High-specular anodized alloy' }
      },
      {
        id: 'pwr-btn',
        matchPatterns: ['cylinder.036', 'power', 'upper lateral button'],
        title: { es: 'Interruptor Lateral Superior', en: 'Upper Power Switch' },
        role: { es: 'Encendido / Bloqueo', en: 'Power / Lock' },
        description: {
          es: 'Módulo superior independiente desplazado radialmente en el despiece para mostrar la tolerancia del encastre lateral.',
          en: 'Independent upper switch separated radially during disassembly to expose side socket clearance.'
        },
        materialNote: { es: 'Acabado metálico cepillado', en: 'Brushed metallic finish' }
      },
      {
        id: 'dial',
        matchPatterns: ['cylinder.035', 'cylinder.037', 'selector', 'antenna', 'dial'],
        title: { es: 'Selector Giratorio & Antena', en: 'Rotary Selector & Antenna' },
        role: { es: 'Telemetría & Sintonía', en: 'Telemetry & Tuning' },
        description: {
          es: 'Corona superior multifunción que combina sintonización de frecuencia analógica con antena óptica retráctil.',
          en: 'Multifunction top crown combining analog frequency detents with an optical transceiver post.'
        },
        materialNote: { es: 'Metal/Roughness calibrado con reflejo de borde', en: 'Calibrated metal/roughness rim highlight' }
      },
      {
        id: 'screen',
        matchPatterns: ['screen', 'pantalla', 'display', 'oled'],
        title: { es: 'Display Táctil Curvo', en: 'Curved Touch Display' },
        role: { es: 'Interfaz Visual', en: 'Visual Interface' },
        description: {
          es: 'Superficie emisiva protegida por marco biselado con baja rugosidad para simular cristal dieléctrico.',
          en: 'Emissive display plane framed behind low-roughness glass to simulate an optical screen assembly.'
        },
        materialNote: { es: 'Emissive cian + roughness < 0.15', en: 'Cyan emissive + roughness < 0.15' }
      },
      {
        id: 'diode',
        matchPatterns: ['diodo', 'bulbo', 'filamento', 'tube', 'base diodo'],
        title: { es: 'Válvula de Vacío Retro', en: 'Retro Vacuum Diode' },
        role: { es: 'Etapa de Potencia', en: 'Power Stage' },
        description: {
          es: 'Banco de bulbos emisivos montados sobre zócalos de cobre para el modo de arquitectura interna multicapa.',
          en: 'Emissive vacuum tube array seated on copper sockets inside the multi-layer structural view.'
        },
        materialNote: { es: 'Vidrio transmisivo + filamento emisivo', en: 'Transmissive glass + emissive filament' }
      },
      {
        id: 'fin',
        matchPatterns: ['aleta', 'fin', 'disipadora'],
        title: { es: 'Aleta Disipadora Térmica', en: 'Thermal Dissipation Fin' },
        role: { es: 'Gestión Térmica', en: 'Thermal Management' },
        description: {
          es: 'Láminas paralelas ubicadas en la parte posterior para maximizar la convección pasiva del procesador.',
          en: 'Parallel rear cooling fins engineered to maximize passive convective heat dissipation.'
        },
        materialNote: { es: 'Aleación conductiva anodizada', en: 'Conductive anodized alloy' }
      }
    ]
  },

  DRONE: {
    id: 'DRONE',
    contextHeading: {
      es: 'Escultura Orgánica & Mascota Emblemática de Iguana3D',
      en: 'Organic Sculpture & Signature Mascot of Iguana3D'
    },
    storyText: {
      es: 'Pieza insignia del estudio concebida en Humacao, Puerto Rico. Combina anatomía reptiliana fiel (cresta dorsal, papada y cola articulada) con un acabado bioluminiscente listo para motor en tiempo real.',
      en: 'Signature studio centerpiece crafted in Humacao, Puerto Rico. Merges faithful reptilian anatomy (dorsal crest, dewlap, and coiled tail) with a real-time bioluminescent finish.'
    },
    learningTip: {
      es: 'Explora la silueta en Wireframe o usa la herramienta MEDIR sobre la cabeza, cresta y cola para inspeccionar su densidad orgánica de ~68k triángulos.',
      en: 'Switch to Wireframe or use MEASURE across the crest, torso, and tail to examine how the ~68k-triangle organic mesh holds silhouette curves.'
    },
    pipelineHighlights: [
      {
        label: { es: 'Malla Unificada', en: 'Single-Mesh Skin' },
        detail: {
          es: 'Escultura continua de 36,991 vértices sin costuras visibles, optimizada para deformación y sombreado orgánico.',
          en: 'Continuous 36,991-vertex seamless sculpt optimized for smooth silhouette curvature and real-time shading.'
        }
      },
      {
        label: { es: 'Dual-Coat PBR', en: 'Dual-Coat PBR' },
        detail: {
          es: 'Respuesta especular diferenciada entre escamas dorsales satinadas y acentos bioluminiscentes.',
          en: 'Micro-facet specular separation between satin dermal scales and glowing crest accents.'
        }
      },
      {
        label: { es: 'Peso de Archivo', en: 'Asset Footprint' },
        detail: {
          es: '7.60 MB con compresión DRACO; incluye confirmación segura en dispositivos móviles antes de descargar.',
          en: '7.60 MB with DRACO compression; protected with a mobile confirmation gate before download.'
        }
      }
    ],
    partRules: [
      {
        id: 'iguana-body',
        matchPatterns: ['cl_cola', 'iguana', 'cola'],
        title: { es: 'Escultura Completa · Iguana Cibernética', en: 'Full Sculpt · Cybernetic Iguana' },
        role: { es: 'Malla Orgánica Única', en: 'Single Organic Mesh' },
        description: {
          es: 'Cuerpo completo integrado en una única piel poligonal: cresta espinal, extremidades digitígradas y cola curvada en equilibrio.',
          en: 'Complete body fused into one continuous polygonal skin: dorsal spines, clawed limbs, and balanced curving tail.'
        },
        materialNote: { es: 'PBR Dual-Coat anodizado con especularidad micro-faceta', en: 'Anodized Dual-Coat PBR with micro-facet specular' }
      }
    ]
  },

  ARCHVIZ: {
    id: 'ARCHVIZ',
    contextHeading: {
      es: 'Patrimonio Cultural & Fotogrametría Optimizada',
      en: 'Cultural Heritage & Optimized Photogrammetry'
    },
    storyText: {
      es: 'Reconstrucción tridimensional de un plato ceremonial arqueológico inspirado en cerámica ancestral del Caribe. Diseñado para exhibición museográfica ligera en navegadores web y realidad aumentada.',
      en: '3D reconstruction of a ceremonial archaeological plate inspired by ancestral Caribbean pottery, engineered for ultra-fast museum web exhibits and mobile AR.'
    },
    learningTip: {
      es: 'Observa cómo con apenas 256 triángulos y mapas PBR bien calibrados logra volumen cerámico convincente a un peso mínimo de 0.22 MB.',
      en: 'Notice how just 256 triangles paired with calibrated PBR clay maps deliver convincing ceramic relief at a 0.22 MB footprint.'
    },
    pipelineHighlights: [
      {
        label: { es: 'Presupuesto Ultra-Ligero', en: 'Ultra-Light Budget' },
        detail: {
          es: 'Solo 256 triángulos y 1 llamada Draw Call: cumple holgadamente el estándar Khronos WebAR / E-Commerce.',
          en: 'Only 256 triangles and 1 Draw Call—passes Khronos WebAR / E-Commerce budgets with headroom to spare.'
        }
      },
      {
        label: { es: 'Micro-Rugosidad Cerámica', en: 'Ceramic Micro-Roughness' },
        detail: {
          es: 'La rugosidad variable diferencia la arcilla porosa del barniz mineral original y la pátina de desgaste.',
          en: 'Spatially varying roughness separates porous terracotta clay from mineral slip and aged patina.'
        }
      }
    ],
    partRules: [
      {
        id: 'plate-vessel',
        matchPatterns: ['vert', 'plato', 'cuenco'],
        title: { es: 'Vasija Ceremonial de Arcilla', en: 'Ceremonial Clay Vessel' },
        role: { es: 'Pieza Arqueológica', en: 'Heritage Artifact' },
        description: {
          es: 'Perfil cóncavo de revolución con borde engrosado e iconografía grabada en el fondo interior del plato.',
          en: 'Turned concave silhouette featuring a reinforced rim and carved ancestral iconography inside the basin.'
        },
        materialNote: { es: 'Material cerámico poroso PBR + compresión DRACO', en: 'Porous ceramic PBR + DRACO compression' }
      }
    ]
  },

  FUSION_CORE: {
    id: 'FUSION_CORE',
    contextHeading: {
      es: 'Visualización Arquitectónica Modular (ArchViz)',
      en: 'Modular Architectural Visualization (ArchViz)'
    },
    storyText: {
      es: 'Vivienda habitacional modular con voladizos brutalistas y amplios ventanales concebida para recorridos WebGL en tiempo real sin necesidad de render offline.',
      en: 'Modular residential pavilion featuring cantilevered brutalist volumes and sweeping glazing built for real-time WebGL walkthroughs.'
    },
    learningTip: {
      es: 'El archivo contiene 30 bloques arquitectónicos: haz clic sobre muros, losas, marcos o mobiliario y usa el despiece o Modo Capas para estudiar su estructura.',
      en: 'This model holds 30 architectural blocks: click walls, slabs, framing, or fixtures and pull the Exploded View slider or Layers Mode to dissect the building.'
    },
    pipelineHighlights: [
      {
        label: { es: '30 Bloques Modulares', en: '30 Modular Blocks' },
        detail: {
          es: 'División en módulos constructivos (losa, volúmenes, pilares y cerramientos) lista para configuradores interactivos.',
          en: 'Segmented into structural slabs, walls, columns, and glazing for interactive ArchViz configurators.'
        }
      },
      {
        label: { es: 'Eficiencia Espacial', en: 'Spatial Efficiency' },
        detail: {
          es: '5,556 triángulos comprimidos en 1.56 MB con iluminación ambiental RoomEnvironment ACES Filmic.',
          en: '5,556 triangles compressed into 1.56 MB lit with ACES Filmic RoomEnvironment reflections.'
        }
      }
    ],
    partRules: [
      {
        id: 'slab',
        matchPatterns: ['slab', 'cimentacion'],
        title: { es: 'Losa de Cimentación & Plataforma', en: 'Foundation Slab & Plinth' },
        role: { es: 'Cimentación', en: 'Foundation' },
        description: {
          es: 'Base estructural de hormigón que ancla el pabellón y distribuye las cargas de las columnas.',
          en: 'Reinforced concrete plinth anchoring the pavilion and distributing column loads.'
        },
        materialNote: { es: 'Concreto arquitectónico mate PBR', en: 'Matte architectural concrete PBR' }
      },
      {
        id: 'glass',
        matchPatterns: ['glass', 'vidrio'],
        title: { es: 'Muro Cortina Panorámico', en: 'Panoramic Glass Curtain Wall' },
        role: { es: 'Cerramiento Acristalado', en: 'Glazing Envelope' },
        description: {
          es: 'Paños vidriados de alta transparencia que conectan el interior habitable con el paisaje exterior.',
          en: 'High-clarity glazing panels opening the interior living bay to panoramic light.'
        },
        materialNote: { es: 'Dieléctrico transmisivo PBR (transmission 0.9)', en: 'Transmissive dielectric glass (transmission 0.9)' }
      },
      {
        id: 'col',
        matchPatterns: ['col', 'pilar'],
        title: { es: 'Pilar Estructural Cantilever', en: 'Structural Cantilever Column' },
        role: { es: 'Soporte Vertical', en: 'Vertical Support' },
        description: {
          es: 'Columna portante que sostiene el volumen superior en voladizo librando el perímetro acristalado.',
          en: 'Load-bearing column supporting the upper cantilevered deck clear of the perimeter glazing.'
        },
        materialNote: { es: 'Acero / cobre estructural satinado', en: 'Satin structural alloy' }
      },
      {
        id: 'louver',
        matchPatterns: ['louver', 'pergola'],
        title: { es: 'Celosía Solar / Pérgola', en: 'Solar Shading Louvers' },
        role: { es: 'Control Solar', en: 'Solar Control' },
        description: {
          es: 'Lamas superiores orientadas para tamizar la radiación solar directa manteniendo ventilación cruzada.',
          en: 'Overhead fins calibrated to diffuse harsh sunlight while keeping cross-ventilation open.'
        },
        materialNote: { es: 'Aluminio anodizado arquitectónico', en: 'Anodized architectural aluminum' }
      }
    ]
  },

  MICROWAVE: {
    id: 'MICROWAVE',
    contextHeading: {
      es: 'Electrodoméstico Sci-Fi · Detalle Mecánico Multi-Pieza',
      en: 'Sci-Fi Appliance · Multi-Part Mechanical Assembly'
    },
    storyText: {
      es: 'Microondas de cocina retrofuturista diseñado como prop interactivo de interiores. Combina carcasa reforzada, puerta frontal, plato interno y tornillería/biseles modelados en 41 sub-mallas separables.',
      en: 'Retro-futuristic kitchen microwave engineered as an interactive interior prop, combining a armored housing, hinged door, internal cavity, and 41 separable detail meshes.'
    },
    learningTip: {
      es: 'Haz clic en la puerta, el panel táctil o el cuerpo principal y desliza la Vista Explosionada para ver los 41 componentes en capas.',
      en: 'Click the front door, control keypad, or main housing and drag Exploded View to expand all 41 sub-components outward.'
    },
    pipelineHighlights: [
      {
        label: { es: 'Alta Granularidad (41 Mallas)', en: 'High Granularity (41 Meshes)' },
        detail: {
          es: 'Permite animar puertas, diales y bandejas de forma independiente o estudiar ensamblajes en tiempo real.',
          en: 'Supports independent door, dial, and tray kinematics or exploded assembly inspection.'
        }
      },
      {
        label: { es: 'Apenas 0.47 MB GLB', en: 'Only 0.47 MB GLB' },
        detail: {
          es: '8,960 triángulos totales comprimidos mediante glTF-Transform + DRACO v1.5.6.',
          en: '8,960 total triangles packed into 0.47 MB via glTF-Transform + DRACO v1.5.6.'
        }
      }
    ],
    partRules: [
      {
        id: 'mw-door',
        matchPatterns: ['microwave.001', 'puerta', 'door'],
        title: { es: 'Puerta Frontal Blindada', en: 'Armored Front Door' },
        role: { es: 'Acceso a Cavidad', en: 'Chamber Closure' },
        description: {
          es: 'Ensamblaje frontal abisagrado con mirilla visor y junta de sellado perimetral.',
          en: 'Hinged front door assembly featuring viewing window bezel and perimeter seal.'
        },
        materialNote: { es: 'PBR metalizado + vidrio tintado', en: 'Metallic PBR + tinted glass' }
      },
      {
        id: 'mw-panel',
        matchPatterns: ['microwave.002', 'microwave.003', 'panel', 'dial'],
        title: { es: 'Consola de Control & Diales', en: 'Control Console & Dials' },
        role: { es: 'Interfaz de Usuario', en: 'User Interface' },
        description: {
          es: 'Panel digital lateral con selectores de potencia, temporizador y lectura luminosa.',
          en: 'Side digital interface cluster housing power selectors, timer controls, and emissive indicators.'
        },
        materialNote: { es: 'PBR oscuro + acentos emisivos', en: 'Dark matte PBR + emissive readout' }
      }
    ]
  },

  GARITA: {
    id: 'GARITA',
    contextHeading: {
      es: 'Patrimonio Histórico de Puerto Rico · Reinterpretación Sci-Fi',
      en: 'Puerto Rican Cultural Heritage · Sci-Fi Reinterpretation'
    },
    storyText: {
      es: 'Inspirada en las emblemáticas garitas de vigilancia colonial del Viejo San Juan (El Morro / San Cristóbal). Reconstruida en dos bloques principales —cúpula superior y cuerpo cilíndrico con aspilleras— con acabado Clearcoat.',
      en: 'Inspired by the iconic colonial sentry boxes (garitas) of Old San Juan, Puerto Rico. Built in two key architectural modules—domed roof cap and cylindrical loophole tower—with glossy clearcoat PBR.'
    },
    learningTip: {
      es: 'Haz clic en la cúpula superior o en el cuerpo base para compararlos en tamaño real y observar cómo el Clearcoat realza la piedra histórica.',
      en: 'Click either the upper dome or the main tower base to inspect their individual dimensions and observe how PBR clearcoat catches studio light.'
    },
    pipelineHighlights: [
      {
        label: { es: '2 Bloques Históricos', en: '2 Historic Modules' },
        detail: {
          es: 'Cúpula cónica superior y fuste con aspilleras defensivas modelados en 4,976 triángulos (4.18 MB).',
          en: 'Conical watchtower dome and loophole cylinder crafted cleanly in 4,976 triangles (4.18 MB).'
        }
      },
      {
        label: { es: 'KHR_materials_clearcoat', en: 'KHR_materials_clearcoat' },
        detail: {
          es: 'Capa barnizada transparente sobre la mampostería para unir estética patrimonial con acabados futuristas.',
          en: 'Physical clearcoat layer bridging weathered colonial masonry textures with crisp sci-fi highlights.'
        }
      }
    ],
    partRules: [
      {
        id: 'garita-dome',
        matchPatterns: ['pcylinder', 'cupula', 'dome'],
        title: { es: 'Cúpula Abovedada & Pináculo', en: 'Vaulted Dome & Pinnacle' },
        role: { es: 'Remate Superior', en: 'Roof Crown' },
        description: {
          es: 'Techumbre cónica característica de las garitas costeras puertorriqueñas, coronada por un pináculo torneado.',
          en: 'Iconic conical stone roof of Puerto Rican coastal sentry boxes topped with a turned finial.'
        },
        materialNote: { es: 'Mampostería texturizada + capa Clearcoat', en: 'Textured masonry + Clearcoat layer' }
      },
      {
        id: 'garita-body',
        matchPatterns: ['polysurface', 'muro', 'base'],
        title: { es: 'Torreón Cilíndrico & Aspilleras', en: 'Cylindrical Tower & Loopholes' },
        role: { es: 'Cuerpo Principal', en: 'Watchtower Body' },
        description: {
          es: 'Volumen envolvente con troneras estrechas hacia el mar diseñadas para vigilar la bahía con máxima cobertura.',
          en: 'Thick curved parapet featuring narrow lookout slits facing the sea to protect sentries.'
        },
        materialNote: { es: 'PBR Albedo + Normal + Roughness 2K', en: '2K BaseColor, Normal & Roughness PBR' }
      }
    ]
  },

  ATM: {
    id: 'ATM',
    contextHeading: {
      es: 'Prop Urbano Hard-Surface · Pipeline UDIM de Alta Fidelidad',
      en: 'Hard-Surface Urban Prop · High-Fidelity UDIM Pipeline'
    },
    storyText: {
      es: 'Quiosco dispensador de boletos y cajero automático retrofuturista pensado para escenas urbanas nocturnas. Emplea 3 sets de materiales/UDIM diferenciados sobre una sola malla eficiente.',
      en: 'Retro-futuristic ticket kiosk and ATM crafted for nocturnal urban scenes. Packs 3 distinct material/UDIM sets onto a single unified hard-surface mesh.'
    },
    learningTip: {
      es: 'Usa la herramienta MEDIR para comprobar la altura ergonómica del teclado y la pantalla respecto a la barra de referencia de 1.00 m.',
      en: 'Use the MEASURE tool to verify keypad and curved display ergonomics relative to the 1.00 m pedestal scale bar.'
    },
    pipelineHighlights: [
      {
        label: { es: '3 Sets de Material / UDIM', en: '3 Material / UDIM Sets' },
        detail: {
          es: 'Separa el chasis industrial, el cristal de interfaz y las ranuras emisivas sin fragmentar la geometría.',
          en: 'Separates industrial cabinet paint, curved screen glazing, and backlit card slots without splitting geometry.'
        }
      },
      {
        label: { es: '4,821 Triángulos', en: '4,821 Triangles' },
        detail: {
          es: 'Silueta limpia lista para Unreal Engine, Unity o streaming WebGL en 0.50 MB.',
          en: 'Clean silhouette ready for Unreal Engine, Unity, or WebGL streaming at 0.50 MB.'
        }
      }
    ],
    partRules: [
      {
        id: 'atm-unit',
        matchPatterns: ['atmticketmachine', 'atm', 'ticket'],
        title: { es: 'Monolito Terminal ATM', en: 'ATM Terminal Monolith' },
        role: { es: 'Quiosco Multiservicio', en: 'Multi-Service Kiosk' },
        description: {
          es: 'Cabina integral con visera antirreflejo, pantalla curva, teclado numérico empotrado y dispensador inferior de boletos.',
          en: 'Integrated cabinet housing an anti-glare hood, curved display, recessed keypad, and lower ticket chute.'
        },
        materialNote: { es: '3x UDIM Sets + KHR_materials_transmission', en: '3x UDIM Sets + KHR_materials_transmission' }
      }
    ]
  },

  ROBOT: {
    id: 'ROBOT',
    contextHeading: {
      es: 'Personaje Robótico Y2K · Ensamblaje en 6 Módulos',
      en: 'Y2K Mechatronic Character · 6-Module Assembly'
    },
    storyText: {
      es: 'Droide bípedo estilizado con estética retro-tech de cambio de milenio. Cada grupo anatómico (cabeza, cuello, torso, brazos, manos y piernas) está separado limpiamente para animación y despiece didáctico.',
      en: 'Stylized bipedal droid inspired by turn-of-the-millennium Y2K tech aesthetics. Every anatomical group (head, neck, torso, arms, hands, and legs) is cleanly separated for rigging and exploded inspection.'
    },
    learningTip: {
      es: 'Haz clic en Cabeza, Cuello, Torso, Brazos, Manos o Piernas y activa Vista Explosionada para ver cómo se ensamblan los 6 módulos.',
      en: 'Click Head, Neck, Torso, Arms, Hands, or Legs and toggle Exploded View to examine all 6 detachable modules.'
    },
    pipelineHighlights: [
      {
        label: { es: '6 Módulos Listos para Rig', en: '6 Rig-Ready Modules' },
        detail: {
          es: 'Nodos nombrados con jerarquía clara (head, neck, torso, arms, hands, legs and feet) sin transformaciones sucias.',
          en: 'Clearly named anatomical nodes (head, neck, torso, arms, hands, legs and feet) engineered for clean pivoting.'
        }
      },
      {
        label: { es: 'Colores de Vértice + PBR 4K', en: 'Vertex Color + 4K PBR' },
        detail: {
          es: 'Combina detalle de textura con sombreado de juntas bioluminiscentes; verifica el límite de textura bajo distintos perfiles Khronos.',
          en: 'Combines high-res texture detail with glowing joints—test how texture caps behave across Khronos audit profiles.'
        }
      }
    ],
    partRules: [
      {
        id: 'robo-head',
        matchPatterns: ['head', 'cabeza'],
        title: { es: 'Módulo Craneal & Óptica Y2K', en: 'Cranial Module & Y2K Optics' },
        role: { es: 'Sensores & Visor', en: 'Sensors & Visor' },
        description: {
          es: 'Carcasa cefálica redondeada con visor frontal expresivo y receptores auditivos laterales.',
          en: 'Curved cranial shell housing an expressive frontal visor and dual side acoustic pods.'
        },
        materialNote: { es: 'Carcasa glossy Y2K + visor emisivo', en: 'Glossy Y2K shell + emissive visor' }
      },
      {
        id: 'robo-neck',
        matchPatterns: ['neck', 'cuello'],
        title: { es: 'Columna Cervical Articulada', en: 'Articulated Cervical Neck' },
        role: { es: 'Rotación Craneal', en: 'Head Pivot' },
        description: {
          es: 'Actuador cilíndrico central que conecta la cabeza al torso permitiendo paneo e inclinación.',
          en: 'Central pivot actuator linking head and torso for smooth pan-and-tilt articulation.'
        },
        materialNote: { es: 'Acero oscuro mecánico', en: 'Dark mechanical steel' }
      },
      {
        id: 'robo-torso',
        matchPatterns: ['torso'],
        title: { es: 'Chasis Central & Núcleo', en: 'Central Torso Chassis' },
        role: { es: 'Núcleo Estructural', en: 'Core Structural Hub' },
        description: {
          es: 'Pecho blindado que actúa como punto de anclaje central durante la vista explosionada.',
          en: 'Armored chest core serving as the fixed anchor origin during exploded assembly.'
        },
        materialNote: { es: 'PBR Dual-Vertex Color + juntas lumínicas', en: 'Dual-Vertex Color PBR + glowing seams' }
      },
      {
        id: 'robo-arms',
        matchPatterns: ['arm', 'brazo'],
        title: { es: 'Extremidades Superiores (Brazos)', en: 'Upper Limbs (Arms)' },
        role: { es: 'Articulación Hombro/Codo', en: 'Shoulder & Elbow Rig' },
        description: {
          es: 'Hombros acampanados y antebrazos modulares con proporciones estilizadas de silueta Y2K.',
          en: 'Flared pauldrons and modular forearms sculpted with stylized Y2K silhouette weight.'
        },
        materialNote: { es: 'Armadura policromada PBR', en: 'Polychrome armor PBR' }
      },
      {
        id: 'robo-hands',
        matchPatterns: ['hand', 'mano'],
        title: { es: 'Efectores Finales (Manos)', en: 'End Effectors (Hands)' },
        role: { es: 'Manipulación', en: 'Manipulation' },
        description: {
          es: 'Guanteletes mecánicos independientes separados del antebrazo para permitir reemplazo de herramientas.',
          en: 'Detachable mechanical gauntlets isolated from forearms for modular tool swapping.'
        },
        materialNote: { es: 'Aleación articulada de alta definición', en: 'Articulated high-detail alloy' }
      },
      {
        id: 'robo-legs',
        matchPatterns: ['leg', 'feet', 'pierna', 'pie'],
        title: { es: 'Tren de Locomoción & Pies', en: 'Locomotion Legs & Feet' },
        role: { es: 'Base & Estabilidad', en: 'Stance & Balance' },
        description: {
          es: 'Piernas estilizadas de base ancha que equilibran el centro de gravedad sobre el pedestal.',
          en: 'Wide-stance stylized boots anchoring the robot center of gravity cleanly onto the ground plane.'
        },
        materialNote: { es: 'Acabado industrial resistente al desgaste', en: 'Wear-resistant industrial coat' }
      }
    ]
  },

  FOUNTAIN: {
    id: 'FOUNTAIN',
    contextHeading: {
      es: 'Escenografía Liminal · Centro Comercial Retro de los 90',
      en: 'Liminal Scenery · 90s Dead Mall Atrium'
    },
    storyText: {
      es: 'Pieza arquitectónica de escenografía liminal evocando las fuentes centrales de atrios comerciales de los años 90. Combina 16 módulos de mampostería turquesa, pileta escalonada coral y columnas centrales.',
      en: 'Atmospheric liminal environment piece evoking 1990s shopping mall atriums. Built from 16 modular pieces pairing turquoise stone curbing, a stepped coral basin, and central columns.'
    },
    learningTip: {
      es: 'Haz clic en los escalones del brocal, el espejo central o las columnas y separa los 16 bloques con Vista Explosionada.',
      en: 'Click any curb block, stepped basin tier, or central column and expand all 16 pieces using Exploded View.'
    },
    pipelineHighlights: [
      {
        label: { es: 'Ultra-Eficiente (844 Tris)', en: 'Ultra-Efficient (844 Tris)' },
        detail: {
          es: 'Geometría arquitectónica limpia pensada como kit de escenario de fondo con impacto mínimo en GPU.',
          en: 'Crisp modular geometry engineered as a zero-overhead environment centerpiece.'
        }
      },
      {
        label: { es: 'Paleta Pastel/Industrial', en: 'Retro Pastel/Metal Palette' },
        detail: {
          es: 'Contraste cromático entre piedra turquesa, terracota coral y pilares oscuros metálicos PBR.',
          en: 'Deliberate material contrast pairing turquoise stone, coral tile tiers, and dark metallic pillars.'
        }
      }
    ],
    partRules: [
      {
        id: 'fountain-tier',
        matchPatterns: ['pcube50', 'brocal', 'pileta'],
        title: { es: 'Módulo de Fuente Escalonada', en: 'Stepped Fountain Module' },
        role: { es: 'Arquitectura de Atrio', en: 'Atrium Architecture' },
        description: {
          es: 'Bloque perimetral o columna monolítica perteneciente al sistema modular de la fuente central.',
          en: 'Perimeter curb segment or central monolith belonging to the modular atrium fountain kit.'
        },
        materialNote: { es: 'Piedra turquesa y metal PBR (DRACO)', en: 'Turquoise stone & metal PBR (DRACO)' }
      }
    ]
  }
};

export function resolvePartEducation(params: {
  modelId: BuiltinModelId;
  isUploaded: boolean;
  rawName: string;
  index: number;
  totalParts: number;
  normalizedY: number;
  language: Language;
}): ResolvedPartEducation {
  const { modelId, isUploaded, rawName, index, totalParts, normalizedY, language } = params;
  const cleanRaw = rawName.trim();
  const lower = cleanRaw.toLowerCase();

  if (!isUploaded) {
    const modelProfile = MODEL_EDUCATION_CATALOG[modelId];
    for (const rule of modelProfile.partRules) {
      if (rule.matchPatterns.some((pat) => lower.includes(pat.toLowerCase()))) {
        // Disambiguate repeated indexed meshes (like microwave 41 blocks or apartment 30 blocks or fountain 16 cubes)
        let suffix = '';
        if (totalParts > 6 && (modelId === 'MICROWAVE' || modelId === 'FUSION_CORE' || modelId === 'FOUNTAIN')) {
          const zone =
            normalizedY >= 0.66
              ? language === 'es'
                ? 'Nivel Superior'
                : 'Upper Tier'
              : normalizedY >= 0.33
                ? language === 'es'
                  ? 'Nivel Medio'
                  : 'Mid Tier'
                : language === 'es'
                  ? 'Base / Inferior'
                  : 'Lower Base';
          suffix = ` #${index + 1} (${zone})`;
        }
        return {
          title: `${rule.title[language]}${suffix}`,
          role: rule.role[language],
          description: rule.description[language],
          materialNote: rule.materialNote[language],
          isCurated: true
        };
      }
    }

    // Spatial contextual fallback for multi-part built-in GLBs whose mesh names are numeric (e.g. modapar.012, futuristicmicrowave.025)
    const zoneLabel =
      normalizedY >= 0.66
        ? language === 'es'
          ? 'Sección Superior'
          : 'Upper Section'
        : normalizedY >= 0.33
          ? language === 'es'
            ? 'Cuerpo Intermedio'
            : 'Mid Assembly'
          : language === 'es'
            ? 'Base Estructural'
            : 'Structural Base';

    if (modelId === 'MICROWAVE') {
      return {
        title: `${language === 'es' ? 'Sub-ensamble Microondas' : 'Microwave Sub-Assembly'} #${index + 1}`,
        role: zoneLabel,
        description:
          language === 'es'
            ? 'Componente geométrico independiente de la carcasa o cámara del microondas sci-fi; puedes separarlo en la Vista Explosionada o medir sus cotas exactas.'
            : 'Independent housing, trim, or chamber sub-mesh of the sci-fi microwave; inspect its clearance with Exploded View or Measure.',
        materialNote: language === 'es' ? 'PBR Metal/Roughness 2K + Emissive' : '2K Metal/Roughness PBR + Emissive',
        isCurated: true
      };
    }

    if (modelId === 'FUSION_CORE') {
      return {
        title: `${language === 'es' ? 'Módulo Arquitectónico' : 'Architectural Module'} #${index + 1}`,
        role: zoneLabel,
        description:
          language === 'es'
            ? 'Elemento constructivo del apartamento retrofuturista (muro, losa, marco o mobiliario integrado) mapeado al espacio real en metros.'
            : 'Structural or envelope module inside the retrofuturistic apartment mapped to real-world meter scale.',
        materialNote: language === 'es' ? 'Concreto, metal y vidrio dieléctrico PBR' : 'Concrete, metal & dielectric glass PBR',
        isCurated: true
      };
    }

    if (modelId === 'FOUNTAIN') {
      return {
        title: `${language === 'es' ? 'Bloque de Fuente' : 'Fountain Block'} #${index + 1}`,
        role: zoneLabel,
        description:
          language === 'es'
            ? 'Segmento modular del atrio liminal: brocal de piedra turquesa, escalón coral o fuste central.'
            : 'Modular segment of the liminal mall fountain: turquoise stone curb, coral step, or central column.',
        materialNote: language === 'es' ? 'PBR 2K (BaseColor, Normal, Metallic-Roughness)' : '2K PBR (BaseColor, Normal, Metallic-Roughness)',
        isCurated: true
      };
    }
  }

  // Fallback for user-uploaded .GLB / .GLTF / .OBJ / .STL models
  const fallbackTitle = cleanRaw || (language === 'es' ? `Malla #${index + 1}` : `Mesh #${index + 1}`);
  const fallbackZone =
    normalizedY >= 0.66
      ? language === 'es'
        ? 'Zona Alta'
        : 'Upper Zone'
      : normalizedY >= 0.33
        ? language === 'es'
          ? 'Zona Central'
          : 'Center Zone'
        : language === 'es'
          ? 'Zona Baja'
          : 'Base Zone';

  return {
    title: fallbackTitle,
    role: fallbackZone,
    description:
      language === 'es'
        ? `Sub-malla detectada automáticamente dentro del archivo cargado. Su caja envolvente y conteo poligonal te permiten validar si la pieza cumple tu presupuesto.`
        : `Automatically detected sub-mesh inside the uploaded asset. Inspect its bounding box and polygon count to verify asset budgeting.`,
    materialNote: language === 'es' ? 'Material inspeccionado en tiempo real' : 'Live inspected material properties',
    isCurated: false
  };
}
