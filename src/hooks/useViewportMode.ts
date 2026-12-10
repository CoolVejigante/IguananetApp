/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Reactive viewport classification hook for adaptive Mobile Landscape scaling.
 */

import { useEffect, useState } from 'react';

export interface ViewportModeState {
  isShortLandscape: boolean;
  isUltraShortLandscape: boolean;
}

const getViewportMode = (): ViewportModeState => {
  if (typeof window === 'undefined') {
    return { isShortLandscape: false, isUltraShortLandscape: false };
  }
  const h = window.innerHeight;
  const w = window.innerWidth;
  const isLandscape = w > h;
  return {
    isShortLandscape: isLandscape && h <= 540,
    isUltraShortLandscape: isLandscape && h <= 390
  };
};

export function useViewportMode(): ViewportModeState {
  const [mode, setMode] = useState<ViewportModeState>(getViewportMode);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => {
      const next = getViewportMode();
      setMode((prev) =>
        prev.isShortLandscape === next.isShortLandscape &&
        prev.isUltraShortLandscape === next.isUltraShortLandscape
          ? prev
          : next
      );
    };

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      vv?.removeEventListener('resize', update);
    };
  }, []);

  return mode;
}
