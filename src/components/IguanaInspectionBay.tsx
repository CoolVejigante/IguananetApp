/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Section 2: Inspection Bay - SGX.Showcase
 * The Grimoire v2026.5 Architecture:
 * - RoomEnvironment (prevents pitch-black PBR models)
 * - DRACOLoader with official Google CDN ('https://www.gstatic.com/draco/versioned/decoders/1.5.6/')
 * - CORS mitigation: loader.setCrossOrigin('anonymous')
 * - Deep GPU memory cleanup (.dispose()) on geometries, materials, and textures
 * - Wireframe Toggle (Tangerine #F57E00)
 * - Telemetry Box: Vertices, Triangles, DRACO compression status, Draw Calls
 */

import React, { Suspense, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  Box,
  Layers,
  RotateCw,
  RefreshCw,
  Upload,
  Cpu,
  ShieldCheck,
  Sun,
  Eye,
  Activity,
  AlertCircle,
  X,
  Palette,
  CheckCircle2,
  Terminal,
  Maximize2,
  Sliders,
  Play,
  Pause,
  HelpCircle,
  Boxes,
  Sparkles,
  ExternalLink,
  Split,
  Ruler,
  Trash2,
  FileCheck2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RectangleHorizontal,
  FileText,
  Briefcase,
  Building2,
  User,
  RotateCcw,
  Move,
  ArrowDownToLine
} from 'lucide-react';
import type { GltfIssueSeverity, GltfValidationReport } from 'gltf-validator';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import { useViewportMode } from '../hooks/useViewportMode';
import { ExpandableViewer } from './ExpandableViewer';
import {
  ExpandedHudChrome,
  MoreToolsDrawer,
  TelemetryDrawer
} from './InspectionBayOverlays';
import { ViewerToolbar } from './ViewerToolbar';
import {
  useInspectionData,
  MeasurementAnchor,
  MeasurementRecord,
  GltfValidationSummary,
  type MobileStudioTab
} from '../context/InspectionDataContext';
import type { QualityProfileConfig } from '../quality/qualityProfiles';
import { StudioInspectorPanel, type InspectorTabId } from './StudioInspectorPanel';
import {
  InspectedPartSummary,
  resolvePartEducation
} from '../models/educationalCatalog';
import {
  BLENDER_MODELS_REGISTRY,
  BuiltinModelId,
  HEAVY_MODEL_THRESHOLD_BYTES,
  isBuiltinModelId,
  NON_INSPECTABLE_MODELS,
  resolveModelUrl
} from '../models/registry';
import {
  AUDIT_PROFILES,
  AUDIT_PROFILE_LIST,
  AuditProfileId,
  BYTES_PER_MB,
  DEFAULT_AUDIT_PROFILE_ID,
  isAuditProfileId
} from '../audit/profiles';
import {
  AuditCriterionStatus,
  AuditGlobalVerdict,
  evaluate
} from '../audit/evaluate';
import {
  AssetTopologyProbe,
  EMPTY_TOPOLOGY_PROBE,
  probeObjectTopology
} from '../audit/meshProbe';
import { validateGlbBytes, hasExternalGltfResources } from '../audit/validateGltf';
import {
  CLIENT_BRIEFS_BY_ID,
  ClientBriefId,
  SoftwarePresetId,
  evaluateClientBrief,
  getPresetForBrief
} from '../briefs';
import { StatusChip, StatusChipTone } from './StatusChip';
import type { AuditReportData } from './AuditReportModal';
import type { CatalogModelChoice } from './ClientBriefModal';
import {
  IS_DEBUG_MODE,
  pushMainDebugSnapshot,
  registerResetMinFpsHandler
} from '../debug/debugTelemetry';
import {
  disposeGroupChildren,
  disposeMaterialTree,
  disposeObject3D
} from '../utils/threeDispose';
import { buildCompositeGroup } from '../three/proceduralModels';
import {
  type AxialAxis,
  type ExplodeMode,
  type ExplodeSpeed,
  type ExplodedAssembly,
  type ExplodedPiece,
  EXPLODE_ANIM_BASE_MS,
  EXPLODE_DEFAULT_TARGET_T,
  EXPLODE_MAX_T,
  applyExplodedAssembly,
  buildExplodedAssembly,
  clearGuideLinesGroup,
  computeExplosionOffsets,
  easeInOutCubic
} from '../three/explodedView';
import { ExplodedViewPanel } from './ExplodedViewPanel';
import {
  type MaterialQualityBackup,
  type TextureQualityBackup,
  applyMaterialQualityLod,
  captureRestMatrices,
  createMeasurementAnchor,
  distanceToMeters,
  resolveAnchorRestInRoot,
  resolveAnchorWorld
} from '../three/measurements';
import {
  type AdaptiveGridSpec,
  type ModelUpAxis,
  applyModelOrientation,
  buildAdaptiveFloorGrid,
  buildContactShadowPlane,
  chooseAdaptiveGridSpec,
  computeExactWorldBox3,
  disposeFloorGridGroup,
  groundModel
} from '../three/grounding';
import {
  type ComparisonPropId,
  type SourceUnitId,
  SOURCE_UNIT_FACTORS,
  buildHumanScaleSilhouette,
  buildSkyscraperComparisonProp,
  disposeComparisonProp,
  groundHumanComparisonProp,
  positionComparisonProps,
  resolveModelUnitScale,
  updateComparisonLabel
} from '../three/scale';
import {
  type UnitSystem,
  computeAssetMeshMetrics,
  computeComparisonSummary,
  computeMeshSurfaceAreaM2,
  formatArea,
  formatClearance,
  formatDimensionsTuple,
  formatDistanceLabel,
  formatHeightPrimary,
  formatHumanHeightBadge,
  formatSkyscraperHeightBadge
} from '../three/units';

export type { ExplodedPiece };

const AuditReportModal = React.lazy(() =>
  import('./AuditReportModal').then((m) => ({ default: m.AuditReportModal }))
);
const ClientBriefModal = React.lazy(() =>
  import('./ClientBriefModal').then((m) => ({ default: m.ClientBriefModal }))
);

interface IguanaInspectionBayProps {
  initialModel?: BuiltinModelId;
  inspectRequestSeq?: number;
  onModelChange?: (modelId: BuiltinModelId) => void;
  onExpandedChange?: (expanded: boolean) => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  isTheaterMode?: boolean;
  onToggleTheaterMode?: () => void;
  leftRailSlot?: React.ReactNode;
  mobileStudioTab?: MobileStudioTab;
  onMobileStudioTabChange?: (tab: MobileStudioTab) => void;
}

export const IguanaInspectionBay: React.FC<IguanaInspectionBayProps> = ({
  initialModel = 'TERMINAL',
  inspectRequestSeq = 0,
  onModelChange,
  onExpandedChange,
  isMuted = false,
  onToggleMute,
  isTheaterMode = false,
  onToggleTheaterMode,
  leftRailSlot,
  mobileStudioTab = 'viewer',
  onMobileStudioTabChange
}) => {
  const { t, language } = useLanguage();
  const { isShortLandscape, isUltraShortLandscape } = useViewportMode();
  const {
    mode: qualityMode,
    tier: qualityTier,
    profile: qualityProfile,
    isCoarsePointer,
    lowDowngradeNoticeVisible,
    selectManualTier,
    enableAutoMode,
    reportFpsSample,
    reportWebglContextLoss,
    dismissLowDowngradeNotice
  } = useQuality();
  const {
    measurements,
    addMeasurement,
    removeMeasurement,
    clearMeasurements,
    rescaleMeasurementsForModel,
    setAuditSnapshot,
    isBriefModalOpen,
    setIsBriefModalOpen,
    selectedBriefId,
    setSelectedBriefId,
    selectedBriefPresetId,
    setSelectedBriefPresetId,
    isStudioChromeHidden,
    setIsStudioChromeHidden
  } = useInspectionData();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevInitialModelPropRef = useRef<BuiltinModelId>(initialModel);
  const prevInspectRequestSeqRef = useRef<number>(inspectRequestSeq);
  const loadSeqRef = useRef<number>(0);
  const validationSeqRef = useRef<number>(0);
  const dracoLoaderRef = useRef<DRACOLoader | null>(null);
  const contextRecoveryTimerRef = useRef<number | null>(null);
  const uploadedFileRef = useRef<File | null>(null);
  const latestAssetBufferRef = useRef<{
    buffer: ArrayBuffer | null;
    fileName: string;
    kind: 'glb' | 'gltf-embedded' | 'gltf-external' | 'obj' | 'stl' | 'procedural';
  } | null>(null);

  const [auditProfileId, setAuditProfileId] = useState<AuditProfileId>(() => {
    if (typeof window === 'undefined') return DEFAULT_AUDIT_PROFILE_ID;
    const param = new URLSearchParams(window.location.search).get('profile');
    return isAuditProfileId(param) ? param : DEFAULT_AUDIT_PROFILE_ID;
  });
  const auditProfileIdRef = useRef<AuditProfileId>(auditProfileId);
  auditProfileIdRef.current = auditProfileId;

  const [validationState, setValidationState] = useState<{
    status: 'idle' | 'validating' | 'ready' | 'not_applicable' | 'error';
    report: GltfValidationReport | null;
    errorMessage: string | null;
  }>({
    status: 'idle',
    report: null,
    errorMessage: null
  });
  const validationStateRef = useRef(validationState);
  validationStateRef.current = validationState;
  const [isValidatorDropdownOpen, setIsValidatorDropdownOpen] = useState<boolean>(false);
  const [activeReport, setActiveReport] = useState<AuditReportData | null>(null);

  const [activeModelId, setActiveModelId] = useState<BuiltinModelId>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('model');
      if (isBuiltinModelId(param)) return param;
    }
    return initialModel;
  });
  const [isWireframe, setIsWireframe] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [exposure, setExposure] = useState<number>(1.15);
  const exposureRef = useRef<number>(exposure);
  exposureRef.current = exposure;
  const [modelYawDeg, setModelYawDeg] = useState<number>(0);
  const modelUpAxisRef = useRef<ModelUpAxis>('Y');
  const modelYawDegRef = useRef<number>(0);
  const modelPivotRef = useRef<THREE.Group | null>(null);
  const groundedOffsetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const cachedRestBoxRef = useRef<THREE.Box3 | null>(null);
  const lastGridSpecRef = useRef<AdaptiveGridSpec>(chooseAdaptiveGridSpec(1.0));
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const unitSystemRef = useRef<UnitSystem>('metric');
  unitSystemRef.current = unitSystem;
  const [uploadSourceUnit, setUploadSourceUnit] = useState<SourceUnitId>('m');
  const uploadSourceUnitRef = useRef<SourceUnitId>('m');
  const [showHumanComparison, setShowHumanComparison] = useState<boolean>(false);
  const showHumanComparisonRef = useRef<boolean>(false);
  const [humanTransformMode, setHumanTransformMode] = useState<'translate' | 'rotate'>('translate');
  const humanTransformModeRef = useRef<'translate' | 'rotate'>('translate');
  const [isHumanGizmoVisible, setIsHumanGizmoVisible] = useState<boolean>(true);
  const isHumanGizmoVisibleRef = useRef<boolean>(true);
  const [humanElevationMeters, setHumanElevationMeters] = useState<number>(0);
  const humanElevationRef = useRef<number>(0);
  const [showSkyscraperComparison, setShowSkyscraperComparison] = useState<boolean>(false);
  const showSkyscraperComparisonRef = useRef<boolean>(false);
  const activeUnitScaleRef = useRef<number>(1);
  const rawOrientedSizeRef = useRef<THREE.Vector3>(new THREE.Vector3(1, 1, 1));
  const [uploadedModelName, setUploadedModelName] = useState<string | null>(null);
  const [isCustomUpload, setIsCustomUpload] = useState<boolean>(false);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [proceduralFallbackNotice, setProceduralFallbackNotice] = useState<{
    title: string;
    fileName: string;
  } | null>(null);
  const [measurementsClearedNotice, setMeasurementsClearedNotice] = useState<string | null>(null);
  const measurementsClearedTimerRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [isContextRecovering, setIsContextRecovering] = useState<boolean>(false);
  const [isContextSlowRecovery, setIsContextSlowRecovery] = useState<boolean>(false);
  const [isCanvasFocused, setIsCanvasFocused] = useState<boolean>(false);
  const [hasRequestedModel, setHasRequestedModel] = useState<boolean>(false);
  const [pendingHeavyConfirm, setPendingHeavyConfirm] = useState<{
    modelId: BuiltinModelId;
    title: string;
    fileName: string;
    sizeBytes: number;
  } | null>(null);
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    return !coarse && window.innerWidth >= 1024 && window.innerHeight >= 540;
  });
  const [isMorePanelOpen, setIsMorePanelOpen] = useState<boolean>(false);
  const [isViewerExpandedState, setIsViewerExpandedState] = useState<boolean>(false);
  const [isExpandedQualityOpen, setIsExpandedQualityOpen] = useState<boolean>(false);
  const [isExpandedControlsVisible, setIsExpandedControlsVisible] = useState<boolean>(true);
  const [isControlFocusedWithin, setIsControlFocusedWithin] = useState<boolean>(false);
  const [isPointerInsideControls, setIsPointerInsideControls] = useState<boolean>(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth;
  });
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });
  const [isRotateHintDismissed, setIsRotateHintDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('iguananet_rotate_hint_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [isTouchHintDismissed, setIsTouchHintDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('iguananet_touch_hint_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const autoHideTimerRef = useRef<number | null>(null);
  const isViewerExpandedRef = useRef<boolean>(false);
  isViewerExpandedRef.current = isViewerExpandedState;
  const isExpandedControlsVisibleRef = useRef<boolean>(true);
  isExpandedControlsVisibleRef.current = isExpandedControlsVisible;
  const toggleExpandRef = useRef<() => void>(() => {});

  const clearAutoHideTimer = useCallback(() => {
    if (autoHideTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const hasOpenBlockingPanel =
    isTelemetryOpen ||
    isMorePanelOpen ||
    isExpandedQualityOpen ||
    isBriefModalOpen ||
    Boolean(activeReport) ||
    Boolean(pendingHeavyConfirm) ||
    isContextRecovering ||
    !hasRequestedModel ||
    Boolean(uploadError) ||
    isControlFocusedWithin ||
    isPointerInsideControls;

  const keepControlsOpenRef = useRef<boolean>(false);
  keepControlsOpenRef.current = hasOpenBlockingPanel;

  const scheduleAutoHide = useCallback(() => {
    clearAutoHideTimer();
    if (typeof window === 'undefined') return;
    if (!isViewerExpandedRef.current || keepControlsOpenRef.current) return;
    autoHideTimerRef.current = window.setTimeout(() => {
      autoHideTimerRef.current = null;
      if (isViewerExpandedRef.current && !keepControlsOpenRef.current) {
        setIsExpandedControlsVisible(false);
      }
    }, 3000);
  }, [clearAutoHideTimer]);

  const wakeExpandedControls = useCallback(() => {
    if (!isViewerExpandedRef.current) return;
    if (!isExpandedControlsVisibleRef.current) {
      setIsExpandedControlsVisible(true);
    }
    scheduleAutoHide();
  }, [scheduleAutoHide]);

  const wakeExpandedControlsRef = useRef(wakeExpandedControls);
  wakeExpandedControlsRef.current = wakeExpandedControls;

  useEffect(() => {
    if (!isViewerExpandedState) {
      clearAutoHideTimer();
      setIsExpandedControlsVisible(true);
      return;
    }
    if (hasOpenBlockingPanel) {
      clearAutoHideTimer();
      setIsExpandedControlsVisible(true);
      return;
    }
    scheduleAutoHide();
    return () => clearAutoHideTimer();
  }, [isViewerExpandedState, hasOpenBlockingPanel, scheduleAutoHide, clearAutoHideTimer]);

  const handleExpandedChange = useCallback(
    (expanded: boolean) => {
      setIsViewerExpandedState(expanded);
      isViewerExpandedRef.current = expanded;
      setIsExpandedQualityOpen(false);
      setIsMorePanelOpen(false);
      if (expanded) {
        // Always start expanded mode clean with telemetry collapsed and controls revealed for 3s
        setIsTelemetryOpen(false);
        setIsExpandedControlsVisible(true);
      } else {
        setIsControlFocusedWithin(false);
        setIsPointerInsideControls(false);
        if (isCoarsePointerRef.current) {
          mountRef.current?.blur();
          setIsCanvasFocused(false);
        }
        clearAutoHideTimer();
      }
      onExpandedChange?.(expanded);
    },
    [onExpandedChange, clearAutoHideTimer]
  );

  const handleDismissRotateHint = useCallback(() => {
    setIsRotateHintDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('iguananet_rotate_hint_dismissed', '1');
      } catch {
        // Ignore storage errors in private browsing
      }
    }
  }, []);

  const handleDismissTouchHint = useCallback(() => {
    setIsTouchHintDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('iguananet_touch_hint_dismissed', '1');
      } catch {
        // Ignore storage errors in private browsing
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOrientationState = () => {
      const w = window.visualViewport?.width ?? window.innerWidth;
      const h = window.visualViewport?.height ?? window.innerHeight;
      setIsPortraitViewport(h > w);
      setIsCompactViewport(w < 768);
    };

    syncOrientationState();
    window.addEventListener('resize', syncOrientationState);
    window.addEventListener('orientationchange', syncOrientationState);
    window.visualViewport?.addEventListener('resize', syncOrientationState);
    return () => {
      window.removeEventListener('resize', syncOrientationState);
      window.removeEventListener('orientationchange', syncOrientationState);
      window.visualViewport?.removeEventListener('resize', syncOrientationState);
    };
  }, []);

  const hasRequestedModelRef = useRef<boolean>(false);
  hasRequestedModelRef.current = hasRequestedModel;
  const isLoadingModelRef = useRef<boolean>(false);
  isLoadingModelRef.current = isLoadingModel;
  const isWireframeRef = useRef<boolean>(false);
  isWireframeRef.current = isWireframe;
  const activeModelIdRef = useRef<BuiltinModelId>(activeModelId);
  activeModelIdRef.current = activeModelId;
  const qualityProfileRef = useRef(qualityProfile);
  qualityProfileRef.current = qualityProfile;
  const qualityModeRef = useRef(qualityMode);
  qualityModeRef.current = qualityMode;
  const isCoarsePointerRef = useRef(isCoarsePointer);
  isCoarsePointerRef.current = isCoarsePointer;
  const reportFpsSampleRef = useRef(reportFpsSample);
  reportFpsSampleRef.current = reportFpsSample;
  const reportWebglContextLossRef = useRef(reportWebglContextLoss);
  reportWebglContextLossRef.current = reportWebglContextLoss;
  const isTheaterModeRef = useRef(isTheaterMode);
  isTheaterModeRef.current = isTheaterMode;
  const isCanvasFocusedRef = useRef(isCanvasFocused);
  isCanvasFocusedRef.current = isCanvasFocused;
  const didAutoInitModelRef = useRef<boolean>(false);
  const requestBuiltinModelLoadRef = useRef<
    (id: BuiltinModelId, wireframeOverride?: boolean) => Promise<void> | void
  >(() => {});

  const getSharedDracoLoader = useCallback((): DRACOLoader => {
    if (!dracoLoaderRef.current) {
      const loader = new DRACOLoader();
      const base = import.meta.env.BASE_URL || '/';
      const cleanBase = base.endsWith('/') ? base : `${base}/`;
      loader.setDecoderPath(`${cleanBase}draco/`);
      loader.preload();
      dracoLoaderRef.current = loader;
    }
    return dracoLoaderRef.current;
  }, []);

  useEffect(() => {
    return () => {
      if (dracoLoaderRef.current) {
        dracoLoaderRef.current.dispose();
        dracoLoaderRef.current = null;
      }
    };
  }, []);

  // Herramienta MEDIR (Raycaster 3D + Etiquetas proyectadas por ref)
  const [isMeasureMode, setIsMeasureMode] = useState<boolean>(false);
  const [pendingMeasurePoint, setPendingMeasurePoint] = useState<MeasurementAnchor | null>(null);

  // Exploded View State (Motor Puro de Despiece 0–300% y Enfoque de Piezas)
  const [isExplodedView, setIsExplodedView] = useState<boolean>(false);
  const [explodeFactor, setExplodeFactor] = useState<number>(0); // 0.0 to 3.0 (0% to 300%)
  const [autoExplode, setAutoExplode] = useState<boolean>(false); // Playing state
  const [explodeMode, setExplodeMode] = useState<ExplodeMode>('radial');
  const [explodeAxialAxis, setExplodeAxialAxis] = useState<AxialAxis>('y');
  const [explodeSpeed, setExplodeSpeed] = useState<ExplodeSpeed>(1);
  const [keepAboveFloor, setKeepAboveFloor] = useState<boolean>(true);
  const [showGuideLines, setShowGuideLines] = useState<boolean>(true);
  const [activeExplodedCount, setActiveExplodedCount] = useState<number>(0);
  const [explodedPieces, setExplodedPieces] = useState<ExplodedPiece[]>([]);
  const [focusedPieceId, setFocusedPieceId] = useState<string | null>(null);
  const [hiddenPieceIds, setHiddenPieceIds] = useState<Set<string>>(() => new Set());
  const [pieceSeparationMeters, setPieceSeparationMeters] = useState<Map<string, number>>(
    () => new Map()
  );
  const [isExplodedPanelCollapsed, setIsExplodedPanelCollapsed] = useState<boolean>(false);
  const [isDecomposedStructure, setIsDecomposedStructure] = useState<boolean>(false);

  const explodedAssemblyRef = useRef<ExplodedAssembly | null>(null);
  const explodeFactorRef = useRef<number>(0);
  const autoExplodeRef = useRef<boolean>(false);
  const explodeModeRef = useRef<ExplodeMode>('radial');
  const explodeAxialAxisRef = useRef<AxialAxis>('y');
  const explodeSpeedRef = useRef<ExplodeSpeed>(1);
  const keepAboveFloorRef = useRef<boolean>(true);
  const focusedPieceIdRef = useRef<string | null>(null);
  const hiddenPieceIdsRef = useRef<Set<string>>(new Set());
  const explodeAnimRef = useRef<{
    startT: number;
    endT: number;
    startMs: number;
    durationMs: number;
  } | null>(null);
  const savedOverviewMinDistRef = useRef<number | null>(null);
  const latestSeparationMapRef = useRef<Map<string, number>>(new Map());
  const latestExplodedBoxRef = useRef<THREE.Box3 | null>(null);
  const autoRotateRef = useRef<boolean>(false);
  const showGuideLinesRef = useRef<boolean>(true);
  const isExplodedViewRef = useRef<boolean>(false);
  isExplodedViewRef.current = isExplodedView;
  const handleFocusExplodedPieceRef = useRef<(pieceId: string) => void>(() => {});
  const handleOverviewExplodedCameraRef = useRef<() => void>(() => {});

  // Interactive Clickable 3D Parts, Highlight & Learning Inspector State
  const [inspectedParts, setInspectedParts] = useState<InspectedPartSummary[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('learn');
  const [isBlenderTutorialOpen, setIsBlenderTutorialOpen] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<0 | 1 | 2>(0);
  const [drawerValidatorMsgIdx, setDrawerValidatorMsgIdx] = useState<number>(0);

  const partMeshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const partMeshGroupMapRef = useRef<Map<string, THREE.Mesh[]>>(new Map());
  const highlightClonesRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());
  const selectedPartIdRef = useRef<string | null>(null);
  const hoveredPartIdRef = useRef<string | null>(null);
  const languageRef = useRef(language);
  languageRef.current = language;
  const cameraTweenRef = useRef<{
    startCam: THREE.Vector3;
    endCam: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    startMs: number;
    durationMs: number;
    easing?: 'cubicOut' | 'easeInOutCubic';
  } | null>(null);
  const handleSelectPartRef = useRef<(partId: string | null, focusCamera?: boolean) => void>(() => {});
  const syncHighlightMaterialsRef = useRef<() => void>(() => {});

  const activeModelKey = uploadedModelName ? `upload:${uploadedModelName}` : activeModelId;
  const activeModelDisplayName =
    uploadedModelName || BLENDER_MODELS_REGISTRY[activeModelId]?.title || activeModelId;
  const visibleMeasurements = useMemo(
    () => measurements.filter((m) => m.modelKey === activeModelKey),
    [measurements, activeModelKey]
  );

  const isMeasureModeRef = useRef<boolean>(false);
  const normalizationFactorRef = useRef<number>(1);
  const restMatricesRef = useRef<Map<string, THREE.Matrix4>>(new Map());
  const materialQualityBackupsRef = useRef<WeakMap<THREE.Material, MaterialQualityBackup>>(new WeakMap());
  const textureQualityBackupsRef = useRef<WeakMap<THREE.Texture, TextureQualityBackup>>(new WeakMap());
  const lastLoadedModelKeyRef = useRef<string | null>(null);
  const pendingPointRef = useRef<{ anchor: MeasurementAnchor; modelKey: string } | null>(null);
  const activeModelKeyRef = useRef<string>(activeModelKey);
  const activeModelDisplayNameRef = useRef<string>(activeModelDisplayName);
  const measurementsRef = useRef(measurements);
  const addMeasurementRef = useRef(addMeasurement);
  const clearMeasurementsRef = useRef(clearMeasurements);
  const measureLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const pendingLabelRef = useRef<HTMLDivElement | null>(null);
  const measureRenderItemsRef = useRef<
    Map<
      string,
      {
        id: string;
        a: MeasurementAnchor;
        b: MeasurementAnchor;
        markerA: THREE.Mesh;
        markerB: THREE.Mesh;
        line: THREE.Line;
        posAttr: THREE.BufferAttribute;
      }
    >
  >(new Map());
  const pendingRenderItemRef = useRef<{
    anchor: MeasurementAnchor;
    marker: THREE.Mesh;
  } | null>(null);

  activeModelKeyRef.current = activeModelKey;
  activeModelDisplayNameRef.current = activeModelDisplayName;
  measurementsRef.current = measurements;
  addMeasurementRef.current = addMeasurement;
  clearMeasurementsRef.current = clearMeasurements;

  const showMeasurementsClearedNotice = useCallback(() => {
    if (measurementsClearedTimerRef.current !== null) {
      window.clearTimeout(measurementsClearedTimerRef.current);
    }
    setMeasurementsClearedNotice(
      languageRef.current === 'es'
        ? 'Mediciones limpiadas al cambiar de modelo'
        : 'Measurements cleared on model change'
    );
    measurementsClearedTimerRef.current = window.setTimeout(() => {
      measurementsClearedTimerRef.current = null;
      setMeasurementsClearedNotice(null);
    }, 4500);
  }, []);

  const clearMeasurementsOnModelChange = useCallback(
    (nextModelKey: string) => {
      const prevKey = lastLoadedModelKeyRef.current;
      if (prevKey !== null && prevKey !== nextModelKey) {
        if (measurementsRef.current.length > 0 || pendingPointRef.current !== null) {
          pendingPointRef.current = null;
          setPendingMeasurePoint(null);
          clearMeasurementsRef.current();
          showMeasurementsClearedNotice();
        }
      }
      lastLoadedModelKeyRef.current = nextModelKey;
    },
    [showMeasurementsClearedNotice]
  );

  useEffect(() => {
    return () => {
      if (measurementsClearedTimerRef.current !== null) {
        window.clearTimeout(measurementsClearedTimerRef.current);
        measurementsClearedTimerRef.current = null;
      }
    };
  }, []);

  const perfMonitorRef = useRef<{
    lastTime: number;
    deltas: number[];
    recentFpsSamples: Array<{ t: number; fps: number }>;
    lastUiUpdate: number;
    fps: number;
    minFps: number | null;
    frameTimeMs: number;
  }>({
    lastTime: 0,
    deltas: [],
    recentFpsSamples: [],
    lastUiUpdate: 0,
    fps: 60,
    minFps: null,
    frameTimeMs: 16.7
  });
  const [perfStats, setPerfStats] = useState<{ fps: number; frameTimeMs: number }>({
    fps: 60,
    frameTimeMs: 16.7
  });

  const renderInfoRef = useRef<{
    calls: number | null;
    triangles: number | null;
    committedCalls: number | null;
    committedTriangles: number | null;
    needsSync: boolean;
  }>({
    calls: null,
    triangles: null,
    committedCalls: null,
    committedTriangles: null,
    needsSync: true
  });

  const [stats, setStats] = useState<{
    vertices: number | null;
    triangles: number | null;
    drawCalls: number | null;
    fileSizeBytes: number | null;
    maxTextureResolution: number | null;
    dimensionsMeters: { x: number; y: number; z: number } | null;
    footprintAreaM2: number | null;
    surfaceAreaM2: number | null;
    baseClearanceMeters: number | null;
    dracoStatus: string;
    topology: AssetTopologyProbe;
  }>({
    vertices: null,
    triangles: null,
    drawCalls: null,
    fileSizeBytes: null,
    maxTextureResolution: null,
    dimensionsMeters: null,
    footprintAreaM2: null,
    surfaceAreaM2: null,
    baseClearanceMeters: null,
    dracoStatus: '—',
    topology: EMPTY_TOPOLOGY_PROBE
  });

  const sceneRefs = useRef<{
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    renderer: THREE.WebGLRenderer | null;
    controls: OrbitControls | null;
    keyLight: THREE.DirectionalLight | null;
    currentMeshGroup: THREE.Group | null;
    pmremGenerator: THREE.PMREMGenerator | null;
    envTarget: THREE.WebGLRenderTarget | null;
    floorGridGroup: THREE.Group | null;
    contactShadowMesh: THREE.Mesh | null;
    humanComparison: THREE.Group | null;
    humanTransformControls: TransformControls | null;
    skyscraperComparison: THREE.Group | null;
    guideLinesGroup: THREE.Group | null;
    measureGroup: THREE.Group | null;
    measureAssets: {
      markerGeo: THREE.SphereGeometry;
      pendingMarkerGeo: THREE.SphereGeometry;
      markerMat: THREE.MeshBasicMaterial;
      lineMat: THREE.LineBasicMaterial;
    } | null;
    rendererContextKey: string | null;
    swapRenderer: ((nextProfile: QualityProfileConfig) => void) | null;
    emitMainDebug: (() => void) | null;
    syncLayoutResize: ((immediate?: boolean) => void) | null;
  }>({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    keyLight: null,
    currentMeshGroup: null,
    pmremGenerator: null,
    envTarget: null,
    floorGridGroup: null,
    contactShadowMesh: null,
    humanComparison: null,
    humanTransformControls: null,
    skyscraperComparison: null,
    guideLinesGroup: null,
    measureGroup: null,
    measureAssets: null,
    rendererContextKey: null,
    swapRenderer: null,
    emitMainDebug: null,
    syncLayoutResize: null
  });

  const focusCanvas = useCallback(() => {
    const container = mountRef.current;
    if (!container) return;
    container.style.touchAction = 'none';
    container.style.overscrollBehavior = 'none';
    const domEl = sceneRefs.current.renderer?.domElement;
    if (domEl) {
      domEl.style.touchAction = 'none';
      domEl.style.overscrollBehavior = 'none';
    }
    container.focus({ preventScroll: true });
    setIsCanvasFocused(true);
  }, []);

  const uploadedModelRef = useRef<{
    object: THREE.Object3D | null;
    originalMaterialsMap: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  }>({
    object: null,
    originalMaterialsMap: new Map()
  });

  // PASO 3: LIMPIEZA PROFUNDA DE MEMORIA GPU (.dispose())
  // Libera geometrías, materiales (incluidos originales en wireframe) y texturas al cambiar de modelo para evitar memory leaks
  const disposeGroup = (
    group: THREE.Group,
    extraMaterials?: Iterable<THREE.Material | THREE.Material[]>
  ) => {
    disposeGroupChildren(group, extraMaterials);
  };

  // Shallow disposal ONLY for highlight material clones so shared PBR textures owned by originalMaterialsMap stay intact.
  const disposeShallowMaterial = (matOrArr: THREE.Material | THREE.Material[] | null | undefined) => {
    if (!matOrArr) return;
    const mats = Array.isArray(matOrArr) ? matOrArr : [matOrArr];
    for (const mat of mats) {
      mat?.dispose();
    }
  };

  const clearHighlightClones = useCallback(() => {
    if (highlightClonesRef.current.size === 0) return;
    highlightClonesRef.current.forEach((baseMat, mesh) => {
      const clonedMat = mesh.material;
      mesh.material = baseMat;
      if (clonedMat !== baseMat) {
        disposeShallowMaterial(clonedMat);
      }
    });
    highlightClonesRef.current.clear();
  }, []);

  const syncHighlightMaterials = useCallback(() => {
    clearHighlightClones();
    const selId = selectedPartIdRef.current;
    const focusedExpId = focusedPieceIdRef.current;
    const assembly = explodedAssemblyRef.current;

    const applyTint = (
      mesh: THREE.Mesh,
      hexColor: number,
      intensity: number,
      dimFactor?: number
    ) => {
      if (!mesh.material || highlightClonesRef.current.has(mesh)) return;
      const baseMat = mesh.material;
      highlightClonesRef.current.set(mesh, baseMat);

      const cloneOne = (m: THREE.Material): THREE.Material => {
        const cloned = m.clone();
        const withEmissive = cloned as THREE.MeshStandardMaterial;
        if (typeof dimFactor === 'number') {
          if (withEmissive.color && typeof withEmissive.color.multiplyScalar === 'function') {
            withEmissive.color.multiplyScalar(dimFactor);
          }
          if (typeof withEmissive.envMapIntensity === 'number') {
            withEmissive.envMapIntensity *= dimFactor;
          }
        } else if (withEmissive.emissive && typeof withEmissive.emissive.setHex === 'function') {
          withEmissive.emissive.setHex(hexColor);
          withEmissive.emissiveIntensity = Math.max(withEmissive.emissiveIntensity ?? 0, intensity);
        } else {
          const withColor = cloned as THREE.MeshBasicMaterial;
          if (withColor.color && typeof withColor.color.lerp === 'function') {
            withColor.color.lerp(new THREE.Color(hexColor), 0.35);
          }
        }
        cloned.needsUpdate = true;
        return cloned;
      };

      mesh.material = Array.isArray(baseMat) ? baseMat.map(cloneOne) : cloneOne(baseMat);
    };

    // When an exploded piece is focused, highlight it in amber and gently dim the rest
    if (focusedExpId && assembly && assembly.pieces.length > 0) {
      for (const piece of assembly.pieces) {
        if (piece.id === focusedExpId) {
          for (const mesh of piece.members) {
            applyTint(mesh, 0xf57e00, 0.58);
          }
        } else {
          for (const mesh of piece.members) {
            applyTint(mesh, 0x000000, 0, 0.48);
          }
        }
      }
      return;
    }

    if (selId) {
      const selMeshes = partMeshGroupMapRef.current.get(selId);
      if (selMeshes && selMeshes.length > 0) {
        for (const m of selMeshes) {
          applyTint(m, 0xf57e00, 0.65);
        }
      } else {
        const selMesh = partMeshMapRef.current.get(selId);
        if (selMesh) applyTint(selMesh, 0xf57e00, 0.65);
      }
    }
  }, [clearHighlightClones]);

  syncHighlightMaterialsRef.current = syncHighlightMaterials;

  const summarizeMeshMaterial = useCallback(
    (matOrArr: THREE.Material | THREE.Material[] | undefined, lang: 'es' | 'en'): string => {
      if (!matOrArr) {
        return lang === 'es' ? 'Material estándar' : 'Standard material';
      }
      const mats = Array.isArray(matOrArr) ? matOrArr : [matOrArr];
      const first = mats[0] as THREE.MeshStandardMaterial | undefined;
      if (!first) return lang === 'es' ? 'Material estándar' : 'Standard material';
      const tags: string[] = [];
      if (typeof first.metalness === 'number' && first.metalness > 0.5) {
        tags.push(lang === 'es' ? 'Metálico' : 'Metallic');
      }
      if (typeof first.roughness === 'number') {
        tags.push(`R:${first.roughness.toFixed(2)}`);
      }
      const phys = first as THREE.MeshPhysicalMaterial;
      if (typeof phys.transmission === 'number' && phys.transmission > 0.1) {
        tags.push(lang === 'es' ? 'Transmisivo' : 'Transmissive');
      }
      if (typeof phys.clearcoat === 'number' && phys.clearcoat > 0.1) {
        tags.push('Clearcoat');
      }
      if (first.map || first.normalMap || first.roughnessMap) {
        tags.push(lang === 'es' ? 'Texturas PBR' : 'PBR Maps');
      }
      if (mats.length > 1) {
        tags.push(`${mats.length} slots`);
      }
      return tags.length > 0 ? tags.join(' · ') : first.type || 'PBR';
    },
    []
  );

  const extractInspectedParts = useCallback(
    (rootObject: THREE.Object3D, modelId: BuiltinModelId, isUploaded: boolean) => {
      clearHighlightClones();
      partMeshMapRef.current.clear();
      partMeshGroupMapRef.current.clear();
      selectedPartIdRef.current = null;
      hoveredPartIdRef.current = null;
      setSelectedPartId(null);
      setHoveredPartId(null);

      rootObject.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      rootObject.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          meshes.push(node as THREE.Mesh);
        }
      });

      const wholeBox = new THREE.Box3().setFromObject(rootObject);
      const minY = isFinite(wholeBox.min.y) ? wholeBox.min.y : 0;
      const spanY = Math.max(0.0001, wholeBox.max.y - minY);
      const lang = languageRef.current;

      // ATM (`newatm.glb`) is 1 single unified mesh (`atmticketmachine`) with 3 material primitives;
      // collapse GLTFLoader's split primitive meshes into 1 single root piece entry.
      const isSingleMultiMatRoot = !isUploaded && modelId === 'ATM' && meshes.length > 0;
      if (isSingleMultiMatRoot) {
        const firstMesh = meshes[0];
        const sharedParent =
          firstMesh.parent &&
          firstMesh.parent !== rootObject &&
          meshes.every((m) => m.parent === firstMesh.parent)
            ? firstMesh.parent
            : null;
        const rootId = sharedParent ? sharedParent.uuid : firstMesh.uuid;
        const rawCandidate =
          sharedParent &&
          sharedParent.name &&
          !/^(scene|root|group|wrapper)$/i.test(sharedParent.name)
            ? sharedParent.name
            : firstMesh.name || 'atmticketmachine';

        partMeshMapRef.current.set(rootId, firstMesh);
        partMeshGroupMapRef.current.set(rootId, meshes);

        const unionBox = new THREE.Box3();
        let totalVertices = 0;
        let totalTriangles = 0;
        for (const mesh of meshes) {
          unionBox.union(new THREE.Box3().setFromObject(mesh));
          const posAttr = mesh.geometry?.attributes?.position;
          const verts = posAttr ? posAttr.count : 0;
          const tris = mesh.geometry?.index
            ? Math.round(mesh.geometry.index.count / 3)
            : Math.round(verts / 3);
          totalVertices += verts;
          totalTriangles += tris;
        }

        const mCenter = unionBox.getCenter(new THREE.Vector3());
        const mSize = unionBox.getSize(new THREE.Vector3());
        const normalizedY = Math.min(1, Math.max(0, (mCenter.y - minY) / spanY));

        const edu = resolvePartEducation({
          modelId,
          isUploaded,
          rawName: rawCandidate,
          index: 0,
          totalParts: 1,
          normalizedY,
          language: lang
        });

        const baseMatForSummary =
          uploadedModelRef.current.originalMaterialsMap.get(firstMesh) ?? firstMesh.material;

        setInspectedParts([
          {
            id: rootId,
            rawName: rawCandidate,
            title: edu.title,
            role: edu.role,
            description: edu.description,
            materialSummary: edu.isCurated
              ? edu.materialNote
              : summarizeMeshMaterial(baseMatForSummary, lang),
            dimensionsMeters:
              isFinite(mSize.x) && isFinite(mSize.y) && isFinite(mSize.z)
                ? { x: mSize.x, y: mSize.y, z: mSize.z }
                : null,
            vertices: totalVertices,
            triangles: totalTriangles,
            centerWorld: isFinite(mCenter.x)
              ? { x: mCenter.x, y: mCenter.y, z: mCenter.z }
              : null,
            normalizedY,
            canExplode: false
          }
        ]);
        return;
      }

      const summaries: InspectedPartSummary[] = meshes.map((mesh, index) => {
        partMeshMapRef.current.set(mesh.uuid, mesh);
        partMeshGroupMapRef.current.set(mesh.uuid, [mesh]);

        const rawCandidate =
          mesh.name && !/^(mesh|primitive)([._-]?\d+)?$/i.test(mesh.name)
            ? mesh.name
            : mesh.parent &&
                mesh.parent !== rootObject &&
                mesh.parent.name &&
                !/^(scene|root|group|wrapper)$/i.test(mesh.parent.name)
              ? mesh.parent.name
              : mesh.name || `Mesh_${index + 1}`;

        const mBox = new THREE.Box3().setFromObject(mesh);
        const mCenter = mBox.getCenter(new THREE.Vector3());
        const mSize = mBox.getSize(new THREE.Vector3());
        const normalizedY = Math.min(1, Math.max(0, (mCenter.y - minY) / spanY));

        const posAttr = mesh.geometry?.attributes?.position;
        const vertices = posAttr ? posAttr.count : 0;
        const triangles = mesh.geometry?.index
          ? Math.round(mesh.geometry.index.count / 3)
          : Math.round(vertices / 3);

        const edu = resolvePartEducation({
          modelId,
          isUploaded,
          rawName: rawCandidate,
          index,
          totalParts: meshes.length,
          normalizedY,
          language: lang
        });

        const baseMatForSummary =
          uploadedModelRef.current.originalMaterialsMap.get(mesh) ?? mesh.material;

        return {
          id: mesh.uuid,
          rawName: rawCandidate,
          title: edu.title,
          role: edu.role,
          description: edu.description,
          materialSummary: edu.isCurated
            ? edu.materialNote
            : summarizeMeshMaterial(baseMatForSummary, lang),
          dimensionsMeters:
            isFinite(mSize.x) && isFinite(mSize.y) && isFinite(mSize.z)
              ? {
                  // 1 scene unit = 1 real meter
                  x: mSize.x,
                  y: mSize.y,
                  z: mSize.z
                }
              : null,
          vertices,
          triangles,
          centerWorld: isFinite(mCenter.x)
            ? { x: mCenter.x, y: mCenter.y, z: mCenter.z }
            : null,
          normalizedY,
          canExplode: meshes.length >= 2
        };
      });

      setInspectedParts(summaries);
    },
    [clearHighlightClones, summarizeMeshMaterial]
  );

  // Re-translate educational labels cleanly when language changes without touching WebGL scene
  useEffect(() => {
    setInspectedParts((prev) => {
      if (prev.length === 0) return prev;
      return prev.map((part, index) => {
        const edu = resolvePartEducation({
          modelId: activeModelId,
          isUploaded: isCustomUpload,
          rawName: part.rawName,
          index,
          totalParts: prev.length,
          normalizedY: part.normalizedY,
          language
        });
        const mesh = partMeshMapRef.current.get(part.id);
        const baseMat = mesh
          ? uploadedModelRef.current.originalMaterialsMap.get(mesh) ?? mesh.material
          : undefined;
        return {
          ...part,
          title: edu.title,
          role: edu.role,
          description: edu.description,
          materialSummary: edu.isCurated
            ? edu.materialNote
            : summarizeMeshMaterial(baseMat, language)
        };
      });
    });
  }, [language, activeModelId, isCustomUpload, summarizeMeshMaterial]);

  const framePartById = useCallback((partId: string) => {
    const meshes = partMeshGroupMapRef.current.get(partId);
    const mesh = meshes?.[0] ?? partMeshMapRef.current.get(partId);
    const camera = sceneRefs.current.camera;
    const controls = sceneRefs.current.controls;
    if (!mesh || !camera || !controls) return;

    const box = new THREE.Box3();
    if (meshes && meshes.length > 0) {
      for (const m of meshes) {
        m.updateMatrixWorld(true);
        box.union(new THREE.Box3().setFromObject(m));
      }
    } else {
      mesh.updateMatrixWorld(true);
      box.setFromObject(mesh);
    }
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.length() * 0.5, 0.25);

    const viewDir = camera.position.clone().sub(controls.target);
    if (viewDir.lengthSq() < 0.0001) {
      viewDir.set(1, 0.7, 1.2);
    }
    viewDir.normalize();

    const worldUp =
      Math.abs(viewDir.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
    const up = new THREE.Vector3().crossVectors(viewDir, right).normalize();

    const projWidth =
      Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z;
    const projHeight =
      Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z;
    const projDepth =
      Math.abs(viewDir.x) * size.x + Math.abs(viewDir.y) * size.y + Math.abs(viewDir.z) * size.z;

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const aspect = Math.max(camera.aspect || 1, 0.05);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

    const halfHeight = Math.max(projHeight * 0.5, 0.01);
    const halfWidth = Math.max(projWidth * 0.5, 0.01);
    const distV = (halfHeight / Math.tan(vFov / 2)) * 1.35;
    const distH = (halfWidth / Math.tan(hFov / 2)) * 1.35;
    const requiredDist = Math.max(distV, distH) + projDepth * 0.5;
    const minDist = Math.max(radius * 0.35, 0.03);
    const maxDist = Math.max(controls.maxDistance, requiredDist * 1.6, radius * 16);
    controls.minDistance = minDist;
    controls.maxDistance = maxDist;

    const targetDist = Math.min(
      maxDist * 0.92,
      Math.max(minDist * 1.15, requiredDist, radius * 2.0)
    );
    const endCam = center.clone().addScaledVector(viewDir, targetDist);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      cameraTweenRef.current = null;
      camera.position.copy(endCam);
      controls.target.copy(center);
      controls.update();
      return;
    }

    cameraTweenRef.current = {
      startCam: camera.position.clone(),
      endCam,
      startTarget: controls.target.clone(),
      endTarget: center,
      startMs: performance.now(),
      durationMs: 420
    };
  }, []);

  const handleSelectPart = useCallback(
    (partId: string | null, focusCamera = false) => {
      selectedPartIdRef.current = partId;
      setSelectedPartId(partId);
      syncHighlightMaterials();
      if (partId) {
        setInspectorTab('learn');
        if (focusCamera) {
          framePartById(partId);
        }
      }
    },
    [syncHighlightMaterials, framePartById]
  );

  handleSelectPartRef.current = handleSelectPart;

  const handleHoverPart = useCallback(
    (partId: string | null) => {
      if (hoveredPartIdRef.current === partId) return;
      hoveredPartIdRef.current = partId;
      setHoveredPartId(partId);
      syncHighlightMaterials();
    },
    [syncHighlightMaterials]
  );

  const formatDistanceMeters = (meters: number): string => {
    return formatDistanceLabel(meters, unitSystem);
  };

  const formatFileSizeMb = (bytes: number | null): string => {
    if (bytes === null || !Number.isFinite(bytes)) return '—';
    return `${(bytes / BYTES_PER_MB).toFixed(2)} MB`;
  };

  const extractMaxTextureResolution = (
    materialsMap: Map<THREE.Mesh, THREE.Material | THREE.Material[]>
  ): number | null => {
    const textureSlots = [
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
      'anisotropyMap'
    ] as const;

    const visitedTextures = new Set<THREE.Texture>();
    materialsMap.forEach((matOrArr) => {
      const mats = Array.isArray(matOrArr) ? matOrArr : [matOrArr];
      for (const mat of mats) {
        if (!mat) continue;
        const record = mat as unknown as Record<string, unknown>;
        for (const slot of textureSlots) {
          const tex = record[slot];
          if (tex && typeof tex === 'object' && (tex as THREE.Texture).isTexture) {
            visitedTextures.add(tex as THREE.Texture);
          }
        }
      }
    });

    if (visitedTextures.size === 0) {
      return 0;
    }

    let maxPx = 0;
    let hasUnresolved = false;
    visitedTextures.forEach((tex) => {
      const img = tex.image as
        | {
            width?: number;
            height?: number;
            naturalWidth?: number;
            naturalHeight?: number;
            videoWidth?: number;
            videoHeight?: number;
          }
        | undefined;
      const w = img?.naturalWidth || img?.videoWidth || img?.width || 0;
      const h = img?.naturalHeight || img?.videoHeight || img?.height || 0;
      const dim = Math.max(w, h);
      if (dim > 0 && Number.isFinite(dim)) {
        if (dim > maxPx) maxPx = dim;
      } else {
        hasUnresolved = true;
      }
    });

    if (hasUnresolved && maxPx === 0) {
      return null;
    }
    return hasUnresolved ? null : maxPx;
  };

  const syncMeasureProjections = useCallback(() => {
    if (
      measureRenderItemsRef.current.size === 0 &&
      !pendingRenderItemRef.current
    ) {
      return;
    }
    const camera = sceneRefs.current.camera;
    const renderer = sceneRefs.current.renderer;
    const targetGroup = sceneRefs.current.currentMeshGroup;
    if (!camera || !renderer || !targetGroup) return;

    const width = renderer.domElement.clientWidth || 1;
    const height = renderer.domElement.clientHeight || 1;
    // 1 scene unit = 1 real meter
    const MARKER_NORMAL_OFFSET_METERS = 0.001;
    const restSize = cachedRestBoxRef.current
      ? cachedRestBoxRef.current.getSize(new THREE.Vector3())
      : null;
    const modelRadius = restSize
      ? Math.max(restSize.length() * 0.5, 0.05)
      : 1.0;
    const markerRadiusMeters = Math.max(Math.min(modelRadius * 0.022, 0.042), 0.0035);
    const markerScale = markerRadiusMeters / 0.036;

    targetGroup.updateMatrixWorld(true);

    const worldA = new THREE.Vector3();
    const worldB = new THREE.Vector3();
    const worldMid = new THREE.Vector3();

    for (const item of measureRenderItemsRef.current.values()) {
      resolveAnchorWorld(targetGroup, item.a, 1, MARKER_NORMAL_OFFSET_METERS, worldA);
      resolveAnchorWorld(targetGroup, item.b, 1, MARKER_NORMAL_OFFSET_METERS, worldB);

      item.markerA.position.copy(worldA);
      item.markerB.position.copy(worldB);
      item.markerA.scale.setScalar(markerScale);
      item.markerB.scale.setScalar(markerScale);
      item.posAttr.setXYZ(0, worldA.x, worldA.y, worldA.z);
      item.posAttr.setXYZ(1, worldB.x, worldB.y, worldB.z);
      item.posAttr.needsUpdate = true;

      const labelEl = measureLabelRefs.current.get(item.id);
      if (labelEl) {
        worldMid.copy(worldA).add(worldB).multiplyScalar(0.5).project(camera);
        if (worldMid.z < -1 || worldMid.z > 1) {
          labelEl.style.display = 'none';
        } else {
          const x = (worldMid.x * 0.5 + 0.5) * width;
          const y = (-worldMid.y * 0.5 + 0.5) * height;
          labelEl.style.display = 'flex';
          labelEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -135%)`;
        }
      }
    }

    const pendingItem = pendingRenderItemRef.current;
    const pendingEl = pendingLabelRef.current;
    if (pendingItem) {
      resolveAnchorWorld(
        targetGroup,
        pendingItem.anchor,
        1,
        MARKER_NORMAL_OFFSET_METERS,
        worldA
      );
      pendingItem.marker.position.copy(worldA);
      pendingItem.marker.scale.setScalar(markerScale);
      if (pendingEl) {
        worldMid.copy(worldA).project(camera);
        if (worldMid.z < -1 || worldMid.z > 1) {
          pendingEl.style.display = 'none';
        } else {
          const x = (worldMid.x * 0.5 + 0.5) * width;
          const y = (-worldMid.y * 0.5 + 0.5) * height;
          pendingEl.style.display = 'flex';
          pendingEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -140%)`;
        }
      }
    }
  }, []);

  const rebuildFloorAndShadows = useCallback(
    (footprintMeters: number, unitScale: number, langOverride?: 'es' | 'en') => {
      const floorGroup = sceneRefs.current.floorGridGroup;
      const shadowMesh = sceneRefs.current.contactShadowMesh;
      const keyLight = sceneRefs.current.keyLight;
      const activeLang = langOverride ?? languageRef.current;

      const spec = chooseAdaptiveGridSpec(footprintMeters);
      lastGridSpecRef.current = spec;
      const safeScale = unitScale > 0 && Number.isFinite(unitScale) ? unitScale : 1;
      const totalSizeScene = Math.max(spec.totalSizeMeters * safeScale, 0.5);

      if (floorGroup) {
        disposeFloorGridGroup(floorGroup);
        const built = buildAdaptiveFloorGrid(spec, safeScale, activeLang, unitSystemRef.current);
        floorGroup.add(built);
      }

      if (shadowMesh) {
        shadowMesh.scale.set(totalSizeScene, 1, totalSizeScene);
        shadowMesh.position.set(0, 0, 0);
        shadowMesh.visible =
          qualityProfileRef.current.shadowsEnabled &&
          qualityProfileRef.current.tier !== 'LOW';
      }

      if (keyLight) {
        const halfSpan = Math.max(totalSizeScene * 0.55, 0.25);
        keyLight.position.set(halfSpan * 1.15, halfSpan * 1.6, halfSpan * 1.15);
        keyLight.shadow.camera.left = -halfSpan;
        keyLight.shadow.camera.right = halfSpan;
        keyLight.shadow.camera.top = halfSpan;
        keyLight.shadow.camera.bottom = -halfSpan;
        keyLight.shadow.camera.near = Math.max(halfSpan * 0.02, 0.02);
        keyLight.shadow.camera.far = Math.max(halfSpan * 6, 4);
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = Math.min(Math.max(halfSpan * 0.006, 0.002), 0.025);
        keyLight.shadow.camera.updateProjectionMatrix();
      }
    },
    []
  );

  // Build high-detail composite 3D fallback models via modular procedural helper
  const buildCompositeModel = useCallback((type: BuiltinModelId, wireframeMode: boolean): THREE.Group => {
    const { group, totalVertices, dimensionsMeters } = buildCompositeGroup(type, wireframeMode);
    const topology = probeObjectTopology(group);

    // Wrap inside standard grounded wrapper + pivot structure so procedural fallbacks also sit flush on y = 0
    const wrapper = new THREE.Group();
    const pivot = new THREE.Group();
    const rawBox = new THREE.Box3().setFromObject(group);
    const rawCenter = rawBox.getCenter(new THREE.Vector3());
    group.position.sub(rawCenter);
    pivot.add(group);
    wrapper.add(pivot);
    modelPivotRef.current = pivot;

    const meta = BLENDER_MODELS_REGISTRY[type];
    const upAxis: ModelUpAxis = meta?.upAxis ?? 'Y';
    const yawDeg = meta?.yawDeg ?? 0;
    modelUpAxisRef.current = upAxis;
    modelYawDegRef.current = yawDeg;
    setModelYawDeg(yawDeg);
    applyModelOrientation(pivot, upAxis, yawDeg);

    normalizationFactorRef.current = 1;
    const grounded = groundModel(wrapper, 1);
    groundedOffsetRef.current.copy(grounded.offset);
    cachedRestBoxRef.current = grounded.restBox;

    const orientedSize = grounded.restBox.getSize(new THREE.Vector3());
    const footprint = Math.max(orientedSize.x, orientedSize.z, 0.2);
    const footprintAreaM2 =
      orientedSize.x > 0 && orientedSize.z > 0 ? orientedSize.x * orientedSize.z : null;
    const surfaceAreaM2 = computeMeshSurfaceAreaM2(wrapper);
    const assetMetrics = computeAssetMeshMetrics(wrapper);
    rebuildFloorAndShadows(footprint, 1);

    renderInfoRef.current.needsSync = true;
    setStats({
      vertices: assetMetrics.vertices > 0 ? assetMetrics.vertices : totalVertices > 0 ? totalVertices : null,
      triangles: assetMetrics.triangles > 0 ? assetMetrics.triangles : null,
      drawCalls: assetMetrics.drawCalls > 0 ? assetMetrics.drawCalls : null,
      fileSizeBytes: null,
      maxTextureResolution: 0,
      dimensionsMeters,
      footprintAreaM2,
      surfaceAreaM2,
      baseClearanceMeters: grounded.baseClearanceMeters,
      dracoStatus: 'PROCEDURAL FALLBACK',
      topology
    });

    return wrapper;
  }, [rebuildFloorAndShadows]);

  // ============================================================================
  // PASO 4: RESET DE CÁMARA & CONTROLES ORBITALES
  // ============================================================================
  const computeFramedCameraPose = useCallback(
    (
      object: THREE.Object3D | null,
      camera: THREE.PerspectiveCamera,
      controls: OrbitControls,
      padding = 1.18
    ) => {
      const viewDir = new THREE.Vector3(4.2, 3.0, 5.0).normalize();
      const box = new THREE.Box3();
      if (object) {
        if (cachedRestBoxRef.current && explodeFactorRef.current <= 0.01) {
          box.copy(cachedRestBoxRef.current);
        } else {
          object.updateMatrixWorld(true);
          box.setFromObject(object);
        }
      }
      const hasBox = !box.isEmpty() && isFinite(box.min.x) && isFinite(box.max.x);
      const center = hasBox ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0.8, 0);
      const size = hasBox ? box.getSize(new THREE.Vector3()) : new THREE.Vector3(1.5, 1.5, 1.5);
      const sphere = hasBox
        ? box.getBoundingSphere(new THREE.Sphere())
        : new THREE.Sphere(center.clone(), 1.2);
      const radius = Math.max(sphere.radius, 0.02);

      // Derive near/far and OrbitControls limits strictly from real boundingSphere radius (meters)
      const nextNear = Math.max(Math.min(radius * 0.02, 0.05), 0.005);
      const nextFar = Math.max(radius * 80, 120);
      if (Math.abs(camera.near - nextNear) > 1e-4 || Math.abs(camera.far - nextFar) > 0.5) {
        camera.near = nextNear;
        camera.far = nextFar;
        camera.updateProjectionMatrix();
      }

      const worldUp =
        Math.abs(viewDir.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
      const up = new THREE.Vector3().crossVectors(viewDir, right).normalize();

      const projWidth =
        Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z;
      const projHeight =
        Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z;
      const projDepth =
        Math.abs(viewDir.x) * size.x + Math.abs(viewDir.y) * size.y + Math.abs(viewDir.z) * size.z;

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(camera.aspect || 1, 0.05);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

      const halfHeight = Math.max(projHeight * 0.5, 0.01);
      const halfWidth = Math.max(projWidth * 0.5, 0.01);

      const distV = (halfHeight / Math.tan(vFov / 2)) * padding;
      const distH = (halfWidth / Math.tan(hFov / 2)) * padding;
      const requiredDist = Math.max(distV, distH) + projDepth * 0.5;

      const minDist = Math.max(radius * 0.35, 0.03);
      const maxDist = Math.max(radius * 18, requiredDist * 1.6, 6);
      controls.minDistance = minDist;
      controls.maxDistance = maxDist;

      const clampedDist = Math.max(
        minDist * 1.15,
        Math.min(maxDist * 0.95, requiredDist)
      );

      return {
        target: center,
        position: center.clone().addScaledVector(viewDir, clampedDist)
      };
    },
    []
  );

  const handleResetCamera = useCallback(() => {
    soundEngine.playClickSound();
    cameraTweenRef.current = null;
    if (sceneRefs.current.currentMeshGroup) {
      sceneRefs.current.currentMeshGroup.rotation.set(0, 0, 0);
    }
    if (sceneRefs.current.camera && sceneRefs.current.controls) {
      const { position, target } = computeFramedCameraPose(
        sceneRefs.current.currentMeshGroup,
        sceneRefs.current.camera,
        sceneRefs.current.controls
      );
      sceneRefs.current.camera.position.copy(position);
      sceneRefs.current.controls.target.copy(target);
      sceneRefs.current.controls.update();
    }
  }, [computeFramedCameraPose]);

  const handleResetComparisonPositions = useCallback(() => {
    soundEngine.playClickSound();
    positionComparisonProps(
      sceneRefs.current.humanComparison,
      sceneRefs.current.skyscraperComparison,
      cachedRestBoxRef.current
    );
    humanElevationRef.current = 0;
    setHumanElevationMeters(0);
  }, []);

  const handleGroundHumanComparison = useCallback(() => {
    soundEngine.playClickSound();
    const human = sceneRefs.current.humanComparison;
    if (!human) return;
    const nextY = groundHumanComparisonProp(human);
    humanElevationRef.current = nextY;
    setHumanElevationMeters(Math.abs(nextY) < 0.004 ? 0 : nextY);
  }, []);

  const handleResetHumanComparison = useCallback(() => {
    soundEngine.playClickSound();
    positionComparisonProps(
      sceneRefs.current.humanComparison,
      null,
      cachedRestBoxRef.current,
      'human'
    );
    humanElevationRef.current = 0;
    setHumanElevationMeters(0);
  }, []);

  const handleFrameComparison = useCallback(() => {
    const camera = sceneRefs.current.camera;
    const controls = sceneRefs.current.controls;
    if (!camera || !controls) return;
    soundEngine.playClickSound();
    cameraTweenRef.current = null;

    const unionBox = new THREE.Box3();
    const modelGroup = sceneRefs.current.currentMeshGroup;
    if (modelGroup) {
      if (cachedRestBoxRef.current && explodeFactorRef.current <= 0.01) {
        unionBox.union(cachedRestBoxRef.current);
      } else {
        modelGroup.updateMatrixWorld(true);
        unionBox.union(computeExactWorldBox3(modelGroup));
      }
    }

    const human = sceneRefs.current.humanComparison;
    if (human && showHumanComparisonRef.current) {
      human.updateMatrixWorld(true);
      unionBox.expandByPoint(new THREE.Vector3(human.position.x - 0.35, 0, human.position.z - 0.3));
      unionBox.expandByPoint(new THREE.Vector3(human.position.x + 0.35, 2.0, human.position.z + 0.3));
    }

    const skyscraper = sceneRefs.current.skyscraperComparison;
    if (skyscraper && showSkyscraperComparisonRef.current) {
      skyscraper.updateMatrixWorld(true);
      unionBox.expandByPoint(
        new THREE.Vector3(skyscraper.position.x - 16, 0, skyscraper.position.z - 16)
      );
      unionBox.expandByPoint(
        new THREE.Vector3(skyscraper.position.x + 16, 162, skyscraper.position.z + 16)
      );
    }

    if (unionBox.isEmpty()) {
      handleResetCamera();
      return;
    }

    const center = unionBox.getCenter(new THREE.Vector3());
    const size = unionBox.getSize(new THREE.Vector3());
    const sphere = unionBox.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, 0.25);

    const viewDir = new THREE.Vector3(4.2, 2.5, 5.2).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
    const up = new THREE.Vector3().crossVectors(viewDir, right).normalize();

    const projWidth =
      Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z;
    const projHeight =
      Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z;
    const projDepth =
      Math.abs(viewDir.x) * size.x + Math.abs(viewDir.y) * size.y + Math.abs(viewDir.z) * size.z;

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const aspect = Math.max(camera.aspect || 1, 0.05);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

    const distV = (Math.max(projHeight * 0.5, 0.05) / Math.tan(vFov / 2)) * 1.18;
    const distH = (Math.max(projWidth * 0.5, 0.05) / Math.tan(hFov / 2)) * 1.18;
    const requiredDist = Math.max(distV, distH) + projDepth * 0.5;

    camera.near = Math.max(Math.min(radius * 0.008, 0.1), 0.01);
    camera.far = Math.max(radius * 40, requiredDist * 6, 1200);
    camera.updateProjectionMatrix();

    controls.minDistance = Math.max(Math.min(radius * 0.05, 0.25), 0.05);
    controls.maxDistance = Math.max(requiredDist * 2.2, radius * 16, 400);
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(viewDir, requiredDist);
    controls.update();
  }, [handleResetCamera]);

  const applyOrientationAndGround = useCallback(
    (nextUpAxis: ModelUpAxis, nextYawDeg: number, recenterCamera = true) => {
      const wrapper = sceneRefs.current.currentMeshGroup;
      const pivot = modelPivotRef.current;
      const innerObj = uploadedModelRef.current.object ?? pivot?.children[0] ?? null;
      if (!wrapper) return;

      // Never ground while exploded: collapse explosion first so rest pose is preserved at y = 0
      if (isExplodedView || explodeFactorRef.current > 0.01) {
        explodeAnimRef.current = null;
        setAutoExplode(false);
        autoExplodeRef.current = false;
        setExplodeFactor(0);
        explodeFactorRef.current = 0;
        focusedPieceIdRef.current = null;
        setFocusedPieceId(null);
        setIsExplodedView(false);
        if (explodedAssemblyRef.current) {
          applyExplodedAssembly(
            explodedAssemblyRef.current,
            sceneRefs.current.currentMeshGroup,
            {
              mode: explodeModeRef.current,
              axialAxis: explodeAxialAxisRef.current,
              t: 0,
              keepAboveFloor: keepAboveFloorRef.current
            },
            sceneRefs.current.guideLinesGroup,
            false,
            qualityProfileRef.current.tier === 'LOW',
            hiddenPieceIdsRef.current
          );
        }
        clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);
      }

      const normalizedYaw = ((nextYawDeg % 360) + 360) % 360;
      modelUpAxisRef.current = nextUpAxis;
      modelYawDegRef.current = normalizedYaw;
      setModelYawDeg(normalizedYaw);

      wrapper.rotation.set(0, 0, 0);
      wrapper.position.set(0, 0, 0);
      if (pivot) {
        applyModelOrientation(pivot, nextUpAxis, normalizedYaw);
      }

      const grounded = groundModel(wrapper, 1);
      groundedOffsetRef.current.copy(grounded.offset);
      cachedRestBoxRef.current = grounded.restBox;
      positionComparisonProps(
        sceneRefs.current.humanComparison,
        sceneRefs.current.skyscraperComparison,
        grounded.restBox
      );
      humanElevationRef.current = 0;
      setHumanElevationMeters(0);

      restMatricesRef.current = captureRestMatrices(wrapper);
      if (innerObj) {
        const isAtmModel = !uploadedFileRef.current && activeModelIdRef.current === 'ATM';
        const assembly = buildExplodedAssembly(innerObj, languageRef.current, {
          forceDisabled: isAtmModel,
          disabledReason:
            languageRef.current === 'es'
              ? 'Este modelo no tiene piezas separadas'
              : 'This model has no separable parts'
        });
        explodedAssemblyRef.current = assembly;
        setExplodedPieces(assembly.pieces);
        setActiveExplodedCount(assembly.isDisabled ? 0 : assembly.pieces.length);
      }

      // 1 scene unit = 1 real meter
      const orientedSize = grounded.restBox.getSize(new THREE.Vector3());
      const dimsMeters = {
        x: orientedSize.x,
        y: orientedSize.y,
        z: orientedSize.z
      };
      const footprintAreaM2 =
        dimsMeters.x > 0 && dimsMeters.z > 0 ? dimsMeters.x * dimsMeters.z : null;
      const surfaceAreaM2 = computeMeshSurfaceAreaM2(wrapper);
      const footprintMeters = Math.max(dimsMeters.x, dimsMeters.z);
      rebuildFloorAndShadows(footprintMeters, 1);

      setStats((prev) => ({
        ...prev,
        dimensionsMeters: dimsMeters,
        footprintAreaM2,
        surfaceAreaM2,
        baseClearanceMeters: grounded.baseClearanceMeters
      }));

      syncMeasureProjections();
      if (recenterCamera) {
        handleResetCamera();
      }
    },
    [isExplodedView, rebuildFloorAndShadows, syncMeasureProjections, handleResetCamera]
  );

  const handleRotateYaw90 = useCallback(() => {
    soundEngine.playClickSound();
    const nextYaw = (modelYawDegRef.current + 90) % 360;
    applyOrientationAndGround(modelUpAxisRef.current, nextYaw, true);
  }, [applyOrientationAndGround]);

  const handleGroundModelAction = useCallback(() => {
    soundEngine.playClickSound();
    applyOrientationAndGround(modelUpAxisRef.current, modelYawDegRef.current, true);
  }, [applyOrientationAndGround]);

  const applyLiveUnitScale = useCallback(
    (nextUnitScale: number, recenterCamera = true) => {
      const wrapper = sceneRefs.current.currentMeshGroup;
      if (!wrapper || !Number.isFinite(nextUnitScale) || nextUnitScale <= 0) return;

      const prevUnitScale =
        activeUnitScaleRef.current > 0 && Number.isFinite(activeUnitScaleRef.current)
          ? activeUnitScaleRef.current
          : 1;
      const ratio = nextUnitScale / prevUnitScale;

      activeUnitScaleRef.current = nextUnitScale;
      normalizationFactorRef.current = nextUnitScale;

      // Collapse explosion temporarily so rest grounding & restMatrices stay exact
      if (isExplodedView || explodeFactorRef.current > 0.01) {
        explodeAnimRef.current = null;
        setAutoExplode(false);
        autoExplodeRef.current = false;
        setExplodeFactor(0);
        explodeFactorRef.current = 0;
        focusedPieceIdRef.current = null;
        setFocusedPieceId(null);
        setIsExplodedView(false);
        if (explodedAssemblyRef.current) {
          applyExplodedAssembly(
            explodedAssemblyRef.current,
            sceneRefs.current.currentMeshGroup,
            {
              mode: explodeModeRef.current,
              axialAxis: explodeAxialAxisRef.current,
              t: 0,
              keepAboveFloor: keepAboveFloorRef.current
            },
            sceneRefs.current.guideLinesGroup,
            false,
            qualityProfileRef.current.tier === 'LOW',
            hiddenPieceIdsRef.current
          );
        }
        clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);
      }

      wrapper.scale.setScalar(nextUnitScale);
      wrapper.rotation.set(0, 0, 0);
      wrapper.position.set(0, 0, 0);

      const grounded = groundModel(wrapper, 1);
      groundedOffsetRef.current.copy(grounded.offset);
      cachedRestBoxRef.current = grounded.restBox;
      positionComparisonProps(
        sceneRefs.current.humanComparison,
        sceneRefs.current.skyscraperComparison,
        grounded.restBox
      );
      humanElevationRef.current = 0;
      setHumanElevationMeters(0);

      restMatricesRef.current = captureRestMatrices(wrapper);
      if (Math.abs(ratio - 1) > 1e-6) {
        rescaleMeasurementsForModel(activeModelKeyRef.current, nextUnitScale, ratio);
      }

      const orientedMetersSize = grounded.restBox.getSize(new THREE.Vector3());
      const dimsMeters = {
        x: orientedMetersSize.x,
        y: orientedMetersSize.y,
        z: orientedMetersSize.z
      };
      const footprintAreaM2 =
        dimsMeters.x > 0 && dimsMeters.z > 0 ? dimsMeters.x * dimsMeters.z : null;
      const surfaceAreaM2 = computeMeshSurfaceAreaM2(wrapper);
      const footprintMeters = Math.max(dimsMeters.x, dimsMeters.z);
      rebuildFloorAndShadows(footprintMeters, 1);

      setStats((prev) => ({
        ...prev,
        dimensionsMeters: dimsMeters,
        footprintAreaM2,
        surfaceAreaM2,
        baseClearanceMeters: grounded.baseClearanceMeters
      }));

      // Keep inspected part dimensions synced in real meters
      const innerObj = uploadedModelRef.current.object ?? modelPivotRef.current?.children[0] ?? null;
      if (innerObj) {
        extractInspectedParts(innerObj, activeModelIdRef.current, Boolean(uploadedFileRef.current));
      }

      syncMeasureProjections();
      if (recenterCamera) {
        handleResetCamera();
      }
    },
    [
      isExplodedView,
      rescaleMeasurementsForModel,
      rebuildFloorAndShadows,
      extractInspectedParts,
      syncMeasureProjections,
      handleResetCamera
    ]
  );

  const handleChangeUploadSourceUnit = useCallback(
    (nextUnit: SourceUnitId) => {
      soundEngine.playClickSound();
      uploadSourceUnitRef.current = nextUnit;
      setUploadSourceUnit(nextUnit);
      const nextScale = SOURCE_UNIT_FACTORS[nextUnit] ?? 1;
      applyLiveUnitScale(nextScale, true);
    },
    [applyLiveUnitScale]
  );

  const activeFileExt = useMemo(() => {
    const name = uploadedModelName || BLENDER_MODELS_REGISTRY[activeModelId]?.fileName || '';
    return name.split('.').pop()?.toLowerCase() || '';
  }, [uploadedModelName, activeModelId]);

  const isUploadedObjOrStl = Boolean(
    isCustomUpload && uploadedModelName && (activeFileExt === 'obj' || activeFileExt === 'stl')
  );

  // ============================================================================
  // MOTOR DE VISTA EXPLOSIONADA (PURO, 5 MODOS, 0–300%, WORLD->LOCAL, FLOOR CLAMP)
  // ============================================================================
  const applyExplosion = useCallback(
    (
      factor = explodeFactorRef.current,
      opts?: {
        mode?: ExplodeMode;
        axialAxis?: AxialAxis;
        keepAboveFloor?: boolean;
        syncSepUi?: boolean;
      }
    ) => {
      const assembly = explodedAssemblyRef.current;
      if (!assembly || assembly.isDisabled) {
        clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);
        return null;
      }

      const result = applyExplodedAssembly(
        assembly,
        sceneRefs.current.currentMeshGroup,
        {
          mode: opts?.mode ?? explodeModeRef.current,
          axialAxis: opts?.axialAxis ?? explodeAxialAxisRef.current,
          t: factor,
          keepAboveFloor: opts?.keepAboveFloor ?? keepAboveFloorRef.current
        },
        sceneRefs.current.guideLinesGroup,
        showGuideLinesRef.current,
        qualityProfileRef.current.tier === 'LOW',
        hiddenPieceIdsRef.current
      );
      latestSeparationMapRef.current = result.separationMeters;
      latestExplodedBoxRef.current = result.explodedBox;
      if (opts?.syncSepUi !== false) {
        setPieceSeparationMeters(new Map(result.separationMeters));
      }
      return result;
    },
    []
  );

  const frameBoxSmooth = useCallback(
    (box: THREE.Box3, padding = 1.24, durationMs = 800, setFocusMinDist?: number | null) => {
      const camera = sceneRefs.current.camera;
      const controls = sceneRefs.current.controls;
      if (!camera || !controls || box.isEmpty()) return;

      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const radius = Math.max(sphere.radius, 0.03);

      const viewDir = camera.position.clone().sub(controls.target);
      if (viewDir.lengthSq() < 0.0001) {
        viewDir.set(4.2, 3.0, 5.0);
      }
      viewDir.normalize();

      const worldUp =
        Math.abs(viewDir.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
      const up = new THREE.Vector3().crossVectors(viewDir, right).normalize();

      const projWidth =
        Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z;
      const projHeight =
        Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z;
      const projDepth =
        Math.abs(viewDir.x) * size.x + Math.abs(viewDir.y) * size.y + Math.abs(viewDir.z) * size.z;

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(camera.aspect || 1, 0.05);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

      const halfHeight = Math.max(projHeight * 0.5, 0.01);
      const halfWidth = Math.max(projWidth * 0.5, 0.01);
      const distV = (halfHeight / Math.tan(vFov / 2)) * padding;
      const distH = (halfWidth / Math.tan(hFov / 2)) * padding;
      const requiredDist = Math.max(distV, distH) + projDepth * 0.5;

      if (typeof setFocusMinDist === 'number') {
        if (savedOverviewMinDistRef.current === null) {
          savedOverviewMinDistRef.current = controls.minDistance;
        }
        controls.minDistance = Math.max(setFocusMinDist, 0.03);
      } else if (savedOverviewMinDistRef.current !== null) {
        controls.minDistance = savedOverviewMinDistRef.current;
        savedOverviewMinDistRef.current = null;
      }

      const nextNear = Math.max(Math.min(radius * 0.015, 0.04), 0.004);
      const nextFar = Math.max(radius * 90, camera.far, 140);
      camera.near = nextNear;
      camera.far = nextFar;
      camera.updateProjectionMatrix();

      const maxDist = Math.max(controls.maxDistance, requiredDist * 1.8, radius * 20);
      controls.maxDistance = maxDist;

      const targetDist = Math.min(
        maxDist * 0.94,
        Math.max(controls.minDistance * 1.15, requiredDist)
      );
      const endCam = center.clone().addScaledVector(viewDir, targetDist);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || durationMs <= 0) {
        cameraTweenRef.current = null;
        camera.position.copy(endCam);
        controls.target.copy(center);
        controls.update();
        return;
      }

      cameraTweenRef.current = {
        startCam: camera.position.clone(),
        endCam,
        startTarget: controls.target.clone(),
        endTarget: center,
        startMs: performance.now(),
        durationMs,
        easing: 'easeInOutCubic'
      };
    },
    []
  );

  // Configuración de nodos y vectores para el despiece automático (1 sola copia real, sin clonar)
  const setupExplodedComponents = useCallback(
    (object: THREE.Object3D) => {
      clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);
      const isAtmModel = !uploadedFileRef.current && activeModelIdRef.current === 'ATM';
      const assembly = buildExplodedAssembly(object, language, {
        forceDisabled: isAtmModel,
        disabledReason:
          language === 'es'
            ? 'Este modelo no tiene piezas separadas'
            : 'This model has no separable parts'
      });
      explodedAssemblyRef.current = assembly;
      setExplodedPieces(assembly.pieces);
      setActiveExplodedCount(assembly.isDisabled ? 0 : assembly.pieces.length);
      focusedPieceIdRef.current = null;
      setFocusedPieceId(null);
      hiddenPieceIdsRef.current = new Set();
      setHiddenPieceIds(new Set());
      latestSeparationMapRef.current = new Map();
      setPieceSeparationMeters(new Map());
      latestExplodedBoxRef.current = assembly.assemblyBox.clone();
      savedOverviewMinDistRef.current = null;
    },
    [language]
  );

  // ============================================================================
  // PASO 5: PROCESAMIENTO, CENTRADO Y NORMALIZACIÓN DE ESCALA (THREE.Box3)
  // ============================================================================
  const processLoadedAsset = useCallback(
    (
      object: THREE.Object3D,
      fileName: string,
      isDraco = false,
      targetScale = 3.2,
      wireframeMode = false,
      compressionLabel?: string,
      fileSizeBytes: number | null = null
    ) => {
      if (!sceneRefs.current.scene) return;

      // 0. Restaurar materiales originales y limpiar líneas CAD antes de destruir el grupo anterior
      clearHighlightClones();
      clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);

      // 1. Limpieza profunda en la GPU del modelo anterior (geometrías, materiales, texturas y mapa PBR original)
      if (sceneRefs.current.currentMeshGroup) {
        sceneRefs.current.scene.remove(sceneRefs.current.currentMeshGroup);
        disposeGroup(
          sceneRefs.current.currentMeshGroup,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      }

      const wrapper = new THREE.Group();
      uploadedModelRef.current.originalMaterialsMap.clear();
      uploadedModelRef.current.object = null;

      let totalVerts = 0;

      // 2. Travesía de la jerarquía de nodos de Blender
      object.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh;
          const shadowsOn = qualityProfileRef.current.shadowsEnabled;
          mesh.castShadow = shadowsOn;
          mesh.receiveShadow = shadowsOn;

          // Almacenar el material PBR original para alternar wireframe sin pérdida de texturas
          if (mesh.material) {
            uploadedModelRef.current.originalMaterialsMap.set(
              mesh,
              Array.isArray(mesh.material) ? [...mesh.material] : mesh.material
            );

            // Si el visor está en modo Wireframe al cargar, aplicar Tangerine #F57E00
            if (wireframeMode) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: 0xf57e00,
                emissive: 0xf57e00,
                emissiveIntensity: 0.6,
                wireframe: true
              });
            }
          }

          // Extracción de telemetría técnica real del asset de Blender
          if (mesh.geometry) {
            const pos = mesh.geometry.attributes.position;
            if (pos) totalVerts += pos.count;
          }
        }
      });

      const maxTextureResolution = extractMaxTextureResolution(
        uploadedModelRef.current.originalMaterialsMap
      );

      // 3. Centrado interno en un pivote propio para orientar Y-up / Z-up y yaw cleanly
      object.updateMatrixWorld(true);
      const box = computeExactWorldBox3(object);
      const center = box.getCenter(new THREE.Vector3());
      const rawSize = box.getSize(new THREE.Vector3());

      const pivot = new THREE.Group();
      object.position.sub(center);
      pivot.add(object);
      wrapper.add(pivot);
      modelPivotRef.current = pivot;

      const isUploadedNow = Boolean(uploadedFileRef.current);
      const fileExt = fileName.split('.').pop()?.toLowerCase() || '';
      const registryMeta = BLENDER_MODELS_REGISTRY[activeModelIdRef.current];
      const nextModelKey = isUploadedNow ? `upload:${fileName}` : activeModelIdRef.current;
      const defaultUpAxis: ModelUpAxis = isUploadedNow
        ? fileExt === 'stl' || fileExt === 'obj'
          ? 'Z'
          : 'Y'
        : registryMeta?.upAxis ?? 'Y';
      const defaultYawDeg = isUploadedNow ? 0 : registryMeta?.yawDeg ?? 0;

      modelUpAxisRef.current = defaultUpAxis;
      modelYawDegRef.current = defaultYawDeg;
      setModelYawDeg(defaultYawDeg);
      applyModelOrientation(pivot, defaultUpAxis, defaultYawDeg);

      // Medir Box3 exacto por vértices reales ANTES de aplicar unitScale
      wrapper.updateMatrixWorld(true);
      const orientedRawBox = computeExactWorldBox3(wrapper);
      const orientedRawSize = orientedRawBox.getSize(new THREE.Vector3());
      rawOrientedSizeRef.current.copy(orientedRawSize);

      // 4. Factor único unitScale (1 unidad de escena = 1 metro real), aplicado UNA sola vez a la raíz
      const unitScale = resolveModelUnitScale({
        rawOrientedSize: orientedRawSize,
        referencia: isUploadedNow ? null : registryMeta?.referencia,
        registryUnitScale: isUploadedNow ? 1 : registryMeta?.unitScale,
        isUploaded: isUploadedNow,
        fileExt,
        uploadSourceUnit: uploadSourceUnitRef.current
      });
      activeUnitScaleRef.current = unitScale;
      normalizationFactorRef.current = unitScale;
      wrapper.scale.setScalar(unitScale);

      // 5. Única función de apoyo al piso en y = 0 (en pose de reposo)
      wrapper.rotation.set(0, 0, 0);
      wrapper.position.set(0, 0, 0);
      sceneRefs.current.scene.add(wrapper);
      sceneRefs.current.currentMeshGroup = wrapper;
      uploadedModelRef.current.object = object;

      const grounded = groundModel(wrapper, 1);
      groundedOffsetRef.current.copy(grounded.offset);
      cachedRestBoxRef.current = grounded.restBox;
      positionComparisonProps(
        sceneRefs.current.humanComparison,
        sceneRefs.current.skyscraperComparison,
        grounded.restBox
      );
      humanElevationRef.current = 0;
      setHumanElevationMeters(0);

      const orientedMetersSize = grounded.restBox.getSize(new THREE.Vector3());
      const hasValidSize =
        isFinite(orientedMetersSize.x) &&
        isFinite(orientedMetersSize.y) &&
        isFinite(orientedMetersSize.z) &&
        (orientedMetersSize.x > 0 || orientedMetersSize.y > 0 || orientedMetersSize.z > 0);
      const dimensionsMeters = hasValidSize
        ? {
            x: orientedMetersSize.x,
            y: orientedMetersSize.y,
            z: orientedMetersSize.z
          }
        : null;
      const footprintAreaM2 =
        dimensionsMeters && dimensionsMeters.x > 0 && dimensionsMeters.z > 0
          ? dimensionsMeters.x * dimensionsMeters.z
          : null;
      const surfaceAreaM2 = computeMeshSurfaceAreaM2(wrapper);

      console.info(
        `[Iguana3D Scale] ${nextModelKey} | Box3 crudo: ${rawSize.x.toFixed(3)}×${rawSize.y.toFixed(3)}×${rawSize.z.toFixed(3)} | unitScale: ${unitScale.toFixed(6)} | Final (1u=1m): ${dimensionsMeters ? `${dimensionsMeters.x.toFixed(3)}×${dimensionsMeters.y.toFixed(3)}×${dimensionsMeters.z.toFixed(3)} m` : '—'}`
      );

      // Adaptar grilla métrica en y = 0 y plano de sombra de contacto a la huella real (en metros)
      const footprintMeters = dimensionsMeters
        ? Math.max(dimensionsMeters.x, dimensionsMeters.z)
        : 1.0;
      rebuildFloorAndShadows(footprintMeters, 1);

      // Capture rest matrices BEFORE any explosion offset (with root unitScale preserved => meters)
      wrapper.updateMatrixWorld(true);
      restMatricesRef.current = captureRestMatrices(wrapper);

      // Apply current quality profile LOD & anisotropy to the newly mounted asset
      const activeRenderer = sceneRefs.current.renderer;
      const activeQuality = qualityProfileRef.current;
      const maxCapAniso = activeRenderer ? activeRenderer.capabilities.getMaxAnisotropy() : 1;
      applyMaterialQualityLod(
        wrapper,
        Math.min(activeQuality.maxAnisotropy, maxCapAniso),
        activeQuality.useLowMaterialLod,
        materialQualityBackupsRef.current,
        textureQualityBackupsRef.current,
        uploadedModelRef.current.originalMaterialsMap.values()
      );

      // 6. Configurar componentes dinámicos para la Vista Explosionada y extraer piezas educativas clicables
      setupExplodedComponents(object);
      clearMeasurementsOnModelChange(nextModelKey);
      setIsCustomUpload(isUploadedNow);
      extractInspectedParts(object, activeModelIdRef.current, isUploadedNow);

      // 7. Actualización de telemetría estrictamente del activo (aislada de la figura humana, rascacielos, gizmo y grilla)
      const topology = probeObjectTopology(object, uploadedModelRef.current.originalMaterialsMap);
      const assetMetrics = computeAssetMeshMetrics(wrapper);
      renderInfoRef.current.needsSync = true;
      setStats({
        vertices: assetMetrics.vertices > 0 ? assetMetrics.vertices : totalVerts > 0 ? totalVerts : null,
        triangles: assetMetrics.triangles > 0 ? assetMetrics.triangles : null,
        drawCalls: assetMetrics.drawCalls > 0 ? assetMetrics.drawCalls : null,
        fileSizeBytes,
        maxTextureResolution,
        dimensionsMeters,
        footprintAreaM2,
        surfaceAreaM2,
        baseClearanceMeters: grounded.baseClearanceMeters,
        dracoStatus:
          compressionLabel ??
          (isDraco ? 'DRACO v1.5.6 (GOOGLE CDN)' : 'GLTF / GLB (SIN DRACO)'),
        topology
      });

      pendingPointRef.current = null;
      setPendingMeasurePoint(null);
      setUploadedModelName(isUploadedNow ? fileName : null);
      setUploadError(null);
      setProceduralFallbackNotice(null);
      setIsLoadingModel(false);
      setAutoRotate(false);
      autoRotateRef.current = false;
      handleResetCamera();
    },
    [
      handleResetCamera,
      setupExplodedComponents,
      clearHighlightClones,
      extractInspectedParts,
      clearMeasurementsOnModelChange,
      rebuildFloorAndShadows
    ]
  );

  // ============================================================================
  // PASO 2: CARGADOR DE MODELOS MANUALES BLENDER (.GLB) CON DRACOLOADER
  // ============================================================================
  const loadBlenderGlbModel = useCallback(
    async (modelId: BuiltinModelId, wireframeMode: boolean) => {
      const meta = BLENDER_MODELS_REGISTRY[modelId];
      if (!meta) return;

      if (NON_INSPECTABLE_MODELS.includes(modelId)) {
        setIsLoadingModel(false);
        setUploadError(
          language === 'es'
            ? `El prop "${meta.title}" está reservado para exhibición en catálogo y no está disponible para inspección en el visor 3D.`
            : `The prop "${meta.title}" is reserved for catalog exhibition only and is not available in the 3D inspection viewer.`
        );
        return;
      }

      const seq = ++loadSeqRef.current;
      setIsLoadingModel(true);
      setUploadError(null);
      setProceduralFallbackNotice(null);
      soundEngine.playModelLoadSound();

      // Resetear estado de explosión, rotación y punto de medición pendiente para el nuevo modelo
      pendingPointRef.current = null;
      setPendingMeasurePoint(null);
      explodeAnimRef.current = null;
      setIsExplodedView(false);
      setExplodeFactor(0);
      explodeFactorRef.current = 0;
      setAutoExplode(false);
      autoExplodeRef.current = false;
      focusedPieceIdRef.current = null;
      setFocusedPieceId(null);
      hiddenPieceIdsRef.current = new Set();
      setHiddenPieceIds(new Set());
      savedOverviewMinDistRef.current = null;
      clearGuideLinesGroup(sceneRefs.current.guideLinesGroup);
      setIsDecomposedStructure(false);
      setAutoRotate(false);
      autoRotateRef.current = false;

      // Resolver URL Same-Origin considerando Vite BASE_URL (/Iguananet/ o /)
      const resolvedUrl = resolveModelUrl(meta.relativePath);
      const lastSlash = resolvedUrl.lastIndexOf('/');
      const basePath = lastSlash >= 0 ? resolvedUrl.slice(0, lastSlash + 1) : '';

      const triggerProceduralFallback = (err: unknown) => {
        if (seq !== loadSeqRef.current) return;
        console.warn(`[Iguana3D] Fallback procedural activo para ${meta.title} (${resolvedUrl}):`, err);
        latestAssetBufferRef.current = {
          buffer: null,
          fileName: meta.fileName,
          kind: 'procedural'
        };
        validationSeqRef.current += 1;
        setValidationState({
          status: 'not_applicable',
          report: null,
          errorMessage: null
        });
        setIsValidatorDropdownOpen(false);
        setProceduralFallbackNotice({
          title: meta.title,
          fileName: meta.fileName
        });
        if (sceneRefs.current.scene) {
          clearHighlightClones();
          if (sceneRefs.current.currentMeshGroup) {
            sceneRefs.current.scene.remove(sceneRefs.current.currentMeshGroup);
            disposeGroup(
              sceneRefs.current.currentMeshGroup,
              uploadedModelRef.current.originalMaterialsMap.values()
            );
          }
          uploadedModelRef.current.originalMaterialsMap.clear();
          uploadedModelRef.current.object = null;
          const fallbackGroup = buildCompositeModel(modelId, wireframeMode);
          sceneRefs.current.scene.add(fallbackGroup);
          sceneRefs.current.currentMeshGroup = fallbackGroup;
          fallbackGroup.updateMatrixWorld(true);
          restMatricesRef.current = captureRestMatrices(fallbackGroup);
          const activeRenderer = sceneRefs.current.renderer;
          const activeQuality = qualityProfileRef.current;
          applyMaterialQualityLod(
            fallbackGroup,
            Math.min(activeQuality.maxAnisotropy, activeRenderer ? activeRenderer.capabilities.getMaxAnisotropy() : 1),
            activeQuality.useLowMaterialLod,
            materialQualityBackupsRef.current,
            textureQualityBackupsRef.current
          );
          setupExplodedComponents(fallbackGroup);
          clearMeasurementsOnModelChange(modelId);
          setIsCustomUpload(false);
          extractInspectedParts(fallbackGroup, modelId, false);
        }
        setIsLoadingModel(false);
      };

      try {
        const response = await fetch(resolvedUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} al descargar ${resolvedUrl}`);
        }
        const buffer = await response.arrayBuffer();
        if (seq !== loadSeqRef.current) return;

        const downloadedBytes = buffer.byteLength;
        latestAssetBufferRef.current = {
          buffer,
          fileName: meta.fileName,
          kind: 'glb'
        };
        validationSeqRef.current += 1;
        setValidationState({
          status: 'idle',
          report: null,
          errorMessage: null
        });
        setIsValidatorDropdownOpen(false);

        // Reutilizar instancia única de DRACOLoader (WASM oficial Google CDN)
        const dracoLoader = getSharedDracoLoader();

        // Inicializar cargador GLTF conectado al decodificador DRACO compartido
        const gltfLoader = new GLTFLoader();
        gltfLoader.setDRACOLoader(dracoLoader);
        gltfLoader.setCrossOrigin('anonymous');

        gltfLoader.parse(
          buffer,
          basePath,
          (gltf) => {
            if (seq !== loadSeqRef.current) {
              disposeObject3D(gltf.scene);
              return;
            }
            const hasDraco = Boolean(
              gltf.parser?.json?.extensionsUsed?.includes('KHR_draco_mesh_compression')
            );
            processLoadedAsset(
              gltf.scene,
              `${meta.title} (${meta.fileName})`,
              hasDraco,
              1,
              wireframeMode,
              undefined,
              downloadedBytes
            );
          },
          (err) => {
            triggerProceduralFallback(err);
          }
        );
      } catch (err) {
        triggerProceduralFallback(err);
      }
    },
    [
      processLoadedAsset,
      buildCompositeModel,
      setupExplodedComponents,
      getSharedDracoLoader,
      language,
      clearHighlightClones,
      extractInspectedParts,
      clearMeasurementsOnModelChange
    ]
  );

  // Refs for callbacks used inside the mount-once Three.js lifecycle so state/language changes never rebuild the scene
  const loadBlenderGlbModelRef = useRef(loadBlenderGlbModel);
  loadBlenderGlbModelRef.current = loadBlenderGlbModel;
  const processLoadedAssetRef = useRef(processLoadedAsset);
  processLoadedAssetRef.current = processLoadedAsset;
  const buildCompositeModelRef = useRef(buildCompositeModel);
  buildCompositeModelRef.current = buildCompositeModel;
  const setupExplodedComponentsRef = useRef(setupExplodedComponents);
  setupExplodedComponentsRef.current = setupExplodedComponents;
  const applyExplosionRef = useRef(applyExplosion);
  applyExplosionRef.current = applyExplosion;
  const syncMeasureProjectionsRef = useRef(syncMeasureProjections);
  syncMeasureProjectionsRef.current = syncMeasureProjections;
  const clearHighlightClonesRef = useRef(clearHighlightClones);
  clearHighlightClonesRef.current = clearHighlightClones;
  const extractInspectedPartsRef = useRef(extractInspectedParts);
  extractInspectedPartsRef.current = extractInspectedParts;
  const computeFramedCameraPoseRef = useRef(computeFramedCameraPose);
  computeFramedCameraPoseRef.current = computeFramedCameraPose;
  const clearMeasurementsOnModelChangeRef = useRef(clearMeasurementsOnModelChange);
  clearMeasurementsOnModelChangeRef.current = clearMeasurementsOnModelChange;
  const getSharedDracoLoaderRef = useRef(getSharedDracoLoader);
  getSharedDracoLoaderRef.current = getSharedDracoLoader;
  const uploadParseErrorRef = useRef(t.inspectionBay.uploadParseError);
  uploadParseErrorRef.current = t.inspectionBay.uploadParseError;

  // ============================================================================
  // INICIALIZACIÓN DE THREE.JS (ESCENA ÚNICA + RENDERIZADOR REEMPLAZABLE)
  // ============================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialQuality = qualityProfileRef.current;

    // 1. Escena WebGL persistente (se crea UNA sola vez durante la vida del visor)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162937);
    sceneRefs.current.scene = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // 2. Cámara de perspectiva persistente
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4.2, 3.0, 5.0);
    sceneRefs.current.camera = camera;

    // 3. Plataforma de iluminación de estudio persistente
    const keyLight = new THREE.DirectionalLight(0xffeedd, 2.0);
    keyLight.position.set(6, 8, 6);
    keyLight.castShadow = initialQuality.shadowsEnabled;
    keyLight.shadow.mapSize.set(initialQuality.shadowMapSize, initialQuality.shadowMapSize);
    scene.add(keyLight);
    sceneRefs.current.keyLight = keyLight;

    const rimLight = new THREE.DirectionalLight(0x99eeff, 1.4);
    rimLight.position.set(-6, 4, -6);
    scene.add(rimLight);

    const groundHemi = new THREE.HemisphereLight(0x99eeff, 0x162937, 0.6);
    scene.add(groundHemi);

    // Piso único en y = 0: grilla métrica adaptable (hija directa de scene, nunca escalada)
    const floorGridGroup = new THREE.Group();
    floorGridGroup.name = 'floorGridRoot';
    floorGridGroup.position.set(0, 0, 0);
    const initialGridSpec = chooseAdaptiveGridSpec(1.0);
    lastGridSpecRef.current = initialGridSpec;
    floorGridGroup.add(
      buildAdaptiveFloorGrid(initialGridSpec, 1, languageRef.current, unitSystemRef.current)
    );
    scene.add(floorGridGroup);
    sceneRefs.current.floorGridGroup = floorGridGroup;

    // Sombra de contacto en y = 0 con ShadowMaterial (desactivada en calidad Baja)
    const contactShadowMesh = buildContactShadowPlane(1);
    contactShadowMesh.scale.set(initialGridSpec.totalSizeMeters, 1, initialGridSpec.totalSizeMeters);
    contactShadowMesh.visible = initialQuality.shadowsEnabled && initialQuality.tier !== 'LOW';
    scene.add(contactShadowMesh);
    sceneRefs.current.contactShadowMesh = contactShadowMesh;

    // Objetos de comparación visual arrastrables sobre y = 0 (Persona 1.75 m y Rascacielos 150 m)
    const humanComparison = buildHumanScaleSilhouette(unitSystemRef.current);
    humanComparison.visible = showHumanComparisonRef.current;
    const skyscraperComparison = buildSkyscraperComparisonProp(unitSystemRef.current);
    skyscraperComparison.visible = showSkyscraperComparisonRef.current;
    positionComparisonProps(humanComparison, skyscraperComparison, cachedRestBoxRef.current);
    scene.add(humanComparison);
    scene.add(skyscraperComparison);
    sceneRefs.current.humanComparison = humanComparison;
    sceneRefs.current.skyscraperComparison = skyscraperComparison;

    // Grupo para líneas guía CAD vectoriales de la Vista Explosionada
    const guideLinesGroup = new THREE.Group();
    scene.add(guideLinesGroup);
    sceneRefs.current.guideLinesGroup = guideLinesGroup;

    // Grupo persistente dedicado para marcadores y segmentos de la herramienta MEDIR (NO se dispone al cambiar calidad)
    const measureGroup = new THREE.Group();
    measureGroup.name = 'measurementsGroup';
    scene.add(measureGroup);
    sceneRefs.current.measureGroup = measureGroup;

    const measureAssets = {
      markerGeo: new THREE.SphereGeometry(0.036, 14, 14),
      pendingMarkerGeo: new THREE.SphereGeometry(0.042, 16, 16),
      markerMat: new THREE.MeshBasicMaterial({ color: 0xf57e00, depthTest: false }),
      lineMat: new THREE.LineBasicMaterial({
        color: 0x99eeff,
        depthTest: false,
        transparent: true,
        opacity: 0.95
      })
    };
    sceneRefs.current.measureAssets = measureAssets;

    // Estado de ciclo de vida independiente del renderer
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let mainContextLostCount = 0;
    let mainContextRestoredCount = 0;
    let isMainContextLost = false;
    let isDisposed = false;
    let isIntersectionVisible = true;
    let isDocumentHidden = typeof document !== 'undefined' ? document.hidden : false;
    let animId = 0;
    // Bucle Principal de Renderizado (60fps target)
    let lastObservedWidth = Math.round(container.clientWidth || width);
    let lastObservedHeight = Math.round(container.clientHeight || height);
    let lastObservedPr = 1;

    container.style.touchAction = 'none';
    container.style.overscrollBehavior = 'none';

    const emitMainDebug = () => {
      if (!IS_DEBUG_MODE || !renderer) return;
      const perf = perfMonitorRef.current;
      const info = renderer.info;
      pushMainDebugSnapshot({
        avgFps: perf.deltas.length > 0 ? perf.fps : null,
        minFps: perf.minFps,
        frameTimeMs: perf.deltas.length > 0 ? perf.frameTimeMs : null,
        devicePixelRatio:
          typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
            ? window.devicePixelRatio
            : 1,
        appliedPixelRatio: renderer.getPixelRatio(),
        canvasWidthPx: renderer.domElement.width,
        canvasHeightPx: renderer.domElement.height,
        cssWidthPx: renderer.domElement.clientWidth,
        cssHeightPx: renderer.domElement.clientHeight,
        qualityProfile: `${qualityModeRef.current === 'auto' ? 'AUTO' : 'MANUAL'} · ${qualityProfileRef.current.debugLabel}`,
        auditProfileId: auditProfileIdRef.current,
        renderCalls: info.render.calls,
        renderTriangles: info.render.triangles,
        memoryGeometries: info.memory.geometries,
        memoryTextures: info.memory.textures,
        contextLostCount: mainContextLostCount,
        contextRestoredCount: mainContextRestoredCount,
        isContextLost: isMainContextLost,
        activeModel: activeModelDisplayNameRef.current,
        updatedAtMs: performance.now()
      });
    };
    sceneRefs.current.emitMainDebug = emitMainDebug;

    const bakeRoomEnvironment = () => {
      if (!renderer) return;
      if (!sceneRefs.current.pmremGenerator) {
        sceneRefs.current.pmremGenerator = new THREE.PMREMGenerator(renderer);
      }
      const pmrem = sceneRefs.current.pmremGenerator;
      sceneRefs.current.envTarget?.dispose();
      const roomEnv = new RoomEnvironment();
      const envTarget = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      sceneRefs.current.envTarget = envTarget;
      scene.environment = envTarget.texture;
    };

    // Raycaster sobre canvas para MEDIR + detector unificado de doble toque/doble clic compatible con OrbitControls
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let measureDownPos: { x: number; y: number; pointerId: number } | null = null;
    const activePointers = new Map<
      number,
      { startX: number; startY: number; pointerType: string; moved: boolean }
    >();
    let gestureHadMultiTouch = false;
    let lastCleanTap: { x: number; y: number; time: number; pointerType: string } | null = null;
    let lastHoverCheckMs = 0;

    const floorDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const floorHitPoint = new THREE.Vector3();
    let dragComparison: {
      propId: ComparisonPropId;
      prop: THREE.Group;
      pointerId: number;
      offset: THREE.Vector3;
    } | null = null;

    let humanTransformControls: TransformControls | null = null;
    let isHumanGizmoDragging = false;

    const getComparisonHitboxes = (): THREE.Object3D[] => {
      const boxes: THREE.Object3D[] = [];
      const includeHumanFloorDrag = showHumanComparisonRef.current && !isHumanGizmoVisibleRef.current;
      const candidates: Array<{ group: THREE.Group | null; visible: boolean }> = [
        { group: humanComparison, visible: includeHumanFloorDrag },
        { group: skyscraperComparison, visible: showSkyscraperComparisonRef.current }
      ];
      for (const c of candidates) {
        if (!c.group || !c.visible) continue;
        c.group.traverse((child) => {
          if (child.userData?.isComparisonHitbox) boxes.push(child);
        });
      }
      return boxes;
    };

    const endComparisonDrag = (pointerId?: number) => {
      if (!dragComparison) return;
      if (pointerId !== undefined && dragComparison.pointerId !== pointerId) return;
      try {
        renderer?.domElement.releasePointerCapture(dragComparison.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
      dragComparison = null;
      if (controls && !isHumanGizmoDragging) controls.enabled = true;
      if (renderer) renderer.domElement.style.cursor = '';
    };

    const onCanvasPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }

      if (isViewerExpandedRef.current) {
        wakeExpandedControlsRef.current();
      }

      // Priority 0: Yield immediately when interacting with the human 3D TransformControls pivot gizmo
      if (
        humanTransformControls &&
        humanTransformControls.enabled &&
        (isHumanGizmoDragging || humanTransformControls.dragging || humanTransformControls.axis !== null)
      ) {
        measureDownPos = null;
        lastCleanTap = null;
        return;
      }

      // Priority 1: Drag visible 3D comparison prop across y = 0 when not measuring
      if (!isMeasureModeRef.current && e.button === 0 && renderer && controls && activePointers.size === 0) {
        const hitboxes = getComparisonHitboxes();
        if (hitboxes.length > 0) {
          const rect = renderer.domElement.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);
            const propHits = raycaster.intersectObjects(hitboxes, false);
            if (propHits.length > 0) {
              const propId = propHits[0].object.userData?.comparisonId as ComparisonPropId | undefined;
              const targetProp =
                propId === 'human'
                  ? humanComparison
                  : propId === 'skyscraper'
                    ? skyscraperComparison
                    : null;
              if (propId && targetProp) {
                const offset = new THREE.Vector3(0, 0, 0);
                if (raycaster.ray.intersectPlane(floorDragPlane, floorHitPoint)) {
                  offset.set(
                    targetProp.position.x - floorHitPoint.x,
                    0,
                    targetProp.position.z - floorHitPoint.z
                  );
                }
                dragComparison = { propId, prop: targetProp, pointerId: e.pointerId, offset };
                controls.enabled = false;
                measureDownPos = null;
                lastCleanTap = null;
                renderer.domElement.style.cursor = 'grabbing';
                try {
                  renderer.domElement.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore pointer capture restriction
                }
                e.stopPropagation();
                return;
              }
            }
          }
        }
      }

      activePointers.set(e.pointerId, {
        startX: e.clientX,
        startY: e.clientY,
        pointerType: e.pointerType,
        moved: false
      });

      if (activePointers.size >= 2) {
        gestureHadMultiTouch = true;
        lastCleanTap = null;
      }

      if (!isMeasureModeRef.current || e.button !== 0) {
        measureDownPos = null;
        return;
      }
      measureDownPos = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      if (!renderer) return;

      // Active TransformControls drag on human reference figure takes absolute priority
      if (isHumanGizmoDragging || humanTransformControls?.dragging) {
        return;
      }

      // Active floor-plane drag for skyscraper (or human when pivot is hidden)
      if (dragComparison && dragComparison.pointerId === e.pointerId) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointerNdc, camera);
          if (raycaster.ray.intersectPlane(floorDragPlane, floorHitPoint)) {
            const nextX = THREE.MathUtils.clamp(floorHitPoint.x + dragComparison.offset.x, -400, 400);
            const nextZ = THREE.MathUtils.clamp(floorHitPoint.z + dragComparison.offset.z, -400, 400);
            dragComparison.prop.position.set(nextX, dragComparison.prop === humanComparison ? dragComparison.prop.position.y : 0, nextZ);
          }
        }
        return;
      }

      const tracked = activePointers.get(e.pointerId);
      if (tracked && !tracked.moved) {
        const moveThreshold = tracked.pointerType === 'mouse' ? 4 : 8;
        if (Math.hypot(e.clientX - tracked.startX, e.clientY - tracked.startY) > moveThreshold) {
          tracked.moved = true;
        }
      }
      if (isViewerExpandedRef.current && e.pointerType === 'mouse') {
        wakeExpandedControlsRef.current();
      }

      // Throttled 3D hover highlight & grab cursor over draggable comparison props
      if (
        e.pointerType === 'mouse' &&
        activePointers.size === 0 &&
        !isMeasureModeRef.current &&
        !(humanTransformControls && humanTransformControls.enabled && humanTransformControls.axis !== null)
      ) {
        const now = performance.now();
        if (now - lastHoverCheckMs >= 65) {
          lastHoverCheckMs = now;
          const rect = renderer.domElement.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);

            const hitboxes = getComparisonHitboxes();
            const overComparison =
              hitboxes.length > 0 && raycaster.intersectObjects(hitboxes, false).length > 0;
            if (overComparison) {
              if (hoveredPartIdRef.current !== null) {
                hoveredPartIdRef.current = null;
                setHoveredPartId(null);
              }
              renderer.domElement.style.cursor = 'grab';
              return;
            }

            const targetGroup = sceneRefs.current.currentMeshGroup;
            if (targetGroup) {
              targetGroup.updateMatrixWorld(true);
              const hits = raycaster
                .intersectObject(targetGroup, true)
                .filter((hit) => (hit.object as THREE.Mesh).isMesh);
              const hitId = hits.length > 0 ? hits[0].object.uuid : null;
              if (hoveredPartIdRef.current !== hitId) {
                hoveredPartIdRef.current = hitId;
                setHoveredPartId(hitId);
              }
              renderer.domElement.style.cursor = hitId ? 'pointer' : '';
            }
          }
        }
      }
    };

    const onCanvasPointerCancel = (e: PointerEvent) => {
      if (dragComparison && dragComparison.pointerId === e.pointerId) {
        endComparisonDrag(e.pointerId);
        return;
      }
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        gestureHadMultiTouch = false;
      }
      lastCleanTap = null;
      if (measureDownPos && measureDownPos.pointerId === e.pointerId) {
        measureDownPos = null;
      }
    };

    const onCanvasPointerUp = (e: PointerEvent) => {
      if (!renderer) return;
      if (dragComparison && dragComparison.pointerId === e.pointerId) {
        endComparisonDrag(e.pointerId);
        return;
      }
      if (isHumanGizmoDragging || humanTransformControls?.dragging) {
        return;
      }
      const tracked = activePointers.get(e.pointerId);
      activePointers.delete(e.pointerId);
      const hadMultiTouch = gestureHadMultiTouch || activePointers.size > 0;
      if (activePointers.size === 0) {
        gestureHadMultiTouch = false;
      }

      const isCleanTap =
        Boolean(tracked) &&
        !tracked!.moved &&
        !hadMultiTouch &&
        activePointers.size === 0;

      if (isCleanTap) {
        const now = performance.now();
        if (
          !isMeasureModeRef.current &&
          lastCleanTap &&
          lastCleanTap.pointerType === e.pointerType &&
          now - lastCleanTap.time <= 320 &&
          Math.hypot(e.clientX - lastCleanTap.x, e.clientY - lastCleanTap.y) <= 28
        ) {
          lastCleanTap = null;
          measureDownPos = null;
          soundEngine.playClickSound();
          toggleExpandRef.current();
          return;
        }
        lastCleanTap = {
          x: e.clientX,
          y: e.clientY,
          time: now,
          pointerType: e.pointerType
        };
        if (isViewerExpandedRef.current && !isExpandedControlsVisibleRef.current) {
          wakeExpandedControlsRef.current();
        }

        // Click-to-inspect 3D mesh part when not in Measure mode
        if (!isMeasureModeRef.current) {
          const targetGroup = sceneRefs.current.currentMeshGroup;
          if (targetGroup) {
            const rect = renderer.domElement.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
              pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
              targetGroup.updateMatrixWorld(true);
              raycaster.setFromCamera(pointerNdc, camera);
              const hits = raycaster
                .intersectObject(targetGroup, true)
                .filter((hit) => (hit.object as THREE.Mesh).isMesh);
              if (hits.length > 0) {
                soundEngine.playClickSound();
                const hitMesh = hits[0].object as THREE.Mesh;
                const assembly = explodedAssemblyRef.current;
                if (isExplodedViewRef.current && assembly && !assembly.isDisabled) {
                  const owningPiece = assembly.pieces.find((p) => p.members.includes(hitMesh));
                  if (owningPiece) {
                    handleFocusExplodedPieceRef.current(owningPiece.id);
                  }
                } else {
                  handleSelectPartRef.current(hitMesh.uuid, false);
                }
              } else if (focusedPieceIdRef.current) {
                handleOverviewExplodedCameraRef.current();
              } else if (selectedPartIdRef.current) {
                handleSelectPartRef.current(null, false);
              }
            }
          }
        }
      } else if (hadMultiTouch || tracked?.moved) {
        lastCleanTap = null;
      }

      if (!isMeasureModeRef.current || !measureDownPos || e.pointerId !== measureDownPos.pointerId) {
        return;
      }
      const distPx = Math.hypot(e.clientX - measureDownPos.x, e.clientY - measureDownPos.y);
      measureDownPos = null;

      // Clic sin arrastre (< 4 px ratón, < 10 px táctil); movimientos mayores corresponden a OrbitControls
      const tapThresholdPx = e.pointerType === 'touch' ? 10 : 4;
      if (distPx >= tapThresholdPx) return;

      const targetGroup = sceneRefs.current.currentMeshGroup;
      if (!targetGroup) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      targetGroup.updateMatrixWorld(true);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster
        .intersectObject(targetGroup, true)
        .filter((hit) => (hit.object as THREE.Mesh).isMesh);

      if (hits.length === 0) return;

      const hit = hits[0];
      const worldHit = hit.point.clone();
      let worldNormal: THREE.Vector3 | null = null;
      if (hit.face?.normal) {
        const normalMat = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
        worldNormal = hit.face.normal.clone().applyMatrix3(normalMat).normalize();
        const toCam = camera.position.clone().sub(worldHit);
        if (worldNormal.dot(toCam) < 0) {
          worldNormal.negate();
        }
      }

      const anchor = createMeasurementAnchor(
        targetGroup,
        hit.object,
        worldHit,
        worldNormal,
        1,
        restMatricesRef.current
      );

      const pending = pendingPointRef.current;
      if (!pending || pending.modelKey !== activeModelKeyRef.current) {
        pendingPointRef.current = {
          anchor,
          modelKey: activeModelKeyRef.current
        };
        setPendingMeasurePoint(anchor);
        soundEngine.playClickSound();
        return;
      }

      // Compute invariant rest-state distance in real meters (1 scene unit = 1 m)
      const restA = new THREE.Vector3();
      const restB = new THREE.Vector3();
      resolveAnchorRestInRoot(restMatricesRef.current, pending.anchor, 1, restA);
      resolveAnchorRestInRoot(restMatricesRef.current, anchor, 1, restB);
      const sceneDistance = restA.distanceTo(restB);
      const distanceMeters = distanceToMeters(restA, restB, 1);

      const record: MeasurementRecord = {
        id: `meas-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        modelKey: activeModelKeyRef.current,
        modelName: activeModelDisplayNameRef.current,
        distanceMeters,
        sceneDistance,
        normalizationFactor: activeUnitScaleRef.current,
        a: pending.anchor,
        b: anchor,
        pointA: {
          x: restA.x,
          y: restA.y,
          z: restA.z
        },
        pointB: {
          x: restB.x,
          y: restB.y,
          z: restB.z
        },
        createdAt: new Date().toISOString()
      };

      pendingPointRef.current = null;
      setPendingMeasurePoint(null);
      addMeasurementRef.current(record);
      soundEngine.playPillarSwitchSound();
    };

    const hydrateActiveModelFromCache = () => {
      if (!hasRequestedModelRef.current || isDisposed) return;
      const cached = latestAssetBufferRef.current;
      if (cached?.buffer && (cached.kind === 'glb' || cached.kind === 'gltf-embedded')) {
        const meta = BLENDER_MODELS_REGISTRY[activeModelIdRef.current];
        const dracoLoader = getSharedDracoLoaderRef.current();
        const gltfLoader = new GLTFLoader();
        gltfLoader.setDRACOLoader(dracoLoader);
        gltfLoader.setCrossOrigin('anonymous');
        try {
          gltfLoader.parse(
            cached.buffer,
            '',
            (gltf) => {
              if (isDisposed) {
                disposeObject3D(gltf.scene);
                return;
              }
              const hasDraco = Boolean(
                gltf.parser?.json?.extensionsUsed?.includes('KHR_draco_mesh_compression')
              );
              processLoadedAssetRef.current(
                gltf.scene,
                cached.fileName === meta?.fileName ? `${meta.title} (${meta.fileName})` : cached.fileName,
                hasDraco,
                1,
                isWireframeRef.current,
                undefined,
                cached.buffer ? cached.buffer.byteLength : null
              );
            },
            () => {
              if (!isDisposed) {
                void loadBlenderGlbModelRef.current(activeModelIdRef.current, isWireframeRef.current);
              }
            }
          );
        } catch (err) {
          console.error('[Iguana3D] Error rehidratando GLTF/GLB:', err);
          if (!isDisposed) {
            void loadBlenderGlbModelRef.current(activeModelIdRef.current, isWireframeRef.current);
          }
        }
      } else if (cached?.kind === 'procedural') {
        const fallbackGroup = buildCompositeModelRef.current(activeModelIdRef.current, isWireframeRef.current);
        scene.add(fallbackGroup);
        sceneRefs.current.currentMeshGroup = fallbackGroup;
        fallbackGroup.updateMatrixWorld(true);
        restMatricesRef.current = captureRestMatrices(fallbackGroup);
        const activeQuality = qualityProfileRef.current;
        applyMaterialQualityLod(
          fallbackGroup,
          Math.min(activeQuality.maxAnisotropy, renderer ? renderer.capabilities.getMaxAnisotropy() : 1),
          activeQuality.useLowMaterialLod,
          materialQualityBackupsRef.current,
          textureQualityBackupsRef.current
        );
        setupExplodedComponentsRef.current(fallbackGroup);
        clearMeasurementsOnModelChangeRef.current(activeModelIdRef.current);
        setIsCustomUpload(false);
        extractInspectedPartsRef.current(fallbackGroup, activeModelIdRef.current, false);
      } else if ((cached?.kind === 'obj' || cached?.kind === 'stl') && uploadedFileRef.current) {
        const pendingUpload = uploadedFileRef.current;
        void Promise.resolve().then(async () => {
          if (isDisposed) return;
          try {
            const ext = pendingUpload.name.split('.').pop()?.toLowerCase();
            if (ext === 'obj') {
              const [text, { OBJLoader }] = await Promise.all([
                pendingUpload.text(),
                import('three/examples/jsm/loaders/OBJLoader.js')
              ]);
              if (isDisposed) return;
              const obj = new OBJLoader().parse(text);
              processLoadedAssetRef.current(obj, pendingUpload.name, false, 3.2, isWireframeRef.current, 'SIN COMPRESIÓN', pendingUpload.size);
            } else if (ext === 'stl') {
              const [buffer, { STLLoader }] = await Promise.all([
                pendingUpload.arrayBuffer(),
                import('three/examples/jsm/loaders/STLLoader.js')
              ]);
              if (isDisposed) return;
              const geo = new STLLoader().parse(buffer);
              const mat = new THREE.MeshStandardMaterial({ color: 0x99eeff, metalness: 0.85, roughness: 0.2 });
              const group = new THREE.Group();
              group.add(new THREE.Mesh(geo, mat));
              processLoadedAssetRef.current(group, pendingUpload.name, false, 3.2, isWireframeRef.current, 'SIN COMPRESIÓN', buffer.byteLength);
            }
          } catch (err) {
            console.error('[Iguana3D] Error rehidratando archivo OBJ/STL:', err);
            if (isDisposed) return;
            uploadedFileRef.current = null;
            await loadBlenderGlbModelRef.current(activeModelIdRef.current, isWireframeRef.current);
            if (!isDisposed) {
              setUploadError(uploadParseErrorRef.current);
            }
          }
        });
      } else {
        void loadBlenderGlbModelRef.current(activeModelIdRef.current, isWireframeRef.current);
      }
    };

    const needsModelReloadAfterRestore = (): boolean => {
      if (!hasRequestedModelRef.current) return false;
      const group = sceneRefs.current.currentMeshGroup;
      if (!group || group.children.length === 0) return true;
      let broken = false;
      group.traverse((child) => {
        if (broken) return;
        const withMat = child as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
        if (!withMat.material) return;
        const mats = Array.isArray(withMat.material) ? withMat.material : [withMat.material];
        for (const mat of mats) {
          if (!mat) continue;
          const record = mat as unknown as Record<string, unknown>;
          for (const key of Object.keys(record)) {
            const val = record[key];
            if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
              const img = (val as THREE.Texture).image as HTMLImageElement | undefined;
              if (img && typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
                if (!img.complete || img.naturalWidth === 0) {
                  broken = true;
                  return;
                }
              }
            }
          }
        }
      });
      return broken;
    };

    // 7. Bucle de renderizado a 60 FPS con pausa en document.hidden / fuera de pantalla y reanudación sin saltos
    const initPerfTime = performance.now();
    let lastExplodeUiUpdate = initPerfTime;
    perfMonitorRef.current.lastTime = initPerfTime;
    perfMonitorRef.current.lastUiUpdate = initPerfTime;
    perfMonitorRef.current.deltas = [];

    const canAnimate = (): boolean =>
      !isDisposed && Boolean(renderer) && !isMainContextLost && isIntersectionVisible && !isDocumentHidden;

    const stopLoop = () => {
      if (animId !== 0) {
        cancelAnimationFrame(animId);
        animId = 0;
      }
      perfMonitorRef.current.lastTime = 0;
    };

    const animate = () => {
      if (!canAnimate() || !renderer || !controls) {
        animId = 0;
        return;
      }

      const now = performance.now();
      const perf = perfMonitorRef.current;
      let frameDeltaMs = 16.67;
      if (perf.lastTime > 0) {
        const rawDelta = now - perf.lastTime;
        if (rawDelta > 0 && rawDelta < 1000) {
          frameDeltaMs = rawDelta;
          perf.deltas.push(rawDelta);
          if (perf.deltas.length > 30) {
            perf.deltas.shift();
          }
          const avgDelta =
            perf.deltas.reduce((sum, d) => sum + d, 0) / perf.deltas.length;
          perf.frameTimeMs = avgDelta;
          perf.fps = Math.round(1000 / avgDelta);

          if (IS_DEBUG_MODE) {
            const instFps = Math.max(1, Math.round(1000 / rawDelta));
            perf.recentFpsSamples.push({ t: now, fps: instFps });
            while (
              perf.recentFpsSamples.length > 0 &&
              now - perf.recentFpsSamples[0].t > 10000
            ) {
              perf.recentFpsSamples.shift();
            }
            let minSample = instFps;
            for (let i = 0; i < perf.recentFpsSamples.length; i++) {
              if (perf.recentFpsSamples[i].fps < minSample) {
                minSample = perf.recentFpsSamples[i].fps;
              }
            }
            perf.minFps = minSample;
          }
        }
      }
      perf.lastTime = now;

      const shouldUpdateUi = now - perf.lastUiUpdate >= 500;
      const clampedDeltaMs = Math.min(frameDeltaMs, 50);

      if (sceneRefs.current.currentMeshGroup && autoRotateRef.current) {
        sceneRefs.current.currentMeshGroup.rotation.y += 0.005 * (clampedDeltaMs / 16.6667);
      }

      if (autoExplodeRef.current && explodeAnimRef.current) {
        const anim = explodeAnimRef.current;
        const progress = Math.min(1, (now - anim.startMs) / Math.max(anim.durationMs, 100));
        const eased = easeInOutCubic(progress);
        const factor = anim.startT + (anim.endT - anim.startT) * eased;
        explodeFactorRef.current = factor;
        applyExplosionRef.current(factor, { syncSepUi: false });
        if (now - lastExplodeUiUpdate >= 60 || progress >= 1) {
          lastExplodeUiUpdate = now;
          setExplodeFactor(factor);
          setPieceSeparationMeters(new Map(latestSeparationMapRef.current));
        }
        if (progress >= 1) {
          explodeAnimRef.current = null;
          autoExplodeRef.current = false;
          setAutoExplode(false);
          if (factor <= 0.005) {
            explodeFactorRef.current = 0;
            setExplodeFactor(0);
          }
        }
      }

      if (cameraTweenRef.current) {
        const tween = cameraTweenRef.current;
        const tNorm = Math.min(1, (now - tween.startMs) / tween.durationMs);
        const eased =
          tween.easing === 'easeInOutCubic'
            ? easeInOutCubic(tNorm)
            : 1 - Math.pow(1 - tNorm, 3);
        camera.position.lerpVectors(tween.startCam, tween.endCam, eased);
        controls.target.lerpVectors(tween.startTarget, tween.endTarget, eased);
        if (tNorm >= 1) {
          cameraTweenRef.current = null;
        }
      }

      controls.update();
      syncMeasureProjectionsRef.current();
      renderer.render(scene, camera);

      const renderCalls = renderer.info.render.calls;
      const renderTris = renderer.info.render.triangles;
      renderInfoRef.current.calls = renderCalls;
      renderInfoRef.current.triangles = renderTris;

      if (shouldUpdateUi && perf.deltas.length > 0) {
        perf.lastUiUpdate = now;
        setPerfStats({ fps: perf.fps, frameTimeMs: perf.frameTimeMs });
        if (hasRequestedModelRef.current && !isLoadingModelRef.current) {
          reportFpsSampleRef.current(perf.fps, now);
        }
        if (IS_DEBUG_MODE) {
          emitMainDebug();
        }
      }

      // Keep renderer.info strictly for internal debug perf overlay; NEVER add comparison props, gizmos, or grids to asset Audit stats.
      if (renderInfoRef.current.needsSync) {
        renderInfoRef.current.needsSync = false;
        renderInfoRef.current.committedCalls = renderCalls;
        renderInfoRef.current.committedTriangles = renderTris;
      }

      animId = 0;
      if (canAnimate()) {
        animId = requestAnimationFrame(animate);
      }
    };

    const syncLoopState = () => {
      if (!canAnimate()) {
        stopLoop();
      } else if (animId === 0) {
        perfMonitorRef.current.lastTime = performance.now();
        animId = requestAnimationFrame(animate);
      }
    };

    const applyViewportResize = (forceRender = false) => {
      if (isDisposed || !renderer) return;
      const rect = container.getBoundingClientRect();
      const nextWidth = Math.round(container.clientWidth || rect.width);
      const nextHeight = Math.round(container.clientHeight || rect.height);
      if (nextWidth <= 0 || nextHeight <= 0) return;

      const targetPr = Math.min(
        window.devicePixelRatio || 1,
        qualityProfileRef.current.maxPixelRatio
      );
      if (
        !forceRender &&
        nextWidth === lastObservedWidth &&
        nextHeight === lastObservedHeight &&
        targetPr === lastObservedPr
      ) {
        return;
      }

      lastObservedWidth = nextWidth;
      lastObservedHeight = nextHeight;
      lastObservedPr = targetPr;

      if (renderer.getPixelRatio() !== targetPr) {
        renderer.setPixelRatio(targetPr);
      }
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      syncMeasureProjectionsRef.current();
      if (canAnimate()) {
        renderer.render(scene, camera);
      }
      emitMainDebug();
    };

    // Listeners WebGL Context Lost / Restored (no duplican la recuperación interna de Three.js)
    const onContextLost = (event: Event) => {
      event.preventDefault();
      isMainContextLost = true;
      mainContextLostCount += 1;
      console.warn('WebGL context lost in IguanaInspectionBay');
      syncLoopState();
      setIsContextRecovering(true);
      setIsContextSlowRecovery(false);
      if (contextRecoveryTimerRef.current !== null) {
        window.clearTimeout(contextRecoveryTimerRef.current);
      }
      contextRecoveryTimerRef.current = window.setTimeout(() => {
        contextRecoveryTimerRef.current = null;
        if (!isDisposed && isMainContextLost) {
          setIsContextSlowRecovery(true);
        }
      }, 8000);
      reportWebglContextLossRef.current();
      emitMainDebug();
    };

    const onContextRestored = () => {
      if (contextRecoveryTimerRef.current !== null) {
        window.clearTimeout(contextRecoveryTimerRef.current);
        contextRecoveryTimerRef.current = null;
      }
      isMainContextLost = false;
      mainContextRestoredCount += 1;
      setIsContextRecovering(false);
      setIsContextSlowRecovery(false);
      setWebglError(false);

      // Re-hornear solo el entorno PMREM (offscreen FBO perdido) y validar si el modelo activo necesita recarga
      bakeRoomEnvironment();
      applyViewportResize(true);
      if (needsModelReloadAfterRestore()) {
        hydrateActiveModelFromCache();
      }
      emitMainDebug();
      syncLoopState();
    };

    const detachRenderer = () => {
      activePointers.clear();
      gestureHadMultiTouch = false;
      measureDownPos = null;
      if (humanTransformControls) {
        const helper = humanTransformControls.getHelper();
        scene.remove(helper);
        humanTransformControls.detach();
        humanTransformControls.dispose();
        humanTransformControls = null;
        sceneRefs.current.humanTransformControls = null;
        isHumanGizmoDragging = false;
      }
      if (controls) {
        controls.dispose();
        controls = null;
        sceneRefs.current.controls = null;
      }
      sceneRefs.current.envTarget?.dispose();
      sceneRefs.current.envTarget = null;
      scene.environment = null;
      sceneRefs.current.pmremGenerator?.dispose();
      sceneRefs.current.pmremGenerator = null;

      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }

      if (renderer) {
        const domEl = renderer.domElement;
        domEl.removeEventListener('pointerdown', onCanvasPointerDown);
        domEl.removeEventListener('pointermove', onCanvasPointerMove);
        domEl.removeEventListener('pointerup', onCanvasPointerUp);
        domEl.removeEventListener('pointercancel', onCanvasPointerCancel);
        domEl.removeEventListener('webglcontextlost', onContextLost);
        domEl.removeEventListener('webglcontextrestored', onContextRestored);
        try {
          renderer.dispose();
        } catch (e) {
          console.warn('Renderer cleanup warning:', e);
        }
        if (container.contains(domEl)) {
          container.removeChild(domEl);
        }
        renderer = null;
        sceneRefs.current.renderer = null;
        sceneRefs.current.rendererContextKey = null;
      }
    };

    const attachRenderer = (
      profile: QualityProfileConfig,
      preservedPose?: { pos: THREE.Vector3; target: THREE.Vector3; maxDistance: number }
    ): boolean => {
      let nextRenderer: THREE.WebGLRenderer;
      try {
        nextRenderer = new THREE.WebGLRenderer({
          antialias: profile.antialias,
          powerPreference: profile.powerPreference
        });
        setWebglError(false);
      } catch (err) {
        console.warn('WebGL context creation failed in IguanaInspectionBay:', err);
        setWebglError(true);
        return false;
      }

      renderer = nextRenderer;
      isMainContextLost = false;
      const contextKey = `${profile.antialias ? 'aa1' : 'aa0'}-${profile.powerPreference}`;
      sceneRefs.current.renderer = nextRenderer;
      sceneRefs.current.rendererContextKey = contextKey;

      const curWidth = Math.round(container.clientWidth || width);
      const curHeight = Math.round(container.clientHeight || height);
      const targetPr = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
      nextRenderer.setPixelRatio(targetPr);
      if (curWidth > 0 && curHeight > 0) {
        nextRenderer.setSize(curWidth, curHeight, false);
        camera.aspect = curWidth / curHeight;
        camera.updateProjectionMatrix();
        lastObservedWidth = curWidth;
        lastObservedHeight = curHeight;
      }
      lastObservedPr = targetPr;

      nextRenderer.domElement.style.width = '100%';
      nextRenderer.domElement.style.height = '100%';
      nextRenderer.domElement.style.display = 'block';
      nextRenderer.domElement.style.touchAction = 'none';
      nextRenderer.domElement.style.overscrollBehavior = 'none';
      nextRenderer.outputColorSpace = THREE.SRGBColorSpace;
      nextRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      nextRenderer.toneMappingExposure = exposureRef.current;
      nextRenderer.shadowMap.enabled = profile.shadowsEnabled;
      nextRenderer.shadowMap.type = THREE.PCFShadowMap;
      container.appendChild(nextRenderer.domElement);

      keyLight.castShadow = profile.shadowsEnabled;
      if (
        keyLight.shadow.mapSize.x !== profile.shadowMapSize ||
        keyLight.shadow.mapSize.y !== profile.shadowMapSize
      ) {
        keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      }
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }

      const nextControls = new OrbitControls(camera, nextRenderer.domElement);
      nextControls.enableDamping = true;
      nextControls.dampingFactor = 0.05;
      nextControls.maxDistance = preservedPose ? preservedPose.maxDistance : 20;
      nextControls.minDistance = 1.2;
      nextControls.maxPolarAngle = Math.PI / 2 - 0.05;
      nextControls.addEventListener('start', () => {
        cameraTweenRef.current = null;
      });
      controls = nextControls;
      sceneRefs.current.controls = nextControls;

      // Dedicated TransformControls pivot gizmo attached exclusively to the 1.75 m human comparison figure
      const nextGizmo = new TransformControls(camera, nextRenderer.domElement);
      nextGizmo.setMode(humanTransformModeRef.current);
      nextGizmo.setSpace('local');
      nextGizmo.setSize(0.85);
      const gizmoHelper = nextGizmo.getHelper();
      gizmoHelper.userData.isScaleReference = true;
      gizmoHelper.traverse((node) => {
        node.userData.isScaleReference = true;
      });
      const gizmoActive =
        showHumanComparisonRef.current &&
        isHumanGizmoVisibleRef.current &&
        !isMeasureModeRef.current;
      // attach() sets _root.visible = true internally in Three.js, so apply enabled/visible AFTER attach().
      nextGizmo.attach(humanComparison);
      nextGizmo.enabled = gizmoActive;
      gizmoHelper.visible = gizmoActive;
      scene.add(gizmoHelper);

      nextGizmo.addEventListener('dragging-changed', (event) => {
        const dragging = Boolean(event.value);
        isHumanGizmoDragging = dragging;
        nextControls.enabled = !dragging;
        if (dragging) {
          cameraTweenRef.current = null;
          lastCleanTap = null;
          measureDownPos = null;
        }
      });
      nextGizmo.addEventListener('objectChange', () => {
        const nextY = humanComparison.position.y;
        const clampedY = Math.abs(nextY) < 0.004 ? 0 : nextY;
        if (Math.abs(clampedY - humanElevationRef.current) >= 0.005) {
          humanElevationRef.current = clampedY;
          setHumanElevationMeters(clampedY);
        }
      });
      humanTransformControls = nextGizmo;
      sceneRefs.current.humanTransformControls = nextGizmo;

      if (preservedPose) {
        camera.position.copy(preservedPose.pos);
        nextControls.target.copy(preservedPose.target);
        nextControls.update();
      } else {
        const initialPose = computeFramedCameraPoseRef.current(null, camera, nextControls);
        camera.position.copy(initialPose.position);
        nextControls.target.copy(initialPose.target);
        nextControls.update();
      }

      bakeRoomEnvironment();

      if (sceneRefs.current.currentMeshGroup) {
        const group = sceneRefs.current.currentMeshGroup;
        group.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            node.castShadow = profile.shadowsEnabled;
            node.receiveShadow = profile.shadowsEnabled;
          }
        });
        applyMaterialQualityLod(
          group,
          Math.min(profile.maxAnisotropy, nextRenderer.capabilities.getMaxAnisotropy()),
          profile.useLowMaterialLod,
          materialQualityBackupsRef.current,
          textureQualityBackupsRef.current,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      }

      nextRenderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
      nextRenderer.domElement.addEventListener('pointermove', onCanvasPointerMove);
      nextRenderer.domElement.addEventListener('pointerup', onCanvasPointerUp);
      nextRenderer.domElement.addEventListener('pointercancel', onCanvasPointerCancel);
      nextRenderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
      nextRenderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

      syncMeasureProjectionsRef.current();
      if (curWidth > 0 && curHeight > 0) {
        nextRenderer.render(scene, camera);
      }
      emitMainDebug();
      return true;
    };

    const swapRenderer = (nextProfile: QualityProfileConfig) => {
      if (isDisposed) return;
      const nextKey = `${nextProfile.antialias ? 'aa1' : 'aa0'}-${nextProfile.powerPreference}`;
      if (nextKey === sceneRefs.current.rendererContextKey && renderer) {
        return;
      }
      const preservedPose = controls
        ? {
            pos: camera.position.clone(),
            target: controls.target.clone(),
            maxDistance: controls.maxDistance
          }
        : undefined;
      stopLoop();
      detachRenderer();
      // Scene, loaded model, restMatricesRef, and measurementsGroup remain untouched!
      attachRenderer(nextProfile, preservedPose);
      syncLoopState();
    };
    sceneRefs.current.swapRenderer = swapRenderer;

    if (!attachRenderer(initialQuality)) {
      sceneRefs.current.swapRenderer = null;
      sceneRefs.current.emitMainDebug = null;
      return () => {
        isDisposed = true;
        measureAssets.markerGeo.dispose();
        measureAssets.pendingMarkerGeo.dispose();
        measureAssets.markerMat.dispose();
        measureAssets.lineMat.dispose();
        sceneRefs.current.measureAssets = null;
        disposeFloorGridGroup(floorGridGroup);
        contactShadowMesh.geometry.dispose();
        (contactShadowMesh.material as THREE.Material).dispose();
        disposeComparisonProp(humanComparison);
        disposeComparisonProp(skyscraperComparison);
        sceneRefs.current.floorGridGroup = null;
        sceneRefs.current.contactShadowMesh = null;
        sceneRefs.current.humanComparison = null;
        sceneRefs.current.skyscraperComparison = null;
        sceneRefs.current.scene = null;
        sceneRefs.current.camera = null;
        sceneRefs.current.keyLight = null;
        sceneRefs.current.guideLinesGroup = null;
        sceneRefs.current.measureGroup = null;
      };
    }

    if (IS_DEBUG_MODE) {
      registerResetMinFpsHandler(() => {
        perfMonitorRef.current.recentFpsSamples = [];
        perfMonitorRef.current.minFps =
          perfMonitorRef.current.deltas.length > 0 ? perfMonitorRef.current.fps : null;
        emitMainDebug();
      });
    }

    if (hasRequestedModelRef.current) {
      hydrateActiveModelFromCache();
    } else if (!didAutoInitModelRef.current) {
      didAutoInitModelRef.current = true;
      const initMeta = BLENDER_MODELS_REGISTRY[activeModelIdRef.current];
      if (!isCoarsePointerRef.current || (initMeta && initMeta.fileSizeBytes <= HEAVY_MODEL_THRESHOLD_BYTES)) {
        void requestBuiltinModelLoadRef.current(activeModelIdRef.current, isWireframeRef.current);
      }
    }

    // Redimensionamiento responsivo unificado: ResizeObserver + visualViewport/orientationchange con debounce corto y alineación rAF
    let resizeDebounceId = 0;
    let resizeRafId = 0;

    const scheduleDebouncedResize = (immediate = false) => {
      window.clearTimeout(resizeDebounceId);
      resizeDebounceId = 0;
      if (immediate) {
        cancelAnimationFrame(resizeRafId);
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = 0;
          applyViewportResize(true);
        });
        return;
      }
      resizeDebounceId = window.setTimeout(() => {
        resizeDebounceId = 0;
        cancelAnimationFrame(resizeRafId);
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = 0;
          applyViewportResize(false);
        });
      }, 80);
    };

    const handleWindowResizeEvent = () => {
      scheduleDebouncedResize(false);
    };

    sceneRefs.current.syncLayoutResize = scheduleDebouncedResize;

    const handleVisibilityChange = () => {
      isDocumentHidden = typeof document !== 'undefined' ? document.hidden : false;
      syncLoopState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Pausar renderizado cuando el visor sale de pantalla y reanudar al volver
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isIntersectionVisible = entry.isIntersecting;
        syncLoopState();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      scheduleDebouncedResize(false);
    });
    resizeObserver.observe(container);
    window.addEventListener('orientationchange', handleWindowResizeEvent);
    window.visualViewport?.addEventListener('resize', handleWindowResizeEvent);
    window.visualViewport?.addEventListener('scroll', handleWindowResizeEvent);

    syncLoopState();

    return () => {
      isDisposed = true;
      window.clearTimeout(resizeDebounceId);
      cancelAnimationFrame(resizeRafId);
      if (contextRecoveryTimerRef.current !== null) {
        window.clearTimeout(contextRecoveryTimerRef.current);
        contextRecoveryTimerRef.current = null;
      }
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('orientationchange', handleWindowResizeEvent);
      window.visualViewport?.removeEventListener('resize', handleWindowResizeEvent);
      window.visualViewport?.removeEventListener('scroll', handleWindowResizeEvent);
      if (IS_DEBUG_MODE) {
        registerResetMinFpsHandler(null);
      }

      detachRenderer();
      disposeFloorGridGroup(floorGridGroup);
      contactShadowMesh.geometry.dispose();
      (contactShadowMesh.material as THREE.Material).dispose();
      disposeComparisonProp(humanComparison);
      disposeComparisonProp(skyscraperComparison);

      if (sceneRefs.current.guideLinesGroup) {
        disposeGroup(sceneRefs.current.guideLinesGroup);
      }
      for (const item of measureRenderItemsRef.current.values()) {
        item.line.geometry.dispose();
        measureGroup.remove(item.line, item.markerA, item.markerB);
      }
      measureRenderItemsRef.current.clear();
      if (pendingRenderItemRef.current) {
        measureGroup.remove(pendingRenderItemRef.current.marker);
        pendingRenderItemRef.current = null;
      }
      measureAssets.markerGeo.dispose();
      measureAssets.pendingMarkerGeo.dispose();
      measureAssets.markerMat.dispose();
      measureAssets.lineMat.dispose();
      sceneRefs.current.measureAssets = null;

      clearHighlightClonesRef.current();
      partMeshMapRef.current.clear();
      partMeshGroupMapRef.current.clear();

      if (sceneRefs.current.currentMeshGroup) {
        disposeGroup(
          sceneRefs.current.currentMeshGroup,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      } else {
        for (const mat of uploadedModelRef.current.originalMaterialsMap.values()) {
          disposeMaterialTree(mat);
        }
      }
      uploadedModelRef.current.originalMaterialsMap.clear();
      uploadedModelRef.current.object = null;
      restMatricesRef.current.clear();

      sceneRefs.current.floorGridGroup = null;
      sceneRefs.current.contactShadowMesh = null;
      sceneRefs.current.humanComparison = null;
      sceneRefs.current.humanTransformControls = null;
      sceneRefs.current.skyscraperComparison = null;
      sceneRefs.current.scene = null;
      sceneRefs.current.camera = null;
      sceneRefs.current.keyLight = null;
      sceneRefs.current.guideLinesGroup = null;
      sceneRefs.current.measureGroup = null;
      sceneRefs.current.swapRenderer = null;
      sceneRefs.current.emitMainDebug = null;
      sceneRefs.current.syncLayoutResize = null;
    };
  }, []);

  // Aplicar perfil de calidad por mutación directa; solo se recrea el WebGLRenderer si cambia antialias o powerPreference
  useEffect(() => {
    const container = mountRef.current;
    const keyLight = sceneRefs.current.keyLight;
    if (!container) return;

    const nextContextKey = `${qualityProfile.antialias ? 'aa1' : 'aa0'}-${qualityProfile.powerPreference}`;
    if (
      sceneRefs.current.rendererContextKey &&
      sceneRefs.current.rendererContextKey !== nextContextKey
    ) {
      sceneRefs.current.swapRenderer?.(qualityProfile);
    }

    const renderer = sceneRefs.current.renderer;
    if (!renderer) return;

    const targetPr = Math.min(window.devicePixelRatio || 1, qualityProfile.maxPixelRatio);
    const w = Math.round(container.clientWidth || 0);
    const h = Math.round(container.clientHeight || 0);
    if (renderer.getPixelRatio() !== targetPr) {
      renderer.setPixelRatio(targetPr);
      if (w > 0 && h > 0) {
        renderer.setSize(w, h, false);
      }
    }

    renderer.shadowMap.enabled = qualityProfile.shadowsEnabled;
    if (keyLight) {
      keyLight.castShadow = qualityProfile.shadowsEnabled;
      if (
        keyLight.shadow.mapSize.x !== qualityProfile.shadowMapSize ||
        keyLight.shadow.mapSize.y !== qualityProfile.shadowMapSize
      ) {
        keyLight.shadow.mapSize.set(qualityProfile.shadowMapSize, qualityProfile.shadowMapSize);
        if (keyLight.shadow.map) {
          keyLight.shadow.map.dispose();
          keyLight.shadow.map = null;
        }
      }
    }

    if (sceneRefs.current.contactShadowMesh) {
      sceneRefs.current.contactShadowMesh.visible =
        qualityProfile.shadowsEnabled && qualityProfile.tier !== 'LOW';
    }

    if (sceneRefs.current.currentMeshGroup) {
      const group = sceneRefs.current.currentMeshGroup;
      group.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          node.castShadow = qualityProfile.shadowsEnabled;
          node.receiveShadow = qualityProfile.shadowsEnabled;
        }
      });
      // Never touch wrapper.scale, unitScale, or user-dragged comparison prop positions on quality change.
      if (explodeFactorRef.current <= 0.01) {
        const grounded = groundModel(group, 1);
        groundedOffsetRef.current.copy(grounded.offset);
        cachedRestBoxRef.current = grounded.restBox;
        setStats((prev) =>
          prev.baseClearanceMeters === grounded.baseClearanceMeters
            ? prev
            : { ...prev, baseClearanceMeters: grounded.baseClearanceMeters }
        );
      } else {
        group.position.copy(groundedOffsetRef.current);
      }
      const maxCapAniso = renderer.capabilities.getMaxAnisotropy();
      applyMaterialQualityLod(
        group,
        Math.min(qualityProfile.maxAnisotropy, maxCapAniso),
        qualityProfile.useLowMaterialLod,
        materialQualityBackupsRef.current,
        textureQualityBackupsRef.current,
        uploadedModelRef.current.originalMaterialsMap.values()
      );
    }

    // Preserve active exploded state, animation, focus, and visibility on quality switch.
    // Re-apply only so CAD guide lines hide cleanly on LOW quality and restore on higher tiers.
    if (explodedAssemblyRef.current && !explodedAssemblyRef.current.isDisabled && explodeFactorRef.current > 0.01) {
      applyExplosionRef.current(explodeFactorRef.current, { syncSepUi: false });
    }

    syncMeasureProjectionsRef.current();
    sceneRefs.current.emitMainDebug?.();
  }, [qualityProfile, qualityMode, qualityTier]);

  // Actualizar rótulo de la grilla y etiquetas de los objetos de comparación al cambiar idioma o sistema de unidades
  useEffect(() => {
    const floorGroup = sceneRefs.current.floorGridGroup;
    if (floorGroup) {
      disposeFloorGridGroup(floorGroup);
      floorGroup.add(buildAdaptiveFloorGrid(lastGridSpecRef.current, 1, language, unitSystem));
    }
    updateComparisonLabel(sceneRefs.current.humanComparison, 'human', unitSystem);
    updateComparisonLabel(sceneRefs.current.skyscraperComparison, 'skyscraper', unitSystem);
  }, [language, unitSystem]);

  // Sincronizar visibilidad de los objetos de comparación visual (Persona 1.75 m / Rascacielos 150 m) y del pivote 3D humano
  useEffect(() => {
    showHumanComparisonRef.current = showHumanComparison;
    showSkyscraperComparisonRef.current = showSkyscraperComparison;
    humanTransformModeRef.current = humanTransformMode;
    isHumanGizmoVisibleRef.current = isHumanGizmoVisible;

    const human = sceneRefs.current.humanComparison;
    const skyscraper = sceneRefs.current.skyscraperComparison;
    if (human) human.visible = showHumanComparison;
    if (skyscraper) skyscraper.visible = showSkyscraperComparison;

    const gizmo = sceneRefs.current.humanTransformControls;
    if (gizmo) {
      gizmo.setMode(humanTransformMode);
      const active = showHumanComparison && isHumanGizmoVisible && !isMeasureMode;
      gizmo.enabled = active;
      gizmo.getHelper().visible = active;
    }

    const camera = sceneRefs.current.camera;
    const controls = sceneRefs.current.controls;
    if (showSkyscraperComparison && camera && controls) {
      if (camera.far < 1200) {
        camera.far = 1200;
        camera.updateProjectionMatrix();
      }
      if (controls.maxDistance < 600) {
        controls.maxDistance = 600;
      }
    }
  }, [
    showHumanComparison,
    showSkyscraperComparison,
    humanTransformMode,
    isHumanGizmoVisible,
    isMeasureMode
  ]);

  // Sincronizar layout tras cambios de expandido/teatro/telemetría/menús con actualización inmediata en rAF
  useEffect(() => {
    sceneRefs.current.syncLayoutResize?.(true);
  }, [isViewerExpandedState, isTheaterMode, isTelemetryOpen, isStudioChromeHidden]);

  // Mantener refs sincronizadas con el estado reactivo
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    isMeasureModeRef.current = isMeasureMode;
  }, [isMeasureMode]);

  useEffect(() => {
    showGuideLinesRef.current = showGuideLines;
    applyExplosion(explodeFactorRef.current);
  }, [showGuideLines, applyExplosion]);

  // Zero-scroll 3D studio: mantener touch-action: none directo para órbita táctil sin fricción
  useEffect(() => {
    const container = mountRef.current;
    const domEl = sceneRefs.current.renderer?.domElement;

    if (container) {
      container.style.touchAction = 'none';
      container.style.overscrollBehavior = 'none';
    }
    if (domEl) {
      domEl.style.touchAction = 'none';
      domEl.style.overscrollBehavior = 'none';
    }

    if (typeof document === 'undefined') return;

    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, []);

  // En táctil (NORMAL / TEATRO): evita zoom de página en Safari al pellizcar con 2 dedos
  useEffect(() => {
    if (!isCoarsePointer || isViewerExpandedState) return;
    const container = mountRef.current;
    if (!container) return;

    const preventSafariGesture = (event: Event) => {
      if (typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
    };

    const handleTwoFingerTouchMove = (event: TouchEvent) => {
      if (event.touches.length >= 2 && event.cancelable) {
        event.preventDefault();
      }
    };

    container.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    container.addEventListener('gesturechange', preventSafariGesture, { passive: false });
    container.addEventListener('gestureend', preventSafariGesture, { passive: false });
    container.addEventListener('touchmove', handleTwoFingerTouchMove, { passive: false });

    return () => {
      container.removeEventListener('gesturestart', preventSafariGesture);
      container.removeEventListener('gesturechange', preventSafariGesture);
      container.removeEventListener('gestureend', preventSafariGesture);
      container.removeEventListener('touchmove', handleTwoFingerTouchMove);
    };
  }, [isCoarsePointer, isViewerExpandedState]);

  // Cancelar medición pendiente, salir de modo MEDIR o cerrar paneles abiertos con Esc antes de salir de expandido
  useEffect(() => {
    const handleMeasureEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)) return;
      if (document.querySelector('[data-viewer-toolbar-menu-open="true"]')) return;

      if (isExpandedQualityOpen) {
        e.stopPropagation();
        setIsExpandedQualityOpen(false);
        return;
      }
      if (isMorePanelOpen) {
        e.stopPropagation();
        setIsMorePanelOpen(false);
        return;
      }
      if (isTelemetryOpen && isViewerExpandedRef.current) {
        e.stopPropagation();
        setIsTelemetryOpen(false);
        return;
      }

      if (pendingPointRef.current) {
        e.stopPropagation();
        pendingPointRef.current = null;
        setPendingMeasurePoint(null);
        soundEngine.playClickSound();
      } else if (isMeasureModeRef.current) {
        e.stopPropagation();
        isMeasureModeRef.current = false;
        setIsMeasureMode(false);
        soundEngine.playClickSound();
      } else if (focusedPieceIdRef.current) {
        e.stopPropagation();
        handleOverviewExplodedCameraRef.current();
        soundEngine.playClickSound();
      }
    };
    window.addEventListener('keydown', handleMeasureEsc, true);
    return () => window.removeEventListener('keydown', handleMeasureEsc, true);
  }, [isExpandedQualityOpen, isMorePanelOpen, isTelemetryOpen]);

  // Reconciliar marcadores 3D y líneas de medición en su sitio (sin recrear ni disponer todo el grupo)
  useEffect(() => {
    const measureGroup = sceneRefs.current.measureGroup;
    const assets = sceneRefs.current.measureAssets;
    if (!measureGroup || !assets) return;

    const itemMap = measureRenderItemsRef.current;
    const activeIds = new Set(visibleMeasurements.map((m) => m.id));

    // Eliminar únicamente mediciones que ya no están activas
    for (const [id, entry] of itemMap.entries()) {
      if (!activeIds.has(id)) {
        measureGroup.remove(entry.line, entry.markerA, entry.markerB);
        entry.line.geometry.dispose();
        itemMap.delete(id);
      }
    }

    // Agregar únicamente mediciones nuevas reutilizando geometrías y materiales compartidos
    for (const item of visibleMeasurements) {
      const existing = itemMap.get(item.id);
      if (existing) {
        existing.a = item.a;
        existing.b = item.b;
        continue;
      }

      const markerA = new THREE.Mesh(assets.markerGeo, assets.markerMat);
      const markerB = new THREE.Mesh(assets.markerGeo, assets.markerMat);
      markerA.renderOrder = 999;
      markerB.renderOrder = 999;

      const positions = new Float32Array(6);
      const lineGeo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3);
      lineGeo.setAttribute('position', posAttr);
      const line = new THREE.Line(lineGeo, assets.lineMat);
      line.renderOrder = 998;
      line.frustumCulled = false;

      measureGroup.add(line, markerA, markerB);
      itemMap.set(item.id, {
        id: item.id,
        a: item.a,
        b: item.b,
        markerA,
        markerB,
        line,
        posAttr
      });
    }

    // Actualizar marcador pendiente P1 en su sitio
    if (pendingMeasurePoint) {
      if (pendingRenderItemRef.current) {
        pendingRenderItemRef.current.anchor = pendingMeasurePoint;
      } else {
        const marker = new THREE.Mesh(assets.pendingMarkerGeo, assets.markerMat);
        marker.renderOrder = 999;
        measureGroup.add(marker);
        pendingRenderItemRef.current = { anchor: pendingMeasurePoint, marker };
      }
    } else if (pendingRenderItemRef.current) {
      measureGroup.remove(pendingRenderItemRef.current.marker);
      pendingRenderItemRef.current = null;
    }

    syncMeasureProjections();
  }, [visibleMeasurements, pendingMeasurePoint, syncMeasureProjections]);

  // Manejadores para la Vista Explosionada Profunda
  const startExplodeAnimation = useCallback((targetT: number, speedOverride?: ExplodeSpeed) => {
    const startT = explodeFactorRef.current;
    const spd = speedOverride ?? explodeSpeedRef.current;
    const deltaRatio = Math.max(0.25, Math.abs(targetT - startT) / EXPLODE_DEFAULT_TARGET_T);
    const durationMs = Math.max(300, (EXPLODE_ANIM_BASE_MS * deltaRatio) / spd);

    explodeAnimRef.current = {
      startT,
      endT: Math.max(0, Math.min(EXPLODE_MAX_T, targetT)),
      startMs: performance.now(),
      durationMs
    };
    autoExplodeRef.current = true;
    setAutoExplode(true);
  }, []);

  const handleExplodeSliderChange = (newFactor: number) => {
    explodeAnimRef.current = null;
    setAutoExplode(false);
    autoExplodeRef.current = false;
    const clamped = Math.max(0, Math.min(EXPLODE_MAX_T, newFactor));
    setExplodeFactor(clamped);
    explodeFactorRef.current = clamped;
    if (clamped > 0.01 && !isExplodedView) {
      setIsExplodedView(true);
    }
    applyExplosion(clamped);
  };

  const handleOverviewExplodedCamera = useCallback(() => {
    focusedPieceIdRef.current = null;
    setFocusedPieceId(null);
    syncHighlightMaterials();

    const assembly = explodedAssemblyRef.current;
    if (assembly && explodeFactorRef.current > 0.01 && latestExplodedBoxRef.current) {
      frameBoxSmooth(latestExplodedBoxRef.current, 1.24, 750, null);
    } else if (cachedRestBoxRef.current) {
      frameBoxSmooth(cachedRestBoxRef.current, 1.18, 750, null);
    }
  }, [syncHighlightMaterials, frameBoxSmooth]);

  const handleFocusExplodedPiece = useCallback(
    (pieceId: string) => {
      const assembly = explodedAssemblyRef.current;
      if (!assembly || assembly.isDisabled) return;
      const piece = assembly.pieces.find((p) => p.id === pieceId);
      if (!piece) return;

      soundEngine.playClickSound();
      // If hidden, automatically reveal so the user can inspect it
      if (hiddenPieceIdsRef.current.has(pieceId)) {
        const nextHidden = new Set(hiddenPieceIdsRef.current);
        nextHidden.delete(pieceId);
        hiddenPieceIdsRef.current = nextHidden;
        setHiddenPieceIds(nextHidden);
        piece.members.forEach((m) => {
          m.visible = true;
        });
      }

      focusedPieceIdRef.current = pieceId;
      setFocusedPieceId(pieceId);
      syncHighlightMaterials();

      // Compute CURRENT world Box3 of the piece (exploded or assembled)
      const currentBox = new THREE.Box3();
      for (const m of piece.members) {
        m.updateMatrixWorld(true);
        currentBox.expandByObject(m);
      }
      if (currentBox.isEmpty()) {
        currentBox.copy(piece.restWorldBox);
      }

      const sphere = currentBox.getBoundingSphere(new THREE.Sphere());
      const focusMinDist = Math.max(sphere.radius * 0.8, 0.03);
      frameBoxSmooth(currentBox, 1.5, 800, focusMinDist);
    },
    [syncHighlightMaterials, frameBoxSmooth]
  );

  const handleStepExplodedFocus = useCallback(
    (dir: -1 | 1) => {
      const assembly = explodedAssemblyRef.current;
      if (!assembly || assembly.pieces.length === 0) return;
      const curIdx = focusedPieceIdRef.current
        ? assembly.pieces.findIndex((p) => p.id === focusedPieceIdRef.current)
        : -1;
      const nextIdx =
        curIdx < 0
          ? dir === 1
            ? 0
            : assembly.pieces.length - 1
          : (curIdx + dir + assembly.pieces.length) % assembly.pieces.length;
      handleFocusExplodedPiece(assembly.pieces[nextIdx].id);
    },
    [handleFocusExplodedPiece]
  );

  const handleTogglePieceVisibility = useCallback(
    (pieceId: string) => {
      const assembly = explodedAssemblyRef.current;
      if (!assembly) return;
      const piece = assembly.pieces.find((p) => p.id === pieceId);
      if (!piece) return;

      soundEngine.playClickSound();
      const next = new Set(hiddenPieceIdsRef.current);
      const willHide = !next.has(pieceId);
      if (willHide) next.add(pieceId);
      else next.delete(pieceId);
      hiddenPieceIdsRef.current = next;
      setHiddenPieceIds(next);

      piece.members.forEach((m) => {
        m.visible = !willHide;
      });
      if (willHide && focusedPieceIdRef.current === pieceId) {
        handleOverviewExplodedCamera();
      } else {
        applyExplosion(explodeFactorRef.current, { syncSepUi: false });
      }
    },
    [applyExplosion, handleOverviewExplodedCamera]
  );

  const handleExplodeModeChange = useCallback(
    (nextMode: ExplodeMode) => {
      soundEngine.playClickSound();
      explodeModeRef.current = nextMode;
      setExplodeMode(nextMode);
      const applied = applyExplosion(explodeFactorRef.current, { mode: nextMode });
      if (applied && explodeFactorRef.current > 0.05 && !focusedPieceIdRef.current) {
        frameBoxSmooth(applied.explodedBox, 1.24, 650, null);
      }
    },
    [applyExplosion, frameBoxSmooth]
  );

  const handleExplodeAxialAxisChange = useCallback(
    (nextAxis: AxialAxis) => {
      soundEngine.playClickSound();
      explodeAxialAxisRef.current = nextAxis;
      setExplodeAxialAxis(nextAxis);
      const applied = applyExplosion(explodeFactorRef.current, { axialAxis: nextAxis });
      if (applied && explodeFactorRef.current > 0.05 && !focusedPieceIdRef.current) {
        frameBoxSmooth(applied.explodedBox, 1.24, 650, null);
      }
    },
    [applyExplosion, frameBoxSmooth]
  );

  const handleToggleKeepAboveFloor = useCallback(() => {
    soundEngine.playClickSound();
    const next = !keepAboveFloorRef.current;
    keepAboveFloorRef.current = next;
    setKeepAboveFloor(next);
    const applied = applyExplosion(explodeFactorRef.current, { keepAboveFloor: next });
    if (applied && explodeFactorRef.current > 0.05 && !focusedPieceIdRef.current) {
      frameBoxSmooth(applied.explodedBox, 1.24, 650, null);
    }
  }, [applyExplosion, frameBoxSmooth]);

  const handleAssembleExploded = useCallback(() => {
    soundEngine.playClickSound();
    focusedPieceIdRef.current = null;
    setFocusedPieceId(null);
    syncHighlightMaterials();
    startExplodeAnimation(0);
    if (cachedRestBoxRef.current) {
      frameBoxSmooth(cachedRestBoxRef.current, 1.18, 900, null);
    }
  }, [syncHighlightMaterials, startExplodeAnimation, frameBoxSmooth]);

  const handleToggleExplodedView = () => {
    const assembly = explodedAssemblyRef.current;
    if (!assembly || assembly.isDisabled || activeExplodedCount < 2) return;

    const next = !isExplodedView;
    setIsExplodedView(next);
    soundEngine.playPillarSwitchSound();

    if (next) {
      setIsExplodedPanelCollapsed(false);
      const targetT = EXPLODE_DEFAULT_TARGET_T;
      // Preview target bounds to smoothly reframe camera while exploding
      const targetComputed = computeExplosionOffsets(assembly, {
        mode: explodeModeRef.current,
        axialAxis: explodeAxialAxisRef.current,
        t: targetT,
        keepAboveFloor: keepAboveFloorRef.current
      });
      startExplodeAnimation(targetT);
      frameBoxSmooth(targetComputed.explodedBox, 1.26, 950, null);
    } else {
      explodeAnimRef.current = null;
      setAutoExplode(false);
      autoExplodeRef.current = false;
      focusedPieceIdRef.current = null;
      setFocusedPieceId(null);
      // Reveal any hidden pieces upon exiting exploded view
      if (hiddenPieceIdsRef.current.size > 0) {
        assembly.pieces.forEach((p) => p.members.forEach((m) => (m.visible = true)));
        hiddenPieceIdsRef.current = new Set();
        setHiddenPieceIds(new Set());
      }
      setExplodeFactor(0);
      explodeFactorRef.current = 0;
      applyExplosion(0);
      syncHighlightMaterials();
      if (cachedRestBoxRef.current) {
        frameBoxSmooth(cachedRestBoxRef.current, 1.18, 750, null);
      }
    }
  };

  const handleToggleAutoExplode = () => {
    soundEngine.playClickSound();
    if (autoExplodeRef.current) {
      explodeAnimRef.current = null;
      setAutoExplode(false);
      autoExplodeRef.current = false;
    } else {
      if (!isExplodedView) setIsExplodedView(true);
      const cur = explodeFactorRef.current;
      const targetT = cur >= EXPLODE_DEFAULT_TARGET_T - 0.05 ? 0 : EXPLODE_DEFAULT_TARGET_T;
      startExplodeAnimation(targetT);
      const assembly = explodedAssemblyRef.current;
      if (assembly && targetT > 0) {
        const preview = computeExplosionOffsets(assembly, {
          mode: explodeModeRef.current,
          axialAxis: explodeAxialAxisRef.current,
          t: targetT,
          keepAboveFloor: keepAboveFloorRef.current
        });
        if (!focusedPieceIdRef.current) {
          frameBoxSmooth(preview.explodedBox, 1.26, 950, null);
        }
      } else if (cachedRestBoxRef.current && !focusedPieceIdRef.current) {
        frameBoxSmooth(cachedRestBoxRef.current, 1.18, 900, null);
      }
    }
  };

  const handleExplodeSpeedChange = (nextSpeed: ExplodeSpeed) => {
    soundEngine.playClickSound();
    explodeSpeedRef.current = nextSpeed;
    setExplodeSpeed(nextSpeed);
  };

  handleFocusExplodedPieceRef.current = handleFocusExplodedPiece;
  handleOverviewExplodedCameraRef.current = handleOverviewExplodedCamera;

  const handleToggleApartmentDecomposed = (decomposed: boolean) => {
    setIsDecomposedStructure(decomposed);
    soundEngine.playClickSound();

    if (sceneRefs.current.scene) {
      clearHighlightClones();
      if (sceneRefs.current.currentMeshGroup) {
        sceneRefs.current.scene.remove(sceneRefs.current.currentMeshGroup);
        disposeGroup(
          sceneRefs.current.currentMeshGroup,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      }
      uploadedModelRef.current.originalMaterialsMap.clear();
      uploadedModelRef.current.object = null;

      if (decomposed) {
        latestAssetBufferRef.current = {
          buffer: null,
          fileName: 'FUSION_CORE_DECOMPOSED',
          kind: 'procedural'
        };
        validationSeqRef.current += 1;
        setValidationState({ status: 'not_applicable', report: null, errorMessage: null });
        setIsValidatorDropdownOpen(false);
        const compositeGroup = buildCompositeModel('FUSION_CORE', isWireframe);
        sceneRefs.current.scene.add(compositeGroup);
        sceneRefs.current.currentMeshGroup = compositeGroup;
        setupExplodedComponents(compositeGroup);
        setIsCustomUpload(false);
        extractInspectedParts(compositeGroup, 'FUSION_CORE', false);
        setIsExplodedView(true);
        setExplodeFactor(EXPLODE_DEFAULT_TARGET_T);
        explodeFactorRef.current = EXPLODE_DEFAULT_TARGET_T;
        applyExplosion(EXPLODE_DEFAULT_TARGET_T);
      } else {
        loadBlenderGlbModel('FUSION_CORE', isWireframe);
        setIsExplodedView(false);
        setExplodeFactor(0);
        explodeFactorRef.current = 0;
      }
    }
  };

  const handleTogglePhoneDecomposed = (decomposed: boolean) => {
    setIsDecomposedStructure(decomposed);
    soundEngine.playClickSound();

    if (sceneRefs.current.scene) {
      clearHighlightClones();
      if (sceneRefs.current.currentMeshGroup) {
        sceneRefs.current.scene.remove(sceneRefs.current.currentMeshGroup);
        disposeGroup(
          sceneRefs.current.currentMeshGroup,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      }
      uploadedModelRef.current.originalMaterialsMap.clear();
      uploadedModelRef.current.object = null;

      if (decomposed) {
        latestAssetBufferRef.current = {
          buffer: null,
          fileName: 'TERMINAL_DECOMPOSED',
          kind: 'procedural'
        };
        validationSeqRef.current += 1;
        setValidationState({ status: 'not_applicable', report: null, errorMessage: null });
        setIsValidatorDropdownOpen(false);
        const compositeGroup = buildCompositeModel('TERMINAL', isWireframe);
        sceneRefs.current.scene.add(compositeGroup);
        sceneRefs.current.currentMeshGroup = compositeGroup;
        setupExplodedComponents(compositeGroup);
        setIsCustomUpload(false);
        extractInspectedParts(compositeGroup, 'TERMINAL', false);
        setIsExplodedView(true);
        setExplodeFactor(EXPLODE_DEFAULT_TARGET_T);
        explodeFactorRef.current = EXPLODE_DEFAULT_TARGET_T;
        applyExplosion(EXPLODE_DEFAULT_TARGET_T);
      } else {
        loadBlenderGlbModel('TERMINAL', isWireframe);
      }
    }
  };

  // Solicitud controlada de descarga .glb con confirmación en móviles si pesa > 3 MB
  const requestBuiltinModelLoad = useCallback(
    async (id: BuiltinModelId, wireframeOverride?: boolean) => {
      const meta = BLENDER_MODELS_REGISTRY[id];
      if (!meta) return;

      if (NON_INSPECTABLE_MODELS.includes(id)) {
        setUploadError(
          language === 'es'
            ? `El prop "${meta.title}" está reservado para exhibición y no está disponible para inspección en el visor 3D.`
            : `The prop "${meta.title}" is reserved for exhibition and is not available in the 3D inspection viewer.`
        );
        return;
      }

      let realSizeBytes = meta.fileSizeBytes;
      if (!Number.isFinite(realSizeBytes) || realSizeBytes <= 0) {
        try {
          const headRes = await fetch(resolveModelUrl(meta.relativePath), { method: 'HEAD' });
          const len = Number(headRes.headers.get('content-length'));
          if (Number.isFinite(len) && len > 0) realSizeBytes = len;
        } catch {
          realSizeBytes = 0;
        }
      }

      if (isCoarsePointerRef.current && realSizeBytes > HEAVY_MODEL_THRESHOLD_BYTES) {
        const descTitles: Record<BuiltinModelId, string> = {
          TERMINAL: t.inspectionBay.modelDescriptions.terminal.title,
          DRONE: t.inspectionBay.modelDescriptions.drone.title,
          ARCHVIZ: t.inspectionBay.modelDescriptions.archviz.title,
          FUSION_CORE: t.inspectionBay.modelDescriptions.fusionCore.title,
          MICROWAVE: t.inspectionBay.modelDescriptions.microwave.title,
          GARITA: t.inspectionBay.modelDescriptions.garita.title,
          ATM: t.inspectionBay.modelDescriptions.atm.title,
          ROBOT: t.inspectionBay.modelDescriptions.robot.title,
          FOUNTAIN: t.inspectionBay.modelDescriptions.fountain.title
        };
        setPendingHeavyConfirm({
          modelId: id,
          title: descTitles[id] || meta.title,
          fileName: meta.fileName,
          sizeBytes: realSizeBytes
        });
        return;
      }

      setPendingHeavyConfirm(null);
      setProceduralFallbackNotice(null);
      uploadedFileRef.current = null;
      setHasRequestedModel(true);
      hasRequestedModelRef.current = true;
      loadBlenderGlbModel(id, wireframeOverride ?? isWireframeRef.current);
    },
    [language, loadBlenderGlbModel, t]
  );

  requestBuiltinModelLoadRef.current = requestBuiltinModelLoad;

  const handleConfirmHeavyModel = () => {
    if (!pendingHeavyConfirm) return;
    const { modelId } = pendingHeavyConfirm;
    soundEngine.playClickSound();
    setPendingHeavyConfirm(null);
    uploadedFileRef.current = null;
    setHasRequestedModel(true);
    hasRequestedModelRef.current = true;
    loadBlenderGlbModel(modelId, isWireframe);
  };

  const handleCancelHeavyModel = () => {
    soundEngine.playClickSound();
    setPendingHeavyConfirm(null);
  };

  // Sincronizar selección externa desde el catálogo ÚNICAMENTE cuando el usuario pulsa Inspeccionar 3D
  useEffect(() => {
    const modelChanged = initialModel && initialModel !== prevInitialModelPropRef.current;
    const clickedCatalogInspect = inspectRequestSeq !== prevInspectRequestSeqRef.current;
    if (!modelChanged && !clickedCatalogInspect) return;

    prevInitialModelPropRef.current = initialModel;
    prevInspectRequestSeqRef.current = inspectRequestSeq;

    if (NON_INSPECTABLE_MODELS.includes(initialModel)) {
      setUploadError(
        language === 'es'
          ? `El prop "${BLENDER_MODELS_REGISTRY[initialModel]?.title || initialModel}" está reservado para exhibición y no está disponible para inspección en el visor 3D.`
          : `The prop "${BLENDER_MODELS_REGISTRY[initialModel]?.title || initialModel}" is reserved for exhibition and is not available in the 3D inspection viewer.`
      );
      return;
    }

    setActiveModelId(initialModel);
    setUploadedModelName(null);
    setUploadError(null);
    void requestBuiltinModelLoad(initialModel, isWireframe);
  }, [initialModel, inspectRequestSeq, isWireframe, requestBuiltinModelLoad, language]);

  // Manejador de cambio manual de modelo mediante pestañas o modal
  const handleModelSelect = (id: BuiltinModelId) => {
    prevInitialModelPropRef.current = id;
    setActiveModelId(id);
    setUploadedModelName(null);
    setUploadError(null);
    setProceduralFallbackNotice(null);
    setAutoRotate(false);
    autoRotateRef.current = false;
    void requestBuiltinModelLoad(id, isWireframe);
    onModelChange?.(id);
  };

  // Alternar modo Wireframe en color Tangerine (#F57E00) con restauración de texturas PBR
  const handleToggleWireframe = () => {
    const nextWire = !isWireframe;
    setIsWireframe(nextWire);
    soundEngine.playWireframeToggleSound(nextWire);
    clearHighlightClones();

    if (uploadedModelRef.current.object) {
      // Alternar en el modelo de Blender activo
      uploadedModelRef.current.object.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            const orig = uploadedModelRef.current.originalMaterialsMap.get(mesh);
            if (nextWire) {
              if (orig && mesh.material !== orig) {
                disposeMaterialTree(mesh.material);
              }
              // Modo Wireframe Tangerine
              mesh.material = new THREE.MeshStandardMaterial({
                color: 0xf57e00,
                emissive: 0xf57e00,
                emissiveIntensity: 0.6,
                wireframe: true
              });
            } else if (orig) {
              if (mesh.material !== orig) {
                disposeMaterialTree(mesh.material);
              }
              // Restaurar material PBR original de Blender
              mesh.material = orig;
            }
          }
        }
      });
      syncHighlightMaterials();
    } else if (sceneRefs.current.scene) {
      // Toggle en modelo procedural de fallback
      if (sceneRefs.current.currentMeshGroup) {
        sceneRefs.current.scene.remove(sceneRefs.current.currentMeshGroup);
        disposeGroup(
          sceneRefs.current.currentMeshGroup,
          uploadedModelRef.current.originalMaterialsMap.values()
        );
      }
      uploadedModelRef.current.originalMaterialsMap.clear();
      const newGroup = buildCompositeModel(activeModelId, nextWire);
      sceneRefs.current.scene.add(newGroup);
      sceneRefs.current.currentMeshGroup = newGroup;
      newGroup.updateMatrixWorld(true);
      restMatricesRef.current = captureRestMatrices(newGroup);
      const activeRenderer = sceneRefs.current.renderer;
      const activeQuality = qualityProfileRef.current;
      applyMaterialQualityLod(
        newGroup,
        Math.min(activeQuality.maxAnisotropy, activeRenderer ? activeRenderer.capabilities.getMaxAnisotropy() : 1),
        activeQuality.useLowMaterialLod,
        materialQualityBackupsRef.current,
        textureQualityBackupsRef.current
      );
      setupExplodedComponents(newGroup);
      extractInspectedParts(newGroup, activeModelId, false);
    }
  };

  // Ejecutar validador oficial glTF usando el ArrayBuffer ya descargado/leído
  const runGltfValidation = useCallback(async (buffer: ArrayBuffer, fileName: string) => {
    const valSeq = ++validationSeqRef.current;
    setValidationState({
      status: 'validating',
      report: null,
      errorMessage: null
    });

    try {
      const report = await validateGlbBytes(buffer, fileName);
      if (valSeq !== validationSeqRef.current) return;
      setValidationState({
        status: 'ready',
        report,
        errorMessage: null
      });
    } catch (err: unknown) {
      if (valSeq !== validationSeqRef.current) return;
      const message = err instanceof Error ? err.message : 'Error ejecutando gltf-validator';
      setValidationState({
        status: 'error',
        report: null,
        errorMessage: message
      });
    }
  }, []);

  const handleManualValidate = () => {
    const cached = latestAssetBufferRef.current;
    if (!cached || !cached.buffer) return;
    if (cached.kind !== 'glb' && cached.kind !== 'gltf-embedded') return;
    soundEngine.playClickSound();
    void runGltfValidation(cached.buffer, cached.fileName);
  };

  // Load Model with DRACOLoader Google CDN standard & dynamic OBJ/STL loaders
  const handleLoadFile = useCallback(
    async (file: File) => {
      const seq = ++loadSeqRef.current;

      // Snapshot del estado previo para garantizar rollback limpio si el archivo falla
      const prevUploadedFile = uploadedFileRef.current;
      const prevAssetBuffer = latestAssetBufferRef.current;
      const prevValidationState = validationStateRef.current;
      const prevHadRequestedModel = hasRequestedModelRef.current;
      const prevAutoRotate = autoRotateRef.current;

      const restorePreviousModel = async (message: string) => {
        if (seq !== loadSeqRef.current) return;
        uploadedFileRef.current = prevUploadedFile;
        latestAssetBufferRef.current = prevAssetBuffer;
        validationSeqRef.current += 1;
        setValidationState(prevValidationState);
        setHasRequestedModel(prevHadRequestedModel);
        hasRequestedModelRef.current = prevHadRequestedModel;
        setAutoRotate(prevAutoRotate);
        autoRotateRef.current = prevAutoRotate;
        setIsLoadingModel(false);

        if (prevHadRequestedModel && !sceneRefs.current.currentMeshGroup) {
          if (prevUploadedFile && (prevAssetBuffer?.kind === 'glb' || prevAssetBuffer?.kind === 'gltf-embedded') && prevAssetBuffer.buffer) {
            try {
              const gltfLoader = new GLTFLoader();
              gltfLoader.setDRACOLoader(getSharedDracoLoader());
              gltfLoader.setCrossOrigin('anonymous');
              const prevGltf = await new Promise<{ scene: THREE.Group; parser?: { json?: { extensionsUsed?: string[] } } }>(
                (resolve, reject) => {
                  try {
                    gltfLoader.parse(prevAssetBuffer.buffer as ArrayBuffer, '', resolve as (g: unknown) => void, reject);
                  } catch (syncErr) {
                    reject(syncErr);
                  }
                }
              );
              if (seq === loadSeqRef.current) {
                const hasDraco = Boolean(prevGltf.parser?.json?.extensionsUsed?.includes('KHR_draco_mesh_compression'));
                processLoadedAsset(prevGltf.scene, prevUploadedFile.name, hasDraco, 3.2, isWireframeRef.current, undefined, prevAssetBuffer.buffer.byteLength);
              } else {
                disposeObject3D(prevGltf.scene);
              }
            } catch {
              await loadBlenderGlbModel(activeModelIdRef.current, isWireframeRef.current);
            }
          } else {
            await loadBlenderGlbModel(activeModelIdRef.current, isWireframeRef.current);
          }
        }

        if (seq === loadSeqRef.current) {
          setUploadError(message);
        }
      };

      const hasRenderableGeometry = (root: THREE.Object3D): boolean => {
        let valid = false;
        root.traverse((child) => {
          if (valid) return;
          if ((child as THREE.Mesh).isMesh) {
            const geom = (child as THREE.Mesh).geometry;
            const pos = geom?.attributes?.position;
            if (pos && pos.count > 0) {
              valid = true;
            }
          }
        });
        return valid;
      };

      pendingPointRef.current = null;
      setPendingMeasurePoint(null);
      setPendingHeavyConfirm(null);
      setIsLoadingModel(true);
      setUploadError(null);
      setProceduralFallbackNotice(null);
      setAutoRotate(false);
      autoRotateRef.current = false;
      setIsValidatorDropdownOpen(false);
      soundEngine.playModelLoadSound();

      const ext = file.name.split('.').pop()?.toLowerCase();

      try {
        if (ext === 'glb' || ext === 'gltf') {
          const buffer = await file.arrayBuffer();
          if (seq !== loadSeqRef.current) return;
          const uploadedBytes = buffer.byteLength;

          let kind: 'glb' | 'gltf-embedded' | 'gltf-external' = 'glb';
          if (ext === 'gltf') {
            const text = new TextDecoder().decode(buffer);
            kind = hasExternalGltfResources(text) ? 'gltf-external' : 'gltf-embedded';
          }

          const dracoLoader = getSharedDracoLoader();
          const gltfLoader = new GLTFLoader();
          gltfLoader.setDRACOLoader(dracoLoader);
          gltfLoader.setCrossOrigin('anonymous');

          const gltf = await new Promise<{
            scene: THREE.Group;
            parser?: { json?: { extensionsUsed?: string[] } };
          }>((resolve, reject) => {
            try {
              gltfLoader.parse(buffer, '', resolve as (result: unknown) => void, reject);
            } catch (syncErr) {
              reject(syncErr);
            }
          });

          if (seq !== loadSeqRef.current) {
            disposeObject3D(gltf.scene);
            return;
          }

          if (!hasRenderableGeometry(gltf.scene)) {
            disposeObject3D(gltf.scene);
            throw new Error(t.inspectionBay.uploadParseError);
          }

          uploadedFileRef.current = file;
          setHasRequestedModel(true);
          hasRequestedModelRef.current = true;
          latestAssetBufferRef.current = {
            buffer,
            fileName: file.name,
            kind
          };

          if (kind === 'gltf-external') {
            validationSeqRef.current += 1;
            setValidationState({
              status: 'not_applicable',
              report: null,
              errorMessage: null
            });
          } else if (kind === 'glb') {
            void runGltfValidation(buffer, file.name);
          } else {
            validationSeqRef.current += 1;
            setValidationState({
              status: 'idle',
              report: null,
              errorMessage: null
            });
          }

          const hasDraco = Boolean(
            gltf.parser?.json?.extensionsUsed?.includes('KHR_draco_mesh_compression')
          );
          processLoadedAsset(
            gltf.scene,
            file.name,
            hasDraco,
            3.2,
            false,
            undefined,
            uploadedBytes
          );
        } else if (ext === 'obj') {
          const [text, { OBJLoader }] = await Promise.all([
            file.text(),
            import('three/examples/jsm/loaders/OBJLoader.js')
          ]);
          if (seq !== loadSeqRef.current) return;

          const objLoader = new OBJLoader();
          const obj = objLoader.parse(text);
          if (!hasRenderableGeometry(obj)) {
            disposeObject3D(obj);
            throw new Error(t.inspectionBay.uploadParseError);
          }

          uploadedFileRef.current = file;
          setHasRequestedModel(true);
          hasRequestedModelRef.current = true;
          latestAssetBufferRef.current = {
            buffer: null,
            fileName: file.name,
            kind: 'obj'
          };
          validationSeqRef.current += 1;
          setValidationState({
            status: 'not_applicable',
            report: null,
            errorMessage: null
          });

          processLoadedAsset(obj, file.name, false, 3.2, false, 'SIN COMPRESIÓN', file.size);
        } else if (ext === 'stl') {
          const [buffer, { STLLoader }] = await Promise.all([
            file.arrayBuffer(),
            import('three/examples/jsm/loaders/STLLoader.js')
          ]);
          if (seq !== loadSeqRef.current) return;

          const stlLoader = new STLLoader();
          const geo = stlLoader.parse(buffer);
          if (!geo.attributes?.position || geo.attributes.position.count === 0) {
            geo.dispose();
            throw new Error(t.inspectionBay.uploadParseError);
          }

          uploadedFileRef.current = file;
          setHasRequestedModel(true);
          hasRequestedModelRef.current = true;
          latestAssetBufferRef.current = {
            buffer: null,
            fileName: file.name,
            kind: 'stl'
          };
          validationSeqRef.current += 1;
          setValidationState({
            status: 'not_applicable',
            report: null,
            errorMessage: null
          });

          const mat = new THREE.MeshStandardMaterial({
            color: 0x99eeff,
            metalness: 0.85,
            roughness: 0.2
          });
          const mesh = new THREE.Mesh(geo, mat);
          const group = new THREE.Group();
          group.add(mesh);
          processLoadedAsset(group, file.name, false, 3.2, false, 'SIN COMPRESIÓN', buffer.byteLength);
        } else {
          await restorePreviousModel(
            `${t.inspectionBay.uploadUnsupportedError} (${ext ? `.${ext}` : 'unknown'})`
          );
        }
      } catch (err: unknown) {
        if (seq !== loadSeqRef.current) return;
        console.error('[Iguana3D] Error cargando archivo subido:', err);
        const fallbackMsg =
          ext === 'glb' || ext === 'gltf'
            ? t.inspectionBay.uploadParseError
            : t.inspectionBay.uploadGenericError;
        const message =
          err instanceof Error && err.message.trim().length > 0 ? err.message : fallbackMsg;
        await restorePreviousModel(message);
      }
    },
    [processLoadedAsset, runGltfValidation, getSharedDracoLoader, loadBlenderGlbModel, t]
  );

  const gltfErrorsMetric =
    validationState.status === 'ready' && validationState.report
      ? validationState.report.issues.numErrors
      : null;

  const activeAuditProfile = AUDIT_PROFILES[auditProfileId];
  const auditEvaluation = useMemo(
    () =>
      evaluate(activeAuditProfile, {
        fileSizeBytes: stats.fileSizeBytes,
        triangles: stats.triangles,
        drawCalls: stats.drawCalls,
        maxTextureResolution: stats.maxTextureResolution,
        gltfErrors: gltfErrorsMetric
      }),
    [
      activeAuditProfile,
      stats.fileSizeBytes,
      stats.triangles,
      stats.drawCalls,
      stats.maxTextureResolution,
      gltfErrorsMetric
    ]
  );

  // Sincronizar ?profile= en la URL (sin recargar)
  const handleAuditProfileChange = (nextId: AuditProfileId) => {
    soundEngine.playClickSound();
    setAuditProfileId(nextId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('profile', nextId);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  // Asegurar que ?profile= exista en la URL si el usuario llegó con un parámetro o default
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('profile') !== auditProfileId) {
      url.searchParams.set('profile', auditProfileId);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [auditProfileId]);

  // Sincronizar ?model= en la URL para enlace compartible
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('model') !== activeModelId) {
      url.searchParams.set('model', activeModelId);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [activeModelId]);

  const gltfValidationSummary = useMemo<GltfValidationSummary>(
    () => ({
      status: validationState.status,
      validatorVersion: validationState.report?.validatorVersion ?? null,
      numErrors: validationState.report?.issues.numErrors ?? null,
      numWarnings: validationState.report?.issues.numWarnings ?? null,
      numInfos: validationState.report?.issues.numInfos ?? null,
      numHints: validationState.report?.issues.numHints ?? null,
      errorMessage: validationState.errorMessage
    }),
    [validationState]
  );

  // Guardar evaluación actual en el estado compartido para el informe
  useEffect(() => {
    setAuditSnapshot({
      modelKey: activeModelKey,
      modelName: activeModelDisplayName,
      profileId: auditProfileId,
      metrics: {
        fileSizeBytes: stats.fileSizeBytes,
        triangles: stats.triangles,
        drawCalls: stats.drawCalls,
        maxTextureResolution: stats.maxTextureResolution,
        gltfErrors: gltfErrorsMetric
      },
      evaluation: auditEvaluation,
      gltfValidation: gltfValidationSummary,
      updatedAt: new Date().toISOString()
    });
  }, [
    activeModelKey,
    activeModelDisplayName,
    auditProfileId,
    stats.fileSizeBytes,
    stats.triangles,
    stats.drawCalls,
    stats.maxTextureResolution,
    gltfErrorsMetric,
    auditEvaluation,
    gltfValidationSummary,
    setAuditSnapshot
  ]);

  // Captura bajo demanda: renderiza + toDataURL en el mismo tick (sin activar preserveDrawingBuffer permanente)
  const captureViewportScreenshot = useCallback((): string | null => {
    const renderer = sceneRefs.current.renderer;
    const scene = sceneRefs.current.scene;
    const camera = sceneRefs.current.camera;
    if (!renderer || !scene || !camera) return null;
    try {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    } catch (err) {
      console.error('Error capturing WebGL viewport snapshot:', err);
      return null;
    }
  }, []);

  // FPS promedio real medido; devuelve null si aún no hay muestras
  const getMeasuredAverageFps = useCallback((): number | null => {
    const deltas = perfMonitorRef.current.deltas;
    if (!deltas || deltas.length === 0) return null;
    const sum = deltas.reduce((acc, d) => acc + d, 0);
    if (sum <= 0 || !Number.isFinite(sum)) return null;
    const avgDelta = sum / deltas.length;
    return avgDelta > 0 ? Math.round(1000 / avgDelta) : null;
  }, []);

  const buildShareUrl = useCallback(
    (briefId?: ClientBriefId, presetId?: SoftwarePresetId): string => {
      if (typeof window === 'undefined') return '';
      const url = new URL(window.location.href);
      url.searchParams.set('model', activeModelId);
      if (briefId) {
        const brief = CLIENT_BRIEFS_BY_ID[briefId];
        const preset = getPresetForBrief(brief, presetId ?? selectedBriefPresetId);
        url.searchParams.set('profile', preset.referenceProfileId);
        url.searchParams.set('brief', briefId);
        url.searchParams.set('preset', preset.id);
      } else {
        url.searchParams.set('profile', auditProfileId);
        url.searchParams.delete('brief');
        url.searchParams.delete('preset');
      }
      url.searchParams.set('lang', language);
      return url.toString();
    },
    [activeModelId, auditProfileId, language, selectedBriefPresetId]
  );

  const briefCatalogChoices = useMemo<CatalogModelChoice[]>(() => {
    const descMap: Record<BuiltinModelId, { title: string; category: string }> = {
      TERMINAL: t.inspectionBay.modelDescriptions.terminal,
      DRONE: t.inspectionBay.modelDescriptions.drone,
      ARCHVIZ: t.inspectionBay.modelDescriptions.archviz,
      FUSION_CORE: t.inspectionBay.modelDescriptions.fusionCore,
      MICROWAVE: t.inspectionBay.modelDescriptions.microwave,
      GARITA: t.inspectionBay.modelDescriptions.garita,
      ATM: t.inspectionBay.modelDescriptions.atm,
      ROBOT: t.inspectionBay.modelDescriptions.robot,
      FOUNTAIN: t.inspectionBay.modelDescriptions.fountain
    };
    return Object.values(BLENDER_MODELS_REGISTRY).map((meta) => ({
      id: meta.id,
      title: descMap[meta.id]?.title ?? meta.title,
      fileName: meta.fileName,
      category: descMap[meta.id]?.category ?? meta.category
    }));
  }, [t]);

  const handleOpenBriefInReport = (briefId: ClientBriefId, presetId?: SoftwarePresetId) => {
    soundEngine.playClickSound();
    const brief = CLIENT_BRIEFS_BY_ID[briefId];
    const resolvedPreset = getPresetForBrief(brief, presetId ?? selectedBriefPresetId);
    const summary = evaluateClientBrief(
      brief,
      {
        fileSizeBytes: stats.fileSizeBytes,
        triangles: stats.triangles,
        drawCalls: stats.drawCalls,
        maxTextureResolution: stats.maxTextureResolution,
        gltfErrors: gltfErrorsMetric
      },
      resolvedPreset.id,
      {
        topology: stats.topology,
        dimensionsMeters: stats.dimensionsMeters
      }
    );
    const screenshotDataUrl = captureViewportScreenshot();
    const assetName = uploadedModelName
      ? uploadedModelName
      : BLENDER_MODELS_REGISTRY[activeModelId]?.title ?? null;

    const activeVisualReferences: Array<'human' | 'skyscraper'> = [];
    if (showHumanComparison) activeVisualReferences.push('human');
    if (showSkyscraperComparison) activeVisualReferences.push('skyscraper');

    setIsBriefModalOpen(false);
    setActiveReport({
      assetName,
      modelId: activeModelId,
      isUploadedFile: Boolean(uploadedModelName),
      generatedAtIso: new Date().toISOString(),
      profile: resolvedPreset.budgetProfile,
      unitSystem,
      dimensionsMeters: stats.dimensionsMeters,
      footprintAreaM2: stats.footprintAreaM2,
      surfaceAreaM2: stats.surfaceAreaM2,
      activeVisualReferences,
      averageFps: getMeasuredAverageFps(),
      evaluation: summary.evaluation,
      validatorSummary: gltfValidationSummary,
      validatorMessages: validationState.report?.issues.messages ?? [],
      measurements: visibleMeasurements,
      screenshotDataUrl,
      shareUrl: buildShareUrl(briefId, resolvedPreset.id),
      briefContext: {
        brief,
        summary
      }
    });
  };

  const handleOpenAuditReport = () => {
    soundEngine.playClickSound();
    const screenshotDataUrl = captureViewportScreenshot();
    const assetName = uploadedModelName
      ? uploadedModelName
      : BLENDER_MODELS_REGISTRY[activeModelId]?.title ?? null;

    const activeVisualReferences: Array<'human' | 'skyscraper'> = [];
    if (showHumanComparison) activeVisualReferences.push('human');
    if (showSkyscraperComparison) activeVisualReferences.push('skyscraper');

    const focusedPieceObj =
      focusedPieceId && explodedAssemblyRef.current
        ? explodedAssemblyRef.current.pieces.find((p) => p.id === focusedPieceId) ?? null
        : null;
    const focusedSepMeters = focusedPieceObj
      ? latestSeparationMapRef.current.get(focusedPieceObj.id) ?? 0
      : null;

    setActiveReport({
      assetName,
      modelId: activeModelId,
      isUploadedFile: Boolean(uploadedModelName),
      generatedAtIso: new Date().toISOString(),
      profile: activeAuditProfile,
      unitSystem,
      dimensionsMeters: stats.dimensionsMeters,
      footprintAreaM2: stats.footprintAreaM2,
      surfaceAreaM2: stats.surfaceAreaM2,
      activeVisualReferences,
      averageFps: getMeasuredAverageFps(),
      evaluation: auditEvaluation,
      validatorSummary: gltfValidationSummary,
      validatorMessages: validationState.report?.issues.messages ?? [],
      measurements: visibleMeasurements,
      screenshotDataUrl,
      shareUrl: buildShareUrl(),
      explodedContext: isExplodedView
        ? {
            active: true,
            mode: explodeMode,
            axialAxis: explodeMode === 'axial' ? explodeAxialAxis : undefined,
            percent: Math.round(explodeFactor * 100),
            focusedPieceName: focusedPieceObj?.name ?? null,
            focusedSeparationMeters: focusedSepMeters
          }
        : null
    });
  };

  const getStatusLabel = (status: AuditCriterionStatus | AuditGlobalVerdict): string => {
    switch (status) {
      case 'pass':
        return t.inspectionBay.auditPass;
      case 'warn':
        return t.inspectionBay.auditWarn;
      case 'fail':
        return t.inspectionBay.auditFail;
      default:
        return t.inspectionBay.auditUnknown;
    }
  };

  const getStatusTone = (status: AuditCriterionStatus | AuditGlobalVerdict): StatusChipTone => {
    switch (status) {
      case 'pass':
        return 'pass';
      case 'warn':
        return 'warn';
      case 'fail':
        return 'fail';
      default:
        return 'neutral';
    }
  };

  const getSeverityChipProps = (
    severity: GltfIssueSeverity
  ): { label: string; tone: StatusChipTone } => {
    switch (severity) {
      case 0:
        return { label: t.inspectionBay.validatorSeverityError, tone: 'fail' };
      case 1:
        return { label: t.inspectionBay.validatorSeverityWarning, tone: 'warn' };
      case 2:
        return { label: t.inspectionBay.validatorSeverityInfo, tone: 'info' };
      default:
        return { label: t.inspectionBay.validatorSeverityHint, tone: 'neutral' };
    }
  };

  // File input change
  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleLoadFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const activeModelMetaDesc = useMemo(() => {
    const map: Record<BuiltinModelId, { title: string; category: string; description: string }> = {
      TERMINAL: t.inspectionBay.modelDescriptions.terminal,
      DRONE: t.inspectionBay.modelDescriptions.drone,
      ARCHVIZ: t.inspectionBay.modelDescriptions.archviz,
      FUSION_CORE: t.inspectionBay.modelDescriptions.fusionCore,
      MICROWAVE: t.inspectionBay.modelDescriptions.microwave,
      GARITA: t.inspectionBay.modelDescriptions.garita,
      ATM: t.inspectionBay.modelDescriptions.atm,
      ROBOT: t.inspectionBay.modelDescriptions.robot,
      FOUNTAIN: t.inspectionBay.modelDescriptions.fountain
    };
    return map[activeModelId];
  }, [activeModelId, t]);
  const activeModelTitle = isCustomUpload
    ? uploadedModelName || activeModelId
    : activeModelMetaDesc?.title || BLENDER_MODELS_REGISTRY[activeModelId]?.title || activeModelId;
  const activeModelCategory = isCustomUpload
    ? language === 'es'
      ? 'ARCHIVO SUBIDO'
      : 'UPLOADED ASSET'
    : activeModelMetaDesc?.category || BLENDER_MODELS_REGISTRY[activeModelId]?.category || '';
  const activeModelDescription = isCustomUpload
    ? language === 'es'
      ? `Modelo 3D externo (${uploadedModelName}) inspeccionado localmente en tiempo real con iluminación RoomEnvironment PBR.`
      : `External 3D model (${uploadedModelName}) inspected locally in real time under RoomEnvironment PBR lighting.`
    : activeModelMetaDesc?.description || '';
  const isExplodeReadyBuiltin =
    (activeModelId === 'TERMINAL' || activeModelId === 'ROBOT') && !isCustomUpload;

  const inspectableModels = useMemo(
    () =>
      Object.values(BLENDER_MODELS_REGISTRY).filter(
        (m) => !NON_INSPECTABLE_MODELS.includes(m.id)
      ),
    []
  );

  const handleStepModel = useCallback(
    (delta: -1 | 1) => {
      if (inspectableModels.length === 0) return;
      soundEngine.playClickSound();
      const currentIdx = inspectableModels.findIndex((m) => m.id === activeModelId);
      const safeIdx = currentIdx >= 0 ? currentIdx : 0;
      const nextIdx = (safeIdx + delta + inspectableModels.length) % inspectableModels.length;
      const nextMeta = inspectableModels[nextIdx];
      if (!nextMeta) return;
      prevInitialModelPropRef.current = nextMeta.id;
      setActiveModelId(nextMeta.id);
      setUploadedModelName(null);
      setUploadError(null);
      setAutoRotate(false);
      autoRotateRef.current = false;
      void requestBuiltinModelLoad(nextMeta.id, isWireframeRef.current);
      onModelChange?.(nextMeta.id);
    },
    [inspectableModels, activeModelId, requestBuiltinModelLoad, onModelChange]
  );

  const telemetryMetricsNode = (
    <div className={`${isShortLandscape ? 'space-y-1 text-[9.5px]' : 'space-y-1.5 text-[11px]'} font-mono-telemetry`}>
      <div className="flex justify-between items-center text-slate-300">
        <span className="text-slate-400">{t.inspectionBay.vertices}:</span>
        <span className="text-[#99EEFF] font-bold">
          {stats.vertices !== null ? stats.vertices.toLocaleString() : '—'}
        </span>
      </div>
      <div className="flex justify-between items-center text-slate-300">
        <span className="text-slate-400">{t.inspectionBay.triangles} / TRIS:</span>
        <span className="text-[#F57E00] font-bold">
          {stats.triangles !== null ? stats.triangles.toLocaleString() : '—'}
        </span>
      </div>
      <div className="flex justify-between items-center text-slate-300">
        <span className="text-slate-400">{t.inspectionBay.drawCalls}:</span>
        <span className="text-white font-bold">
          {stats.drawCalls !== null ? stats.drawCalls : '—'}
        </span>
      </div>
      <div className={`${isShortLandscape ? 'pt-0.5' : 'pt-1.5'} border-t border-[#99EEFF]/20 space-y-1.5`}>
        {/* Subsección Mediciones: selector Métrico / Imperial sincronizado con MEDIR e Informes */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading font-bold text-[9.5px] tracking-wider text-[#99EEFF] uppercase inline-flex items-center gap-1">
            <Ruler className="w-3 h-3 text-[#F57E00]" aria-hidden="true" />
            <span>{language === 'es' ? 'Mediciones' : 'Measurements'}</span>
          </span>
          <div
            role="group"
            aria-label={language === 'es' ? 'Sistema de unidades' : 'Unit system'}
            className="inline-flex rounded border border-[#99EEFF]/35 bg-[#091218] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => {
                if (unitSystem !== 'metric') {
                  soundEngine.playClickSound();
                  setUnitSystem('metric');
                }
              }}
              aria-pressed={unitSystem === 'metric'}
              className={`viewer-focus-ring px-1.5 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                unitSystem === 'metric'
                  ? 'bg-[#F57E00] text-black'
                  : 'text-slate-300 hover:bg-[#162937] hover:text-white'
              }`}
            >
              {language === 'es' ? 'Métrico' : 'Metric'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (unitSystem !== 'imperial') {
                  soundEngine.playClickSound();
                  setUnitSystem('imperial');
                }
              }}
              aria-pressed={unitSystem === 'imperial'}
              className={`viewer-focus-ring px-1.5 py-0.5 text-[9px] font-bold transition-colors cursor-pointer ${
                unitSystem === 'imperial'
                  ? 'bg-[#F57E00] text-black'
                  : 'text-slate-300 hover:bg-[#162937] hover:text-white'
              }`}
            >
              Imperial
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-slate-300 gap-2">
            <span className="text-slate-400">
              {language === 'es' ? 'Altura:' : 'Height:'}
            </span>
            <span className="text-[#99EEFF] font-bold tabular-nums text-right">
              {stats.dimensionsMeters
                ? formatHeightPrimary(stats.dimensionsMeters.y, unitSystem)
                : '—'}
            </span>
          </div>
          <div className="flex justify-between items-center text-slate-300 gap-2">
            <span className="text-slate-400">
              {language === 'es' ? 'Dimensiones:' : 'Dimensions:'}
            </span>
            <span className="text-[#99EEFF] font-bold tabular-nums text-right">
              {formatDimensionsTuple(stats.dimensionsMeters, unitSystem)}
            </span>
          </div>
          <div className="flex justify-between items-center text-slate-300 gap-2">
            <span className="text-slate-400">
              {language === 'es' ? 'Área de huella:' : 'Footprint area:'}
            </span>
            <span className="text-white font-bold tabular-nums text-right">
              {stats.footprintAreaM2 !== null ? formatArea(stats.footprintAreaM2, unitSystem) : '—'}
            </span>
          </div>
          <div className="flex justify-between items-center text-slate-300 gap-2">
            <span className="text-slate-400">
              {language === 'es' ? 'Área superficial:' : 'Surface area:'}
            </span>
            <span className="text-white font-bold tabular-nums text-right">
              {stats.surfaceAreaM2 !== null ? formatArea(stats.surfaceAreaM2, unitSystem) : '—'}
            </span>
          </div>
          <div className="flex justify-between items-center text-slate-300 gap-2">
            <span className="text-slate-400">
              {language === 'es' ? 'Base sobre el piso:' : 'Base above floor:'}
            </span>
            <span className="text-emerald-400 font-bold tabular-nums text-right">
              {stats.baseClearanceMeters !== null
                ? formatClearance(stats.baseClearanceMeters, unitSystem)
                : '—'}
            </span>
          </div>
        </div>

        {/* Distancias medidas con la herramienta MEDIR */}
        {visibleMeasurements.length > 0 && (
          <div className="pt-1 border-t border-[#99EEFF]/15 space-y-0.5">
            <div className="flex justify-between items-center text-[9.5px] text-slate-400">
              <span>{language === 'es' ? 'Distancias MEDIR:' : 'MEASURE distances:'}</span>
              <span className="text-[#F57E00] font-bold">{visibleMeasurements.length}</span>
            </div>
            <div className="space-y-0.5 max-h-20 overflow-y-auto pr-0.5">
              {visibleMeasurements.map((m, idx) => (
                <div
                  key={m.id}
                  className="flex justify-between items-center text-[10px] text-slate-200 tabular-nums"
                >
                  <span className="text-slate-400">
                    {language === 'es' ? `Línea #${idx + 1}` : `Line #${idx + 1}`}
                  </span>
                  <span className="text-[#99EEFF] font-bold">
                    {formatDistanceLabel(m.distanceMeters, unitSystem)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comparación descriptiva y visual 3D arrastrable (Persona 1.75 m / Rascacielos 150 m) */}
        {!isShortLandscape && (() => {
          const comp = computeComparisonSummary(
            stats.dimensionsMeters ? stats.dimensionsMeters.y : null,
            unitSystem
          );
          const hasAnyComparison = showHumanComparison || showSkyscraperComparison;
          return (
            <div className="mt-1 p-1.5 rounded border border-[#99EEFF]/25 bg-[#091218]/75 space-y-1.5">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {language === 'es' ? 'Comparación de escala' : 'Scale comparison'}
              </div>

              <div className="space-y-0.5 text-[9.5px] leading-snug text-slate-200">
                <div className="flex items-start gap-1">
                  <User className="w-3 h-3 shrink-0 mt-0.5 text-[#99EEFF]" aria-hidden="true" />
                  <span>{language === 'es' ? comp.humanTextEs : comp.humanTextEn}</span>
                </div>
                <div className="flex items-start gap-1">
                  <Building2 className="w-3 h-3 shrink-0 mt-0.5 text-[#F57E00]" aria-hidden="true" />
                  <span>{language === 'es' ? comp.skyscraperTextEs : comp.skyscraperTextEn}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setShowHumanComparison((prev) => !prev);
                  }}
                  aria-pressed={showHumanComparison}
                  className={`viewer-focus-ring px-1.5 py-1 rounded text-[9.5px] font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                    showHumanComparison
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/35 hover:bg-[#244156] hover:text-white'
                  }`}
                >
                  <User className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{formatHumanHeightBadge(unitSystem)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setShowSkyscraperComparison((prev) => !prev);
                  }}
                  aria-pressed={showSkyscraperComparison}
                  className={`viewer-focus-ring px-1.5 py-1 rounded text-[9.5px] font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                    showSkyscraperComparison
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/35 hover:bg-[#244156] hover:text-white'
                  }`}
                >
                  <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{formatSkyscraperHeightBadge(unitSystem)}</span>
                </button>
              </div>

              {hasAnyComparison && (
                <div className="space-y-1 pt-0.5 border-t border-[#99EEFF]/15">
                  <div className="text-[8.5px] text-slate-400">
                    {language === 'es'
                      ? 'Arrastra la figura sobre el piso para posicionarla.'
                      : 'Drag the reference prop across the floor to reposition.'}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={handleFrameComparison}
                      className="viewer-focus-ring flex-1 px-1.5 py-1 rounded text-[9px] font-bold bg-[#162937] text-[#99EEFF] border border-[#99EEFF]/40 hover:bg-[#244156] hover:text-white cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Maximize2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>{language === 'es' ? 'Encuadrar' : 'Frame'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetComparisonPositions}
                      className="viewer-focus-ring flex-1 px-1.5 py-1 rounded text-[9px] font-bold bg-[#162937] text-slate-200 border border-[#99EEFF]/30 hover:bg-[#244156] hover:text-white cursor-pointer flex items-center justify-center gap-1"
                    >
                      <RotateCcw className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>{language === 'es' ? 'Restablecer' : 'Reset'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
      <div className="flex justify-between items-center text-slate-300 gap-2">
        <span className="text-slate-400 shrink-0">{t.inspectionBay.dracoStatus}:</span>
        <span
          className={`font-semibold text-[9.5px] sm:text-[10px] text-right truncate ${
            stats.dracoStatus.includes('DRACO v1.5.6') ? 'text-emerald-400' : 'text-slate-300'
          }`}
        >
          {stats.dracoStatus}
        </span>
      </div>
      {isExplodedView && (
        <div className={`flex justify-between items-center text-slate-200 ${isShortLandscape ? 'pt-0.5' : 'pt-1'} border-t border-[#F57E00]/40`}>
          <span className="text-[#F57E00] font-bold">
            {language === 'es' ? 'DESPIECE:' : 'EXPLOSION:'}
          </span>
          <span className="text-[#99EEFF] font-bold">
            {Math.round(explodeFactor * 100)}% ({activeExplodedCount}{' '}
            {language === 'es' ? 'piezas' : 'parts'})
          </span>
        </div>
      )}
    </div>
  );

  const telemetryAuditNode = (
    <div className={isShortLandscape ? 'space-y-1' : 'space-y-2'}>
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <span className="font-heading font-bold text-[9.5px] sm:text-[10px] tracking-wider text-[#99EEFF] uppercase">
          {t.inspectionBay.auditTitle}
        </span>
        <div className="flex items-center gap-1.5">
          <StatusChip
            size="sm"
            tone={getStatusTone(auditEvaluation.globalVerdict)}
            label={`${t.inspectionBay.auditVerdictLabel} ${getStatusLabel(
              auditEvaluation.globalVerdict
            )}`}
          />
          <button
            type="button"
            onClick={handleOpenAuditReport}
            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[34px] px-2.5 py-1 text-[10px]'} inline-flex items-center gap-1 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-mono-telemetry font-bold transition-colors duration-150 shadow-sm cursor-pointer`}
            title={t.inspectionBay.reportTitle}
          >
            <FileText className="w-3 h-3" />
            <span>{t.inspectionBay.reportBtn}</span>
          </button>
        </div>
      </div>

      <div className={`flex items-center gap-1.5 font-mono-telemetry ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px]'}`}>
        <label htmlFor="audit-profile-select" className="text-slate-400 shrink-0">
          {t.inspectionBay.auditProfileLabel}
        </label>
        <select
          id="audit-profile-select"
          value={auditProfileId}
          onChange={(e) => {
            if (isAuditProfileId(e.target.value)) {
              handleAuditProfileChange(e.target.value);
            }
          }}
          className={`viewer-focus-ring w-full ${isShortLandscape ? 'min-h-[26px] py-0.5 text-[9.5px]' : 'min-h-[34px] py-1 text-[10px]'} bg-[#162937] text-[#99EEFF] border border-[#99EEFF]/40 rounded px-2 font-bold transition-colors duration-150 cursor-pointer`}
        >
          {AUDIT_PROFILE_LIST.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {language === 'es' ? profile.labelEs : profile.labelEn}
            </option>
          ))}
        </select>
      </div>

      <table className={`w-full font-mono-telemetry ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px]'} border-collapse`}>
        <tbody>
          <tr className="border-b border-[#99EEFF]/10">
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-slate-400`}>{t.inspectionBay.auditWeight}</td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right text-slate-200 pr-2`}>
              {formatFileSizeMb(auditEvaluation.criteria.fileSizeBytes.value)} /{' '}
              {(auditEvaluation.criteria.fileSizeBytes.limit / BYTES_PER_MB).toFixed(1)} MB
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right`}>
              <StatusChip
                tone={getStatusTone(auditEvaluation.criteria.fileSizeBytes.status)}
                label={getStatusLabel(auditEvaluation.criteria.fileSizeBytes.status)}
              />
            </td>
          </tr>
          <tr className="border-b border-[#99EEFF]/10">
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-slate-400`}>
              {language === 'es' ? 'Triángulos' : 'Triangles'}
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right text-slate-200 pr-2`}>
              {auditEvaluation.criteria.triangles.value !== null
                ? auditEvaluation.criteria.triangles.value.toLocaleString()
                : '—'}{' '}
              / {auditEvaluation.criteria.triangles.limit.toLocaleString()}
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right`}>
              <StatusChip
                tone={getStatusTone(auditEvaluation.criteria.triangles.status)}
                label={getStatusLabel(auditEvaluation.criteria.triangles.status)}
              />
            </td>
          </tr>
          <tr className="border-b border-[#99EEFF]/10">
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-slate-400`}>Draw Calls</td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right text-slate-200 pr-2`}>
              {auditEvaluation.criteria.drawCalls.value !== null
                ? auditEvaluation.criteria.drawCalls.value
                : '—'}{' '}
              / &lt;{auditEvaluation.criteria.drawCalls.target} (
              {auditEvaluation.criteria.drawCalls.limit})
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right`}>
              <StatusChip
                tone={getStatusTone(auditEvaluation.criteria.drawCalls.status)}
                label={getStatusLabel(auditEvaluation.criteria.drawCalls.status)}
              />
            </td>
          </tr>
          <tr className="border-b border-[#99EEFF]/10">
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-slate-400`}>{t.inspectionBay.auditMaxTex}</td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right text-slate-200 pr-2`}>
              {auditEvaluation.criteria.maxTextureResolution.value !== null
                ? `${auditEvaluation.criteria.maxTextureResolution.value} px`
                : '—'}{' '}
              / {auditEvaluation.criteria.maxTextureResolution.limit} px
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right`}>
              <StatusChip
                tone={getStatusTone(auditEvaluation.criteria.maxTextureResolution.status)}
                label={getStatusLabel(auditEvaluation.criteria.maxTextureResolution.status)}
              />
            </td>
          </tr>
          <tr>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-slate-400`}>{t.inspectionBay.auditGltfValidator}</td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right text-slate-200 pr-2`}>
              {validationState.status === 'not_applicable'
                ? t.inspectionBay.validatorNotApplicable
                : auditEvaluation.criteria.gltfErrors.value !== null
                  ? `${auditEvaluation.criteria.gltfErrors.value} / 0 ${t.inspectionBay.validatorErrors}`
                  : t.inspectionBay.validatorPending}
            </td>
            <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} text-right`}>
              <StatusChip
                tone={getStatusTone(auditEvaluation.criteria.gltfErrors.status)}
                label={getStatusLabel(auditEvaluation.criteria.gltfErrors.status)}
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  const validatorMsgs = validationState.status === 'ready' && validationState.report
    ? validationState.report.issues.messages
    : [];
  const safeDrawerMsgIdx =
    validatorMsgs.length > 0 ? Math.min(drawerValidatorMsgIdx, validatorMsgs.length - 1) : 0;
  const activeDrawerValidatorMsg = validatorMsgs[safeDrawerMsgIdx] ?? null;

  const telemetryValidatorNode = (
    <div className={isShortLandscape ? 'space-y-1' : 'space-y-2'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <FileCheck2 className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
          <span className="font-heading font-bold text-[10px] tracking-wider text-white truncate">
            {t.inspectionBay.validatorTitle}
          </span>
        </div>
        {validationState.status === 'not_applicable' ? (
          <StatusChip tone="neutral" label={t.inspectionBay.validatorNotApplicable} />
        ) : (
          <button
            type="button"
            onClick={handleManualValidate}
            disabled={
              isLoadingModel ||
              validationState.status === 'validating' ||
              !latestAssetBufferRef.current?.buffer
            }
            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[34px] px-2.5 py-1 text-[10px]'} rounded bg-[#244156] hover:bg-[#F57E00] hover:text-black text-[#99EEFF] border border-[#99EEFF]/45 hover:border-[#F57E00] font-mono-telemetry font-bold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`}
          >
            {validationState.status === 'validating'
              ? t.inspectionBay.validatorRunning
              : t.inspectionBay.validatorBtn}
          </button>
        )}
      </div>

      {validationState.status === 'ready' && validationState.report && (
        <div className={isShortLandscape ? 'space-y-1' : 'space-y-1.5'}>
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap">
              <StatusChip
                tone={validationState.report.issues.numErrors > 0 ? 'fail' : 'pass'}
                label={`${validationState.report.issues.numErrors} ${t.inspectionBay.validatorErrors}`}
              />
              <StatusChip
                tone={validationState.report.issues.numWarnings > 0 ? 'warn' : 'neutral'}
                label={`${validationState.report.issues.numWarnings} ${t.inspectionBay.validatorWarnings}`}
              />
              <StatusChip
                tone={validationState.report.issues.numInfos > 0 ? 'info' : 'neutral'}
                label={`${validationState.report.issues.numInfos} ${t.inspectionBay.validatorInfos}`}
              />
            </div>
            <button
              type="button"
              onClick={() => setIsValidatorDropdownOpen((prev) => !prev)}
              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] px-1.5 py-0.5 text-[9.5px]' : 'min-h-[32px] px-2 py-1 text-[10px]'} rounded inline-flex items-center gap-1 font-mono-telemetry text-[#99EEFF] hover:text-white transition-colors duration-150 cursor-pointer`}
            >
              <span>
                {isValidatorDropdownOpen
                  ? t.inspectionBay.validatorHideMessages
                  : t.inspectionBay.validatorShowMessages}{' '}
                ({validatorMsgs.length})
              </span>
              {isValidatorDropdownOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>

          {isValidatorDropdownOpen && (
            <div className={`rounded bg-[#162937]/90 border border-[#99EEFF]/25 ${isShortLandscape ? 'p-1.5 space-y-1 text-[9.5px]' : 'p-2 space-y-1.5 text-[10px]'} font-mono-telemetry`}>
              {validatorMsgs.length === 0 ? (
                <p className="text-emerald-300">{t.inspectionBay.validatorNoMessages}</p>
              ) : (
                <>
                  {validatorMsgs.length > 1 && (
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#99EEFF]/15">
                      <span className="text-slate-400">
                        {safeDrawerMsgIdx + 1} / {validatorMsgs.length}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerValidatorMsgIdx(
                              (i) => (i - 1 + validatorMsgs.length) % validatorMsgs.length
                            )
                          }
                          aria-label={language === 'es' ? 'Mensaje anterior' : 'Previous message'}
                          className="viewer-focus-ring min-h-[24px] min-w-[24px] rounded bg-[#0e1b24] border border-[#99EEFF]/30 text-[#99EEFF] flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerValidatorMsgIdx((i) => (i + 1) % validatorMsgs.length)
                          }
                          aria-label={language === 'es' ? 'Siguiente mensaje' : 'Next message'}
                          className="viewer-focus-ring min-h-[24px] min-w-[24px] rounded bg-[#0e1b24] border border-[#99EEFF]/30 text-[#99EEFF] flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  {activeDrawerValidatorMsg && (() => {
                    const sev = getSeverityChipProps(activeDrawerValidatorMsg.severity);
                    return (
                      <div className="p-1.5 rounded bg-[#0e1b24]/85 border border-[#99EEFF]/15 space-y-0.5">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <StatusChip tone={sev.tone} label={sev.label} />
                          <span className="text-[9px] text-slate-300 font-bold truncate">
                            {activeDrawerValidatorMsg.code}
                          </span>
                        </div>
                        <p className="text-[9.5px] sm:text-[10px] text-slate-200 leading-snug line-clamp-2">
                          {activeDrawerValidatorMsg.message}
                        </p>
                        {!isShortLandscape &&
                          (activeDrawerValidatorMsg.pointer ||
                            typeof activeDrawerValidatorMsg.offset === 'number') && (
                            <p className="text-[9px] text-slate-400 truncate">
                              {activeDrawerValidatorMsg.pointer ??
                                `offset:${activeDrawerValidatorMsg.offset}`}
                            </p>
                          )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {validationState.status === 'error' && validationState.errorMessage && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatusChip tone="fail" label={t.inspectionBay.validatorSeverityError} />
          <span className="text-[10px] font-mono-telemetry text-red-300 truncate">
            {validationState.errorMessage}
          </span>
        </div>
      )}

      {!isShortLandscape && (
        <div className="pt-1.5 border-t border-[#99EEFF]/20 flex items-center gap-2 text-[10px] text-slate-300">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">
            {language === 'es'
              ? 'RoomEnvironment activo (Cero PBR oscuro)'
              : 'RoomEnvironment active (No dark PBR)'}
          </span>
        </div>
      )}
    </div>
  );

  const telemetryBodyContent = (
    <>
      {telemetryMetricsNode}
      <div className="pt-2 border-t border-[#99EEFF]/25">{telemetryAuditNode}</div>
      <div className="pt-2 border-t border-[#99EEFF]/25">{telemetryValidatorNode}</div>
    </>
  );

  const showExpandedChrome = isExpandedControlsVisible || hasOpenBlockingPanel;

  return (
    <ExpandableViewer
      id="inspection-bay"
      onExpandedChange={handleExpandedChange}
      className="relative flex-1 min-h-0 h-full w-full flex flex-col overflow-hidden bg-[#091218]"
      expandedClassName="!min-h-dvh-fallback !h-dvh-fallback !max-h-none !border-0 !rounded-none !bg-[#091218]"
    >
      {({ isExpanded, toggleExpand }) => {
        toggleExpandRef.current = toggleExpand;

        return (
          <div
            onPointerMove={() => {
              if (isExpanded) wakeExpandedControls();
            }}
            onKeyDownCapture={() => {
              if (isExpanded) wakeExpandedControls();
            }}
            onFocusCapture={(e) => {
              if (!isExpanded) return;
              const target = e.target as HTMLElement | null;
              const isCanvasSurface = target === mountRef.current;
              setIsControlFocusedWithin(!isCanvasSurface);
              if (!isCanvasSurface) {
                wakeExpandedControls();
              }
            }}
            onBlurCapture={(e) => {
              const wrapper = e.currentTarget;
              const related = e.relatedTarget as HTMLElement | null;
              if (!related || !wrapper.contains(related) || related === mountRef.current) {
                setIsControlFocusedWithin(false);
              }
            }}
            className={`relative flex-1 min-h-0 w-full h-full overflow-hidden ${
              isExpanded || isStudioChromeHidden || isShortLandscape
                ? 'flex flex-col'
                : isTheaterMode
                  ? 'flex flex-col lg:p-2.5'
                  : 'flex flex-col lg:grid lg:grid-cols-[276px_minmax(0,1fr)_356px] xl:grid-cols-[296px_minmax(0,1fr)_384px] lg:gap-2.5 lg:p-2.5'
            }`}
          >
            {/* Hidden shared file input for desktop dock + expanded/mobile More drawer */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf,.obj,.stl,model/gltf-binary,model/gltf+json,application/octet-stream"
              onChange={onFileInputChange}
              className="hidden"
            />

            {/* LEFT STUDIO PANEL: Model Catalog Rail (Desktop >=1024px side rail, Mobile/Short-Landscape full-height overlay tab) */}
            {!isExpanded && !isStudioChromeHidden && leftRailSlot && (
              <div
                className={
                  mobileStudioTab === 'catalog'
                    ? `${isTheaterMode || isShortLandscape ? '' : 'lg:static lg:p-0 lg:bg-transparent lg:flex'} absolute inset-0 z-30 flex flex-col ${isShortLandscape ? 'p-1.5' : 'p-2'} bg-[#091218] min-h-0 overflow-hidden`
                    : `${isTheaterMode || isShortLandscape ? 'hidden' : 'hidden lg:flex'} flex-col min-h-0 overflow-hidden`
                }
              >
                {leftRailSlot}
              </div>
            )}

            {/* CENTER STUDIO PANEL: Always-Mounted 3D Inspection Viewport */}
            <div
              className={`relative flex-1 min-h-0 flex flex-col w-full h-full overflow-hidden ${
                isExpanded || isStudioChromeHidden || isShortLandscape
                  ? 'bg-[#091218]'
                  : 'bg-[#162937] lg:border lg:border-[#99EEFF]/30 lg:rounded-lg shadow-2xl'
              }`}
            >

            {/* Top Inspection Bay Header (Desktop >= 1024px only; < 1024px uses sleek Mobile Model Bar below) */}
            {!isExpanded && !isStudioChromeHidden && (
              <div className="studio-bay-header hidden lg:flex z-20 bg-[#0e1b24]/92 backdrop-blur-md border-b border-[#99EEFF]/25 px-5 py-2 flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 bg-[#F57E00] clip-tag-chamfer shrink-0" />
                  <span className="font-heading font-bold text-white tracking-wider text-sm truncate">
                    {t.inspectionBay.headerTitle}
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="text-[#99EEFF] font-mono-telemetry text-[11px] truncate">
                    {t.inspectionBay.headerSubtitle}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap max-w-full min-w-0">
                  {/* Collapsible Telemetry Toggle (Theater Mode only on desktop, since Right Panel shows Audit tab in Normal Mode) */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      setIsMorePanelOpen(false);
                      setIsTelemetryOpen((prev) => !prev);
                    }}
                    aria-expanded={isTelemetryOpen}
                    aria-label={
                      isTelemetryOpen
                        ? t.inspectionBay.telemetryToggleHide
                        : t.inspectionBay.telemetryToggleShow
                    }
                    title={
                      isTelemetryOpen
                        ? t.inspectionBay.telemetryToggleHide
                        : t.inspectionBay.telemetryToggleShow
                    }
                    className={`viewer-focus-ring ${isTheaterMode ? 'inline-flex' : 'hidden'} min-h-[36px] px-2.5 py-1.5 rounded border font-mono-telemetry text-[11px] font-bold items-center gap-1.5 transition-colors duration-150 shrink-0 cursor-pointer ${
                      isTelemetryOpen
                        ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                        : 'bg-[#162937] hover:bg-[#244156] text-white border-[#99EEFF]/40'
                    }`}
                  >
                    <Cpu className={`w-3.5 h-3.5 shrink-0 ${isTelemetryOpen ? 'text-black' : 'text-[#F57E00]'}`} />
                    <span>{perfStats.fps} FPS</span>
                    <StatusChip
                      size="sm"
                      tone={getStatusTone(auditEvaluation.globalVerdict)}
                      label={getStatusLabel(auditEvaluation.globalVerdict)}
                    />
                  </button>

                  {/* Client Brief Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      setIsBriefModalOpen(true);
                    }}
                    className="studio-hide-short-landscape viewer-focus-ring min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#244156] hover:bg-[#F57E00] hover:text-black border border-[#99EEFF]/45 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                    title={t.hud.briefTooltip}
                  >
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.inspectionBay.briefBtn}</span>
                  </button>

                  {/* Prev / Active Prop / Next Model Switcher */}
                  <div
                    role="group"
                    aria-label={t.inspectionBay.modelSwitcherLabel}
                    className="flex items-center bg-[#162937]/95 border border-[#99EEFF]/40 rounded overflow-hidden min-w-0 max-w-full shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => handleStepModel(-1)}
                      aria-label={t.inspectionBay.prevModelTooltip}
                      title={t.inspectionBay.prevModelTooltip}
                      className="studio-model-switcher-btn viewer-focus-ring min-h-[36px] min-w-[34px] px-1.5 flex items-center justify-center text-[#99EEFF] hover:bg-[#244156] hover:text-white border-r border-[#99EEFF]/25 transition-colors duration-150 cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="px-2.5 py-1 flex items-center gap-1.5 min-w-0 max-w-[210px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F57E00] shrink-0" />
                      <span className="font-heading font-bold text-white text-xs truncate">
                        {activeModelTitle}
                      </span>
                      {isExplodeReadyBuiltin && (
                        <span className="px-1 py-0.2 bg-[#F57E00]/20 border border-[#F57E00]/50 text-[#F57E00] text-[9px] font-mono-telemetry rounded font-bold shrink-0">
                          EXPLODE
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStepModel(1)}
                      aria-label={t.inspectionBay.nextModelTooltip}
                      title={t.inspectionBay.nextModelTooltip}
                      className="studio-model-switcher-btn viewer-focus-ring min-h-[36px] min-w-[34px] px-1.5 flex items-center justify-center text-[#99EEFF] hover:bg-[#244156] hover:text-white border-l border-[#99EEFF]/25 transition-colors duration-150 cursor-pointer shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Sleek Mobile / Tablet Single-Row Model Bar (< 1024px, hidden in short landscape for max 3D space) */}
            {!isExpanded && !isStudioChromeHidden && (
              <div className="studio-hide-short-landscape lg:hidden z-20 w-full bg-[#0b1720]/95 border-b border-[#99EEFF]/20 px-2 py-1 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] flex items-center justify-between gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStepModel(-1)}
                  aria-label={t.inspectionBay.prevModelTooltip}
                  title={t.inspectionBay.prevModelTooltip}
                  className="viewer-focus-ring min-h-[38px] min-w-[38px] rounded bg-[#162937] hover:bg-[#244156] border border-[#99EEFF]/30 text-[#99EEFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    onMobileStudioTabChange?.('catalog');
                  }}
                  aria-label={
                    language === 'es'
                      ? `Modelo activo: ${activeModelTitle}. Toca para ver catálogo`
                      : `Active model: ${activeModelTitle}. Tap to open catalog`
                  }
                  className="viewer-focus-ring flex-1 min-w-0 min-h-[38px] px-2.5 rounded bg-[#162937]/90 hover:bg-[#244156] border border-[#99EEFF]/30 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-[#F57E00] shrink-0" />
                  <span className="font-heading font-bold text-white text-[11px] sm:text-xs truncate">
                    {activeModelTitle}
                  </span>
                  {!isCustomUpload && (
                    <span className="text-[9px] font-mono-telemetry text-[#99EEFF] bg-[#091218]/70 px-1.5 py-0.5 rounded shrink-0">
                      {Math.max(
                        1,
                        inspectableModels.findIndex((m) => m.id === activeModelId) + 1
                      )}
                      /{inspectableModels.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleStepModel(1)}
                  aria-label={t.inspectionBay.nextModelTooltip}
                  title={t.inspectionBay.nextModelTooltip}
                  className="viewer-focus-ring min-h-[38px] min-w-[38px] rounded bg-[#162937] hover:bg-[#244156] border border-[#99EEFF]/30 text-[#99EEFF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Main 3D Canvas Viewport */}
            <div
              ref={mountRef}
              tabIndex={0}
              aria-label={
                language === 'es'
                  ? 'Visor 3D interactivo. Doble toque o doble clic para expandir.'
                  : 'Interactive 3D viewport. Double-tap or double-click to expand.'
              }
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) {
                  setIsCanvasFocused(true);
                }
              }}
              onBlur={(e) => {
                const nextFocused = e.relatedTarget as Node | null;
                if (nextFocused && e.currentTarget.contains(nextFocused)) {
                  return;
                }
                setIsCanvasFocused(false);
              }}
              onPointerDown={(e) => {
                const targetEl = e.target as HTMLElement | null;
                if (targetEl && targetEl.closest('[data-canvas-ui="true"]')) {
                  return;
                }
                if (isExpanded) {
                  wakeExpandedControls();
                  focusCanvas();
                  return;
                }
                if (e.pointerType === 'touch' || isCoarsePointer) {
                  return;
                }
                focusCanvas();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleLoadFile(file);
              }}
              className={`relative flex-1 min-h-0 w-full h-full select-none outline-none touch-none overscroll-none ${
                isCanvasFocused && !isExpanded ? 'ring-2 ring-inset ring-[#99EEFF]/45' : ''
              } ${isMeasureMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
            >
              {/* Projected HTML Measurement Labels (Updated via DOM refs, zero setState per frame) */}
              <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                {visibleMeasurements.map((m) => (
                  <div
                    key={m.id}
                    ref={(el) => {
                      if (el) {
                        measureLabelRefs.current.set(m.id, el);
                      } else {
                        measureLabelRefs.current.delete(m.id);
                      }
                    }}
                    style={{ display: 'none', left: 0, top: 0 }}
                    className="absolute items-center gap-1.5 px-2 py-0.5 rounded bg-[#0e1b24]/92 border border-[#99EEFF]/80 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold shadow-[0_0_12px_rgba(14,27,36,0.9)] whitespace-nowrap"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F57E00] shrink-0" />
                    <span>
                      {formatDistanceMeters(m.distanceMeters)}
                      {isExplodedView && explodeFactor > 0.01
                        ? language === 'es'
                          ? ' (en reposo)'
                          : ' (at rest)'
                        : ''}
                    </span>
                  </div>
                ))}
                {pendingMeasurePoint && (
                  <div
                    ref={pendingLabelRef}
                    style={{ display: 'none', left: 0, top: 0 }}
                    className="absolute items-center gap-1 px-2 py-0.5 rounded bg-[#F57E00] text-black font-mono-telemetry text-[10px] font-bold shadow-lg whitespace-nowrap"
                  >
                    <span>P1</span>
                  </div>
                )}
              </div>

              {/* Dismissible Touch Hint Pill (Touch-only, hidden when a part pill or banner is visible to avoid overlap) */}
              {!isExpanded &&
                isCoarsePointer &&
                (hasRequestedModel || Boolean(uploadedModelName)) &&
                !pendingHeavyConfirm &&
                !isTouchHintDismissed &&
                !selectedPartId &&
                !isMeasureMode &&
                !isContextRecovering &&
                !lowDowngradeNoticeVisible &&
                !uploadError && (
                  <div
                    data-canvas-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    role="note"
                    className="viewer-motion absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100%-1.5rem)] pointer-events-auto"
                  >
                    <div className="flex items-center gap-1.5 pl-3 pr-1 py-0.5 rounded-full bg-[#0e1b24]/90 backdrop-blur-md border border-[#99EEFF]/35 text-[10px] sm:text-[11px] leading-tight font-mono-telemetry text-slate-200 shadow-lg">
                      <span className="truncate">{t.inspectionBay.touchOrbitHint}</span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          handleDismissTouchHint();
                        }}
                        aria-label={t.inspectionBay.touchOrbitHintDismiss}
                        title={t.inspectionBay.touchOrbitHintDismiss}
                        className="viewer-focus-ring min-h-[38px] min-w-[38px] -my-1 rounded-full hover:bg-[#244156] text-slate-300 hover:text-white flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

              {/* Floating Restore Menus Button when studio chrome is hidden */}
              {!isExpanded && isStudioChromeHidden && (
                <div
                  data-canvas-ui="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-40 flex items-center gap-2 pointer-events-auto"
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      setIsStudioChromeHidden(false);
                    }}
                    className="viewer-focus-ring min-h-[44px] px-3.5 py-2 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#99EEFF]/55 hover:border-[#F57E00] text-[#99EEFF] hover:text-white font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 shadow-xl cursor-pointer transition-colors"
                  >
                    <Eye className="w-4 h-4 text-[#F57E00] shrink-0" />
                    <span>{language === 'es' ? 'MOSTRAR MENÚS' : 'SHOW UI'}</span>
                  </button>
                </div>
              )}

              {/* Bottom-Right Mode Controls in NORMAL / TEATRO: [TEATRO (desktop-only)] + [EXPANDIR] */}
              {!isExpanded && (
                <div
                  data-canvas-ui="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute ${isShortLandscape ? 'bottom-1.5 right-1.5 gap-1.5' : 'bottom-3 right-3 gap-2'} z-20 flex items-center pointer-events-auto`}
                >
                  {onToggleTheaterMode && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClickSound();
                        onToggleTheaterMode();
                      }}
                      aria-pressed={isTheaterMode}
                      aria-label={
                        isTheaterMode
                          ? t.inspectionBay.theaterExitTooltip
                          : t.inspectionBay.theaterEnterTooltip
                      }
                      title={
                        isTheaterMode
                          ? t.inspectionBay.theaterExitTooltip
                          : t.inspectionBay.theaterEnterTooltip
                      }
                      className={`viewer-focus-ring inline-flex ${
                        isShortLandscape
                          ? 'min-h-[34px] min-w-[34px] px-2 py-1 text-[10px]'
                          : 'min-h-[44px] min-w-[44px] px-3 py-2 text-[11px]'
                      } rounded-lg border font-mono-telemetry font-bold items-center justify-center gap-1.5 shadow-xl backdrop-blur-md transition-colors duration-150 cursor-pointer ${
                        isTheaterMode
                          ? 'bg-[#F57E00] text-black border-[#F57E00] hover:bg-[#ff9424]'
                          : 'bg-[#0e1b24]/92 text-[#99EEFF] border-[#99EEFF]/45 hover:bg-[#162937] hover:border-[#99EEFF]'
                      }`}
                    >
                      <RectangleHorizontal className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} shrink-0`} />
                      <span className="hidden sm:inline">
                        {isTheaterMode
                          ? t.inspectionBay.theaterExitBtn
                          : t.inspectionBay.theaterBtn}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      toggleExpand();
                    }}
                    aria-pressed={false}
                    aria-label={t.inspectionBay.expandTooltip}
                    title={t.inspectionBay.expandTooltip}
                    className={`viewer-focus-ring ${
                      isShortLandscape
                        ? 'min-h-[34px] min-w-[34px] px-2 py-1 text-[10px]'
                        : 'min-h-[44px] min-w-[44px] px-3 py-2 text-[11px]'
                    } rounded-lg border font-mono-telemetry font-bold flex items-center justify-center gap-1.5 shadow-xl backdrop-blur-md transition-colors duration-150 cursor-pointer bg-[#0e1b24]/92 text-[#99EEFF] border-[#99EEFF]/45 hover:bg-[#162937] hover:border-[#99EEFF]`}
                  >
                    <Maximize2 className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} shrink-0`} />
                    <span className="hidden sm:inline">{t.inspectionBay.expandBtn}</span>
                  </button>
                </div>
              )}

              {/* Deep Exploded View Floating Collapsible Panel (Desktop Side Card / Mobile Bottom Sheet) */}
              {!isStudioChromeHidden && isExplodedView && explodedPieces.length >= 2 && (
                <ExplodedViewPanel
                  language={language}
                  unitSystem={unitSystem}
                  pieces={explodedPieces}
                  mode={explodeMode}
                  axialAxis={explodeAxialAxis}
                  explodeT={explodeFactor}
                  isPlaying={autoExplode}
                  speed={explodeSpeed}
                  keepAboveFloor={keepAboveFloor}
                  showGuideLines={showGuideLines}
                  isLowQuality={qualityTier === 'LOW'}
                  focusedPieceId={focusedPieceId}
                  hiddenPieceIds={hiddenPieceIds}
                  separationMeters={pieceSeparationMeters}
                  isCollapsed={isExplodedPanelCollapsed}
                  onModeChange={handleExplodeModeChange}
                  onAxialAxisChange={handleExplodeAxialAxisChange}
                  onExplodeTChange={handleExplodeSliderChange}
                  onTogglePlay={handleToggleAutoExplode}
                  onSpeedChange={handleExplodeSpeedChange}
                  onAssemble={handleAssembleExploded}
                  onToggleKeepAboveFloor={handleToggleKeepAboveFloor}
                  onToggleGuideLines={() => setShowGuideLines((prev) => !prev)}
                  onFocusPiece={handleFocusExplodedPiece}
                  onStepFocus={handleStepExplodedFocus}
                  onTogglePieceVisibility={handleTogglePieceVisibility}
                  onOverviewCamera={handleOverviewExplodedCamera}
                  onToggleCollapse={() => setIsExplodedPanelCollapsed((prev) => !prev)}
                  onCloseExplodedView={handleToggleExplodedView}
                />
              )}

              {/* Desktop Floating Bottom Contextual Strip for Measure Actions */}
              {!isExpanded &&
                !isStudioChromeHidden &&
                (Boolean(pendingMeasurePoint) || visibleMeasurements.length > 0) && (
                  <div
                    data-canvas-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`studio-full-dock absolute bottom-3 ${
                      isExplodedView ? 'left-[332px]' : 'left-3'
                    } z-20 max-w-[calc(100%-22rem)] items-center gap-2 flex-wrap pointer-events-auto`}
                  >

                    {pendingMeasurePoint && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          pendingPointRef.current = null;
                          setPendingMeasurePoint(null);
                        }}
                        aria-label={
                          language === 'es'
                            ? 'Cancelar primer punto de medición (Esc)'
                            : 'Cancel first measurement point (Esc)'
                        }
                        title={
                          language === 'es'
                            ? 'Cancelar punto P1 [ESC]'
                            : 'Cancel point P1 [ESC]'
                        }
                        className="viewer-focus-ring min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0e1b24]/92 backdrop-blur-md hover:bg-amber-950/90 text-amber-200 border border-[#F57E00]/70 flex items-center gap-1.5 font-mono-telemetry text-[11px] font-bold shadow-xl transition-colors duration-150 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 text-[#F57E00]" />
                        <span>{language === 'es' ? 'CANCELAR P1 [ESC]' : 'CANCEL P1 [ESC]'}</span>
                      </button>
                    )}

                    {(visibleMeasurements.length > 0 || pendingMeasurePoint) && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          pendingPointRef.current = null;
                          setPendingMeasurePoint(null);
                          clearMeasurements(activeModelKey);
                        }}
                        aria-label={
                          language === 'es'
                            ? 'Borrar todas las mediciones del modelo actual'
                            : 'Clear all measurements for current model'
                        }
                        title={
                          language === 'es'
                            ? 'Borrar todas las mediciones del modelo actual'
                            : 'Clear all measurements for current model'
                        }
                        className="viewer-focus-ring min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0e1b24]/92 backdrop-blur-md hover:bg-red-950/90 text-red-200 border border-red-400/55 flex items-center gap-1.5 font-mono-telemetry text-[11px] font-bold shadow-xl transition-colors duration-150 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        <span>
                          {t.inspectionBay.measureClear}
                          {visibleMeasurements.length > 0 ? ` [${visibleMeasurements.length}]` : ''}
                        </span>
                      </button>
                    )}
                  </div>
                )}

              {/* Top-Left Viewport Stack: Floating Upload Pill + Mobile Selected-Part Pill Below */}
              {!isExpanded &&
                ((!isStudioChromeHidden && !isTheaterMode) ||
                  (selectedPartId && mobileStudioTab === 'viewer' && onMobileStudioTabChange)) && (
                  <div
                    data-canvas-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`absolute ${isShortLandscape ? 'top-1.5 left-1.5 gap-1.5' : 'top-3 left-3 gap-2'} z-20 flex flex-col items-start pointer-events-auto`}
                  >
                    {!isStudioChromeHidden && !isTheaterMode && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label={
                          language === 'es'
                            ? 'Subir modelo 3D (.GLB / .OBJ)'
                            : 'Upload 3D model (.GLB / .OBJ)'
                        }
                        title={
                          language === 'es'
                            ? 'Subir modelo 3D (.GLB / .OBJ)'
                            : 'Upload 3D model (.GLB / .OBJ)'
                        }
                        className={`viewer-focus-ring ${
                          isShortLandscape
                            ? 'min-h-[34px] min-w-[34px] px-2 py-1 text-[10px]'
                            : 'min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px]'
                        } rounded-lg border font-mono-telemetry font-bold flex items-center justify-center gap-1.5 shadow-xl backdrop-blur-md transition-colors duration-150 cursor-pointer bg-[#0e1b24]/92 text-[#99EEFF] border-[#99EEFF]/45 hover:bg-[#162937] hover:border-[#99EEFF]`}
                      >
                        <Upload
                          className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#F57E00] shrink-0`}
                          aria-hidden="true"
                        />
                        {!isShortLandscape && (
                          <span className="hidden sm:inline whitespace-nowrap">
                            {language === 'es' ? 'SUBIR .GLB / .OBJ' : 'UPLOAD .GLB / .OBJ'}
                          </span>
                        )}
                      </button>
                    )}

                    {/* Selector de unidad de origen para archivos OBJ/STL (sin unidad declarada) */}
                    {isUploadedObjOrStl && !isStudioChromeHidden && (
                      <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#F57E00]/70 bg-[#0e1b24]/92 px-2 py-1 shadow-lg font-mono-telemetry text-[10px]">
                        <span className="text-slate-300 font-bold whitespace-nowrap">
                          {language === 'es' ? 'Unidad de origen:' : 'Source unit:'}
                        </span>
                        <select
                          value={uploadSourceUnit}
                          onChange={(e) =>
                            handleChangeUploadSourceUnit(e.target.value as SourceUnitId)
                          }
                          aria-label={
                            language === 'es'
                              ? 'Unidad de origen del modelo OBJ o STL'
                              : 'Source unit of uploaded OBJ or STL model'
                          }
                          className="viewer-focus-ring rounded bg-[#162937] border border-[#99EEFF]/45 text-[#99EEFF] font-bold px-1.5 py-0.5 text-[10px] cursor-pointer"
                        >
                          <option value="m">m</option>
                          <option value="cm">cm</option>
                          <option value="mm">mm</option>
                          <option value="in">in</option>
                        </select>
                      </div>
                    )}

                    {/* Mobile Quick-Jump Pill when a 3D Part is Tapped in Viewport */}
                    {selectedPartId && mobileStudioTab === 'viewer' && onMobileStudioTabChange && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          setInspectorTab('learn');
                          onMobileStudioTabChange('inspector');
                        }}
                        aria-label={
                          language === 'es'
                            ? `Inspeccionar pieza ${inspectedParts.find((p) => p.id === selectedPartId)?.title ?? ''}`
                            : `Inspect part ${inspectedParts.find((p) => p.id === selectedPartId)?.title ?? ''}`
                        }
                        className={`${isShortLandscape ? 'min-h-[30px] px-2.5 py-1 text-[10px]' : 'lg:hidden min-h-[40px] px-3 py-1.5 text-[11px]'} viewer-focus-ring rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#F57E00]/80 text-white font-mono-telemetry font-bold flex items-center gap-1.5 shadow-lg cursor-pointer`}
                      >
                        <span className="w-2 h-2 rounded-full bg-[#F57E00] shrink-0" />
                        <span className="max-w-[170px] truncate">
                          {inspectedParts.find((p) => p.id === selectedPartId)?.title}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
                      </button>
                    )}
                  </div>
                )}

              {/* YouTube-Style Auto-Hide Expanded HUD (Top Strip + Compact Bottom Toolbar) */}
              {isExpanded && (
                <ExpandedHudChrome
                  visible={showExpandedChrome}
                  activeModelTitle={activeModelTitle}
                  fps={perfStats.fps}
                  isTelemetryOpen={isTelemetryOpen}
                  onToggleTelemetry={() => {
                    soundEngine.playClickSound();
                    setIsExpandedQualityOpen(false);
                    setIsMorePanelOpen(false);
                    setIsTelemetryOpen((prev) => !prev);
                  }}
                  isMuted={isMuted}
                  onToggleMute={onToggleMute}
                  qualityMode={qualityMode}
                  qualityTier={qualityTier}
                  isQualityOpen={isExpandedQualityOpen}
                  onToggleQualityMenu={() => {
                    soundEngine.playClickSound();
                    setIsMorePanelOpen(false);
                    setIsExpandedQualityOpen((prev) => !prev);
                  }}
                  onSelectAutoQuality={() => {
                    soundEngine.playClickSound();
                    enableAutoMode();
                    setIsExpandedQualityOpen(false);
                  }}
                  onSelectManualQuality={(opt) => {
                    soundEngine.playClickSound();
                    selectManualTier(opt);
                    setIsExpandedQualityOpen(false);
                  }}
                  onOpenBrief={() => {
                    soundEngine.playClickSound();
                    setIsBriefModalOpen(true);
                  }}
                  onStepModel={handleStepModel}
                  isWireframe={isWireframe}
                  onToggleWireframe={handleToggleWireframe}
                  activeExplodedCount={activeExplodedCount}
                  isExplodedView={isExplodedView}
                  onToggleExplodedView={() => {
                    if (activeExplodedCount < 2) {
                      setIsMorePanelOpen(true);
                      return;
                    }
                    handleToggleExplodedView();
                  }}
                  explodeFactor={explodeFactor}
                  onExplodeFactorChange={handleExplodeSliderChange}
                  autoExplode={autoExplode}
                  onToggleAutoExplode={handleToggleAutoExplode}
                  showGuideLines={showGuideLines}
                  onToggleGuideLines={() => setShowGuideLines(!showGuideLines)}
                  activeModelId={activeModelId}
                  isDecomposedStructure={isDecomposedStructure}
                  onToggleDecomposedStructure={() => {
                    if (activeModelId === 'FUSION_CORE') {
                      handleToggleApartmentDecomposed(!isDecomposedStructure);
                    } else {
                      handleTogglePhoneDecomposed(!isDecomposedStructure);
                    }
                  }}
                  isMeasureMode={isMeasureMode}
                  onToggleMeasureMode={() => {
                    soundEngine.playClickSound();
                    const next = !isMeasureMode;
                    isMeasureModeRef.current = next;
                    setIsMeasureMode(next);
                    if (!next) {
                      pendingPointRef.current = null;
                      setPendingMeasurePoint(null);
                    }
                  }}
                  isMoreOpen={isMorePanelOpen}
                  onToggleMore={() => {
                    soundEngine.playClickSound();
                    setIsTelemetryOpen(false);
                    setIsExpandedQualityOpen(false);
                    setIsMorePanelOpen((prev) => !prev);
                  }}
                  hasMoreBadge={autoRotate || visibleMeasurements.length > 0}
                  onCollapse={() => {
                    soundEngine.playClickSound();
                    toggleExpand();
                  }}
                  onPointerInsideChange={setIsPointerInsideControls}
                  showRotateHint={
                    isExpanded &&
                    isPortraitViewport &&
                    (isCoarsePointer || isCompactViewport) &&
                    !isRotateHintDismissed &&
                    !isMeasureMode &&
                    !isTelemetryOpen &&
                    !isMorePanelOpen &&
                    !isExpandedQualityOpen &&
                    !isBriefModalOpen &&
                    !activeReport &&
                    !pendingHeavyConfirm
                  }
                  onDismissRotateHint={handleDismissRotateHint}
                />
              )}

              {/* Active Measure Tool Tactical Hint */}
              {isMeasureMode && (
                <div
                  data-canvas-ui="true"
                  className={`absolute left-3 right-3 sm:left-4 sm:right-auto sm:max-w-md z-20 ${
                    isShortLandscape ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'
                  } rounded bg-[#0e1b24]/92 backdrop-blur-md border border-[#F57E00]/60 font-mono-telemetry text-slate-200 flex items-center justify-between gap-2 shadow-lg pointer-events-auto ${
                    isContextRecovering || lowDowngradeNoticeVisible
                      ? isExpanded
                        ? isShortLandscape
                          ? 'top-[4.5rem]'
                          : 'top-[max(7.25rem,calc(env(safe-area-inset-top)+7rem))]'
                        : isShortLandscape
                          ? 'top-10'
                          : 'top-14'
                      : isExpanded
                        ? isShortLandscape
                          ? 'top-[2.75rem]'
                          : 'top-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))]'
                        : isShortLandscape
                          ? 'top-1.5'
                          : 'top-3'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Ruler className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                    <span className="truncate">
                      {pendingMeasurePoint
                        ? t.inspectionBay.measureHintP2
                        : t.inspectionBay.measureHintP1}
                    </span>
                  </div>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      soundEngine.playClickSound();
                      if (pendingPointRef.current) {
                        pendingPointRef.current = null;
                        setPendingMeasurePoint(null);
                      } else {
                        isMeasureModeRef.current = false;
                        setIsMeasureMode(false);
                      }
                    }}
                    className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[36px] sm:min-h-0 px-2 py-1 text-[10px]'} rounded bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/40 font-bold shrink-0 transition-colors duration-150 cursor-pointer`}
                  >
                    {pendingMeasurePoint
                      ? language === 'es'
                        ? 'Cancelar P1'
                        : 'Cancel P1'
                      : language === 'es'
                        ? 'Salir'
                        : 'Exit'}
                  </button>
                </div>
              )}

              {/* Drag & Drop Overlay */}
              {isDragging && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#162937]/90 backdrop-blur-md border-2 border-dashed border-[#F57E00] pointer-events-none p-4 text-center">
                  <Upload className="w-12 h-12 text-[#F57E00] animate-bounce motion-reduce:animate-none mb-3" />
                  <p className="text-base font-heading font-bold text-white">
                    {t.inspectionBay.dropPromptTitle}
                  </p>
                  <p className="text-xs text-[#99EEFF] font-mono-telemetry mt-1">
                    {t.inspectionBay.dropPromptSubtitle}
                  </p>
                </div>
              )}

              {/* Discrete Top Pill: WebGL Context Recovery / Auto-LOW Profile / Procedural Fallback / Measurements Cleared Notice */}
              {(isContextRecovering || lowDowngradeNoticeVisible || measurementsClearedNotice || (proceduralFallbackNotice && !isLoadingModel && !uploadError)) && (
                <div
                  data-canvas-ui="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100%-1.5rem)] pointer-events-auto flex flex-col items-center gap-1.5 ${
                    isExpanded
                      ? 'top-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))]'
                      : 'top-3'
                  }`}
                >
                  {isContextRecovering ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="viewer-motion flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#F57E00]/65 text-slate-100 text-[11px] font-mono-telemetry shadow-lg"
                    >
                      <Activity className="w-3.5 h-3.5 text-[#F57E00] animate-pulse motion-reduce:animate-none shrink-0" />
                      <span className="font-bold text-[#F57E00]">
                        {t.inspectionBay.contextRecovering}
                      </span>
                      {isContextSlowRecovery && (
                        <button
                          type="button"
                          onClick={() => window.location.reload()}
                          className="viewer-focus-ring min-h-[36px] px-2.5 py-1 rounded-full bg-[#F57E00] hover:bg-[#ff9424] text-black font-heading font-bold text-[10px] transition-colors duration-150 cursor-pointer shrink-0"
                        >
                          {t.inspectionBay.contextRestartBtn}
                        </button>
                      )}
                    </div>
                  ) : lowDowngradeNoticeVisible ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="viewer-motion flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#99EEFF]/50 text-slate-100 text-[11px] font-mono-telemetry shadow-lg"
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                      <div className="min-w-0 leading-tight">
                        <span className="font-bold text-[#99EEFF]">
                          {t.inspectionBay.contextLowDowngradeTitle}
                        </span>
                        <span className="hidden sm:inline text-slate-300">
                          {' '}
                          · {t.inspectionBay.contextLowDowngradeDesc}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          dismissLowDowngradeNotice();
                        }}
                        aria-label={t.inspectionBay.dismissNoticeLabel}
                        title={t.inspectionBay.dismissNoticeLabel}
                        className="viewer-focus-ring min-h-[36px] min-w-[36px] -mr-1 rounded-full hover:bg-[#244156] text-slate-300 hover:text-white flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null}

                  {measurementsClearedNotice && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="viewer-motion flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#99EEFF]/45 text-slate-100 text-[11px] font-mono-telemetry shadow-lg"
                    >
                      <Ruler className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
                      <span className="font-medium text-[#99EEFF]">{measurementsClearedNotice}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (measurementsClearedTimerRef.current !== null) {
                            window.clearTimeout(measurementsClearedTimerRef.current);
                            measurementsClearedTimerRef.current = null;
                          }
                          setMeasurementsClearedNotice(null);
                        }}
                        aria-label={t.inspectionBay.dismissNoticeLabel}
                        title={t.inspectionBay.dismissNoticeLabel}
                        className="viewer-focus-ring min-h-[32px] min-w-[32px] -mr-1 rounded-full hover:bg-[#244156] text-slate-300 hover:text-white flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {proceduralFallbackNotice && !isLoadingModel && !uploadError && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="viewer-motion flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#F57E00]/60 text-slate-100 text-[11px] font-mono-telemetry shadow-lg"
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                      <div className="min-w-0 leading-tight">
                        <span className="font-bold text-[#F57E00]">
                          {t.inspectionBay.proceduralFallbackTitle}
                        </span>
                        <span className="hidden sm:inline text-slate-300">
                          {' '}
                          · {proceduralFallbackNotice.fileName} — {t.inspectionBay.proceduralFallbackDesc}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          setProceduralFallbackNotice(null);
                        }}
                        aria-label={t.inspectionBay.dismissNoticeLabel}
                        title={t.inspectionBay.dismissNoticeLabel}
                        className="viewer-focus-ring min-h-[36px] min-w-[36px] -mr-1 rounded-full hover:bg-[#244156] text-slate-300 hover:text-white flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Hard WebGL Initialization Failure Fallback */}
              {webglError && (
                <div
                  data-canvas-ui="true"
                  className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#162937]/95 p-6 text-center"
                >
                  <div className="p-5 bg-[#244156]/90 border border-[#F57E00]/60 rounded-xl max-w-md space-y-3 shadow-2xl">
                    <div className="flex items-center justify-center gap-2 text-[#F57E00]">
                      <Activity className="w-5 h-5 animate-pulse motion-reduce:animate-none" />
                      <span className="font-heading font-bold text-sm tracking-wide">
                        {language === 'es'
                          ? 'AVISO: CONTEXTO GRÁFICO WEBGL'
                          : 'NOTICE: WEBGL GRAPHICS CONTEXT'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-mono-telemetry leading-relaxed">
                      {language === 'es'
                        ? 'No se pudo inicializar el acelerador gráfico WebGL en este dispositivo.'
                        : 'Could not initialize WebGL hardware graphics on this device.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="viewer-focus-ring min-h-[44px] px-4 py-2 bg-[#F57E00] hover:bg-[#ff8f1c] text-black font-heading font-bold text-xs rounded transition-all duration-150 shadow-lg cursor-pointer"
                    >
                      {language === 'es' ? 'REINICIAR VISOR 3D' : 'RESTART 3D VIEWER'}
                    </button>
                  </div>
                </div>
              )}

              {/* Pre-Load On-Demand Card (0 .glb bytes downloaded until user requests) */}
              {!hasRequestedModel &&
                !isLoadingModel &&
                !pendingHeavyConfirm &&
                !uploadedModelName &&
                !webglError && (
                  <div
                    data-canvas-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`absolute inset-0 z-20 flex items-center justify-center ${
                      isShortLandscape ? 'p-1.5' : 'p-2.5 sm:p-4'
                    } pointer-events-none`}
                  >
                    <div
                      className={`pointer-events-auto w-full ${
                        isShortLandscape
                          ? 'max-w-xs p-2.5 space-y-1.5'
                          : 'max-w-sm p-3 sm:p-5 space-y-1.5 sm:space-y-3'
                      } max-h-full overflow-hidden bg-[#0e1b24]/95 backdrop-blur-md border border-[#99EEFF]/45 clip-chamfer-45 shadow-[0_0_35px_rgba(9,18,24,0.85)] text-center`}
                    >
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#244156] border border-[#99EEFF]/30 text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#99EEFF] font-bold">
                        <Box className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F57E00]" />
                        <span>{t.inspectionBay.preloadZeroBytes}</span>
                      </div>
                      <div className="space-y-0.5 sm:space-y-1">
                        <h3 className={`font-heading font-bold text-white ${isShortLandscape ? 'text-xs' : 'text-sm sm:text-base'} truncate`}>
                          {activeModelTitle}
                        </h3>
                        <p className={`${isShortLandscape ? 'text-[10px]' : 'text-[11px]'} font-mono-telemetry text-slate-300 truncate`}>
                          {BLENDER_MODELS_REGISTRY[activeModelId]?.fileName} ·{' '}
                          <span className="text-[#F57E00] font-bold">
                            {formatFileSizeMb(
                              BLENDER_MODELS_REGISTRY[activeModelId]?.fileSizeBytes ?? null
                            )}
                          </span>
                        </p>
                      </div>
                      <p className="studio-hide-short-landscape text-[11px] sm:text-xs text-slate-300 leading-snug sm:leading-relaxed font-sans line-clamp-3">
                        {t.inspectionBay.preloadHint}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          void requestBuiltinModelLoad(activeModelId, isWireframe);
                        }}
                        className={`viewer-focus-ring w-full ${
                          isShortLandscape ? 'min-h-[32px] px-3 py-1 text-[11px]' : 'min-h-[40px] sm:min-h-[44px] px-4 py-2 text-xs'
                        } bg-[#99EEFF] hover:bg-white text-black font-heading font-bold rounded flex items-center justify-center gap-1.5 transition-colors duration-150 shadow-[0_0_18px_rgba(153,238,255,0.45)] cursor-pointer`}
                      >
                        <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>{t.inspectionBay.preloadLoadBtn}</span>
                      </button>
                    </div>
                  </div>
                )}

              {/* > 3 MB Mobile Confirmation Card before fetch() */}
              {pendingHeavyConfirm && (
                <div
                  data-canvas-ui="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-label={pendingHeavyConfirm.title}
                  className={`absolute inset-0 z-30 flex items-center justify-center bg-[#091218]/75 backdrop-blur-sm ${
                    isShortLandscape ? 'p-1.5' : 'p-2.5 sm:p-4'
                  } pointer-events-auto overflow-hidden`}
                >
                  <div
                    className={`w-full ${
                      isShortLandscape
                        ? 'max-w-xs p-2.5 space-y-1.5'
                        : 'max-w-sm p-3 sm:p-5 space-y-2 sm:space-y-3'
                    } max-h-full overflow-hidden bg-[#0e1b24]/98 border-2 border-[#F57E00]/75 clip-chamfer-45 shadow-[0_0_40px_rgba(0,0,0,0.9)] text-center`}
                  >
                    <div className="flex items-center justify-center gap-1.5 text-[#F57E00] font-mono-telemetry text-[11px] sm:text-xs font-bold">
                      <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      <span className="truncate">{pendingHeavyConfirm.title}</span>
                    </div>
                    <p className={`${isShortLandscape ? 'text-[11px]' : 'text-xs sm:text-sm'} font-heading font-bold text-white leading-snug`}>
                      {t.inspectionBay.heavyConfirmPrefix}{' '}
                      <span className="text-[#F57E00]">
                        {formatFileSizeMb(pendingHeavyConfirm.sizeBytes)}
                      </span>
                      . {t.inspectionBay.heavyConfirmSuffix}
                    </p>
                    {!isUltraShortLandscape && (
                      <p className="text-[10px] sm:text-[11px] font-mono-telemetry text-slate-300 leading-snug line-clamp-2">
                        {pendingHeavyConfirm.fileName} · {t.inspectionBay.heavyConfirmQuestion}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleCancelHeavyModel}
                        className={`viewer-focus-ring flex-1 ${
                          isShortLandscape ? 'min-h-[32px] text-[10px]' : 'min-h-[38px] sm:min-h-[42px] text-xs'
                        } px-3 py-1 rounded bg-[#244156] hover:bg-[#2d516b] text-slate-200 border border-[#99EEFF]/35 font-mono-telemetry font-bold cursor-pointer transition-colors duration-150`}
                      >
                        {t.inspectionBay.heavyCancelBtn}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmHeavyModel}
                        className={`viewer-focus-ring flex-1 ${
                          isShortLandscape ? 'min-h-[32px] text-[10px]' : 'min-h-[38px] sm:min-h-[42px] text-xs'
                        } px-3 py-1 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-heading font-bold cursor-pointer transition-colors duration-150 shadow-lg`}
                      >
                        {t.inspectionBay.heavyLoadBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading Overlay */}
              {isLoadingModel && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#162937]/85 backdrop-blur-sm pointer-events-none p-4 text-center">
                  <Activity className="w-10 h-10 text-[#F57E00] animate-spin motion-reduce:animate-none mb-3" />
                  <p className="text-sm font-heading font-bold text-white tracking-wide">
                    {t.inspectionBay.loadingTitle}
                  </p>
                  <p className="text-xs text-[#99EEFF] font-mono-telemetry mt-1">
                    {t.inspectionBay.loadingSubtitle}
                  </p>
                </div>
              )}

              {/* Upload Error Alert */}
              {uploadError && (
                <div
                  data-canvas-ui="true"
                  className={`absolute left-3 right-3 sm:left-4 sm:right-auto z-30 sm:max-w-sm bg-red-950/90 border border-red-500/50 p-3 rounded-lg text-xs text-red-200 flex items-start gap-2 shadow-2xl pointer-events-auto ${
                    isExpanded
                      ? 'top-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))]'
                      : 'top-3'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <span className="font-bold block">
                      {language === 'es' ? 'Error de Carga' : 'Upload Error'}
                    </span>
                    <span className="text-[11px] leading-tight break-words">{uploadError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadError(null)}
                    aria-label={language === 'es' ? 'Cerrar aviso' : 'Close notice'}
                    className="viewer-focus-ring min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center text-red-400 hover:text-white transition-colors duration-150 cursor-pointer"
                  >
                    <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Compact Single-Row Bottom Tactical Icon Bar (Mobile Portrait, Tablet <1024px & Short Landscape) */}
            {!isExpanded && !isStudioChromeHidden && (
              <div
                aria-label={language === 'es' ? 'Herramientas del visor 3D' : '3D Viewer Tools'}
                className="studio-compact-dock z-20 bg-[#0e1b24]/95 border-t border-[#99EEFF]/25 px-1.5 sm:px-3 py-1.5 sm:py-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pl-[max(0.375rem,env(safe-area-inset-left))] pr-[max(0.375rem,env(safe-area-inset-right))] items-center justify-around sm:justify-center gap-1 sm:gap-2 text-[9px] sm:text-[10px] font-mono-telemetry font-bold"
              >
                <button
                  type="button"
                  onClick={handleToggleWireframe}
                  aria-pressed={isWireframe}
                  className={`viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer ${
                    isWireframe
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full">WIRE</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    const next = !autoRotate;
                    setAutoRotate(next);
                    autoRotateRef.current = next;
                  }}
                  aria-pressed={autoRotate}
                  className={`viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer ${
                    autoRotate
                      ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
                  }`}
                >
                  <RotateCw
                    className={`w-4 h-4 shrink-0 ${autoRotate ? 'animate-spin motion-reduce:animate-none' : ''}`}
                    style={autoRotate ? { animationDuration: '4s' } : undefined}
                  />
                  <span className="truncate max-w-full">360°</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetCamera}
                  className="viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border bg-[#244156] text-slate-200 border-[#99EEFF]/30 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-[#99EEFF] shrink-0" />
                  <span className="truncate max-w-full">
                    {language === 'es' ? 'CENTRAR' : 'RESET'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    const next = !isMeasureMode;
                    isMeasureModeRef.current = next;
                    setIsMeasureMode(next);
                    if (!next) {
                      pendingPointRef.current = null;
                      setPendingMeasurePoint(null);
                    }
                  }}
                  aria-pressed={isMeasureMode}
                  className={`viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer ${
                    isMeasureMode
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
                  }`}
                >
                  <Ruler className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full">{t.inspectionBay.measureTool}</span>
                </button>

                {pendingMeasurePoint ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      pendingPointRef.current = null;
                      setPendingMeasurePoint(null);
                    }}
                    className="viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border bg-red-950/80 text-red-200 border-red-400/60 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer"
                  >
                    <X className="w-4 h-4 text-red-300 shrink-0" />
                    <span className="truncate max-w-full">
                      {language === 'es' ? 'P1' : 'CNCL'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeExplodedCount < 2) {
                        setIsMorePanelOpen(true);
                        return;
                      }
                      handleToggleExplodedView();
                    }}
                    aria-disabled={activeExplodedCount < 2}
                    aria-pressed={isExplodedView}
                    title={
                      activeExplodedCount < 2
                        ? language === 'es'
                          ? 'Este modelo no tiene piezas separadas'
                          : 'This model has no separable parts'
                        : language === 'es'
                          ? 'Vista explosionada'
                          : 'Exploded view'
                    }
                    className={`viewer-focus-ring min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer ${
                      activeExplodedCount < 2
                        ? 'bg-[#244156]/45 text-slate-500 border-slate-600/40'
                        : isExplodedView
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
                    }`}
                  >
                    <Split className="w-4 h-4 shrink-0" />
                    <span className="truncate max-w-full">
                      {language === 'es' ? 'DESPIECE' : 'EXPLD'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setIsTelemetryOpen(false);
                    setIsMorePanelOpen(true);
                  }}
                  aria-expanded={isMorePanelOpen}
                  className={`viewer-focus-ring relative min-h-[42px] min-w-[40px] flex-1 max-w-[68px] sm:max-w-[116px] px-1 sm:px-2.5 py-1 rounded border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors duration-150 cursor-pointer ${
                    isMorePanelOpen
                      ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/45'
                  }`}
                >
                  <Sliders className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full">
                    {language === 'es' ? 'MÁS' : 'MORE'}
                  </span>
                  {(isExplodedView || visibleMeasurements.length > 0) && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#F57E00]" />
                  )}
                </button>
              </div>
            )}

            {/* Compact Single-Row Desktop Bottom Toolbar (NORMAL & TEATRO only) */}
            {!isExpanded && !isStudioChromeHidden && (
              <ViewerToolbar
                language={language}
                isWireframe={isWireframe}
                onToggleWireframe={handleToggleWireframe}
                autoRotate={autoRotate}
                onToggleAutoRotate={() => {
                  soundEngine.playClickSound();
                  const next = !autoRotate;
                  setAutoRotate(next);
                  autoRotateRef.current = next;
                }}
                onResetCamera={handleResetCamera}
                isMeasureMode={isMeasureMode}
                measureLabel={t.inspectionBay.measureTool}
                onToggleMeasure={() => {
                  soundEngine.playClickSound();
                  const next = !isMeasureMode;
                  isMeasureModeRef.current = next;
                  setIsMeasureMode(next);
                  if (!next) {
                    pendingPointRef.current = null;
                    setPendingMeasurePoint(null);
                  }
                }}
                isExplodedView={isExplodedView}
                activeExplodedCount={activeExplodedCount}
                onToggleExplodedView={handleToggleExplodedView}
                exposure={exposure}
                exposureLabel={t.inspectionBay.exposure}
                onChangeExposure={(val) => {
                  setExposure(val);
                  if (sceneRefs.current.renderer) {
                    sceneRefs.current.renderer.toneMappingExposure = val;
                  }
                }}
                modelYawDeg={modelYawDeg}
                onRotateYaw90={handleRotateYaw90}
                onGroundModel={handleGroundModelAction}
                unitSystem={unitSystem}
                showHumanComparison={showHumanComparison}
                onToggleHumanComparison={() => {
                  soundEngine.playClickSound();
                  setShowHumanComparison((prev) => !prev);
                }}
                showSkyscraperComparison={showSkyscraperComparison}
                onToggleSkyscraperComparison={() => {
                  soundEngine.playClickSound();
                  setShowSkyscraperComparison((prev) => !prev);
                }}
              />
            )}

            {/* Compact Vertical Human 3D Pivot Control Panel docked on the RIGHT side of the 3D viewport */}
            {showHumanComparison && !isStudioChromeHidden && !isMeasureMode && (
              <div
                data-canvas-ui="true"
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute z-20 ${
                  (isExpanded || isTheaterMode) && isTelemetryOpen
                    ? 'right-3 sm:right-[21rem] top-14'
                    : isShortLandscape
                      ? 'right-2 top-2'
                      : 'right-3 top-1/2 -translate-y-1/2'
                } w-[114px] flex flex-col gap-1 p-1.5 rounded-lg bg-[#0e1b24]/92 backdrop-blur-md border border-[#99EEFF]/45 shadow-2xl font-mono-telemetry text-[10px] max-h-[calc(100%-6rem)] overflow-y-auto`}
                role="toolbar"
                aria-orientation="vertical"
                aria-label={
                  language === 'es'
                    ? 'Pivote 3D de la figura humana'
                    : 'Human figure 3D pivot'
                }
              >
                <div className="flex flex-col gap-0.5 pb-1 mb-0.5 border-b border-[#99EEFF]/25 text-[#99EEFF]">
                  <span className="inline-flex items-center gap-1 font-bold text-[10px]">
                    <User className="w-3 h-3 text-[#F57E00] shrink-0" aria-hidden="true" />
                    <span>{formatHumanHeightBadge(unitSystem)}</span>
                  </span>
                  {Math.abs(humanElevationMeters) >= 0.005 && (
                    <span className="text-[9px] text-slate-300 tabular-nums leading-none">
                      Y: {formatClearance(humanElevationMeters, unitSystem)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setHumanTransformMode('translate');
                    setIsHumanGizmoVisible(true);
                  }}
                  aria-pressed={isHumanGizmoVisible && humanTransformMode === 'translate'}
                  className={`viewer-focus-ring w-full px-2 py-1 rounded font-bold border inline-flex items-center justify-start gap-1.5 transition-colors cursor-pointer ${
                    isHumanGizmoVisible && humanTransformMode === 'translate'
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/30 hover:bg-[#244156] hover:text-white'
                  }`}
                >
                  <Move className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'Mover' : 'Move'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setHumanTransformMode('rotate');
                    setIsHumanGizmoVisible(true);
                  }}
                  aria-pressed={isHumanGizmoVisible && humanTransformMode === 'rotate'}
                  className={`viewer-focus-ring w-full px-2 py-1 rounded font-bold border inline-flex items-center justify-start gap-1.5 transition-colors cursor-pointer ${
                    isHumanGizmoVisible && humanTransformMode === 'rotate'
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/30 hover:bg-[#244156] hover:text-white'
                  }`}
                >
                  <RotateCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'Rotar' : 'Rotate'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    setIsHumanGizmoVisible((prev) => !prev);
                  }}
                  aria-pressed={isHumanGizmoVisible}
                  title={
                    language === 'es'
                      ? 'Mostrar u ocultar manipulador 3D'
                      : 'Show or hide 3D gizmo'
                  }
                  className={`viewer-focus-ring w-full px-2 py-1 rounded font-bold border inline-flex items-center justify-start gap-1.5 transition-colors cursor-pointer ${
                    isHumanGizmoVisible
                      ? 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/55 hover:text-white'
                      : 'bg-[#091218] text-slate-400 border-slate-600 hover:text-white'
                  }`}
                >
                  <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'Pivote' : 'Pivot'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGroundHumanComparison}
                  title={
                    language === 'es'
                      ? 'Apoyar la base de la figura en y = 0'
                      : 'Seat figure base on y = 0'
                  }
                  className="viewer-focus-ring w-full px-2 py-1 rounded font-bold border bg-[#162937] text-emerald-300 border-emerald-500/40 hover:bg-emerald-950/70 hover:text-emerald-200 inline-flex items-center justify-start gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowDownToLine className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'Apoyar' : 'Ground'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetHumanComparison}
                  title={
                    language === 'es'
                      ? 'Restablecer posición y rotación de la figura'
                      : 'Reset figure position and rotation'
                  }
                  className="viewer-focus-ring w-full px-2 py-1 rounded font-bold border bg-[#162937] text-slate-200 border-[#99EEFF]/30 hover:bg-[#244156] hover:text-white inline-flex items-center justify-start gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'Restablecer' : 'Reset'}</span>
                </button>
              </div>
            )}

            {/* Unified Collapsible Telemetry Drawer (active in Expanded or Theater Mode) */}
            {(isExpanded || isTheaterMode) && (
              <TelemetryDrawer
                isExpanded={isExpanded}
                isOpen={isTelemetryOpen}
                onClose={() => setIsTelemetryOpen(false)}
                perfStats={perfStats}
                onPointerInsideChange={setIsPointerInsideControls}
                sections={{
                  metrics: telemetryMetricsNode,
                  audit: telemetryAuditNode,
                  validator: telemetryValidatorNode
                }}
              >
                {telemetryBodyContent}
              </TelemetryDrawer>
            )}

            {/* Responsive More Tools Drawer */}
            <MoreToolsDrawer
              isExpanded={isExpanded}
              isOpen={isMorePanelOpen}
              onClose={() => setIsMorePanelOpen(false)}
              onPointerInsideChange={setIsPointerInsideControls}
              autoRotate={autoRotate}
              onToggleAutoRotate={() => {
                soundEngine.playClickSound();
                const next = !autoRotate;
                setAutoRotate(next);
                autoRotateRef.current = next;
              }}
              onResetCamera={handleResetCamera}
              exposure={exposure}
              onExposureChange={(val) => {
                setExposure(val);
                if (sceneRefs.current.renderer) {
                  sceneRefs.current.renderer.toneMappingExposure = val;
                }
              }}
              activeExplodedCount={activeExplodedCount}
              isExplodedView={isExplodedView}
              onToggleExplodedView={handleToggleExplodedView}
              explodeFactor={explodeFactor}
              onExplodeFactorChange={handleExplodeSliderChange}
              autoExplode={autoExplode}
              onToggleAutoExplode={handleToggleAutoExplode}
              showGuideLines={showGuideLines}
              onToggleGuideLines={() => setShowGuideLines(!showGuideLines)}
              activeModelId={activeModelId}
              isDecomposedStructure={isDecomposedStructure}
              onToggleDecomposedStructure={() => {
                if (activeModelId === 'FUSION_CORE') {
                  handleToggleApartmentDecomposed(!isDecomposedStructure);
                } else {
                  handleTogglePhoneDecomposed(!isDecomposedStructure);
                }
              }}
              isMeasureMode={isMeasureMode}
              visibleMeasurementsCount={visibleMeasurements.length}
              hasPendingMeasurePoint={Boolean(pendingMeasurePoint)}
              onCancelPendingMeasure={() => {
                soundEngine.playClickSound();
                pendingPointRef.current = null;
                setPendingMeasurePoint(null);
              }}
              onClearMeasurements={() => {
                soundEngine.playClickSound();
                pendingPointRef.current = null;
                setPendingMeasurePoint(null);
                clearMeasurements(activeModelKey);
              }}
              onOpenBrief={() => {
                soundEngine.playClickSound();
                setIsBriefModalOpen(true);
              }}
              onUploadClick={() => fileInputRef.current?.click()}
            />

            </div>
            {/* END CENTER STUDIO PANEL */}

            {/* RIGHT STUDIO PANEL: Educational & Technical Inspector */}
            {!isExpanded && !isStudioChromeHidden && (
              <div
                className={
                  mobileStudioTab === 'inspector'
                    ? `${isTheaterMode || isShortLandscape ? '' : 'lg:static lg:p-0 lg:bg-transparent lg:flex'} absolute inset-0 z-30 flex flex-col ${isShortLandscape ? 'p-1.5' : 'p-2'} bg-[#091218] min-h-0 overflow-hidden`
                    : `${isTheaterMode || isShortLandscape ? 'hidden' : 'hidden lg:flex'} flex-col min-h-0 overflow-hidden`
                }
              >
                <StudioInspectorPanel
                  activeTab={inspectorTab}
                  onTabChange={setInspectorTab}
                  activeModelId={activeModelId}
                  activeModelTitle={activeModelTitle}
                  activeModelCategory={activeModelCategory}
                  activeModelDescription={activeModelDescription}
                  uploadedModelName={isCustomUpload ? uploadedModelName : null}
                  hasRequestedModel={hasRequestedModel}
                  isLoadingModel={isLoadingModel}
                  parts={inspectedParts}
                  selectedPartId={selectedPartId}
                  hoveredPartId={hoveredPartId}
                  onSelectPart={(id, focus) => handleSelectPart(id, focus)}
                  onHoverPart={handleHoverPart}
                  onFramePart={(id) => {
                    framePartById(id);
                    if (
                      typeof window !== 'undefined' &&
                      (window.innerWidth < 1024 || isShortLandscape)
                    ) {
                      onMobileStudioTabChange?.('viewer');
                    }
                  }}
                  activeExplodedCount={activeExplodedCount}
                  isExplodedView={isExplodedView}
                  onToggleExplodedView={handleToggleExplodedView}
                  explodeFactor={explodeFactor}
                  onExplodeFactorChange={handleExplodeSliderChange}
                  autoExplode={autoExplode}
                  onToggleAutoExplode={handleToggleAutoExplode}
                  showGuideLines={showGuideLines}
                  onToggleGuideLines={() => setShowGuideLines(!showGuideLines)}
                  isDecomposedStructure={isDecomposedStructure}
                  onToggleDecomposedStructure={() => {
                    if (activeModelId === 'FUSION_CORE') {
                      handleToggleApartmentDecomposed(!isDecomposedStructure);
                    } else {
                      handleTogglePhoneDecomposed(!isDecomposedStructure);
                    }
                  }}
                  isMeasureMode={isMeasureMode}
                  onToggleMeasureMode={() => {
                    soundEngine.playClickSound();
                    const next = !isMeasureMode;
                    isMeasureModeRef.current = next;
                    setIsMeasureMode(next);
                    if (!next) {
                      pendingPointRef.current = null;
                      setPendingMeasurePoint(null);
                    } else if (
                      typeof window !== 'undefined' &&
                      (window.innerWidth < 1024 || isShortLandscape)
                    ) {
                      onMobileStudioTabChange?.('viewer');
                    }
                  }}
                  visibleMeasurements={visibleMeasurements}
                  pendingMeasurePoint={
                    pendingMeasurePoint ? pendingMeasurePoint.rootPointMeters : null
                  }
                  onCancelPendingMeasure={() => {
                    soundEngine.playClickSound();
                    pendingPointRef.current = null;
                    setPendingMeasurePoint(null);
                  }}
                  onRemoveMeasurement={removeMeasurement}
                  onClearMeasurements={() => {
                    soundEngine.playClickSound();
                    pendingPointRef.current = null;
                    setPendingMeasurePoint(null);
                    clearMeasurements(activeModelKey);
                  }}
                  perfStats={perfStats}
                  auditVerdictLabel={getStatusLabel(auditEvaluation.globalVerdict)}
                  auditVerdictTone={getStatusTone(auditEvaluation.globalVerdict)}
                  telemetryBodyContent={telemetryBodyContent}
                  onOpenBlenderTutorial={() => setIsBlenderTutorialOpen(true)}
                />
              </div>
            )}

            {/* Blender GLB Exploded View Tutorial Modal (Zero-Scroll Desktop Grid + Compact Stepper) */}
            {isBlenderTutorialOpen && (() => {
              const tutorialSteps = [
                {
                  num: '01',
                  tabEs: 'Separar Piezas',
                  tabEn: 'Split Parts',
                  titleEs: 'Separa cada pieza como objeto independiente',
                  titleEn: 'Keep functional parts as separate mesh objects',
                  descEs:
                    'En lugar de unir todo con Ctrl+J, mantén sub-ensambles lógicos (ej. head, torso, buttons) con orígenes centrados.',
                  descEn:
                    'Instead of joining everything with Ctrl+J, keep logical sub-assemblies (e.g. head, torso, buttons) with centered origins.'
                },
                {
                  num: '02',
                  tabEs: 'Nombrar Nodos',
                  tabEn: 'Name Nodes',
                  titleEs: 'Nombra nodos con claridad en el Outliner',
                  titleEn: 'Name nodes clearly in the Outliner',
                  descEs:
                    'El inspector identifica piezas clicables por nombre de malla/nodo y las enlaza a la ficha educativa.',
                  descEn:
                    'The inspector matches clickable 3D parts by mesh/node name and links them to educational cards.'
                },
                {
                  num: '03',
                  tabEs: 'GLB + DRACO',
                  tabEn: 'GLB + DRACO',
                  titleEs: 'Exporta a GLB 2.0 + compresión DRACO',
                  titleEn: 'Export as glTF Binary (.glb) + DRACO',
                  descEs:
                    'Activa Compression en Blender glTF 2.0 Exporter y arrastra tu archivo directo al visor para auditarlo contra perfiles Khronos.',
                  descEn:
                    'Enable DRACO compression in Blender glTF 2.0 Exporter and drop your file directly into the viewport for live Khronos auditing.'
                }
              ] as const;
              const currentTut = tutorialSteps[tutorialStep];

              return (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={t.inspectionBay.tutorialTitle}
                  onClick={() => setIsBlenderTutorialOpen(false)}
                  className="studio-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#091218]/85 backdrop-blur-md p-2.5 sm:p-4 overflow-hidden"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`studio-modal-shell w-full max-w-2xl max-h-[calc(100dvh-1rem)] bg-[#0e1b24] border-2 border-[#99EEFF]/50 clip-chamfer-45 ${
                      isShortLandscape ? 'p-2.5 gap-1.5' : 'p-3.5 sm:p-5 gap-3'
                    } shadow-2xl flex flex-col justify-between text-xs overflow-hidden`}
                  >
                    <div
                      className={`studio-modal-header shrink-0 flex items-center justify-between gap-2 border-b border-[#99EEFF]/20 ${
                        isShortLandscape ? 'pb-1.5' : 'pb-2.5'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[#F57E00] font-heading font-bold text-xs sm:text-sm min-w-0">
                        <HelpCircle className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t.inspectionBay.tutorialTitle}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsBlenderTutorialOpen(false)}
                        aria-label={t.inspectionBay.closeTutorial}
                        className={`viewer-focus-ring ${
                          isShortLandscape ? 'min-h-[28px] min-w-[28px]' : 'min-h-[36px] min-w-[36px]'
                        } rounded bg-[#244156] hover:bg-[#F57E00] hover:text-black text-slate-200 flex items-center justify-center shrink-0 cursor-pointer`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Desktop 3-Column Row */}
                    <div className="studio-full-dock min-h-0">
                      <div className="w-full grid grid-cols-3 gap-3 min-h-0">
                        {tutorialSteps.map((step) => (
                          <div
                            key={step.num}
                            className="p-3 rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 space-y-1.5 flex flex-col"
                          >
                            <span className="text-[10px] font-mono-telemetry font-bold text-[#F57E00]">
                              PASO {step.num}
                            </span>
                            <strong className="text-[#99EEFF] text-xs font-heading leading-snug">
                              {language === 'es' ? step.titleEs : step.titleEn}
                            </strong>
                            <p className="text-slate-200 text-[11px] leading-relaxed">
                              {language === 'es' ? step.descEs : step.descEn}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Compact Interactive 3-Step Switcher (Mobile & Short Landscape) */}
                    <div className={`studio-compact-dock flex-col ${isShortLandscape ? 'gap-1.5' : 'gap-2.5'} min-h-0 flex-1 overflow-hidden justify-center`}>
                      <div className="grid grid-cols-3 gap-1.5 font-mono-telemetry text-[10px] shrink-0">
                        {tutorialSteps.map((step, idx) => (
                          <button
                            key={step.num}
                            type="button"
                            onClick={() => setTutorialStep(idx as 0 | 1 | 2)}
                            className={`viewer-focus-ring ${
                              isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[34px] text-[10px]'
                            } px-2 rounded font-bold border truncate cursor-pointer ${
                              tutorialStep === idx
                                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                                : 'bg-[#162937] text-slate-300 border-[#99EEFF]/25'
                            }`}
                          >
                            {step.num}. {language === 'es' ? step.tabEs : step.tabEn}
                          </button>
                        ))}
                      </div>
                      <div
                        className={`${
                          isShortLandscape ? 'p-2 space-y-1' : 'p-3 space-y-1.5'
                        } rounded-lg bg-[#162937]/85 border border-[#99EEFF]/25 overflow-hidden`}
                      >
                        <strong className={`text-[#99EEFF] ${isShortLandscape ? 'text-[11px]' : 'text-xs'} font-heading block`}>
                          {language === 'es' ? currentTut.titleEs : currentTut.titleEn}
                        </strong>
                        <p className={`text-slate-200 ${isShortLandscape ? 'text-[10px] leading-snug line-clamp-3' : 'text-[11px] leading-relaxed'}`}>
                          {language === 'es' ? currentTut.descEs : currentTut.descEn}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsBlenderTutorialOpen(false)}
                      className={`viewer-focus-ring shrink-0 w-full ${
                        isShortLandscape ? 'min-h-[32px] py-1 text-[11px]' : 'min-h-[40px] py-1.5 text-xs'
                      } px-4 rounded bg-[#99EEFF] hover:bg-white text-black font-heading font-bold cursor-pointer`}
                    >
                      {t.inspectionBay.closeTutorial}
                    </button>
                  </div>
                </div>
              );
            })()}

            {isBriefModalOpen && (
              <Suspense
                fallback={
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091218]/75 backdrop-blur-sm pointer-events-none">
                    <div className="px-4 py-2 rounded border border-[#99EEFF]/35 bg-[#0e1b24]/95 text-[#99EEFF] font-mono-telemetry text-xs flex items-center gap-2 shadow-xl">
                      <Activity className="w-4 h-4 text-[#F57E00] animate-spin motion-reduce:animate-none" />
                      <span>{t.inspectionBay.suspenseModalLoading}</span>
                    </div>
                  </div>
                }
              >
                <ClientBriefModal
                  isOpen={isBriefModalOpen}
                  selectedBriefId={selectedBriefId}
                  selectedPresetId={selectedBriefPresetId}
                  onSelectBrief={setSelectedBriefId}
                  onSelectPreset={setSelectedBriefPresetId}
                  onClose={() => setIsBriefModalOpen(false)}
                  catalogModels={briefCatalogChoices}
                  activeModelId={activeModelId}
                  uploadedModelName={uploadedModelName}
                  isLoadingModel={isLoadingModel}
                  liveMetrics={{
                    fileSizeBytes: stats.fileSizeBytes,
                    triangles: stats.triangles,
                    drawCalls: stats.drawCalls,
                    maxTextureResolution: stats.maxTextureResolution,
                    gltfErrors: gltfErrorsMetric
                  }}
                  topologyProbe={stats.topology}
                  dimensionsMeters={stats.dimensionsMeters}
                  gltfValidationStatus={validationState.status}
                  canRunGltfValidate={Boolean(latestAssetBufferRef.current?.buffer)}
                  onSelectCatalogModel={handleModelSelect}
                  onTriggerGltfValidate={handleManualValidate}
                  onOpenInAuditReport={handleOpenBriefInReport}
                  shareUrl={buildShareUrl(selectedBriefId, selectedBriefPresetId)}
                />
              </Suspense>
            )}
            {activeReport && (
              <Suspense
                fallback={
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091218]/75 backdrop-blur-sm pointer-events-none">
                    <div className="px-4 py-2 rounded border border-[#99EEFF]/35 bg-[#0e1b24]/95 text-[#99EEFF] font-mono-telemetry text-xs flex items-center gap-2 shadow-xl">
                      <Activity className="w-4 h-4 text-[#F57E00] animate-spin motion-reduce:animate-none" />
                      <span>{t.inspectionBay.suspenseModalLoading}</span>
                    </div>
                  </div>
                }
              >
                <AuditReportModal report={activeReport} onClose={() => setActiveReport(null)} />
              </Suspense>
            )}
          </div>
        );
      }}
    </ExpandableViewer>
  );
};

export default IguanaInspectionBay;

