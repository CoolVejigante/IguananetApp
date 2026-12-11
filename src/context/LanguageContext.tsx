/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * IguanaNet Internationalization & Language Context
 * Provides seamless English (EN) and Spanish (ES) localization.
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { soundEngine } from '../services/sound-effects';

export type Language = 'es' | 'en';

export interface Translations {
  // Gatekeeper (Intro Terminal & Pre-boot)
  gatekeeper: {
    langSelectHeader: string;
    langSelectTitle: string;
    langSelectSubtitle: string;
    spanishTitle: string;
    spanishSubtitle: string;
    englishTitle: string;
    englishSubtitle: string;
    bootSeq1: string;
    bootSeq2: string;
    bootSeq3: string;
    bootSeq4: string;
    manifestoLabel: string;
    manifestoTypewriter: string;
    manifestoSubtitle: string;
    accessBtn: string;
    zeroFriction: string;
    stageHotkey: string;
    audioOn: string;
    audioOff: string;
    artistBadge: string;
    switchLangTooltip: string;
    spanishHint: string;
    englishHint: string;
    langSwitchFooterHint: string;
    skipIntroBtn: string;
    previewBootBtn: string;
  };
  app: {
    loadingPortfolio: string;
  };
  // Glass HUD (Top Navigation Bar)
  hud: {
    roleSubtitle: string;
    navInspectionBay: string;
    navCatalog: string;
    navManifesto: string;
    navRoadmap: string;
    navStudio: string;
    navProfileDrawer: string;
    navRoadmapDrawer: string;
    introGate: string;
    introGateTooltip: string;
    audioTooltipOn: string;
    audioTooltipOff: string;
    stageTooltipExit: string;
    stageTooltipEnter: string;
    langToggleTooltip: string;
    briefBtn: string;
    briefTooltip: string;
    qualityBtn: string;
    qualityMenuTitle: string;
    qualityAuto: string;
    qualityHigh: string;
    qualityMedium: string;
    qualityLow: string;
    qualityManualActive: string;
    qualityAutoActive: string;
    installBtn: string;
    installTooltip: string;
    installIosBtn: string;
    installIosTitle: string;
    installIosStep1: string;
    installIosStep2: string;
    installIosClose: string;
  };
  // Inspection Bay (3D WebGL Viewer)
  inspectionBay: {
    badge: string;
    title: string;
    subtitle: string;
    tabs: {
      terminal: string;
      drone: string;
      archviz: string;
      fusionCore: string;
      microwave: string;
      garita: string;
      atm: string;
      robot: string;
      fountain: string;
      upload: string;
    };
    controlsTitle: string;
    wireframe: string;
    autoRotate: string;
    resetCam: string;
    exposure: string;
    explodedView: string;
    explodedViewShort: string;
    explosionDistance: string;
    guideLines: string;
    autoExplode: string;
    measureTool: string;
    measureClear: string;
    measureHintP1: string;
    measureHintP2: string;
    blenderTutorial: string;
    tutorialTitle: string;
    closeTutorial: string;
    telemetryTitle: string;
    vertices: string;
    triangles: string;
    drawCalls: string;
    dracoStatus: string;
    auditTitle: string;
    auditProfileLabel: string;
    auditVerdictLabel: string;
    auditPass: string;
    auditWarn: string;
    auditFail: string;
    auditUnknown: string;
    auditWeight: string;
    auditMaxTex: string;
    auditGltfValidator: string;
    validatorTitle: string;
    validatorBtn: string;
    validatorRunning: string;
    validatorNotApplicable: string;
    validatorPending: string;
    validatorErrors: string;
    validatorWarnings: string;
    validatorInfos: string;
    validatorSeverityError: string;
    validatorSeverityWarning: string;
    validatorSeverityInfo: string;
    validatorSeverityHint: string;
    validatorShowMessages: string;
    validatorHideMessages: string;
    validatorNoMessages: string;
    validatorTruncated: string;
    reportBtn: string;
    reportTitle: string;
    reportSubtitle: string;
    reportAsset: string;
    reportDate: string;
    reportProfile: string;
    reportDimensions: string;
    reportAvgFps: string;
    reportSnapshot: string;
    reportAuditTable: string;
    reportValidatorSummary: string;
    reportMeasurements: string;
    reportExportJson: string;
    reportPrintPdf: string;
    reportCopyLink: string;
    reportCopiedLink: string;
    reportClose: string;
    reportCriterion: string;
    reportMeasured: string;
    reportBudget: string;
    reportStatus: string;
    reportGlobalVerdict: string;
    reportShareUrl: string;
    reportDistance: string;
    reportSegment: string;
    briefBtn: string;
    briefModalTitle: string;
    briefModalSubtitle: string;
    briefFictionalNotice: string;
    briefScenarioListLabel: string;
    briefPresetLabel: string;
    briefFormatsLabel: string;
    briefShaderLabel: string;
    briefTopologyLabel: string;
    briefChecklistTitle: string;
    briefNotApplicable: string;
    briefAssetSelectorLabel: string;
    briefUploadedAssetOption: string;
    briefSuggestedAsset: string;
    briefUsageNoteLabel: string;
    briefBudgetLimitsLabel: string;
    briefVerdictCompliant: string;
    briefVerdictNonCompliant: string;
    briefVerdictPending: string;
    briefVerdictWithWarnings: string;
    briefCausesTitle: string;
    briefArtistFixTitle: string;
    briefNoIssuesMsg: string;
    briefPendingMsg: string;
    briefRunGltfValidate: string;
    briefShareCardTitle: string;
    briefCopySummary: string;
    briefCopiedSummary: string;
    briefOpenInReport: string;
    briefReportSectionTitle: string;
    currentAsset: string;
    activeBadge: string;
    dragDropPrompt: string;
    orBrowse: string;
    loadingModel: string;
    preloadHint: string;
    preloadLoadBtn: string;
    preloadZeroBytes: string;
    heavyConfirmPrefix: string;
    heavyConfirmSuffix: string;
    heavyConfirmQuestion: string;
    heavyLoadBtn: string;
    heavyCancelBtn: string;
    expandBtn: string;
    collapseBtn: string;
    expandTooltip: string;
    collapseTooltip: string;
    theaterBtn: string;
    theaterExitBtn: string;
    theaterEnterTooltip: string;
    theaterExitTooltip: string;
    prevModelTooltip: string;
    nextModelTooltip: string;
    modelSwitcherLabel: string;
    telemetryToggleShow: string;
    telemetryToggleHide: string;
    telemetryDrawerTitle: string;
    closeTelemetryTooltip: string;
    expandedMoreBtn: string;
    expandedExitBtn: string;
    doubleTapHint: string;
    rotateHintText: string;
    rotateHintDismiss: string;
    touchOrbitHint: string;
    touchOrbitHintDismiss: string;
    contextRecovering: string;
    contextRestartBtn: string;
    contextLowDowngradeTitle: string;
    contextLowDowngradeDesc: string;
    dismissNoticeLabel: string;
    headerTitle: string;
    headerSubtitle: string;
    dropPromptTitle: string;
    dropPromptSubtitle: string;
    loadingTitle: string;
    loadingSubtitle: string;
    uploadParseError: string;
    uploadUnsupportedError: string;
    uploadGenericError: string;
    proceduralFallbackTitle: string;
    proceduralFallbackDesc: string;
    reportClipboardError: string;
    suspenseModalLoading: string;
    modelDescriptions: {
      terminal: {
        title: string;
        category: string;
        description: string;
      };
      drone: {
        title: string;
        category: string;
        description: string;
      };
      archviz: {
        title: string;
        category: string;
        description: string;
      };
      fusionCore: {
        title: string;
        category: string;
        description: string;
      };
      microwave: {
        title: string;
        category: string;
        description: string;
      };
      garita: {
        title: string;
        category: string;
        description: string;
      };
      atm: {
        title: string;
        category: string;
        description: string;
      };
      robot: {
        title: string;
        category: string;
        description: string;
      };
      fountain: {
        title: string;
        category: string;
        description: string;
      };
    };
  };
  // Production Catalog
  catalog: {
    badge: string;
    title: string;
    subtitle: string;
    inspectBtn: string;
    specsTextures: string;
    specsLighting: string;
    specsCompression: string;
    nativeGlbBadge: string;
    modelAvailableBadge: string;
    artworks: {
      art1: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art2: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art3: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art4: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art5: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art6: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art7: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art8: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
      art9: {
        title: string;
        category: string;
        description: string;
        textures: string;
        lighting: string;
      };
    };
  };
  // Identity Hub & Manifesto
  identityHub: {
    location?: string;
    role: string;
    manifestoBadge: string;
    manifestoText: string;
    connectivityBadge: string;
    connectivitySub: string;
    artstationSub: string;
    linkedinSub: string;
    instagramSub: string;
  };
  // Collaboration & Contact
  collaboration: {
    title: string;
    gmailButton: string;
    gmailTooltip: string;
  };
  // Roadmap & Trajectory
  roadmap: {
    badge: string;
    title: string;
    missionBadge: string;
    missionQuote: string;
    missionAuthor: string;
    timelineTitle: string;
    timelineVersion: string;
    phase1: {
      tag: string;
      title: string;
      status: string;
      description: string;
    };
    phase2: {
      tag: string;
      title: string;
      status: string;
      description: string;
    };
    phase3: {
      tag: string;
      title: string;
      status: string;
      description: string;
    };
    footerStatus: string;
  };
}

export const translationsMap: Record<Language, Translations> = {
  es: {
    gatekeeper: {
      langSelectHeader: '// PROTOCOLO REGIONAL // REGIONAL PROTOCOL',
      langSelectTitle: 'SELECCIONE IDIOMA DEL SISTEMA',
      langSelectSubtitle: 'Elija el idioma del sitio antes de cargar la animación secuencial y el motor 3D WebGL.',
      spanishTitle: 'ESPAÑOL',
      spanishSubtitle: 'Castellano · Protocolo Primario',
      englishTitle: 'ENGLISH',
      englishSubtitle: 'International English Protocol',
      bootSeq1: 'BOOT_SEQUENCE: PROTOCOLO OMNI-CANVAS 3D',
      bootSeq2: 'WEBGL 2.0 & MOTOR THREE.JS R186 INICIALIZADOS',
      bootSeq3: 'DRACO LOADER v1.5.6 (GOOGLE CDN) & ROOM ENVIRONMENT',
      bootSeq4: 'JERARQUÍA DE 4 CAPAS MONTADA: VOID / DOM / HUD / GATEKEEPER',
      manifestoLabel: '// MANIFIESTO FUNDACIONAL',
      manifestoTypewriter: 'Ambición, Inmersión e Imaginación.',
      manifestoSubtitle: 'Estación 3D WebGL de inspección y auditoría técnica en tiempo real',
      accessBtn: '[ ACCEDER AL SISTEMA / ENTRANDO A UN MUNDO NUEVO ]',
      zeroFriction: 'Zero-Friction WebGL',
      stageHotkey: 'Presiona [F] para Modo Teatro',
      audioOn: 'AUDIO: ON',
      audioOff: 'AUDIO: OFF',
      artistBadge: 'LUIS CASANOVA · 3D ARTIST',
      switchLangTooltip: 'Cambiar a Inglés',
      spanishHint: 'Cargar protocolo en español',
      englishHint: 'Cargar protocolo en inglés',
      langSwitchFooterHint: 'Podrás alternar entre idiomas en cualquier momento desde la barra superior',
      skipIntroBtn: 'ENTRAR AL ESTUDIO 3D',
      previewBootBtn: 'Ver secuencia de inicio'
    },
    app: {
      loadingPortfolio: 'Cargando estudio 3D & catálogo...'
    },
    hud: {
      roleSubtitle: '3D Artist & Visual Dev',
      navInspectionBay: '[01 // ESTUDIO 3D]',
      navCatalog: '[02 // CATÁLOGO 3D]',
      navManifesto: '[02 // PERFIL & MANIFIESTO]',
      navRoadmap: '[03 // ROADMAP]',
      navStudio: 'ESTUDIO 3D',
      navProfileDrawer: 'PERFIL & MANIFIESTO',
      navRoadmapDrawer: 'ROADMAP',
      introGate: 'Intro Gate',
      introGateTooltip: 'Volver a la Terminal de Acceso',
      audioTooltipOn: 'Silenciar Audio [M]',
      audioTooltipOff: 'Reanudar Audio [M]',
      stageTooltipExit: 'Mostrar paneles laterales [F]',
      stageTooltipEnter: 'Modo Teatro ancho completo [F]',
      langToggleTooltip: 'Alternar idioma (ES / EN)',
      briefBtn: 'BRIEF',
      briefTooltip: 'Abrir Evaluador de Entornos y Software 3D (WebGL, Motores, ArchViz, Impresión 3D)',
      qualityBtn: 'CALIDAD',
      qualityMenuTitle: 'PERFIL DE RENDERIZADO',
      qualityAuto: 'Automático',
      qualityHigh: 'Alto',
      qualityMedium: 'Medio',
      qualityLow: 'Bajo',
      qualityManualActive: 'Manual (automático desactivado)',
      qualityAutoActive: 'Automático con histéresis',
      installBtn: 'INSTALAR APP',
      installTooltip: 'Instalar IguanaNet en pantalla de inicio (sin barra del navegador)',
      installIosBtn: 'AÑADIR A INICIO (iOS)',
      installIosTitle: 'Instalar en iPhone / iPad',
      installIosStep1: 'Toca el botón Compartir en la barra de Safari.',
      installIosStep2: 'Desliza y selecciona «Añadir a pantalla de inicio».',
      installIosClose: 'Entendido'
    },
    inspectionBay: {
      badge: '// VISOR 3D WEBGL DE ALTA FIDELIDAD',
      title: 'INSPECTION BAY // EVALUACIÓN DE ASSETS',
      subtitle: 'Prueba mallas interactivas, inspecciona topología PBR y carga tus propios archivos .GLB/.OBJ sin fricción.',
      tabs: {
        terminal: 'Teléfono Inteligente',
        drone: 'Iguana',
        archviz: 'Plato Arqueológico',
        fusionCore: 'Apartamento Retrofuturista',
        microwave: 'Microondas Futurista',
        garita: 'Garita Histórica',
        atm: 'Terminal ATM',
        robot: 'Robot Y2K',
        fountain: 'Fuente Mall Muerto',
        upload: 'Subir .GLB/.OBJ'
      },
      controlsTitle: '// CONTROLES DE VISUALIZACIÓN',
      wireframe: 'Malla / Wireframe',
      autoRotate: 'Rotación Auto',
      resetCam: 'Reiniciar Cámara',
      exposure: 'Exposición / Luz',
      explodedView: 'Vista Explosionada',
      explodedViewShort: 'Explosión',
      explosionDistance: 'Despiece / Distancia',
      guideLines: 'Líneas Guía CAD',
      autoExplode: 'Auto-Ciclo',
      measureTool: 'MEDIR',
      measureClear: 'BORRAR MEDICIONES',
      measureHintP1: 'MEDIR: Clic sobre el modelo para punto inicial · Esc cancela',
      measureHintP2: 'P1 fijado · Clic para cerrar segmento · Esc cancela',
      blenderTutorial: 'Tutorial Blender GLB',
      tutorialTitle: 'Guía de Ingeniería: Cómo Crear Vistas Explosionadas en Blender para GLB',
      closeTutorial: 'Cerrar Guía Técnica',
      telemetryTitle: '// TELEMETRÍA EN TIEMPO REAL',
      vertices: 'VÉRTICES',
      triangles: 'TRIÁNGULOS',
      drawCalls: 'LLAMADAS DRAW',
      dracoStatus: 'ESTADO DRACO',
      auditTitle: 'AUDITORÍA 3D',
      auditProfileLabel: 'PERFIL:',
      auditVerdictLabel: 'VEREDICTO:',
      auditPass: 'PASA',
      auditWarn: 'REVISAR',
      auditFail: 'FALLA',
      auditUnknown: 'N/D',
      auditWeight: 'Peso GLB',
      auditMaxTex: 'Textura máx.',
      auditGltfValidator: 'Validador glTF',
      validatorTitle: 'VALIDADOR 3D',
      validatorBtn: 'VALIDAR',
      validatorRunning: 'Validando...',
      validatorNotApplicable: 'No aplica',
      validatorPending: 'Pendiente',
      validatorErrors: 'err',
      validatorWarnings: 'adv',
      validatorInfos: 'info',
      validatorSeverityError: 'ERROR',
      validatorSeverityWarning: 'ADVERTENCIA',
      validatorSeverityInfo: 'INFO',
      validatorSeverityHint: 'SUGERENCIA',
      validatorShowMessages: 'Ver mensajes',
      validatorHideMessages: 'Ocultar mensajes',
      validatorNoMessages: 'Sin observaciones en el archivo glTF.',
      validatorTruncated: 'Salida truncada por límite de mensajes.',
      reportBtn: 'INFORME',
      reportTitle: 'INFORME DE AUDITORÍA TÉCNICA 3D',
      reportSubtitle: 'Evaluación y Validación de Activo',
      reportAsset: 'Activo',
      reportDate: 'Fecha de emisión',
      reportProfile: 'Perfil de presupuesto',
      reportDimensions: 'Dimensiones reales (m)',
      reportAvgFps: 'FPS promedio medido',
      reportSnapshot: 'Captura del visor',
      reportAuditTable: 'Tabla de cumplimiento Khronos 3D Commerce',
      reportValidatorSummary: 'Resumen del validador oficial glTF',
      reportMeasurements: 'Mediciones espaciales (MEDIR)',
      reportExportJson: 'EXPORTAR JSON',
      reportPrintPdf: 'IMPRIMIR / PDF',
      reportCopyLink: 'COPIAR ENLACE',
      reportCopiedLink: 'ENLACE COPIADO',
      reportClose: 'CERRAR',
      reportCriterion: 'Criterio',
      reportMeasured: 'Medido',
      reportBudget: 'Límite / Objetivo',
      reportStatus: 'Estado',
      reportGlobalVerdict: 'Veredicto global',
      reportShareUrl: 'Enlace compartible',
      reportDistance: 'Distancia real',
      reportSegment: 'Segmento',
      briefBtn: 'BRIEF',
      briefModalTitle: 'CENTRO DE DIAGNOSTICO Y OPTIMIZACIÓN 3D',
      briefModalSubtitle: 'Evalúa tu activo según el motor, software de renderizado, web o impresora 3D de destino',
      briefFictionalNotice: 'SIMULACIÓN TÉCNICA POR ENTORNO: Presupuestos de referencia basados en estándares reales de WebGL, motores de juego, ArchViz/VFX y fabricación aditiva.',
      briefScenarioListLabel: '1. Elegir entorno de destino',
      briefPresetLabel: '2. Software o uso específico',
      briefFormatsLabel: 'Formatos de intercambio',
      briefShaderLabel: 'Pipeline de materiales / shaders',
      briefTopologyLabel: 'Diagnóstico geométrico en vivo',
      briefChecklistTitle: 'Guía de exportación y topología para este software',
      briefNotApplicable: 'N/A (No aplica)',
      briefAssetSelectorLabel: '3. Activo del catálogo a evaluar',
      briefUploadedAssetOption: 'Archivo subido:',
      briefSuggestedAsset: 'Sugerido',
      briefUsageNoteLabel: 'Nota técnica del entorno',
      briefBudgetLimitsLabel: 'Presupuesto de referencia',
      briefVerdictCompliant: 'CUMPLE',
      briefVerdictNonCompliant: 'NO CUMPLE',
      briefVerdictPending: 'PENDIENTE (—)',
      briefVerdictWithWarnings: 'CUMPLE CON OBSERVACIONES',
      briefCausesTitle: 'Causas detectadas',
      briefArtistFixTitle: 'Qué optimizaría un artista 3D para este software',
      briefNoIssuesMsg: 'Todas las métricas aplicables cumplen dentro del presupuesto de este entorno.',
      briefPendingMsg: 'Hay métricas aún sin medir o validar (mostradas como —). Ejecuta la validación o aguarda al primer frame.',
      briefRunGltfValidate: 'VALIDAR GLTF AHORA',
      briefShareCardTitle: 'Ficha técnica compartible',
      briefCopySummary: 'COPIAR FICHA',
      briefCopiedSummary: 'FICHA COPIADA',
      briefOpenInReport: 'ABRIR EN INFORME (PDF / JSON)',
      briefReportSectionTitle: 'Evaluación por Entorno de Software 3D',
      currentAsset: 'ASSET EN INSPECCIÓN:',
      activeBadge: 'ACTIVO',
      dragDropPrompt: 'Arrastra tu archivo .GLB, .GLTF o .OBJ aquí',
      orBrowse: 'o haz clic para explorar en tu equipo',
      loadingModel: 'Cargando modelo 3D y decodificando DRACO...',
      preloadHint: 'Carga bajo demanda activa · Ningún .glb se descarga hasta que lo pidas.',
      preloadLoadBtn: 'CARGAR MODELO 3D',
      preloadZeroBytes: '0 B descargados',
      heavyConfirmPrefix: 'Este modelo pesa',
      heavyConfirmSuffix: '¿Cargar?',
      heavyConfirmQuestion: 'Recomendado en Wi-Fi o dispositivo con buena memoria gráfica.',
      heavyLoadBtn: 'Cargar modelo',
      heavyCancelBtn: 'Cancelar',
      expandBtn: 'EXPANDIR',
      collapseBtn: 'CONTRAER',
      expandTooltip: 'Expandir visor a pantalla completa [E]',
      collapseTooltip: 'Salir del modo expandido [E / Esc]',
      theaterBtn: 'TEATRO',
      theaterExitBtn: 'NORMAL',
      theaterEnterTooltip: 'Modo Teatro ancho completo [F]',
      theaterExitTooltip: 'Volver a ancho contenido [F]',
      prevModelTooltip: 'Modelo anterior',
      nextModelTooltip: 'Modelo siguiente',
      modelSwitcherLabel: 'Selector de modelos',
      telemetryToggleShow: 'Ver telemetría y auditoría',
      telemetryToggleHide: 'Ocultar telemetría y auditoría',
      telemetryDrawerTitle: 'TELEMETRÍA TÉCNICA',
      closeTelemetryTooltip: 'Cerrar panel de telemetría [Esc]',
      expandedMoreBtn: 'MÁS',
      expandedExitBtn: 'SALIR',
      doubleTapHint: 'Doble toque o doble clic para alternar expandido',
      rotateHintText: 'Gira tu teléfono para ver más',
      rotateHintDismiss: 'Cerrar sugerencia de giro',
      touchOrbitHint: '1 dedo: girar · 2 dedos: zoom · Doble toque: expandir',
      touchOrbitHintDismiss: 'Cerrar sugerencia táctil',
      contextRecovering: 'Recuperando visor…',
      contextRestartBtn: 'Reiniciar visor',
      contextLowDowngradeTitle: 'Perfil BAJO activado automáticamente',
      contextLowDowngradeDesc: 'Escalado automático bloqueado tras >2 pérdidas de contexto WebGL.',
      dismissNoticeLabel: 'Cerrar aviso',
      headerTitle: 'VISOR DE INSPECCIÓN // INSPECTION BAY',
      headerSubtitle: 'SHOWCASE 3D // VALIDACIÓN PBR & DRACO',
      dropPromptTitle: 'SOLTAR ASSET 3D PARA INSPECCIÓN',
      dropPromptSubtitle: 'Decodificación DRACO v1.5.6 vía Google CDN · PBR RoomEnvironment',
      loadingTitle: 'DECODIFICANDO Y NORMALIZANDO ASSET 3D...',
      loadingSubtitle: 'Invocando DRACOLoader oficial Google CDN & RoomEnvironment',
      uploadParseError: 'Error parseando el archivo 3D. Asegúrate de que sea un modelo .GLB/.GLTF válido.',
      uploadUnsupportedError: 'Formato no soportado. Sube un archivo .glb, .gltf, .obj o .stl.',
      uploadGenericError: 'Error inesperado al cargar el archivo 3D.',
      proceduralFallbackTitle: 'Fallback procedural activo',
      proceduralFallbackDesc: 'No se pudo cargar el .glb original; mostrando geometría de respaldo.',
      reportClipboardError: 'No se pudo copiar al portapapeles',
      suspenseModalLoading: 'Cargando módulo...',
      modelDescriptions: {
        terminal: {
          title: 'Teléfono Inteligente',
          category: 'Dispositivo Móvil & Hardware Retrofuturista',
          description: 'Smartphone modular retrofuturista modelado a mano en Blender con acabado negro titanio, pantalla táctil y botones laterales.'
        },
        drone: {
          title: 'Iguana',
          category: 'Mascota Cibernética & Escultura 3D',
          description: 'Escultura emblemática de la Iguana modelada a mano en Blender con cresta bioluminiscente y topología anatómica en tiempo real.'
        },
        archviz: {
          title: 'Plato Arqueológico',
          category: 'Patrimonio Cultural & Arqueología',
          description: 'Reconstrucción arqueológica de plato ceremonial con iconografía ancestral, pátina porosa y compresión DRACO aplicada en Blender.'
        },
        fusionCore: {
          title: 'Apartamento Retrofuturista',
          category: 'ArchViz Modular Concept',
          description: 'Concepto de apartamento modular con arquitectura retrofuturista, grandes ventanales y compresión DRACO v1.5.6.'
        },
        microwave: {
          title: 'Microondas Futurista',
          category: 'Props / Electrodoméstico Sci-Fi',
          description: 'Unidad de microondas retrofuturista con interfaz táctil digital, biseles metálicos, cámara interna reforzada y acabado industrial.'
        },
        garita: {
          title: 'Garita Histórica Sci-Fi',
          category: 'Patrimonio Cultural & ArchViz Prop',
          description: 'Inspirada en las emblemáticas garitas coloniales de Puerto Rico, adaptada con materiales reflectantes y acabado clearcoat.'
        },
        atm: {
          title: 'Terminal ATM / Ticket Machine',
          category: 'Hard Surface & Prop Urbano',
          description: 'Terminal interactiva multiservicio y cajero automático retrofuturista con ranuras holográficas, pantalla curva y 3 sets UDIM.'
        },
        robot: {
          title: 'Robot Mecatrónico Y2K',
          category: 'Personaje & Droide Cibernético',
          description: 'Droide bípedo estilizado con estética Y2K modelado en 6 módulos desacoplables para despiece y articulaciones bioluminiscentes.'
        },
        fountain: {
          title: 'Fuente de Centro Comercial Muerto',
          category: 'ArchViz & Escenografía Liminal',
          description: 'Fuente arquitectónica de plaza interior retro con borde pétreo turquesa, pileta escalonada coral y columnas centrales monolíticas PBR.'
        }
      }
    },
    catalog: {
      badge: '// CATÁLOGO DE PRODUCCIÓN',
      title: 'OBRAS PREVIAS & PROPS RETRO-INDUSTRIALES',
      subtitle: 'PRUEBA CADA MODELO EN VIVO EN EL INSPECTION BAY SUPERIOR',
      inspectBtn: 'Inspeccionar 3D',
      specsTextures: 'TEXTURAS:',
      specsLighting: 'ILUMINACIÓN:',
      specsCompression: 'COMPRESIÓN:',
      nativeGlbBadge: 'GLB NATIVO',
      modelAvailableBadge: 'MODELO 3D DISPONIBLE',
      artworks: {
        art1: {
          title: 'Telefono Inteligente',
          category: 'Dispositivo Móvil & Hardware Retrofuturista',
          description: 'Concepto de teléfono inteligente retrofuturista con chasis modular biselado, acabado negro mate, botones metálicos laterales y display táctil de alta definición.',
          textures: 'PBR Titanio Negro & Biseles',
          lighting: 'Micro-facet Specular / PBR'
        },
        art2: {
          title: 'Iguana',
          category: 'Mascota & Escultura 3D',
          description: 'Mascota emblemática cibernética Iguana con cresta bioluminiscente, escamas metálicas facetadas y estructura anatómica optimizada en tiempo real.',
          textures: 'PBR Dual-Coat Anodizado',
          lighting: 'Micro-facet Specular'
        },
        art3: {
          title: 'Plato Arqueológico',
          category: 'Patrimonio Cultural & Arqueología',
          description: 'Reconstrucción tridimensional de plato ceremonial arqueológico con iconografía tallada, textura cerámica porosa y pátina de desgaste milenario.',
          textures: 'Cerámica Ancestral & Arcilla',
          lighting: 'Micro-facet Roughness / PBR'
        },
        art4: {
          title: 'Concepto de Apartamento Retrofuturista',
          category: 'ArchViz Modular Concept',
          description: 'Pabellón habitacional y concepto de apartamento modular retrofuturista con pórticos voladizos, ventanales panorámicos y estética brutalista contemporánea.',
          textures: 'Concreto & Vidrio Dieléctrico',
          lighting: 'Transmission 0.9 / ACES'
        },
        art5: {
          title: 'Microondas Futurista',
          category: 'Props / Electrodoméstico Sci-Fi',
          description: 'Unidad de cocción por microondas retrofuturista con interfaz táctil digital, cámara interna reforzada y acabado industrial con materiales PBR.',
          textures: 'PBR 2K (Albedo, Normal, Metallic, Roughness, Emissive)',
          lighting: 'PBR Metal/Roughness + Emissive'
        },
        art6: {
          title: 'Garita Histórica Sci-Fi',
          category: 'Patrimonio Cultural & ArchViz Prop',
          description: 'Inspirada en las emblemáticas garitas coloniales de Puerto Rico, reconstruida con mampostería texturizada PBR, cúpula biselada y acabado clearcoat.',
          textures: 'PBR 2K (BaseColor, Normal, Roughness, Clearcoat)',
          lighting: 'Clearcoat & Specular PBR'
        },
        art7: {
          title: 'Terminal ATM / Ticket Machine',
          category: 'Hard Surface & Prop Urbano',
          description: 'Terminal interactiva multiservicio y cajero de boletos retrofuturista con ranuras holográficas, teclado numérico y 3 sets de texturas UDIM de alta fidelidad.',
          textures: '3x Sets UDIM (BaseColor, Normal, Metallic-Roughness, Emissive)',
          lighting: 'PBR + KHR_materials_transmission'
        },
        art8: {
          title: 'Robot Mecatrónico Y2K',
          category: 'Personaje & Droide Cibernético',
          description: 'Droide bípedo estilizado con estética Y2K modelado en 6 módulos desacoplables independientes para vistas explosionadas, articulaciones bioluminiscentes y colores de vértice.',
          textures: 'PBR 4K (Albedo, Normal, Metallic, Roughness, Emissive)',
          lighting: 'PBR Dual-Vertex Color + Emissive'
        },
        art9: {
          title: 'Fuente de Centro Comercial Muerto',
          category: 'ArchViz & Escenografía Liminal',
          description: 'Fuente ornamental de centro comercial nostálgico/liminal con brocal de piedra turquesa, pileta escalonada coral y obelisco de columnas metálicas PBR.',
          textures: 'PBR 2K (BaseColor, Normal, Metallic-Roughness)',
          lighting: 'PBR Metal/Roughness (DRACO)'
        }
      }
    },
    identityHub: {
      role: '3D Artist & Visual Developer · Props, ArchViz & Retro-Industrial',
      manifestoBadge: '// MANIFIESTO PROFESIONAL Y PROPUESTA DE VALOR',
      manifestoText: '""Soy Luis Casanova, resuelvo el problema de que estudios y empresas pierdan tiempo y dinero por la falta de inspección y optimización de sus objetos 3D a través de SGX System y Showcase, a través de un visor de auditoría que detecta los problemas antes de producir."',
      connectivityBadge: '// RED DE CONECTIVIDAD & ESTACIÓN 3D EN VIVO',
      connectivitySub: 'ENLACES RETRO-ILUMINADOS',
      artstationSub: 'Galería de Props 3D & ArchViz',
      linkedinSub: 'Trayectoria & Producción',
      instagramSub: 'WIPs, Renders & Wireframes'
    },
    collaboration: {
      title: '¿Listo para colaborar en mis o tus próximos proyectos?',
      gmailButton: 'Redactar en Gmail',
      gmailTooltip: 'Enviar correo a luis.e.a.fontanez.casanova@gmail.com'
    },
    roadmap: {
      badge: 'SECCIÓN 3 // MATRIZ DE TRAYECTORIA & ROADMAP',
      title: 'VISIÓN ESTRATÉGICA IGUANA3D',
      missionBadge: '// DECLARACIÓN DE MISIÓN OFICIAL IGUANA3D',
      missionQuote: '"Nuestra visión no es solo improvisar tus assets u otros trabajos; también estamos enfocados en aportar valor visual a cada industria relacionada para impulsar a la nueva generación de desarrolladores encargados de consolidar contenido cautivador e imposible de ignorar."',
      missionAuthor: '— Luis Casanova, Fundador de Iguana3D & Desarrollador Visual 3D',
      timelineTitle: 'CRONOGRAMA DE EXPANSIÓN TECNOLÓGICA & CREATIVA',
      timelineVersion: 'TIMELINE V2026-2027',
      phase1: {
        tag: 'FASE 1 // DESPLIEGUE FUNDACIONAL',
        title: 'Lanzamiento de Estación 3D WebGL (IguanaNet)',
        status: '✓ COMPLETADO & ACTIVO',
        description: 'Despliegue de la arquitectura de 4 capas: The Void (Three.js), DOM Matrix (Scrollytelling), Glass HUD (Telemetría viva) y Gatekeeper.'
      },
      phase2: {
        tag: 'FASE 2 // EN DESARROLLO',
        title: 'Expansión de Librería de Props & Assets DRACO',
        status: 'EN PROGRESO (Q2 2026)',
        description: 'Integración de colecciones de props sci-fi y retro-industriales con compresión geométrica DRACO v1.5.6 lista para motores de juegos como Unreal Engine 5 y Unity.'
      },
      phase3: {
        tag: 'FASE 3 // HORIZONTE 2027',
        title: 'Pipeline Interactivo de ArchViz & Configuración PBR',
        status: 'PLANIFICADO',
        description: 'Entornos habitacionales inmersivos de renderizado en tiempo real, shaders de iluminación global e interactividad espacial multiusuario.'
      },
      footerStatus: 'SISTEMA OPERATIVO // WEBGL 2.0 ONLINE // HUMACAO, PR'
    }
  },
  en: {
    gatekeeper: {
      langSelectHeader: '// REGIONAL PROTOCOL // SELECT LANGUAGE',
      langSelectTitle: 'SELECT SYSTEM LANGUAGE',
      langSelectSubtitle: 'Select your language before loading the sequential boot sequence and 3D WebGL engine.',
      spanishTitle: 'ESPAÑOL',
      spanishSubtitle: 'Spanish · Primary Protocol',
      englishTitle: 'ENGLISH',
      englishSubtitle: 'International English Protocol',
      bootSeq1: 'BOOT_SEQUENCE: 3D OMNI-CANVAS PROTOCOL',
      bootSeq2: 'WEBGL 2.0 & THREE.JS R186 ENGINE INITIALIZED',
      bootSeq3: 'DRACO LOADER v1.5.6 (GOOGLE CDN) & ROOM ENVIRONMENT',
      bootSeq4: '4-LAYER HIERARCHY MOUNTED: VOID / DOM / HUD / GATEKEEPER',
      manifestoLabel: '// FOUNDATIONAL MANIFESTO',
      manifestoTypewriter: 'Ambition, Immersion and Imagination.',
      manifestoSubtitle: 'Real-time 3D WebGL inspection & technical auditing station',
      accessBtn: '[ ACCESS SYSTEM / ENTERING A NEW WORLD ]',
      zeroFriction: 'Zero-Friction WebGL',
      stageHotkey: 'Press [F] for Theater Mode',
      audioOn: 'AUDIO: ON',
      audioOff: 'AUDIO: OFF',
      artistBadge: 'LUIS CASANOVA · 3D ARTIST',
      switchLangTooltip: 'Switch to Spanish',
      spanishHint: 'Load Spanish protocol',
      englishHint: 'Load international English protocol',
      langSwitchFooterHint: 'You can switch languages at any time from the top bar',
      skipIntroBtn: 'ENTER 3D STUDIO',
      previewBootBtn: 'Preview Boot Sequence'
    },
    app: {
      loadingPortfolio: 'Loading 3D studio & catalog...'
    },
    hud: {
      roleSubtitle: '3D Artist & Visual Dev',
      navInspectionBay: '[01 // 3D STUDIO]',
      navCatalog: '[02 // 3D CATALOG]',
      navManifesto: '[02 // PROFILE & MANIFESTO]',
      navRoadmap: '[03 // ROADMAP]',
      navStudio: '3D STUDIO',
      navProfileDrawer: 'PROFILE & MANIFESTO',
      navRoadmapDrawer: 'ROADMAP',
      introGate: 'Intro Gate',
      introGateTooltip: 'Return to Access Terminal',
      audioTooltipOn: 'Mute Audio [M]',
      audioTooltipOff: 'Unmute Audio [M]',
      stageTooltipExit: 'Show Side Panels [F]',
      stageTooltipEnter: 'Full-Width Theater Mode [F]',
      langToggleTooltip: 'Toggle language (ES / EN)',
      briefBtn: 'BRIEF',
      briefTooltip: 'Open 3D Pipeline & Software Brief Evaluator (WebGL, Engines, ArchViz, 3D Print)',
      qualityBtn: 'QUALITY',
      qualityMenuTitle: 'RENDER QUALITY PROFILE',
      qualityAuto: 'Automatic',
      qualityHigh: 'High',
      qualityMedium: 'Medium',
      qualityLow: 'Low',
      qualityManualActive: 'Manual (auto disabled)',
      qualityAutoActive: 'Automatic with hysteresis',
      installBtn: 'INSTALL APP',
      installTooltip: 'Install IguanaNet to Home Screen (standalone, no browser bar)',
      installIosBtn: 'ADD TO HOME (iOS)',
      installIosTitle: 'Install on iPhone / iPad',
      installIosStep1: 'Tap the Share button in Safari toolbar.',
      installIosStep2: 'Scroll down and tap "Add to Home Screen".',
      installIosClose: 'Got it'
    },
    inspectionBay: {
      badge: '// HIGH-FIDELITY WEBGL 3D VIEWER',
      title: 'INSPECTION BAY // ASSET EVALUATION',
      subtitle: 'Test interactive meshes, inspect PBR topology, and upload custom .GLB/.OBJ files with zero friction.',
      tabs: {
        terminal: 'Smartphone',
        drone: 'Iguana',
        archviz: 'Archaeological Plate',
        fusionCore: 'Retrofuturistic Apartment',
        microwave: 'Futuristic Microwave',
        garita: 'Historic Sentry Box',
        atm: 'ATM Terminal',
        robot: 'Y2K Robot',
        fountain: 'Dead Mall Fountain',
        upload: 'Upload .GLB/.OBJ'
      },
      controlsTitle: '// DISPLAY CONTROLS',
      wireframe: 'Wireframe Mesh',
      autoRotate: 'Auto Rotation',
      resetCam: 'Reset Camera',
      exposure: 'Exposure / Light',
      explodedView: 'Exploded View',
      explodedViewShort: 'Explosion',
      explosionDistance: 'Disassembly Distance',
      guideLines: 'CAD Guide Lines',
      autoExplode: 'Auto-Cycle',
      measureTool: 'MEASURE',
      measureClear: 'CLEAR MEASUREMENTS',
      measureHintP1: 'MEASURE: Click model for start point · Esc cancels',
      measureHintP2: 'P1 set · Click model to close segment · Esc cancels',
      blenderTutorial: 'Blender GLB Tutorial',
      tutorialTitle: 'Engineering Guide: Creating Exploded Views in Blender for GLB',
      closeTutorial: 'Close Technical Guide',
      telemetryTitle: '// REAL-TIME TELEMETRY',
      vertices: 'VERTICES',
      triangles: 'TRIANGLES',
      drawCalls: 'DRAW CALLS',
      dracoStatus: 'DRACO STATUS',
      auditTitle: '3D AUDIT',
      auditProfileLabel: 'PROFILE:',
      auditVerdictLabel: 'VERDICT:',
      auditPass: 'PASS',
      auditWarn: 'WARN',
      auditFail: 'FAIL',
      auditUnknown: 'N/A',
      auditWeight: 'File Size',
      auditMaxTex: 'Max Texture',
      auditGltfValidator: 'glTF Validator',
      validatorTitle: '3D VALIDATOR',
      validatorBtn: 'VALIDATE',
      validatorRunning: 'Validating...',
      validatorNotApplicable: 'Not applicable',
      validatorPending: 'Pending',
      validatorErrors: 'err',
      validatorWarnings: 'warn',
      validatorInfos: 'info',
      validatorSeverityError: 'ERROR',
      validatorSeverityWarning: 'WARNING',
      validatorSeverityInfo: 'INFO',
      validatorSeverityHint: 'HINT',
      validatorShowMessages: 'Show messages',
      validatorHideMessages: 'Hide messages',
      validatorNoMessages: 'No validator messages reported.',
      validatorTruncated: 'Output truncated at message limit.',
      reportBtn: 'REPORT',
      reportTitle: '3D TECHNICAL AUDIT REPORT',
      reportSubtitle: 'Asset Validation',
      reportAsset: 'Asset',
      reportDate: 'Issued at',
      reportProfile: 'Budget Profile',
      reportDimensions: 'Real Dimensions (m)',
      reportAvgFps: 'Measured Avg FPS',
      reportSnapshot: 'Viewport Capture',
      reportAuditTable: 'Khronos 3D Commerce Compliance Table',
      reportValidatorSummary: 'Official glTF Validator Summary',
      reportMeasurements: 'Spatial Measurements (MEASURE)',
      reportExportJson: 'EXPORT JSON',
      reportPrintPdf: 'PRINT / PDF',
      reportCopyLink: 'COPY LINK',
      reportCopiedLink: 'LINK COPIED',
      reportClose: 'CLOSE',
      reportCriterion: 'Criterion',
      reportMeasured: 'Measured',
      reportBudget: 'Limit / Target',
      reportStatus: 'Status',
      reportGlobalVerdict: 'Global Verdict',
      reportShareUrl: 'Shareable Link',
      reportDistance: 'Real Distance',
      reportSegment: 'Segment',
      briefBtn: 'BRIEF',
      briefModalTitle: '3D PRODUCTION PIPELINE DIAGNOSIS & SOFTWARE BRIEFS',
      briefModalSubtitle: 'Evaluate your active 3D model against real-world WebGL, game engine, ArchViz/VFX, and 3D printing targets',
      briefFictionalNotice: 'PIPELINE BENCHMARK SIMULATION: Reference budgets calibrated to real-world WebGL, game engine, offline renderer, and additive manufacturing workflows.',
      briefScenarioListLabel: '1. Choose target environment',
      briefPresetLabel: '2. Specific software or external use',
      briefFormatsLabel: 'Interchange formats',
      briefShaderLabel: 'Shader & material pipeline',
      briefTopologyLabel: 'Live geometry & topology check',
      briefChecklistTitle: 'Export & topology checklist for this software',
      briefNotApplicable: 'N/A (Not applicable)',
      briefAssetSelectorLabel: '3. Catalog asset to evaluate',
      briefUploadedAssetOption: 'Uploaded file:',
      briefSuggestedAsset: 'Suggested',
      briefUsageNoteLabel: 'Environment notes',
      briefBudgetLimitsLabel: 'Target budget',
      briefVerdictCompliant: 'COMPLIES',
      briefVerdictNonCompliant: 'DOES NOT COMPLY',
      briefVerdictPending: 'PENDING (—)',
      briefVerdictWithWarnings: 'COMPLIES WITH ADVISORIES',
      briefCausesTitle: 'Detected causes',
      briefArtistFixTitle: 'What a 3D artist would optimize for this software',
      briefNoIssuesMsg: 'All applicable metrics satisfy this pipeline budget.',
      briefPendingMsg: 'Some metrics remain unmeasured (shown as —). Run validation or wait for first rendered frame.',
      briefRunGltfValidate: 'RUN GLTF VALIDATION',
      briefShareCardTitle: 'Shareable Pipeline Verdict',
      briefCopySummary: 'COPY SUMMARY',
      briefCopiedSummary: 'SUMMARY COPIED',
      briefOpenInReport: 'OPEN IN REPORT (PDF / JSON)',
      briefReportSectionTitle: '3D Software Pipeline Evaluation',
      currentAsset: 'ACTIVE ASSET:',
      activeBadge: 'ACTIVE',
      dragDropPrompt: 'Drag & drop your .GLB, .GLTF, or .OBJ file here',
      orBrowse: 'or click to browse your files',
      loadingModel: 'Loading 3D model and decoding DRACO...',
      preloadHint: 'On-demand loading active · No .glb downloads until you request it.',
      preloadLoadBtn: 'LOAD 3D MODEL',
      preloadZeroBytes: '0 B downloaded',
      heavyConfirmPrefix: 'This model is',
      heavyConfirmSuffix: 'Load anyway?',
      heavyConfirmQuestion: 'Recommended on Wi-Fi or capable mobile GPU.',
      heavyLoadBtn: 'Load model',
      heavyCancelBtn: 'Cancel',
      expandBtn: 'EXPAND',
      collapseBtn: 'COLLAPSE',
      expandTooltip: 'Expand viewer to fullscreen [E]',
      collapseTooltip: 'Exit expanded viewer [E / Esc]',
      theaterBtn: 'THEATER',
      theaterExitBtn: 'DEFAULT',
      theaterEnterTooltip: 'Full-width Theater mode [F]',
      theaterExitTooltip: 'Return to contained width [F]',
      prevModelTooltip: 'Previous model',
      nextModelTooltip: 'Next model',
      modelSwitcherLabel: 'Model switcher',
      telemetryToggleShow: 'Show telemetry & audit',
      telemetryToggleHide: 'Hide telemetry & audit',
      telemetryDrawerTitle: 'TECHNICAL TELEMETRY',
      closeTelemetryTooltip: 'Close telemetry panel [Esc]',
      expandedMoreBtn: 'MORE',
      expandedExitBtn: 'EXIT',
      doubleTapHint: 'Double tap or double click to toggle expanded',
      rotateHintText: 'Rotate your phone for a wider view',
      rotateHintDismiss: 'Dismiss rotation hint',
      touchOrbitHint: '1 finger: orbit · 2 fingers: zoom · Double-tap: expand',
      touchOrbitHintDismiss: 'Dismiss touch hint',
      contextRecovering: 'Recovering viewer…',
      contextRestartBtn: 'Restart viewer',
      contextLowDowngradeTitle: 'LOW profile enabled automatically',
      contextLowDowngradeDesc: 'Auto upscaling locked for this session after >2 WebGL context losses.',
      dismissNoticeLabel: 'Dismiss notice',
      headerTitle: 'INSPECTION BAY // 3D INSPECTOR',
      headerSubtitle: '3D SHOWCASE // PBR & DRACO VALIDATION',
      dropPromptTitle: 'DROP 3D ASSET TO INSPECT',
      dropPromptSubtitle: 'DRACO v1.5.6 decoding via Google CDN · PBR RoomEnvironment',
      loadingTitle: 'DECODING AND NORMALIZING 3D ASSET...',
      loadingSubtitle: 'Invoking official Google CDN DRACOLoader & RoomEnvironment',
      uploadParseError: 'Error parsing the 3D file. Ensure it is a valid .GLB/.GLTF model.',
      uploadUnsupportedError: 'Unsupported format. Upload a .glb, .gltf, .obj, or .stl file.',
      uploadGenericError: 'Unexpected error while loading the 3D file.',
      proceduralFallbackTitle: 'Procedural fallback active',
      proceduralFallbackDesc: 'Could not load original .glb; displaying fallback geometry.',
      reportClipboardError: 'Could not copy to clipboard',
      suspenseModalLoading: 'Loading module...',
      modelDescriptions: {
        terminal: {
          title: 'Smartphone',
          category: 'Mobile Device & Retrofuturistic Hardware',
          description: 'Retrofuturistic modular smartphone hand-crafted in Blender with black titanium finish, touchscreen, and lateral buttons.'
        },
        drone: {
          title: 'Iguana',
          category: 'Cybernetic Mascot & 3D Sculpture',
          description: 'Signature cybernetic Iguana sculpture hand-crafted in Blender with bioluminescent crest and real-time anatomical topology.'
        },
        archviz: {
          title: 'Archaeological Plate',
          category: 'Cultural Heritage & Archaeology',
          description: 'Archaeological reconstruction of ceremonial plate with ancestral iconography, porous clay patina, and DRACO compression applied in Blender.'
        },
        fusionCore: {
          title: 'Retrofuturistic Apartment',
          category: 'Modular ArchViz Concept',
          description: 'Modular apartment concept featuring retrofuturistic architecture, sweeping panoramic windows, and DRACO v1.5.6 compression.'
        },
        microwave: {
          title: 'Futuristic Microwave',
          category: 'Props / Sci-Fi Appliance',
          description: 'Retro-futuristic microwave unit with digital touch interface, metallic bevels, reinforced cavity, and industrial finish.'
        },
        garita: {
          title: 'Historic Sci-Fi Sentry Box',
          category: 'Cultural Heritage & ArchViz Prop',
          description: 'Inspired by the iconic colonial sentry boxes of San Juan, Puerto Rico, adapted with reflective PBR materials and clearcoat finish.'
        },
        atm: {
          title: 'ATM Ticket Machine',
          category: 'Hard Surface & Urban Prop',
          description: 'Multi-service interactive terminal and retro-futuristic ATM featuring holographic card slots, curved screen, and 3 UDIM sets.'
        },
        robot: {
          title: 'Y2K Mechatronic Robot',
          category: 'Character & Cybernetic Droid',
          description: 'Stylized Y2K bipedal droid modeled in 6 detachable modules for exploded inspection, bioluminescent joints, and vertex colors.'
        },
        fountain: {
          title: 'Dead Mall Fountain',
          category: 'ArchViz & Liminal Scenery',
          description: 'Retro indoor mall fountain prop with turquoise stone perimeter, stepped coral basin, and central metallic PBR pillars.'
        }
      }
    },
    catalog: {
      badge: '// PRODUCTION CATALOG',
      title: 'PREVIOUS WORKS & RETRO-INDUSTRIAL PROPS',
      subtitle: 'TEST EACH MODEL LIVE IN THE INSPECTION BAY ABOVE',
      inspectBtn: 'Inspect 3D',
      specsTextures: 'TEXTURES:',
      specsLighting: 'LIGHTING:',
      specsCompression: 'COMPRESSION:',
      nativeGlbBadge: 'NATIVE GLB',
      modelAvailableBadge: '3D MODEL AVAILABLE',
      artworks: {
        art1: {
          title: 'Smartphone',
          category: 'Mobile Device & Retrofuturistic Hardware',
          description: 'Retrofuturistic smartphone concept featuring beveled modular chassis, matte black finish, lateral metallic buttons, and high-definition touch display.',
          textures: 'PBR Black Titanium & Bevels',
          lighting: 'Micro-facet Specular / PBR'
        },
        art2: {
          title: 'Iguana',
          category: 'Mascot & 3D Sculpture',
          description: 'Emblematic cybernetic Iguana mascot featuring bioluminescent crest, faceted metallic scales, and real-time optimized anatomical structure.',
          textures: 'PBR Anodized Dual-Coat',
          lighting: 'Micro-facet Specular'
        },
        art3: {
          title: 'Archaeological Plate',
          category: 'Cultural Heritage & Archaeology',
          description: 'Three-dimensional reconstruction of a ceremonial archaeological plate with carved iconography, porous ceramic texture, and millennial patina.',
          textures: 'Ancestral Ceramic & Clay',
          lighting: 'Micro-facet Roughness / PBR'
        },
        art4: {
          title: 'Retrofuturistic Apartment Concept',
          category: 'Modular ArchViz Concept',
          description: 'Residential pavilion and retrofuturistic modular apartment concept with cantilevered porticos, panoramic windows, and contemporary brutalist aesthetics.',
          textures: 'Concrete & Dielectric Glass',
          lighting: 'Transmission 0.9 / ACES'
        },
        art5: {
          title: 'Futuristic Microwave',
          category: 'Props / Sci-Fi Appliance',
          description: 'Retro-futuristic microwave cooking unit featuring tactile digital interface, reinforced cavity, and industrial finish with PBR materials.',
          textures: 'PBR 2K (Albedo, Normal, Metallic, Roughness, Emissive)',
          lighting: 'PBR Metal/Roughness + Emissive'
        },
        art6: {
          title: 'Historic Sci-Fi Sentry Box (Garita)',
          category: 'Cultural Heritage & ArchViz Prop',
          description: 'Inspired by the iconic colonial sentry boxes of Puerto Rico, rebuilt with weathered stone PBR textures, beveled dome, and clearcoat finish.',
          textures: 'PBR 2K (BaseColor, Normal, Roughness, Clearcoat)',
          lighting: 'Clearcoat & Specular PBR'
        },
        art7: {
          title: 'ATM Ticket Machine',
          category: 'Hard Surface & Urban Prop',
          description: 'Interactive multi-service terminal and retro-futuristic ticket dispenser featuring holographic card slots, numeric keypad, and 3 UDIM texture sets.',
          textures: '3x Sets UDIM (BaseColor, Normal, Metallic-Roughness, Emissive)',
          lighting: 'PBR + KHR_materials_transmission'
        },
        art8: {
          title: 'Y2K Mechatronic Robot',
          category: 'Character & Cybernetic Droid',
          description: 'Stylized Y2K bipedal droid modeled in 6 independent detachable modules for exploded views, bioluminescent articulation joints, and vertex colors.',
          textures: 'PBR 4K (Albedo, Normal, Metallic, Roughness, Emissive)',
          lighting: 'PBR Dual-Vertex Color + Emissive'
        },
        art9: {
          title: 'Dead Mall Fountain',
          category: 'ArchViz & Liminal Scenery',
          description: 'Nostalgic liminal mall atrium fountain featuring turquoise stone curbing, stepped coral water tier, and sleek dark metallic center columns.',
          textures: 'PBR 2K (BaseColor, Normal, Metallic-Roughness)',
          lighting: 'PBR Metal/Roughness (DRACO)'
        }
      }
    },
    identityHub: {
      role: '3D Artist & Visual Developer · Props, ArchViz & Retro-Industrial',
      manifestoBadge: '// PROFESSIONAL MANIFESTO & VALUE PROPOSITION',
      manifestoText: '"I am Luis Casanova. Through SGX System and Showcase, I help studios and companies avoid wasting time and money—caused by a lack of inspection and optimization of their 3D assets—by providing an auditing viewer that detects issues before production begins."',
      connectivityBadge: '// CONNECTIVITY NETWORK & LIVE 3D STATION',
      connectivitySub: 'RETRO-ILLUMINATED LINKS',
      artstationSub: '3D Props & ArchViz Gallery',
      linkedinSub: 'Career Trajectory & Production',
      instagramSub: 'WIPs, Renders & Wireframes'
    },
    collaboration: {
      title: 'Ready to collaborate on upcoming projects?',
      gmailButton: 'Compose in Gmail',
      gmailTooltip: 'Send email to luis.e.a.fontanez.casanova@gmail.com'
    },
    roadmap: {
      badge: 'SECTION 3 // TRAJECTORY MATRIX & ROADMAP',
      title: 'IGUANA3D STRATEGIC VISION',
      missionBadge: '// OFFICIAL IGUANA3D MISSION STATEMENT',
      missionQuote: '"Our vision is not merely to improvise your assets or other projects; I am equally focused on making visual contributions across every related industry to cement the next generation of developers tasked with establishing captivating, impossible-to-ignore content."',
      missionAuthor: '— Luis Casanova, Founder of Iguana3D & 3D Visual Developer',
      timelineTitle: 'TECHNOLOGICAL & CREATIVE EXPANSION TIMELINE',
      timelineVersion: 'TIMELINE V2026-2027',
      phase1: {
        tag: 'PHASE 1 // FOUNDATIONAL DEPLOYMENT',
        title: 'WebGL 3D Station Launch (IguanaNet)',
        status: '✓ COMPLETED & ACTIVE',
        description: 'Deployment of 4-layer architecture: The Void (Three.js), DOM Matrix (Scrollytelling), Glass HUD (Live Telemetry), and Gatekeeper.'
      },
      phase2: {
        tag: 'PHASE 2 // IN DEVELOPMENT',
        title: 'DRACO Props & Asset Library Expansion',
        status: 'IN PROGRESS (Q2 2026)',
        description: 'Integration of sci-fi and retro-industrial prop collections with DRACO v1.5.6 geometry compression ready for game engines like Unreal Engine 5 and Unity.'
      },
      phase3: {
        tag: 'PHASE 3 // 2027 HORIZON',
        title: 'Interactive ArchViz Pipeline & PBR Configurator',
        status: 'PLANNED',
        description: 'Real-time immersive architectural environments, global illumination shaders, and spatial multi-user interactivity.'
      },
      footerStatus: 'SYSTEM OPERATIONAL // WEBGL 2.0 ONLINE // HUMACAO, PR'
    }
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = 'iguananet_site_language';

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      if (urlLang === 'es' || urlLang === 'en') {
        localStorage.setItem(STORAGE_KEY, urlLang);
        return urlLang;
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'es' || saved === 'en') {
        return saved;
      }
    }
    return 'es';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('lang') !== language) {
      url.searchParams.set('lang', language);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  const toggleLanguage = () => {
    const nextLang: Language = language === 'es' ? 'en' : 'es';
    soundEngine.playClickSound();
    setLanguage(nextLang);
  };

  const t = translationsMap[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
