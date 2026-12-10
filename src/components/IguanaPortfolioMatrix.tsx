/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Layer 1: Zero-Scroll Studio Workspace Orchestrator & Left Model Catalog Rail
 * Pairs the filterable/searchable 9-prop 3D Catalog Rail with the 3-panel Inspection Bay.
 * Full bilingual support (ES / EN) via useLanguage().
 */

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Layers,
  Search,
  Sparkles,
  Split,
  UserCheck,
  X
} from 'lucide-react';
import { soundEngine } from '../services/sound-effects';
import { useLanguage } from '../context/LanguageContext';
import { useInspectionData } from '../context/InspectionDataContext';
import { useViewportMode } from '../hooks/useViewportMode';
import {
  BLENDER_MODELS_REGISTRY,
  BuiltinModelId,
  isBuiltinModelId,
  resolveModelUrl
} from '../models/registry';
import modaparfinalImg from '../assets/images/modaparfinal.webp';
import iguanaModelImg from '../assets/images/iguana_model_3d.webp';
import platoArqueologicoImg from '../assets/images/plato_arqueologico.webp';
import telefonoInteligenteImg from '../assets/images/telefono_inteligente.webp';
import robotImg from '../assets/images/robot_render.webp';
import atmTicketMachineImg from '../assets/images/atm_ticket_machine_render.webp';

const IguanaInspectionBay = React.lazy(() => import('./IguanaInspectionBay'));

export type FilterCategoryId =
  | 'ALL'
  | 'EXPLOSION_ONLY'
  | 'NON_EXPLOSIBLE'
  | 'ARQUITECTURA'
  | 'ENSERES'
  | 'PERSONAJES'
  | 'HISTORICO';

export type PropCategoryTag = 'ARQUITECTURA' | 'ENSERES' | 'PERSONAJES' | 'HISTORICO';

interface ArtworkProject {
  id: string;
  title: string;
  category: string;
  modelTarget: BuiltinModelId;
  image?: string;
  modelPath?: string;
  specs: {
    triangles: string;
    vertices: string;
    sizeMb: string;
  };
  description: string;
  filterCategories: PropCategoryTag[];
  isExplosible: boolean;
}

interface IguanaPortfolioMatrixProps {
  isTheaterMode?: boolean;
  onToggleTheaterMode?: () => void;
  isViewerExpanded?: boolean;
  onViewerExpandedChange?: (expanded: boolean) => void;
  isMuted?: boolean;
  onToggleMute?: () => void;
  externalInspectRequest?: { modelId: BuiltinModelId; seq: number } | null;
}

export const IguanaPortfolioMatrix: React.FC<IguanaPortfolioMatrixProps> = ({
  isTheaterMode = false,
  onToggleTheaterMode,
  isViewerExpanded = false,
  onViewerExpandedChange,
  isMuted = false,
  onToggleMute,
  externalInspectRequest = null
}) => {
  const { t, language } = useLanguage();
  const { mobileStudioTab, setMobileStudioTab, setActiveOverlayDrawer } = useInspectionData();
  const { isShortLandscape } = useViewportMode();

  const [selectedInspectModel, setSelectedInspectModel] = useState<BuiltinModelId>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('model');
      if (isBuiltinModelId(param)) return param;
    }
    return 'TERMINAL';
  });
  const [inspectRequestSeq, setInspectRequestSeq] = useState<number>(0);
  const [selectedFilter, setSelectedFilter] = useState<FilterCategoryId>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Respond to external inspection triggers (e.g., "Inspect Iguana 3D" from Portfolio Drawer)
  useEffect(() => {
    if (!externalInspectRequest) return;
    setSelectedInspectModel(externalInspectRequest.modelId);
    setInspectRequestSeq((prev) => prev + 1);
    setMobileStudioTab('viewer');
  }, [externalInspectRequest, setMobileStudioTab]);

  // Keep ?model= URL query param synchronized
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('model') !== selectedInspectModel) {
      url.searchParams.set('model', selectedInspectModel);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [selectedInspectModel]);

  const formatSizeMb = (id: BuiltinModelId): string => {
    const bytes = BLENDER_MODELS_REGISTRY[id]?.fileSizeBytes ?? 0;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const artworks: ArtworkProject[] = useMemo(
    () => [
      {
        id: 'art-1',
        title: t.catalog.artworks.art1.title,
        category: t.catalog.artworks.art1.category,
        modelTarget: 'TERMINAL',
        image: telefonoInteligenteImg,
        specs: {
          triangles: '1,712 tris',
          vertices: '2,128 v',
          sizeMb: formatSizeMb('TERMINAL')
        },
        description: t.catalog.artworks.art1.description,
        filterCategories: ['ENSERES'],
        isExplosible: true
      },
      {
        id: 'art-2',
        title: t.catalog.artworks.art2.title,
        category: t.catalog.artworks.art2.category,
        modelTarget: 'DRONE',
        image: iguanaModelImg,
        specs: {
          triangles: '67,924 tris',
          vertices: '36,991 v',
          sizeMb: formatSizeMb('DRONE')
        },
        description: t.catalog.artworks.art2.description,
        filterCategories: ['PERSONAJES'],
        isExplosible: false
      },
      {
        id: 'art-3',
        title: t.catalog.artworks.art3.title,
        category: t.catalog.artworks.art3.category,
        modelTarget: 'ARCHVIZ',
        image: platoArqueologicoImg,
        specs: {
          triangles: '256 tris',
          vertices: '192 v',
          sizeMb: formatSizeMb('ARCHVIZ')
        },
        description: t.catalog.artworks.art3.description,
        filterCategories: ['HISTORICO'],
        isExplosible: false
      },
      {
        id: 'art-4',
        title: t.catalog.artworks.art4.title,
        category: t.catalog.artworks.art4.category,
        modelTarget: 'FUSION_CORE',
        image: modaparfinalImg,
        specs: {
          triangles: '5,556 tris',
          vertices: '7,342 v',
          sizeMb: formatSizeMb('FUSION_CORE')
        },
        description: t.catalog.artworks.art4.description,
        filterCategories: ['ARQUITECTURA'],
        isExplosible: true
      },
      {
        id: 'art-5',
        title: t.catalog.artworks.art5.title,
        category: t.catalog.artworks.art5.category,
        modelTarget: 'MICROWAVE',
        image: resolveModelUrl('assets/aistudio/Screenshot__1135__6b452a48.png'),
        modelPath: BLENDER_MODELS_REGISTRY.MICROWAVE.relativePath,
        specs: {
          triangles: '8,960 tris',
          vertices: '8,192 v',
          sizeMb: formatSizeMb('MICROWAVE')
        },
        description: t.catalog.artworks.art5.description,
        filterCategories: ['ENSERES'],
        isExplosible: true
      },
      {
        id: 'art-6',
        title: t.catalog.artworks.art6.title,
        category: t.catalog.artworks.art6.category,
        modelTarget: 'GARITA',
        image: resolveModelUrl('assets/aistudio/Screenshot__1138__af1faa42.png'),
        modelPath: BLENDER_MODELS_REGISTRY.GARITA.relativePath,
        specs: {
          triangles: '4,976 tris',
          vertices: '3,743 v',
          sizeMb: formatSizeMb('GARITA')
        },
        description: t.catalog.artworks.art6.description,
        filterCategories: ['ARQUITECTURA', 'HISTORICO'],
        isExplosible: true
      },
      {
        id: 'art-7',
        title: t.catalog.artworks.art7.title,
        category: t.catalog.artworks.art7.category,
        modelTarget: 'ATM',
        image: atmTicketMachineImg,
        modelPath: BLENDER_MODELS_REGISTRY.ATM.relativePath,
        specs: {
          triangles: '4,821 tris',
          vertices: '4,991 v',
          sizeMb: formatSizeMb('ATM')
        },
        description: t.catalog.artworks.art7.description,
        filterCategories: ['ENSERES'],
        isExplosible: false
      },
      {
        id: 'art-8',
        title: t.catalog.artworks.art8.title,
        category: t.catalog.artworks.art8.category,
        modelTarget: 'ROBOT',
        image: robotImg,
        modelPath: BLENDER_MODELS_REGISTRY.ROBOT.relativePath,
        specs: {
          triangles: '24,712 tris',
          vertices: '44,710 v',
          sizeMb: formatSizeMb('ROBOT')
        },
        description: t.catalog.artworks.art8.description,
        filterCategories: ['PERSONAJES'],
        isExplosible: true
      },
      {
        id: 'art-9',
        title: t.catalog.artworks.art9.title,
        category: t.catalog.artworks.art9.category,
        modelTarget: 'FOUNTAIN',
        image: resolveModelUrl('assets/aistudio/Screenshot__1137__b1b55d1f.png'),
        modelPath: BLENDER_MODELS_REGISTRY.FOUNTAIN.relativePath,
        specs: {
          triangles: '844 tris',
          vertices: '1,087 v',
          sizeMb: formatSizeMb('FOUNTAIN')
        },
        description: t.catalog.artworks.art9.description,
        filterCategories: ['ARQUITECTURA'],
        isExplosible: true
      }
    ],
    [t]
  );

  const filterOptions: {
    id: FilterCategoryId;
    labelEs: string;
    labelEn: string;
    count: number;
  }[] = useMemo(
    () => [
      {
        id: 'ALL',
        labelEs: 'Todos',
        labelEn: 'All',
        count: artworks.length
      },
      {
        id: 'EXPLOSION_ONLY',
        labelEs: 'Despiece 3D',
        labelEn: 'Explodable',
        count: artworks.filter((a) => a.isExplosible).length
      },
      {
        id: 'ARQUITECTURA',
        labelEs: 'Arquitectura',
        labelEn: 'Architecture',
        count: artworks.filter((a) => a.filterCategories.includes('ARQUITECTURA')).length
      },
      {
        id: 'ENSERES',
        labelEs: 'Enseres',
        labelEn: 'Appliances',
        count: artworks.filter((a) => a.filterCategories.includes('ENSERES')).length
      },
      {
        id: 'PERSONAJES',
        labelEs: 'Personajes',
        labelEn: 'Characters',
        count: artworks.filter((a) => a.filterCategories.includes('PERSONAJES')).length
      },
      {
        id: 'HISTORICO',
        labelEs: 'Histórico',
        labelEn: 'Historical',
        count: artworks.filter((a) => a.filterCategories.includes('HISTORICO')).length
      },
      {
        id: 'NON_EXPLOSIBLE',
        labelEs: 'Monolíticos',
        labelEn: 'Single Mesh',
        count: artworks.filter((a) => !a.isExplosible).length
      }
    ],
    [artworks]
  );

  const filteredArtworks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artworks.filter((art) => {
      if (selectedFilter === 'EXPLOSION_ONLY' && !art.isExplosible) return false;
      if (selectedFilter === 'NON_EXPLOSIBLE' && art.isExplosible) return false;
      if (
        selectedFilter !== 'ALL' &&
        selectedFilter !== 'EXPLOSION_ONLY' &&
        selectedFilter !== 'NON_EXPLOSIBLE' &&
        !art.filterCategories.includes(selectedFilter as PropCategoryTag)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.description.toLowerCase().includes(q)
      );
    });
  }, [artworks, selectedFilter, searchQuery]);

  const handleInspectArtwork = (target: BuiltinModelId) => {
    soundEngine.playClickSound();
    setSelectedInspectModel(target);
    setInspectRequestSeq((prev) => prev + 1);
    setMobileStudioTab('viewer');
  };

  const catalogRailElement = (
    <aside
      id="catalogo-produccion"
      aria-label={language === 'es' ? 'Catálogo de Modelos 3D' : '3D Model Catalog'}
      className="h-full min-h-0 flex flex-col bg-[#0e1b24]/92 backdrop-blur-xl border border-[#99EEFF]/30 rounded-lg overflow-hidden shadow-2xl"
    >
      {/* Rail Header + Search + Category Filter Strip */}
      <div
        className={`shrink-0 bg-[#162937]/90 border-b border-[#99EEFF]/25 ${
          isShortLandscape ? 'px-2 py-1.5 space-y-1' : 'p-2.5 sm:p-3 space-y-2 sm:space-y-2.5'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
            <h2 className={`font-heading font-bold text-white ${isShortLandscape ? 'text-[11px]' : 'text-xs'} tracking-wider uppercase truncate`}>
              {language === 'es' ? 'CATÁLOGO 3D' : '3D CATALOG'}
            </h2>
          </div>

          {isShortLandscape && (
            <div className="relative flex-1 max-w-[240px]">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === 'es' ? 'Buscar prop...' : 'Search prop...'}
                className="viewer-focus-ring w-full pl-6 pr-6 py-1 rounded bg-[#091218] border border-[#99EEFF]/25 text-[10px] font-mono-telemetry text-slate-100 placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={language === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          <span className="px-2 py-0.5 rounded bg-[#091218] border border-[#99EEFF]/30 font-mono-telemetry text-[10px] font-bold text-[#99EEFF] shrink-0">
            {filteredArtworks.length} / {artworks.length}
          </span>
        </div>

        {/* Search Input (Standard Tall Portrait & Desktop Rail) */}
        {!isShortLandscape && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'es' ? 'Buscar prop o categoría...' : 'Search prop or category...'}
              className="viewer-focus-ring w-full pl-8 pr-7 py-1.5 rounded bg-[#091218] border border-[#99EEFF]/25 text-[11px] font-mono-telemetry text-slate-100 placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={language === 'es' ? 'Limpiar búsqueda' : 'Clear search'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* Horizontal Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x">
          {filterOptions.map((opt) => {
            const active = selectedFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  soundEngine.playClickSound();
                  setSelectedFilter(opt.id);
                }}
                className={`viewer-focus-ring ${
                  isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[34px] lg:min-h-[30px] px-2.5 py-1 text-[10px]'
                } rounded font-mono-telemetry font-bold border whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F57E00] text-black border-[#F57E00]'
                    : 'bg-[#091218]/80 text-slate-300 border-[#99EEFF]/25 hover:border-[#99EEFF] hover:text-white'
                }`}
              >
                <span>{language === 'es' ? opt.labelEs : opt.labelEn}</span>
                <span className={active ? 'text-black/75' : 'text-[#99EEFF]'}>
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Model Cards List (overscroll-contain; 2-col on tablet/landscape, 1-col on phone & desktop rail) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-2.5">
        {filteredArtworks.length === 0 ? (
          <div className="p-6 text-center space-y-2.5">
            <Box className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-xs font-mono-telemetry text-slate-400">
              {language === 'es'
                ? 'Sin modelos para este filtro.'
                : 'No models match this filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedFilter('ALL');
                setSearchQuery('');
              }}
              className="viewer-focus-ring min-h-[36px] px-3 py-1.5 rounded bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/35 font-mono-telemetry text-[11px] font-bold cursor-pointer"
            >
              {language === 'es' ? 'Ver todos' : 'Show all'}
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-1.5 sm:gap-2 ${
              isShortLandscape
                ? 'grid-cols-2 min-[740px]:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1'
            }`}
          >
            {filteredArtworks.map((art) => {
            const isActive = selectedInspectModel === art.modelTarget;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => handleInspectArtwork(art.modelTarget)}
                aria-pressed={isActive}
                className={`viewer-focus-ring w-full ${isShortLandscape ? 'p-1.5 gap-2' : 'p-2.5 gap-2.5'} rounded-lg border text-left transition-all duration-150 cursor-pointer flex items-center group ${
                  isActive
                    ? 'bg-[#162937] border-[#99EEFF] shadow-[0_0_16px_rgba(153,238,255,0.22)]'
                    : 'bg-[#091218]/65 border-[#99EEFF]/20 hover:bg-[#162937]/90 hover:border-[#99EEFF]/50'
                }`}
              >
                {/* Thumbnail */}
                <div
                  className={`relative ${isShortLandscape ? 'w-11 h-11' : 'w-14 h-14'} rounded overflow-hidden border shrink-0 bg-[#0b1720] ${
                    isActive ? 'border-[#99EEFF]' : 'border-[#99EEFF]/25'
                  }`}
                >
                  {art.image ? (
                    <img
                      src={art.image}
                      alt={art.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-[#99EEFF]" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-mono-telemetry text-[#99EEFF] uppercase truncate">
                      {art.category}
                    </span>
                    {art.isExplosible && (
                      <span className="px-1 py-0.2 rounded bg-[#F57E00]/20 border border-[#F57E00]/55 text-[#F57E00] font-mono-telemetry text-[8.5px] font-bold flex items-center gap-0.5 shrink-0">
                        <Split className="w-2.5 h-2.5" />
                        <span>{language === 'es' ? 'DESPIECE' : 'EXPLODE'}</span>
                      </span>
                    )}
                  </div>

                  <h3 className={`font-heading font-bold text-white ${isShortLandscape ? 'text-[11px] line-clamp-1' : 'text-xs line-clamp-2'} leading-snug group-hover:text-[#99EEFF] transition-colors`}>
                    {art.title}
                  </h3>

                  <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono-telemetry text-slate-400">
                    <span>{art.specs.triangles}</span>
                    <span className={isActive ? 'text-[#F57E00] font-bold' : 'text-slate-300'}>
                      {art.specs.sizeMb}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
          </div>
        )}
      </div>

      {/* Pinned Footer CTA to Author Profile & Manifesto Overlay (Desktop Rail) */}
      <div className="hidden lg:block shrink-0 bg-[#162937]/85 border-t border-[#99EEFF]/20 p-2.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClickSound();
            setActiveOverlayDrawer('profile');
          }}
          className="viewer-focus-ring w-full min-h-[40px] px-3 py-2 rounded bg-[#091218]/90 hover:bg-[#244156] border border-[#99EEFF]/30 hover:border-[#99EEFF] text-slate-200 hover:text-white font-mono-telemetry text-[11px] font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <UserCheck className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
            <span className="truncate">
              {language === 'es' ? 'Luis Casanova · Bio & Roadmap' : 'Luis Casanova · Bio & Roadmap'}
            </span>
          </span>
          <span className="text-[#99EEFF] text-[10px] shrink-0">→</span>
        </button>
      </div>
    </aside>
  );

  return (
    <main
      className={`relative ${isViewerExpanded ? 'z-50' : 'z-10'} flex-1 min-h-0 w-full text-slate-100 flex flex-col overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]`}
    >
      <Suspense
        fallback={
          <div className="flex-1 min-h-0 w-full bg-[#0e1b24]/90 border-t border-[#99EEFF]/25 flex flex-col items-center justify-center gap-2 p-6 font-mono-telemetry text-xs text-[#99EEFF]">
            <span>
              {language === 'es'
                ? 'Inicializando estudio interactivo 3D...'
                : 'Initializing 3D interactive studio...'}
            </span>
          </div>
        }
      >
        <IguanaInspectionBay
          initialModel={selectedInspectModel}
          inspectRequestSeq={inspectRequestSeq}
          onModelChange={setSelectedInspectModel}
          onExpandedChange={onViewerExpandedChange}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          isTheaterMode={isTheaterMode}
          onToggleTheaterMode={onToggleTheaterMode}
          leftRailSlot={catalogRailElement}
          mobileStudioTab={mobileStudioTab}
          onMobileStudioTabChange={setMobileStudioTab}
        />
      </Suspense>
    </main>
  );
};

export default IguanaPortfolioMatrix;
