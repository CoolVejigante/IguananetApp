/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * InspectionBayOverlays: Modular YouTube-style Expanded HUD Chrome,
 * Collapsible Telemetry Drawer (lateral on desktop, bottom sheet on mobile),
 * and Responsive Secondary Viewer Tools Drawer.
 */

import React from 'react';
import {
  Briefcase,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gauge,
  Layers,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Ruler,
  Sliders,
  Smartphone,
  Split,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { QualitySelectionMode, QualityTier } from '../quality/qualityProfiles';
import { BuiltinModelId } from '../models/registry';

interface TelemetryDrawerProps {
  isExpanded: boolean;
  isOpen: boolean;
  onClose: () => void;
  perfStats: { fps: number; frameTimeMs: number };
  onPointerInsideChange: (inside: boolean) => void;
  children: React.ReactNode;
}

export const TelemetryDrawer: React.FC<TelemetryDrawerProps> = ({
  isExpanded,
  isOpen,
  onClose,
  perfStats,
  onPointerInsideChange,
  children
}) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const fpsBadgeClass =
    perfStats.fps >= 55
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : perfStats.fps >= 30
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
        : 'bg-red-500/20 text-red-300 border-red-500/40';

  return (
    <>
      {/* >= 640px Lateral Collapsible Drawer */}
      <aside
        data-canvas-ui="true"
        aria-label={t.inspectionBay.telemetryDrawerTitle}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={() => onPointerInsideChange(true)}
        onPointerLeave={() => onPointerInsideChange(false)}
        className={`viewer-motion hidden sm:flex flex-col absolute w-80 md:w-[340px] z-30 bg-[#0e1b24]/95 backdrop-blur-md border border-[#99EEFF]/40 rounded-xl shadow-2xl pointer-events-auto overflow-hidden ${
          isExpanded
            ? 'top-[max(4rem,calc(env(safe-area-inset-top)+3.75rem))] bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.5rem))] right-[max(0.75rem,env(safe-area-inset-right))]'
            : 'top-3 bottom-16 right-3'
        }`}
      >
        <div className="px-3.5 py-2.5 border-b border-[#99EEFF]/20 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-4 h-4 text-[#F57E00] shrink-0" />
            <span className="font-heading font-bold text-white text-[11px] truncate">
              {t.inspectionBay.telemetryDrawerTitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono-telemetry border whitespace-nowrap ${fpsBadgeClass}`}
            >
              {perfStats.fps} FPS · {perfStats.frameTimeMs.toFixed(1)} ms
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onClose();
              }}
              aria-label={t.inspectionBay.closeTelemetryTooltip}
              title={t.inspectionBay.closeTelemetryTooltip}
              className="viewer-focus-ring min-h-[36px] min-w-[36px] rounded bg-[#244156] hover:bg-[#2d516b] text-[#99EEFF] border border-[#99EEFF]/35 flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div
          data-scrollable-drawer="true"
          className="overflow-y-auto overscroll-contain touch-pan-y p-3.5 text-xs space-y-2.5 flex-1"
        >
          {children}
        </div>
      </aside>

      {/* < 640px Mobile Bottom Sheet */}
      <div
        onClick={onClose}
        className={`sm:hidden ${isExpanded ? 'absolute' : 'fixed'} inset-0 z-40 bg-black/60 backdrop-blur-[2px]`}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.inspectionBay.telemetryDrawerTitle}
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={() => onPointerInsideChange(true)}
        onPointerLeave={() => onPointerInsideChange(false)}
        className={`sm:hidden ${isExpanded ? 'absolute' : 'fixed'} inset-x-0 bottom-0 z-50 max-h-[82dvh] flex flex-col bg-[#0e1b24]/98 border-t-2 border-[#99EEFF]/50 rounded-t-2xl shadow-[0_-12px_40px_rgba(0,0,0,0.85)] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]`}
      >
        <div className="w-10 h-1 bg-[#99EEFF]/35 rounded-full mx-auto mt-2.5 shrink-0" />
        <div className="px-4 py-2.5 border-b border-[#99EEFF]/20 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-4 h-4 text-[#F57E00] shrink-0" />
            <span className="font-heading font-bold text-white text-xs truncate">
              {t.inspectionBay.telemetryDrawerTitle}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono-telemetry border whitespace-nowrap shrink-0 ${fpsBadgeClass}`}
            >
              {perfStats.fps} FPS · {perfStats.frameTimeMs.toFixed(1)} ms
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              onClose();
            }}
            aria-label={t.inspectionBay.closeTelemetryTooltip}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] rounded-lg bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/35 flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div
          data-scrollable-drawer="true"
          className="overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-3 text-xs"
        >
          {children}
        </div>
      </div>
    </>
  );
};

interface MoreToolsDrawerProps {
  isExpanded: boolean;
  isOpen: boolean;
  onClose: () => void;
  onPointerInsideChange: (inside: boolean) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  exposure: number;
  onExposureChange: (val: number) => void;
  activeExplodedCount: number;
  isExplodedView: boolean;
  onToggleExplodedView: () => void;
  explodeFactor: number;
  onExplodeFactorChange: (val: number) => void;
  autoExplode: boolean;
  onToggleAutoExplode: () => void;
  showGuideLines: boolean;
  onToggleGuideLines: () => void;
  activeModelId: BuiltinModelId;
  isDecomposedStructure: boolean;
  onToggleDecomposedStructure: () => void;
  isMeasureMode: boolean;
  visibleMeasurementsCount: number;
  hasPendingMeasurePoint: boolean;
  onCancelPendingMeasure: () => void;
  onClearMeasurements: () => void;
  onOpenBrief: () => void;
  onUploadClick: () => void;
}

export const MoreToolsDrawer: React.FC<MoreToolsDrawerProps> = ({
  isExpanded,
  isOpen,
  onClose,
  onPointerInsideChange,
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
  exposure,
  onExposureChange,
  activeExplodedCount,
  isExplodedView,
  onToggleExplodedView,
  explodeFactor,
  onExplodeFactorChange,
  autoExplode,
  onToggleAutoExplode,
  showGuideLines,
  onToggleGuideLines,
  activeModelId,
  isDecomposedStructure,
  onToggleDecomposedStructure,
  isMeasureMode,
  visibleMeasurementsCount,
  hasPendingMeasurePoint,
  onCancelPendingMeasure,
  onClearMeasurements,
  onOpenBrief,
  onUploadClick
}) => {
  const { language, t } = useLanguage();

  if (!isOpen) return null;

  return (
    <>
      <div
        onClick={onClose}
        className={`${isExpanded ? 'absolute' : 'fixed lg:hidden'} inset-0 z-40 bg-black/60 backdrop-blur-[2px]`}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={language === 'es' ? 'Herramientas del Visor' : 'Viewer Tools'}
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={() => onPointerInsideChange(true)}
        onPointerLeave={() => onPointerInsideChange(false)}
        className={`${
          isExpanded
            ? 'absolute inset-x-0 bottom-0 sm:inset-x-auto sm:bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:right-[max(0.75rem,env(safe-area-inset-right))] sm:w-96 sm:rounded-xl sm:border'
            : 'fixed lg:hidden inset-x-0 bottom-0 sm:inset-x-auto sm:right-3 sm:bottom-3 sm:w-96 sm:rounded-xl sm:border'
        } z-50 max-h-[82dvh] flex flex-col bg-[#0e1b24]/98 border-t-2 border-[#99EEFF]/50 rounded-t-2xl shadow-[0_-12px_40px_rgba(0,0,0,0.85)] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]`}
      >
        <div className="w-10 h-1 bg-[#99EEFF]/35 rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />
        <div className="px-4 py-2.5 border-b border-[#99EEFF]/20 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sliders className="w-4 h-4 text-[#F57E00] shrink-0" />
            <span className="font-heading font-bold text-white text-xs truncate">
              {language === 'es' ? 'HERRAMIENTAS DEL VISOR' : 'VIEWER TOOLS'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'es' ? 'Cerrar herramientas' : 'Close tools'}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] rounded-lg bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/35 flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          data-scrollable-drawer="true"
          className="overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-4 text-xs"
        >
          {/* 360° & Reset Camera */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              className={`viewer-focus-ring min-h-[44px] px-3 py-2 rounded border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                autoRotate
                  ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                  : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
              }`}
            >
              <RotateCw
                className={`w-4 h-4 shrink-0 ${autoRotate ? 'animate-spin motion-reduce:animate-none' : ''}`}
                style={autoRotate ? { animationDuration: '4s' } : undefined}
              />
              <span>360° [{autoRotate ? 'ON' : 'OFF'}]</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetCamera();
                onClose();
              }}
              className="viewer-focus-ring min-h-[44px] px-3 py-2 rounded bg-[#244156] hover:bg-[#2e526d] text-slate-200 border border-[#99EEFF]/30 font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#99EEFF] shrink-0" />
              <span>{language === 'es' ? 'CENTRAR' : 'RESET'}</span>
            </button>
          </div>

          {/* Exposure Slider */}
          <div className="p-3 rounded-lg bg-[#162937]/90 border border-[#99EEFF]/25 space-y-2">
            <div className="flex items-center justify-between font-mono-telemetry text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                <Sun className="w-4 h-4 text-[#F57E00]" />
                <span>{language === 'es' ? 'EXPOSICIÓN PBR (EXP)' : 'PBR EXPOSURE (EXP)'}</span>
              </span>
              <span className="text-[#99EEFF] font-bold">{exposure.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="2.2"
              step="0.1"
              value={exposure}
              aria-label={t.inspectionBay.exposure}
              onChange={(e) => onExposureChange(parseFloat(e.target.value))}
              className="viewer-focus-ring w-full h-8 touch-none accent-[#F57E00]"
            />
          </div>

          {/* Exploded View Controls */}
          <div className="p-3 rounded-lg bg-[#162937]/90 border border-[#99EEFF]/25 space-y-3">
            <button
              type="button"
              onClick={onToggleExplodedView}
              disabled={activeExplodedCount < 2}
              className={`viewer-focus-ring w-full min-h-[44px] px-3 py-2 rounded flex items-center justify-between font-mono-telemetry font-bold border transition-all duration-150 ${
                activeExplodedCount < 2
                  ? 'bg-[#244156]/40 text-slate-500 border-slate-600/40 cursor-not-allowed'
                  : isExplodedView
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#244156] text-slate-100 border-[#99EEFF]/35 cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-2">
                <Split className="w-4 h-4" />
                <span>{language === 'es' ? 'VISTA EXPLOSIONADA' : 'EXPLODED VIEW'}</span>
              </span>
              <span>{activeExplodedCount > 0 ? `[${activeExplodedCount}]` : '[1]'}</span>
            </button>

            {activeExplodedCount < 2 && (
              <p className="text-[11px] font-mono-telemetry text-slate-400">
                {language === 'es'
                  ? 'Modelo de una sola malla; sin piezas separables.'
                  : 'Single-mesh model; no separable parts.'}
              </p>
            )}

            {isExplodedView && (
              <div className="space-y-2.5 pt-2 border-t border-[#F57E00]/30">
                <div className="flex items-center justify-between font-mono-telemetry text-[11px]">
                  <span className="text-[#F57E00] font-bold">
                    {language === 'es' ? 'FACTOR DE DESPIECE' : 'EXPLOSION FACTOR'}
                  </span>
                  <span className="text-[#99EEFF] font-bold">
                    {Math.round(explodeFactor * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={explodeFactor}
                  aria-label={t.inspectionBay.explosionDistance}
                  onChange={(e) => onExplodeFactorChange(parseFloat(e.target.value))}
                  className="viewer-focus-ring w-full h-8 touch-none accent-[#F57E00]"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onToggleAutoExplode}
                    className={`viewer-focus-ring min-h-[44px] flex-1 px-3 py-2 rounded text-[11px] font-mono-telemetry font-bold border flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                      autoExplode
                        ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                        : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
                    }`}
                  >
                    {autoExplode ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>AUTO</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleGuideLines}
                    className={`viewer-focus-ring min-h-[44px] flex-1 px-3 py-2 rounded text-[11px] font-mono-telemetry font-bold border transition-colors duration-150 cursor-pointer ${
                      showGuideLines
                        ? 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/50'
                        : 'bg-[#244156]/50 text-slate-400 border-slate-600/40'
                    }`}
                  >
                    CAD
                  </button>
                  {(activeModelId === 'FUSION_CORE' || activeModelId === 'TERMINAL') && (
                    <button
                      type="button"
                      onClick={onToggleDecomposedStructure}
                      className={`viewer-focus-ring min-h-[44px] w-full px-3 py-2 rounded text-[11px] font-mono-telemetry font-bold border flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                        isDecomposedStructure
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#244156] text-slate-200 border-[#99EEFF]/35'
                      }`}
                    >
                      <Boxes className="w-3.5 h-3.5" />
                      <span>
                        {isDecomposedStructure
                          ? language === 'es'
                            ? 'MODO CAPAS'
                            : 'LAYERS MODE'
                          : language === 'es'
                            ? 'GLB ORIGINAL'
                            : 'ORIGINAL GLB'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Measurement actions */}
          {(isMeasureMode || visibleMeasurementsCount > 0 || hasPendingMeasurePoint) && (
            <div className="p-3 rounded-lg bg-[#162937]/90 border border-[#F57E00]/35 space-y-2">
              {hasPendingMeasurePoint && (
                <button
                  type="button"
                  onClick={onCancelPendingMeasure}
                  className="viewer-focus-ring w-full min-h-[44px] px-3 py-2 rounded bg-amber-950/80 text-amber-200 border border-[#F57E00]/60 flex items-center justify-center gap-2 font-mono-telemetry font-bold transition-colors duration-150 cursor-pointer"
                >
                  <X className="w-4 h-4 text-[#F57E00]" />
                  <span>{language === 'es' ? 'CANCELAR P1' : 'CANCEL P1'}</span>
                </button>
              )}
              {(visibleMeasurementsCount > 0 || hasPendingMeasurePoint) && (
                <button
                  type="button"
                  onClick={onClearMeasurements}
                  className="viewer-focus-ring w-full min-h-[44px] px-3 py-2 rounded bg-red-950/75 text-red-200 border border-red-400/50 flex items-center justify-center gap-2 font-mono-telemetry font-bold transition-colors duration-150 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  <span>
                    {t.inspectionBay.measureClear}
                    {visibleMeasurementsCount > 0 ? ` [${visibleMeasurementsCount}]` : ''}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Client Brief (expanded mobile access) + Upload Custom 3D File */}
          <div className="space-y-2">
            {isExpanded && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBrief();
                }}
                className="viewer-focus-ring w-full min-h-[44px] px-4 py-2.5 bg-[#244156] hover:bg-[#2d516b] text-[#99EEFF] border border-[#99EEFF]/45 rounded font-mono-telemetry font-bold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-[#F57E00]" />
                <span>{t.inspectionBay.briefBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onUploadClick();
              }}
              className="viewer-focus-ring w-full min-h-[44px] px-4 py-2.5 bg-gradient-to-r from-[#244156] to-[#1b3447] text-[#99EEFF] border border-[#99EEFF]/50 rounded font-mono-telemetry font-bold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#F57E00]" />
              <span>{language === 'es' ? 'SUBIR .GLB / .OBJ' : 'UPLOAD .GLB / .OBJ'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

interface ExpandedHudChromeProps {
  visible: boolean;
  activeModelTitle: string;
  fps: number;
  isTelemetryOpen: boolean;
  onToggleTelemetry: () => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  qualityMode: QualitySelectionMode;
  qualityTier: QualityTier;
  isQualityOpen: boolean;
  onToggleQualityMenu: () => void;
  onSelectAutoQuality: () => void;
  onSelectManualQuality: (tier: QualityTier) => void;
  onOpenBrief: () => void;
  onStepModel: (delta: -1 | 1) => void;
  isWireframe: boolean;
  onToggleWireframe: () => void;
  activeExplodedCount: number;
  isExplodedView: boolean;
  onToggleExplodedView: () => void;
  explodeFactor: number;
  onExplodeFactorChange: (val: number) => void;
  autoExplode: boolean;
  onToggleAutoExplode: () => void;
  showGuideLines: boolean;
  onToggleGuideLines: () => void;
  activeModelId: BuiltinModelId;
  isDecomposedStructure: boolean;
  onToggleDecomposedStructure: () => void;
  isMeasureMode: boolean;
  onToggleMeasureMode: () => void;
  isMoreOpen: boolean;
  onToggleMore: () => void;
  hasMoreBadge: boolean;
  onCollapse: () => void;
  onPointerInsideChange: (inside: boolean) => void;
  showRotateHint?: boolean;
  onDismissRotateHint?: () => void;
}

export const ExpandedHudChrome: React.FC<ExpandedHudChromeProps> = ({
  visible,
  activeModelTitle,
  fps,
  isTelemetryOpen,
  onToggleTelemetry,
  isMuted = false,
  onToggleMute,
  qualityMode,
  qualityTier,
  isQualityOpen,
  onToggleQualityMenu,
  onSelectAutoQuality,
  onSelectManualQuality,
  onOpenBrief,
  onStepModel,
  isWireframe,
  onToggleWireframe,
  activeExplodedCount,
  isExplodedView,
  onToggleExplodedView,
  explodeFactor,
  onExplodeFactorChange,
  autoExplode,
  onToggleAutoExplode,
  showGuideLines,
  onToggleGuideLines,
  activeModelId,
  isDecomposedStructure,
  onToggleDecomposedStructure,
  isMeasureMode,
  onToggleMeasureMode,
  isMoreOpen,
  onToggleMore,
  hasMoreBadge,
  onCollapse,
  onPointerInsideChange,
  showRotateHint = false,
  onDismissRotateHint
}) => {
  const { language, t } = useLanguage();

  const tierLabel = (targetTier: QualityTier): string => {
    if (targetTier === 'HIGH') return t.hud.qualityHigh;
    if (targetTier === 'MEDIUM') return t.hud.qualityMedium;
    return t.hud.qualityLow;
  };

  const tierShort = (targetTier: QualityTier): string => {
    if (language === 'es') {
      return targetTier === 'HIGH' ? 'ALT' : targetTier === 'MEDIUM' ? 'MED' : 'BAJ';
    }
    return targetTier === 'HIGH' ? 'HI' : targetTier === 'MEDIUM' ? 'MED' : 'LOW';
  };

  return (
    <>
      {/* Top Floating Strip in EXPANDIDO */}
      <div
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={() => onPointerInsideChange(true)}
        onPointerLeave={() => onPointerInsideChange(false)}
        className={`viewer-motion absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-[#091218]/92 via-[#091218]/65 to-transparent pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-4 flex items-center justify-between gap-2 transition-[opacity,transform] duration-150 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-1 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#F57E00] shrink-0" />
          <span className="font-heading font-bold text-white text-xs sm:text-sm truncate">
            {activeModelTitle}
          </span>
          <span className="hidden lg:inline-flex px-2 py-0.5 rounded bg-[#162937]/85 border border-[#99EEFF]/25 text-[10px] font-mono-telemetry text-slate-300 whitespace-nowrap">
            {t.inspectionBay.doubleTapHint}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Collapsible Telemetry Trigger */}
          <button
            type="button"
            onClick={onToggleTelemetry}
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
            className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer ${
              isTelemetryOpen
                ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                : 'bg-[#162937]/90 text-white border-[#99EEFF]/40 hover:bg-[#244156]'
            }`}
          >
            <Cpu className={`w-4 h-4 shrink-0 ${isTelemetryOpen ? 'text-black' : 'text-[#F57E00]'}`} />
            <span className="hidden sm:inline">{fps} FPS</span>
          </button>

          {/* Audio Toggle */}
          {onToggleMute && (
            <button
              type="button"
              onClick={() => {
                onToggleMute();
                soundEngine.playClickSound();
              }}
              className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 font-mono-telemetry text-[11px] font-bold transition-colors duration-150 shrink-0 cursor-pointer ${
                isMuted
                  ? 'bg-[#162937]/90 text-slate-400 border-[#99EEFF]/25 hover:text-white'
                  : 'bg-[#244156]/95 text-[#99EEFF] border-[#99EEFF]/45 hover:bg-[#2d516b]'
              }`}
              title={isMuted ? t.hud.audioTooltipOff : t.hud.audioTooltipOn}
              aria-label={isMuted ? t.hud.audioTooltipOff : t.hud.audioTooltipOn}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden md:inline">{isMuted ? 'MUTE' : 'AUDIO'}</span>
            </button>
          )}

          {/* Quality Selector */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={onToggleQualityMenu}
              aria-expanded={isQualityOpen}
              aria-label={t.hud.qualityMenuTitle}
              className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 py-1.5 border rounded-lg text-[11px] font-mono-telemetry font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                isQualityOpen
                  ? 'bg-[#F57E00] text-black border-[#F57E00]'
                  : 'bg-[#244156]/95 hover:bg-[#2d516b] border-[#99EEFF]/45 text-[#99EEFF]'
              }`}
              title={t.hud.qualityMenuTitle}
            >
              <Gauge className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">
                {qualityMode === 'auto'
                  ? `AUTO · ${tierShort(qualityTier)}`
                  : tierLabel(qualityTier).toUpperCase()}
              </span>
            </button>

            {isQualityOpen && (
              <div
                role="menu"
                aria-label={t.hud.qualityMenuTitle}
                className="absolute right-0 mt-2 w-60 bg-[#0e1b24]/98 backdrop-blur-xl border border-[#99EEFF]/45 rounded-lg p-2 shadow-2xl flex flex-col gap-1 font-mono-telemetry text-xs z-50"
              >
                <div className="px-2 py-1 text-[10px] text-[#F57E00] font-bold border-b border-[#99EEFF]/15 flex items-center justify-between">
                  <span>{t.hud.qualityMenuTitle}</span>
                  <span className="text-[9px] text-slate-400">
                    {qualityMode === 'auto' ? 'AUTO' : 'MANUAL'}
                  </span>
                </div>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={qualityMode === 'auto'}
                  onClick={onSelectAutoQuality}
                  className={`viewer-focus-ring min-h-[44px] px-2.5 py-1.5 rounded flex items-center justify-between text-left cursor-pointer transition-colors duration-150 ${
                    qualityMode === 'auto'
                      ? 'bg-[#99EEFF] text-black font-bold'
                      : 'bg-[#162937]/70 hover:bg-[#244156] text-slate-200'
                  }`}
                >
                  <span>
                    {t.hud.qualityAuto} ({tierShort(qualityTier)})
                  </span>
                  {qualityMode === 'auto' && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
                {(['HIGH', 'MEDIUM', 'LOW'] as QualityTier[]).map((opt) => {
                  const isSelectedManual = qualityMode === 'manual' && qualityTier === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelectedManual}
                      onClick={() => onSelectManualQuality(opt)}
                      className={`viewer-focus-ring min-h-[44px] px-2.5 py-1.5 rounded flex items-center justify-between text-left cursor-pointer transition-colors duration-150 ${
                        isSelectedManual
                          ? 'bg-[#F57E00] text-black font-bold'
                          : 'bg-[#162937]/70 hover:bg-[#244156] text-slate-200'
                      }`}
                    >
                      <span>{tierLabel(opt)}</span>
                      {isSelectedManual && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
                <div className="px-2 pt-1 text-[10px] text-slate-400 border-t border-[#99EEFF]/15">
                  {qualityMode === 'auto' ? t.hud.qualityAutoActive : t.hud.qualityManualActive}
                </div>
              </div>
            )}
          </div>

          {/* Client Brief Button */}
          <button
            type="button"
            onClick={onOpenBrief}
            className="viewer-focus-ring hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#244156]/95 hover:bg-[#F57E00] hover:text-black border border-[#99EEFF]/45 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            title={t.hud.briefTooltip}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>{t.inspectionBay.briefBtn}</span>
          </button>
        </div>
      </div>

      {/* Subtle Non-Blocking Portrait Rotation Pill below Top Floating Strip */}
      {showRotateHint && onDismissRotateHint && (
        <div
          data-canvas-ui="true"
          className="viewer-motion absolute inset-x-0 top-[max(4.1rem,calc(env(safe-area-inset-top)+3.85rem))] z-20 px-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] flex justify-center pointer-events-none transition-[opacity,transform] duration-150"
        >
          <div
            role="status"
            aria-live="polite"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerEnter={() => onPointerInsideChange(true)}
            onPointerLeave={() => onPointerInsideChange(false)}
            className="pointer-events-auto max-w-full inline-flex items-center gap-2 pl-3 pr-1 py-0.5 rounded-full bg-[#0e1b24]/92 backdrop-blur-md border border-[#99EEFF]/35 shadow-lg text-slate-200 font-mono-telemetry text-[11px]"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.inspectionBay.rotateHintText}</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onDismissRotateHint();
              }}
              aria-label={t.inspectionBay.rotateHintDismiss}
              title={t.inspectionBay.rotateHintDismiss}
              className="viewer-focus-ring min-h-[44px] min-w-[44px] -my-1 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-[#244156]/80 transition-colors duration-150 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Compact Expanded Toolbar */}
      <div
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={() => onPointerInsideChange(true)}
        onPointerLeave={() => onPointerInsideChange(false)}
        className={`viewer-motion absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#091218]/95 via-[#091218]/80 to-transparent pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-4 flex flex-col items-center gap-2 transition-[opacity,transform] duration-150 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        {/* Floating Exploded View Slider Bar when Explode is active */}
        {isExplodedView && (
          <div className="w-full max-w-2xl px-3 py-1.5 rounded-xl bg-[#0e1b24]/94 backdrop-blur-md border border-[#F57E00]/50 flex items-center gap-2.5 shadow-xl">
            <span className="font-mono-telemetry text-[11px] text-[#F57E00] font-bold min-w-[36px]">
              {Math.round(explodeFactor * 100)}%
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={explodeFactor}
              aria-label={t.inspectionBay.explosionDistance}
              onChange={(e) => onExplodeFactorChange(parseFloat(e.target.value))}
              className="viewer-focus-ring flex-1 h-8 touch-none accent-[#F57E00] cursor-pointer"
            />
            <button
              type="button"
              onClick={onToggleAutoExplode}
              className={`viewer-focus-ring min-h-[44px] sm:min-h-[36px] px-2.5 py-1 rounded text-[10px] font-mono-telemetry font-bold border flex items-center gap-1 transition-colors duration-150 cursor-pointer ${
                autoExplode
                  ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                  : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30'
              }`}
            >
              {autoExplode ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>AUTO</span>
            </button>
            <button
              type="button"
              onClick={onToggleGuideLines}
              className={`viewer-focus-ring min-h-[44px] sm:min-h-[36px] px-2.5 py-1 rounded text-[10px] font-mono-telemetry font-bold border transition-colors duration-150 cursor-pointer ${
                showGuideLines
                  ? 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/50'
                  : 'bg-[#244156]/50 text-slate-400 border-transparent'
              }`}
            >
              CAD
            </button>
            {(activeModelId === 'FUSION_CORE' || activeModelId === 'TERMINAL') && (
              <button
                type="button"
                onClick={onToggleDecomposedStructure}
                className={`viewer-focus-ring min-h-[44px] sm:min-h-[36px] px-2.5 py-1 rounded text-[10px] font-mono-telemetry font-bold border flex items-center gap-1 transition-colors duration-150 cursor-pointer ${
                  isDecomposedStructure
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#244156] text-slate-200 border-[#99EEFF]/35'
                }`}
              >
                <Boxes className="w-3 h-3" />
                <span className="hidden sm:inline">
                  {isDecomposedStructure
                    ? language === 'es'
                      ? 'CAPAS'
                      : 'LAYERS'
                    : 'ORIGINAL'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Single-Row Compact Toolbar */}
        <div
          role="toolbar"
          aria-label={language === 'es' ? 'Barra compacta del visor' : 'Compact viewer toolbar'}
          className="max-w-full flex items-center gap-1 sm:gap-1.5 px-1.5 py-1.5 rounded-xl bg-[#0e1b24]/94 backdrop-blur-md border border-[#99EEFF]/40 shadow-2xl overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => onStepModel(-1)}
            aria-label={t.inspectionBay.prevModelTooltip}
            title={t.inspectionBay.prevModelTooltip}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] px-2 rounded-lg bg-[#162937] hover:bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/30 flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="hidden md:inline-flex max-w-[160px] px-2.5 py-1 text-[11px] font-heading font-bold text-white truncate">
            {activeModelTitle}
          </span>

          <button
            type="button"
            onClick={() => onStepModel(1)}
            aria-label={t.inspectionBay.nextModelTooltip}
            title={t.inspectionBay.nextModelTooltip}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] px-2 rounded-lg bg-[#162937] hover:bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/30 flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="w-px h-6 bg-[#99EEFF]/20 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleWireframe}
            aria-pressed={isWireframe}
            aria-label={t.inspectionBay.wireframe}
            title={t.inspectionBay.wireframe}
            className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors duration-150 cursor-pointer ${
              isWireframe
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#244156] text-slate-100 border-[#99EEFF]/30 hover:border-[#99EEFF]'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">WIRE</span>
          </button>

          <button
            type="button"
            onClick={onToggleExplodedView}
            aria-pressed={isExplodedView}
            aria-disabled={activeExplodedCount < 2}
            aria-label={t.inspectionBay.explodedView}
            title={
              activeExplodedCount < 2
                ? language === 'es'
                  ? 'Modelo de una sola malla; sin piezas separables'
                  : 'Single-mesh model; no separable parts'
                : t.inspectionBay.explodedView
            }
            className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors duration-150 cursor-pointer ${
              activeExplodedCount < 2
                ? 'bg-[#244156]/45 text-slate-500 border-slate-600/40'
                : isExplodedView
                  ? 'bg-[#F57E00] text-black border-[#F57E00]'
                  : 'bg-[#244156] text-slate-100 border-[#99EEFF]/30 hover:border-[#99EEFF]'
            }`}
          >
            <Split className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.inspectionBay.explodedViewShort}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMeasureMode}
            aria-pressed={isMeasureMode}
            aria-label={t.inspectionBay.measureTool}
            title={t.inspectionBay.measureTool}
            className={`viewer-focus-ring min-h-[44px] min-w-[44px] px-2.5 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors duration-150 cursor-pointer ${
              isMeasureMode
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#244156] text-slate-100 border-[#99EEFF]/30 hover:border-[#99EEFF]'
            }`}
          >
            <Ruler className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.inspectionBay.measureTool}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMore}
            aria-expanded={isMoreOpen}
            aria-label={t.inspectionBay.expandedMoreBtn}
            title={t.inspectionBay.expandedMoreBtn}
            className={`viewer-focus-ring relative min-h-[44px] min-w-[44px] px-2.5 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors duration-150 cursor-pointer ${
              isMoreOpen
                ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                : 'bg-[#162937] text-[#99EEFF] border-[#99EEFF]/40 hover:bg-[#244156]'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.inspectionBay.expandedMoreBtn}</span>
            {hasMoreBadge && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F57E00]" />
            )}
          </button>

          <span className="w-px h-6 bg-[#99EEFF]/20 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onCollapse}
            aria-pressed={true}
            aria-label={t.inspectionBay.collapseTooltip}
            title={t.inspectionBay.collapseTooltip}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] px-3 rounded-lg border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors duration-150 cursor-pointer bg-[#F57E00] text-black border-[#F57E00] hover:bg-[#ff9424]"
          >
            <Minimize2 className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.inspectionBay.expandedExitBtn}</span>
          </button>
        </div>
      </div>
    </>
  );
};
