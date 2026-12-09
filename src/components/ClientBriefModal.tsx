/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 3D Pipeline & Software Environment Brief Modal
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
  Clipboard,
  Cpu,
  FileCheck2,
  FileText,
  Info,
  Layers,
  Link2,
  ListChecks,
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
  const [copiedCard, setCopiedCard] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [clipboardError, setClipboardError] = useState<'link' | 'card' | null>(null);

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
      return language === 'es' ? 'N/A' : 'N/A';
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

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-brief-modal-title"
      className="fixed inset-0 z-50 bg-[#091218]/90 backdrop-blur-md overflow-y-auto overscroll-contain p-2 sm:p-5 flex justify-center items-start"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl bg-[#0e1b24] border border-[#99EEFF]/35 rounded-xl shadow-2xl overflow-hidden text-slate-100 my-1 sm:my-2">
        {/* Top Modal Header */}
        <div className="bg-[#162937] border-b border-[#99EEFF]/25 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Briefcase className="w-4 h-4 text-[#F57E00] shrink-0" />
            <div className="min-w-0">
              <h2
                id="client-brief-modal-title"
                className="font-heading font-bold text-xs sm:text-sm text-white tracking-wider truncate"
              >
                {t.inspectionBay.briefModalTitle}
              </h2>
              <p className="text-[11px] font-mono-telemetry text-slate-300 truncate">
                {t.inspectionBay.briefModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-mono-telemetry text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t.inspectionBay.reportClose}</span>
          </button>
        </div>

        {/* Technical Simulation Notice */}
        <div className="bg-[#1b2f3e] border-b border-[#F57E00]/35 px-4 sm:px-6 py-2 flex items-center gap-2 text-[11px] sm:text-xs text-amber-200">
          <Info className="w-4 h-4 text-[#F57E00] shrink-0" />
          <span className="leading-snug font-medium">
            {t.inspectionBay.briefFictionalNotice}
          </span>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Left Column: 5 Core Pipeline Environments */}
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-heading font-bold text-[#99EEFF] tracking-wide">
              {t.inspectionBay.briefScenarioListLabel}
            </p>

            <div className="space-y-2">
              {CLIENT_BRIEFS.map((brief) => {
                const isSelected = brief.id === activeBrief.id;
                return (
                  <button
                    key={brief.id}
                    type="button"
                    onClick={() => onSelectBrief(brief.id)}
                    className={`viewer-focus-ring w-full text-left p-3 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                      isSelected
                        ? 'bg-[#162937] border-[#F57E00] shadow-[0_0_16px_rgba(245,126,0,0.18)]'
                        : 'bg-[#12222d]/80 border-[#99EEFF]/20 hover:border-[#99EEFF]/50 hover:bg-[#162937]/80'
                    }`}
                  >
                    <div className="text-[10px] font-mono-telemetry text-[#F57E00] font-semibold truncate">
                      {language === 'es' ? brief.fictionalTagEs : brief.fictionalTagEn}
                    </div>
                    <div className="font-heading font-bold text-xs sm:text-sm text-white">
                      {language === 'es' ? brief.titleEs : brief.titleEn}
                    </div>
                    <div className="text-[11px] font-mono-telemetry text-slate-300 leading-snug">
                      {language === 'es' ? brief.sectorEs : brief.sectorEn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Environment Narrative */}
            <div className="rounded-lg bg-[#162937]/70 border border-[#99EEFF]/20 p-3.5 space-y-2.5 text-xs">
              <p className="text-slate-200 leading-relaxed">
                {language === 'es' ? activeBrief.contextEs : activeBrief.contextEn}
              </p>
              <div className="pt-2 border-t border-[#99EEFF]/15 space-y-1">
                <span className="text-[10px] font-mono-telemetry uppercase tracking-wider text-[#99EEFF] font-bold block">
                  {t.inspectionBay.briefUsageNoteLabel}
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {language === 'es' ? activeBrief.usageNoteEs : activeBrief.usageNoteEn}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Software Sub-Preset Selector + Asset Picker + Verdict + Checklist */}
          <div className="lg:col-span-8 space-y-4">
            {/* Step 2: Internal Software / External Use Preset Selector */}
            <div className="rounded-lg bg-[#162937]/80 border border-[#F57E00]/35 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-heading font-bold text-[#F57E00] tracking-wide flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.inspectionBay.briefPresetLabel}</span>
                </span>
                <span className="text-[11px] font-mono-telemetry text-[#99EEFF]">
                  {activePreset.targetFormats}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeBrief.presets.map((preset) => {
                  const isActive = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`viewer-focus-ring min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border font-mono-telemetry text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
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

              <div className="pt-2 border-t border-[#99EEFF]/15 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono-telemetry text-slate-400 uppercase block">
                    {language === 'es' ? activePreset.labelEs : activePreset.labelEn}
                  </span>
                  <p className="text-slate-200 leading-relaxed">
                    {language === 'es' ? activePreset.summaryEs : activePreset.summaryEn}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-mono-telemetry text-[#99EEFF] uppercase block">
                    {t.inspectionBay.briefShaderLabel}
                  </span>
                  <p className="text-slate-300 leading-relaxed">
                    {language === 'es'
                      ? activePreset.shaderWorkflowEs
                      : activePreset.shaderWorkflowEn}
                  </p>
                </div>
              </div>
            </div>

            {/* Step 3: Catalog Asset Picker */}
            <div className="rounded-lg bg-[#162937]/75 border border-[#99EEFF]/25 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="brief-asset-select"
                  className="text-xs font-heading font-bold text-[#99EEFF] tracking-wide"
                >
                  {t.inspectionBay.briefAssetSelectorLabel}
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeBrief.suggestedModelIds.map((sugId) => {
                    const meta = catalogModels.find((m) => m.id === sugId);
                    if (!meta) return null;
                    const isCurrent = !uploadedModelName && activeModelId === sugId;
                    return (
                      <button
                        key={sugId}
                        type="button"
                        onClick={() => onSelectCatalogModel(sugId)}
                        className={`viewer-focus-ring min-h-[40px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded text-[10px] font-mono-telemetry font-bold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                            : 'bg-[#0e1b24] text-[#99EEFF] border-[#99EEFF]/35 hover:border-[#F57E00]'
                        }`}
                      >
                        {t.inspectionBay.briefSuggestedAsset}: {meta.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <select
                id="brief-asset-select"
                value={uploadedModelName ? '__UPLOADED__' : activeModelId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== '__UPLOADED__') {
                    onSelectCatalogModel(val as BriefModelKey);
                  }
                }}
                className="viewer-focus-ring w-full min-h-[44px] sm:min-h-0 bg-[#0e1b24] text-white border border-[#99EEFF]/40 rounded-lg px-3 py-2 text-xs font-mono-telemetry font-semibold focus:border-[#F57E00] cursor-pointer"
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

            {/* Live Verdict Card + Budget Table + Topology + Export Checklist */}
            <div className="rounded-xl bg-[#162937]/90 border border-[#99EEFF]/35 p-4 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#99EEFF]/20">
                <div className="space-y-1 min-w-0">
                  <div className="text-[10px] font-mono-telemetry text-slate-400">
                    {t.inspectionBay.briefShareCardTitle} · {activePreset.shortTag}
                  </div>
                  <h3 className="font-heading font-bold text-sm sm:text-base text-white">
                    {language === 'es' ? activePreset.labelEs : activePreset.labelEn}
                  </h3>
                  <div className="text-xs font-mono-telemetry text-[#99EEFF]">
                    {t.inspectionBay.reportAsset}:{' '}
                    <span className="text-white font-bold">{activeAssetLabel}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <StatusChip
                    size="sm"
                    tone={verdictBadge.tone}
                    label={verdictBadge.label}
                    className="text-xs px-3 py-1"
                  />
                  {canRunGltfValidate &&
                    gltfValidationStatus === 'idle' &&
                    !isLoadingModel &&
                    rel.gltfErrors !== 'not_applicable' && (
                      <button
                        type="button"
                        onClick={onTriggerGltfValidate}
                        className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:px-2 sm:py-1 rounded bg-[#244156] hover:bg-[#F57E00] hover:text-black border border-[#99EEFF]/45 text-[#99EEFF] font-mono-telemetry text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <FileCheck2 className="w-3 h-3" />
                        <span>{t.inspectionBay.briefRunGltfValidate}</span>
                      </button>
                    )}
                </div>
              </div>

              {/* Comparative Budget Table */}
              <div className="overflow-x-auto">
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
                        <td className="py-2 pr-2 text-slate-200 font-semibold">{row.label}</td>
                        <td className="py-2 px-2 text-right text-white font-bold">
                          {row.measured}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-300">{row.budget}</td>
                        <td className="py-2 pl-2 text-right">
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

              {/* Live Mesh, Material, UV & Manifold Probe */}
              {evaluationSummary.topologyChecks.length > 0 && (
                <div className="pt-3 border-t border-[#99EEFF]/20 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#99EEFF]">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.inspectionBay.briefTopologyLabel}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono-telemetry">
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
                          className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${colorClass}`}
                        >
                          <span className="text-slate-300">{lbl}</span>
                          <span className="font-bold text-right">{val}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Causes & Artist Remediation Guidance */}
              <div className="pt-3 border-t border-[#99EEFF]/20 space-y-2.5">
                {evaluationSummary.diagnostics.length > 0 ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#F57E00]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t.inspectionBay.briefCausesTitle} · {t.inspectionBay.briefArtistFixTitle}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {evaluationSummary.diagnostics.map((diag) => (
                        <div
                          key={diag.criterion}
                          className="p-3 rounded-lg bg-[#0e1b24]/85 border border-[#99EEFF]/15 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-semibold text-white">
                              {language === 'es' ? diag.causeEs : diag.causeEn}
                            </span>
                            <StatusChip
                              tone={getCriterionTone(diag.status, 'enforced')}
                              label={getCriterionStatusLabel(diag.status, 'enforced')}
                            />
                          </div>
                          <div className="flex items-start gap-1.5 text-[11px] text-slate-300 leading-relaxed">
                            <Wrench className="w-3.5 h-3.5 text-[#99EEFF] shrink-0 mt-0.5" />
                            <span>
                              {language === 'es' ? diag.artistFixEs : diag.artistFixEn}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : evaluationSummary.verdict === 'compliant' ? (
                  <div className="p-3 rounded-lg bg-emerald-950/35 border border-emerald-500/35 flex items-center gap-2 text-xs text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{t.inspectionBay.briefNoIssuesMsg}</span>
                  </div>
                ) : null}

                {evaluationSummary.unmeasuredCriteria.length > 0 && (
                  <p className="text-[11px] font-mono-telemetry text-slate-300">
                    {t.inspectionBay.briefPendingMsg}
                  </p>
                )}
              </div>

              {/* Software-Specific Export & Topology Checklist */}
              <div className="pt-3 border-t border-[#99EEFF]/20 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#99EEFF]">
                  <ListChecks className="w-3.5 h-3.5 shrink-0 text-[#F57E00]" />
                  <span>{t.inspectionBay.briefChecklistTitle}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {checklistItems.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 p-2 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/12"
                    >
                      <span className="font-mono-telemetry text-[10px] font-bold text-[#F57E00] shrink-0 mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Share & Audit Report Actions */}
              <div className="pt-3 border-t border-[#99EEFF]/20 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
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
                    className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-slate-200 font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t.inspectionBay.briefOpenInReport}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
