/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Multi-Pipeline 3D Production Environments & Software Optimization Briefs
 *
 * Replaces generic fictional briefs with real-world pipeline scenarios across:
 * 1. WebGL Interactive (Three.js/R3F, Web Planner, WebAR)
 * 2. 3D Web Banners & Mobile Ads
 * 3. Game Engines (Unreal Engine 5, Godot 4, Unity URP/HDRP)
 * 4. ArchViz, Offline Renderers & VFX (Blender Cycles/Eevee, Revit + Enscape/Twinmotion/Lumion, V-Ray/Corona, Arnold)
 * 5. 3D Printing & Additive Manufacturing (FDM Filament, SLA Precision Resin)
 */

import {
  AUDIT_PROFILES,
  AuditBudgetProfile,
  AuditProfileId,
  BYTES_PER_MB
} from './audit/profiles';
import {
  AssetAuditMetrics,
  AuditCriterionResult,
  AuditCriterionStatus,
  AuditEvaluation,
  AuditGlobalVerdict,
  evaluate
} from './audit/evaluate';
import { AssetTopologyProbe } from './audit/meshProbe';

export type ClientBriefId =
  | 'webgl_realtime'
  | 'banner_display'
  | 'game_engines'
  | 'archviz_offline_vfx'
  | 'printing_3d';

export type SoftwarePresetId =
  | 'three_r3f_hero'
  | 'web_planner_multi'
  | 'webar_quicklook'
  | 'khronos_banner'
  | 'playable_social'
  | 'unreal_engine_5'
  | 'godot_4'
  | 'unity_urp_hdrp'
  | 'blender_cycles_eevee'
  | 'revit_twinmotion_lumion'
  | 'vray_corona'
  | 'arnold_vfx'
  | 'fdm_filament'
  | 'sla_resin';

export type BriefModelKey =
  | 'TERMINAL'
  | 'DRONE'
  | 'ARCHVIZ'
  | 'FUSION_CORE'
  | 'MICROWAVE'
  | 'GARITA'
  | 'ATM'
  | 'ROBOT'
  | 'FOUNTAIN';

export type BriefCriterionKey =
  | 'fileSizeBytes'
  | 'triangles'
  | 'drawCalls'
  | 'maxTextureResolution'
  | 'gltfErrors';

export type CriterionRelevance = 'enforced' | 'advisory' | 'not_applicable';

export interface SoftwarePreset {
  id: SoftwarePresetId;
  labelEs: string;
  labelEn: string;
  shortTag: string;
  targetFormats: string;
  summaryEs: string;
  summaryEn: string;
  shaderWorkflowEs: string;
  shaderWorkflowEn: string;
  referenceProfileId: AuditProfileId;
  budgetProfile: AuditBudgetProfile<ClientBriefId>;
  criteriaRelevance: Record<BriefCriterionKey, CriterionRelevance>;
  requireWatertight?: boolean;
  recommendedPrintBoxMm?: { x: number; y: number; z: number };
  exportChecklistEs: readonly string[];
  exportChecklistEn: readonly string[];
}

export interface ClientBriefScenario {
  id: ClientBriefId;
  isFictional: true;
  fictionalTagEs: string;
  fictionalTagEn: string;
  titleEs: string;
  titleEn: string;
  sectorEs: string;
  sectorEn: string;
  contextEs: string;
  contextEn: string;
  usageNoteEs: string;
  usageNoteEn: string;
  referenceProfileId: AuditProfileId;
  budgetProfile: AuditBudgetProfile<ClientBriefId>;
  presets: readonly SoftwarePreset[];
  defaultPresetId: SoftwarePresetId;
  suggestedModelIds: readonly BriefModelKey[];
}

export interface BriefDiagnosticItem {
  criterion: BriefCriterionKey | 'topology' | 'materials' | 'scale';
  status: AuditCriterionStatus;
  measuredLabelEs: string;
  measuredLabelEn: string;
  limitLabelEs: string;
  limitLabelEn: string;
  causeEs: string;
  causeEn: string;
  artistFixEs: string;
  artistFixEn: string;
}

export interface TopologyCheckSummary {
  id: 'meshCount' | 'materials' | 'uvMaps' | 'manifold' | 'scale';
  labelEs: string;
  labelEn: string;
  valueEs: string;
  valueEn: string;
  status: 'ok' | 'warn' | 'fail' | 'info';
}

export type BriefVerdict = 'compliant' | 'non_compliant' | 'pending';

export interface BriefEvaluationSummary {
  briefId: ClientBriefId;
  presetId: SoftwarePresetId;
  preset: SoftwarePreset;
  verdict: BriefVerdict;
  hasWarnings: boolean;
  evaluation: AuditEvaluation<ClientBriefId>;
  criteriaRelevance: Record<BriefCriterionKey, CriterionRelevance>;
  diagnostics: BriefDiagnosticItem[];
  topologyChecks: TopologyCheckSummary[];
  unmeasuredCriteria: BriefCriterionKey[];
}

const ALL_ENFORCED: Record<BriefCriterionKey, CriterionRelevance> = {
  fileSizeBytes: 'enforced',
  triangles: 'enforced',
  drawCalls: 'enforced',
  maxTextureResolution: 'enforced',
  gltfErrors: 'enforced'
};

export const CLIENT_BRIEFS: readonly ClientBriefScenario[] = [
  {
    id: 'webgl_realtime',
    isFictional: true,
    fictionalTagEs: 'ENTORNO 01 · WEBGL E INSPECCIÓN INTERACTIVA',
    fictionalTagEn: 'ENVIRONMENT 01 · WEBGL & INTERACTIVE VIEWERS',
    titleEs: 'WebGL, Configuradores y WebAR',
    titleEn: 'WebGL, Configurators & WebAR',
    sectorEs: 'Three.js · R3F · Web Planner · AR Quick Look',
    sectorEn: 'Three.js · R3F · Web Planner · AR Quick Look',
    contextEs:
      'Optimización para navegadores de escritorio y móviles sobre WebGL 2 / WebGPU. Prioriza carga inicial rápida, compresión Draco/KTX2, bajo número de draw calls y materiales PBR metálico-rugosidad glTF 2.0.',
    contextEn:
      'Optimization for desktop and mobile browsers running WebGL 2 / WebGPU. Prioritizes fast network streaming, Draco/KTX2 compression, low draw-call counts, and strict glTF 2.0 metallic-roughness PBR maps.',
    usageNoteEs:
      'Selecciona el preset según el tipo de escena web: visor hero individual, escena multi-objeto (Web Planner) o inspección WebAR a escala 1:1 en metros.',
    usageNoteEn:
      'Choose the preset matching your web delivery target: single hero viewer, multi-asset Web Planner scene, or 1:1 meters WebAR placement.',
    referenceProfileId: 'web_ar_single',
    budgetProfile: {
      ...AUDIT_PROFILES.web_ar_single,
      id: 'webgl_realtime',
      labelEs: 'WebGL Interactivo (Three.js / R3F)',
      labelEn: 'Interactive WebGL (Three.js / R3F)'
    },
    defaultPresetId: 'three_r3f_hero',
    presets: [
      {
        id: 'three_r3f_hero',
        labelEs: 'Three.js / React Three Fiber (Hero)',
        labelEn: 'Three.js / React Three Fiber (Hero)',
        shortTag: 'Three.js / R3F',
        targetFormats: '.GLB (Draco + KTX2 / WebP)',
        summaryEs:
          'Configurador o visor hero solitario con iluminación HDRI/PMREM y sombras suaves a 60 FPS en móvil.',
        summaryEn:
          'Standalone hero configurator or product viewer with PMREM HDRI lighting and smooth 60 FPS mobile orbit.',
        shaderWorkflowEs:
          'PBR Metallic-Roughness glTF 2.0 con ORM empaquetado (R=AO, G=Roughness, B=Metalness) y normales OpenGL (+Y).',
        shaderWorkflowEn:
          'glTF 2.0 Metallic-Roughness PBR with channel-packed ORM (R=AO, G=Roughness, B=Metalness) and OpenGL (+Y) normals.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          ...AUDIT_PROFILES.web_ar_single,
          id: 'webgl_realtime',
          labelEs: 'Three.js / R3F Hero (<= 3 MB)',
          labelEn: 'Three.js / R3F Hero (<= 3 MB)'
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Exportar en formato .GLB aplicando escala (Ctrl+A) y origen centrado en la base o pivote.',
          'Activar compresión geométrica Draco (nivel 6–8) o Meshopt y convertir mapas 2K a WebP/KTX2.',
          'Consolidar materiales duplicados para mantener <= 20 draw calls en pantalla.',
          'Validar el binario final con Khronos gltf-validator (0 errores).'
        ],
        exportChecklistEn: [
          'Export as binary .GLB with applied transforms and grounded/centered pivot origin.',
          'Enable Draco (level 6–8) or Meshopt mesh compression and transcode 2K maps to WebP/KTX2.',
          'Merge duplicate material slots to stay within <= 20 draw calls.',
          'Verify final binary with Khronos gltf-validator (0 structural errors).'
        ]
      },
      {
        id: 'web_planner_multi',
        labelEs: 'Web Planner Multi-Objeto (Khronos)',
        labelEn: 'Multi-Asset Web Planner (Khronos)',
        shortTag: 'Web Planner',
        targetFormats: '.GLB (Instancing + Atlas)',
        summaryEs:
          'Escena arquitectónica o showroom donde conviven decenas de props simultáneos sin agotar la VRAM móvil.',
        summaryEn:
          'Architectural room or configurator hosting dozens of simultaneous assets without exhausting mobile VRAM.',
        shaderWorkflowEs:
          'Un único atlas PBR (<= 1024 px) por prop y mallas estáticas unidas para reducir draw calls (< 5 ideal).',
        shaderWorkflowEn:
          'Single <= 1024 px PBR texture atlas per prop and merged static sub-meshes to keep draw calls < 5.',
        referenceProfileId: 'web_planner',
        budgetProfile: {
          ...AUDIT_PROFILES.web_planner,
          id: 'webgl_realtime',
          labelEs: 'Web Planner Multi-Objeto (<= 1 MB)',
          labelEn: 'Web Planner Multi-Asset (<= 1 MB)'
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Reducir peso binario por debajo de 1.00 MB para permitir streaming simultáneo de varios props.',
          'Mantener triángulos <= 40,000 y un máximo estricto de 1024 px en todas las texturas.',
          'Unir mallas estáticas por shader (Join/Merge) para acercarse a 1–4 draw calls.',
          'Eliminar canales de UV, vértices de color o morph targets no utilizados.'
        ],
        exportChecklistEn: [
          'Keep binary payload under 1.00 MB so dozens of scene objects stream concurrently.',
          'Cap triangle budget at <= 40,000 and all texture maps at <= 1024 px.',
          'Join static meshes sharing materials to stay near 1–4 draw calls.',
          'Strip unused UV sets, vertex color attributes, and empty animation tracks.'
        ]
      },
      {
        id: 'webar_quicklook',
        labelEs: 'WebAR / AR Quick Look (Escala 1:1)',
        labelEn: 'WebAR / AR Quick Look (1:1 Scale)',
        shortTag: 'WebAR / USDZ',
        targetFormats: '.GLB + .USDZ (1 unidad = 1 metro)',
        summaryEs:
          'Colocación sobre mesa o piso real mediante ARKit / ARCore directamente desde navegador sin app nativa.',
        summaryEn:
          'Real-world tabletop or floor AR placement via ARKit / ARCore straight from mobile browsers.',
        shaderWorkflowEs:
          'Evitar refracción compleja y transparencias anidadas; usar alphaTest o transmission ligera compatible con Quick Look.',
        shaderWorkflowEn:
          'Avoid stacked refractive glass; use crisp alphaTest or lightweight transmission compatible with Quick Look.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'webgl_realtime',
          labelEs: 'WebAR 1:1 (<= 3 MB / 100k tris)',
          labelEn: 'WebAR 1:1 (<= 3 MB / 100k tris)',
          descriptionEs: 'WebAR móvil · 1 unidad = 1 m real',
          descriptionEn: 'Mobile WebAR · 1 unit = 1 real meter',
          maxFileBytes: 3 * BYTES_PER_MB,
          maxTriangles: 100_000,
          targetDrawCalls: 12,
          maxDrawCalls: 150,
          maxTextureResolution: 2048
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Verificar dimensiones físicas exactas en metros (1 unidad = 1 m) y base en Y = 0.',
          'Mantener GLB <= 3 MB para descarga rápida sobre red celular 4G/5G.',
          'Hornear oclusión ambiental (AO) en mapas para lograr contacto realista sobre superficies AR.',
          'Probar paridad de materiales al convertir .GLB hacia .USDZ para iOS Safari.'
        ],
        exportChecklistEn: [
          'Verify physical dimensions in meters (1 unit = 1 m) with bottom resting at Y = 0.',
          'Keep .GLB <= 3 MB for reliable cellular 4G/5G AR launch.',
          'Bake ambient occlusion into ORM maps for grounded contact shadows in AR.',
          'Verify PBR parity when converting .GLB to .USDZ for iOS Quick Look.'
        ]
      }
    ],
    suggestedModelIds: ['FUSION_CORE', 'MICROWAVE', 'GARITA', 'ARCHVIZ']
  },
  {
    id: 'banner_display',
    isFictional: true,
    fictionalTagEs: 'ENTORNO 02 · BANNERS 3D Y PUBLICIDAD LIGERA',
    fictionalTagEn: 'ENVIRONMENT 02 · 3D BANNERS & LIGHTWEIGHT ADS',
    titleEs: 'Banners 3D y Micro-Visores Web',
    titleEn: '3D Web Banners & Micro-Viewers',
    sectorEs: 'Khronos Banner · Playable Ads · Social Embeds',
    sectorEn: 'Khronos Banner · Playable Ads · Social Embeds',
    contextEs:
      'Entornos publicitarios e incrustaciones editoriales donde el presupuesto de descarga inicial es crítico (< 0.5 MB a 1.2 MB). Exige low-poly con horneado de normales, texturas compactas y cero draw calls desperdiciados.',
    contextEn:
      'Ad slots and editorial embeds enforcing ultra-tight initial payload budgets (< 0.5 MB to 1.2 MB). Demands baked low-poly geometry, compact textures, and minimal draw calls.',
    usageNoteEs:
      'Ideal para medir qué modelos ya cumplen con carga instantánea en datos móviles y cuáles requieren compresión agresiva.',
    usageNoteEn:
      'Ideal to test which catalog or uploaded assets load instantaneously over mobile data and which require aggressive decimation.',
    referenceProfileId: 'banner',
    budgetProfile: {
      ...AUDIT_PROFILES.banner,
      id: 'banner_display',
      labelEs: 'Banner Ligero Khronos (<= 0.5 MB)',
      labelEn: 'Khronos Lightweight Banner (<= 0.5 MB)'
    },
    defaultPresetId: 'khronos_banner',
    presets: [
      {
        id: 'khronos_banner',
        labelEs: 'Banner Web Ultraligero (Khronos 0.5 MB)',
        labelEn: 'Ultra-Light Web Banner (Khronos 0.5 MB)',
        shortTag: 'Banner 0.5 MB',
        targetFormats: '.GLB (Draco + WebP 512 px)',
        summaryEs:
          'Módulo 3D embebido en IAB/editorial con límite estricto de 512 KB totales incluyendo geometría y texturas.',
        summaryEn:
          'Embedded IAB/editorial 3D module enforcing a hard 512 KB total payload across geometry and maps.',
        shaderWorkflowEs:
          'Atlas único <= 512 px en WebP/KTX2; detalles finos horneados en normal map y base color comprimido.',
        shaderWorkflowEn:
          'Single <= 512 px WebP/KTX2 atlas; fine bevels baked into normal maps with quantized vertex buffers.',
        referenceProfileId: 'banner',
        budgetProfile: {
          ...AUDIT_PROFILES.banner,
          id: 'banner_display',
          labelEs: 'Banner Web <= 0.50 MB',
          labelEn: 'Web Banner <= 0.50 MB'
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Comprimir geometría con Draco/Meshopt con cuantización de posición de 11–12 bits.',
          'Reducir todos los mapas de textura a <= 512 px en formato WebP (q75–80).',
          'Consolidar todo el activo en 1–4 draw calls y <= 30,000 triángulos.',
          'Prescindir de animaciones pesadas por hueso si basta rotación o morph simple.'
        ],
        exportChecklistEn: [
          'Compress geometry with Draco/Meshopt using 11–12 bit position quantization.',
          'Downscale all textures to <= 512 px and transcode to WebP (q75–80).',
          'Combine static geometry into 1–4 draw calls and <= 30,000 triangles.',
          'Avoid dense skeletal skinning if simple transform animation suffices.'
        ]
      },
      {
        id: 'playable_social',
        labelEs: 'Playable Ad / Social Embed (<= 1.2 MB)',
        labelEn: 'Playable Ad / Social Embed (<= 1.2 MB)',
        shortTag: 'Playable Ad',
        targetFormats: '.GLB (Draco + Atlas 1K)',
        summaryEs:
          'Anuncio interactivo o tarjeta social con interacción táctil fluida y margen de textura hasta 1024 px.',
        summaryEn:
          'Interactive touchable playable ad or social embed allowing 1024 px hero textures under 1.2 MB.',
        shaderWorkflowEs:
          'Materiales Standard sin clearcoat/transmission costosos; atlas ORM único <= 1024 px.',
        shaderWorkflowEn:
          'Standard PBR shaders avoiding heavy clearcoat/transmission passes; single <= 1024 px ORM atlas.',
        referenceProfileId: 'banner',
        budgetProfile: {
          id: 'banner_display',
          labelEs: 'Playable Ad (<= 1.2 MB / 1024 px)',
          labelEn: 'Playable Ad (<= 1.2 MB / 1024 px)',
          descriptionEs: 'Anuncio interactivo móvil',
          descriptionEn: 'Mobile interactive ad unit',
          maxFileBytes: 1.2 * BYTES_PER_MB,
          maxTriangles: 45_000,
          targetDrawCalls: 6,
          maxDrawCalls: 80,
          maxTextureResolution: 1024
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Mantener el paquete completo bajo 1.20 MB para arranque instantáneo en WebViews móviles.',
          'Usar materiales Standard PBR sin pases de refracción múltiple.',
          'Unificar UVs en un atlas <= 1024 px para minimizar cambios de estado en GPU.',
          'Verificar que gltf-validator devuelva 0 errores antes de empaquetar el bundle.'
        ],
        exportChecklistEn: [
          'Keep total payload under 1.20 MB for instant boot inside mobile WebViews.',
          'Stick to Standard PBR shaders without costly multi-pass refraction.',
          'Pack UVs into a single <= 1024 px atlas to minimize GPU state switches.',
          'Confirm zero gltf-validator errors prior to ad-network bundling.'
        ]
      }
    ],
    suggestedModelIds: ['ROBOT', 'DRONE', 'FOUNTAIN']
  },
  {
    id: 'game_engines',
    isFictional: true,
    fictionalTagEs: 'ENTORNO 03 · MOTORES DE VIDEOJUEGO EN TIEMPO REAL',
    fictionalTagEn: 'ENVIRONMENT 03 · REAL-TIME GAME ENGINES',
    titleEs: 'Motores de Videojuego (Unreal · Godot · Unity)',
    titleEn: 'Game Engines (Unreal · Godot · Unity)',
    sectorEs: 'Unreal Engine 5 · Godot 4 · Unity URP / HDRP',
    sectorEn: 'Unreal Engine 5 · Godot 4 · Unity URP / HDRP',
    contextEs:
      'Pipelines de tiempo real para consolas, PC y móvil. Evalúa presupuesto de triángulos por LOD0, empaquetado de canales ORM, canales UV2 para lightmaps, normales tangentes (DirectX vs OpenGL) y límite de material slots.',
    contextEn:
      'Real-time game asset pipelines for console, PC, and mobile. Evaluates LOD0 triangle budgets, ORM channel packing, lightmap UV2 readiness, tangent-space normal conventions (DirectX vs OpenGL), and material-slot discipline.',
    usageNoteEs:
      'Los motores nativos compilan texturas a BC7/ASTC al importar, por lo que toleran pesos binarios de intercambio mayores que WebGL manteniendo estricta higiene de material slots y UVs.',
    usageNoteEn:
      'Native game engines transcode source textures to BC7/ASTC on import, tolerating larger source interchange files while demanding strict material-slot and UV hygiene.',
    referenceProfileId: 'web_ar_single',
    budgetProfile: {
      id: 'game_engines',
      labelEs: 'Game Engines · Unreal Engine 5 / Godot 4',
      labelEn: 'Game Engines · Unreal Engine 5 / Godot 4',
      descriptionEs: 'Pipeline juego tiempo real (LOD0 / ORM / UV2)',
      descriptionEn: 'Real-time game pipeline (LOD0 / ORM / UV2)',
      maxFileBytes: 25 * BYTES_PER_MB,
      maxTriangles: 250_000,
      targetDrawCalls: 12,
      maxDrawCalls: 64,
      maxTextureResolution: 4096
    },
    defaultPresetId: 'unreal_engine_5',
    presets: [
      {
        id: 'unreal_engine_5',
        labelEs: 'Unreal Engine 5 (Lumen / Nanite / LOD0)',
        labelEn: 'Unreal Engine 5 (Lumen / Nanite / LOD0)',
        shortTag: 'Unreal Engine 5',
        targetFormats: '.FBX / .GLB / .USD (1 cm = 1 UU)',
        summaryEs:
          'Prop hero para nivel en UE5 compatible con Lumen y Nanite (o cadena LOD0–LOD3 en proyectos móviles/VR).',
        summaryEn:
          'UE5 hero level prop compatible with Lumen and Nanite (or classic LOD0–LOD3 chains for mobile/VR).',
        shaderWorkflowEs:
          'ORM empacado (R=AO, G=Roughness, B=Metallic) y Normal Map en espacio tangente DirectX (-Y, o activar Flip Green Channel al importar glTF OpenGL).',
        shaderWorkflowEn:
          'Channel-packed ORM (R=AO, G=Roughness, B=Metallic) with DirectX tangent-space normals (-Y, or enable Flip Green Channel on OpenGL glTF import).',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'game_engines',
          labelEs: 'Unreal Engine 5 (LOD0 / <= 250k tris)',
          labelEn: 'Unreal Engine 5 (LOD0 / <= 250k tris)',
          descriptionEs: 'UE5 Hero Prop · 4K VT · MikkTSpace',
          descriptionEn: 'UE5 Hero Prop · 4K VT · MikkTSpace',
          maxFileBytes: 25 * BYTES_PER_MB,
          maxTriangles: 250_000,
          targetDrawCalls: 12,
          maxDrawCalls: 64,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'enforced',
          maxTextureResolution: 'enforced',
          gltfErrors: 'advisory'
        },
        exportChecklistEs: [
          'Exportar en .FBX (smoothing groups + tangentes MikkTSpace) o .GLB/.USD con escala en centímetros (1 m = 100 UU).',
          'Invertir canal verde (G) de normales si el motor espera DirectX (-Y) o activar "Flip Green Channel" en UE5.',
          'Incluir canal UV1/UV2 sin solapamientos si se usará GPU Lightmass además de Lumen.',
          'Consolidar secciones de material (ideal < 12 slots) para evitar sobrecarga de Shader Binding y Nanite material IDs.'
        ],
        exportChecklistEn: [
          'Export .FBX (smoothing groups + MikkTSpace tangents) or .GLB/.USD at centimeter scale (1 m = 100 UU).',
          'Ensure normal map green channel matches DirectX (-Y) or enable "Flip Green Channel" in UE5 texture settings.',
          'Provide non-overlapping UV1/UV2 islands if baking GPU Lightmass alongside Lumen.',
          'Consolidate material sections (target < 12 slots) to reduce draw/material pass overhead.'
        ]
      },
      {
        id: 'godot_4',
        labelEs: 'Godot 4 (Forward+ / Mobile Renderer)',
        labelEn: 'Godot 4 (Forward+ / Mobile Renderer)',
        shortTag: 'Godot 4',
        targetFormats: '.GLB / .GLTF 2.0 Nativo (1 unidad = 1 m)',
        summaryEs:
          'Pipeline nativo glTF 2.0 en Godot 4 con soporte directo para ORM, Draco y MeshInstance3D batching.',
        summaryEn:
          'Native glTF 2.0 workflow in Godot 4 with direct ORM material mapping and MeshInstance3D batching.',
        shaderWorkflowEs:
          'StandardMaterial3D nativo de glTF 2.0: Roughness/Metallic/AO empacados en ORM, normales OpenGL (+Y) sin invertir.',
        shaderWorkflowEn:
          'Native glTF 2.0 StandardMaterial3D: packed ORM map and OpenGL (+Y) normals without green-channel inversion.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'game_engines',
          labelEs: 'Godot 4 (<= 80k tris / 2K PBR)',
          labelEn: 'Godot 4 (<= 80k tris / 2K PBR)',
          descriptionEs: 'Godot 4 glTF 2.0 · <= 8 MB / 80k tris',
          descriptionEn: 'Godot 4 glTF 2.0 · <= 8 MB / 80k tris',
          maxFileBytes: 8 * BYTES_PER_MB,
          maxTriangles: 80_000,
          targetDrawCalls: 8,
          maxDrawCalls: 40,
          maxTextureResolution: 2048
        },
        criteriaRelevance: ALL_ENFORCED,
        exportChecklistEs: [
          'Exportar directamente como .GLB (sin Draco si el proyecto usa importación estándar de Godot sin módulo extra, o probar compatibilidad).',
          'Respetar escala real en metros (1 unidad = 1 m, eje +Y arriba, frente -Z).',
          'Unir mallas estáticas con el mismo material para reducir superficies/draw calls (< 8 recomendado).',
          'Usar normales OpenGL (+Y) y validar 0 errores con gltf-validator antes de importar a res://.'
        ],
        exportChecklistEn: [
          'Export natively as .GLB (prefer uncompressed or Meshopt buffers for instant Godot 4 import).',
          'Keep real-world scale in meters (1 unit = 1 m, +Y up, -Z forward).',
          'Merge static surfaces sharing materials to stay under < 8 draw calls / material surfaces.',
          'Use OpenGL (+Y) normals and confirm 0 gltf-validator errors prior to importing into res://.'
        ]
      },
      {
        id: 'unity_urp_hdrp',
        labelEs: 'Unity (URP / HDRP)',
        labelEn: 'Unity (URP / HDRP)',
        shortTag: 'Unity URP/HDRP',
        targetFormats: '.FBX / .GLB (glTFast) · Escala 1 m',
        summaryEs:
          'Activo de juego multiplataforma para Unity Universal Render Pipeline (móvil/PC) o HDRP.',
        summaryEn:
          'Cross-platform game asset targeting Unity URP (mobile/PC) or HDRP.',
        shaderWorkflowEs:
          'Unity URP Lit usa Metallic (RGB) + Smoothness (Alpha) e invierte Roughness -> Smoothness (1 - Roughness). HDRP usa Mask Map (RGBA).',
        shaderWorkflowEn:
          'Unity URP Lit expects Metallic (RGB) + Smoothness (Alpha = 1 - Roughness); HDRP uses Mask Map (RGBA).',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'game_engines',
          labelEs: 'Unity URP/HDRP (<= 100k tris / 2K)',
          labelEn: 'Unity URP/HDRP (<= 100k tris / 2K)',
          descriptionEs: 'Unity URP/HDRP · <= 12 MB / 100k tris',
          descriptionEn: 'Unity URP/HDRP · <= 12 MB / 100k tris',
          maxFileBytes: 12 * BYTES_PER_MB,
          maxTriangles: 100_000,
          targetDrawCalls: 10,
          maxDrawCalls: 50,
          maxTextureResolution: 2048
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'enforced',
          maxTextureResolution: 'enforced',
          gltfErrors: 'advisory'
        },
        exportChecklistEs: [
          'Convertir mapa Roughness a Smoothness (1 - Roughness) en el canal Alpha del Metallic si usas URP Lit.',
          'Empaquetar Mask Map (R=Metallic, G=AO, B=Detail, A=Smoothness) si el destino es Unity HDRP.',
          'Activar "Generate Lightmap UVs" o exportar UV2 sin solapamientos para Baked GI.',
          'Mantener <= 10 sub-meshes / materiales para aprovechar SRP Batcher.'
        ],
        exportChecklistEn: [
          'Invert Roughness into Smoothness (1 - Roughness) inside the Metallic Alpha channel for URP Lit.',
          'Pack an HDRP Mask Map (R=Metallic, G=AO, B=Detail, A=Smoothness) when targeting HDRP.',
          'Provide non-overlapping UV2 islands (or enable Generate Lightmap UVs) for Baked GI.',
          'Keep sub-mesh/material count <= 10 to maximize SRP Batcher efficiency.'
        ]
      }
    ],
    suggestedModelIds: ['ATM', 'TERMINAL', 'ROBOT', 'GARITA']
  },
  {
    id: 'archviz_offline_vfx',
    isFictional: true,
    fictionalTagEs: 'ENTORNO 04 · ARCHVIZ, RENDER OFFLINE Y VFX',
    fictionalTagEn: 'ENVIRONMENT 04 · ARCHVIZ, OFFLINE RENDER & VFX',
    titleEs: 'ArchViz, Render Offline y VFX',
    titleEn: 'ArchViz, Offline Rendering & VFX',
    sectorEs: 'Blender Cycles/Eevee · Revit · V-Ray · Corona · Arnold · Enscape · Twinmotion · Lumion',
    sectorEn: 'Blender Cycles/Eevee · Revit · V-Ray · Corona · Arnold · Enscape · Twinmotion · Lumion',
    contextEs:
      'Flujos de visualización arquitectónica, cinemática y efectos visuales. Permite mallas densas, subdivisión y mapas 4K/UDIM, priorizando fidelidad física de materiales, escala métrica real y compatibilidad de shaders entre motores.',
    contextEn:
      'Architectural visualization, cinematics, and VFX pipelines. Permits denser subdivision topology and 4K/UDIM textures while prioritizing physical scale in meters, clean UV islands, and cross-renderer shader parity.',
    usageNoteEs:
      'Los draw calls de WebGL no aplican a trazado de rayos offline (Cycles, V-Ray, Corona, Arnold), aunque siguen siendo relevantes en visores ArchViz en tiempo real como Eevee, Enscape, Twinmotion o Lumion.',
    usageNoteEn:
      'WebGL draw-call caps do not apply to offline path tracers (Cycles, V-Ray, Corona, Arnold), though material consolidation remains important in real-time ArchViz tools like Eevee, Enscape, Twinmotion, and Lumion.',
    referenceProfileId: 'web_ar_single',
    budgetProfile: {
      id: 'archviz_offline_vfx',
      labelEs: 'ArchViz / Offline Render (Cycles · V-Ray · Arnold)',
      labelEn: 'ArchViz / Offline Render (Cycles · V-Ray · Arnold)',
      descriptionEs: 'Presupuesto holgado ArchViz / VFX · Hasta 4K',
      descriptionEn: 'Expanded ArchViz / VFX budget · Up to 4K maps',
      maxFileBytes: 45 * BYTES_PER_MB,
      maxTriangles: 500_000,
      targetDrawCalls: 25,
      maxDrawCalls: 150,
      maxTextureResolution: 4096
    },
    defaultPresetId: 'blender_cycles_eevee',
    presets: [
      {
        id: 'blender_cycles_eevee',
        labelEs: 'Blender (Cycles Raytracing / Eevee Next)',
        labelEn: 'Blender (Cycles Raytracing / Eevee Next)',
        shortTag: 'Cycles / Eevee',
        targetFormats: '.BLEND (Packed) / .GLB / .USD',
        summaryEs:
          'LookDev y renderizado en Blender: Cycles prioriza precisión física y subdivisión; Eevee exige control de VRAM y refracción.',
        summaryEn:
          'Blender LookDev and rendering: Cycles supports adaptive subdivision and caustics; Eevee monitors VRAM and screen-space refraction.',
        shaderWorkflowEs:
          'Principled BSDF v4 (OpenPBR-aligned): IOR físico real, Clearcoat, Coat Weight y mapas lineales (Non-Color) en Roughness/Normal.',
        shaderWorkflowEn:
          'Principled BSDF v4 (OpenPBR-aligned): physical IOR, Clearcoat/Coat Weight, and Non-Color linear color space on Roughness/Normal maps.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'archviz_offline_vfx',
          labelEs: 'Blender Cycles / Eevee (<= 500k tris / 4K)',
          labelEn: 'Blender Cycles / Eevee (<= 500k tris / 4K)',
          descriptionEs: 'Blender Cycles & Eevee Next',
          descriptionEn: 'Blender Cycles & Eevee Next',
          maxFileBytes: 45 * BYTES_PER_MB,
          maxTriangles: 500_000,
          targetDrawCalls: 25,
          maxDrawCalls: 150,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'advisory',
          maxTextureResolution: 'enforced',
          gltfErrors: 'advisory'
        },
        exportChecklistEs: [
          'En Blender, marcar mapas Normal, Roughness, Metallic y AO como Color Space: Non-Color (solo BaseColor/Emissive en sRGB).',
          'En Cycles puedes mantener modificadores Bevel/Subdivision no destructivos; en Eevee limitar luces dinámicas y activar Raytracing/Screen Space Reflections.',
          'Empaquetar texturas externas (File → External Data → Pack Resources) antes de compartir el .blend.',
          'Aplicar escala (Ctrl+A) para que IOR, Subsurface Scattering y displacement trabajen en metros reales.'
        ],
        exportChecklistEn: [
          'Set Normal, Roughness, Metallic, and AO image nodes to Non-Color space (keep only BaseColor/Emissive in sRGB).',
          'In Cycles, preserve clean SubD/Bevel modifiers; in Eevee, monitor VRAM and screen-space refraction thickness.',
          'Pack external textures (File → External Data → Pack Resources) before archiving the .blend.',
          'Apply object scale (Ctrl+A) so physical displacement, SSS, and IOR behave in true meters.'
        ]
      },
      {
        id: 'revit_twinmotion_lumion',
        labelEs: 'Revit · Enscape · Twinmotion · Lumion',
        labelEn: 'Revit · Enscape · Twinmotion · Lumion',
        shortTag: 'Revit / Twin / Lumion',
        targetFormats: '.FBX / .GLB / .UDATASMITH / .DAE',
        summaryEs:
          'Interoperabilidad BIM-ArchViz en tiempo real para mobiliario, luminarias y props insertados en Revit, Enscape, Twinmotion o Lumion.',
        summaryEn:
          'Real-time BIM-to-ArchViz interoperability for furniture, fixtures, and hero props inside Revit, Enscape, Twinmotion, or Lumion.',
        shaderWorkflowEs:
          'PBR estándar con escala arquitectónica exacta en metros, pivote al ras del suelo y nombres claros de material para mapeo en Enscape/Twinmotion.',
        shaderWorkflowEn:
          'Standard PBR at exact architectural meter scale, floor-aligned pivot, and descriptive material names for Enscape/Twinmotion auto-mapping.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'archviz_offline_vfx',
          labelEs: 'Revit / Twinmotion / Lumion (<= 180k tris / 2K)',
          labelEn: 'Revit / Twinmotion / Lumion (<= 180k tris / 2K)',
          descriptionEs: 'ArchViz tiempo real · BIM-friendly',
          descriptionEn: 'Real-time ArchViz · BIM-friendly',
          maxFileBytes: 20 * BYTES_PER_MB,
          maxTriangles: 180_000,
          targetDrawCalls: 15,
          maxDrawCalls: 80,
          maxTextureResolution: 2048
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'enforced',
          maxTextureResolution: 'enforced',
          gltfErrors: 'advisory'
        },
        exportChecklistEs: [
          'Confirmar unidades métricas exactas (1 unidad = 1 m o 100 cm según destino) para encajar con familias de Revit.',
          'Evitar geometría excesivamente densa en tornillería o curvas si se instanciarán 50+ copias en Lumion/Twinmotion.',
          'Nombrar materiales de forma descriptiva (ej. Steel_Brushed, Glass_Clear) para reemplazo rápido en Enscape/Twinmotion.',
          'Posicionar el origen/pivote en la base de apoyo (Z/Y mínimo = 0) para colocación automática sobre losas y muros.'
        ],
        exportChecklistEn: [
          'Verify exact metric units (1 unit = 1 m) to align seamlessly with Revit families and architectural slabs.',
          'Avoid micro-bevel bloat when props will be instanced 50+ times across Lumion or Twinmotion scenes.',
          'Use descriptive material names (e.g., Steel_Brushed, Glass_Clear) for one-click Enscape/Twinmotion overrides.',
          'Place the origin pivot flush with the resting floor plane (min Y = 0) for snap placement.'
        ]
      },
      {
        id: 'vray_corona',
        labelEs: 'Chaos V-Ray / Chaos Corona (ArchViz Fotorrealista)',
        labelEn: 'Chaos V-Ray / Chaos Corona (Photoreal ArchViz)',
        shortTag: 'V-Ray / Corona',
        targetFormats: '.FBX / .OBJ / .VRSCENE / .PROXY',
        summaryEs:
          'Renderizado offline fotorrealista para interiores/exteriores de alta gama en 3ds Max, SketchUp, Rhino o Cinema 4D.',
        summaryEn:
          'Photorealistic offline rendering for luxury interiors/exteriors in 3ds Max, SketchUp, Rhino, or Cinema 4D.',
        shaderWorkflowEs:
          'VRayMtl / CoronaPhysicalMtl: atención al modo Roughness vs Glossiness (Glossiness = 1 - Roughness) y Fresnel IOR metálico.',
        shaderWorkflowEn:
          'VRayMtl / CoronaPhysicalMtl: verify Roughness vs Glossiness mode (Glossiness = 1 - Roughness) and proper metalness/IOR setup.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'archviz_offline_vfx',
          labelEs: 'V-Ray / Corona (<= 1M tris / 4K+)',
          labelEn: 'V-Ray / Corona (<= 1M tris / 4K+)',
          descriptionEs: 'Path tracing offline fotorrealista',
          descriptionEn: 'Offline photorealistic path tracing',
          maxFileBytes: 80 * BYTES_PER_MB,
          maxTriangles: 1_000_000,
          targetDrawCalls: 100,
          maxDrawCalls: 500,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'not_applicable',
          maxTextureResolution: 'enforced',
          gltfErrors: 'not_applicable'
        },
        exportChecklistEs: [
          'Si el motor heredado espera Glossiness (VRayMtl clásico), invertir el mapa Roughness (1 - Roughness) o activar modo Roughness.',
          'Configurar Gamma = 1.0 (Linear) para mapas Normal, Roughness/Glossiness, Bump y Displacement.',
          'Convertir activos > 250k polígonos a V-Ray Proxy (.vrmesh) o Corona Proxy (.cgeo) si habrá múltiples instancias.',
          'Verificar normales consistentes (sin caras invertidas) para evitar artefactos oscuros en refracciones de vidrio.'
        ],
        exportChecklistEn: [
          'If targeting legacy Glossiness mode, invert Roughness maps (1 - Roughness) or toggle Roughness workflow in VRayMtl/CoronaPhysicalMtl.',
          'Load Normal, Roughness/Glossiness, Bump, and Displacement maps with Gamma 1.0 (Linear).',
          'Convert heavy props (> 250k polys) into V-Ray Proxy (.vrmesh) or Corona Proxy (.cgeo) when instancing.',
          'Ensure consistent outward face normals to prevent dark refraction glitches in glass materials.'
        ]
      },
      {
        id: 'arnold_vfx',
        labelEs: 'Autodesk Arnold (VFX / LookDev / USD)',
        labelEn: 'Autodesk Arnold (VFX / LookDev / USD)',
        shortTag: 'Arnold VFX',
        targetFormats: '.USD / .ABC (Alembic) / .FBX + .EXR',
        summaryEs:
          'Producción VFX, animación y LookDev en Maya/Houdini con OpenPBR / aiStandardSurface, UDIMs y render en ACEScg.',
        summaryEn:
          'VFX, feature animation, and LookDev in Maya/Houdini using OpenPBR / aiStandardSurface, UDIMs, and ACEScg linear rendering.',
        shaderWorkflowEs:
          'aiStandardSurface / OpenPBR Surface en espacio ACEScg; UVs limpias sin overlaps (ideal quad-flow para Catmull-Clark subdiv).',
        shaderWorkflowEn:
          'aiStandardSurface / OpenPBR Surface in ACEScg linear space; clean non-overlapping UVs (quad-friendly topology for Catmull-Clark subdiv).',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'archviz_offline_vfx',
          labelEs: 'Arnold VFX (<= 1.5M tris / UDIM 4K)',
          labelEn: 'Arnold VFX (<= 1.5M tris / UDIM 4K)',
          descriptionEs: 'VFX LookDev · OpenPBR / ACEScg',
          descriptionEn: 'VFX LookDev · OpenPBR / ACEScg',
          maxFileBytes: 100 * BYTES_PER_MB,
          maxTriangles: 1_500_000,
          targetDrawCalls: 150,
          maxDrawCalls: 1000,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'not_applicable',
          maxTextureResolution: 'enforced',
          gltfErrors: 'not_applicable'
        },
        exportChecklistEs: [
          'Exportar geometría animada o LookDev en .USD o Alembic (.abc) preservando nombres de nodos y conjuntos de UVs.',
          'Convertir texturas a .tx (maketx) en espacio ACEScg para streaming mip-mapped eficiente en Arnold.',
          'Evitar triángulos largos o polos en bordes curvos si se activará subdivisión Catmull-Clark en tiempo de render.',
          'Mantener UVs sin solapamientos ni UDIMs fuera de rango antes de hornear displacement de 32-bit EXR.'
        ],
        exportChecklistEn: [
          'Export LookDev or animated assets via .USD or Alembic (.abc) preserving clean hierarchy and UV sets.',
          'Pre-convert source textures to tiled .tx mipmaps in ACEScg linear color space.',
          'Maintain clean quad edge-flow around silhouettes when Catmull-Clark render-time subdivision is enabled.',
          'Keep UVs free of unintentional overlaps prior to 32-bit EXR displacement baking.'
        ]
      }
    ],
    suggestedModelIds: ['GARITA', 'ARCHVIZ', 'FUSION_CORE', 'FOUNTAIN', 'DRONE']
  },
  {
    id: 'printing_3d',
    isFictional: true,
    fictionalTagEs: 'ENTORNO 05 · IMPRESIÓN 3D Y FABRICACIÓN ADITIVA',
    fictionalTagEn: 'ENVIRONMENT 05 · 3D PRINTING & FABRICATION',
    titleEs: 'Impresión 3D (FDM y Resina SLA)',
    titleEn: '3D Printing (FDM & SLA Resin)',
    sectorEs: 'PrusaSlicer · Bambu Studio · Cura · Lychee / Chitubox',
    sectorEn: 'PrusaSlicer · Bambu Studio · Cura · Lychee / Chitubox',
    contextEs:
      'Preparación física para fabricación aditiva. Aquí las texturas PBR, normales y draw calls son ignorados por el laminador (slicer): todo detalle debe ser geometría real y la malla debe ser cerrada (watertight/manifold) y escalada en milímetros.',
    contextEn:
      'Physical additive manufacturing prep. Slicers ignore PBR textures, normal maps, and draw calls: every surface detail must exist as real geometry, and meshes must be watertight (manifold) with verified millimeter dimensions.',
    usageNoteEs:
      'Evalúa automáticamente bordes abiertos (non-watertight), aristas non-manifold, densidad poligonal de silueta y volumen físico respecto a camas de impresión estándar.',
    usageNoteEn:
      'Automatically checks open boundary edges (non-watertight), non-manifold edges, silhouette polygon density, and bounding fit against standard printer build volumes.',
    referenceProfileId: 'web_ar_single',
    budgetProfile: {
      id: 'printing_3d',
      labelEs: 'Impresión 3D · FDM / SLA (.STL / .3MF)',
      labelEn: '3D Printing · FDM / SLA (.STL / .3MF)',
      descriptionEs: 'Slicer Manifold / Watertight · Escala mm',
      descriptionEn: 'Manifold / Watertight Slicer · mm scale',
      maxFileBytes: 25 * BYTES_PER_MB,
      maxTriangles: 250_000,
      targetDrawCalls: 1,
      maxDrawCalls: 500,
      maxTextureResolution: 4096
    },
    defaultPresetId: 'fdm_filament',
    presets: [
      {
        id: 'fdm_filament',
        labelEs: 'FDM Filamento (PLA / PETG / ABS)',
        labelEn: 'FDM Filament (PLA / PETG / ABS)',
        shortTag: 'FDM Filamento',
        targetFormats: '.3MF / .STL Binario (1 unidad = 1 mm)',
        summaryEs:
          'Impresión por extrusión en camas tipo 220×220×250 mm (boquilla 0.4 mm). Exige paredes >= 1.2 mm y malla sin agujeros.',
        summaryEn:
          'Extrusion printing on ~220×220×250 mm beds (0.4 mm nozzle). Requires >= 1.2 mm wall thickness and watertight shells.',
        shaderWorkflowEs:
          'Texturas y Normal Maps NO se imprimen: convertir relieves importantes en desplazamiento geométrico real (booleans / solidify).',
        shaderWorkflowEn:
          'Textures and Normal Maps are NOT printed: convert key surface reliefs into real physical geometry (solidify / boolean cuts).',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'printing_3d',
          labelEs: 'FDM Filamento (<= 250k tris / Manifold)',
          labelEn: 'FDM Filament (<= 250k tris / Manifold)',
          descriptionEs: 'Cama estándar 220×220×250 mm · .3MF/.STL',
          descriptionEn: 'Standard 220×220×250 mm bed · .3MF/.STL',
          maxFileBytes: 25 * BYTES_PER_MB,
          maxTriangles: 250_000,
          targetDrawCalls: 1,
          maxDrawCalls: 500,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'not_applicable',
          maxTextureResolution: 'not_applicable',
          gltfErrors: 'not_applicable'
        },
        requireWatertight: true,
        recommendedPrintBoxMm: { x: 220, y: 220, z: 250 },
        exportChecklistEs: [
          'Cerrar todos los bordes abiertos (Non-Manifold / Fill Holes) y aplicar modificador Solidify (>= 1.2–1.6 mm de espesor mínimo para boquilla 0.4 mm).',
          'Unir piezas flotantes o intersecciones mediante Remesh / Boolean Union para evitar huecos internos en el slicer.',
          'Convertir escala a milímetros reales y apoyar la cara más plana en Z = 0 antes de exportar .3MF o .STL.',
          'Revisar voladizos > 45° para minimizar soportes innecesarios.'
        ],
        exportChecklistEn: [
          'Close all open boundary edges and apply Solidify (>= 1.2–1.6 mm minimum wall thickness for a 0.4 mm nozzle).',
          'Merge intersecting shells via Boolean Union or Voxel Remesh so slicers detect one clean solid volume.',
          'Export in millimeters with the flattest base resting at Z = 0 as .3MF or binary .STL.',
          'Inspect overhangs > 45° to reduce support scarring and print time.'
        ]
      },
      {
        id: 'sla_resin',
        labelEs: 'SLA / MSLA Resina Alta Precisión',
        labelEn: 'SLA / MSLA Precision Resin',
        shortTag: 'SLA Resina',
        targetFormats: '.3MF / .STL Binario (Alta densidad)',
        summaryEs:
          'Fotopolimerización de detalle fino (capa 0.025–0.05 mm). Requiere alta densidad poligonal sin facetado visible y drenaje si es hueco.',
        summaryEn:
          'High-detail photopolymer printing (25–50 µm layers). Welcomes dense smooth meshes with watertight shells and drain holes if hollowed.',
        shaderWorkflowEs:
          'Sin dependencias de texturas PBR (salvo impresión PolyJet a color); todo micro-relieve debe estar esculpido en la malla.',
        shaderWorkflowEn:
          'No PBR texture dependency (except full-color PolyJet); micro-detail must be sculpted directly into mesh topology.',
        referenceProfileId: 'web_ar_single',
        budgetProfile: {
          id: 'printing_3d',
          labelEs: 'SLA Resina (<= 750k tris / Manifold)',
          labelEn: 'SLA Resin (<= 750k tris / Manifold)',
          descriptionEs: 'Volumen típico 192×120×200 mm · Alta densidad',
          descriptionEn: 'Typical 192×120×200 mm vat · High-res sculpt',
          maxFileBytes: 60 * BYTES_PER_MB,
          maxTriangles: 750_000,
          targetDrawCalls: 1,
          maxDrawCalls: 500,
          maxTextureResolution: 4096
        },
        criteriaRelevance: {
          fileSizeBytes: 'advisory',
          triangles: 'enforced',
          drawCalls: 'not_applicable',
          maxTextureResolution: 'not_applicable',
          gltfErrors: 'not_applicable'
        },
        requireWatertight: true,
        recommendedPrintBoxMm: { x: 192, y: 120, z: 200 },
        exportChecklistEs: [
          'Subdividir o esculpir suficiente densidad para que las curvas no muestren facetado poligonal en resina a 50 µm.',
          'Garantizar malla 100% cerrada (Watertight / Manifold) y sin normales invertidas.',
          'Si la pieza es voluminosa (> 40 mm), ahuecar en el slicer (pared 2–3 mm) y añadir 2 agujeros de drenaje para evitar ventosas.',
          'Orientar a 30–45° en Lychee/Chitubox y verificar que piezas separadas no queden flotando sin soportes.'
        ],
        exportChecklistEn: [
          'Subdivide or decimate carefully so curved silhouettes stay smooth without low-poly faceting at 50 µm.',
          'Verify 100% watertight manifold shells with outward-facing normals.',
          'Hollow bulky parts (2–3 mm wall) in the slicer and add >= 2 drain holes to prevent suction cupping.',
          'Tilt 30–45° in Lychee/Chitubox and verify no disconnected islands remain unsupported.'
        ]
      }
    ],
    suggestedModelIds: ['DRONE', 'PLATO' as never, 'ROBOT', 'GARITA'].filter(
      (id): id is BriefModelKey => id !== ('PLATO' as never)
    )
  }
];

// Ensure 3D Printing includes ARCHVIZ (Plato Arqueológico) and DRONE cleanly
const printScenario = CLIENT_BRIEFS.find((b) => b.id === 'printing_3d');
if (printScenario) {
  (printScenario as { suggestedModelIds: readonly BriefModelKey[] }).suggestedModelIds = [
    'ARCHVIZ',
    'DRONE',
    'ROBOT',
    'GARITA'
  ];
}

export const CLIENT_BRIEFS_BY_ID: Record<ClientBriefId, ClientBriefScenario> = {
  webgl_realtime: CLIENT_BRIEFS[0],
  banner_display: CLIENT_BRIEFS[1],
  game_engines: CLIENT_BRIEFS[2],
  archviz_offline_vfx: CLIENT_BRIEFS[3],
  printing_3d: CLIENT_BRIEFS[4]
};

const LEGACY_BRIEF_REDIRECTS: Record<
  string,
  { briefId: ClientBriefId; presetId: SoftwarePresetId }
> = {
  mobile_arcade_atm: { briefId: 'game_engines', presetId: 'godot_4' },
  archviz_web_walkthrough: { briefId: 'webgl_realtime', presetId: 'web_planner_multi' },
  ar_product_twin: { briefId: 'webgl_realtime', presetId: 'webar_quicklook' },
  lightweight_ad_banner: { briefId: 'banner_display', presetId: 'khronos_banner' }
};

export const resolveClientBriefParam = (
  briefParam: string | null | undefined,
  presetParam?: string | null | undefined
): { briefId: ClientBriefId; presetId: SoftwarePresetId } => {
  if (briefParam && briefParam in CLIENT_BRIEFS_BY_ID) {
    const brief = CLIENT_BRIEFS_BY_ID[briefParam as ClientBriefId];
    const matchedPreset = brief.presets.find((p) => p.id === presetParam);
    return {
      briefId: brief.id,
      presetId: matchedPreset ? matchedPreset.id : brief.defaultPresetId
    };
  }
  if (briefParam && briefParam in LEGACY_BRIEF_REDIRECTS) {
    return LEGACY_BRIEF_REDIRECTS[briefParam];
  }
  return {
    briefId: CLIENT_BRIEFS[0].id,
    presetId: CLIENT_BRIEFS[0].defaultPresetId
  };
};

export const isClientBriefId = (value: string | null | undefined): value is ClientBriefId => {
  if (!value) return false;
  return value in CLIENT_BRIEFS_BY_ID || value in LEGACY_BRIEF_REDIRECTS;
};

export const getPresetForBrief = (
  brief: ClientBriefScenario,
  presetId?: string | null
): SoftwarePreset => {
  return brief.presets.find((p) => p.id === presetId) ?? brief.presets[0];
};

const formatMb = (bytes: number): string => `${(bytes / BYTES_PER_MB).toFixed(2)} MB`;

export interface BriefEvaluationContext {
  topology?: AssetTopologyProbe | null;
  dimensionsMeters?: { x: number; y: number; z: number } | null;
}

export function evaluateClientBrief(
  brief: ClientBriefScenario,
  metrics: AssetAuditMetrics,
  presetId?: SoftwarePresetId | null,
  context?: BriefEvaluationContext
): BriefEvaluationSummary {
  const preset = getPresetForBrief(brief, presetId);
  const baseEval = evaluate(preset.budgetProfile, metrics);
  const relevance = preset.criteriaRelevance;

  const adjustedCriteria = {
    fileSizeBytes: { ...baseEval.criteria.fileSizeBytes },
    triangles: { ...baseEval.criteria.triangles },
    drawCalls: { ...baseEval.criteria.drawCalls },
    maxTextureResolution: { ...baseEval.criteria.maxTextureResolution },
    gltfErrors: { ...baseEval.criteria.gltfErrors }
  };

  // Apply pipeline-specific relevance: N/A criteria never fail; advisory criteria downgrade fail -> warn
  (Object.keys(adjustedCriteria) as BriefCriterionKey[]).forEach((key) => {
    const rel = relevance[key];
    const crit = adjustedCriteria[key] as AuditCriterionResult;
    if (rel === 'not_applicable') {
      crit.status = 'pass';
    } else if (rel === 'advisory' && crit.status === 'fail') {
      crit.status = 'warn';
    }
  });

  const diagnostics: BriefDiagnosticItem[] = [];
  const unmeasuredCriteria: BriefCriterionKey[] = [];

  // 1. Peso de archivo
  if (relevance.fileSizeBytes !== 'not_applicable') {
    if (adjustedCriteria.fileSizeBytes.status === 'unknown') {
      unmeasuredCriteria.push('fileSizeBytes');
    } else if (
      (adjustedCriteria.fileSizeBytes.status === 'fail' ||
        adjustedCriteria.fileSizeBytes.status === 'warn') &&
      adjustedCriteria.fileSizeBytes.value !== null
    ) {
      const valMb = formatMb(adjustedCriteria.fileSizeBytes.value);
      const limitMb = formatMb(adjustedCriteria.fileSizeBytes.limit);
      diagnostics.push({
        criterion: 'fileSizeBytes',
        status: adjustedCriteria.fileSizeBytes.status,
        measuredLabelEs: valMb,
        measuredLabelEn: valMb,
        limitLabelEs: `<= ${limitMb}`,
        limitLabelEn: `<= ${limitMb}`,
        causeEs: `El archivo pesa ${valMb} y supera la referencia de ${limitMb} para ${preset.shortTag}.`,
        causeEn: `File size is ${valMb}, above the ${limitMb} reference for ${preset.shortTag}.`,
        artistFixEs:
          brief.id === 'webgl_realtime' || brief.id === 'banner_display'
            ? 'Aplicar compresión Draco (nivel 6–8) en Blender/gltf-transform, convertir texturas PNG/JPG a WebP o KTX2 y eliminar atributos o UVs sin uso.'
            : 'Comprimir texturas origen o usar archivos proxy/LOD comprimidos al archivar o transferir el activo entre estaciones de trabajo.',
        artistFixEn:
          brief.id === 'webgl_realtime' || brief.id === 'banner_display'
            ? 'Apply Draco mesh compression (level 6–8), transcode textures to WebP/KTX2, and strip unused UV channels.'
            : 'Archive textures cleanly or split LODs/proxies when transferring source assets across workstation pipelines.'
      });
    }
  }

  // 2. Triángulos
  if (relevance.triangles !== 'not_applicable') {
    if (adjustedCriteria.triangles.status === 'unknown') {
      unmeasuredCriteria.push('triangles');
    } else if (
      (adjustedCriteria.triangles.status === 'fail' ||
        adjustedCriteria.triangles.status === 'warn') &&
      adjustedCriteria.triangles.value !== null
    ) {
      const val = adjustedCriteria.triangles.value.toLocaleString();
      const limit = adjustedCriteria.triangles.limit.toLocaleString();
      diagnostics.push({
        criterion: 'triangles',
        status: adjustedCriteria.triangles.status,
        measuredLabelEs: `${val} tris`,
        measuredLabelEn: `${val} tris`,
        limitLabelEs: `<= ${limit} tris`,
        limitLabelEn: `<= ${limit} tris`,
        causeEs: `La malla renderiza ${val} triángulos, por encima del presupuesto de ${limit} en ${preset.shortTag}.`,
        causeEn: `Mesh renders ${val} triangles, exceeding the ${limit} triangle budget for ${preset.shortTag}.`,
        artistFixEs:
          brief.id === 'printing_3d'
            ? 'Aplicar Decimate conservando curvatura antes de exportar .STL/.3MF para agilizar el slicing sin crear facetas planas.'
            : 'Retopologizar o aplicar Decimate preservando silueta y hornear (bake) detalles finos en el normal map.',
        artistFixEn:
          brief.id === 'printing_3d'
            ? 'Run curvature-preserving decimation prior to .STL/.3MF export to speed up slicing without visible faceting.'
            : 'Retopologize or apply silhouette-preserving decimation and bake micro-detail onto a normal map.'
      });
    }
  }

  // 3. Draw Calls
  if (relevance.drawCalls !== 'not_applicable') {
    if (adjustedCriteria.drawCalls.status === 'unknown') {
      unmeasuredCriteria.push('drawCalls');
    } else if (
      (adjustedCriteria.drawCalls.status === 'fail' ||
        adjustedCriteria.drawCalls.status === 'warn') &&
      adjustedCriteria.drawCalls.value !== null
    ) {
      const val = adjustedCriteria.drawCalls.value;
      const target = adjustedCriteria.drawCalls.target ?? adjustedCriteria.drawCalls.limit;
      const max = adjustedCriteria.drawCalls.limit;
      const isFail = adjustedCriteria.drawCalls.status === 'fail';
      diagnostics.push({
        criterion: 'drawCalls',
        status: adjustedCriteria.drawCalls.status,
        measuredLabelEs: `${val} calls`,
        measuredLabelEn: `${val} calls`,
        limitLabelEs: `< ${target} (max ${max})`,
        limitLabelEn: `< ${target} (max ${max})`,
        causeEs: isFail
          ? `Genera ${val} draw calls, superando el máximo tolerable de ${max} para ${preset.shortTag}.`
          : `Genera ${val} draw calls: debajo del máximo (${max}), pero sobre el objetivo recomendado (< ${target}).`,
        causeEn: isFail
          ? `Issues ${val} draw calls, exceeding the upper limit of ${max} for ${preset.shortTag}.`
          : `Issues ${val} draw calls: under the hard max (${max}), but above the target (< ${target}).`,
        artistFixEs:
          'Unir sub-mallas estáticas que comparten material (Join/Merge), consolidar UDIMs o múltiples slots PBR en un solo atlas y evitar transparencias separadas.',
        artistFixEn:
          'Merge static sub-meshes sharing materials, consolidate fragmented PBR slots into a unified atlas, and minimize separate transparent materials.'
      });
    }
  }

  // 4. Resolución máxima de texturas
  if (relevance.maxTextureResolution !== 'not_applicable') {
    if (adjustedCriteria.maxTextureResolution.status === 'unknown') {
      unmeasuredCriteria.push('maxTextureResolution');
    } else if (
      (adjustedCriteria.maxTextureResolution.status === 'fail' ||
        adjustedCriteria.maxTextureResolution.status === 'warn') &&
      adjustedCriteria.maxTextureResolution.value !== null
    ) {
      const valPx = `${adjustedCriteria.maxTextureResolution.value} px`;
      const limitPx = `${adjustedCriteria.maxTextureResolution.limit} px`;
      diagnostics.push({
        criterion: 'maxTextureResolution',
        status: adjustedCriteria.maxTextureResolution.status,
        measuredLabelEs: valPx,
        measuredLabelEn: valPx,
        limitLabelEs: `<= ${limitPx}`,
        limitLabelEn: `<= ${limitPx}`,
        causeEs: `La textura mayor mide ${valPx}, superando el máximo de ${limitPx} en ${preset.shortTag}.`,
        causeEn: `Largest texture reaches ${valPx}, exceeding the ${limitPx} limit for ${preset.shortTag}.`,
        artistFixEs: `Reescalar mapas BaseColor/Normal/ORM a un máximo de ${limitPx} y empaquetar canales AO/Roughness/Metalness en RGB.`,
        artistFixEn: `Downscale BaseColor/Normal/ORM textures to at most ${limitPx} and pack AO/Roughness/Metalness into RGB channels.`
      });
    }
  }

  // 5. Validador glTF
  if (relevance.gltfErrors !== 'not_applicable') {
    if (adjustedCriteria.gltfErrors.status === 'unknown') {
      if (relevance.gltfErrors === 'enforced') {
        unmeasuredCriteria.push('gltfErrors');
      }
    } else if (
      (adjustedCriteria.gltfErrors.status === 'fail' ||
        adjustedCriteria.gltfErrors.status === 'warn') &&
      adjustedCriteria.gltfErrors.value !== null
    ) {
      const errCount = adjustedCriteria.gltfErrors.value;
      diagnostics.push({
        criterion: 'gltfErrors',
        status: adjustedCriteria.gltfErrors.status,
        measuredLabelEs: `${errCount} errores`,
        measuredLabelEn: `${errCount} errors`,
        limitLabelEs: '0 errores',
        limitLabelEn: '0 errors',
        causeEs: `Khronos gltf-validator reportó ${errCount} error(es) estructural(es).`,
        causeEn: `Khronos gltf-validator reported ${errCount} structural error(s).`,
        artistFixEs:
          'Corregir rangos de accessors, tangentes sin normalizar o referencias de nodos en Blender y reexportar el binario.',
        artistFixEn:
          'Repair invalid accessor bounds, unnormalized tangents, or broken node references in Blender and re-export.'
      });
    }
  }

  // 6. Real-Time Geometry, Material & 3D-Print Manifold Topology Checks
  const topology = context?.topology;
  const dims = context?.dimensionsMeters;
  const topologyChecks: TopologyCheckSummary[] = [];
  let hasTopologyFail = false;
  let hasTopologyWarn = false;

  if (topology && topology.meshCount > 0) {
    topologyChecks.push({
      id: 'meshCount',
      labelEs: 'Mallas / Sub-objetos',
      labelEn: 'Meshes / Sub-objects',
      valueEs: `${topology.meshCount} malla(s)`,
      valueEn: `${topology.meshCount} mesh(es)`,
      status:
        brief.id === 'banner_display' && topology.meshCount > 6
          ? 'warn'
          : 'ok'
    });

    topologyChecks.push({
      id: 'materials',
      labelEs: 'Slots de material',
      labelEn: 'Material slots',
      valueEs:
        brief.id === 'printing_3d'
          ? `${topology.materialCount} (ignorados por slicer)`
          : `${topology.materialCount} material(es)${topology.hasTransparency ? ' · Alfa/Transp.' : ''}`,
      valueEn:
        brief.id === 'printing_3d'
          ? `${topology.materialCount} (ignored by slicer)`
          : `${topology.materialCount} material(s)${topology.hasTransparency ? ' · Alpha/Transp.' : ''}`,
      status:
        brief.id === 'printing_3d'
          ? 'info'
          : topology.materialCount > preset.budgetProfile.targetDrawCalls
            ? 'warn'
            : 'ok'
    });

    if (brief.id !== 'printing_3d') {
      const needsUv = topology.hasTextures && !topology.hasUvMaps;
      if (needsUv) hasTopologyWarn = true;
      topologyChecks.push({
        id: 'uvMaps',
        labelEs: 'Coordenadas UV / UV2',
        labelEn: 'UV / UV2 Coordinates',
        valueEs: topology.hasUvMaps
          ? topology.uv2MeshCount > 0
            ? `UV0 + UV2 (${topology.uv2MeshCount} mallas)`
            : 'UV0 presente (sin UV2 lightmap)'
          : 'Sin mapa UV0',
        valueEn: topology.hasUvMaps
          ? topology.uv2MeshCount > 0
            ? `UV0 + UV2 (${topology.uv2MeshCount} meshes)`
            : 'UV0 present (no UV2 lightmap)'
          : 'No UV0 map detected',
        status:
          !topology.hasUvMaps
            ? 'warn'
            : brief.id === 'game_engines' && topology.uv2MeshCount === 0
              ? 'info'
              : 'ok'
      });
    }

    if (preset.requireWatertight) {
      let manifoldLabelEs = 'Sin analizar';
      let manifoldLabelEn = 'Unchecked';
      let manifoldTone: TopologyCheckSummary['status'] = 'info';

      if (topology.manifoldStatus === 'watertight') {
        manifoldLabelEs = 'Cerrada (Watertight / Manifold)';
        manifoldLabelEn = 'Watertight / Manifold';
        manifoldTone = 'ok';
      } else if (topology.manifoldStatus === 'open_edges') {
        manifoldLabelEs = `Abierta (${topology.openEdgesCount.toLocaleString()} bordes abiertos)`;
        manifoldLabelEn = `Open shell (${topology.openEdgesCount.toLocaleString()} open edges)`;
        manifoldTone = 'fail';
        hasTopologyFail = true;
        diagnostics.push({
          criterion: 'topology',
          status: 'fail',
          measuredLabelEs: `${topology.openEdgesCount.toLocaleString()} bordes abiertos`,
          measuredLabelEn: `${topology.openEdgesCount.toLocaleString()} open edges`,
          limitLabelEs: '0 bordes abiertos (Watertight)',
          limitLabelEn: '0 open edges (Watertight)',
          causeEs: `La malla contiene ${topology.openEdgesCount.toLocaleString()} arista(s) abierta(s); un slicer 3D requiere un volumen completamente cerrado.`,
          causeEn: `Mesh has ${topology.openEdgesCount.toLocaleString()} open boundary edge(s); 3D slicers require a watertight solid.`,
          artistFixEs:
            'En Blender, entrar en Edit Mode → Select → Select All by Trait → Non Manifold, cerrar huecos (F / Grid Fill) o aplicar Solidify (>= 1.2 mm) y Voxel Remesh.',
          artistFixEn:
            'In Blender Edit Mode, run Select All by Trait → Non Manifold, cap open holes (F / Grid Fill) or apply Solidify (>= 1.2 mm) and Voxel Remesh.'
        });
      } else if (topology.manifoldStatus === 'non_manifold') {
        manifoldLabelEs = `Non-manifold (${topology.nonManifoldEdgesCount} aristas >2 caras)`;
        manifoldLabelEn = `Non-manifold (${topology.nonManifoldEdgesCount} multi-face edges)`;
        manifoldTone = 'fail';
        hasTopologyFail = true;
        diagnostics.push({
          criterion: 'topology',
          status: 'fail',
          measuredLabelEs: `${topology.nonManifoldEdgesCount} aristas inválidas`,
          measuredLabelEn: `${topology.nonManifoldEdgesCount} invalid edges`,
          limitLabelEs: 'Geometría Manifold',
          limitLabelEn: 'Clean Manifold',
          causeEs: `Se detectaron ${topology.nonManifoldEdgesCount} aristas compartidas por más de 2 caras, provocando errores de laminado en ${preset.shortTag}.`,
          causeEn: `Detected ${topology.nonManifoldEdgesCount} edges shared by > 2 faces, causing slicing errors in ${preset.shortTag}.`,
          artistFixEs:
            'Limpiar caras internas, aplicar Merge by Distance y reparar con el add-on 3D-Print Toolbox o Voxel Remesh antes de exportar .3MF/.STL.',
          artistFixEn:
            'Remove interior faces, run Merge by Distance, and clean up via Blender 3D-Print Toolbox or Voxel Remesh before .3MF/.STL export.'
        });
      } else if (topology.manifoldStatus === 'too_dense_skipped') {
        manifoldLabelEs = 'Malla muy densa (verificar en slicer)';
        manifoldLabelEn = 'Dense mesh (verify in slicer)';
        manifoldTone = 'info';
      }

      topologyChecks.push({
        id: 'manifold',
        labelEs: 'Integridad Watertight',
        labelEn: 'Watertight Integrity',
        valueEs: manifoldLabelEs,
        valueEn: manifoldLabelEn,
        status: manifoldTone
      });

      if (brief.id === 'printing_3d' && topology.hasTextures) {
        hasTopologyWarn = true;
        diagnostics.push({
          criterion: 'materials',
          status: 'warn',
          measuredLabelEs: `${topology.materialCount} mat. PBR con mapas`,
          measuredLabelEn: `${topology.materialCount} PBR mats w/ maps`,
          limitLabelEs: 'Relieve físico en malla',
          limitLabelEn: 'Physical mesh relief',
          causeEs:
            'El modelo depende de texturas/normal maps que los slicers FDM/SLA ignoran por completo al generar el G-Code o capas.',
          causeEn:
            'Asset relies on PBR textures/normal maps that FDM/SLA slicers discard when slicing physical layers.',
          artistFixEs:
            'Convertir grabados o patrones de textura importantes en relieve geométrico real (Displace Modifier + Apply) antes de exportar .STL/.3MF.',
          artistFixEn:
            'Bake critical normal/bump surface graphics into actual geometry via Displace Modifier before exporting .STL/.3MF.'
        });
      }
    }
  }

  if (dims) {
    const maxDimM = Math.max(dims.x, dims.y, dims.z);
    if (brief.id === 'printing_3d') {
      const mmX = (dims.x * 1000).toFixed(0);
      const mmY = (dims.y * 1000).toFixed(0);
      const mmZ = (dims.z * 1000).toFixed(0);
      const box = preset.recommendedPrintBoxMm ?? { x: 220, y: 220, z: 250 };
      const exceedsAsMeters =
        dims.x * 1000 > box.x || dims.y * 1000 > box.y || dims.z * 1000 > box.z;
      topologyChecks.push({
        id: 'scale',
        labelEs: 'Volumen físico (si 1u = 1m)',
        labelEn: 'Physical box (if 1u = 1m)',
        valueEs: `${mmX} × ${mmY} × ${mmZ} mm`,
        valueEn: `${mmX} × ${mmY} × ${mmZ} mm`,
        status: exceedsAsMeters ? 'warn' : 'ok'
      });
      if (exceedsAsMeters) {
        hasTopologyWarn = true;
      }
    } else {
      topologyChecks.push({
        id: 'scale',
        labelEs: 'Dimensiones (metros)',
        labelEn: 'Dimensions (meters)',
        valueEs: `${dims.x.toFixed(2)} × ${dims.y.toFixed(2)} × ${dims.z.toFixed(2)} m`,
        valueEn: `${dims.x.toFixed(2)} × ${dims.y.toFixed(2)} × ${dims.z.toFixed(2)} m`,
        status: maxDimM > 50 || maxDimM < 0.02 ? 'warn' : 'ok'
      });
    }
  }

  // Recompute global verdict based on enforced/advisory criteria + topology checks
  const criterionStatuses: AuditCriterionStatus[] = (
    Object.keys(adjustedCriteria) as BriefCriterionKey[]
  )
    .filter((k) => relevance[k] !== 'not_applicable')
    .map((k) => adjustedCriteria[k].status);

  let globalVerdict: AuditGlobalVerdict;
  if (criterionStatuses.some((s) => s === 'fail') || hasTopologyFail) {
    globalVerdict = 'fail';
  } else if (
    criterionStatuses.some((s) => s === 'warn') ||
    hasTopologyWarn ||
    diagnostics.some((d) => d.status === 'warn')
  ) {
    globalVerdict = 'warn';
  } else if (criterionStatuses.some((s) => s === 'unknown')) {
    globalVerdict = 'unknown';
  } else {
    globalVerdict = 'pass';
  }

  let verdict: BriefVerdict;
  if (globalVerdict === 'fail') {
    verdict = 'non_compliant';
  } else if (globalVerdict === 'unknown') {
    verdict = 'pending';
  } else {
    verdict = 'compliant';
  }

  return {
    briefId: brief.id,
    presetId: preset.id,
    preset,
    verdict,
    hasWarnings: globalVerdict === 'warn',
    evaluation: {
      profileId: brief.id,
      globalVerdict,
      criteria: adjustedCriteria
    },
    criteriaRelevance: relevance,
    diagnostics,
    topologyChecks,
    unmeasuredCriteria
  };
}
