/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ExpandableViewer: YouTube-style layered fullscreen container for the 3D Inspection Bay.
 * Layer 1: Native Fullscreen API (standard + webkit prefix, strictly typed, no `any`).
 * Layer 2: CSS Fixed Fallback (100dvh, solid backdrop, body scroll lock, safe-area insets) for iOS Safari / restricted iframes.
 * Layer 3: History pushState/popstate guard in CSS fallback so Back exits cleanly.
 * Orientation & Ergonomics:
 * - Native fullscreen only: best-effort screen.orientation.lock('landscape') inside try/catch; unlock on exit.
 * - Active expanded mode: Screen Wake Lock (auto re-acquire on visibilitychange, release on exit).
 * - Scoped touch-action: none, overscroll-behavior: none, and Safari gesture/multi-touch page-zoom lock.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';

export type ExpandModeKind = 'none' | 'native' | 'css-fallback';

export interface VendorFullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export interface VendorFullscreenElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface ScreenOrientationLike {
  lock?: (orientation: 'landscape') => Promise<void>;
  unlock?: () => void;
}

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
  removeEventListener: (type: 'release', listener: () => void) => void;
}

interface NavigatorWakeLockLike {
  wakeLock?: {
    request?: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

interface VendorGestureEvent extends UIEvent {
  scale: number;
  rotation: number;
}

const EXPANDED_HISTORY_MARKER = '__iguananetExpandedViewer';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const hasExpandedHistoryMarker = (): boolean => {
  if (typeof window === 'undefined') return false;
  const state = window.history.state;
  return isRecord(state) && state[EXPANDED_HISTORY_MARKER] === true;
};

const getNativeFullscreenElement = (doc: VendorFullscreenDocument): Element | null => {
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
};

const isNativeFullscreenSupported = (
  doc: VendorFullscreenDocument,
  el: VendorFullscreenElement | null
): boolean => {
  const docEnabled = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  if (!docEnabled || !el) return false;
  return (
    typeof el.requestFullscreen === 'function' ||
    typeof el.webkitRequestFullscreen === 'function'
  );
};

export interface ExpandableViewerRenderProps {
  isExpanded: boolean;
  expandMode: ExpandModeKind;
  toggleExpand: () => void;
  exitExpanded: () => void;
}

interface ExpandableViewerProps {
  id?: string;
  className?: string;
  expandedClassName?: string;
  onExpandedChange?: (expanded: boolean, mode: ExpandModeKind) => void;
  children: (props: ExpandableViewerRenderProps) => React.ReactNode;
}

export const ExpandableViewer: React.FC<ExpandableViewerProps> = ({
  id,
  className = '',
  expandedClassName = '',
  onExpandedChange,
  children
}) => {
  const containerRef = useRef<VendorFullscreenElement | null>(null);
  const [expandMode, setExpandMode] = useState<ExpandModeKind>('none');
  const expandModeRef = useRef<ExpandModeKind>('none');
  expandModeRef.current = expandMode;

  const pushedHistoryRef = useRef<boolean>(false);
  const orientationLockedRef = useRef<boolean>(false);
  const onExpandedChangeRef = useRef(onExpandedChange);
  onExpandedChangeRef.current = onExpandedChange;

  const isExpanded = expandMode !== 'none';

  useEffect(() => {
    onExpandedChangeRef.current?.(expandMode !== 'none', expandMode);
  }, [expandMode]);

  const tryUnlockOrientation = useCallback(() => {
    if (!orientationLockedRef.current) return;
    orientationLockedRef.current = false;
    if (typeof window === 'undefined') return;
    try {
      const orientation: ScreenOrientationLike | undefined = window.screen?.orientation;
      if (orientation && typeof orientation.unlock === 'function') {
        orientation.unlock();
      }
    } catch {
      // Orientation unlock unsupported or already released
    }
  }, []);

  const tryLockLandscapeInNative = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (expandModeRef.current !== 'native') return;
    try {
      const orientation: ScreenOrientationLike | undefined = window.screen?.orientation;
      if (!orientation || typeof orientation.lock !== 'function') return;
      await orientation.lock('landscape');
      if (expandModeRef.current === 'native') {
        orientationLockedRef.current = true;
      } else if (typeof orientation.unlock === 'function') {
        orientation.unlock();
      }
    } catch {
      orientationLockedRef.current = false;
      // Silently ignore when device/browser policy disallows orientation lock
    }
  }, []);

  const enterCssFallback = useCallback(() => {
    if (expandModeRef.current === 'css-fallback') return;
    if (typeof window !== 'undefined' && !hasExpandedHistoryMarker()) {
      const currentState = isRecord(window.history.state) ? window.history.state : {};
      window.history.pushState({ ...currentState, [EXPANDED_HISTORY_MARKER]: true }, '');
      pushedHistoryRef.current = true;
    }
    expandModeRef.current = 'css-fallback';
    setExpandMode('css-fallback');
  }, []);

  const enterExpanded = useCallback(async () => {
    if (typeof document === 'undefined') return;
    if (expandModeRef.current !== 'none') return;

    const doc = document as VendorFullscreenDocument;
    const el = containerRef.current;

    if (isNativeFullscreenSupported(doc, el) && el) {
      try {
        if (typeof el.requestFullscreen === 'function') {
          await Promise.resolve(el.requestFullscreen());
        } else if (typeof el.webkitRequestFullscreen === 'function') {
          await Promise.resolve(el.webkitRequestFullscreen());
        }
        if (getNativeFullscreenElement(doc) === el) {
          expandModeRef.current = 'native';
          setExpandMode('native');
          void tryLockLandscapeInNative();
          return;
        }
      } catch {
        // Fallback smoothly to CSS fixed mode when iframe/policy blocks requestFullscreen
      }
    }

    enterCssFallback();
  }, [enterCssFallback, tryLockLandscapeInNative]);

  const exitExpanded = useCallback(async () => {
    const currentMode = expandModeRef.current;
    if (currentMode === 'none') return;

    if (currentMode === 'native' && typeof document !== 'undefined') {
      const doc = document as VendorFullscreenDocument;
      expandModeRef.current = 'none';
      setExpandMode('none');
      tryUnlockOrientation();
      if (getNativeFullscreenElement(doc)) {
        try {
          if (typeof doc.exitFullscreen === 'function') {
            await Promise.resolve(doc.exitFullscreen());
          } else if (typeof doc.webkitExitFullscreen === 'function') {
            await Promise.resolve(doc.webkitExitFullscreen());
          }
        } catch {
          // Already exited
        }
      }
      return;
    }

    // CSS fallback exit: pop the history marker we pushed if it's still active
    expandModeRef.current = 'none';
    setExpandMode('none');
    if (pushedHistoryRef.current && hasExpandedHistoryMarker()) {
      pushedHistoryRef.current = false;
      window.history.back();
    } else {
      pushedHistoryRef.current = false;
    }
  }, [tryUnlockOrientation]);

  const toggleExpand = useCallback(() => {
    if (expandModeRef.current === 'none') {
      void enterExpanded();
    } else {
      void exitExpanded();
    }
  }, [enterExpanded, exitExpanded]);

  // Synchronize with native fullscreenchange / webkitfullscreenchange (including Esc exit)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const doc = document as VendorFullscreenDocument;

    const handleFullscreenChange = () => {
      const fsEl = getNativeFullscreenElement(doc);
      if (fsEl && fsEl === containerRef.current) {
        expandModeRef.current = 'native';
        setExpandMode('native');
        void tryLockLandscapeInNative();
      } else if (expandModeRef.current === 'native') {
        expandModeRef.current = 'none';
        setExpandMode('none');
        tryUnlockOrientation();
      }
    };

    doc.addEventListener('fullscreenchange', handleFullscreenChange);
    doc.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      doc.removeEventListener('fullscreenchange', handleFullscreenChange);
      doc.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [tryLockLandscapeInNative, tryUnlockOrientation]);

  // Lock body & html scroll/overscroll while expanded (especially CSS fallback & Android/iOS bounce)
  useEffect(() => {
    if (!isExpanded || typeof document === 'undefined') return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;

    document.body.style.overscrollBehavior = 'none';
    document.documentElement.style.overscrollBehavior = 'none';

    if (expandMode === 'css-fallback') {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      if (expandMode === 'css-fallback') {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
      }
    };
  }, [isExpanded, expandMode]);

  // Scoped gesture & Safari page-zoom prevention strictly inside expanded viewer
  useEffect(() => {
    if (!isExpanded) return;
    const el = containerRef.current;
    if (!el) return;

    const preventSafariGesture = (event: Event) => {
      const gestureEvent = event as VendorGestureEvent;
      if (typeof gestureEvent.preventDefault === 'function') {
        gestureEvent.preventDefault();
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      const isScrollableDrawer = Boolean(target?.closest('[data-scrollable-drawer="true"]'));
      const isRangeControl = target?.tagName === 'INPUT';

      // Multi-touch inside expanded viewer should drive Three.js camera pinch, never browser page zoom
      if (event.touches.length >= 2) {
        if (event.cancelable) {
          event.preventDefault();
        }
        return;
      }

      // Prevent pull-to-refresh / rubber-band scroll outside explicitly scrollable drawers & sliders
      if (!isScrollableDrawer && !isRangeControl && event.cancelable) {
        event.preventDefault();
      }
    };

    el.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    el.addEventListener('gesturechange', preventSafariGesture, { passive: false });
    el.addEventListener('gestureend', preventSafariGesture, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      el.removeEventListener('gesturestart', preventSafariGesture);
      el.removeEventListener('gesturechange', preventSafariGesture);
      el.removeEventListener('gestureend', preventSafariGesture);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isExpanded]);

  // Automatic Screen Wake Lock while expanded mode is active
  useEffect(() => {
    if (!isExpanded || typeof document === 'undefined' || typeof navigator === 'undefined') {
      return;
    }

    let isActive = true;
    let sentinel: WakeLockSentinelLike | null = null;

    const handleSentinelRelease = () => {
      sentinel = null;
    };

    const acquireWakeLock = async () => {
      if (!isActive || document.visibilityState !== 'visible') return;
      const nav: NavigatorWakeLockLike = navigator;
      if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') return;

      try {
        const nextSentinel = await nav.wakeLock.request('screen');
        if (!isActive) {
          void nextSentinel.release().catch(() => {});
          return;
        }
        sentinel = nextSentinel;
        sentinel.addEventListener('release', handleSentinelRelease);
      } catch {
        // Wake Lock may be denied by battery saver or iframe permissions; ignore silently
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isActive && !sentinel) {
        void acquireWakeLock();
      }
    };

    void acquireWakeLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isActive = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinel && !sentinel.released) {
        sentinel.removeEventListener('release', handleSentinelRelease);
        void sentinel.release().catch(() => {});
      }
      sentinel = null;
    };
  }, [isExpanded]);

  // Handle browser/mobile Back button in CSS fallback
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      if (expandModeRef.current === 'css-fallback' && !hasExpandedHistoryMarker()) {
        pushedHistoryRef.current = false;
        expandModeRef.current = 'none';
        setExpandMode('none');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keyboard shortcuts: [E] toggles expand, [Esc] exits (bubble phase so modals/measure capture first)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)) {
        return;
      }

      if (e.code === 'KeyE' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleExpand();
        return;
      }

      if (e.key === 'Escape' && expandModeRef.current !== 'none') {
        e.preventDefault();
        e.stopPropagation();
        void exitExpanded();
      }
    };

    window.addEventListener('keydown', handleKeyDown, false);
    return () => window.removeEventListener('keydown', handleKeyDown, false);
  }, [toggleExpand, exitExpanded]);

  // Ensure leftover orientation lock / CSS history entry is cleaned up if unmounted
  useEffect(() => {
    return () => {
      tryUnlockOrientation();
      if (pushedHistoryRef.current && hasExpandedHistoryMarker()) {
        pushedHistoryRef.current = false;
        window.history.back();
      }
    };
  }, [tryUnlockOrientation]);

  const fallbackClass =
    expandMode === 'css-fallback'
      ? 'fixed inset-0 z-50 h-dvh-fallback w-full bg-[#091218] touch-none overscroll-none'
      : expandMode === 'native'
        ? 'w-full h-full bg-[#091218] touch-none overscroll-none'
        : '';

  return (
    <div
      id={id}
      ref={containerRef}
      data-expand-mode={expandMode}
      style={isExpanded ? { touchAction: 'none', overscrollBehavior: 'none' } : undefined}
      className={`viewer-motion ${className} ${isExpanded ? `${fallbackClass} ${expandedClassName}` : ''}`.trim()}
    >
      {children({
        isExpanded,
        expandMode,
        toggleExpand,
        exitExpanded
      })}
    </div>
  );
};
