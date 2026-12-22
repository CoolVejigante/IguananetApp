/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Floating collapsible Exploded View & "Enfocar objetos" panel.
 * Respects retro-industrial inspection bay theme, mobile bottom sheet layout,
 * wide desktop side positioning, and full ARIA + keyboard navigation.
 */

import React, { useMemo, useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  X
} from 'lucide-react';
import {
  AxialAxis,
  EXPLODE_MAX_T,
  ExplodeMode,
  ExplodeSpeed,
  ExplodedPiece
} from '../three/explodedView';
import { UnitSystem, formatDistanceLabel } from '../three/units';

interface ExplodedViewPanelProps {
  language: 'es' | 'en';
  unitSystem: UnitSystem;
  pieces: ExplodedPiece[];
  mode: ExplodeMode;
  axialAxis: AxialAxis;
  explodeT: number; // 0.0 to 3.0 (0% to 300%)
  isPlaying: boolean;
  speed: ExplodeSpeed;
  keepAboveFloor: boolean;
  showGuideLines: boolean;
  isLowQuality: boolean;
  focusedPieceId: string | null;
  hiddenPieceIds: Set<string>;
  separationMeters: Map<string, number>;
  isCollapsed: boolean;
  isWideDesktopShiftRight?: boolean;
  onModeChange: (mode: ExplodeMode) => void;
  onAxialAxisChange: (axis: AxialAxis) => void;
  onExplodeTChange: (nextT: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: ExplodeSpeed) => void;
  onAssemble: () => void;
  onToggleKeepAboveFloor: () => void;
  onToggleGuideLines: () => void;
  onFocusPiece: (pieceId: string) => void;
  onStepFocus: (dir: -1 | 1) => void;
  onTogglePieceVisibility: (pieceId: string) => void;
  onOverviewCamera: () => void;
  onToggleCollapse: () => void;
  onCloseExplodedView: () => void;
}

const MODE_OPTIONS: Array<{ id: ExplodeMode; es: string; en: string }> = [
  { id: 'radial', es: 'Radial', en: 'Radial' },
  { id: 'axial', es: 'Axial', en: 'Axial' },
  { id: 'layers', es: 'Por capas', en: 'Layers' },
  { id: 'sequential', es: 'Secuencial', en: 'Sequential' },
  { id: 'groups', es: 'Por grupos', en: 'Groups' }
];

const SPEED_OPTIONS: ExplodeSpeed[] = [0.5, 1, 2];

export const ExplodedViewPanel: React.FC<ExplodedViewPanelProps> = ({
  language,
  unitSystem,
  pieces,
  mode,
  axialAxis,
  explodeT,
  isPlaying,
  speed,
  keepAboveFloor,
  showGuideLines,
  isLowQuality,
  focusedPieceId,
  hiddenPieceIds,
  separationMeters,
  isCollapsed,
  isWideDesktopShiftRight = false,
  onModeChange,
  onAxialAxisChange,
  onExplodeTChange,
  onTogglePlay,
  onSpeedChange,
  onAssemble,
  onToggleKeepAboveFloor,
  onToggleGuideLines,
  onFocusPiece,
  onStepFocus,
  onTogglePieceVisibility,
  onOverviewCamera,
  onToggleCollapse,
  onCloseExplodedView
}) => {
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pct = Math.round(explodeT * 100);
  const maxPct = Math.round(EXPLODE_MAX_T * 100);

  const focusedIndex = useMemo(
    () => (focusedPieceId ? pieces.findIndex((p) => p.id === focusedPieceId) : -1),
    [pieces, focusedPieceId]
  );
  const focusedPiece = focusedIndex >= 0 ? pieces[focusedIndex] : null;
  const focusedSepMeters = focusedPiece ? separationMeters.get(focusedPiece.id) ?? 0 : 0;

  const formatPieceDimensions = (piece: ExplodedPiece): string => {
    const s = piece.restSizeMeters;
    const x = formatDistanceLabel(s.x, unitSystem);
    const y = formatDistanceLabel(s.y, unitSystem);
    const z = formatDistanceLabel(s.z, unitSystem);
    return `${x} × ${y} × ${z}`;
  };

  const handleRowKeyDown = (e: React.KeyboardEvent, idx: number, pieceId: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = (idx + 1) % pieces.length;
      rowRefs.current[nextIdx]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIdx = (idx - 1 + pieces.length) % pieces.length;
      rowRefs.current[prevIdx]?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onFocusPiece(pieceId);
    }
  };

  // Responsive layout:
  // - Ultra-narrow & mobile: bottom sheet pinned above toolbar
  // - Wide desktop (lg+): compact floating side card on left bottom of viewport (never collides with right TelemetryDrawer or human gizmo!)
  const positionClasses = isWideDesktopShiftRight
    ? 'bottom-3 left-3 right-3 sm:right-auto sm:w-[320px] lg:w-[310px] lg:bottom-3 lg:left-3'
    : 'bottom-2 left-2 right-2 sm:left-3 sm:right-auto sm:w-[316px] lg:w-[308px] lg:bottom-3 lg:left-3';

  return (
    <section
      data-canvas-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      aria-label={language === 'es' ? 'Panel de vista explosionada' : 'Exploded view panel'}
      className={`absolute ${positionClasses} z-30 pointer-events-auto rounded-xl border border-[#F57E00]/55 bg-[#0e1b24]/94 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.65)] text-slate-100 overflow-hidden transition-all duration-200 max-h-[58vh] lg:max-h-[calc(100%-4.5rem)] flex flex-col`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#162937]/95 border-b border-[#99EEFF]/20 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#F57E00] shrink-0" aria-hidden="true" />
          <h2 className="font-heading text-[11px] font-bold tracking-wider uppercase text-white truncate">
            {language === 'es' ? 'VISTA EXPLOSIONADA' : 'EXPLODED VIEW'}
          </h2>
          <span className="font-mono-telemetry text-[10px] font-bold text-[#F57E00] tabular-nums shrink-0">
            {pct}%
          </span>
          <span className="font-mono-telemetry text-[9.5px] text-[#99EEFF]/80 tabular-nums shrink-0">
            [{pieces.length}]
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={
              isCollapsed
                ? language === 'es'
                  ? 'Expandir panel de despiece'
                  : 'Expand exploded view panel'
                : language === 'es'
                  ? 'Plegar panel de despiece'
                  : 'Collapse exploded view panel'
            }
            title={
              isCollapsed
                ? language === 'es'
                  ? 'Expandir panel'
                  : 'Expand panel'
                : language === 'es'
                  ? 'Plegar panel'
                  : 'Collapse panel'
            }
            className="viewer-focus-ring w-7 h-7 rounded bg-[#244156]/80 hover:bg-[#244156] border border-[#99EEFF]/25 flex items-center justify-center text-[#99EEFF] cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseExplodedView}
            aria-label={
              language === 'es'
                ? 'Salir de vista explosionada'
                : 'Exit exploded view'
            }
            title={language === 'es' ? 'Cerrar despiece' : 'Close exploded view'}
            className="viewer-focus-ring w-7 h-7 rounded bg-[#244156]/80 hover:bg-[#F57E00] hover:text-black border border-[#99EEFF]/25 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact collapsed controls */}
      {isCollapsed ? (
        <div className="px-3 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={
              isPlaying
                ? language === 'es'
                  ? 'Pausar animación de explosión'
                  : 'Pause explosion animation'
                : language === 'es'
                  ? 'Reproducir animación de explosión'
                  : 'Play explosion animation'
            }
            className={`viewer-focus-ring w-8 h-8 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
              isPlaying
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/35'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={EXPLODE_MAX_T}
            step={0.01}
            value={explodeT}
            aria-label={
              language === 'es'
                ? `Separación global de despiece (${pct}%)`
                : `Global explosion separation (${pct}%)`
            }
            onChange={(e) => onExplodeTChange(parseFloat(e.target.value))}
            className="viewer-focus-ring flex-1 h-6 touch-none accent-[#F57E00] cursor-pointer"
          />
          <button
            type="button"
            onClick={onAssemble}
            aria-label={language === 'es' ? 'Ensamblar modelo' : 'Assemble model'}
            title={language === 'es' ? 'Ensamblar (0%)' : 'Assemble (0%)'}
            className="viewer-focus-ring w-8 h-8 rounded bg-[#244156] hover:bg-[#2f536d] border border-[#99EEFF]/25 flex items-center justify-center text-slate-200 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
          {/* Controls Section */}
          <div className="px-3 py-2.5 space-y-2.5 border-b border-[#99EEFF]/15 shrink-0">
            {/* Mode Chips */}
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={language === 'es' ? 'Modo de separación' : 'Explosion mode'}>
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={language === 'es' ? `Modo ${opt.es}` : `${opt.en} mode`}
                    onClick={() => onModeChange(opt.id)}
                    className={`viewer-focus-ring px-2 py-1 rounded text-[10px] font-mono-telemetry font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F57E00] text-black border-[#F57E00]'
                        : 'bg-[#162937] text-slate-200 border-[#99EEFF]/25 hover:border-[#99EEFF]/70'
                    }`}
                  >
                    {language === 'es' ? opt.es : opt.en}
                  </button>
                );
              })}
            </div>

            {/* Axial axis selector */}
            {mode === 'axial' && (
              <div className="flex items-center gap-1.5 font-mono-telemetry text-[10px]">
                <span className="text-slate-400">
                  {language === 'es' ? 'Eje:' : 'Axis:'}
                </span>
                {(['x', 'y', 'z'] as AxialAxis[]).map((axis) => (
                  <button
                    key={axis}
                    type="button"
                    aria-pressed={axialAxis === axis}
                    aria-label={
                      language === 'es'
                        ? `Eje axial ${axis.toUpperCase()}`
                        : `Axial axis ${axis.toUpperCase()}`
                    }
                    onClick={() => onAxialAxisChange(axis)}
                    className={`viewer-focus-ring px-2.5 py-0.5 rounded uppercase font-bold border cursor-pointer ${
                      axialAxis === axis
                        ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                        : 'bg-[#244156] text-slate-200 border-[#99EEFF]/25 hover:border-[#99EEFF]'
                    }`}
                  >
                    {axis}
                  </button>
                ))}
              </div>
            )}

            {/* Shared Global Slider / Scrub Progress (0 - 300%) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono-telemetry text-[10px]">
                <span className="text-slate-300">
                  {language === 'es' ? 'Separación global' : 'Global separation'}
                </span>
                <span className="text-[#99EEFF] font-bold tabular-nums">
                  {pct}% / {maxPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={EXPLODE_MAX_T}
                step={0.01}
                value={explodeT}
                aria-label={
                  language === 'es'
                    ? `Separación global y progreso (${pct}%)`
                    : `Global separation and progress (${pct}%)`
                }
                onChange={(e) => onExplodeTChange(parseFloat(e.target.value))}
                className="viewer-focus-ring w-full h-5 touch-none accent-[#F57E00] cursor-pointer"
              />
            </div>

            {/* Playback + Speed + Assemble */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-pressed={isPlaying}
                aria-label={
                  isPlaying
                    ? language === 'es'
                      ? 'Pausar animación'
                      : 'Pause animation'
                    : language === 'es'
                      ? 'Reproducir animación'
                      : 'Play animation'
                }
                className={`viewer-focus-ring min-h-[30px] px-2.5 py-1 rounded font-mono-telemetry text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                  isPlaying
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/35 hover:border-[#99EEFF]'
                }`}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>
                  {isPlaying
                    ? language === 'es'
                      ? 'Pausar'
                      : 'Pause'
                    : language === 'es'
                      ? 'Reproducir'
                      : 'Play'}
                </span>
              </button>

              <div className="flex items-center rounded overflow-hidden border border-[#99EEFF]/25 bg-[#162937]">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={speed === spd}
                    aria-label={
                      language === 'es'
                        ? `Velocidad ${spd}x`
                        : `Speed ${spd}x`
                    }
                    onClick={() => onSpeedChange(spd)}
                    className={`viewer-focus-ring px-1.5 py-1 font-mono-telemetry text-[9.5px] font-bold cursor-pointer ${
                      speed === spd
                        ? 'bg-[#99EEFF] text-black'
                        : 'text-slate-300 hover:bg-[#244156]'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onAssemble}
                aria-label={language === 'es' ? 'Ensamblar piezas a 0%' : 'Assemble parts to 0%'}
                className="viewer-focus-ring min-h-[30px] ml-auto px-2 py-1 rounded bg-[#244156] hover:bg-[#2e526b] text-slate-100 border border-[#99EEFF]/25 font-mono-telemetry text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{language === 'es' ? 'Ensamblar' : 'Assemble'}</span>
              </button>
            </div>

            {/* Floor clamp + CAD guide lines */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onToggleKeepAboveFloor}
                aria-pressed={keepAboveFloor}
                aria-label={
                  language === 'es'
                    ? 'Mantener todas las piezas sobre el piso y=0'
                    : 'Keep all parts above floor y=0'
                }
                className={`viewer-focus-ring flex-1 min-h-[28px] px-2 py-1 rounded font-mono-telemetry text-[9.5px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                  keepAboveFloor
                    ? 'bg-[#244156] text-emerald-300 border-emerald-400/50'
                    : 'bg-[#162937] text-slate-400 border-slate-600/40'
                }`}
              >
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {language === 'es' ? 'Sobre el piso' : 'Above floor'}
                </span>
              </button>

              <button
                type="button"
                disabled={isLowQuality}
                onClick={onToggleGuideLines}
                aria-pressed={showGuideLines && !isLowQuality}
                aria-label={
                  isLowQuality
                    ? language === 'es'
                      ? 'Líneas guía CAD desactivadas en calidad Baja'
                      : 'CAD guide lines disabled on Low quality'
                    : language === 'es'
                      ? 'Mostrar u ocultar líneas guía CAD'
                      : 'Toggle CAD guide lines'
                }
                title={
                  isLowQuality
                    ? language === 'es'
                      ? 'Desactivadas en calidad Baja'
                      : 'Disabled on Low quality'
                    : language === 'es'
                      ? 'Líneas guía CAD'
                      : 'CAD guide lines'
                }
                className={`viewer-focus-ring min-h-[28px] px-2.5 py-1 rounded font-mono-telemetry text-[9.5px] font-bold border cursor-pointer ${
                  isLowQuality
                    ? 'bg-[#162937]/60 text-slate-500 border-slate-700/40 cursor-not-allowed'
                    : showGuideLines
                      ? 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/50'
                      : 'bg-[#162937] text-slate-400 border-slate-600/40'
                }`}
              >
                CAD
              </button>
            </div>
          </div>

          {/* Focused piece banner & navigation */}
          <div className="px-3 py-2 bg-[#091218]/75 border-b border-[#99EEFF]/15 space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[10px] font-bold tracking-wider uppercase text-[#99EEFF]">
                {language === 'es' ? 'Enfocar objetos' : 'Focus objects'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onStepFocus(-1)}
                  aria-label={language === 'es' ? 'Pieza anterior' : 'Previous part'}
                  className="viewer-focus-ring w-6 h-6 rounded bg-[#244156] hover:bg-[#315874] border border-[#99EEFF]/25 flex items-center justify-center text-[#99EEFF] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-telemetry text-[10px] text-slate-200 tabular-nums min-w-[36px] text-center">
                  {focusedIndex >= 0 ? `${focusedIndex + 1} / ${pieces.length}` : `— / ${pieces.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => onStepFocus(1)}
                  aria-label={language === 'es' ? 'Pieza siguiente' : 'Next part'}
                  className="viewer-focus-ring w-6 h-6 rounded bg-[#244156] hover:bg-[#315874] border border-[#99EEFF]/25 flex items-center justify-center text-[#99EEFF] cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {focusedPiece ? (
              <div className="flex items-center justify-between gap-2 bg-[#F57E00]/15 border border-[#F57E00]/45 rounded px-2 py-1">
                <span className="font-mono-telemetry text-[9.5px] text-slate-100 truncate">
                  <strong className="text-[#F57E00]">
                    {language === 'es' ? 'Enfocada:' : 'Focused:'}
                  </strong>{' '}
                  {focusedPiece.name} ·{' '}
                  {language === 'es'
                    ? `separada ${formatDistanceLabel(focusedSepMeters, unitSystem)} del reposo`
                    : `${formatDistanceLabel(focusedSepMeters, unitSystem)} from rest`}
                </span>
                <button
                  type="button"
                  onClick={onOverviewCamera}
                  aria-label={language === 'es' ? 'Vista general (Esc)' : 'Overview camera (Esc)'}
                  className="viewer-focus-ring px-1.5 py-0.5 rounded bg-[#244156] hover:bg-[#99EEFF] hover:text-black text-[#99EEFF] font-mono-telemetry text-[9px] font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Minimize2 className="w-2.5 h-2.5" />
                  <span>{language === 'es' ? 'Vista general' : 'Overview'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-telemetry text-[9.5px] text-slate-400">
                  {language === 'es'
                    ? 'Clic en una fila o en 3D para enfocar'
                    : 'Click a row or 3D part to focus'}
                </span>
                <button
                  type="button"
                  onClick={onOverviewCamera}
                  aria-label={language === 'es' ? 'Encuadrar vista general' : 'Frame overview'}
                  className="viewer-focus-ring px-1.5 py-0.5 rounded bg-[#162937] hover:bg-[#244156] text-slate-300 border border-[#99EEFF]/20 font-mono-telemetry text-[9px] font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                  <span>{language === 'es' ? 'Vista general' : 'Overview'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Focus List */}
          <div
            role="listbox"
            aria-label={language === 'es' ? 'Lista de piezas del modelo' : 'Model parts list'}
            className="overflow-y-auto overscroll-contain flex-1 min-h-[110px] max-h-[210px] divide-y divide-[#99EEFF]/10"
          >
            {pieces.map((piece, idx) => {
              const isFocused = piece.id === focusedPieceId;
              const isHidden = hiddenPieceIds.has(piece.id);
              return (
                <div
                  key={piece.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 transition-colors ${
                    isFocused
                      ? 'bg-[#F57E00]/20 border-l-2 border-[#F57E00]'
                      : 'hover:bg-[#162937]/80 border-l-2 border-transparent'
                  }`}
                >
                  <button
                    ref={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isFocused}
                    aria-label={
                      language === 'es'
                        ? `Enfocar ${piece.name}, dimensiones ${formatPieceDimensions(piece)}`
                        : `Focus ${piece.name}, dimensions ${formatPieceDimensions(piece)}`
                    }
                    onClick={() => onFocusPiece(piece.id)}
                    onKeyDown={(e) => handleRowKeyDown(e, idx, piece.id)}
                    className="viewer-focus-ring flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer rounded py-0.5"
                  >
                    <Crosshair
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isFocused ? 'text-[#F57E00]' : 'text-[#99EEFF]/75'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[10.5px] font-mono-telemetry truncate ${
                          isHidden
                            ? 'text-slate-500 line-through'
                            : isFocused
                              ? 'text-[#F57E00] font-bold'
                              : 'text-slate-100'
                        }`}
                      >
                        {piece.name}
                      </div>
                      <div className="text-[9px] font-mono-telemetry text-slate-400 tabular-nums truncate">
                        {formatPieceDimensions(piece)}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTogglePieceVisibility(piece.id)}
                    aria-label={
                      isHidden
                        ? language === 'es'
                          ? `Mostrar ${piece.name}`
                          : `Show ${piece.name}`
                        : language === 'es'
                          ? `Ocultar ${piece.name}`
                          : `Hide ${piece.name}`
                    }
                    title={
                      isHidden
                        ? language === 'es'
                          ? 'Mostrar pieza'
                          : 'Show part'
                        : language === 'es'
                          ? 'Ocultar pieza'
                          : 'Hide part'
                    }
                    className={`viewer-focus-ring w-6 h-6 rounded flex items-center justify-center shrink-0 cursor-pointer ${
                      isHidden
                        ? 'text-slate-500 hover:text-slate-200 bg-[#091218]/60'
                        : 'text-[#99EEFF]/80 hover:text-[#99EEFF] hover:bg-[#244156]'
                    }`}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
