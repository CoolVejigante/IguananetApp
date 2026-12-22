/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Right-hand Educational & Engineering Inspector Panel for the 3-panel IguanaNet Studio.
 * Connects clickable 3D parts, cultural/engineering context, spatial measurements,
 * exploded disassembly controls, and Khronos 3D Commerce audit telemetry.
 */

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Boxes,
  Cpu,
  Crosshair,
  Eye,
  HelpCircle,
  Layers,
  Pause,
  Play,
  Ruler,
  Search,
  Sparkles,
  Split,
  Trash2,
  X
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { useViewportMode } from '../hooks/useViewportMode';
import { BuiltinModelId } from '../models/registry';
import {
  InspectedPartSummary,
  MODEL_EDUCATION_CATALOG
} from '../models/educationalCatalog';
import { MeasurementRecord } from '../context/InspectionDataContext';
import { StatusChip, StatusChipTone } from './StatusChip';

export type InspectorTabId = 'learn' | 'measure' | 'audit';

interface StudioInspectorPanelProps {
  activeTab: InspectorTabId;
  onTabChange: (tab: InspectorTabId) => void;
  activeModelId: BuiltinModelId;
  activeModelTitle: string;
  activeModelCategory: string;
  activeModelDescription: string;
  uploadedModelName: string | null;
  hasRequestedModel: boolean;
  isLoadingModel: boolean;
  parts: InspectedPartSummary[];
  selectedPartId: string | null;
  hoveredPartId: string | null;
  onSelectPart: (partId: string | null, focusCamera?: boolean) => void;
  onHoverPart: (partId: string | null) => void;
  onFramePart: (partId: string) => void;
  // Exploded controls
  activeExplodedCount: number;
  isExplodedView: boolean;
  onToggleExplodedView: () => void;
  explodeFactor: number;
  onExplodeFactorChange: (val: number) => void;
  autoExplode: boolean;
  onToggleAutoExplode: () => void;
  showGuideLines: boolean;
  onToggleGuideLines: () => void;
  isDecomposedStructure: boolean;
  onToggleDecomposedStructure: () => void;
  // Measurement controls
  isMeasureMode: boolean;
  onToggleMeasureMode: () => void;
  visibleMeasurements: MeasurementRecord[];
  pendingMeasurePoint: { x: number; y: number; z: number } | null;
  onCancelPendingMeasure: () => void;
  onRemoveMeasurement: (id: string) => void;
  onClearMeasurements: () => void;
  // Telemetry & Audit
  perfStats: { fps: number; frameTimeMs: number };
  auditVerdictLabel: string;
  auditVerdictTone: StatusChipTone;
  telemetryBodyContent: React.ReactNode;
  onOpenBlenderTutorial?: () => void;
}

export const StudioInspectorPanel: React.FC<StudioInspectorPanelProps> = ({
  activeTab,
  onTabChange,
  activeModelId,
  activeModelTitle,
  activeModelCategory,
  activeModelDescription,
  uploadedModelName,
  hasRequestedModel,
  isLoadingModel,
  parts,
  selectedPartId,
  hoveredPartId,
  onSelectPart,
  onHoverPart,
  onFramePart,
  activeExplodedCount,
  isExplodedView,
  onToggleExplodedView,
  explodeFactor,
  onExplodeFactorChange,
  autoExplode,
  onToggleAutoExplode,
  showGuideLines,
  onToggleGuideLines,
  isDecomposedStructure,
  onToggleDecomposedStructure,
  isMeasureMode,
  onToggleMeasureMode,
  visibleMeasurements,
  pendingMeasurePoint,
  onCancelPendingMeasure,
  onRemoveMeasurement,
  onClearMeasurements,
  perfStats,
  auditVerdictLabel,
  auditVerdictTone,
  telemetryBodyContent,
  onOpenBlenderTutorial
}) => {
  const { language, t } = useLanguage();
  const { isShortLandscape } = useViewportMode();
  const [partSearch, setPartSearch] = useState('');

  const eduProfile = MODEL_EDUCATION_CATALOG[activeModelId];

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) || null,
    [parts, selectedPartId]
  );

  const filteredParts = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    if (!q) return parts;
    return parts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.rawName.toLowerCase().includes(q)
    );
  }, [parts, partSearch]);

  const formatDims = (dims: { x: number; y: number; z: number } | null): string => {
    if (!dims) return '—';
    return `${dims.x.toFixed(2)} × ${dims.y.toFixed(2)} × ${dims.z.toFixed(2)} m`;
  };

  const formatMeters = (meters: number): string =>
    meters < 1 ? `${meters.toFixed(3)} m` : `${meters.toFixed(2)} m`;

  const fpsBadgeClass =
    perfStats.fps >= 55
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
      : perfStats.fps >= 30
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
        : 'bg-red-500/15 text-red-300 border-red-500/40';

  return (
    <aside
      aria-label={language === 'es' ? 'Inspector Educativo y Técnico' : 'Educational & Technical Inspector'}
      className="h-full min-h-0 flex flex-col bg-[#0e1b24]/92 backdrop-blur-xl border border-[#99EEFF]/30 rounded-lg overflow-hidden shadow-2xl"
    >
      {/* Inspector Header + Segmented Tabs */}
      <div
        className={`shrink-0 bg-[#162937]/90 border-b border-[#99EEFF]/25 ${
          isShortLandscape ? 'px-2 py-1.5 space-y-1' : 'px-2.5 sm:px-3 pt-2 sm:pt-2.5 pb-2 space-y-1.5 sm:space-y-2'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex items-baseline gap-2">
            {!isShortLandscape && (
              <span className="text-[10px] font-mono-telemetry text-[#F57E00] uppercase tracking-wider block truncate">
                {uploadedModelName
                  ? language === 'es'
                    ? 'ACTIVO EXTERNO'
                    : 'EXTERNAL ASSET'
                  : activeModelCategory}
              </span>
            )}
            <h2 className={`font-heading font-bold text-white ${isShortLandscape ? 'text-xs' : 'text-xs sm:text-sm'} truncate`}>
              {activeModelTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`px-1.5 py-0.5 rounded font-mono-telemetry text-[10px] font-bold border whitespace-nowrap ${fpsBadgeClass}`}
            >
              {perfStats.fps} FPS
            </span>
            <StatusChip size="sm" tone={auditVerdictTone} label={auditVerdictLabel} />
          </div>
        </div>

        {/* 3 Primary Studio Inspector Tabs */}
        <div
          role="tablist"
          aria-label={language === 'es' ? 'Modos del inspector' : 'Inspector modes'}
          className={`grid grid-cols-3 gap-1 ${isShortLandscape ? 'p-0.5 text-[10px]' : 'p-1 text-[10px] sm:text-[11px]'} rounded-md bg-[#091218]/90 border border-[#99EEFF]/20 font-mono-telemetry`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'learn'}
            onClick={() => {
              soundEngine.playClickSound();
              onTabChange('learn');
            }}
            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px]' : 'min-h-[38px] sm:min-h-[36px]'} px-1.5 sm:px-2 py-0.5 rounded flex items-center justify-center gap-1 sm:gap-1.5 font-bold transition-colors duration-150 cursor-pointer ${
              activeTab === 'learn'
                ? 'bg-[#99EEFF] text-black shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-[#162937]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'es' ? 'Información' : 'Information'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'measure'}
            onClick={() => {
              soundEngine.playClickSound();
              onTabChange('measure');
            }}
            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px]' : 'min-h-[38px] sm:min-h-[36px]'} px-1.5 sm:px-2 py-0.5 rounded flex items-center justify-center gap-1 sm:gap-1.5 font-bold transition-colors duration-150 cursor-pointer ${
              activeTab === 'measure'
                ? 'bg-[#F57E00] text-black shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-[#162937]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {language === 'es' ? 'Medidas' : 'Measure'}
              {visibleMeasurements.length > 0 ? ` (${visibleMeasurements.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => {
              soundEngine.playClickSound();
              onTabChange('audit');
            }}
            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px]' : 'min-h-[38px] sm:min-h-[36px]'} px-1.5 sm:px-2 py-0.5 rounded flex items-center justify-center gap-1 sm:gap-1.5 font-bold transition-colors duration-150 cursor-pointer ${
              activeTab === 'audit'
                ? 'bg-[#99EEFF] text-black shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-[#162937]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'es' ? 'Auditoría' : 'Audit'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Inner Inspector Body (zero outer page scroll) */}
      <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${isShortLandscape ? 'p-2 space-y-2 text-[11px]' : 'p-2.5 sm:p-3.5 space-y-3 sm:space-y-3.5 text-xs'}`}>
        {/* ============================================================ */}
        {/* TAB 1: APRENDER Y PIEZAS CLICABLES EN 3D                     */}
        {/* ============================================================ */}
        {activeTab === 'learn' && (
          <>
            {/* Interactive Hint Banner */}
            <div className="p-2.5 rounded-md bg-[#162937]/80 border border-[#99EEFF]/25 flex items-start gap-2 text-[11px] text-slate-200 leading-snug">
              <Crosshair className="w-4 h-4 text-[#99EEFF] shrink-0 mt-0.5" />
              <span>
                {uploadedModelName
                  ? language === 'es'
                    ? 'Haz clic sobre cualquier malla en el visor 3D para inspeccionar su geometría, material y dimensiones en metros.'
                    : 'Click any mesh in the 3D viewport to inspect its geometry, material, and meter-scale bounds.'
                  : eduProfile.learningTip[language]}
              </span>
            </div>

            {/* Selected 3D Part Spotlight Card */}
            {selectedPart ? (
              <div className="p-3 rounded-lg bg-gradient-to-br from-[#162937] to-[#0e1b24] border-2 border-[#99EEFF]/70 shadow-[0_0_24px_rgba(153,238,255,0.18)] space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-[#99EEFF] text-black font-mono-telemetry text-[10px] font-bold uppercase">
                        {language === 'es' ? 'Pieza Activa' : 'Selected Part'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#244156] text-[#F57E00] border border-[#F57E00]/40 font-mono-telemetry text-[10px] font-bold">
                        {selectedPart.role}
                      </span>
                    </div>
                    <h3 className="font-heading font-bold text-white text-sm leading-tight pt-1">
                      {selectedPart.title}
                    </h3>
                    {selectedPart.rawName && (
                      <span className="block text-[10px] font-mono-telemetry text-slate-400 truncate">
                        node: {selectedPart.rawName}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      onSelectPart(null);
                    }}
                    aria-label={language === 'es' ? 'Deseleccionar pieza' : 'Deselect part'}
                    className="viewer-focus-ring min-h-[36px] min-w-[36px] rounded bg-[#244156] hover:bg-[#2d516b] text-slate-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-200 font-sans leading-relaxed">
                  {selectedPart.description}
                </p>

                {/* Part Spatial & Geometry Metrics */}
                <div className="grid grid-cols-2 gap-1.5 p-2 rounded bg-[#091218]/80 border border-[#99EEFF]/20 font-mono-telemetry text-[10px]">
                  <div>
                    <span className="text-slate-400 block">
                      {language === 'es' ? 'Dimensiones (m)' : 'Bounds (m)'}
                    </span>
                    <span className="text-[#99EEFF] font-bold">
                      {formatDims(selectedPart.dimensionsMeters)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">
                      {language === 'es' ? 'Geometría' : 'Geometry'}
                    </span>
                    <span className="text-[#F57E00] font-bold">
                      {selectedPart.triangles.toLocaleString()} tris ·{' '}
                      {selectedPart.vertices.toLocaleString()} v
                    </span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-[#99EEFF]/15">
                    <span className="text-slate-400 block">
                      {language === 'es' ? 'Material / Acabado' : 'Material / Finish'}
                    </span>
                    <span className="text-slate-200">{selectedPart.materialSummary}</span>
                  </div>
                </div>

                {/* Part Interactive Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      onFramePart(selectedPart.id);
                    }}
                    className="viewer-focus-ring min-h-[40px] flex-1 px-2.5 py-1.5 rounded bg-[#244156] hover:bg-[#99EEFF] text-[#99EEFF] hover:text-black border border-[#99EEFF]/45 font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>{language === 'es' ? 'Enfocar pieza' : 'Focus part'}</span>
                  </button>

                  {activeExplodedCount >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isExplodedView) {
                          onToggleExplodedView();
                        } else {
                          onToggleExplodedView();
                        }
                      }}
                      className={`viewer-focus-ring min-h-[40px] flex-1 px-2.5 py-1.5 rounded border font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isExplodedView
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#162937] hover:bg-[#244156] text-[#F57E00] border-[#F57E00]/50'
                      }`}
                    >
                      <Split className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isExplodedView
                          ? language === 'es'
                            ? 'Ensamblar'
                            : 'Assemble'
                          : language === 'es'
                            ? 'Separar piezas'
                            : 'Explode parts'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {/* Model Story & Engineering Context */}
            {!uploadedModelName ? (
              <div className="p-3 rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono-telemetry text-[#99EEFF] uppercase tracking-wider font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                  <span>{eduProfile.contextHeading[language]}</span>
                </div>
                <p className="text-xs text-slate-200 font-sans leading-relaxed">
                  {eduProfile.storyText[language]}
                </p>

                <div className="space-y-1.5 pt-1 border-t border-[#99EEFF]/15">
                  {eduProfile.pipelineHighlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded bg-[#091218]/65 border border-[#99EEFF]/15 space-y-0.5"
                    >
                      <span className="text-[10px] font-mono-telemetry font-bold text-[#F57E00] block">
                        {item.label[language]}
                      </span>
                      <p className="text-[11px] text-slate-300 font-sans leading-snug">
                        {item.detail[language]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 space-y-1.5">
                <span className="text-[10px] font-mono-telemetry text-[#F57E00] uppercase font-bold block">
                  {language === 'es' ? 'INSPECCIÓN DE ARCHIVO PROPIO' : 'CUSTOM ASSET INSPECTION'}
                </span>
                <p className="text-xs text-slate-200 font-sans leading-relaxed">
                  {activeModelDescription}
                </p>
              </div>
            )}

            {/* Clickable 3D Parts Directory */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-heading font-bold text-white flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#F57E00]" />
                  <span>
                    {language === 'es' ? 'PIEZAS DEL MODELO' : 'MODEL PARTS'} [{parts.length}]
                  </span>
                </span>
                {activeExplodedCount >= 2 && (
                  <button
                    type="button"
                    onClick={onToggleExplodedView}
                    className={`viewer-focus-ring min-h-[32px] px-2 py-1 rounded text-[10px] font-mono-telemetry font-bold border transition-colors cursor-pointer ${
                      isExplodedView
                        ? 'bg-[#F57E00] text-black border-[#F57E00]'
                        : 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/35 hover:border-[#99EEFF]'
                    }`}
                  >
                    {isExplodedView
                      ? language === 'es'
                        ? 'DESPIECE ON'
                        : 'EXPLODE ON'
                      : language === 'es'
                        ? 'EXPLOSIONAR'
                        : 'EXPLODE'}
                  </button>
                )}
              </div>

              {parts.length > 6 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={partSearch}
                    onChange={(e) => setPartSearch(e.target.value)}
                    placeholder={
                      language === 'es' ? 'Filtrar piezas por nombre...' : 'Filter parts by name...'
                    }
                    className="viewer-focus-ring w-full pl-8 pr-3 py-1.5 rounded bg-[#091218] border border-[#99EEFF]/30 text-[11px] font-mono-telemetry text-slate-100 placeholder:text-slate-500"
                  />
                </div>
              )}

              {!hasRequestedModel && !uploadedModelName ? (
                <div className="p-3 rounded bg-[#162937]/60 border border-[#99EEFF]/20 text-[11px] font-mono-telemetry text-slate-300">
                  {language === 'es'
                    ? 'Carga el modelo 3D en el visor central para desglosar todas sus piezas.'
                    : 'Load the 3D model in the center viewport to inspect all of its parts.'}
                </div>
              ) : isLoadingModel ? (
                <div className="p-3 rounded bg-[#162937]/60 border border-[#99EEFF]/20 text-[11px] font-mono-telemetry text-[#99EEFF]">
                  {t.inspectionBay.loadingModel}
                </div>
              ) : filteredParts.length === 0 ? (
                <div className="p-3 rounded bg-[#162937]/60 border border-[#99EEFF]/20 text-[11px] font-mono-telemetry text-slate-400">
                  {language === 'es'
                    ? 'No hay piezas que coincidan con la búsqueda.'
                    : 'No parts match the filter.'}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredParts.map((part) => {
                    const isSelected = part.id === selectedPartId;
                    const isHovered = part.id === hoveredPartId;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onMouseEnter={() => onHoverPart(part.id)}
                        onMouseLeave={() => onHoverPart(null)}
                        onClick={() => {
                          soundEngine.playClickSound();
                          onSelectPart(part.id, true);
                        }}
                        className={`viewer-focus-ring w-full min-h-[44px] p-2.5 rounded-md border text-left transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#244156] border-[#99EEFF] shadow-[0_0_12px_rgba(153,238,255,0.25)]'
                            : isHovered
                              ? 'bg-[#162937] border-[#99EEFF]/60'
                              : 'bg-[#162937]/65 border-[#99EEFF]/20 hover:bg-[#162937] hover:border-[#99EEFF]/45'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isSelected ? 'bg-[#F57E00]' : 'bg-[#99EEFF]/70'
                              }`}
                            />
                            <span className="font-heading font-bold text-white text-[11px] truncate">
                              {part.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-mono-telemetry text-slate-400">
                            <span className="text-[#99EEFF]/90 truncate">{part.role}</span>
                            <span>·</span>
                            <span>{part.triangles.toLocaleString()} tris</span>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono-telemetry text-slate-300 shrink-0 text-right">
                          {part.dimensionsMeters
                            ? `${Math.max(part.dimensionsMeters.x, part.dimensionsMeters.y, part.dimensionsMeters.z).toFixed(2)}m`
                            : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================================================ */}
        {/* TAB 2: MEDIDAS ESPACIALES & DESPIECE VECTORIAL               */}
        {/* ============================================================ */}
        {activeTab === 'measure' && (
          <>
            {/* Interactive Spatial Ruler Panel */}
            <div className="p-3 rounded-lg bg-[#162937]/85 border border-[#99EEFF]/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-heading font-bold text-white text-xs">
                  <Ruler className="w-4 h-4 text-[#F57E00]" />
                  <span>
                    {language === 'es' ? 'REGLA ESPACIAL 3D (MEDIR)' : '3D SPATIAL RULER (MEASURE)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleMeasureMode}
                  aria-pressed={isMeasureMode}
                  className={`viewer-focus-ring min-h-[36px] px-3 py-1 rounded font-mono-telemetry text-[11px] font-bold border transition-colors cursor-pointer ${
                    isMeasureMode
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/45 hover:border-[#99EEFF]'
                  }`}
                >
                  {isMeasureMode
                    ? language === 'es'
                      ? 'ACTIVO · SALIR'
                      : 'ACTIVE · EXIT'
                    : language === 'es'
                      ? 'ACTIVAR MEDIR'
                      : 'ENABLE MEASURE'}
                </button>
              </div>

              <p className="text-[11px] font-sans text-slate-300 leading-relaxed">
                {pendingMeasurePoint
                  ? t.inspectionBay.measureHintP2
                  : isMeasureMode
                    ? t.inspectionBay.measureHintP1
                    : language === 'es'
                      ? 'Activa MEDIR y haz dos clics sobre cualquier superficie 3D para calcular distancias exactas a escala real (1u = 1 m).'
                      : 'Enable MEASURE and click any two points on the 3D surface to measure real-world distances (1u = 1 m).'}
              </p>

              {pendingMeasurePoint && (
                <button
                  type="button"
                  onClick={onCancelPendingMeasure}
                  className="viewer-focus-ring w-full min-h-[40px] px-3 py-1.5 rounded bg-amber-950/80 text-amber-200 border border-[#F57E00]/60 font-mono-telemetry text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-[#F57E00]" />
                  <span>{language === 'es' ? 'CANCELAR PUNTO P1 [ESC]' : 'CANCEL POINT P1 [ESC]'}</span>
                </button>
              )}
            </div>

            {/* Saved Measurements List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading font-bold text-white text-[11px]">
                  {language === 'es' ? 'COTAS REGISTRADAS' : 'SAVED MEASUREMENTS'} [
                  {visibleMeasurements.length}]
                </span>
                {visibleMeasurements.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearMeasurements}
                    className="viewer-focus-ring min-h-[34px] px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900/80 text-red-200 border border-red-400/45 font-mono-telemetry text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{language === 'es' ? 'Limpiar todo' : 'Clear all'}</span>
                  </button>
                )}
              </div>

              {visibleMeasurements.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#091218]/60 border border-[#99EEFF]/15 text-center space-y-1">
                  <Ruler className="w-5 h-5 text-slate-500 mx-auto" />
                  <p className="text-[11px] font-mono-telemetry text-slate-400">
                    {language === 'es'
                      ? 'Sin mediciones registradas para este modelo.'
                      : 'No measurements recorded for this model yet.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {visibleMeasurements.map((m, idx) => (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-md bg-[#162937]/80 border border-[#99EEFF]/25 flex items-center justify-between gap-2 font-mono-telemetry"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.2 rounded bg-[#091218] text-[#F57E00] text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#99EEFF]">
                            {formatMeters(m.distanceMeters)}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                          A ({m.pointA.x.toFixed(2)}, {m.pointA.y.toFixed(2)}) → B (
                          {m.pointB.x.toFixed(2)}, {m.pointB.y.toFixed(2)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClickSound();
                          onRemoveMeasurement(m.id);
                        }}
                        aria-label={language === 'es' ? 'Eliminar medición' : 'Delete measurement'}
                        className="viewer-focus-ring min-h-[36px] min-w-[36px] rounded bg-[#0e1b24] hover:bg-red-950 text-slate-400 hover:text-red-300 border border-[#99EEFF]/20 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Exploded View Lab Controls */}
            <div className="p-3 rounded-lg bg-[#162937]/85 border border-[#99EEFF]/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-heading font-bold text-white text-xs">
                  <Split className="w-4 h-4 text-[#F57E00]" />
                  <span>{language === 'es' ? 'LABORATORIO DE DESPIECE' : 'EXPLODED VIEW LAB'}</span>
                </div>
                <span className="text-[10px] font-mono-telemetry text-[#99EEFF] font-bold">
                  {activeExplodedCount} {language === 'es' ? 'mallas' : 'meshes'}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleExplodedView}
                disabled={activeExplodedCount < 2}
                className={`viewer-focus-ring w-full min-h-[42px] px-3 py-2 rounded font-mono-telemetry text-[11px] font-bold border flex items-center justify-between transition-colors ${
                  activeExplodedCount < 2
                    ? 'bg-[#244156]/40 text-slate-500 border-slate-600/40 cursor-not-allowed'
                    : isExplodedView
                      ? 'bg-[#F57E00] text-black border-[#F57E00] cursor-pointer'
                      : 'bg-[#244156] text-white border-[#99EEFF]/40 hover:border-[#99EEFF] cursor-pointer'
                }`}
              >
                <span>{t.inspectionBay.explodedView}</span>
                <span>{isExplodedView ? `${Math.round(explodeFactor * 100)}%` : 'OFF'}</span>
              </button>

              {activeExplodedCount < 2 ? (
                <p className="text-[11px] font-mono-telemetry text-slate-400">
                  {language === 'es'
                    ? 'Este modelo no tiene piezas separadas. Prueba Teléfono Inteligente, Robot Y2K, Microondas, Apartamento, Garita o Fuente para explorar despiece.'
                    : 'This model has no separable parts. Try Smartphone, Y2K Robot, Microwave, Apartment, Sentry Box, or Fountain to explore exploded views.'}
                </p>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between font-mono-telemetry text-[11px]">
                    <span className="text-slate-300">{t.inspectionBay.explosionDistance}</span>
                    <span className="text-[#99EEFF] font-bold tabular-nums">
                      {Math.round(explodeFactor * 100)}% / 300%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.01"
                    value={explodeFactor}
                    aria-label={t.inspectionBay.explosionDistance}
                    onChange={(e) => onExplodeFactorChange(parseFloat(e.target.value))}
                    className="viewer-focus-ring w-full h-7 touch-none accent-[#F57E00] cursor-pointer"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleAutoExplode}
                      className={`viewer-focus-ring min-h-[38px] flex-1 px-2.5 py-1.5 rounded text-[10px] font-mono-telemetry font-bold border flex items-center justify-center gap-1 cursor-pointer ${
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
                      className={`viewer-focus-ring min-h-[38px] flex-1 px-2.5 py-1.5 rounded text-[10px] font-mono-telemetry font-bold border cursor-pointer ${
                        showGuideLines
                          ? 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/50'
                          : 'bg-[#244156]/50 text-slate-400 border-transparent'
                      }`}
                    >
                      CAD
                    </button>

                    {(activeModelId === 'FUSION_CORE' || activeModelId === 'TERMINAL') &&
                      !uploadedModelName && (
                        <button
                          type="button"
                          onClick={onToggleDecomposedStructure}
                          className={`viewer-focus-ring min-h-[38px] w-full px-2.5 py-1.5 rounded text-[10px] font-mono-telemetry font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                            isDecomposedStructure
                              ? 'bg-[#F57E00] text-black border-[#F57E00]'
                              : 'bg-[#244156] text-slate-200 border-[#99EEFF]/35'
                          }`}
                        >
                          <Boxes className="w-3.5 h-3.5" />
                          <span>
                            {isDecomposedStructure
                              ? language === 'es'
                                ? 'MODO CAPAS ACTIVO'
                                : 'LAYERS MODE ACTIVE'
                              : language === 'es'
                                ? 'CAMBIAR A MODO CAPAS'
                                : 'SWITCH TO LAYERS MODE'}
                          </span>
                        </button>
                      )}
                  </div>
                </div>
              )}

              {onOpenBlenderTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    onOpenBlenderTutorial();
                  }}
                  className="viewer-focus-ring w-full min-h-[38px] px-3 py-1.5 rounded bg-[#091218] hover:bg-[#244156] border border-[#99EEFF]/30 text-[#99EEFF] font-mono-telemetry text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#F57E00]" />
                  <span>{t.inspectionBay.blenderTutorial}</span>
                </button>
              )}
            </div>
          </>
        )}

        {/* ============================================================ */}
        {/* TAB 3: TELEMETRÍA EN VIVO & AUDITORÍA KHRONOS                */}
        {/* ============================================================ */}
        {activeTab === 'audit' && <div className="space-y-2.5">{telemetryBodyContent}</div>}
      </div>
    </aside>
  );
};
