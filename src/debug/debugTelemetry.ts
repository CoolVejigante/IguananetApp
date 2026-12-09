/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Lightweight ?debug=1 telemetry store for mobile WebGL diagnostics without DevTools.
 * When ?debug=1 is absent, all push/subscribe calls are strict no-ops (0 listeners, 0 extra loops).
 */

export const IS_DEBUG_MODE: boolean =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === '1';

export interface MainViewerDebugSnapshot {
  avgFps: number | null;
  minFps: number | null;
  frameTimeMs: number | null;
  devicePixelRatio: number;
  appliedPixelRatio: number;
  canvasWidthPx: number;
  canvasHeightPx: number;
  cssWidthPx: number;
  cssHeightPx: number;
  qualityProfile: string;
  auditProfileId: string;
  renderCalls: number;
  renderTriangles: number;
  memoryGeometries: number;
  memoryTextures: number;
  contextLostCount: number;
  contextRestoredCount: number;
  isContextLost: boolean;
  activeModel: string;
  updatedAtMs: number;
}

export interface VoidCanvasDebugSnapshot {
  devicePixelRatio: number;
  appliedPixelRatio: number;
  canvasWidthPx: number;
  canvasHeightPx: number;
  contextLostCount: number;
  contextRestoredCount: number;
  isContextLost: boolean;
  isDisabledByProfile?: boolean;
  updatedAtMs: number;
}

export interface DebugTelemetryState {
  main: MainViewerDebugSnapshot | null;
  voidCanvas: VoidCanvasDebugSnapshot | null;
}

type DebugListener = () => void;

let currentState: DebugTelemetryState = {
  main: null,
  voidCanvas: null
};

const listeners = new Set<DebugListener>();
let resetMinFpsHandler: (() => void) | null = null;

const notifyListeners = () => {
  listeners.forEach((listener) => {
    listener();
  });
};

export const pushMainDebugSnapshot = (snapshot: MainViewerDebugSnapshot): void => {
  if (!IS_DEBUG_MODE) return;
  currentState = {
    ...currentState,
    main: snapshot
  };
  notifyListeners();
};

export const pushVoidDebugSnapshot = (snapshot: VoidCanvasDebugSnapshot): void => {
  if (!IS_DEBUG_MODE) return;
  currentState = {
    ...currentState,
    voidCanvas: snapshot
  };
  notifyListeners();
};

export const registerResetMinFpsHandler = (handler: (() => void) | null): void => {
  if (!IS_DEBUG_MODE) return;
  resetMinFpsHandler = handler;
};

export const triggerResetMinFps = (): void => {
  if (!IS_DEBUG_MODE) return;
  resetMinFpsHandler?.();
};

export const getDebugTelemetryState = (): DebugTelemetryState => currentState;

export const subscribeDebugTelemetry = (listener: DebugListener): (() => void) => {
  if (!IS_DEBUG_MODE) {
    return () => {};
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export interface NavigatorHardwareCapabilities {
  deviceMemoryLabel: string;
  hardwareConcurrencyLabel: string;
}

export const readHardwareCapabilities = (): NavigatorHardwareCapabilities => {
  if (typeof navigator === 'undefined') {
    return { deviceMemoryLabel: 'n/d', hardwareConcurrencyLabel: 'n/d' };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryLabel =
    typeof nav.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
      ? `${nav.deviceMemory} GB`
      : 'n/d';
  const hardwareConcurrencyLabel =
    typeof nav.hardwareConcurrency === 'number' && Number.isFinite(nav.hardwareConcurrency)
      ? `${nav.hardwareConcurrency}`
      : 'n/d';

  return {
    deviceMemoryLabel,
    hardwareConcurrencyLabel
  };
};

export const formatDebugReportText = (state: DebugTelemetryState): string => {
  const hw = readHardwareCapabilities();
  const viewport =
    typeof window !== 'undefined'
      ? `${window.innerWidth}x${window.innerHeight} px`
      : 'n/d';
  const url = typeof window !== 'undefined' ? window.location.href : 'n/d';
  const dpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : 'n/d';

  const m = state.main;
  const v = state.voidCanvas;

  const lines = [
    '=== IGUANANET MOBILE DEBUG REPORT (?debug=1) ===',
    `Fecha: ${new Date().toISOString()}`,
    `URL: ${url}`,
    `Viewport CSS: ${viewport} | devicePixelRatio: ${dpr}`,
    `Hardware: deviceMemory=${hw.deviceMemoryLabel} | hardwareConcurrency=${hw.hardwareConcurrencyLabel}`,
    '',
    '[VISOR PRINCIPAL 3D]',
    `Modelo activo: ${m?.activeModel ?? 'n/d'}`,
    `FPS promedio / mínimo (ventana 10s): ${m?.avgFps ?? 'n/d'} / ${m?.minFps ?? 'n/d'} FPS`,
    `Frame time: ${m?.frameTimeMs != null ? `${m.frameTimeMs.toFixed(1)} ms` : 'n/d'}`,
    `devicePixelRatio / pixelRatio aplicado: ${m?.devicePixelRatio ?? dpr} / ${m?.appliedPixelRatio ?? 'n/d'}`,
    `Tamaño canvas (píxeles): ${m ? `${m.canvasWidthPx}x${m.canvasHeightPx} px (CSS ${m.cssWidthPx}x${m.cssHeightPx})` : 'n/d'}`,
    `Perfil de calidad: ${m?.qualityProfile ?? 'n/d'} (Audit: ${m?.auditProfileId ?? 'n/d'})`,
    `renderer.info -> draw calls: ${m?.renderCalls ?? 'n/d'} | triángulos: ${m?.renderTriangles ?? 'n/d'} | geometrías: ${m?.memoryGeometries ?? 'n/d'} | texturas: ${m?.memoryTextures ?? 'n/d'}`,
    `Contexto WebGL: ${m ? (m.isContextLost ? 'LOST' : 'OK') : 'n/d'} | lost=${m?.contextLostCount ?? 0} | restored=${m?.contextRestoredCount ?? 0}`,
    '',
    '[FONDO VOID (LAYER 0)]',
    `Estado WebGL: ${
      v?.isDisabledByProfile
        ? 'DESACTIVADO (Perfil BAJO · Gradiente CSS)'
        : v
          ? v.isContextLost
            ? 'LOST'
            : 'OK'
          : 'n/d'
    } | lost=${v?.contextLostCount ?? 0} | restored=${v?.contextRestoredCount ?? 0}`,
    `pixelRatio aplicado: ${v?.appliedPixelRatio ?? 'n/d'} | Tamaño canvas: ${v ? `${v.canvasWidthPx}x${v.canvasHeightPx} px` : 'n/d'}`
  ];

  return lines.join('\n');
};
