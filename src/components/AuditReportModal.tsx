/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Exportable 3D Technical Audit Report (JSON + @media print PDF + Shareable URL)
 * Zero-scroll tabbed interactive screen layout across Desktop, Mobile & Short Landscape,
 * while preserving full multi-section A4 printout when printing.
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Briefcase,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileDown,
  FileText,
  Link2,
  Printer,
  Ruler,
  X
} from 'lucide-react';
import type { GltfIssueSeverity, GltfValidationMessage } from 'gltf-validator';
import { AuditBudgetProfile, BYTES_PER_MB } from '../audit/profiles';
import {
  AuditCriterionStatus,
  AuditEvaluation,
  AuditGlobalVerdict
} from '../audit/evaluate';
import { BriefEvaluationSummary, ClientBriefScenario } from '../briefs';
import { GltfValidationSummary, MeasurementRecord } from '../context/InspectionDataContext';
import { useLanguage } from '../context/LanguageContext';
import { useViewportMode } from '../hooks/useViewportMode';
import { StatusChip, StatusChipTone } from './StatusChip';
import {
  type UnitSystem,
  computeComparisonSummary,
  formatArea,
  formatDimensionsTuple,
  formatDistanceLabel,
  formatHeightPrimary
} from '../three/units';

export interface AuditReportBriefContext {
  brief: ClientBriefScenario;
  summary: BriefEvaluationSummary;
}

export interface AuditReportExplodedContext {
  active: boolean;
  mode: string;
  axialAxis?: string;
  percent: number;
  focusedPieceName: string | null;
  focusedSeparationMeters: number | null;
}

export interface AuditReportData {
  assetName: string | null;
  modelId: string;
  isUploadedFile: boolean;
  generatedAtIso: string;
  profile: AuditBudgetProfile<string>;
  unitSystem: UnitSystem;
  dimensionsMeters: { x: number; y: number; z: number } | null;
  footprintAreaM2: number | null;
  surfaceAreaM2: number | null;
  activeVisualReferences: Array<'human' | 'skyscraper'>;
  averageFps: number | null;
  evaluation: AuditEvaluation<string>;
  validatorSummary: GltfValidationSummary;
  validatorMessages: GltfValidationMessage[];
  measurements: MeasurementRecord[];
  screenshotDataUrl: string | null;
  shareUrl: string;
  briefContext?: AuditReportBriefContext | null;
  explodedContext?: AuditReportExplodedContext | null;
}

interface AuditReportModalProps {
  report: AuditReportData;
  onClose: () => void;
}

type ReportTab = 'overview' | 'audit' | 'details';
type AuditSubTab = 'table' | 'validator';
type DetailsSubTab = 'brief' | 'measurements';

const UNMEASURED = '—';

export const AuditReportModal: React.FC<AuditReportModalProps> = ({ report, onClose }) => {
  const { t, language } = useLanguage();
  const { isShortLandscape, isUltraShortLandscape } = useViewportMode();
  const [copiedLink, setCopiedLink] = useState(false);
  const [clipboardError, setClipboardError] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [auditSubTab, setAuditSubTab] = useState<AuditSubTab>('table');
  const [detailsSubTab, setDetailsSubTab] = useState<DetailsSubTab>(
    report.briefContext ? 'brief' : 'measurements'
  );
  const [validatorMsgIdx, setValidatorMsgIdx] = useState(0);
  const [measurePage, setMeasurePage] = useState(0);
  const [briefDiagIdx, setBriefDiagIdx] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const formatDateLocal = (iso: string): string => {
    try {
      return new Intl.DateTimeFormat(language === 'es' ? 'es-PR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const getStatusLabel = (status: AuditCriterionStatus | AuditGlobalVerdict): string => {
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

  const getStatusTone = (status: AuditCriterionStatus | AuditGlobalVerdict): StatusChipTone => {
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

  const getSeverityChip = (
    severity: GltfIssueSeverity
  ): { label: string; tone: StatusChipTone } => {
    switch (severity) {
      case 0:
        return { label: t.inspectionBay.validatorSeverityError, tone: 'fail' };
      case 1:
        return { label: t.inspectionBay.validatorSeverityWarning, tone: 'warn' };
      case 2:
        return { label: t.inspectionBay.validatorSeverityInfo, tone: 'info' };
      default:
        return { label: t.inspectionBay.validatorSeverityHint, tone: 'neutral' };
    }
  };

  const handleExportJson = () => {
    const payload = {
      schema: 'iguananet.audit-report.v1',
      generatedAt: report.generatedAtIso,
      shareUrl: report.shareUrl,
      language,
      asset: {
        name: report.assetName,
        modelId: report.modelId,
        isUploadedFile: report.isUploadedFile,
        dimensionsMeters: report.dimensionsMeters
      },
      profile: {
        id: report.profile.id,
        label: language === 'es' ? report.profile.labelEs : report.profile.labelEn,
        limits: {
          maxFileBytes: report.profile.maxFileBytes,
          maxTriangles: report.profile.maxTriangles,
          targetDrawCalls: report.profile.targetDrawCalls,
          maxDrawCalls: report.profile.maxDrawCalls,
          maxTextureResolution: report.profile.maxTextureResolution,
          maxGltfErrors: 0
        }
      },
      performance: {
        averageFps: report.averageFps
      },
      audit: {
        globalVerdict: report.evaluation.globalVerdict,
        criteria: report.evaluation.criteria
      },
      gltfValidator: {
        status: report.validatorSummary.status,
        validatorVersion: report.validatorSummary.validatorVersion,
        counts: {
          errors: report.validatorSummary.numErrors,
          warnings: report.validatorSummary.numWarnings,
          infos: report.validatorSummary.numInfos,
          hints: report.validatorSummary.numHints
        },
        messages: report.validatorMessages,
        errorMessage: report.validatorSummary.errorMessage ?? null
      },
      measurementsAndComparison: {
        unitSystem: report.unitSystem,
        heightMeters: report.dimensionsMeters?.y ?? null,
        heightFormatted:
          report.dimensionsMeters !== null
            ? formatHeightPrimary(report.dimensionsMeters.y, report.unitSystem)
            : null,
        dimensionsFormatted: formatDimensionsTuple(report.dimensionsMeters, report.unitSystem),
        footprintAreaM2: report.footprintAreaM2,
        footprintAreaFormatted:
          report.footprintAreaM2 !== null
            ? formatArea(report.footprintAreaM2, report.unitSystem)
            : null,
        surfaceAreaM2: report.surfaceAreaM2,
        surfaceAreaFormatted:
          report.surfaceAreaM2 !== null
            ? formatArea(report.surfaceAreaM2, report.unitSystem)
            : null,
        activeVisualReferences: report.activeVisualReferences,
        comparisons: {
          human: {
            referenceMeters: 1.75,
            heightRatio: comparison.humanHeightRatio,
            description: language === 'es' ? comparison.humanTextEs : comparison.humanTextEn
          },
          skyscraper: {
            referenceMeters: 150,
            heightRatio: comparison.skyscraperHeightRatio,
            description:
              language === 'es' ? comparison.skyscraperTextEs : comparison.skyscraperTextEn
          }
        },
        drawnLineMeasurements: report.measurements.map((m) => ({
          id: m.id,
          distanceMeters: m.distanceMeters,
          distanceFormatted: formatDistanceLabel(m.distanceMeters, report.unitSystem),
          pointA: m.pointA,
          pointB: m.pointB,
          createdAt: m.createdAt
        }))
      },
      explodedView: report.explodedContext
        ? {
            active: report.explodedContext.active,
            mode: report.explodedContext.mode,
            axialAxis: report.explodedContext.axialAxis ?? null,
            percent: report.explodedContext.percent,
            focusedPieceName: report.explodedContext.focusedPieceName,
            focusedSeparationMeters: report.explodedContext.focusedSeparationMeters
          }
        : null,
      clientBriefSimulation: report.briefContext
        ? {
            isFictional: report.briefContext.brief.isFictional,
            fictionalNotice:
              language === 'es'
                ? report.briefContext.brief.fictionalTagEs
                : report.briefContext.brief.fictionalTagEn,
            briefId: report.briefContext.brief.id,
            presetId: report.briefContext.summary.presetId,
            presetLabel:
              language === 'es'
                ? report.briefContext.summary.preset.labelEs
                : report.briefContext.summary.preset.labelEn,
            targetFormats: report.briefContext.summary.preset.targetFormats,
            title:
              language === 'es'
                ? report.briefContext.brief.titleEs
                : report.briefContext.brief.titleEn,
            sector:
              language === 'es'
                ? report.briefContext.brief.sectorEs
                : report.briefContext.brief.sectorEn,
            usageNote:
              language === 'es'
                ? report.briefContext.brief.usageNoteEs
                : report.briefContext.brief.usageNoteEn,
            verdict: report.briefContext.summary.verdict,
            topologyChecks: report.briefContext.summary.topologyChecks,
            diagnostics: report.briefContext.summary.diagnostics,
            unmeasuredCriteria: report.briefContext.summary.unmeasuredCriteria
          }
        : null,
      viewportSnapshotDataUrl: report.screenshotDataUrl
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const safeName = (report.assetName || report.modelId || 'asset')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-');
    const a = document.createElement('a');
    a.href = url;
    a.download = `iguananet-audit-${safeName}-${report.profile.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(report.shareUrl);
      setClipboardError(false);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
      setClipboardError(true);
      setTimeout(() => setClipboardError(false), 3000);
    }
  };

  const c = report.evaluation.criteria;

  const auditRows = [
    {
      label: t.inspectionBay.auditWeight,
      measured:
        c.fileSizeBytes.value !== null
          ? `${(c.fileSizeBytes.value / BYTES_PER_MB).toFixed(2)} MB`
          : UNMEASURED,
      budget: `${(c.fileSizeBytes.limit / BYTES_PER_MB).toFixed(1)} MB`,
      status: c.fileSizeBytes.status
    },
    {
      label: language === 'es' ? 'Triángulos' : 'Triangles',
      measured: c.triangles.value !== null ? c.triangles.value.toLocaleString() : UNMEASURED,
      budget: c.triangles.limit.toLocaleString(),
      status: c.triangles.status
    },
    {
      label: 'Draw Calls',
      measured: c.drawCalls.value !== null ? c.drawCalls.value.toLocaleString() : UNMEASURED,
      budget: `< ${c.drawCalls.target ?? UNMEASURED} (max ${c.drawCalls.limit})`,
      status: c.drawCalls.status
    },
    {
      label: t.inspectionBay.auditMaxTex,
      measured:
        c.maxTextureResolution.value !== null ? `${c.maxTextureResolution.value} px` : UNMEASURED,
      budget: `${c.maxTextureResolution.limit} px`,
      status: c.maxTextureResolution.status
    },
    {
      label: t.inspectionBay.auditGltfValidator,
      measured:
        report.validatorSummary.status === 'ready' && c.gltfErrors.value !== null
          ? `${c.gltfErrors.value} ${t.inspectionBay.validatorErrors}`
          : UNMEASURED,
      budget: `0 ${t.inspectionBay.validatorErrors}`,
      status: c.gltfErrors.status
    }
  ];

  const comparison = computeComparisonSummary(
    report.dimensionsMeters?.y ?? null,
    report.unitSystem
  );
  const dimensionsText = formatDimensionsTuple(report.dimensionsMeters, report.unitSystem);
  const heightText =
    report.dimensionsMeters !== null
      ? formatHeightPrimary(report.dimensionsMeters.y, report.unitSystem)
      : UNMEASURED;
  const footprintAreaText =
    report.footprintAreaM2 !== null
      ? formatArea(report.footprintAreaM2, report.unitSystem)
      : UNMEASURED;
  const surfaceAreaText =
    report.surfaceAreaM2 !== null
      ? formatArea(report.surfaceAreaM2, report.unitSystem)
      : UNMEASURED;
  const unitSystemLabel =
    report.unitSystem === 'imperial'
      ? language === 'es'
        ? 'Imperial (ft / in / ft²)'
        : 'Imperial (ft / in / ft²)'
      : language === 'es'
        ? 'Métrico (m / cm / m²)'
        : 'Metric (m / cm / m²)';
  const activeRefsText =
    report.activeVisualReferences.length === 0
      ? language === 'es'
        ? 'Ninguna'
        : 'None'
      : report.activeVisualReferences
          .map((ref) =>
            ref === 'human'
              ? language === 'es'
                ? `Persona (${comparison.humanRefLabel})`
                : `Human (${comparison.humanRefLabel})`
              : language === 'es'
                ? `Rascacielos (${comparison.skyscraperRefLabel})`
                : `Skyscraper (${comparison.skyscraperRefLabel})`
          )
          .join(', ');

  const avgFpsText = report.averageFps !== null ? `${report.averageFps} FPS` : UNMEASURED;

  const validatorTotal = report.validatorMessages.length;
  const safeMsgIdx = validatorTotal > 0 ? Math.min(validatorMsgIdx, validatorTotal - 1) : 0;
  const currentValidatorMsg = report.validatorMessages[safeMsgIdx] ?? null;

  const MEASURES_PER_PAGE = isShortLandscape ? 2 : 3;
  const totalMeasurePages = Math.max(1, Math.ceil(report.measurements.length / MEASURES_PER_PAGE));
  const safeMeasurePage = Math.min(measurePage, totalMeasurePages - 1);
  const pagedMeasurements = report.measurements.slice(
    safeMeasurePage * MEASURES_PER_PAGE,
    safeMeasurePage * MEASURES_PER_PAGE + MEASURES_PER_PAGE
  );

  const briefDiags = report.briefContext?.summary.diagnostics ?? [];
  const safeBriefDiagIdx = briefDiags.length > 0 ? Math.min(briefDiagIdx, briefDiags.length - 1) : 0;
  const currentBriefDiag = briefDiags[safeBriefDiagIdx] ?? null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-report-modal-title"
      className="audit-print-portal studio-modal-backdrop fixed inset-0 z-50 bg-[#091218]/90 backdrop-blur-md overflow-hidden sm:p-4 flex justify-center items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="audit-print-sheet studio-modal-shell w-full max-w-5xl h-full sm:h-[min(92dvh,740px)] bg-[#0e1b24] sm:border sm:border-[#99EEFF]/35 sm:rounded-xl shadow-2xl overflow-hidden text-slate-100 flex flex-col">
        {/* Top Action Bar (hidden when printing, pinned on screen) */}
        <div className="no-print studio-modal-header shrink-0 bg-[#162937] border-b border-[#99EEFF]/25 px-3 sm:px-5 py-2 sm:py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#F57E00] shrink-0" />
            <div className="min-w-0">
              <span
                id="audit-report-modal-title"
                className="font-heading font-bold text-xs sm:text-sm text-white tracking-wider truncate block"
              >
                {t.inspectionBay.reportTitle}
              </span>
              <span className="hidden md:block text-[10px] font-mono-telemetry text-slate-400 truncate">
                {t.inspectionBay.reportSubtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <StatusChip
              size="sm"
              className="hidden sm:inline-flex"
              tone={getStatusTone(report.evaluation.globalVerdict)}
              label={getStatusLabel(report.evaluation.globalVerdict)}
            />

            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label={t.inspectionBay.reportCopyLink}
              className="viewer-focus-ring min-h-[38px] sm:min-h-[36px] px-2.5 py-1 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {copiedLink
                  ? t.inspectionBay.reportCopiedLink
                  : clipboardError
                    ? t.inspectionBay.reportClipboardError
                    : t.inspectionBay.reportCopyLink}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="viewer-focus-ring min-h-[38px] sm:min-h-[36px] px-2.5 py-1 rounded bg-[#244156] hover:bg-[#99EEFF] hover:text-black border border-[#99EEFF]/50 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.inspectionBay.reportExportJson}</span>
              <span className="sm:hidden">JSON</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="viewer-focus-ring min-h-[38px] sm:min-h-[36px] px-2.5 py-1 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black border border-[#F57E00] font-mono-telemetry text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.inspectionBay.reportPrintPdf}</span>
              <span className="sm:hidden">PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.inspectionBay.reportClose}
              className="viewer-focus-ring min-h-[38px] sm:min-h-[36px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-mono-telemetry text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.inspectionBay.reportClose}</span>
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* INTERACTIVE SCREEN VIEW (Strictly Zero-Scroll Across All Screens) */}
        {/* ================================================================ */}
        <div className="print:hidden flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Segmented Section Tabs */}
          <div
            role="tablist"
            aria-label={language === 'es' ? 'Secciones del reporte' : 'Report sections'}
            className="studio-landscape-tabs shrink-0 bg-[#12222d] border-b border-[#99EEFF]/20 px-3 sm:px-5 py-1.5 grid grid-cols-3 gap-1.5 font-mono-telemetry text-[10px] sm:text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[36px]'} px-2 py-1 rounded font-bold border truncate transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                  : 'bg-[#0e1b24]/80 text-slate-300 border-[#99EEFF]/20 hover:text-white'
              }`}
            >
              {language === 'es' ? 'Resumen y Captura' : 'Summary & Shot'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audit'}
              onClick={() => setActiveTab('audit')}
              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[36px]'} px-2 py-1 rounded font-bold border truncate transition-colors cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#F57E00] text-black border-[#F57E00]'
                  : 'bg-[#0e1b24]/80 text-slate-300 border-[#99EEFF]/20 hover:text-white'
              }`}
            >
              {language === 'es' ? 'Auditoría y glTF' : 'Audit & glTF'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'details'}
              onClick={() => setActiveTab('details')}
              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[28px] text-[9.5px]' : 'min-h-[36px]'} px-2 py-1 rounded font-bold border truncate transition-colors cursor-pointer ${
                activeTab === 'details'
                  ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                  : 'bg-[#0e1b24]/80 text-slate-300 border-[#99EEFF]/20 hover:text-white'
              }`}
            >
              {language === 'es'
                ? `Brief y Medidas (${report.measurements.length})`
                : `Brief & Bounds (${report.measurements.length})`}
            </button>
          </div>

          {/* Zero-Scroll Body Container */}
          <div className="studio-landscape-body flex-1 min-h-0 overflow-hidden p-3 sm:p-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col justify-between gap-2.5">
            {/* TAB 1: OVERVIEW & SNAPSHOT */}
            {activeTab === 'overview' && (
              <div
                className={`flex-1 min-h-0 grid ${
                  isShortLandscape ? 'grid-cols-2 gap-2' : 'grid-cols-1 min-[520px]:grid-cols-2 gap-3'
                } overflow-hidden`}
              >
                {/* Metadata Card */}
                <div
                  className={`rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 ${
                    isShortLandscape ? 'p-2 text-[10px]' : 'p-3 sm:p-4 text-[11px] sm:text-xs'
                  } flex flex-col justify-between font-mono-telemetry overflow-hidden`}
                >
                  <div className={isShortLandscape ? 'space-y-1' : 'space-y-1.5 sm:space-y-2'}>
                    {!isUltraShortLandscape && (
                      <div className={`flex items-center justify-between gap-2 ${isShortLandscape ? 'pb-1' : 'pb-1.5'} border-b border-[#99EEFF]/20`}>
                        <span className="text-[9.5px] sm:text-[10px] uppercase tracking-widest text-[#F57E00] font-bold">
                          IGUANANET // SGX AUDIT
                        </span>
                        <StatusChip
                          size="sm"
                          tone={getStatusTone(report.evaluation.globalVerdict)}
                          label={getStatusLabel(report.evaluation.globalVerdict)}
                        />
                      </div>
                    )}
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">{t.inspectionBay.reportAsset}:</span>
                      <span className="text-white font-bold text-right truncate">
                        {report.assetName || UNMEASURED}
                      </span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">{t.inspectionBay.reportDate}:</span>
                      <span className="text-slate-200 text-right truncate">
                        {formatDateLocal(report.generatedAtIso)}
                      </span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">{t.inspectionBay.reportProfile}:</span>
                      <span className="text-[#99EEFF] font-bold text-right truncate">
                        {language === 'es' ? report.profile.labelEs : report.profile.labelEn}
                      </span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">
                        {language === 'es' ? 'Unidades:' : 'Units:'}
                      </span>
                      <span className="text-slate-200 font-semibold text-right">{unitSystemLabel}</span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">
                        {language === 'es' ? 'Altura:' : 'Height:'}
                      </span>
                      <span className="text-[#99EEFF] font-bold text-right tabular-nums">{heightText}</span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">{t.inspectionBay.reportDimensions}:</span>
                      <span className="text-[#99EEFF] font-bold text-right tabular-nums">{dimensionsText}</span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400">
                        {language === 'es' ? 'Área huella / sup.:' : 'Footprint / surface:'}
                      </span>
                      <span className="text-[#99EEFF] font-bold text-right tabular-nums">
                        {footprintAreaText} / {surfaceAreaText}
                      </span>
                    </div>
                    {report.explodedContext?.active && (
                      <div className={`flex justify-between gap-2 border-b border-[#F57E00]/30 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                        <span className="text-[#F57E00]">
                          {language === 'es' ? 'Despiece:' : 'Exploded:'}
                        </span>
                        <span className="text-slate-100 font-bold text-right truncate">
                          {report.explodedContext.mode}
                          {report.explodedContext.axialAxis ? ` (${report.explodedContext.axialAxis.toUpperCase()})` : ''} · {report.explodedContext.percent}%
                          {report.explodedContext.focusedPieceName
                            ? ` · ${report.explodedContext.focusedPieceName}`
                            : ''}
                        </span>
                      </div>
                    )}
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400 shrink-0">
                        {language === 'es' ? 'vs. Persona:' : 'vs. Human:'}
                      </span>
                      <span className="text-slate-200 text-right leading-tight">
                        {language === 'es' ? comparison.humanTextEs : comparison.humanTextEn}
                      </span>
                    </div>
                    <div className={`flex justify-between gap-2 border-b border-[#99EEFF]/10 ${isShortLandscape ? 'pb-0.5' : 'pb-1'}`}>
                      <span className="text-slate-400 shrink-0">
                        {language === 'es' ? 'vs. Rascacielos:' : 'vs. Skyscraper:'}
                      </span>
                      <span className="text-slate-200 text-right leading-tight">
                        {language === 'es'
                          ? comparison.skyscraperTextEs
                          : comparison.skyscraperTextEn}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">{t.inspectionBay.reportAvgFps}:</span>
                      <span className="text-white font-bold text-right">{avgFpsText}</span>
                    </div>
                  </div>

                  <div className="studio-hide-short-landscape pt-2 border-t border-[#99EEFF]/15 text-[10px] text-slate-400 truncate">
                    {report.shareUrl}
                  </div>
                </div>

                {/* Viewport Snapshot */}
                <div
                  className={`rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 ${
                    isShortLandscape ? 'p-2 gap-1' : 'p-3 gap-2'
                  } flex flex-col min-h-0 overflow-hidden`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono-telemetry text-slate-300 shrink-0">
                    <span className="flex items-center gap-1.5 font-bold">
                      <Camera className="w-3.5 h-3.5 text-[#F57E00]" />
                      <span>{t.inspectionBay.reportSnapshot}</span>
                    </span>
                    <span className="text-[9.5px] sm:text-[10px] text-slate-400">WebGL PBR</span>
                  </div>
                  <div className="flex-1 min-h-0 rounded bg-[#0e1b24] border border-[#99EEFF]/20 flex items-center justify-center overflow-hidden p-1">
                    {report.screenshotDataUrl ? (
                      <img
                        src={report.screenshotDataUrl}
                        alt={report.assetName || 'Viewport capture'}
                        className="max-w-full max-h-full object-contain rounded"
                      />
                    ) : (
                      <span className="font-mono-telemetry text-sm text-slate-400">
                        {UNMEASURED}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: AUDIT TABLE + GLTF VALIDATOR */}
            {activeTab === 'audit' && (
              <div className={`flex-1 min-h-0 flex flex-col ${isShortLandscape ? 'gap-1.5' : 'gap-2.5'} overflow-hidden`}>
                {/* Compact sub-switcher on < 640px screens */}
                <div className="sm:hidden shrink-0 grid grid-cols-2 gap-1.5 font-mono-telemetry text-[10px] sm:text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAuditSubTab('table')}
                    className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px]'} rounded border font-bold cursor-pointer ${
                      auditSubTab === 'table'
                        ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                        : 'bg-[#162937] text-slate-300 border-[#99EEFF]/25'
                    }`}
                  >
                    {t.inspectionBay.reportAuditTable}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuditSubTab('validator')}
                    className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px]'} rounded border font-bold cursor-pointer ${
                      auditSubTab === 'validator'
                        ? 'bg-[#F57E00] text-black border-[#F57E00]'
                        : 'bg-[#162937] text-slate-300 border-[#99EEFF]/25'
                    }`}
                  >
                    glTF Validator ({validatorTotal})
                  </button>
                </div>

                <div className={`flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 ${isShortLandscape ? 'gap-2' : 'gap-3'} overflow-hidden`}>
                  {/* Compliance Table */}
                  <div
                    className={`${
                      auditSubTab === 'table' ? 'flex' : 'hidden sm:flex'
                    } sm:col-span-7 flex-col justify-between rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 ${
                      isShortLandscape ? 'p-2' : 'p-3 sm:p-4'
                    } overflow-hidden`}
                  >
                    <div className={`flex items-center justify-between gap-2 shrink-0 ${isShortLandscape ? 'pb-1' : 'pb-2'} border-b border-[#99EEFF]/15`}>
                      <h3 className={`font-heading font-bold ${isShortLandscape ? 'text-[10px]' : 'text-xs'} tracking-wider text-[#99EEFF] uppercase truncate`}>
                        {t.inspectionBay.reportAuditTable}
                      </h3>
                      <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-slate-400 shrink-0">
                        {report.profile.id}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 flex items-center overflow-hidden">
                      <table className={`w-full ${isShortLandscape ? 'text-[9.5px]' : 'text-[11px] sm:text-xs'} font-mono-telemetry border-collapse`}>
                        <thead>
                          <tr className="border-b border-[#99EEFF]/25 text-left text-[9px] sm:text-[10px] uppercase text-slate-400">
                            <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} pr-1.5`}>{t.inspectionBay.reportCriterion}</th>
                            <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} px-1.5 text-right`}>{t.inspectionBay.reportMeasured}</th>
                            <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} px-1.5 text-right hidden min-[420px]:table-cell`}>{t.inspectionBay.reportBudget}</th>
                            <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} pl-1.5 text-right`}>{t.inspectionBay.reportStatus}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditRows.map((row) => (
                            <tr key={row.label} className="border-b border-[#99EEFF]/10 last:border-b-0">
                              <td className={`${isShortLandscape ? 'py-0.5' : 'py-2'} pr-1.5 text-slate-200 font-semibold truncate max-w-[100px]`}>{row.label}</td>
                              <td className={`${isShortLandscape ? 'py-0.5' : 'py-2'} px-1.5 text-right text-white font-bold`}>
                                {row.measured}
                              </td>
                              <td className={`${isShortLandscape ? 'py-0.5' : 'py-2'} px-1.5 text-right text-slate-300 hidden min-[420px]:table-cell`}>
                                {row.budget}
                              </td>
                              <td className={`${isShortLandscape ? 'py-0.5' : 'py-2'} pl-1.5 text-right`}>
                                <StatusChip
                                  tone={getStatusTone(row.status)}
                                  label={getStatusLabel(row.status)}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Khronos glTF Validator Summary + Paginated Issue Viewer */}
                  <div
                    className={`${
                      auditSubTab === 'validator' ? 'flex' : 'hidden sm:flex'
                    } sm:col-span-5 flex-col justify-between rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 ${
                      isShortLandscape ? 'p-2 gap-1.5' : 'p-3 sm:p-4 gap-2.5'
                    } overflow-hidden`}
                  >
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileCheck2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#99EEFF] shrink-0" />
                        <h3 className={`font-heading font-bold ${isShortLandscape ? 'text-[10px]' : 'text-xs'} tracking-wider text-[#99EEFF] uppercase truncate`}>
                          {t.inspectionBay.reportValidatorSummary}
                        </h3>
                      </div>
                      <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-slate-400 shrink-0">
                        {report.validatorSummary.validatorVersion
                          ? `v${report.validatorSummary.validatorVersion}`
                          : report.validatorSummary.status === 'not_applicable'
                            ? 'N/A'
                            : UNMEASURED}
                      </span>
                    </div>

                    {/* Issue Counts Grid */}
                    <div
                      className={`grid ${
                        isShortLandscape ? 'grid-cols-4 gap-1 text-[9.5px]' : 'grid-cols-4 md:grid-cols-2 gap-1.5 text-[11px]'
                      } font-mono-telemetry shrink-0`}
                    >
                      <div className={`${isShortLandscape ? 'p-1' : 'p-2'} rounded bg-[#0e1b24]/75 border border-[#99EEFF]/15 flex justify-between items-center gap-1`}>
                        <span className="text-slate-400 truncate">{t.inspectionBay.validatorSeverityError}</span>
                        <span className="font-bold text-white">
                          {report.validatorSummary.numErrors ?? UNMEASURED}
                        </span>
                      </div>
                      <div className={`${isShortLandscape ? 'p-1' : 'p-2'} rounded bg-[#0e1b24]/75 border border-[#99EEFF]/15 flex justify-between items-center gap-1`}>
                        <span className="text-slate-400 truncate">{t.inspectionBay.validatorSeverityWarning}</span>
                        <span className="font-bold text-white">
                          {report.validatorSummary.numWarnings ?? UNMEASURED}
                        </span>
                      </div>
                      <div className={`${isShortLandscape ? 'p-1' : 'p-2'} rounded bg-[#0e1b24]/75 border border-[#99EEFF]/15 flex justify-between items-center gap-1`}>
                        <span className="text-slate-400 truncate">{t.inspectionBay.validatorSeverityInfo}</span>
                        <span className="font-bold text-white">
                          {report.validatorSummary.numInfos ?? UNMEASURED}
                        </span>
                      </div>
                      <div className={`${isShortLandscape ? 'p-1' : 'p-2'} rounded bg-[#0e1b24]/75 border border-[#99EEFF]/15 flex justify-between items-center gap-1`}>
                        <span className="text-slate-400 truncate">{t.inspectionBay.validatorSeverityHint}</span>
                        <span className="font-bold text-white">
                          {report.validatorSummary.numHints ?? UNMEASURED}
                        </span>
                      </div>
                    </div>

                    {/* Paginated Validator Message Card */}
                    <div className={`flex-1 min-h-0 rounded bg-[#0e1b24]/80 border border-[#99EEFF]/20 ${isShortLandscape ? 'p-1.5 gap-1' : 'p-2.5 gap-1.5'} flex flex-col justify-between overflow-hidden`}>
                      <div className="flex items-center justify-between gap-2 shrink-0">
                        <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-slate-400 uppercase font-bold">
                          {language === 'es' ? 'Mensajes glTF' : 'glTF Messages'} ({validatorTotal})
                        </span>
                        {validatorTotal > 1 && (
                          <div className="flex items-center gap-1 font-mono-telemetry text-[10px]">
                            <button
                              type="button"
                              onClick={() =>
                                setValidatorMsgIdx((prev) => (prev - 1 + validatorTotal) % validatorTotal)
                              }
                              aria-label={language === 'es' ? 'Mensaje anterior' : 'Previous message'}
                              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#162937] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-white font-bold px-1">
                              {safeMsgIdx + 1}/{validatorTotal}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setValidatorMsgIdx((prev) => (prev + 1) % validatorTotal)
                              }
                              aria-label={language === 'es' ? 'Siguiente mensaje' : 'Next message'}
                              className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#162937] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {currentValidatorMsg ? (
                        <div className={`space-y-0.5 sm:space-y-1 font-mono-telemetry ${isShortLandscape ? 'text-[9.5px]' : 'text-[10px]'} overflow-hidden`}>
                          <div className="flex items-center justify-between gap-2">
                            <StatusChip
                              tone={getSeverityChip(currentValidatorMsg.severity).tone}
                              label={getSeverityChip(currentValidatorMsg.severity).label}
                            />
                            <span className="font-bold text-slate-200 truncate">
                              {currentValidatorMsg.code}
                            </span>
                          </div>
                          <p className="text-slate-200 leading-snug line-clamp-2 sm:line-clamp-3">
                            {currentValidatorMsg.message}
                          </p>
                          {!isUltraShortLandscape &&
                            (currentValidatorMsg.pointer ||
                              typeof currentValidatorMsg.offset === 'number') && (
                              <p className="text-slate-400 truncate">
                                {currentValidatorMsg.pointer ?? `offset:${currentValidatorMsg.offset}`}
                              </p>
                            )}
                        </div>
                      ) : (
                        <p className={`${isShortLandscape ? 'text-[10px]' : 'text-xs'} font-mono-telemetry text-emerald-300 my-auto`}>
                          {report.validatorSummary.status === 'ready'
                            ? t.inspectionBay.validatorNoMessages
                            : report.validatorSummary.status === 'not_applicable'
                              ? t.inspectionBay.validatorNotApplicable
                              : t.inspectionBay.validatorPending}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CLIENT BRIEF + SPATIAL MEASUREMENTS */}
            {activeTab === 'details' && (
              <div className={`flex-1 min-h-0 flex flex-col ${isShortLandscape ? 'gap-1.5' : 'gap-2.5'} overflow-hidden`}>
                {report.briefContext && (
                  <div className="sm:hidden shrink-0 grid grid-cols-2 gap-1.5 font-mono-telemetry text-[10px] sm:text-[11px]">
                    <button
                      type="button"
                      onClick={() => setDetailsSubTab('brief')}
                      className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px]'} rounded border font-bold cursor-pointer ${
                        detailsSubTab === 'brief'
                          ? 'bg-[#F57E00] text-black border-[#F57E00]'
                          : 'bg-[#162937] text-slate-300 border-[#99EEFF]/25'
                      }`}
                    >
                      {t.inspectionBay.briefBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailsSubTab('measurements')}
                      className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[26px] text-[9.5px]' : 'min-h-[34px]'} rounded border font-bold cursor-pointer ${
                        detailsSubTab === 'measurements'
                          ? 'bg-[#99EEFF] text-black border-[#99EEFF]'
                          : 'bg-[#162937] text-slate-300 border-[#99EEFF]/25'
                      }`}
                    >
                      {t.inspectionBay.reportMeasurements} ({report.measurements.length})
                    </button>
                  </div>
                )}

                <div className={`flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 ${isShortLandscape ? 'gap-2' : 'gap-3'} overflow-hidden`}>
                  {/* Client Brief Section */}
                  <div
                    className={`${
                      report.briefContext
                        ? detailsSubTab === 'brief'
                          ? 'flex'
                          : 'hidden sm:flex'
                        : 'hidden sm:flex'
                    } sm:col-span-6 flex-col justify-between rounded-lg bg-[#162937]/80 border ${
                      report.briefContext ? 'border-[#F57E00]/35' : 'border-[#99EEFF]/20'
                    } ${isShortLandscape ? 'p-2 gap-1' : 'p-3 sm:p-4 gap-2'} overflow-hidden`}
                  >
                    {report.briefContext ? (
                      <>
                        <div className={`flex items-start justify-between gap-2 ${isShortLandscape ? 'pb-1' : 'pb-2'} border-b border-[#99EEFF]/15 shrink-0`}>
                          <div className="min-w-0">
                            {!isUltraShortLandscape && (
                              <p className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#F57E00] font-bold truncate">
                                {language === 'es'
                                  ? report.briefContext.brief.fictionalTagEs
                                  : report.briefContext.brief.fictionalTagEn}
                              </p>
                            )}
                            <h3 className={`font-heading font-bold ${isShortLandscape ? 'text-[10.5px]' : 'text-xs'} text-white truncate`}>
                              {language === 'es'
                                ? report.briefContext.brief.titleEs
                                : report.briefContext.brief.titleEn}{' '}
                              ({report.briefContext.summary.preset.shortTag})
                            </h3>
                          </div>
                          <StatusChip
                            tone={
                              report.briefContext.summary.verdict === 'compliant'
                                ? report.briefContext.summary.hasWarnings
                                  ? 'warn'
                                  : 'pass'
                                : report.briefContext.summary.verdict === 'non_compliant'
                                  ? 'fail'
                                  : 'neutral'
                            }
                            label={
                              report.briefContext.summary.verdict === 'compliant'
                                ? report.briefContext.summary.hasWarnings
                                  ? t.inspectionBay.briefVerdictWithWarnings
                                  : t.inspectionBay.briefVerdictCompliant
                                : report.briefContext.summary.verdict === 'non_compliant'
                                  ? t.inspectionBay.briefVerdictNonCompliant
                                  : t.inspectionBay.briefVerdictPending
                            }
                          />
                        </div>

                        {!isUltraShortLandscape && (
                          <p className={`${isShortLandscape ? 'text-[9.5px] line-clamp-1' : 'text-[11px] line-clamp-2'} text-slate-200 leading-snug shrink-0`}>
                            {language === 'es'
                              ? report.briefContext.summary.preset.summaryEs
                              : report.briefContext.summary.preset.summaryEn}
                          </p>
                        )}

                        <div className={`flex-1 min-h-0 rounded bg-[#0e1b24]/80 border border-[#99EEFF]/15 ${isShortLandscape ? 'p-1.5 gap-1' : 'p-2.5 gap-1.5'} flex flex-col justify-between overflow-hidden`}>
                          <div className="flex items-center justify-between gap-2 shrink-0">
                            <span className="text-[9.5px] sm:text-[10px] font-mono-telemetry text-[#99EEFF] font-bold">
                              {t.inspectionBay.briefArtistFixTitle} ({briefDiags.length})
                            </span>
                            {briefDiags.length > 1 && (
                              <div className="flex items-center gap-1 font-mono-telemetry text-[10px]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBriefDiagIdx(
                                      (prev) => (prev - 1 + briefDiags.length) % briefDiags.length
                                    )
                                  }
                                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#162937] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-white font-bold px-1">
                                  {safeBriefDiagIdx + 1}/{briefDiags.length}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBriefDiagIdx((prev) => (prev + 1) % briefDiags.length)
                                  }
                                  className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#162937] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {currentBriefDiag ? (
                            <div className={`space-y-0.5 sm:space-y-1 ${isShortLandscape ? 'text-[9.5px]' : 'text-[11px]'} overflow-hidden`}>
                              <p className="font-semibold text-white line-clamp-1 sm:line-clamp-2">
                                {language === 'es'
                                  ? currentBriefDiag.causeEs
                                  : currentBriefDiag.causeEn}
                              </p>
                              <p className="text-slate-300 line-clamp-2 sm:line-clamp-3">
                                {language === 'es'
                                  ? currentBriefDiag.artistFixEs
                                  : currentBriefDiag.artistFixEn}
                              </p>
                            </div>
                          ) : (
                            <p className={`${isShortLandscape ? 'text-[10px]' : 'text-xs'} text-emerald-300 my-auto`}>
                              {t.inspectionBay.briefNoIssuesMsg}
                            </p>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className={`my-auto text-center ${isShortLandscape ? 'space-y-1 p-1.5' : 'space-y-2 p-3'}`}>
                        <Briefcase className="w-5 h-5 sm:w-6 sm:h-6 text-[#99EEFF]/60 mx-auto" />
                        <p className="text-[11px] sm:text-xs font-heading font-bold text-slate-200">
                          {t.inspectionBay.briefBtn}
                        </p>
                        <p className="text-[10px] sm:text-[11px] font-mono-telemetry text-slate-400">
                          {language === 'es'
                            ? 'Reporte generado desde el inspector Khronos estándar.'
                            : 'Report generated from standard Khronos 3D Commerce inspector.'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Spatial Measurements (Paginated Zero-Scroll) */}
                  <div
                    className={`${
                      !report.briefContext || detailsSubTab === 'measurements'
                        ? 'flex'
                        : 'hidden sm:flex'
                    } sm:col-span-6 flex-col justify-between rounded-lg bg-[#162937]/80 border border-[#99EEFF]/25 ${
                      isShortLandscape ? 'p-2 gap-1' : 'p-3 sm:p-4 gap-2'
                    } overflow-hidden`}
                  >
                    <div className={`flex items-center justify-between gap-2 ${isShortLandscape ? 'pb-1' : 'pb-2'} border-b border-[#99EEFF]/15 shrink-0`}>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Ruler className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F57E00] shrink-0" />
                        <h3 className={`font-heading font-bold ${isShortLandscape ? 'text-[10px]' : 'text-xs'} tracking-wider text-[#99EEFF] uppercase truncate`}>
                          {t.inspectionBay.reportMeasurements} ({report.measurements.length})
                        </h3>
                      </div>

                      {totalMeasurePages > 1 && (
                        <div className="flex items-center gap-1 font-mono-telemetry text-[10px] shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setMeasurePage((p) => (p - 1 + totalMeasurePages) % totalMeasurePages)
                            }
                            aria-label={language === 'es' ? 'Página anterior' : 'Previous page'}
                            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-white font-bold px-1">
                            {safeMeasurePage + 1}/{totalMeasurePages}
                          </span>
                          <button
                            type="button"
                            onClick={() => setMeasurePage((p) => (p + 1) % totalMeasurePages)}
                            aria-label={language === 'es' ? 'Siguiente página' : 'Next page'}
                            className={`viewer-focus-ring ${isShortLandscape ? 'min-h-[24px] min-w-[24px]' : 'min-h-[28px] min-w-[28px]'} rounded bg-[#0e1b24] border border-[#99EEFF]/35 flex items-center justify-center text-[#99EEFF] cursor-pointer`}
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {pagedMeasurements.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center gap-1 text-slate-400">
                        <Ruler className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500" />
                        <span className="font-mono-telemetry text-[10px] sm:text-xs">
                          {language === 'es'
                            ? 'Sin cotas registradas en el visor 3D.'
                            : 'No 3D spatial measurements recorded.'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0 flex flex-col justify-start overflow-hidden">
                        <table className={`w-full ${isShortLandscape ? 'text-[9.5px]' : 'text-[11px]'} font-mono-telemetry border-collapse`}>
                          <thead>
                            <tr className="border-b border-[#99EEFF]/20 text-left text-[9px] sm:text-[10px] uppercase text-slate-400">
                              <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} pr-1.5`}>#</th>
                              <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} px-1.5`}>{t.inspectionBay.reportSegment}</th>
                              <th className={`${isShortLandscape ? 'py-0.5' : 'py-1.5'} pl-1.5 text-right`}>{t.inspectionBay.reportDistance}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pagedMeasurements.map((m, idx) => (
                              <tr key={m.id} className="border-b border-[#99EEFF]/10 last:border-b-0">
                                <td className={`${isShortLandscape ? 'py-1' : 'py-2'} pr-1.5 text-slate-400`}>
                                  {safeMeasurePage * MEASURES_PER_PAGE + idx + 1}
                                </td>
                                <td className={`${isShortLandscape ? 'py-1' : 'py-2'} px-1.5 text-slate-300 truncate max-w-[160px]`}>
                                  ({m.pointA.x.toFixed(2)}, {m.pointA.y.toFixed(2)},{' '}
                                  {m.pointA.z.toFixed(2)}) → ({m.pointB.x.toFixed(2)},{' '}
                                  {m.pointB.y.toFixed(2)}, {m.pointB.z.toFixed(2)})
                                </td>
                                <td className={`${isShortLandscape ? 'py-1' : 'py-2'} pl-1.5 text-right text-[#99EEFF] font-bold whitespace-nowrap tabular-nums`}>
                                  {formatDistanceLabel(m.distanceMeters, report.unitSystem)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================ */}
        {/* FULL PRINTABLE A4 DOCUMENT (Only visible when @media print runs)  */}
        {/* ================================================================ */}
        <div className="hidden print:block p-6 space-y-5">
          {/* Header & Global Verdict */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-300">
            <div>
              <p className="text-[10px] font-mono-telemetry uppercase tracking-widest text-[#F57E00] font-bold">
                IGUANANET // SGX AUDIT SYSTEM
              </p>
              <h2 className="audit-print-strong text-xl font-heading font-bold mt-0.5">
                {t.inspectionBay.reportTitle}
              </h2>
              <p className="audit-print-muted text-xs font-mono-telemetry mt-0.5">
                {t.inspectionBay.reportSubtitle}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="audit-print-muted text-[10px] font-mono-telemetry uppercase">
                {t.inspectionBay.reportGlobalVerdict}
              </span>
              <StatusChip
                size="sm"
                className="audit-print-chip text-xs px-2.5 py-1"
                tone={getStatusTone(report.evaluation.globalVerdict)}
                label={getStatusLabel(report.evaluation.globalVerdict)}
              />
            </div>
          </div>

          {/* Metadata + Screenshot Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="audit-print-card rounded-lg border p-4 space-y-2 font-mono-telemetry text-xs">
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">{t.inspectionBay.reportAsset}:</span>
                <span className="audit-print-strong font-bold text-right">
                  {report.assetName || UNMEASURED}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">{t.inspectionBay.reportDate}:</span>
                <span className="audit-print-strong text-right">
                  {formatDateLocal(report.generatedAtIso)}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">{t.inspectionBay.reportProfile}:</span>
                <span className="audit-print-strong font-bold text-right">
                  {language === 'es' ? report.profile.labelEs : report.profile.labelEn} (
                  {report.profile.id})
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">
                  {language === 'es' ? 'Sistema de unidades:' : 'Unit system:'}
                </span>
                <span className="audit-print-strong font-bold text-right">{unitSystemLabel}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">
                  {language === 'es' ? 'Altura:' : 'Height:'}
                </span>
                <span className="audit-print-strong font-bold text-right tabular-nums">{heightText}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">{t.inspectionBay.reportDimensions}:</span>
                <span className="audit-print-strong font-bold text-right tabular-nums">{dimensionsText}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">
                  {language === 'es' ? 'Área de huella:' : 'Footprint area:'}
                </span>
                <span className="audit-print-strong font-bold text-right tabular-nums">{footprintAreaText}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">
                  {language === 'es' ? 'Área superficial total:' : 'Total surface area:'}
                </span>
                <span className="audit-print-strong font-bold text-right tabular-nums">{surfaceAreaText}</span>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-200 pb-1">
                <span className="audit-print-muted">{t.inspectionBay.reportAvgFps}:</span>
                <span className="audit-print-strong font-bold text-right">{avgFpsText}</span>
              </div>
              <div className="pt-0.5 space-y-1">
                <span className="audit-print-muted text-[10px] block">
                  {t.inspectionBay.reportShareUrl}:
                </span>
                <p className="audit-print-muted text-[10px] break-all">{report.shareUrl}</p>
              </div>
            </div>

            <div className="audit-print-card rounded-lg border p-3 flex flex-col gap-2">
              <span className="audit-print-strong text-[11px] font-mono-telemetry font-bold">
                {t.inspectionBay.reportSnapshot}
              </span>
              {report.screenshotDataUrl ? (
                <img
                  src={report.screenshotDataUrl}
                  alt={report.assetName || 'Viewport capture'}
                  className="w-full h-44 object-contain rounded border border-slate-200"
                />
              ) : (
                <div className="w-full h-44 rounded border border-dashed border-slate-300 flex items-center justify-center font-mono-telemetry text-sm">
                  {UNMEASURED}
                </div>
              )}
            </div>
          </div>

          {/* Compliance Table */}
          <div className="audit-print-card rounded-lg border p-4 space-y-3">
            <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider uppercase">
              {t.inspectionBay.reportAuditTable}
            </h3>
            <table className="w-full text-xs font-mono-telemetry border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-[10px] uppercase">
                  <th className="py-2 pr-3 audit-print-muted">{t.inspectionBay.reportCriterion}</th>
                  <th className="py-2 px-3 text-right audit-print-muted">
                    {t.inspectionBay.reportMeasured}
                  </th>
                  <th className="py-2 px-3 text-right audit-print-muted">
                    {t.inspectionBay.reportBudget}
                  </th>
                  <th className="py-2 pl-3 text-right audit-print-muted">
                    {t.inspectionBay.reportStatus}
                  </th>
                </tr>
              </thead>
              <tbody>
                {auditRows.map((row) => (
                  <tr key={row.label} className="border-b border-slate-200 last:border-b-0">
                    <td className="py-2 pr-3 audit-print-strong font-semibold">{row.label}</td>
                    <td className="py-2 px-3 text-right audit-print-strong">{row.measured}</td>
                    <td className="py-2 px-3 text-right audit-print-muted">{row.budget}</td>
                    <td className="py-2 pl-3 text-right">
                      <StatusChip
                        className="audit-print-chip"
                        tone={getStatusTone(row.status)}
                        label={getStatusLabel(row.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Khronos glTF Validator Summary */}
          <div className="audit-print-card rounded-lg border p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider uppercase">
                {t.inspectionBay.reportValidatorSummary}
              </h3>
              <span className="audit-print-muted text-[10px] font-mono-telemetry">
                {report.validatorSummary.validatorVersion
                  ? `gltf-validator v${report.validatorSummary.validatorVersion}`
                  : UNMEASURED}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 font-mono-telemetry text-xs">
              <div className="p-2 rounded border border-slate-200 flex justify-between">
                <span className="audit-print-muted">{t.inspectionBay.validatorSeverityError}</span>
                <span className="audit-print-strong font-bold">
                  {report.validatorSummary.numErrors ?? UNMEASURED}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 flex justify-between">
                <span className="audit-print-muted">{t.inspectionBay.validatorSeverityWarning}</span>
                <span className="audit-print-strong font-bold">
                  {report.validatorSummary.numWarnings ?? UNMEASURED}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 flex justify-between">
                <span className="audit-print-muted">{t.inspectionBay.validatorSeverityInfo}</span>
                <span className="audit-print-strong font-bold">
                  {report.validatorSummary.numInfos ?? UNMEASURED}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 flex justify-between">
                <span className="audit-print-muted">{t.inspectionBay.validatorSeverityHint}</span>
                <span className="audit-print-strong font-bold">
                  {report.validatorSummary.numHints ?? UNMEASURED}
                </span>
              </div>
            </div>
            {report.validatorMessages.length > 0 && (
              <div className="space-y-1.5">
                {report.validatorMessages.map((msg, idx) => (
                  <div key={`${msg.code}-${idx}`} className="p-2 rounded border border-slate-200 text-[10px] font-mono-telemetry">
                    <div className="flex justify-between">
                      <span className="audit-print-strong font-bold">
                        {getSeverityChip(msg.severity).label} · {msg.code}
                      </span>
                    </div>
                    <p className="audit-print-strong">{msg.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {report.briefContext && (
            <div className="audit-print-card rounded-lg border p-4 space-y-2.5">
              <h3 className="audit-print-strong font-heading font-bold text-xs uppercase">
                {t.inspectionBay.briefReportSectionTitle}:{' '}
                {language === 'es'
                  ? report.briefContext.brief.titleEs
                  : report.briefContext.brief.titleEn}{' '}
                ({report.briefContext.summary.preset.shortTag})
              </h3>
              {report.briefContext.summary.diagnostics.map((item) => (
                <div key={item.criterion} className="p-2 rounded border border-slate-200 text-xs">
                  <p className="audit-print-strong font-semibold">
                    {language === 'es' ? item.causeEs : item.causeEn}
                  </p>
                  <p className="audit-print-muted text-[11px]">
                    {language === 'es' ? item.artistFixEs : item.artistFixEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="audit-print-card rounded-lg border p-4 space-y-3">
            <h3 className="audit-print-strong font-heading font-bold text-xs uppercase">
              {language === 'es'
                ? 'Mediciones y Comparación'
                : 'Measurements & Comparison'}
            </h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs font-mono-telemetry border-b border-slate-200 pb-2">
              <div className="flex justify-between gap-2">
                <span className="audit-print-muted">
                  {language === 'es' ? 'vs. Persona:' : 'vs. Human:'}
                </span>
                <span className="audit-print-strong text-right">
                  {language === 'es' ? comparison.humanTextEs : comparison.humanTextEn}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="audit-print-muted">
                  {language === 'es' ? 'vs. Rascacielos:' : 'vs. Skyscraper:'}
                </span>
                <span className="audit-print-strong text-right">
                  {language === 'es' ? comparison.skyscraperTextEs : comparison.skyscraperTextEn}
                </span>
              </div>
              <div className="flex justify-between gap-2 col-span-2">
                <span className="audit-print-muted">
                  {language === 'es'
                    ? 'Referencias visuales activas en captura:'
                    : 'Active visual references in capture:'}
                </span>
                <span className="audit-print-strong text-right">{activeRefsText}</span>
              </div>
              {report.explodedContext?.active && (
                <div className="flex justify-between gap-2 col-span-2">
                  <span className="audit-print-muted">
                    {language === 'es' ? 'Vista explosionada:' : 'Exploded view:'}
                  </span>
                  <span className="audit-print-strong text-right">
                    {report.explodedContext.mode}
                    {report.explodedContext.axialAxis ? ` (${report.explodedContext.axialAxis.toUpperCase()})` : ''} · {report.explodedContext.percent}%
                    {report.explodedContext.focusedPieceName
                      ? ` · ${language === 'es' ? 'Enfocada' : 'Focused'}: ${report.explodedContext.focusedPieceName}${
                          report.explodedContext.focusedSeparationMeters !== null
                            ? ` (${formatDistanceLabel(report.explodedContext.focusedSeparationMeters, report.unitSystem)})`
                            : ''
                        }`
                      : ''}
                  </span>
                </div>
              )}
            </div>
            {report.measurements.length === 0 ? (
              <p className="audit-print-muted font-mono-telemetry text-xs">{UNMEASURED}</p>
            ) : (
              <table className="w-full text-xs font-mono-telemetry border-collapse">
                <tbody>
                  {report.measurements.map((m, idx) => (
                    <tr key={m.id} className="border-b border-slate-200 last:border-b-0">
                      <td className="py-1.5 pr-2 audit-print-muted">{idx + 1}</td>
                      <td className="py-1.5 px-2 audit-print-muted">
                        ({m.pointA.x.toFixed(2)}, {m.pointA.y.toFixed(2)}, {m.pointA.z.toFixed(2)}) → (
                        {m.pointB.x.toFixed(2)}, {m.pointB.y.toFixed(2)}, {m.pointB.z.toFixed(2)})
                      </td>
                      <td className="py-1.5 pl-2 text-right audit-print-strong font-bold tabular-nums">
                        {formatDistanceLabel(m.distanceMeters, report.unitSystem)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
