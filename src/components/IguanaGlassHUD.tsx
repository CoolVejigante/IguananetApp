/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Layer 2: The Glass HUD (Fixed Top Studio Header, Drawer Triggers & Mobile Workspace Tab Switcher)
 * Features the official IguanaNet Logo ("in." & Cyber Iguana mascot)
 * Zero-scroll layout: sits as shrink-0 header above the flex-1 3D Studio workspace.
 */

import React, { useEffect, useState } from 'react';
import {
  Terminal,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  RectangleHorizontal,
  Globe,
  Briefcase,
  Menu,
  X,
  Gauge,
  Check,
  Layers,
  BookOpen,
  User,
  Rocket
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { useInspectionData, type StudioOverlayDrawer } from '../context/InspectionDataContext';
import { useQuality } from '../context/QualityContext';
import { QualityTier } from '../quality/qualityProfiles';
import { useViewportMode } from '../hooks/useViewportMode';
import { PWAInstallButton } from './PWAInstallButton';
import logoCompact from '../assets/images/iguananetconcept-removebg-preview2.png';

interface IguanaGlassHUDProps {
  isMuted: boolean;
  onToggleMute: () => void;
  isTheaterMode: boolean;
  isViewerExpanded?: boolean;
  onToggleTheaterMode: () => void;
  onOpenGatekeeper: () => void;
}

export const IguanaGlassHUD: React.FC<IguanaGlassHUDProps> = ({
  isMuted,
  onToggleMute,
  isTheaterMode,
  isViewerExpanded = false,
  onToggleTheaterMode,
  onOpenGatekeeper
}) => {
  const { language, setLanguage, t } = useLanguage();
  const {
    isBriefModalOpen,
    setIsBriefModalOpen,
    activeOverlayDrawer,
    setActiveOverlayDrawer,
    mobileStudioTab,
    setMobileStudioTab,
    isStudioChromeHidden,
    setIsStudioChromeHidden
  } = useInspectionData();
  const { mode, tier, selectManualTier, enableAutoMode } = useQuality();
  const { isShortLandscape } = useViewportMode();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isQualityMenuOpen, setIsQualityMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen && !isQualityMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsMobileMenuOpen(false);
        setIsQualityMenuOpen(false);
      }
    };
    const handleResize = () => {
      setIsMobileMenuOpen(false);
      setIsQualityMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [isMobileMenuOpen, isQualityMenuOpen]);

  const tierLabel = (targetTier: QualityTier): string => {
    if (targetTier === 'HIGH') return t.hud.qualityHigh;
    if (targetTier === 'MEDIUM') return t.hud.qualityMedium;
    return t.hud.qualityLow;
  };

  const tierShortCode = (targetTier: QualityTier): string => {
    if (language === 'es') {
      return targetTier === 'HIGH' ? 'ALT' : targetTier === 'MEDIUM' ? 'MED' : 'BAJ';
    }
    return targetTier === 'HIGH' ? 'HI' : targetTier === 'MEDIUM' ? 'MED' : 'LOW';
  };

  const handleOpenStudio = () => {
    soundEngine.playClickSound();
    setIsMobileMenuOpen(false);
    setIsQualityMenuOpen(false);
    setActiveOverlayDrawer('none');
    setMobileStudioTab('viewer');
  };

  const handleToggleDrawer = (target: Exclude<StudioOverlayDrawer, 'none'>) => {
    soundEngine.playClickSound();
    setIsMobileMenuOpen(false);
    setIsQualityMenuOpen(false);
    setActiveOverlayDrawer(activeOverlayDrawer === target ? 'none' : target);
  };

  const handleSetLang = (newLang: 'es' | 'en') => {
    if (language !== newLang) {
      soundEngine.playClickSound();
      setLanguage(newLang);
    }
  };

  const handleHideChrome = () => {
    soundEngine.playClickSound();
    setIsMobileMenuOpen(false);
    setIsQualityMenuOpen(false);
    setActiveOverlayDrawer('none');
    setMobileStudioTab('viewer');
    setIsStudioChromeHidden(true);
  };

  if (isViewerExpanded || isStudioChromeHidden) {
    return null;
  }

  return (
    <header className="studio-hud-header viewer-motion shrink-0 relative z-30 w-full bg-[#091218]/92 backdrop-blur-md border-b border-[#99EEFF]/25 pointer-events-auto select-none pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {(isMobileMenuOpen || isQualityMenuOpen) && (
        <div
          onClick={() => {
            setIsMobileMenuOpen(false);
            setIsQualityMenuOpen(false);
          }}
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px]"
          aria-hidden="true"
        />
      )}
      {/* Top Glass Navigation Bar */}
      <div
        className={`studio-hud-row relative z-40 mx-auto px-2 sm:px-4 lg:px-5 py-1.5 sm:py-2 max-w-none flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5 sm:gap-3 min-w-0 ${
          isShortLandscape
            ? 'flex-nowrap'
            : 'lg:flex-nowrap lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
        }`}
      >
        {/* Official IguanaNet Logo */}
        <button
          type="button"
          onClick={handleOpenStudio}
          className="studio-hud-logo viewer-focus-ring order-1 lg:order-none min-h-[40px] min-w-[40px] flex items-center justify-center gap-2.5 bg-[#162937]/90 hover:bg-[#1a3142] backdrop-blur-md border border-[#99EEFF]/30 px-2 sm:px-3 py-1 clip-chamfer-45 shadow-lg transition-all duration-150 cursor-pointer group shrink-0 lg:justify-self-start"
          title="IguanaNet - Luis Casanova 3D Studio"
          aria-label="IguanaNet - Estudio 3D"
        >
          <img
            src={logoCompact}
            alt="IguanaNet Logo"
            className="h-7 sm:h-8 w-auto object-contain filter drop-shadow-[0_0_10px_rgba(153,238,255,0.4)]"
          />
          {!isShortLandscape && (
            <div className="hidden xl:flex flex-col text-left border-l border-[#99EEFF]/20 pl-2.5">
              <span className="font-heading font-black text-white text-xs tracking-wider group-hover:text-[#99EEFF] transition-colors duration-150">
                LUIS CASANOVA
              </span>
              <span className="text-[10px] font-mono-telemetry text-slate-400">
                {t.hud.roleSubtitle}
              </span>
            </div>
          )}
        </button>

        {/* Desktop Workspace / Overlay Navigation Tabs (>= 1024px & tall) */}
        {!isShortLandscape && (
          <nav
            aria-label={language === 'es' ? 'Navegación principal del estudio' : 'Main studio navigation'}
            className="hidden lg:flex order-2 lg:order-none lg:justify-self-center items-center gap-1 bg-[#162937]/90 backdrop-blur-md border border-[#99EEFF]/30 p-1 clip-chamfer-45 shadow-lg text-xs font-mono-telemetry whitespace-nowrap"
          >
          <button
            type="button"
            onClick={handleOpenStudio}
            aria-pressed={activeOverlayDrawer === 'none'}
            className={`viewer-focus-ring min-h-[38px] px-3 py-1.5 rounded transition-colors duration-150 flex items-center gap-1.5 font-bold cursor-pointer ${
              activeOverlayDrawer === 'none'
                ? 'bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/45'
                : 'text-slate-300 hover:bg-[#244156] hover:text-white border border-transparent'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
            <span>{t.hud.navStudio}</span>
          </button>

          <span className="text-slate-600">/</span>

          <button
            type="button"
            onClick={() => handleToggleDrawer('profile')}
            aria-pressed={activeOverlayDrawer === 'profile'}
            className={`viewer-focus-ring min-h-[38px] px-3 py-1.5 rounded transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
              activeOverlayDrawer === 'profile'
                ? 'bg-[#99EEFF] text-black font-bold'
                : 'text-slate-300 hover:bg-[#244156] hover:text-[#99EEFF]'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>{t.hud.navProfileDrawer}</span>
          </button>

          <span className="text-slate-600">/</span>

          <button
            type="button"
            onClick={() => handleToggleDrawer('roadmap')}
            aria-pressed={activeOverlayDrawer === 'roadmap'}
            className={`viewer-focus-ring min-h-[38px] px-3 py-1.5 rounded transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
              activeOverlayDrawer === 'roadmap'
                ? 'bg-[#F57E00] text-black font-bold'
                : 'text-slate-300 hover:bg-[#244156] hover:text-[#F57E00]'
            }`}
          >
            <Rocket className="w-3.5 h-3.5 shrink-0" />
            <span>{t.hud.navRoadmapDrawer}</span>
          </button>
        </nav>
        )}

        {/* Tactical Controls & Top Bar Language Switcher */}
        <div className="studio-hud-actions order-2 lg:order-none ml-auto lg:ml-0 flex items-center gap-1 sm:gap-1.5 min-w-0 lg:justify-self-end">
          {/* Compact Single-Tap Language Toggle */}
          <button
            type="button"
            onClick={() => handleSetLang(language === 'es' ? 'en' : 'es')}
            className="studio-hide-short-landscape viewer-focus-ring flex sm:hidden lg:max-[95.9375rem]:flex min-h-[40px] min-w-[40px] px-2 bg-[#162937]/95 border border-[#99EEFF]/45 rounded font-mono-telemetry text-xs font-bold text-[#99EEFF] items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
            title={t.hud.langToggleTooltip}
            aria-label={t.hud.langToggleTooltip}
          >
            {language.toUpperCase()}
          </button>

          {/* Desktop Bilingual Switcher: [ ES | EN ] */}
          <div
            className="studio-hide-short-landscape hidden sm:flex lg:max-[95.9375rem]:hidden items-center bg-[#162937]/95 hover:bg-[#1a3142] border border-[#99EEFF]/40 rounded p-0.5 shadow-md font-mono-telemetry text-xs transition-all duration-150"
            title={t.hud.langToggleTooltip}
          >
            <Globe className="hidden min-[100rem]:block w-3.5 h-3.5 text-[#99EEFF] mx-1.5 shrink-0" />
            <button
              type="button"
              onClick={() => handleSetLang('es')}
              className={`viewer-focus-ring min-h-[38px] min-w-[38px] px-2 rounded text-[11px] font-bold transition-all duration-150 cursor-pointer ${
                language === 'es'
                  ? 'bg-[#99EEFF] text-black shadow-[0_0_10px_rgba(153,238,255,0.6)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ES
            </button>
            <span className="text-slate-600 px-0.5">/</span>
            <button
              type="button"
              onClick={() => handleSetLang('en')}
              className={`viewer-focus-ring min-h-[38px] min-w-[38px] px-2 rounded text-[11px] font-bold transition-all duration-150 cursor-pointer ${
                language === 'en'
                  ? 'bg-[#99EEFF] text-black shadow-[0_0_10px_rgba(153,238,255,0.6)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          {/* Client Brief Mode Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              setIsMobileMenuOpen(false);
              setActiveOverlayDrawer('none');
              setMobileStudioTab('viewer');
              setIsBriefModalOpen(true);
            }}
            className={`viewer-focus-ring min-h-[40px] min-w-[40px] flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 border rounded text-[11px] sm:text-xs font-mono-telemetry font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              isBriefModalOpen
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#162937]/90 hover:bg-[#244156] border-[#99EEFF]/35 text-[#99EEFF]'
            }`}
            title={t.hud.briefTooltip}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            {!isShortLandscape && (
              <span className="hidden sm:inline lg:max-[95.9375rem]:hidden">{t.hud.briefBtn}</span>
            )}
          </button>

          {/* Re-open Gatekeeper Intro */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              onOpenGatekeeper();
            }}
            className="viewer-focus-ring hidden lg:flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 px-2.5 lg:max-[95.9375rem]:px-2 py-1.5 bg-[#162937]/90 hover:bg-[#244156] border border-[#99EEFF]/30 rounded text-xs font-mono-telemetry text-slate-200 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            title={t.hud.introGateTooltip}
          >
            <Terminal className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
            <span className="lg:max-[95.9375rem]:hidden">{t.hud.introGate}</span>
          </button>

          {/* In-App PWA Install Trigger */}
          <div className="hidden lg:flex shrink-0">
            <PWAInstallButton variant="hud" />
          </div>

          {/* Audio Mute/Unmute */}
          <button
            type="button"
            onClick={() => {
              onToggleMute();
              soundEngine.playClickSound();
            }}
            className={`studio-hide-short-landscape viewer-focus-ring min-h-[40px] min-w-[40px] p-2 bg-[#162937]/90 hover:bg-[#244156] border border-[#99EEFF]/30 rounded flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer ${
              isMuted ? 'text-slate-500' : 'text-[#99EEFF]'
            }`}
            title={isMuted ? t.hud.audioTooltipOff : t.hud.audioTooltipOn}
            aria-label={isMuted ? t.hud.audioTooltipOff : t.hud.audioTooltipOn}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Desktop-only Theater Mode Toggle ([F]) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              onToggleTheaterMode();
            }}
            aria-pressed={isTheaterMode}
            className={`viewer-focus-ring hidden lg:flex min-h-[40px] min-w-[40px] p-2 border rounded items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer ${
              isTheaterMode
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#162937]/90 hover:bg-[#244156] border-[#99EEFF]/30 text-slate-300'
            }`}
            title={isTheaterMode ? t.hud.stageTooltipExit : t.hud.stageTooltipEnter}
            aria-label={isTheaterMode ? t.hud.stageTooltipExit : t.hud.stageTooltipEnter}
          >
            <RectangleHorizontal className="w-4 h-4" />
          </button>

          {/* Manual Quality Selector Popover Trigger */}
          <div className="studio-hide-short-landscape relative hidden sm:block shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                setIsQualityMenuOpen((prev) => !prev);
              }}
              aria-expanded={isQualityMenuOpen}
              aria-label={t.hud.qualityMenuTitle}
              className={`viewer-focus-ring min-h-[40px] min-w-[40px] px-2.5 lg:max-[95.9375rem]:px-2 py-1.5 border rounded text-[11px] font-mono-telemetry font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                isQualityMenuOpen
                  ? 'bg-[#F57E00] text-black border-[#F57E00]'
                  : 'bg-[#162937]/90 hover:bg-[#244156] border-[#99EEFF]/35 text-[#99EEFF]'
              }`}
              title={`${t.hud.qualityMenuTitle} · ${mode === 'auto' ? t.hud.qualityAutoActive : t.hud.qualityManualActive}`}
            >
              <Gauge className="w-3.5 h-3.5 shrink-0" />
              <span className="lg:max-[95.9375rem]:hidden">
                {mode === 'auto'
                  ? `AUTO · ${tierShortCode(tier)}`
                  : tierLabel(tier).toUpperCase()}
              </span>
            </button>

            {isQualityMenuOpen && (
              <div
                role="menu"
                aria-label={t.hud.qualityMenuTitle}
                className="absolute right-0 mt-2 w-60 bg-[#0e1b24]/98 backdrop-blur-xl border border-[#99EEFF]/45 rounded-lg p-2 shadow-2xl flex flex-col gap-1 font-mono-telemetry text-xs z-40"
              >
                <div className="px-2 py-1 text-[10px] text-[#F57E00] font-bold border-b border-[#99EEFF]/15 flex items-center justify-between">
                  <span>{t.hud.qualityMenuTitle}</span>
                  <span className="text-[9px] text-slate-400">
                    {mode === 'auto' ? 'AUTO' : 'MANUAL'}
                  </span>
                </div>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={mode === 'auto'}
                  onClick={() => {
                    soundEngine.playClickSound();
                    enableAutoMode();
                    setIsQualityMenuOpen(false);
                  }}
                  className={`viewer-focus-ring min-h-[40px] px-2.5 py-1.5 rounded flex items-center justify-between text-left cursor-pointer transition-colors duration-150 ${
                    mode === 'auto'
                      ? 'bg-[#99EEFF] text-black font-bold'
                      : 'bg-[#162937]/70 hover:bg-[#244156] text-slate-200'
                  }`}
                >
                  <span>
                    {t.hud.qualityAuto} ({tierShortCode(tier)})
                  </span>
                  {mode === 'auto' && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
                {(['HIGH', 'MEDIUM', 'LOW'] as QualityTier[]).map((opt) => {
                  const isSelectedManual = mode === 'manual' && tier === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelectedManual}
                      onClick={() => {
                        soundEngine.playClickSound();
                        selectManualTier(opt);
                        setIsQualityMenuOpen(false);
                      }}
                      className={`viewer-focus-ring min-h-[40px] px-2.5 py-1.5 rounded flex items-center justify-between text-left cursor-pointer transition-colors duration-150 ${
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
                  {mode === 'auto' ? t.hud.qualityAutoActive : t.hud.qualityManualActive}
                </div>
              </div>
            )}
          </div>

          {/* Quick Hide All Menus Toggle (for Horizontal / Focused 3D Viewing) */}
          <button
            type="button"
            onClick={handleHideChrome}
            className="viewer-focus-ring min-h-[40px] min-w-[40px] px-2 py-1.5 bg-[#162937]/90 hover:bg-[#244156] border border-[#99EEFF]/35 text-[#99EEFF] rounded flex items-center justify-center gap-1.5 font-mono-telemetry text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            title={language === 'es' ? 'Ocultar menús para despejar el visor 3D' : 'Hide menus to clear 3D viewport'}
            aria-label={language === 'es' ? 'Ocultar menús' : 'Hide menus'}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden min-[1180px]:inline">
              {language === 'es' ? 'OCULTAR MENÚS' : 'HIDE UI'}
            </span>
          </button>

          {/* Mobile Drawer + Quality Menu Trigger (< 1024px or short landscape) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              setIsQualityMenuOpen(false);
              setIsMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={isMobileMenuOpen}
            aria-label={language === 'es' ? 'Menú de estación 3D y calidad' : '3D station & quality menu'}
            className={`viewer-focus-ring ${isShortLandscape ? 'flex' : 'lg:hidden flex'} min-h-[40px] min-w-[40px] px-2 border rounded items-center justify-center gap-1 transition-colors duration-150 shrink-0 cursor-pointer ${
              isMobileMenuOpen
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#162937]/90 hover:bg-[#244156] border-[#99EEFF]/35 text-[#99EEFF]'
            }`}
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span className="sm:hidden text-[9px] font-mono-telemetry font-bold">
              {tierShortCode(tier)}
            </span>
          </button>
        </div>

        {/* Mobile / Tablet Zero-Scroll Workspace Mode Switcher (< 1024px or short landscape) */}
        <div
          role="tablist"
          aria-label={language === 'es' ? 'Paneles del estudio' : 'Studio panels'}
          className={`studio-hud-tabs ${isShortLandscape ? 'grid' : 'lg:hidden grid'} order-3 w-full grid-cols-3 gap-1 font-mono-telemetry text-[11px]`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileStudioTab === 'catalog' && activeOverlayDrawer === 'none'}
            onClick={() => {
              soundEngine.playClickSound();
              setActiveOverlayDrawer('none');
              setMobileStudioTab('catalog');
            }}
            className={`viewer-focus-ring min-h-[38px] px-1.5 sm:px-2 py-1 rounded border font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              mobileStudioTab === 'catalog' && activeOverlayDrawer === 'none'
                ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                : 'bg-[#162937]/80 text-slate-300 border-[#99EEFF]/25'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isShortLandscape
                ? language === 'es'
                  ? 'Modelos'
                  : 'Models'
                : language === 'es'
                  ? 'Modelos (9)'
                  : 'Models (9)'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileStudioTab === 'viewer' && activeOverlayDrawer === 'none'}
            onClick={() => {
              soundEngine.playClickSound();
              setActiveOverlayDrawer('none');
              setMobileStudioTab('viewer');
            }}
            className={`viewer-focus-ring min-h-[38px] px-1.5 sm:px-2 py-1 rounded border font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              mobileStudioTab === 'viewer' && activeOverlayDrawer === 'none'
                ? 'bg-[#F57E00] text-black border-[#F57E00]'
                : 'bg-[#162937]/80 text-slate-300 border-[#99EEFF]/25'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'es' ? 'Visor 3D' : '3D Viewer'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileStudioTab === 'inspector' && activeOverlayDrawer === 'none'}
            onClick={() => {
              soundEngine.playClickSound();
              setActiveOverlayDrawer('none');
              setMobileStudioTab('inspector');
            }}
            className={`viewer-focus-ring min-h-[38px] px-1.5 sm:px-2 py-1 rounded border font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              mobileStudioTab === 'inspector' && activeOverlayDrawer === 'none'
                ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                : 'bg-[#162937]/80 text-slate-300 border-[#99EEFF]/25'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'es' ? 'Información' : 'Information'}</span>
          </button>
        </div>
      </div>

      {/* Zero-Scroll Dropdown Navigation Panel (< 1024px or short landscape) */}
      {isMobileMenuOpen && (
        <div className={`${isShortLandscape ? 'block' : 'lg:hidden'} absolute right-2 top-full mt-1 z-50`}>
          <nav
            aria-label={language === 'es' ? 'Navegación móvil' : 'Mobile navigation'}
            className={`${
              isShortLandscape
                ? 'w-[min(calc(100vw-1rem),440px)] max-h-[calc(100dvh-2.75rem)] p-1.5 gap-1 text-[10px]'
                : 'w-[min(calc(100vw-1rem),390px)] max-h-[calc(100dvh-3.5rem)] p-2 gap-1.5 text-[11px]'
            } overflow-hidden bg-[#0e1b24]/98 backdrop-blur-xl border border-[#99EEFF]/40 rounded-lg shadow-2xl flex flex-col font-mono-telemetry`}
          >
            <div className={`flex items-center justify-between gap-2 border-b border-[#99EEFF]/20 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
              <span className="px-1 text-[10px] font-bold text-[#99EEFF] uppercase tracking-wider">
                {language === 'es' ? 'Menú del estudio' : 'Studio Menu'}
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label={language === 'es' ? 'Cerrar menú' : 'Close menu'}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] min-w-[26px]' : 'min-h-[34px] min-w-[34px]'} rounded bg-[#162937] hover:bg-[#244156] text-slate-200 border border-[#99EEFF]/30 flex items-center justify-center cursor-pointer`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Language + Audio Row (+ Hide Menus inline on Short Landscape) */}
            <div className={`grid ${isShortLandscape ? 'grid-cols-[1fr_auto_auto]' : 'grid-cols-[1fr_auto]'} gap-1.5`}>
              <div className="grid grid-cols-2 gap-1 bg-[#162937]/80 border border-[#99EEFF]/25 rounded p-0.5">
                <button
                  type="button"
                  onClick={() => handleSetLang('es')}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px]' : 'min-h-[34px]'} rounded text-[10px] font-bold transition-colors cursor-pointer ${
                    language === 'es' ? 'bg-[#99EEFF] text-black' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ESPAÑOL
                </button>
                <button
                  type="button"
                  onClick={() => handleSetLang('en')}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px]' : 'min-h-[34px]'} rounded text-[10px] font-bold transition-colors cursor-pointer ${
                    language === 'en' ? 'bg-[#99EEFF] text-black' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ENGLISH
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleMute();
                  soundEngine.playClickSound();
                }}
                aria-label={isMuted ? t.hud.audioTooltipOff : t.hud.audioTooltipOn}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] min-w-[32px]' : 'min-h-[36px] min-w-[40px]'} px-2 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                  isMuted
                    ? 'bg-[#162937]/60 border-slate-600/40 text-slate-400'
                    : 'bg-[#162937] border-[#99EEFF]/35 text-[#99EEFF]'
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              {isShortLandscape && (
                <button
                  type="button"
                  onClick={handleHideChrome}
                  className="viewer-focus-ring min-h-[28px] px-2 rounded bg-[#244156]/90 hover:bg-[#F57E00] hover:text-black text-[#99EEFF] border border-[#99EEFF]/35 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{language === 'es' ? 'Ocultar' : 'Hide UI'}</span>
                </button>
              )}
            </div>

            {/* Primary Navigation Grid (3-col in Short Landscape, 2-col in Portrait) */}
            <div className={`grid ${isShortLandscape ? 'grid-cols-3 gap-1' : 'grid-cols-2 gap-1.5'}`}>
              {!isShortLandscape && (
                <button
                  type="button"
                  onClick={handleHideChrome}
                  className="viewer-focus-ring min-h-[38px] px-2.5 py-1.5 rounded bg-[#244156]/90 hover:bg-[#F57E00] hover:text-black text-[#99EEFF] border border-[#99EEFF]/35 font-bold flex items-center gap-1.5 text-left transition-colors duration-150 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {language === 'es' ? 'Ocultar menús' : 'Hide menus'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenStudio}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[30px] px-2 py-1' : 'min-h-[38px] px-2.5 py-1.5'} rounded bg-[#162937]/80 hover:bg-[#244156] text-[#99EEFF] font-bold flex items-center gap-1.5 text-left transition-colors duration-150 cursor-pointer`}
              >
                <Eye className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                <span className="truncate">{t.hud.navStudio}</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleDrawer('profile')}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[30px] px-2 py-1' : 'min-h-[38px] px-2.5 py-1.5'} rounded bg-[#162937]/60 hover:bg-[#244156] text-slate-200 flex items-center gap-1.5 text-left transition-colors duration-150 cursor-pointer`}
              >
                <User className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
                <span className="truncate">{t.hud.navProfileDrawer}</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleDrawer('roadmap')}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[30px] px-2 py-1' : 'min-h-[38px] px-2.5 py-1.5'} rounded bg-[#162937]/60 hover:bg-[#244156] text-slate-200 flex items-center gap-1.5 text-left transition-colors duration-150 cursor-pointer`}
              >
                <Rocket className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                <span className="truncate">{t.hud.navRoadmapDrawer}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClickSound();
                  setIsMobileMenuOpen(false);
                  onOpenGatekeeper();
                }}
                className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[30px] px-2 py-1' : 'min-h-[38px] px-2.5 py-1.5'} rounded bg-[#244156]/80 hover:bg-[#2e526d] text-slate-100 flex items-center gap-1.5 text-left transition-colors duration-150 cursor-pointer`}
              >
                <Terminal className="w-3.5 h-3.5 text-[#99EEFF] shrink-0" />
                <span className="truncate">{t.hud.introGate}</span>
              </button>

              <PWAInstallButton
                variant="menu"
                onActionStart={() => setIsMobileMenuOpen(false)}
              />
            </div>

            {/* Quality Profile 4-Column Bar */}
            <div className={`border-t border-[#99EEFF]/20 ${isShortLandscape ? 'pt-1 space-y-0.5' : 'pt-1.5 space-y-1'}`}>
              <div className="px-1 flex items-center justify-between text-[10px] text-[#F57E00] font-bold">
                <span className="flex items-center gap-1">
                  <Gauge className="w-3 h-3" />
                  <span>{t.hud.qualityBtn}</span>
                </span>
                <span className="text-slate-400 font-normal truncate">
                  {mode === 'auto' ? `AUTO · ${tierLabel(tier)}` : tierLabel(tier)}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClickSound();
                    enableAutoMode();
                  }}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px] text-[10px]'} px-1 py-0.5 rounded font-bold border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    mode === 'auto'
                      ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#162937]/70 text-slate-200 border-[#99EEFF]/25'
                  }`}
                >
                  <span className="truncate">AUTO</span>
                </button>
                {(['HIGH', 'MEDIUM', 'LOW'] as QualityTier[]).map((opt) => {
                  const isSelectedManual = mode === 'manual' && tier === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        soundEngine.playClickSound();
                        selectManualTier(opt);
                      }}
                      className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px] text-[10px]'} px-1 py-0.5 rounded font-bold border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                        isSelectedManual
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#162937]/70 text-slate-200 border-[#99EEFF]/25'
                      }`}
                    >
                      <span className="truncate">{tierLabel(opt)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
