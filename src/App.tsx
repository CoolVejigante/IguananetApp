/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * IGUANANET | Luis Casanova
 * Interactive 3D Web Studio · Zero-Scroll 3-Panel Architecture + Top-Bar Overlay Drawer
 *
 * Layer 0: The Void (Three.js WebGL Interactive Canvas)
 * Layer 1: Zero-Scroll Studio Workspace (Catalog Rail | 3D Inspection Bay | Educational Inspector)
 * Layer 2: Fixed Top Glass HUD & Portfolio/Roadmap Overlay Drawer
 * Layer 3: Quick Language Selector & Optional Boot Gatekeeper
 */

import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { soundEngine } from './services/sound-effects';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { InspectionDataProvider, useInspectionData } from './context/InspectionDataContext';
import { QualityProvider, useQuality } from './context/QualityContext';
import { IguanaGlassHUD } from './components/IguanaGlassHUD';
import { IguanaGatekeeper } from './components/IguanaGatekeeper';
import { PortfolioRoadmapDrawer } from './components/PortfolioRoadmapDrawer';
import { AppErrorBoundary, getAppErrorBoundaryTexts } from './components/AppErrorBoundary';
import { IS_DEBUG_MODE, pushVoidDebugSnapshot } from './debug/debugTelemetry';
import type { BuiltinModelId } from './models/registry';

let hasEnteredStudioInSession = false;

const IguanaVoidCanvas = React.lazy(() => import('./components/IguanaVoidCanvas'));
const IguanaPortfolioMatrix = React.lazy(() => import('./components/IguanaPortfolioMatrix'));
const MobileDebugOverlay = IS_DEBUG_MODE
  ? React.lazy(() => import('./components/MobileDebugOverlay'))
  : null;

const StaticVoidGradient: React.FC = () => (
  <div
    className="fixed inset-0 z-0 pointer-events-none select-none bg-[radial-gradient(ellipse_at_top,#244156_0%,#162937_55%,#091218_100%)]"
    style={{ zIndex: 0 }}
    aria-hidden="true"
  />
);

function AppContent() {
  const { t } = useLanguage();
  const { profile, tier, reportWebglContextLoss } = useQuality();
  const {
    activeOverlayDrawer,
    setActiveOverlayDrawer,
    setMobileStudioTab,
    isStudioChromeHidden,
    setIsStudioChromeHidden
  } = useInspectionData();

  const [showGatekeeper, setShowGatekeeper] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('brief')) {
      return false;
    }
    return !hasEnteredStudioInSession;
  });
  const [hasEnteredPortfolio, setHasEnteredPortfolio] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('brief')) {
      return true;
    }
    return hasEnteredStudioInSession;
  });
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const [isViewerExpanded, setIsViewerExpanded] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [externalInspectRequest, setExternalInspectRequest] = useState<{
    modelId: BuiltinModelId;
    seq: number;
  } | null>(null);

  // Sync ?debug=1 snapshot when Void WebGL is replaced by CSS gradient (LOW tier)
  useEffect(() => {
    if (!IS_DEBUG_MODE || profile.enableVoidCanvas) return;
    pushVoidDebugSnapshot({
      devicePixelRatio:
        typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
          ? window.devicePixelRatio
          : 1,
      appliedPixelRatio: 1,
      canvasWidthPx: 0,
      canvasHeightPx: 0,
      contextLostCount: 0,
      contextRestoredCount: 0,
      isContextLost: false,
      isDisabledByProfile: true,
      updatedAtMs: performance.now()
    });
  }, [profile.enableVoidCanvas]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMute(next);
      return next;
    });
  }, []);

  const handleToggleTheaterMode = useCallback(() => {
    setIsTheaterMode((prev) => !prev);
  }, []);

  const handleExternalInspectModel = useCallback((modelId: BuiltinModelId) => {
    setExternalInspectRequest((prev) => ({
      modelId,
      seq: (prev?.seq ?? 0) + 1
    }));
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)) {
        return;
      }

      if (e.key === 'Escape' && isStudioChromeHidden && !isViewerExpanded) {
        setIsStudioChromeHidden(false);
        return;
      }

      // Hotkey F: Desktop Theater Mode
      if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          e.preventDefault();
          setIsTheaterMode((prev) => !prev);
          soundEngine.playClickSound();
        }
      }
      // Hotkey M: Mute
      else if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleToggleMute();
      }
      // Numeric Keys 1-3: Quick studio view & overlay drawers (disabled while viewer is expanded)
      else if (['1', '2', '3'].includes(e.key) && !e.ctrlKey && !e.metaKey && !isViewerExpanded) {
        soundEngine.playPillarSwitchSound();
        setIsStudioChromeHidden(false);
        if (e.key === '1') {
          setActiveOverlayDrawer('none');
          setMobileStudioTab('viewer');
        } else if (e.key === '2') {
          setActiveOverlayDrawer(activeOverlayDrawer === 'profile' ? 'none' : 'profile');
        } else if (e.key === '3') {
          setActiveOverlayDrawer(activeOverlayDrawer === 'roadmap' ? 'none' : 'roadmap');
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    handleToggleMute,
    isViewerExpanded,
    isStudioChromeHidden,
    setIsStudioChromeHidden,
    activeOverlayDrawer,
    setActiveOverlayDrawer,
    setMobileStudioTab
  ]);

  return (
    <div
      data-quality-tier={tier}
      data-viewer-mode={isViewerExpanded ? 'expanded' : isTheaterMode ? 'theater' : 'normal'}
      className="relative w-full h-dvh-fallback bg-[#091218] text-slate-100 flex flex-col overflow-hidden select-none"
    >
      {/* LAYER 0: The Void (Dynamic WebGL Canvas in HIGH/MEDIUM; paused while viewer expanded; CSS gradient in LOW) */}
      {profile.enableVoidCanvas ? (
        <Suspense fallback={<StaticVoidGradient />}>
          <IguanaVoidCanvas
            maxPixelRatio={profile.voidMaxPixelRatio}
            particleCount={profile.voidParticlesCount}
            paused={isViewerExpanded}
            onContextLost={reportWebglContextLoss}
          />
        </Suspense>
      ) : (
        <StaticVoidGradient />
      )}

      {/* LAYER 2: Fixed Top Glass HUD */}
      <IguanaGlassHUD
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        isTheaterMode={isTheaterMode}
        isViewerExpanded={isViewerExpanded}
        onToggleTheaterMode={handleToggleTheaterMode}
        onOpenGatekeeper={() => setShowGatekeeper(true)}
      />

      {/* LAYER 1: Zero-Scroll 3-Panel Studio Workspace */}
      {hasEnteredPortfolio && (
        <Suspense
          fallback={
            <div className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center p-6 font-mono-telemetry text-xs text-[#99EEFF]">
              {t.app.loadingPortfolio}
            </div>
          }
        >
          <IguanaPortfolioMatrix
            isTheaterMode={isTheaterMode}
            onToggleTheaterMode={handleToggleTheaterMode}
            isViewerExpanded={isViewerExpanded}
            onViewerExpandedChange={setIsViewerExpanded}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            externalInspectRequest={externalInspectRequest}
          />
        </Suspense>
      )}

      {/* LAYER 2.5: Top-Bar Overlay Drawer for Bio, Manifesto, Roadmap & External Links */}
      {hasEnteredPortfolio && !isViewerExpanded && (
        <PortfolioRoadmapDrawer
          activeDrawer={activeOverlayDrawer}
          onChangeDrawer={setActiveOverlayDrawer}
          onInspectModel={handleExternalInspectModel}
        />
      )}

      {/* LAYER 3: Quick Language Selector & Optional Boot Gatekeeper */}
      {showGatekeeper && (
        <IguanaGatekeeper
          onEnter={() => {
            hasEnteredStudioInSession = true;
            setHasEnteredPortfolio(true);
            setShowGatekeeper(false);
          }}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Hidden Mobile Debug Overlay (?debug=1 only) */}
      {IS_DEBUG_MODE && MobileDebugOverlay && (
        <Suspense fallback={null}>
          <MobileDebugOverlay />
        </Suspense>
      )}
    </div>
  );
}

function AppBoundaryShell() {
  const { language } = useLanguage();
  const texts = getAppErrorBoundaryTexts(language);

  return (
    <AppErrorBoundary texts={texts}>
      <QualityProvider>
        <InspectionDataProvider>
          <AppContent />
        </InspectionDataProvider>
      </QualityProvider>
    </AppErrorBoundary>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppBoundaryShell />
    </LanguageProvider>
  );
}
