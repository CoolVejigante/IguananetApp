/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 3D Pipeline & Software Environment Brief Modal
 * Zero-scroll adaptive layout across Desktop, Tablet, Mobile Portrait, and Short Landscape.
 * Evaluates live viewport models across WebGL, 3D Banners, Game Engines,
 * ArchViz/Offline VFX Renderers, and 3D Printing (FDM / SLA) with tailored presets.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Cpu,
  FileCheck2,
  FileText,
  Info,
  Layers,
  Link2,
  ListChecks,
  Sliders,
  Wrench,
  X
} from 'lucide-react';
import { BYTES_PER_MB } from '../audit/profiles';
import { AssetAuditMetrics, AuditCriterionStatus } from '../audit/evaluate';
import { AssetTopologyProbe } from '../audit/meshProbe';
import {
  BriefCriterionKey,
  BriefModelKey,
  CLIENT_BRIEFS,
  CLIENT_BRIEFS_BY_ID,
  ClientBriefId,
  SoftwarePresetId,
  evaluateClientBrief,
  getPresetForBrief
} from '../briefs';
import { useLanguage } from '../context/LanguageContext';
import { useViewportMode } from '../hooks/useViewportMode';
import { StatusChip, StatusChipTone } from './StatusChip';

export interface CatalogModelChoice {
  id: BriefModelKey;
  title: string;
  fileName: string;
  category: string;
}

interface ClientBriefModalProps {
  isOpen: boolean;
  selectedBriefId: ClientBriefId;
  selectedPresetId: SoftwarePresetId;
  onSelectBrief: (id: ClientBriefId) => void;
  onSelectPreset: (id: SoftwarePresetId) => void;
  onClose: () => void;
  catalogModels: readonly CatalogModelChoice[];
  activeModelId: BriefModelKey;
  uploadedModelName: string | null;
  isLoadingModel: boolean;
  liveMetrics: AssetAuditMetrics;
  topologyProbe: AssetTopologyProbe | null;
  dimensionsMeters: { x: number; y: number; z: number } | null;
  gltfValidationStatus: 'idle' | 'validating' | 'ready' | 'not_applicable' | 'error';
  canRunGltfValidate: boolean;
  onSelectCatalogModel: (modelId: BriefModelKey) => void;
  onTriggerGltfValidate: () => void;
  onOpenInAuditReport: (briefId: ClientBriefId, presetId: SoftwarePresetId) => void;
  shareUrl: string;
}

type DesktopWorkspaceTab = 'metrics' | 'diagnostics' | 'export';
type CompactWorkspaceTab = 'env' | 'metrics' | 'diagnostics' | 'export';

const UNMEASURED = '—';

export const ClientBriefModal: React.FC<ClientBriefModalProps> = ({
  isOpen,
  selectedBriefId,
  selectedPresetId,
  onSelectBrief,
  onSelectPreset,
  onClose,
  catalogModels,
  activeModelId,
  uploadedModelName,
  isLoadingModel,
  liveMetrics,
  topologyProbe,
  dimensionsMeters,
  gltfValidationStatus,
  canRunGltfValidate,
  onSelectCatalogModel,
  onTriggerGltfValidate,
  onOpenInAuditReport,
  shareUrl
}) => {
  const { t, language } = useLanguage();
  const { isShortLandscape, isUltraShortLandscape } = useViewportMode();
  const [copiedCard, setCopiedCard] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [clipboardError, setClipboardError] = useState<'link' | 'card' | null>(null);
  const [desktopTab, setDesktopTab] = useState<DesktopWorkspaceTab>('metrics');
  const [compactTab, setCompactTab] = useState<CompactWorkspaceTab>('env');
  const [diagIndex, setDiagIndex] = useState(0);

  const activeBrief = CLIENT_BRIEFS_BY_ID[selectedBriefId] ?? CLIENT_BRIEFS[0];
  const activePreset = getPresetForBrief(activeBrief, selectedPresetId);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  useEffect(() => {
    setDiagIndex(0);
  }, [selectedBriefId, selectedPresetId, activeModelId, uploadedModelName]);

  const effectiveMetrics: AssetAuditMetrics = useMemo(
    () =>
      isLoadingModel
        ? {
            fileSizeBytes: null,
            triangles: null,
            drawCalls: null,
            maxTextureResolution: null,
            gltfErrors: null
          }
        : liveMetrics,
    [isLoadingModel, liveMetrics]
  );

  const evaluationSummary = useMemo(
    () =>
      evaluateClientBrief(activeBrief, effectiveMetrics, activePreset.id, {
        topology: isLoadingModel ? null : topologyProbe,
        dimensionsMeters: isLoadingModel ? null : dimensionsMeters
      }),
    [activeBrief, effectiveMetrics, activePreset.id, isLoadingModel, topologyProbe, dimensionsMeters]
  );

  if (!isOpen) return null;

  const activeAssetLabel = uploadedModelName
    ? `${t.inspectionBay.briefUploadedAssetOption} ${uploadedModelName}`
    : catalogModels.find((m) => m.id === activeModelId)?.title ?? activeModelId;

  const getCriterionTone = (
    status: AuditCriterionStatus,
    relevance: 'enforced' | 'advisory' | 'not_applicable'
  ): StatusChipTone => {
    if (relevance === 'not_applicable') return 'neutral';
    switch (status) {
      case 'pass':
        return 'pass';
      case 'warn':
        return 'warn';
      case 'fail':
        return 'fail';
      default:
        return 'neutral';
    }
  };

  const getCriterionStatusLabel = (
    status: AuditCriterionStatus,
    relevance: 'enforced' | 'advisory' | 'not_applicable'
  ): string => {
    if (relevance === 'not_applicable') {
      return 'N/A';
    }
    switch (status) {
      case 'pass':
        return t.inspectionBay.auditPass;
      case 'warn':
        return t.inspectionBay.auditWarn;
      case 'fail':
        return t.inspectionBay.auditFail;
      default:
        return UNMEASURED;
    }
  };

  const verdictBadge = (() => {
    if (evaluationSummary.verdict === 'compliant') {
      return {
        tone: (evaluationSummary.hasWarnings ? 'warn' : 'pass') as StatusChipTone,
        label: evaluationSummary.hasWarnings
          ? t.inspectionBay.briefVerdictWithWarnings
          : t.inspectionBay.briefVerdictCompliant
      };
    }
    if (evaluationSummary.verdict === 'non_compliant') {
      return {
        tone: 'fail' as StatusChipTone,
        label: t.inspectionBay.briefVerdictNonCompliant
      };
    }
    return {
      tone: 'neutral' as StatusChipTone,
      label: t.inspectionBay.briefVerdictPending
    };
  })();

  const { criteria } = evaluationSummary.evaluation;
  const rel = evaluationSummary.criteriaRelevance;

  const rows: {
    key: BriefCriterionKey;
    label: string;
    measured: string;
    budget: string;
    status: AuditCriterionStatus;
    relevance: 'enforced' | 'advisory' | 'not_applicable';
  }[] = [
    {
      key: 'fileSizeBytes',
      label: t.inspectionBay.auditWeight,
      measured:
        criteria.fileSizeBytes.value !== null
          ? `${(criteria.fileSizeBytes.value / BYTES_PER_MB).toFixed(2)} MB`
          : UNMEASURED,
      budget:
        rel.fileSizeBytes === 'not_applicable'
          ? t.inspectionBay.briefNotApplicable
          : `<= ${(criteria.fileSizeBytes.limit / BYTES_PER_MB).toFixed(2)} MB`,
      status: criteria.fileSizeBytes.status,
      relevance: rel.fileSizeBytes
    },
    {
      key: 'triangles',
      label: language === 'es' ? 'Triángulos' : 'Triangles',
      measured:
        criteria.triangles.value !== null
          ? criteria.triangles.value.toLocaleString()
          : UNMEASURED,
      budget: `<= ${criteria.triangles.limit.toLocaleString()}`,
      status: criteria.triangles.status,
      relevance: rel.triangles
    },
    {
      key: 'drawCalls',
      label: 'Draw Calls',
      measured:
        rel.drawCalls === 'not_applicable'
          ? language === 'es'
            ? 'Ignorado (Offline/Print)'
            : 'Ignored (Offline/Print)'
          : criteria.drawCalls.value !== null
            ? criteria.drawCalls.value.toLocaleString()
            : UNMEASURED,
      budget:
        rel.drawCalls === 'not_applicable'
          ? t.inspectionBay.briefNotApplicable
          : `< ${criteria.drawCalls.target ?? criteria.drawCalls.limit} (max ${criteria.drawCalls.limit})`,
      status: criteria.drawCalls.status,
      relevance: rel.drawCalls
    },
    {
      key: 'maxTextureResolution',
      label: t.inspectionBay.auditMaxTex,
      measured:
        rel.maxTextureResolution === 'not_applicable'
          ? language === 'es'
            ? 'Ignorado por slicer'
            : 'Ignored by slicer'
          : criteria.maxTextureResolution.value !== null
            ? `${criteria.maxTextureResolution.value} px`
            : UNMEASURED,
      budget:
        rel.maxTextureResolution === 'not_applicable'
          ? t.inspectionBay.briefNotApplicable
          : `<= ${criteria.maxTextureResolution.limit} px`,
      status: criteria.maxTextureResolution.status,
      relevance: rel.maxTextureResolution
    },
    {
      key: 'gltfErrors',
      label: t.inspectionBay.auditGltfValidator,
      measured:
        rel.gltfErrors === 'not_applicable'
          ? language === 'es'
            ? 'Opcional (intercambio)'
            : 'Optional (interchange)'
          : gltfValidationStatus === 'ready' && criteria.gltfErrors.value !== null
            ? `${criteria.gltfErrors.value} ${t.inspectionBay.validatorErrors}`
            : gltfValidationStatus === 'not_applicable'
              ? t.inspectionBay.validatorNotApplicable
              : UNMEASURED,
      budget:
        rel.gltfErrors === 'not_applicable'
          ? t.inspectionBay.briefNotApplicable
          : `0 ${t.inspectionBay.validatorErrors}`,
      status: criteria.gltfErrors.status,
      relevance: rel.gltfErrors
    }
  ];

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setClipboardError(null);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
      setClipboardError('link');
      setTimeout(() => setClipboardError((prev) => (prev === 'link' ? null : prev)), 3000);
    }
  };

  const handleCopyShareableCard = async () => {
    const title = language === 'es' ? activeBrief.titleEs : activeBrief.titleEn;
    const presetName = language === 'es' ? activePreset.labelEs : activePreset.labelEn;
    const lines = [
      `[${title} · ${presetName}]`,
      `${activeAssetLabel} · ${activePreset.targetFormats}`,
      `${t.inspectionBay.reportGlobalVerdict}: ${verdictBadge.label}`,
      ...rows.map(
        (r) =>
          `- ${r.label}: ${r.measured} (${r.budget}) [${getCriterionStatusLabel(r.status, r.relevance)}]`
      )
    ];

    if (evaluationSummary.diagnostics.length > 0) {
      lines.push('', `${t.inspectionBay.briefArtistFixTitle}:`);
      for (const diag of evaluationSummary.diagnostics) {
        lines.push(
          `• ${language === 'es' ? diag.causeEs : diag.causeEn} → ${
            language === 'es' ? diag.artistFixEs : diag.artistFixEn
          }`
        );
      }
    }

    lines.push('', `${t.inspectionBay.reportShareUrl}: ${shareUrl}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setClipboardError(null);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2000);
    } catch {
      setCopiedCard(false);
      setClipboardError('card');
      setTimeout(() => setClipboardError((prev) => (prev === 'card' ? null : prev)), 3000);
    }
  };

  const checklistItems =
    language === 'es' ? activePreset.exportChecklistEs : activePreset.exportChecklistEn;
  const diagnostics = evaluationSummary.diagnostics;
  const safeDiagIndex = diagnostics.length > 0 ? Math.min(diagIndex, diagnostics.length - 1) : 0;
  const currentDiagnostic = diagnostics[safeDiagIndex] ?? null;

  const canValidateNow =
    canRunGltfValidate &&
    gltfValidationStatus === 'idle' &&
    !isLoadingModel &&
    rel.gltfErrors !== 'not_applicable';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-brief-modal-title"
      className="studio-modal-backdrop fixed inset-0 z-50 bg-[#091218]/90 backdrop-blur-md overflow-hidden sm:p-3 lg:p-4 flex justify-center items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-modal-shell w-full max-w-6xl h-full sm:h-[min(94dvh,780px)] bg-[#0e1b24] sm:border sm:border-[#99EEFF]/35 sm:rounded-xl shadow-2xl overflow-hidden text-slate-100 flex flex-col">
        {/* Top Modal Header (Pinned & Compact) */}
        <div className="studio-modal-header shrink-0 bg-[#162937] border-b border-[#99EEFF]/25 px-3 sm:px-5 py-2 sm:py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase className="w-4 h-4 text-[#F57E00] shrink-0" />
            <div className="min-w-0">
              <h2
                id="client-brief-modal-title"
                className="font-heading font-bold text-xs sm:text-sm text-white tracking-wider truncate"
              >
                {t.inspectionBay.briefModalTitle}
              </h2>
              <p className="studio-hide-short-landscape hidden md:block text-[11px] font-mono-telemetry text-slate-300 truncate">
                {t.inspectionBay.briefModalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <StatusChip
              size="sm"
              tone={verdictBadge.tone}
              label={verdictBadge.label}
              className="hidden sm:inline-flex"
            />
            <button
              type="button"
              onClick={onClose}
              className="viewer-focus-ring min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.inspectionBay.reportClose}</span>
            </button>
          </div>
        </div>

        {/* Technical Simulation Notice (Desktop-only slim bar; hidden in short landscape/mobile to keep zero-scroll budget) */}
        <div className="studio-full-dock studio-hide-short-landscape shrink-0 bg-[#1b2f3e] border-b border-[#F57E00]/35 px-5 py-1.5 items-center gap-2 text-[11px] text-amber-200">
          <Info className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
          <span className="truncate font-medium">{t.inspectionBay.briefFictionalNotice}</span>
        </div>

        {/* ================================================================ */}
        {/* DESKTOP SPLIT ZERO-SCROLL WORKSPACE (>= 1024px & >= 541px height) */}
        {/* ================================================================ */}
        <div className="studio-full-dock flex-1 min-h-0 overflow-hidden">
          <div className="w-full h-full p-4 grid grid-cols-12 gap-4 min-h-0 overflow-hidden">
            {/* Left Column: 5 Core Pipeline Environments + Concise Narrative */}
            <div className="col-span-4 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            <p className="shrink-0 text-[11px] font-heading font-bold text-[#99EEFF] tracking-wide">
              {t.inspectionBay.briefScenarioListLabel}
            </p>

            <div className="shrink-0 space-y-1.5">
              {CLIENT_BRIEFS.map((brief) => {
                const isSelected = brief.id === activeBrief.id;
                return (
                  <button
                    key={brief.id}
                    type="button"
                    onClick={() => onSelectBrief(brief.id)}
                    className={`viewer-focus-ring w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#162937] border-[#F57E00] shadow-[0_0_14px_rgba(245,126,0,0.18)]'
                        : 'bg-[#12222d]/80 border-[#99EEFF]/20 hover:border-[#99EEFF]/50 hover:bg-[#162937]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono-telemetry text-[#F57E00] font-semibold truncate">
                        {language === 'es' ? brief.fictionalTagEs : brief.fictionalTagEn}
                      </span>
                      <span className="text-[10px] font-mono-telemetry text-slate-400 truncate max-w-[120px]">
                        {brief.presets.length} presets
                      </span>
                    </div>
                    <div className="font-heading font-bold text-xs text-white truncate">
                      {language === 'es' ? brief.titleEs : brief.titleEn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Environment Narrative */}
            <div className="flex-1 min-h-0 rounded-lg bg-[#162937]/70 border border-[#99EEFF]/20 p-3 flex flex-col justify-between gap-2 text-xs overflow-hidden">
              <div className="space-y-1.5 min-h-0">
                <div className="text-[10px] font-mono-telemetry text-[#99EEFF] font-bold truncate">
                  {language === 'es' ? activeBrief.sectorEs : activeBrief.sectorEn}
                </div>
                <p className="text-slate-200 leading-snug line-clamp-4">
                  {language === 'es' ? activeBrief.contextEs : activeBrief.contextEn}
                </p>
              </div>
              <div className="pt-2 border-t border-[#99EEFF]/15 space-y-0.5 shrink-0">
                <span className="text-[10px] font-mono-telemetry uppercase tracking-wider text-[#99EEFF] font-bold block">
                  {t.inspectionBay.briefUsageNoteLabel}
                </span>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-3">
                  {language === 'es' ? activeBrief.usageNoteEs : activeBrief.usageNoteEn}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Controls + Tabbed Analysis + Pinned Actions */}
          <div className="col-span-8 flex flex-col gap-2.5 min-h-0 overflow-hidden">
            {/* Step 2 & 3 Combined Compact Selector */}
            <div className="shrink-0 rounded-lg bg-[#162937]/85 border border-[#F57E00]/35 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-heading font-bold text-[#F57E00] tracking-wide flex items-center gap-1.5 truncate">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.inspectionBay.briefPresetLabel}</span>
                </span>
                <span className="text-[11px] font-mono-telemetry text-[#99EEFF] truncate">
                  {activePreset.targetFormats}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {activeBrief.presets.map((preset) => {
                  const isActive = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`viewer-focus-ring min-h-[34px] px-3 py-1 rounded-md border font-mono-telemetry text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#0e1b24] text-slate-200 border-[#99EEFF]/30 hover:border-[#99EEFF] hover:text-white'
                      }`}
                    >
                      {preset.shortTag}
                    </button>
                  );
                })}
              </div>

              {/* Asset Picker Row + Suggested Model Pills */}
              <div className="pt-2 border-t border-[#99EEFF]/15 grid grid-cols-12 gap-2 items-center">
                <div className="col-span-7 flex items-center gap-2 min-w-0">
                  <label
                    htmlFor="brief-asset-select-desktop"
                    className="text-[10px] font-heading font-bold text-[#99EEFF] whitespace-nowrap shrink-0"
                  >
                    {t.inspectionBay.reportAsset}:
                  </label>
                  <select
                    id="brief-asset-select-desktop"
                    value={uploadedModelName ? '__UPLOADED__' : activeModelId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '__UPLOADED__') {
                        onSelectCatalogModel(val as BriefModelKey);
                      }
                    }}
                    className="viewer-focus-ring w-full min-h-[36px] bg-[#0e1b24] text-white border border-[#99EEFF]/40 rounded-md px-2.5 py-1 text-xs font-mono-telemetry font-semibold focus:border-[#F57E00] cursor-pointer truncate"
                  >
                    {uploadedModelName && (
                      <option value="__UPLOADED__">
                        {t.inspectionBay.briefUploadedAssetOption} {uploadedModelName}
                      </option>
                    )}
                    {catalogModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.title} ({model.fileName}) · {model.category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-5 flex items-center justify-end gap-1.5 min-w-0 overflow-hidden">
                  {activeBrief.suggestedModelIds.slice(0, 2).map((sugId) => {
                    const meta = catalogModels.find((m) => m.id === sugId);
                    if (!meta) return null;
                    const isCurrent = !uploadedModelName && activeModelId === sugId;
                    return (
                      <button
                        key={sugId}
                        type="button"
                        onClick={() => onSelectCatalogModel(sugId)}
                        className={`viewer-focus-ring min-h-[32px] px-2 py-1 rounded text-[10px] font-mono-telemetry font-bold border whitespace-nowrap truncate max-w-[140px] transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                            : 'bg-[#0e1b24] text-[#99EEFF] border-[#99EEFF]/35 hover:border-[#F57E00]'
                        }`}
                        title={`${t.inspectionBay.briefSuggestedAsset}: ${meta.title}`}
                      >
                        {meta.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Segmented Tab Bar for Right Workspace (Zero-Scroll Tabs) */}
            <div
              role="tablist"
              aria-label={language === 'es' ? 'Secciones del análisis' : 'Analysis sections'}
              className="shrink-0 grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#091218]/90 border border-[#99EEFF]/25 font-mono-telemetry text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={desktopTab === 'metrics'}
                onClick={() => setDesktopTab('metrics')}
                className={`viewer-focus-ring min-h-[36px] px-3 py-1 rounded flex items-center justify-center gap-1.5 font-bold transition-colors cursor-pointer ${
                  desktopTab === 'metrics'
                    ? 'bg-[#99EEFF] text-black'
                    : 'text-slate-300 hover:text-white hover:bg-[#162937]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {language === 'es' ? 'Presupuesto y Shader' : 'Budget & Shader'}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={desktopTab === 'diagnostics'}
                onClick={() => setDesktopTab('diagnostics')}
                className={`viewer-focus-ring min-h-[36px] px-3 py-1 rounded flex items-center justify-center gap-1.5 font-bold transition-colors cursor-pointer ${
                  desktopTab === 'diagnostics'
                    ? 'bg-[#F57E00] text-black'
                    : 'text-slate-300 hover:text-white hover:bg-[#162937]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {language === 'es' ? 'Topología y Diagnóstico' : 'Topology & Fix'}
                  {diagnostics.length > 0 ? ` (${diagnostics.length})` : ''}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={desktopTab === 'export'}
                onClick={() => setDesktopTab('export')}
                className={`viewer-focus-ring min-h-[36px] px-3 py-1 rounded flex items-center justify-center gap-1.5 font-bold transition-colors cursor-pointer ${
                  desktopTab === 'export'
                    ? 'bg-[#99EEFF] text-black'
                    : 'text-slate-300 hover:text-white hover:bg-[#162937]'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {language === 'es' ? 'Guía de Exportación' : 'Export Checklist'}
                </span>
              </button>
            </div>

            {/* Tabbed Content Area (Fixed-Height Zero-Scroll) */}
            <div className="flex-1 min-h-0 rounded-xl bg-[#162937]/90 border border-[#99EEFF]/30 p-3.5 flex flex-col justify-between gap-2.5 overflow-hidden">
              {desktopTab === 'metrics' && (
                <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <h3 className="font-heading font-bold text-sm text-white truncate">
                        {language === 'es' ? activePreset.labelEs : activePreset.labelEn}
                      </h3>
                      <p className="text-[11px] font-mono-telemetry text-slate-300 truncate">
                        {activeAssetLabel}
                      </p>
                    </div>
                    {canValidateNow && (
                      <button
                        type="button"
                        onClick={onTriggerGltfValidate}
                        className="viewer-focus-ring min-h-[32px] px-2.5 py-1 rounded bg-[#244156] hover:bg-[#F57E00] hover:text-black border border-[#99EEFF]/45 text-[#99EEFF] font-mono-telemetry text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>{t.inspectionBay.briefRunGltfValidate}</span>
                      </button>
                    )}
                  </div>

                  {/* Comparative Budget Table */}
                  <div className="shrink-0">
                    <table className="w-full text-xs font-mono-telemetry border-collapse">
                      <thead>
                        <tr className="border-b border-[#99EEFF]/20 text-left text-[10px] uppercase text-slate-400">
                          <th className="py-1.5 pr-2">{t.inspectionBay.reportCriterion}</th>
                          <th className="py-1.5 px-2 text-right">{t.inspectionBay.reportMeasured}</th>
                          <th className="py-1.5 px-2 text-right">{t.inspectionBay.reportBudget}</th>
                          <th className="py-1.5 pl-2 text-right">{t.inspectionBay.reportStatus}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.key} className="border-b border-[#99EEFF]/10 last:border-b-0">
                            <td className="py-1.5 pr-2 text-slate-200 font-semibold">{row.label}</td>
                            <td className="py-1.5 px-2 text-right text-white font-bold">
                              {row.measured}
                            </td>
                            <td className="py-1.5 px-2 text-right text-slate-300">{row.budget}</td>
                            <td className="py-1.5 pl-2 text-right">
                              <StatusChip
                                tone={getCriterionTone(row.status, row.relevance)}
                                label={getCriterionStatusLabel(row.status, row.relevance)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Preset Summary & Shader Workflow */}
                  <div className="shrink-0 pt-2 border-t border-[#99EEFF]/20 grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#0e1b24]/75 border border-[#99EEFF]/15 space-y-0.5">
                      <span className="text-[10px] font-mono-telemetry text-[#F57E00] uppercase font-bold block">
                        {language === 'es' ? 'Resumen de entorno' : 'Pipeline summary'}
                      </span>
                      <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">
                        {language === 'es' ? activePreset.summaryEs : activePreset.summaryEn}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0e1b24]/75 border border-[#99EEFF]/15 space-y-0.5">
                      <span className="text-[10px] font-mono-telemetry text-[#99EEFF] uppercase font-bold block">
                        {t.inspectionBay.briefShaderLabel}
                      </span>
                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                        {language === 'es'
                          ? activePreset.shaderWorkflowEs
                          : activePreset.shaderWorkflowEn}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {desktopTab === 'diagnostics' && (
                <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
                  {/* Topology Probe Grid */}
                  {evaluationSummary.topologyChecks.length > 0 && (
                    <div className="shrink-0 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#99EEFF]">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.inspectionBay.briefTopologyLabel}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-telemetry">
                        {evaluationSummary.topologyChecks.map((check) => {
                          const val = language === 'es' ? check.valueEs : check.valueEn;
                          const lbl = language === 'es' ? check.labelEs : check.labelEn;
                          const colorClass =
                            check.status === 'fail'
                              ? 'border-red-500/45 bg-red-950/35 text-red-200'
                              : check.status === 'warn'
                                ? 'border-[#F57E00]/45 bg-amber-950/30 text-amber-200'
                                : check.status === 'ok'
                                  ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                                  : 'border-[#99EEFF]/20 bg-[#0e1b24]/75 text-slate-200';
                          return (
                            <div
                              key={check.id}
                              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${colorClass}`}
                            >
                              <span className="text-slate-300 truncate">{lbl}</span>
                              <span className="font-bold text-right shrink-0">{val}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Paginated Diagnostics & Artist Fixes */}
                  <div className="flex-1 min-h-0 flex flex-col justify-center gap-2 pt-2 border-t border-[#99EEFF]/20 overflow-hidden">
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#F57E00]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {t.inspectionBay.briefCausesTitle} · {t.inspectionBay.briefArtistFixTitle}
                        </span>
                      </div>
                      {diagnostics.length > 1 && (
                        <div className="flex items-center gap-1.5 font-mono-telemetry text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setDiagIndex((prev) => (prev - 1 + diagnostics.length) % diagnostics.length)
                            }
                            aria-label={language === 'es' ? 'Diagnóstico anterior' : 'Previous issue'}
                            className="viewer-focus-ring min-h-[30px] min-w-[30px] rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] hover:bg-[#244156] cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-slate-300 font-bold">
                            {safeDiagIndex + 1} / {diagnostics.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDiagIndex((prev) => (prev + 1) % diagnostics.length)}
                            aria-label={language === 'es' ? 'Siguiente diagnóstico' : 'Next issue'}
                            className="viewer-focus-ring min-h-[30px] min-w-[30px] rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] hover:bg-[#244156] cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {currentDiagnostic ? (
                      <div className="p-3 rounded-lg bg-[#0e1b24]/85 border border-[#99EEFF]/20 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            {language === 'es' ? currentDiagnostic.causeEs : currentDiagnostic.causeEn}
                          </span>
                          <StatusChip
                            tone={getCriterionTone(currentDiagnostic.status, 'enforced')}
                            label={getCriterionStatusLabel(currentDiagnostic.status, 'enforced')}
                          />
                        </div>
                        <div className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                          <Wrench className="w-4 h-4 text-[#99EEFF] shrink-0 mt-0.5" />
                          <span>
                            {language === 'es'
                              ? currentDiagnostic.artistFixEs
                              : currentDiagnostic.artistFixEn}
                          </span>
                        </div>
                      </div>
                    ) : evaluationSummary.verdict === 'compliant' ? (
                      <div className="p-3.5 rounded-lg bg-emerald-950/35 border border-emerald-500/35 flex items-center gap-2.5 text-xs text-emerald-200">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <span>{t.inspectionBay.briefNoIssuesMsg}</span>
                      </div>
                    ) : (
                      <p className="text-xs font-mono-telemetry text-slate-300">
                        {t.inspectionBay.briefPendingMsg}
                      </p>
                    )}

                    {evaluationSummary.unmeasuredCriteria.length > 0 && currentDiagnostic && (
                      <p className="text-[11px] font-mono-telemetry text-slate-400 truncate">
                        {t.inspectionBay.briefPendingMsg}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {desktopTab === 'export' && (
                <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#99EEFF]">
                      <ListChecks className="w-4 h-4 shrink-0 text-[#F57E00]" />
                      <span>{t.inspectionBay.briefChecklistTitle}</span>
                    </div>
                    <span className="text-[11px] font-mono-telemetry text-slate-300">
                      {activePreset.shortTag} · {activePreset.targetFormats}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 flex-1 min-h-0 content-start">
                    {checklistItems.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-[#0e1b24]/80 border border-[#99EEFF]/20 flex items-start gap-2 text-xs text-slate-200"
                      >
                        <span className="font-mono-telemetry text-[11px] font-bold text-[#F57E00] shrink-0 mt-0.5">
                          0{idx + 1}.
                        </span>
                        <span className="leading-snug">{step}</span>
                      </div>
                    ))}
                  </div>

                  <div className="shrink-0 p-2.5 rounded-lg bg-[#0e1b24]/65 border border-[#99EEFF]/15 flex items-center justify-between gap-2 text-[11px] font-mono-telemetry text-slate-300">
                    <span className="text-[#99EEFF] font-bold shrink-0">
                      {t.inspectionBay.briefShaderLabel}:
                    </span>
                    <span className="truncate">
                      {language === 'es'
                        ? activePreset.shaderWorkflowEs
                        : activePreset.shaderWorkflowEn}
                    </span>
                  </div>
                </div>
              )}

              {/* Pinned Share & Report Action Strip */}
              <div className="shrink-0 pt-2 border-t border-[#99EEFF]/20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="viewer-focus-ring min-h-[36px] px-3 py-1 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedLink
                        ? t.inspectionBay.reportCopiedLink
                        : clipboardError === 'link'
                          ? t.inspectionBay.reportClipboardError
                          : t.inspectionBay.reportCopyLink}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareableCard}
                    className="viewer-focus-ring min-h-[36px] px-3 py-1 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-slate-200 font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedCard ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Clipboard className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedCard
                        ? t.inspectionBay.briefCopiedSummary
                        : clipboardError === 'card'
                          ? t.inspectionBay.reportClipboardError
                          : t.inspectionBay.briefCopySummary}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenInAuditReport(activeBrief.id, activePreset.id)}
                  className="viewer-focus-ring min-h-[36px] px-3.5 py-1 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t.inspectionBay.briefOpenInReport}</span>
                </button>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* COMPACT ZERO-SCROLL WORKSPACE (Mobile, Tablet & Short Landscape) */}
        {/* ================================================================ */}
        <div className="studio-compact-dock flex-1 min-h-0 flex-col overflow-hidden">
          {/* 4-Tab Segmented Navigation */}
          <div
            role="tablist"
            aria-label={language === 'es' ? 'Secciones del brief' : 'Brief sections'}
            className="studio-landscape-tabs shrink-0 bg-[#12222d] border-b border-[#99EEFF]/20 px-2 sm:px-3 py-1.5 grid grid-cols-4 gap-1 font-mono-telemetry text-[10px] sm:text-[11px]"
          >
            {(
              [
                { id: 'env', es: 'Entorno', en: 'Pipeline' },
                { id: 'metrics', es: 'Métricas', en: 'Metrics' },
                {
                  id: 'diagnostics',
                  es: diagnostics.length > 0 ? `Fix (${diagnostics.length})` : 'Diagnóstico',
                  en: diagnostics.length > 0 ? `Fix (${diagnostics.length})` : 'Topology'
                },
                { id: 'export', es: 'Guía', en: 'Export' }
              ] as const
            ).map((tab) => {
              const isSelected = compactTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setCompactTab(tab.id)}
                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[36px]'} px-1.5 py-1 rounded font-bold border truncate transition-colors cursor-pointer ${
                    isSelected
                      ? tab.id === 'diagnostics'
                        ? 'bg-[#F57E00] text-black border-[#F57E00]'
                        : 'bg-[#99EEFF] text-black border-[#99EEFF]'
                      : 'bg-[#0e1b24]/80 text-slate-300 border-[#99EEFF]/20 hover:text-white'
                  }`}
                >
                  {language === 'es' ? tab.es : tab.en}
                </button>
              );
            })}
          </div>

          {/* Compact Zero-Scroll Body */}
          <div className="studio-landscape-body flex-1 min-h-0 overflow-hidden p-2.5 sm:p-4 flex flex-col justify-between gap-2">
            {compactTab === 'env' && (
              <div className={`flex-1 min-h-0 flex flex-col justify-between ${isShortLandscape ? 'gap-1.5' : 'gap-2'} overflow-hidden`}>
                {/* 5 Pipeline Environments Compact Grid (Single 5-col row in short landscape) */}
                <div
                  className={`grid ${
                    isShortLandscape ? 'grid-cols-5 gap-1' : 'grid-cols-2 sm:grid-cols-3 gap-1.5'
                  } shrink-0`}
                >
                  {CLIENT_BRIEFS.map((brief) => {
                    const isSelected = brief.id === activeBrief.id;
                    return (
                      <button
                        key={brief.id}
                        type="button"
                        onClick={() => onSelectBrief(brief.id)}
                        className={`viewer-focus-ring ${
                          isShortLandscape ? 'min-h-[32px] px-1.5 py-1 rounded' : 'min-h-[38px] px-2 py-1.5 rounded-lg'
                        } border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#162937] border-[#F57E00]'
                            : 'bg-[#12222d]/80 border-[#99EEFF]/20 hover:border-[#99EEFF]/50'
                        }`}
                      >
                        {!isUltraShortLandscape && (
                          <div className={`${isShortLandscape ? 'text-[8px]' : 'text-[9px]'} font-mono-telemetry text-[#F57E00] font-bold truncate`}>
                            {language === 'es' ? brief.fictionalTagEs : brief.fictionalTagEn}
                          </div>
                        )}
                        <div className={`font-heading font-bold ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px] sm:text-xs'} text-white truncate`}>
                          {language === 'es' ? brief.titleEs : brief.titleEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Software Presets Strip */}
                <div className="shrink-0 space-y-1">
                  <div className={`flex items-center justify-between gap-2 ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px]'} font-mono-telemetry`}>
                    <span className="text-[#F57E00] font-bold truncate">
                      {t.inspectionBay.briefPresetLabel}
                    </span>
                    <span className="text-[#99EEFF] truncate">{activePreset.targetFormats}</span>
                  </div>
                  <div className={`flex flex-wrap ${isShortLandscape ? 'gap-1' : 'gap-1.5'}`}>
                    {activeBrief.presets.map((preset) => {
                      const isActive = preset.id === activePreset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectPreset(preset.id)}
                          className={`viewer-focus-ring ${
                            isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[34px] px-2.5 py-1 text-[10px] sm:text-[11px]'
                          } rounded border font-mono-telemetry font-bold whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'bg-[#F57E00] text-black border-[#F57E00]'
                              : 'bg-[#162937] text-slate-200 border-[#99EEFF]/30'
                          }`}
                        >
                          {preset.shortTag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Asset Picker */}
                <div className={`shrink-0 ${isShortLandscape ? 'flex items-center gap-2' : 'space-y-1'}`}>
                  <label
                    htmlFor="brief-asset-select-compact"
                    className={`${isShortLandscape ? 'text-[9.5px] shrink-0' : 'text-[10px] block'} font-heading font-bold text-[#99EEFF]`}
                  >
                    {t.inspectionBay.briefAssetSelectorLabel}
                  </label>
                  <select
                    id="brief-asset-select-compact"
                    value={uploadedModelName ? '__UPLOADED__' : activeModelId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '__UPLOADED__') {
                        onSelectCatalogModel(val as BriefModelKey);
                      }
                    }}
                    className={`viewer-focus-ring w-full ${
                      isShortLandscape ? 'min-h-[30px] px-2 py-0.5 text-[10px]' : 'min-h-[38px] px-2.5 py-1 text-[11px]'
                    } bg-[#162937] text-white border border-[#99EEFF]/40 rounded-lg font-mono-telemetry font-semibold cursor-pointer`}
                  >
                    {uploadedModelName && (
                      <option value="__UPLOADED__">
                        {t.inspectionBay.briefUploadedAssetOption} {uploadedModelName}
                      </option>
                    )}
                    {catalogModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.title} ({model.fileName}) · {model.category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Concise Context Box */}
                {!isUltraShortLandscape && (
                  <div
                    className={`flex-1 min-h-0 rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 ${
                      isShortLandscape ? 'px-2.5 py-1.5 gap-0.5' : 'p-2.5 gap-1'
                    } flex flex-col justify-center overflow-hidden`}
                  >
                    <div className={`${isShortLandscape ? 'text-[9.5px]' : 'text-[10px]'} font-mono-telemetry text-[#99EEFF] font-bold truncate`}>
                      {language === 'es' ? activePreset.labelEs : activePreset.labelEn}
                    </div>
                    <p className={`${isShortLandscape ? 'text-[10px] line-clamp-1' : 'text-[11px] line-clamp-3'} text-slate-200 leading-snug`}>
                      {language === 'es' ? activePreset.summaryEs : activePreset.summaryEn}
                    </p>
                  </div>
                )}
              </div>
            )}

            {compactTab === 'metrics' && (
              <div className={`flex-1 min-h-0 flex flex-col justify-between ${isShortLandscape ? 'gap-1' : 'gap-2'} overflow-hidden`}>
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <div className={`${isShortLandscape ? 'text-[11px]' : 'text-xs'} font-heading font-bold text-white truncate`}>
                      {activePreset.shortTag} · {activeAssetLabel}
                    </div>
                  </div>
                  {canValidateNow && (
                    <button
                      type="button"
                      onClick={onTriggerGltfValidate}
                      className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] px-2 py-0.5 text-[9.5px]' : 'min-h-[32px] px-2 py-1 text-[10px]'} rounded bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/45 font-mono-telemetry font-bold flex items-center gap-1 shrink-0 cursor-pointer`}
                    >
                      <FileCheck2 className="w-3 h-3" />
                      <span>glTF</span>
                    </button>
                  )}
                </div>

                <div className={`rounded-lg bg-[#162937]/85 border border-[#99EEFF]/25 ${isShortLandscape ? 'px-2 py-1' : 'px-2.5 py-1.5'} flex-1 min-h-0 flex flex-col justify-center overflow-hidden`}>
                  <table className={`w-full ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px] sm:text-xs'} font-mono-telemetry border-collapse`}>
                    <thead>
                      <tr className="border-b border-[#99EEFF]/20 text-left text-[9px] uppercase text-slate-400">
                        <th className={`${isShortLandscape ? 'py-0.5' : 'py-1'} pr-1`}>{t.inspectionBay.reportCriterion}</th>
                        <th className={`${isShortLandscape ? 'py-0.5' : 'py-1'} px-1 text-right`}>{t.inspectionBay.reportMeasured}</th>
                        <th className={`${isShortLandscape ? 'py-0.5' : 'py-1'} px-1 text-right`}>{t.inspectionBay.reportBudget}</th>
                        <th className={`${isShortLandscape ? 'py-0.5' : 'py-1'} pl-1 text-right`}>{t.inspectionBay.reportStatus}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.key} className="border-b border-[#99EEFF]/10 last:border-b-0">
                          <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} pr-1 text-slate-200 font-semibold truncate max-w-[110px]`}>
                            {row.label}
                          </td>
                          <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} px-1 text-right text-white font-bold`}>
                            {row.measured}
                          </td>
                          <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} px-1 text-right text-slate-300 hidden min-[420px]:table-cell`}>
                            {row.budget}
                          </td>
                          <td className={`${isShortLandscape ? 'py-0.5' : 'py-1'} pl-1 text-right`}>
                            <StatusChip
                              tone={getCriterionTone(row.status, row.relevance)}
                              label={getCriterionStatusLabel(row.status, row.relevance)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {!isUltraShortLandscape && (
                  <div className={`shrink-0 ${isShortLandscape ? 'px-2 py-1 text-[9.5px]' : 'px-2.5 py-1.5 text-[10px]'} rounded bg-[#162937]/60 border border-[#99EEFF]/15 font-mono-telemetry text-slate-300 truncate`}>
                    <span className="text-[#99EEFF] font-bold">{t.inspectionBay.briefShaderLabel}: </span>
                    {language === 'es' ? activePreset.shaderWorkflowEs : activePreset.shaderWorkflowEn}
                  </div>
                )}
              </div>
            )}

            {compactTab === 'diagnostics' && (
              <div className={`flex-1 min-h-0 flex flex-col justify-between ${isShortLandscape ? 'gap-1.5' : 'gap-2'} overflow-hidden`}>
                {evaluationSummary.topologyChecks.length > 0 && (
                  <div
                    className={`shrink-0 grid ${
                      isShortLandscape ? 'grid-cols-4 gap-1 text-[9.5px]' : 'grid-cols-2 gap-1.5 text-[10px]'
                    } font-mono-telemetry`}
                  >
                    {evaluationSummary.topologyChecks.map((check) => {
                      const val = language === 'es' ? check.valueEs : check.valueEn;
                      const lbl = language === 'es' ? check.labelEs : check.labelEn;
                      const colorClass =
                        check.status === 'fail'
                          ? 'border-red-500/45 bg-red-950/35 text-red-200'
                          : check.status === 'warn'
                            ? 'border-[#F57E00]/45 bg-amber-950/30 text-amber-200'
                            : check.status === 'ok'
                              ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                              : 'border-[#99EEFF]/20 bg-[#162937]/75 text-slate-200';
                      return (
                        <div
                          key={check.id}
                          className={`${isShortLandscape ? 'px-1.5 py-1' : 'px-2 py-1.5'} rounded border flex items-center justify-between gap-1 ${colorClass}`}
                        >
                          <span className="text-slate-300 truncate">{lbl}</span>
                          <span className="font-bold shrink-0">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className={`flex-1 min-h-0 rounded-lg bg-[#162937]/85 border border-[#F57E00]/30 ${isShortLandscape ? 'p-2 gap-1' : 'p-2.5 gap-1.5'} flex flex-col justify-between overflow-hidden`}>
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <span className={`${isShortLandscape ? 'text-[10px]' : 'text-[11px]'} font-heading font-bold text-[#F57E00] flex items-center gap-1 truncate`}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.inspectionBay.briefArtistFixTitle}</span>
                    </span>
                    {diagnostics.length > 1 && (
                      <div className="flex items-center gap-1 font-mono-telemetry text-[10px] shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setDiagIndex((prev) => (prev - 1 + diagnostics.length) % diagnostics.length)
                          }
                          aria-label={language === 'es' ? 'Anterior' : 'Prev'}
                          className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[30px] min-w-[30px]'} rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-white font-bold px-1">
                          {safeDiagIndex + 1}/{diagnostics.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDiagIndex((prev) => (prev + 1) % diagnostics.length)}
                          aria-label={language === 'es' ? 'Siguiente' : 'Next'}
                          className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[30px] min-w-[30px]'} rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {currentDiagnostic ? (
                    <div className={`flex-1 min-h-0 flex flex-col justify-center ${isShortLandscape ? 'gap-1 text-[10px]' : 'gap-1.5 text-[11px]'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white line-clamp-1 sm:line-clamp-2">
                          {language === 'es' ? currentDiagnostic.causeEs : currentDiagnostic.causeEn}
                        </span>
                        <StatusChip
                          tone={getCriterionTone(currentDiagnostic.status, 'enforced')}
                          label={getCriterionStatusLabel(currentDiagnostic.status, 'enforced')}
                        />
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-200 leading-snug line-clamp-2 sm:line-clamp-3">
                        <Wrench className="w-3.5 h-3.5 text-[#99EEFF] shrink-0 mt-0.5" />
                        <span>
                          {language === 'es'
                            ? currentDiagnostic.artistFixEs
                            : currentDiagnostic.artistFixEn}
                        </span>
                      </div>
                    </div>
                  ) : evaluationSummary.verdict === 'compliant' ? (
                    <div className="flex-1 flex items-center gap-2 text-xs text-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{t.inspectionBay.briefNoIssuesMsg}</span>
                    </div>
                  ) : (
                    <p className="text-[11px] font-mono-telemetry text-slate-300">
                      {t.inspectionBay.briefPendingMsg}
                    </p>
                  )}
                </div>
              </div>
            )}

            {compactTab === 'export' && (
              <div className={`flex-1 min-h-0 flex flex-col justify-between ${isShortLandscape ? 'gap-1.5' : 'gap-2'} overflow-hidden`}>
                <div className={`flex items-center justify-between gap-2 ${isShortLandscape ? 'text-[10px]' : 'text-[11px]'} shrink-0`}>
                  <span className="font-heading font-bold text-[#99EEFF] flex items-center gap-1.5 truncate">
                    <ListChecks className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
                    <span className="truncate">{t.inspectionBay.briefChecklistTitle}</span>
                  </span>
                  <span className="font-mono-telemetry text-slate-400 shrink-0">
                    {activePreset.shortTag}
                  </span>
                </div>

                <div className={`grid ${isShortLandscape ? 'grid-cols-2 gap-1.5' : 'grid-cols-1 sm:grid-cols-2 gap-1.5'} flex-1 min-h-0 content-start overflow-hidden`}>
                  {checklistItems.map((step, idx) => (
                    <div
                      key={idx}
                      className={`${
                        isShortLandscape ? 'p-1.5 text-[9.5px]' : 'p-2 text-[10px] sm:text-[11px]'
                      } rounded bg-[#162937]/80 border border-[#99EEFF]/20 flex items-start gap-1.5 text-slate-200`}
                    >
                      <span className="font-mono-telemetry font-bold text-[#F57E00] shrink-0">
                        0{idx + 1}.
                      </span>
                      <span className="leading-snug line-clamp-2 sm:line-clamp-3">{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pinned Compact Footer Bar */}
          <div className="studio-landscape-footer shrink-0 bg-[#162937] border-t border-[#99EEFF]/25 px-2.5 sm:px-4 py-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-1.5">
            <StatusChip size="sm" tone={verdictBadge.tone} label={verdictBadge.label} />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyShareUrl}
                aria-label={t.inspectionBay.reportCopyLink}
                className="viewer-focus-ring min-h-[36px] px-2.5 py-1 rounded bg-[#244156] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {copiedLink ? t.inspectionBay.reportCopiedLink : t.inspectionBay.reportCopyLink}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyShareableCard}
                aria-label={t.inspectionBay.briefCopySummary}
                className="viewer-focus-ring min-h-[36px] px-2.5 py-1 rounded bg-[#244156] border border-[#99EEFF]/40 text-slate-200 font-mono-telemetry text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedCard ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Clipboard className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {copiedCard
                    ? t.inspectionBay.briefCopiedSummary
                    : t.inspectionBay.briefCopySummary}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenInAuditReport(activeBrief.id, activePreset.id)}
                className="viewer-focus-ring min-h-[36px] px-2.5 sm:px-3 py-1 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-mono-telemetry text-[10px] sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{language === 'es' ? 'Reporte' : 'Report'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
