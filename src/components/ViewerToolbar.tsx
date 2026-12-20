/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Compact single-row desktop toolbar for the 3D Inspection Bay.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Ruler,
  Split,
  Sun,
  User
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import {
  type UnitSystem,
  formatHumanHeightBadge,
  formatSkyscraperHeightBadge
} from '../three/units';

type OpenMenuId = 'view' | 'light' | null;
type MenuPlacement = 'top' | 'bottom';

export interface ViewerToolbarProps {
  language: 'es' | 'en';
  isWireframe: boolean;
  onToggleWireframe: () => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  isMeasureMode: boolean;
  measureLabel: string;
  onToggleMeasure: () => void;
  isExplodedView: boolean;
  activeExplodedCount: number;
  onToggleExplodedView: () => void;
  exposure: number;
  exposureLabel: string;
  onChangeExposure: (val: number) => void;
  modelYawDeg: number;
  onRotateYaw90: () => void;
  onGroundModel: () => void;
  unitSystem: UnitSystem;
  showHumanComparison: boolean;
  onToggleHumanComparison: () => void;
  showSkyscraperComparison: boolean;
  onToggleSkyscraperComparison: () => void;
}

const VIEW_MENU_ESTIMATED_HEIGHT = 404;
const VIEW_MENU_WIDTH = 252;
const LIGHT_MENU_ESTIMATED_HEIGHT = 96;
const LIGHT_MENU_WIDTH = 232;
const VIEW_MENU_ID = 'viewer-toolbar-view-menu';
const LIGHT_MENU_ID = 'viewer-toolbar-light-menu';

interface MenuPosition {
  placement: MenuPlacement;
  top?: number;
  bottom?: number;
  left: number;
}

export const ViewerToolbar: React.FC<ViewerToolbarProps> = ({
  language,
  isWireframe,
  onToggleWireframe,
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
  isMeasureMode,
  measureLabel,
  onToggleMeasure,
  isExplodedView,
  activeExplodedCount,
  onToggleExplodedView,
  exposure,
  exposureLabel,
  onChangeExposure,
  modelYawDeg,
  onRotateYaw90,
  onGroundModel,
  unitSystem,
  showHumanComparison,
  onToggleHumanComparison,
  showSkyscraperComparison,
  onToggleSkyscraperComparison
}) => {
  const [openMenu, setOpenMenu] = useState<OpenMenuId>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition>({
    placement: 'top',
    bottom: 56,
    left: 12
  });

  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const viewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lightTriggerRef = useRef<HTMLButtonElement | null>(null);
  const viewItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const exposureSliderRef = useRef<HTMLInputElement | null>(null);
  const pendingFocusTargetRef = useRef<'first' | 'last' | 'slider' | null>(null);

  const isViewIndicatorActive =
    isWireframe || autoRotate || showHumanComparison || showSkyscraperComparison;
  const isExplodeDisabled = activeExplodedCount < 2;

  const computeMenuPosition = useCallback(
    (menu: 'view' | 'light'): MenuPosition => {
      const trigger = menu === 'view' ? viewTriggerRef.current : lightTriggerRef.current;
      const estimatedHeight =
        menu === 'view' ? VIEW_MENU_ESTIMATED_HEIGHT : LIGHT_MENU_ESTIMATED_HEIGHT;
      const estimatedWidth = menu === 'view' ? VIEW_MENU_WIDTH : LIGHT_MENU_WIDTH;

      if (!trigger || typeof window === 'undefined') {
        return { placement: 'top', bottom: 56, left: 12 };
      }

      const rect = trigger.getBoundingClientRect();
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      const shouldFlipDown = spaceAbove < estimatedHeight + 12 && spaceBelow > spaceAbove;

      const rawLeft = menu === 'light' ? rect.right - estimatedWidth : rect.left;
      const clampedLeft = Math.max(
        8,
        Math.min(rawLeft, window.innerWidth - estimatedWidth - 8)
      );

      if (shouldFlipDown) {
        return {
          placement: 'bottom',
          top: Math.round(rect.bottom + 8),
          left: Math.round(clampedLeft)
        };
      }
      return {
        placement: 'top',
        bottom: Math.round(window.innerHeight - rect.top + 8),
        left: Math.round(clampedLeft)
      };
    },
    []
  );

  const closeMenu = useCallback((returnFocusTo?: 'view' | 'light') => {
    setOpenMenu(null);
    if (returnFocusTo === 'view') {
      requestAnimationFrame(() => viewTriggerRef.current?.focus());
    } else if (returnFocusTo === 'light') {
      requestAnimationFrame(() => lightTriggerRef.current?.focus());
    }
  }, []);

  const toggleMenu = useCallback(
    (menu: 'view' | 'light', focusTarget: 'first' | 'last' | 'slider' | null = null) => {
      soundEngine.playClickSound();
      setOpenMenu((prev) => {
        if (prev === menu) {
          pendingFocusTargetRef.current = null;
          return null;
        }
        setMenuPosition(computeMenuPosition(menu));
        pendingFocusTargetRef.current = focusTarget;
        return menu;
      });
    },
    [computeMenuPosition]
  );

  // Move focus into newly opened menu when opened via keyboard
  useEffect(() => {
    const target = pendingFocusTargetRef.current;
    if (!openMenu || !target) return;
    pendingFocusTargetRef.current = null;

    const rafId = requestAnimationFrame(() => {
      if (openMenu === 'view') {
        const items = viewItemRefs.current.filter(Boolean) as HTMLButtonElement[];
        if (items.length === 0) return;
        if (target === 'last') {
          items[items.length - 1]?.focus();
        } else {
          items[0]?.focus();
        }
      } else if (openMenu === 'light' && target === 'slider') {
        exposureSliderRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [openMenu]);

  // Close on outside click/pointerdown and Escape; recalculate flip & anchor on resize/scroll
  useEffect(() => {
    if (!openMenu) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (toolbarRef.current && target && !toolbarRef.current.contains(target)) {
        setOpenMenu(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeMenu(openMenu);
    };

    const handleReposition = () => {
      setMenuPosition(computeMenuPosition(openMenu));
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    window.addEventListener('keydown', handleEscape, true);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      window.removeEventListener('keydown', handleEscape, true);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [openMenu, closeMenu, computeMenuPosition]);

  const handleViewTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (openMenu !== 'view') {
        toggleMenu('view', event.key === 'ArrowUp' ? 'last' : 'first');
      } else {
        const items = viewItemRefs.current.filter(Boolean) as HTMLButtonElement[];
        if (items.length > 0) {
          (event.key === 'ArrowUp' ? items[items.length - 1] : items[0])?.focus();
        }
      }
    }
  };

  const handleViewMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = viewItemRefs.current.filter(Boolean) as HTMLButtonElement[];
    if (items.length === 0) return;

    const currentIndex = items.findIndex((el) => el === document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
      items[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
      items[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setOpenMenu(null);
    }
  };

  const handleLightTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (openMenu !== 'light') {
        toggleMenu('light', 'slider');
      } else {
        exposureSliderRef.current?.focus();
      }
    }
  };

  const viewLabel = language === 'es' ? 'VISTA' : 'VIEW';
  const viewAriaLabel =
    language === 'es'
      ? `Menú de vista: wireframe, rotación 360° y centrar${isViewIndicatorActive ? ' (opciones activas)' : ''}`
      : `View menu: wireframe, 360° rotation, and reset${isViewIndicatorActive ? ' (active options)' : ''}`;
  const viewTooltip =
    language === 'es'
      ? 'Opciones de vista: Wireframe, Rotación 360° y Centrar'
      : 'View options: Wireframe, 360° Rotation, and Reset';

  const measureAriaLabel =
    language === 'es'
      ? `Herramienta de medición métrica${isMeasureMode ? ' (activa)' : ''}. Esc cancela.`
      : `Metric measurement tool${isMeasureMode ? ' (active)' : ''}. Esc cancels.`;
  const measureTooltip =
    language === 'es'
      ? 'Medir distancias reales sobre el modelo 3D [ESC cancela]'
      : 'Measure real distances on the 3D model [ESC cancels]';

  const explodedBaseLabel = language === 'es' ? 'VISTA EXPLOSIONADA' : 'EXPLODED VIEW';
  const explodedLabelWithCount = `${explodedBaseLabel}${activeExplodedCount > 0 ? ` [${activeExplodedCount}]` : ''}`;
  const explodedTooltip = isExplodeDisabled
    ? language === 'es'
      ? 'Modelo de una sola malla; sin piezas separables'
      : 'Single-mesh model; no separable parts'
    : language === 'es'
      ? 'Alternar vista explosionada de componentes'
      : 'Toggle exploded view of components';

  const lightLabel = language === 'es' ? 'LUZ' : 'LIGHT';
  const lightAriaLabel =
    language === 'es'
      ? `Control de luz y exposición (${exposure.toFixed(1)})`
      : `Light and exposure control (${exposure.toFixed(1)})`;
  const lightTooltip =
    language === 'es'
      ? `Ajustar exposición de iluminación (EXP ${exposure.toFixed(1)})`
      : `Adjust lighting exposure (EXP ${exposure.toFixed(1)})`;

  const popoverStyle: React.CSSProperties =
    menuPosition.placement === 'bottom'
      ? { top: menuPosition.top, left: menuPosition.left }
      : { bottom: menuPosition.bottom, left: menuPosition.left };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={language === 'es' ? 'Barra de herramientas del visor 3D' : '3D viewer toolbar'}
      data-viewer-toolbar-menu-open={openMenu ? 'true' : undefined}
      className="studio-full-dock @container relative z-30 overflow-visible bg-[#0e1b24]/95 border-t border-[#99EEFF]/25 h-12 min-h-[48px] px-3 sm:px-4 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] flex-nowrap items-center justify-center gap-2 text-xs shrink-0"
    >
      {/* 1. VISTA ▾ (Menu: WIREFRAME, ROTACIÓN 360°, CENTRAR) */}
      <div className="relative shrink-0">
        <button
          ref={viewTriggerRef}
          type="button"
          onClick={() => toggleMenu('view')}
          onKeyDown={handleViewTriggerKeyDown}
          aria-haspopup="menu"
          aria-expanded={openMenu === 'view'}
          aria-controls={VIEW_MENU_ID}
          aria-label={viewAriaLabel}
          title={viewTooltip}
          className={`viewer-focus-ring min-h-[40px] h-[40px] px-2.5 @[480px]:px-3 rounded flex items-center gap-1.5 font-mono-telemetry font-bold border transition-all duration-150 cursor-pointer whitespace-nowrap ${
            openMenu === 'view'
              ? 'bg-[#162937] text-white border-[#F57E00] shadow-[0_0_10px_rgba(245,126,0,0.3)]'
              : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30 hover:border-[#99EEFF] hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
          <span className="hidden @[480px]:inline">{viewLabel}</span>
          {isViewIndicatorActive && (
            <span
              className="w-2 h-2 rounded-full bg-[#F57E00] shadow-[0_0_6px_rgba(245,126,0,0.9)] shrink-0"
              aria-hidden="true"
            />
          )}
          {openMenu === 'view' ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
          )}
        </button>

        {openMenu === 'view' && (
          <div
            id={VIEW_MENU_ID}
            role="menu"
            aria-label={language === 'es' ? 'Opciones de vista' : 'View options'}
            onKeyDown={handleViewMenuKeyDown}
            style={popoverStyle}
            className="fixed z-50 w-[228px] p-1.5 rounded-lg bg-[#0e1b24]/98 backdrop-blur-md border border-[#99EEFF]/45 shadow-2xl flex flex-col gap-1"
          >
            <button
              ref={(el) => {
                viewItemRefs.current[0] = el;
              }}
              type="button"
              role="menuitemcheckbox"
              aria-checked={isWireframe}
              aria-label={
                language === 'es'
                  ? `Wireframe${isWireframe ? ' (activo)' : ''}`
                  : `Wireframe${isWireframe ? ' (active)' : ''}`
              }
              title={
                language === 'es'
                  ? 'Alternar visualización de malla wireframe'
                  : 'Toggle wireframe mesh overlay'
              }
              onClick={() => {
                onToggleWireframe();
                closeMenu('view');
              }}
              className={`viewer-focus-ring min-h-[40px] w-full px-3 py-2 rounded flex items-center justify-between gap-2 font-mono-telemetry text-xs font-bold border transition-colors duration-150 cursor-pointer text-left ${
                isWireframe
                  ? 'bg-[#F57E00] text-black border-[#F57E00] shadow-[0_0_12px_rgba(245,126,0,0.45)]'
                  : 'bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>WIREFRAME</span>
              </span>
              {isWireframe && (
                <span className="w-2 h-2 rounded-full bg-black/80 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              ref={(el) => {
                viewItemRefs.current[1] = el;
              }}
              type="button"
              role="menuitemcheckbox"
              aria-checked={autoRotate}
              aria-label={
                language === 'es'
                  ? `Rotación 360°${autoRotate ? ' (activa)' : ''}`
                  : `360° Rotation${autoRotate ? ' (active)' : ''}`
              }
              title={
                language === 'es'
                  ? 'Activar o pausar animación de rotación en 360 grados'
                  : 'Toggle 360° turntable asset rotation animation'
              }
              onClick={() => {
                onToggleAutoRotate();
                closeMenu('view');
              }}
              className={`viewer-focus-ring min-h-[40px] w-full px-3 py-2 rounded flex items-center justify-between gap-2 font-mono-telemetry text-xs font-bold border transition-colors duration-150 cursor-pointer text-left ${
                autoRotate
                  ? 'bg-[#F57E00] text-black border-[#F57E00] shadow-[0_0_12px_rgba(245,126,0,0.45)]'
                  : 'bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <RotateCw
                  className={`w-3.5 h-3.5 shrink-0 ${autoRotate ? 'animate-spin motion-reduce:animate-none' : ''}`}
                  style={autoRotate ? { animationDuration: '4s' } : undefined}
                  aria-hidden="true"
                />
                <span>{language === 'es' ? 'ROTACIÓN 360°' : '360° ROTATION'}</span>
              </span>
              {autoRotate && (
                <span className="w-2 h-2 rounded-full bg-black/80 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              ref={(el) => {
                viewItemRefs.current[2] = el;
              }}
              type="button"
              role="menuitem"
              aria-label={language === 'es' ? 'Centrar cámara' : 'Reset camera'}
              title={language === 'es' ? 'Centrar perspectiva de cámara' : 'Reset camera perspective'}
              onClick={() => {
                onResetCamera();
                closeMenu('view');
              }}
              className="viewer-focus-ring min-h-[40px] w-full px-3 py-2 rounded flex items-center gap-2 font-mono-telemetry text-xs font-bold border bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white transition-colors duration-150 cursor-pointer text-left"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
              <span>{language === 'es' ? 'CENTRAR' : 'RESET'}</span>
            </button>

            <div className="my-0.5 pt-1 border-t border-[#99EEFF]/20 flex flex-col gap-1">
              <span className="px-2 pt-0.5 text-[10px] font-mono-telemetry font-bold tracking-wider uppercase text-slate-400">
                {language === 'es' ? 'ORIENTACIÓN' : 'ORIENTATION'}
              </span>

              <button
                ref={(el) => {
                  viewItemRefs.current[3] = el;
                }}
                type="button"
                role="menuitem"
                aria-label={
                  language === 'es'
                    ? `Girar modelo 90 grados (actual: ${modelYawDeg}°)`
                    : `Rotate model 90 degrees (current: ${modelYawDeg}°)`
                }
                title={
                  language === 'es'
                    ? 'Girar el modelo 90° alrededor del eje vertical'
                    : 'Rotate model 90° around the vertical axis'
                }
                onClick={() => {
                  onRotateYaw90();
                }}
                className="viewer-focus-ring min-h-[38px] w-full px-3 py-1.5 rounded flex items-center justify-between gap-2 font-mono-telemetry text-xs font-bold border bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white transition-colors duration-150 cursor-pointer text-left"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
                  <span>{language === 'es' ? 'GIRAR 90°' : 'ROTATE 90°'}</span>
                </span>
                <span className="text-[10px] text-[#99EEFF] tabular-nums">{modelYawDeg}°</span>
              </button>

              <button
                ref={(el) => {
                  viewItemRefs.current[4] = el;
                }}
                type="button"
                role="menuitem"
                aria-label={
                  language === 'es' ? 'Apoyar el modelo en el piso' : 'Ground model to floor'
                }
                title={
                  language === 'es'
                    ? 'Alinear la base del modelo con y = 0 sobre la grilla'
                    : 'Align model base with y = 0 on the floor grid'
                }
                onClick={() => {
                  onGroundModel();
                  closeMenu('view');
                }}
                className="viewer-focus-ring min-h-[38px] w-full px-3 py-1.5 rounded flex items-center gap-2 font-mono-telemetry text-xs font-bold border bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#F57E00]/60 hover:text-white transition-colors duration-150 cursor-pointer text-left"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-[#F57E00] shrink-0" aria-hidden="true" />
                <span>{language === 'es' ? 'APOYAR EN EL PISO' : 'GROUND TO FLOOR'}</span>
              </button>

              <div className="my-0.5 border-t border-[#99EEFF]/20" role="separator" />
              <div className="px-2 pt-0.5 pb-0.5 text-[10px] font-mono-telemetry font-bold uppercase tracking-wider text-slate-400">
                {language === 'es' ? 'COMPARACIÓN VISUAL (ARRASTRABLE)' : 'VISUAL COMPARISON (DRAGGABLE)'}
              </div>

              <button
                ref={(el) => {
                  viewItemRefs.current[5] = el;
                }}
                type="button"
                role="menuitemcheckbox"
                aria-checked={showHumanComparison}
                aria-label={
                  language === 'es'
                    ? `Comparar con figura humana ${formatHumanHeightBadge(unitSystem)} (${showHumanComparison ? 'activa' : 'inactiva'})`
                    : `Compare with human figure ${formatHumanHeightBadge(unitSystem)} (${showHumanComparison ? 'on' : 'off'})`
                }
                title={
                  language === 'es'
                    ? 'Mostrar figura humana de 1.75 m (arrastrable sobre el piso)'
                    : 'Toggle 1.75 m human silhouette (draggable on floor)'
                }
                onClick={onToggleHumanComparison}
                className={`viewer-focus-ring min-h-[38px] w-full px-3 py-1.5 rounded flex items-center justify-between gap-2 font-mono-telemetry text-xs font-bold border transition-colors duration-150 cursor-pointer text-left ${
                  showHumanComparison
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <User
                    className={`w-3.5 h-3.5 shrink-0 ${showHumanComparison ? 'text-black' : 'text-[#99EEFF]'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {language === 'es' ? 'PERSONA' : 'HUMAN'}
                  </span>
                </span>
                <span
                  className={`text-[10px] shrink-0 tabular-nums ${
                    showHumanComparison ? 'text-black font-black' : 'text-[#99EEFF]'
                  }`}
                >
                  {formatHumanHeightBadge(unitSystem)}
                </span>
              </button>

              <button
                ref={(el) => {
                  viewItemRefs.current[6] = el;
                }}
                type="button"
                role="menuitemcheckbox"
                aria-checked={showSkyscraperComparison}
                aria-label={
                  language === 'es'
                    ? `Comparar con rascacielos promedio ${formatSkyscraperHeightBadge(unitSystem)} (${showSkyscraperComparison ? 'activo' : 'inactivo'})`
                    : `Compare with average skyscraper ${formatSkyscraperHeightBadge(unitSystem)} (${showSkyscraperComparison ? 'on' : 'off'})`
                }
                title={
                  language === 'es'
                    ? 'Mostrar rascacielos promedio de 150 m (arrastrable sobre el piso)'
                    : 'Toggle 150 m average skyscraper (draggable on floor)'
                }
                onClick={onToggleSkyscraperComparison}
                className={`viewer-focus-ring min-h-[38px] w-full px-3 py-1.5 rounded flex items-center justify-between gap-2 font-mono-telemetry text-xs font-bold border transition-colors duration-150 cursor-pointer text-left ${
                  showSkyscraperComparison
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#162937] text-slate-200 border-transparent hover:bg-[#244156] hover:border-[#99EEFF]/40 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Building2
                    className={`w-3.5 h-3.5 shrink-0 ${showSkyscraperComparison ? 'text-black' : 'text-[#99EEFF]'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {language === 'es' ? 'RASCACIELOS' : 'SKYSCRAPER'}
                  </span>
                </span>
                <span
                  className={`text-[10px] shrink-0 tabular-nums ${
                    showSkyscraperComparison ? 'text-black font-black' : 'text-[#99EEFF]'
                  }`}
                >
                  {formatSkyscraperHeightBadge(unitSystem)}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. MEDIR (Direct toggle, no menu) */}
      <button
        type="button"
        onClick={() => {
          setOpenMenu(null);
          onToggleMeasure();
        }}
        aria-pressed={isMeasureMode}
        aria-label={measureAriaLabel}
        title={measureTooltip}
        className={`viewer-focus-ring min-h-[40px] h-[40px] px-3 rounded flex items-center gap-1.5 font-mono-telemetry font-bold border transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
          isMeasureMode
            ? 'bg-[#F57E00] text-black border-[#F57E00] shadow-[0_0_12px_rgba(245,126,0,0.45)]'
            : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30 hover:border-[#99EEFF] hover:text-white'
        }`}
      >
        <Ruler className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{measureLabel}</span>
      </button>

      {/* 3. VISTA EXPLOSIONADA [n] (Direct toggle, preserves count & disabled state) */}
      <span className="inline-flex min-w-0 shrink" title={explodedTooltip}>
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            onToggleExplodedView();
          }}
          disabled={isExplodeDisabled}
          aria-pressed={isExplodedView}
          aria-label={`${explodedLabelWithCount}${isExplodedView ? (language === 'es' ? ' (activa)' : ' (active)') : ''}`}
          className={`viewer-focus-ring min-h-[40px] h-[40px] px-3 rounded flex items-center gap-1.5 font-mono-telemetry font-bold border transition-all duration-150 whitespace-nowrap min-w-0 ${
            isExplodeDisabled
              ? 'bg-[#244156]/40 text-slate-500 border-slate-600/40 cursor-not-allowed opacity-60'
              : isExplodedView
                ? 'bg-[#F57E00] text-black border-[#F57E00] shadow-[0_0_12px_rgba(245,126,0,0.5)] cursor-pointer'
                : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30 hover:border-[#99EEFF] hover:text-white cursor-pointer'
          }`}
        >
          <Split className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{explodedLabelWithCount}</span>
        </button>
      </span>

      {/* 4. ☀ ▾ (Luz: Exposure slider menu; stays open while dragging) */}
      <div className="relative shrink-0">
        <button
          ref={lightTriggerRef}
          type="button"
          onClick={() => toggleMenu('light')}
          onKeyDown={handleLightTriggerKeyDown}
          aria-haspopup="menu"
          aria-expanded={openMenu === 'light'}
          aria-controls={LIGHT_MENU_ID}
          aria-label={lightAriaLabel}
          title={lightTooltip}
          className={`viewer-focus-ring min-h-[40px] h-[40px] px-2.5 @[560px]:px-3 rounded flex items-center gap-1.5 font-mono-telemetry font-bold border transition-all duration-150 cursor-pointer whitespace-nowrap ${
            openMenu === 'light'
              ? 'bg-[#162937] text-white border-[#F57E00] shadow-[0_0_10px_rgba(245,126,0,0.3)]'
              : 'bg-[#244156] text-slate-200 border-[#99EEFF]/30 hover:border-[#99EEFF] hover:text-white'
          }`}
        >
          <Sun className="w-3.5 h-3.5 text-[#F57E00] shrink-0" aria-hidden="true" />
          <span className="hidden @[560px]:inline">{lightLabel}</span>
          {openMenu === 'light' ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" aria-hidden="true" />
          )}
        </button>

        {openMenu === 'light' && (
          <div
            id={LIGHT_MENU_ID}
            role="menu"
            aria-label={language === 'es' ? 'Ajuste de exposición de luz' : 'Lighting exposure control'}
            style={popoverStyle}
            className="fixed z-50 w-[232px] p-3 rounded-lg bg-[#0e1b24]/98 backdrop-blur-md border border-[#99EEFF]/45 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 mb-2 font-mono-telemetry text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                <Sun className="w-3.5 h-3.5 text-[#F57E00] shrink-0" aria-hidden="true" />
                <span>EXP</span>
              </span>
              <span className="text-[#99EEFF] font-bold tabular-nums">{exposure.toFixed(1)}</span>
            </div>
            <input
              ref={exposureSliderRef}
              type="range"
              min="0.6"
              max="2.2"
              step="0.1"
              value={exposure}
              aria-label={exposureLabel}
              onChange={(e) => onChangeExposure(parseFloat(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  setOpenMenu(null);
                }
              }}
              className="viewer-focus-ring w-full h-6 touch-none accent-[#F57E00] cursor-pointer"
            />
            <div className="flex items-center justify-between mt-1 font-mono-telemetry text-[10px] text-slate-400">
              <span>0.6</span>
              <span>1.4</span>
              <span>2.2</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
