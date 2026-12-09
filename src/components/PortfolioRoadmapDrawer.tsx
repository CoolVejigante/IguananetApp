/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Top-Bar Overlay Drawer for Bio, Manifesto, Iguana Showcase, Roadmap, Collaboration CTA & Links.
 * Keeps the main 3D studio strictly zero-scroll while giving full access to Luis Casanova's portfolio story.
 */

import React, { useEffect } from 'react';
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
import logoFull from '../assets/images/iguananetconcept-removebg-preview.png';
import iguanaModelImg from '../assets/images/iguana_model_3d.webp';

interface PortfolioRoadmapDrawerProps {
  activeDrawer: StudioOverlayDrawer;
  onChangeDrawer: (drawer: StudioOverlayDrawer) => void;
  onInspectModel: (modelId: BuiltinModelId) => void;
}

export const PortfolioRoadmapDrawer: React.FC<PortfolioRoadmapDrawerProps> = ({
  activeDrawer,
  onChangeDrawer,
  onInspectModel
}) => {
  const { language, t } = useLanguage();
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-[#091218]/75 backdrop-blur-sm animate-fadeIn"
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
        className="viewer-motion relative w-full sm:w-[min(94vw,760px)] h-full sm:h-auto sm:max-h-[90dvh] bg-[#0e1b24]/98 sm:border-2 border-[#99EEFF]/45 sm:clip-chamfer-45 shadow-[0_0_50px_rgba(9,18,24,0.95)] flex flex-col overflow-hidden"
      >
        {/* Drawer Header + Segmented View Switcher */}
        <div className="shrink-0 bg-[#162937]/95 border-b border-[#99EEFF]/25 px-4 sm:px-6 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 p-1 rounded-md bg-[#091218]/90 border border-[#99EEFF]/25 font-mono-telemetry text-xs">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onChangeDrawer('profile');
              }}
              className={`viewer-focus-ring min-h-[40px] px-3 py-1.5 rounded flex items-center gap-1.5 font-bold transition-colors cursor-pointer ${
                activeDrawer === 'profile'
                  ? 'bg-[#99EEFF] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>{t.hud.navProfileDrawer}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                onChangeDrawer('roadmap');
              }}
              className={`viewer-focus-ring min-h-[40px] px-3 py-1.5 rounded flex items-center gap-1.5 font-bold transition-colors cursor-pointer ${
                activeDrawer === 'roadmap'
                  ? 'bg-[#F57E00] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Rocket className="w-3.5 h-3.5 shrink-0" />
              <span>{t.hud.navRoadmapDrawer}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClickSound();
              onChangeDrawer('none');
            }}
            aria-label={language === 'es' ? 'Cerrar panel' : 'Close panel'}
            className="viewer-focus-ring min-h-[44px] min-w-[44px] rounded-lg bg-[#244156] hover:bg-[#F57E00] text-[#99EEFF] hover:text-black border border-[#99EEFF]/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Internal Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6">
          {activeDrawer === 'profile' ? (
            <>
              {/* Artist Identity Banner */}
              <div className="flex flex-col space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-1 bg-[#F57E00]/20 border border-[#F57E00]/40 text-[#F57E00] text-[11px] font-mono-telemetry clip-tag-chamfer font-semibold">
                    IGUANANET V2026.5
                  </span>
                  <span className="px-2.5 py-1 bg-[#162937] border border-[#99EEFF]/40 text-[#99EEFF] text-[11px] font-mono-telemetry clip-tag-chamfer font-semibold">
                    IGUANA3D STUDIO · HUMACAO, PR
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-4xl font-heading font-black tracking-tight text-white">
                      LUIS CASANOVA
                    </h2>
                    <p className="text-sm sm:text-base font-heading text-[#99EEFF] font-semibold tracking-wide mt-1">
                      {t.identityHub.role}
                    </p>
                  </div>
                  <img
                    src={logoFull}
                    alt="IguanaNet Official Logo"
                    className="h-12 sm:h-16 w-auto max-w-[260px] object-contain filter drop-shadow-[0_0_16px_rgba(153,238,255,0.45)] self-start sm:self-auto"
                  />
                </div>
              </div>

              {/* Manifesto + Iguana Showcase */}
              <div className="p-4 sm:p-6 bg-[#162937]/90 border-2 border-[#99EEFF]/35 clip-chamfer-45 shadow-xl space-y-5">
                <div className="flex flex-col md:flex-row items-center gap-5">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#244156] border border-[#99EEFF]/40 flex items-center justify-center shrink-0 mt-0.5">
                      <Terminal className="w-4 h-4 text-[#F57E00]" />
                    </div>
                    <div className="space-y-2 min-w-0">
                      <span className="text-[11px] font-mono-telemetry text-[#F57E00] tracking-widest uppercase block">
                        {t.identityHub.manifestoBadge}
                      </span>
                      <blockquote className="text-sm sm:text-base text-slate-100 font-sans leading-relaxed border-l-2 border-[#F57E00] pl-3.5 italic">
                        {t.identityHub.manifestoText}
                      </blockquote>
                    </div>
                  </div>

                  {/* Quick Inspect Iguana Card */}
                  <div className="w-full md:w-56 shrink-0 p-3 bg-[#0e1b24]/90 border border-[#99EEFF]/30 rounded-lg flex flex-col items-center gap-2.5">
                    <img
                      src={iguanaModelImg}
                      alt="Iguana 3D Model"
                      className="w-full h-32 object-contain filter drop-shadow-[0_0_12px_rgba(153,238,255,0.35)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClickSound();
                        onInspectModel('DRONE');
                        onChangeDrawer('none');
                      }}
                      className="viewer-focus-ring w-full min-h-[40px] px-3 py-1.5 bg-[#99EEFF] hover:bg-white text-black font-heading font-bold text-[11px] rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {language === 'es' ? 'Inspeccionar Iguana 3D' : 'Inspect Iguana 3D'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Contact CTA */}
              <div className="p-4 sm:p-5 bg-gradient-to-r from-[#162937] via-[#244156] to-[#162937] border border-[#99EEFF]/40 clip-chamfer-45 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <h3 className="font-heading font-bold text-white text-sm sm:text-base">
                    {t.collaboration.title}
                  </h3>
                  <p className="text-xs text-slate-300 font-sans">
                    {language === 'es'
                      ? 'Conecta directamente para producción de props 3D, ArchViz WebGL o dirección artística.'
                      : 'Reach out directly for 3D prop production, WebGL ArchViz, or visual development.'}
                  </p>
                </div>

                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=luis.e.a.fontanez.casanova@gmail.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="viewer-focus-ring min-h-[44px] px-4 py-2 bg-gradient-to-r from-[#EA4335] to-[#c5221f] hover:from-[#d93025] hover:to-[#b31412] text-white font-heading font-bold text-xs rounded shadow-lg flex items-center gap-2 transition-colors"
                  title={t.collaboration.gmailTooltip}
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{t.collaboration.gmailButton}</span>
                </a>
              </div>

              {/* Social Links */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#99EEFF]/20">
                  <span className="text-xs font-mono-telemetry text-[#99EEFF] uppercase tracking-wider">
                    {t.identityHub.connectivityBadge}
                  </span>
                  <span className="text-[11px] font-mono-telemetry text-slate-400">
                    {t.identityHub.connectivitySub}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <a
                    href="https://www.artstation.com/theoldlegion"
                    target="_blank"
                    rel="noreferrer"
                    className="viewer-focus-ring group p-3.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 hover:border-[#99EEFF] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 bg-[#0e1b24] border border-[#99EEFF]/40 rounded flex items-center justify-center shrink-0">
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
                    className="viewer-focus-ring group p-3.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#99EEFF]/30 hover:border-[#99EEFF] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 bg-[#0e1b24] border border-[#99EEFF]/40 rounded flex items-center justify-center shrink-0">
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
                    className="viewer-focus-ring group p-3.5 bg-[#162937]/85 hover:bg-[#1f384c] border border-[#F57E00]/40 hover:border-[#F57E00] clip-chamfer-45 transition-all flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 bg-[#0e1b24] border border-[#F57E00]/40 rounded flex items-center justify-center shrink-0">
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
              {/* Roadmap & Strategic Vision */}
              <div className="space-y-2">
                <span className="text-xs font-mono-telemetry text-[#F57E00] uppercase tracking-widest font-semibold block">
                  {t.roadmap.badge}
                </span>
                <h2 className="text-2xl sm:text-3xl font-heading font-black text-white">
                  {t.roadmap.title}
                </h2>
              </div>

              {/* Official Mission Statement */}
              <div className="p-4 sm:p-5 bg-[#162937]/90 border-l-4 border-[#F57E00] border-y border-r border-[#99EEFF]/25 clip-chamfer-45 space-y-2.5">
                <span className="text-[11px] font-mono-telemetry text-[#99EEFF] tracking-wider uppercase block">
                  {t.roadmap.missionBadge}
                </span>
                <blockquote className="text-sm sm:text-base font-heading text-white leading-relaxed font-semibold">
                  {t.roadmap.missionQuote}
                </blockquote>
                <span className="text-xs font-mono-telemetry text-slate-400 block">
                  {t.roadmap.missionAuthor}
                </span>
              </div>

              {/* Gantt Timeline Phases */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#99EEFF]/20 text-xs font-mono-telemetry text-slate-400">
                  <span className="text-[#99EEFF]">{t.roadmap.timelineTitle}</span>
                  <span>{t.roadmap.timelineVersion}</span>
                </div>

                {/* Phase 1 */}
                <div className="p-4 bg-[#162937]/85 border border-emerald-500/45 clip-chamfer-45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono-telemetry text-emerald-400 block">
                        {t.roadmap.phase1.tag}
                      </span>
                      <h3 className="text-base font-heading font-bold text-white">
                        {t.roadmap.phase1.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded text-[10px] font-mono-telemetry font-bold">
                      {t.roadmap.phase1.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {t.roadmap.phase1.description}
                  </p>
                  <div className="w-full h-2 bg-[#0e1b24] rounded-full overflow-hidden border border-emerald-500/30">
                    <div className="h-full bg-gradient-to-r from-emerald-500 to-[#99EEFF] w-full" />
                  </div>
                </div>

                {/* Phase 2 */}
                <div className="p-4 bg-[#162937]/85 border border-[#F57E00]/55 clip-chamfer-45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono-telemetry text-[#F57E00] block">
                        {t.roadmap.phase2.tag}
                      </span>
                      <h3 className="text-base font-heading font-bold text-white">
                        {t.roadmap.phase2.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 bg-[#F57E00]/20 text-[#F57E00] border border-[#F57E00]/40 rounded text-[10px] font-mono-telemetry font-bold">
                      {t.roadmap.phase2.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {t.roadmap.phase2.description}
                  </p>
                  <div className="w-full h-2 bg-[#0e1b24] rounded-full overflow-hidden border border-[#F57E00]/30">
                    <div className="h-full bg-gradient-to-r from-[#F57E00] to-[#99EEFF] w-[65%]" />
                  </div>
                </div>

                {/* Phase 3 */}
                <div className="p-4 bg-[#162937]/85 border border-[#99EEFF]/35 clip-chamfer-45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono-telemetry text-[#99EEFF] block">
                        {t.roadmap.phase3.tag}
                      </span>
                      <h3 className="text-base font-heading font-bold text-white">
                        {t.roadmap.phase3.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/40 rounded text-[10px] font-mono-telemetry font-bold">
                      {t.roadmap.phase3.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    {t.roadmap.phase3.description}
                  </p>
                  <div className="w-full h-2 bg-[#0e1b24] rounded-full overflow-hidden border border-[#99EEFF]/30">
                    <div className="h-full bg-gradient-to-r from-[#244156] to-[#99EEFF] w-[25%]" />
                  </div>
                </div>

                <div className="pt-2 text-center text-[11px] font-mono-telemetry text-slate-400">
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
