/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Top-Bar Overlay Modal for Bio, Manifesto, Iguana Showcase, Roadmap, Collaboration CTA & Links.
 * Centered across Desktop, Tablet, Mobile Portrait, and Short Landscape with strictly zero-scroll fit.
 */

import React, { useEffect, useState } from 'react';
import {
  Award,
  ExternalLink,
  Eye,
  Globe,
  Mail,
  Rocket,
  Sparkles,
  Terminal,
  User,
  X
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { StudioOverlayDrawer } from '../context/InspectionDataContext';
import { BuiltinModelId } from '../models/registry';
import { useViewportMode } from '../hooks/useViewportMode';
import logoFull from '../assets/images/iguananetconcept-removebg-preview.png';
import iguanaModelImg from '../assets/images/iguana_model_3d.webp';

interface PortfolioRoadmapDrawerProps {
  activeDrawer: StudioOverlayDrawer;
  onChangeDrawer: (drawer: StudioOverlayDrawer) => void;
  onInspectModel: (modelId: BuiltinModelId) => void;
}

type CompactProfileSubTab = 'bio' | 'manifesto';
type CompactRoadmapSubTab = 'mission' | 'p1' | 'p2' | 'p3';

export const PortfolioRoadmapDrawer: React.FC<PortfolioRoadmapDrawerProps> = ({
  activeDrawer,
  onChangeDrawer,
  onInspectModel
}) => {
  const { language, t } = useLanguage();
  const { isShortLandscape, isUltraShortLandscape } = useViewportMode();
  const [profileSubTab, setProfileSubTab] = useState<CompactProfileSubTab>('bio');
  const [roadmapSubTab, setRoadmapSubTab] = useState<CompactRoadmapSubTab>('mission');
  const isOpen = activeDrawer !== 'none';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        soundEngine.playClickSound();
        onChangeDrawer('none');
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onChangeDrawer]);

  if (!isOpen) return null;

  const roadmapPhases = [
    {
      id: 'p1' as const,
      shortTab: language === 'es' ? '01 · 100%' : '01 · 100%',
      data: t.roadmap.phase1,
      borderClass: 'border-emerald-500/45',
      tagClass: 'text-emerald-400',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      barTrackClass: 'border-emerald-500/30',
      barFillClass: 'from-emerald-500 to-[#99EEFF] w-full'
    },
    {
      id: 'p2' as const,
      shortTab: language === 'es' ? '02 · 65%' : '02 · 65%',
      data: t.roadmap.phase2,
      borderClass: 'border-[#F57E00]/55',
      tagClass: 'text-[#F57E00]',
      badgeClass: 'bg-[#F57E00]/20 text-[#F57E00] border-[#F57E00]/40',
      barTrackClass: 'border-[#F57E00]/30',
      barFillClass: 'from-[#F57E00] to-[#99EEFF] w-[65%]'
    },
    {
      id: 'p3' as const,
      shortTab: language === 'es' ? '03 · 25%' : '03 · 25%',
      data: t.roadmap.phase3,
      borderClass: 'border-[#99EEFF]/35',
      tagClass: 'text-[#99EEFF]',
      badgeClass: 'bg-[#244156] text-[#99EEFF] border-[#99EEFF]/40',
      barTrackClass: 'border-[#99EEFF]/30',
      barFillClass: 'from-[#244156] to-[#99EEFF] w-[25%]'
    }
  ];

  const activeCompactPhase =
    roadmapPhases.find((p) => p.id === roadmapSubTab) ?? roadmapPhases[0];

  return (
    <div
      className="studio-modal-backdrop fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-[#091218]/75 backdrop-blur-sm animate-fadeIn overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={
        activeDrawer === 'profile' ? t.hud.navProfileDrawer : t.hud.navRoadmapDrawer
      }
      onClick={() => {
        soundEngine.playClickSound();
        onChangeDrawer('none');
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="studio-modal-shell viewer-motion relative w-full sm:w-[min(95vw,920px)] h-full sm:h-[min(92dvh,680px)] bg-[#0e1b24]/98 sm:border-2 border-[#99EEFF]/45 sm:clip-chamfer-45 shadow-[0_0_50px_rgba(9,18,24,0.95)] flex flex-col overflow-hidden"
      >
        {/* Pinned Header + Main Switcher */}
        <div className="studio-modal-header shrink-0 bg-[#162937]/95 border-b border-[#99EEFF]/25 px-3 sm:px-6 py-2 sm:py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-md bg-[#091218]/90 border border-[#99EEFF]/25 font-mono-telemetry text-[11px] sm:text-xs min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onChangeDrawer('profile');
              }}
              className={`viewer-focus-ring min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 rounded flex items-center gap-1.5 font-bold transition-colors cursor-pointer truncate ${
                activeDrawer === 'profile'
                  ? 'bg-[#99EEFF] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.hud.navProfileDrawer}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onChangeDrawer('roadmap');
              }}
              className={`viewer-focus-ring min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 rounded flex items-center gap-1.5 font-bold transition-colors cursor-pointer truncate ${
                activeDrawer === 'roadmap'
                  ? 'bg-[#F57E00] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Rocket className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.hud.navRoadmapDrawer}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              onChangeDrawer('none');
            }}
            aria-label={language === 'es' ? 'Cerrar panel' : 'Close panel'}
            className="viewer-focus-ring min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] rounded-lg bg-[#244156] hover:bg-[#F57E00] text-[#99EEFF] hover:text-black border border-[#99EEFF]/40 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ================================================================ */}
        {/* DESKTOP ZERO-SCROLL BENTO VIEW (>= 1024px & >= 541px height)     */}
        {/* ================================================================ */}
        <div className="studio-full-dock flex-1 min-h-0 overflow-hidden p-5 flex-col justify-between gap-3.5">
          {activeDrawer === 'profile' ? (
            <>
              {/* Artist Identity Banner */}
              <div className="shrink-0 flex items-center justify-between gap-4 pb-3 border-b border-[#99EEFF]/20">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#F57E00]/20 border border-[#F57E00]/40 text-[#F57E00] text-[10px] font-mono-telemetry clip-tag-chamfer font-semibold">
                      IGUANANET V2026.5
                    </span>
                    <span className="px-2 py-0.5 bg-[#162937] border border-[#99EEFF]/40 text-[#99EEFF] text-[10px] font-mono-telemetry clip-tag-chamfer font-semibold">
                      IGUANA3D STUDIO · HUMACAO, PR
                    </span>
                  </div>
                  <h2 className="text-3xl font-heading font-black tracking-tight text-white">
                    LUIS CASANOVA
                  </h2>
                  <p className="text-sm font-heading text-[#99EEFF] font-semibold tracking-wide">
                    {t.identityHub.role}
                  </p>
                </div>
                <img
                  src={logoFull}
                  alt="IguanaNet Official Logo"
                  className="h-16 w-auto max-w-[240px] object-contain filter drop-shadow-[0_0_16px_rgba(153,238,255,0.45)] shrink-0"
                />
              </div>

              {/* Middle Row: Manifesto + Collaboration Left, Iguana Showcase Right */}
              <div className="flex-1 min-h-0 grid grid-cols-12 gap-3.5 overflow-hidden">
                <div className="col-span-8 flex flex-col justify-between gap-3 min-h-0">
                  <div className="flex-1 min-h-0 p-4 bg-[#162937]/90 border border-[#99EEFF]/35 clip-chamfer-45 shadow-lg flex items-center gap-3 overflow-hidden">
                    <div className="w-9 h-9 rounded-lg bg-[#244156] border border-[#99EEFF]/40 flex items-center justify-center shrink-0">
                      <Terminal className="w-4 h-4 text-[#F57E00]" />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <span className="text-[10px] font-mono-telemetry text-[#F57E00] tracking-widest uppercase block">
                        {t.identityHub.manifestoBadge}
                      </span>
                      <blockquote className="text-sm text-slate-100 font-sans leading-relaxed border-l-2 border-[#F57E00] pl-3 italic line-clamp-4">
                        {t.identityHub.manifestoText}
                      </blockquote>
                    </div>
                  </div>

                  {/* Contact CTA */}
                  <div className="shrink-0 p-3.5 bg-gradient-to-r from-[#162937] via-[#244156] to-[#162937] border border-[#99EEFF]/40 clip-chamfer-45 flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="font-heading font-bold text-white text-sm truncate">
                        {t.collaboration.title}
                      </h3>
                      <p className="text-xs text-slate-300 font-sans line-clamp-1">
                        {language === 'es'
                          ? 'Conecta directamente para producción de props 3D, ArchViz WebGL o dirección artística.'
                          : 'Reach out directly for 3D prop production, WebGL ArchViz, or visual development.'}
                      </p>
                    </div>
                    <a
                      href="https://mail.google.com/mail/?view=cm&fs=1&to=luis.e.a.fontanez.casanova@gmail.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="viewer-focus-ring min-h-[40px] px-4 py-2 bg-gradient-to-r from-[#EA4335] to-[#c5221f] hover:from-[#d93025] hover:to-[#b31412] text-white font-heading font-bold text-xs rounded shadow-lg flex items-center gap-2 shrink-0 transition-colors"
                      title={t.collaboration.gmailTooltip}
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>{t.collaboration.gmailButton}</span>
                    </a>
                  </div>
                </div>

                {/* Quick Inspect Iguana Card */}
                <div className="col-span-4 p-3.5 bg-[#162937]/90 border border-[#99EEFF]/35 clip-chamfer-45 flex flex-col items-center justify-between gap-2.5 overflow-hidden">
                  <div className="flex-1 min-h-0 flex items-center justify-center w-full overflow-hidden">
                    <img
                      src={iguanaModelImg}
                      alt="Iguana 3D Model"
                      className="max-w-full max-h-36 object-contain filter drop-shadow-[0_0_12px_rgba(153,238,255,0.35)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClickSound();
                      onInspectModel('DRONE');
                      onChangeDrawer('none');
                    }}
                    className="viewer-focus-ring shrink-0 w-full min-h-[40px] px-3 py-1.5 bg-[#99EEFF] hover:bg-white text-black font-heading font-bold text-[11px] rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {language === 'es' ? 'Inspeccionar Iguana 3D' : 'Inspect Iguana 3D'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Bottom Social Connectivity */}
              <div className="shrink-0 space-y-2">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#99EEFF]/20">
                  <span className="text-[11px] font-mono-telemetry text-[#99EEFF] uppercase tracking-wider">
                    {t.identityHub.connectivityBadge}
                  </span>
                  <span className="text-[10px] font-mono-telemetry text-slate-400">
                    {t.identityHub.connectivitySub}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <a
                    href="https://www.artstation.com/theoldlegion"
                    target="_blank"
                    rel="noreferrer"
                    className="viewer-focus-ring group p-2.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 hover:border-[#99EEFF] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 bg-[#0e1b24] border border-[#99EEFF]/40 rounded flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 text-[#99EEFF]" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-heading font-bold text-white text-xs group-hover:text-[#99EEFF] truncate">
                          ARTSTATION
                        </h4>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {t.identityHub.artstationSub}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#99EEFF] shrink-0" />
                  </a>

                  <a
                    href="https://www.linkedin.com/in/luis-e-a-font%C3%A1nez-casanova-b1a9272a5/"
                    target="_blank"
                    rel="noreferrer"
                    className="viewer-focus-ring group p-2.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 hover:border-[#99EEFF] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 bg-[#0e1b24] border border-[#99EEFF]/40 rounded flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4 text-[#99EEFF]" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-heading font-bold text-white text-xs group-hover:text-[#99EEFF] truncate">
                          LINKEDIN
                        </h4>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {t.identityHub.linkedinSub}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#99EEFF] shrink-0" />
                  </a>

                  <a
                    href="https://www.instagram.com/iguana3dart/?hl=es"
                    target="_blank"
                    rel="noreferrer"
                    className="viewer-focus-ring group p-2.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#F57E00]/40 hover:border-[#F57E00] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 bg-[#0e1b24] border border-[#F57E00]/40 rounded flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#F57E00]" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-heading font-bold text-white text-xs group-hover:text-[#F57E00] truncate">
                          INSTAGRAM
                        </h4>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {t.identityHub.instagramSub}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#F57E00] shrink-0" />
                  </a>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Desktop Roadmap Header + Mission Statement */}
              <div className="shrink-0 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-4 space-y-1">
                  <span className="text-[11px] font-mono-telemetry text-[#F57E00] uppercase tracking-widest font-semibold block">
                    {t.roadmap.badge}
                  </span>
                  <h2 className="text-2xl font-heading font-black text-white leading-tight">
                    {t.roadmap.title}
                  </h2>
                  <p className="text-[11px] font-mono-telemetry text-[#99EEFF]">
                    {t.roadmap.timelineTitle} · {t.roadmap.timelineVersion}
                  </p>
                </div>

                <div className="col-span-8 p-4 bg-[#162937]/90 border-l-4 border-[#F57E00] border-y border-r border-[#99EEFF]/25 clip-chamfer-45 space-y-1.5">
                  <span className="text-[10px] font-mono-telemetry text-[#99EEFF] tracking-wider uppercase block">
                    {t.roadmap.missionBadge}
                  </span>
                  <blockquote className="text-sm font-heading text-white leading-snug font-semibold">
                    {t.roadmap.missionQuote}
                  </blockquote>
                  <span className="text-[11px] font-mono-telemetry text-slate-400 block">
                    {t.roadmap.missionAuthor}
                  </span>
                </div>
              </div>

              {/* Desktop 3-Column Bento Gantt Phases */}
              <div className="flex-1 min-h-0 grid grid-cols-3 gap-3.5 overflow-hidden">
                {roadmapPhases.map((phase) => (
                  <div
                    key={phase.id}
                    className={`p-4 bg-[#162937]/85 border ${phase.borderClass} clip-chamfer-45 flex flex-col justify-between gap-3 overflow-hidden`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-[10px] font-mono-telemetry ${phase.tagClass}`}>
                          {phase.data.tag}
                        </span>
                        <span
                          className={`px-2 py-0.5 border rounded text-[10px] font-mono-telemetry font-bold shrink-0 ${phase.badgeClass}`}
                        >
                          {phase.data.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-heading font-bold text-white leading-snug">
                        {phase.data.title}
                      </h3>
                      <p className="text-xs text-slate-300 font-sans leading-relaxed line-clamp-5">
                        {phase.data.description}
                      </p>
                    </div>

                    <div
                      className={`w-full h-2 bg-[#0e1b24] rounded-full overflow-hidden border ${phase.barTrackClass} shrink-0`}
                    >
                      <div className={`h-full bg-gradient-to-r ${phase.barFillClass}`} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="shrink-0 text-center text-[11px] font-mono-telemetry text-slate-400">
                {t.roadmap.footerStatus}
              </div>
            </>
          )}
        </div>

        {/* ================================================================ */}
        {/* COMPACT ZERO-SCROLL VIEW (Mobile, Tablet & Short Landscape)      */}
        {/* ================================================================ */}
        <div className="studio-compact-dock flex-1 min-h-0 flex-col overflow-hidden">
          {activeDrawer === 'profile' ? (
            <>
              {/* Compact Profile Sub-Tabs */}
              <div className="studio-landscape-tabs shrink-0 bg-[#12222d] border-b border-[#99EEFF]/20 px-3 py-1.5 grid grid-cols-2 gap-1.5 font-mono-telemetry text-[11px]">
                <button
                  type="button"
                  onClick={() => setProfileSubTab('bio')}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[10px]' : 'min-h-[34px]'} px-2 rounded font-bold border cursor-pointer ${
                    profileSubTab === 'bio'
                      ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#0e1b24] text-slate-300 border-[#99EEFF]/25'
                  }`}
                >
                  {language === 'es' ? 'Perfil e Iguana 3D' : 'Bio & Iguana 3D'}
                </button>
                <button
                  type="button"
                  onClick={() => setProfileSubTab('manifesto')}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[10px]' : 'min-h-[34px]'} px-2 rounded font-bold border cursor-pointer ${
                    profileSubTab === 'manifesto'
                      ? 'bg-[#F57E00] text-black border-[#F57E00]'
                      : 'bg-[#0e1b24] text-slate-300 border-[#99EEFF]/25'
                  }`}
                >
                  {language === 'es' ? 'Manifiesto y Redes' : 'Manifesto & Links'}
                </button>
              </div>

              <div className="studio-landscape-body flex-1 min-h-0 overflow-hidden p-3 sm:p-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col justify-between gap-2.5">
                {profileSubTab === 'bio' ? (
                  <>
                    {/* Identity Header */}
                    <div
                      className={`shrink-0 flex items-center justify-between gap-2 ${
                        isShortLandscape ? 'pb-1' : 'pb-2'
                      } border-b border-[#99EEFF]/20`}
                    >
                      <div className="min-w-0">
                        {!isUltraShortLandscape && (
                          <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#F57E00] font-bold block truncate">
                            IGUANANET V2026.5 · HUMACAO, PR
                          </span>
                        )}
                        <h2
                          className={`${
                            isShortLandscape ? 'text-base' : 'text-lg sm:text-2xl'
                          } font-heading font-black tracking-tight text-white truncate`}
                        >
                          LUIS CASANOVA
                        </h2>
                        <p
                          className={`${
                            isShortLandscape ? 'text-[10.5px]' : 'text-xs'
                          } font-heading text-[#99EEFF] font-semibold truncate`}
                        >
                          {t.identityHub.role}
                        </p>
                      </div>
                      <img
                        src={logoFull}
                        alt="IguanaNet Official Logo"
                        className={`${
                          isShortLandscape ? 'h-8' : 'h-10 sm:h-12'
                        } w-auto object-contain shrink-0`}
                      />
                    </div>

                    {/* Iguana Showcase + Gmail CTA Side-by-side on Landscape/Wide, Stacked on Narrow Portrait */}
                    <div
                      className={`flex-1 min-h-0 grid ${
                        isShortLandscape ? 'grid-cols-2 gap-2' : 'grid-cols-1 min-[500px]:grid-cols-2 gap-2.5'
                      } overflow-hidden`}
                    >
                      <div
                        className={`${
                          isShortLandscape ? 'p-2 gap-1.5 flex-col' : 'p-2.5 sm:p-3 gap-2.5 flex min-[500px]:flex-col'
                        } bg-[#162937]/90 border border-[#99EEFF]/30 rounded-lg flex items-center justify-between overflow-hidden`}
                      >
                        <img
                          src={iguanaModelImg}
                          alt="Iguana 3D Model"
                          className={`${
                            isShortLandscape
                              ? isUltraShortLandscape
                                ? 'h-12 flex-1 min-h-0'
                                : 'h-16 flex-1 min-h-0'
                              : 'h-20 sm:h-28 min-[500px]:flex-1 min-h-0'
                          } w-auto object-contain filter drop-shadow-[0_0_10px_rgba(153,238,255,0.35)]`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClickSound();
                            onInspectModel('DRONE');
                            onChangeDrawer('none');
                          }}
                          className={`viewer-focus-ring shrink-0 w-full ${
                            isShortLandscape ? 'min-h-[30px] text-[10px] py-1' : 'min-h-[38px] text-[11px] py-1.5'
                          } px-3 bg-[#99EEFF] hover:bg-white text-black font-heading font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {language === 'es' ? 'Ver Iguana 3D' : 'Inspect Iguana'}
                          </span>
                        </button>
                      </div>

                      <div
                        className={`${
                          isShortLandscape ? 'p-2 gap-1.5' : 'p-3 gap-2'
                        } bg-gradient-to-br from-[#162937] via-[#244156] to-[#162937] border border-[#99EEFF]/35 rounded-lg flex flex-col justify-between overflow-hidden`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <h3 className={`font-heading font-bold text-white ${isShortLandscape ? 'text-[11px]' : 'text-xs sm:text-sm'} truncate`}>
                            {t.collaboration.title}
                          </h3>
                          <p className={`${isShortLandscape ? 'text-[10px] line-clamp-2' : 'text-[11px] line-clamp-3'} text-slate-300 font-sans leading-snug`}>
                            {language === 'es'
                              ? 'Conecta directamente para producción de props 3D, ArchViz WebGL o dirección artística.'
                              : 'Reach out directly for 3D prop production, WebGL ArchViz, or visual development.'}
                          </p>
                        </div>

                        <a
                          href="https://mail.google.com/mail/?view=cm&fs=1&to=luis.e.a.fontanez.casanova@gmail.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`viewer-focus-ring ${
                            isShortLandscape ? 'min-h-[30px] py-1 text-[10px]' : 'min-h-[40px] py-2 text-[11px]'
                          } px-3 bg-gradient-to-r from-[#EA4335] to-[#c5221f] text-white font-heading font-bold rounded shadow-lg flex items-center justify-center gap-1.5 shrink-0`}
                          title={t.collaboration.gmailTooltip}
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t.collaboration.gmailButton}</span>
                        </a>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Manifesto Block */}
                    <div
                      className={`flex-1 min-h-0 ${
                        isShortLandscape ? 'p-2.5' : 'p-3 sm:p-4'
                      } bg-[#162937]/90 border border-[#99EEFF]/35 rounded-lg flex items-center gap-2.5 overflow-hidden`}
                    >
                      {!isShortLandscape && (
                        <Terminal className="w-4 h-4 text-[#F57E00] shrink-0 hidden sm:block" />
                      )}
                      <div className="space-y-1 min-w-0">
                        {!isUltraShortLandscape && (
                          <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#F57E00] tracking-widest uppercase block">
                            {t.identityHub.manifestoBadge}
                          </span>
                        )}
                        <blockquote
                          className={`${
                            isShortLandscape ? 'text-[11px] line-clamp-3' : 'text-xs sm:text-sm line-clamp-5'
                          } text-slate-100 font-sans leading-snug border-l-2 border-[#F57E00] pl-2.5 italic`}
                        >
                          {t.identityHub.manifestoText}
                        </blockquote>
                      </div>
                    </div>

                    {/* 3 Social Links */}
                    <div className={`shrink-0 grid ${isShortLandscape ? 'grid-cols-3 gap-1.5' : 'grid-cols-1 min-[500px]:grid-cols-3 gap-2'}`}>
                      <a
                        href="https://www.artstation.com/theoldlegion"
                        target="_blank"
                        rel="noreferrer"
                        className={`viewer-focus-ring ${
                          isShortLandscape ? 'min-h-[36px] px-2 py-1' : 'min-h-[44px] px-3 py-2'
                        } bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 rounded-lg flex items-center justify-between gap-1.5`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Globe className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#99EEFF] shrink-0`} />
                          <div className="min-w-0">
                            <span className="font-heading font-bold text-white text-[10px] sm:text-[11px] block truncate">
                              ARTSTATION
                            </span>
                            {!isUltraShortLandscape && (
                              <span className="text-[9.5px] sm:text-[10px] text-slate-400 block truncate">
                                {t.identityHub.artstationSub}
                              </span>
                            )}
                          </div>
                        </div>
                        <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                      </a>

                      <a
                        href="https://www.linkedin.com/in/luis-e-a-font%C3%A1nez-casanova-b1a9272a5/"
                        target="_blank"
                        rel="noreferrer"
                        className={`viewer-focus-ring ${
                          isShortLandscape ? 'min-h-[36px] px-2 py-1' : 'min-h-[44px] px-3 py-2'
                        } bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 rounded-lg flex items-center justify-between gap-1.5`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Award className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#99EEFF] shrink-0`} />
                          <div className="min-w-0">
                            <span className="font-heading font-bold text-white text-[10px] sm:text-[11px] block truncate">
                              LINKEDIN
                            </span>
                            {!isUltraShortLandscape && (
                              <span className="text-[9.5px] sm:text-[10px] text-slate-400 block truncate">
                                {t.identityHub.linkedinSub}
                              </span>
                            )}
                          </div>
                        </div>
                        <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                      </a>

                      <a
                        href="https://www.instagram.com/iguana3dart/?hl=es"
                        target="_blank"
                        rel="noreferrer"
                        className={`viewer-focus-ring ${
                          isShortLandscape ? 'min-h-[36px] px-2 py-1' : 'min-h-[44px] px-3 py-2'
                        } bg-[#162937]/85 hover:bg-[#1f384c] border border-[#F57E00]/40 rounded-lg flex items-center justify-between gap-1.5`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Sparkles className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#F57E00] shrink-0`} />
                          <div className="min-w-0">
                            <span className="font-heading font-bold text-white text-[10px] sm:text-[11px] block truncate">
                              INSTAGRAM
                            </span>
                            {!isUltraShortLandscape && (
                              <span className="text-[9.5px] sm:text-[10px] text-slate-400 block truncate">
                                {t.identityHub.instagramSub}
                              </span>
                            )}
                          </div>
                        </div>
                        <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                      </a>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Compact Roadmap Switcher (Mission + Phases 1-3) */}
              <div className="studio-landscape-tabs shrink-0 bg-[#12222d] border-b border-[#99EEFF]/20 px-2.5 py-1.5 grid grid-cols-4 gap-1 font-mono-telemetry text-[10px] sm:text-[11px]">
                <button
                  type="button"
                  onClick={() => setRoadmapSubTab('mission')}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[34px]'} px-1.5 rounded font-bold border truncate cursor-pointer ${
                    roadmapSubTab === 'mission'
                      ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#0e1b24] text-slate-300 border-[#99EEFF]/20'
                  }`}
                >
                  {language === 'es' ? 'Misión' : 'Mission'}
                </button>
                {roadmapPhases.map((phase) => (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setRoadmapSubTab(phase.id)}
                    className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[34px]'} px-1.5 rounded font-bold border truncate cursor-pointer ${
                      roadmapSubTab === phase.id
                        ? 'bg-[#F57E00] text-black border-[#F57E00]'
                        : 'bg-[#0e1b24] text-slate-300 border-[#99EEFF]/20'
                    }`}
                  >
                    {phase.shortTab}
                  </button>
                ))}
              </div>

              <div className="studio-landscape-body flex-1 min-h-0 overflow-hidden p-3 sm:p-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col justify-between gap-2.5">
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    {!isUltraShortLandscape && (
                      <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#F57E00] uppercase font-bold block truncate">
                        {t.roadmap.badge}
                      </span>
                    )}
                    <h2 className={`${isShortLandscape ? 'text-sm' : 'text-base sm:text-xl'} font-heading font-black text-white truncate`}>
                      {t.roadmap.title}
                    </h2>
                  </div>
                  <span className="text-[10px] font-mono-telemetry text-[#99EEFF] shrink-0">
                    {t.roadmap.timelineVersion}
                  </span>
                </div>

                {roadmapSubTab === 'mission' ? (
                  <div
                    className={`flex-1 min-h-0 ${
                      isShortLandscape ? 'p-2.5 gap-1' : 'p-3.5 sm:p-5 gap-2'
                    } bg-[#162937]/90 border-l-4 border-[#F57E00] border-y border-r border-[#99EEFF]/25 rounded-lg flex flex-col justify-center overflow-hidden`}
                  >
                    <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#99EEFF] tracking-wider uppercase block">
                      {t.roadmap.missionBadge}
                    </span>
                    <blockquote
                      className={`${
                        isShortLandscape ? 'text-[11px] line-clamp-3' : 'text-sm sm:text-base line-clamp-5'
                      } font-heading text-white leading-snug font-semibold`}
                    >
                      {t.roadmap.missionQuote}
                    </blockquote>
                    <span className="text-[10px] sm:text-[11px] font-mono-telemetry text-slate-400 block">
                      {t.roadmap.missionAuthor}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`flex-1 min-h-0 ${
                      isShortLandscape ? 'p-2.5 gap-1.5' : 'p-3.5 sm:p-5 gap-2.5'
                    } bg-[#162937]/85 border ${activeCompactPhase.borderClass} rounded-lg flex flex-col justify-between overflow-hidden`}
                  >
                    <div className={isShortLandscape ? 'space-y-1' : 'space-y-2'}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[9.5px] sm:text-[10px] font-mono-telemetry ${activeCompactPhase.tagClass}`}>
                          {activeCompactPhase.data.tag}
                        </span>
                        <span
                          className={`px-2 py-0.5 border rounded text-[9.5px] sm:text-[10px] font-mono-telemetry font-bold ${activeCompactPhase.badgeClass}`}
                        >
                          {activeCompactPhase.data.status}
                        </span>
                      </div>
                      <h3 className={`${isShortLandscape ? 'text-xs' : 'text-sm sm:text-base'} font-heading font-bold text-white`}>
                        {activeCompactPhase.data.title}
                      </h3>
                      <p className={`${isShortLandscape ? 'text-[10.5px] line-clamp-3' : 'text-xs line-clamp-4'} text-slate-300 font-sans leading-snug sm:leading-relaxed`}>
                        {activeCompactPhase.data.description}
                      </p>
                    </div>

                    <div
                      className={`w-full ${isShortLandscape ? 'h-2' : 'h-2.5'} bg-[#0e1b24] rounded-full overflow-hidden border ${activeCompactPhase.barTrackClass} shrink-0`}
                    >
                      <div className={`h-full bg-gradient-to-r ${activeCompactPhase.barFillClass}`} />
                    </div>
                  </div>
                )}

                <div className="shrink-0 text-center text-[9.5px] sm:text-[10px] font-mono-telemetry text-slate-400 truncate">
                  {t.roadmap.footerStatus}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
