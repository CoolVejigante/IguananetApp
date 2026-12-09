/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Exportable 3D Technical Audit Report (JSON + @media print PDF + Shareable URL)
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FileDown,
  Printer,
  Link2,
  Check,
  X,
  FileText,
  Camera,
  Ruler,
  FileCheck2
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
import { StatusChip, StatusChipTone } from './StatusChip';

export interface AuditReportBriefContext {
  brief: ClientBriefScenario;
  summary: BriefEvaluationSummary;
}

export interface AuditReportData {
  assetName: string | null;
  modelId: string;
  isUploadedFile: boolean;
  generatedAtIso: string;
  profile: AuditBudgetProfile<string>;
  dimensionsMeters: { x: number; y: number; z: number } | null;
  averageFps: number | null;
  evaluation: AuditEvaluation<string>;
  validatorSummary: GltfValidationSummary;
  validatorMessages: GltfValidationMessage[];
  measurements: MeasurementRecord[];
  screenshotDataUrl: string | null;
  shareUrl: string;
  briefContext?: AuditReportBriefContext | null;
}

interface AuditReportModalProps {
  report: AuditReportData;
  onClose: () => void;
}

const UNMEASURED = '—';

export const AuditReportModal: React.FC<AuditReportModalProps> = ({ report, onClose }) => {
  const { t, language } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);
  const [clipboardError, setClipboardError] = useState(false);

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
        timeStyle: 'medium'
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
      measurementsMeters: report.measurements.map((m) => ({
        id: m.id,
        distanceMeters: m.distanceMeters,
        pointA: m.pointA,
        pointB: m.pointB,
        createdAt: m.createdAt
      })),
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
          ? `${(c.fileSizeBytes.value / BYTES_PER_MB).toFixed(2)} MB (${c.fileSizeBytes.value.toLocaleString()} B)`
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
        c.maxTextureResolution.value !== null
          ? `${c.maxTextureResolution.value} px`
          : UNMEASURED,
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

  const dimensionsText = report.dimensionsMeters
    ? `${report.dimensionsMeters.x.toFixed(2)} × ${report.dimensionsMeters.y.toFixed(2)} × ${report.dimensionsMeters.z.toFixed(2)} m`
    : UNMEASURED;

  const avgFpsText = report.averageFps !== null ? `${report.averageFps} FPS` : UNMEASURED;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-report-modal-title"
      className="audit-print-portal fixed inset-0 z-50 bg-[#091218]/90 backdrop-blur-md overflow-y-auto p-3 sm:p-6 flex justify-center items-start"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="audit-print-sheet w-full max-w-4xl bg-[#0e1b24] border border-[#99EEFF]/35 rounded-xl shadow-2xl overflow-hidden text-slate-100 my-2">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print bg-[#162937] border-b border-[#99EEFF]/25 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#F57E00]" />
            <span className="font-heading font-bold text-xs sm:text-sm text-white tracking-wider">
              {t.inspectionBay.reportTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>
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
              className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded bg-[#244156] hover:bg-[#99EEFF] hover:text-black border border-[#99EEFF]/50 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{t.inspectionBay.reportExportJson}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black border border-[#F57E00] font-mono-telemetry text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t.inspectionBay.reportPrintPdf}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="viewer-focus-ring min-h-[44px] sm:min-h-0 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-mono-telemetry text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title={t.inspectionBay.reportClose}
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.inspectionBay.reportClose}</span>
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Header & Global Verdict */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#99EEFF]/20">
            <div>
              <p className="text-[10px] font-mono-telemetry uppercase tracking-widest text-[#F57E00] font-bold">
                IGUANANET // SGX AUDIT SYSTEM
              </p>
              <h2
                id="audit-report-modal-title"
                className="audit-print-strong text-lg sm:text-xl font-heading font-bold text-white mt-0.5"
              >
                {t.inspectionBay.reportTitle}
              </h2>
              <p className="audit-print-muted text-xs text-slate-400 font-mono-telemetry mt-0.5">
                {t.inspectionBay.reportSubtitle}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="audit-print-muted text-[10px] font-mono-telemetry uppercase text-slate-400">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 p-4 space-y-2.5 font-mono-telemetry text-xs">
              <div className="flex justify-between gap-3 border-b border-[#99EEFF]/10 pb-1.5">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.reportAsset}:</span>
                <span className="audit-print-strong text-white font-bold text-right">
                  {report.assetName || UNMEASURED}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#99EEFF]/10 pb-1.5">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.reportDate}:</span>
                <span className="audit-print-strong text-slate-200 text-right">
                  {formatDateLocal(report.generatedAtIso)}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#99EEFF]/10 pb-1.5">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.reportProfile}:</span>
                <span className="audit-print-strong text-[#99EEFF] font-bold text-right">
                  {language === 'es' ? report.profile.labelEs : report.profile.labelEn} ({report.profile.id})
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#99EEFF]/10 pb-1.5">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.reportDimensions}:</span>
                <span className="audit-print-strong text-[#99EEFF] font-bold text-right">
                  {dimensionsText}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-b border-[#99EEFF]/10 pb-1.5">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.reportAvgFps}:</span>
                <span className="audit-print-strong text-white font-bold text-right">
                  {avgFpsText}
                </span>
              </div>
              <div className="pt-0.5 space-y-1">
                <span className="audit-print-muted text-[10px] text-slate-400 block">
                  {t.inspectionBay.reportShareUrl}:
                </span>
                <p className="audit-print-muted text-[10px] text-[#99EEFF]/90 break-all">
                  {report.shareUrl}
                </p>
              </div>
            </div>

            {/* Viewport Snapshot */}
            <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 p-3 flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-telemetry text-slate-300">
                <Camera className="w-3.5 h-3.5 text-[#F57E00]" />
                <span className="audit-print-strong font-bold">{t.inspectionBay.reportSnapshot}</span>
              </div>
              {report.screenshotDataUrl ? (
                <img
                  src={report.screenshotDataUrl}
                  alt={report.assetName || 'Viewport capture'}
                  className="w-full h-48 object-contain rounded bg-[#162937] border border-[#99EEFF]/20"
                />
              ) : (
                <div className="w-full h-48 rounded border border-dashed border-[#99EEFF]/25 flex items-center justify-center font-mono-telemetry text-sm text-slate-400">
                  {UNMEASURED}
                </div>
              )}
            </div>
          </div>

          {/* Compliance Table */}
          <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 p-4 space-y-3">
            <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider text-[#99EEFF] uppercase">
              {t.inspectionBay.reportAuditTable}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono-telemetry border-collapse">
                <thead>
                  <tr className="border-b border-[#99EEFF]/25 text-left text-[10px] uppercase text-slate-400">
                    <th className="py-2 pr-3 audit-print-muted">{t.inspectionBay.reportCriterion}</th>
                    <th className="py-2 px-3 text-right audit-print-muted">{t.inspectionBay.reportMeasured}</th>
                    <th className="py-2 px-3 text-right audit-print-muted">{t.inspectionBay.reportBudget}</th>
                    <th className="py-2 pl-3 text-right audit-print-muted">{t.inspectionBay.reportStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {auditRows.map((row) => (
                    <tr key={row.label} className="border-b border-[#99EEFF]/10 last:border-b-0">
                      <td className="py-2 pr-3 audit-print-strong text-slate-200 font-semibold">
                        {row.label}
                      </td>
                      <td className="py-2 px-3 text-right audit-print-strong text-white">
                        {row.measured}
                      </td>
                      <td className="py-2 px-3 text-right audit-print-muted text-slate-300">
                        {row.budget}
                      </td>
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
          </div>

          {/* Khronos glTF Validator Summary */}
          <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#99EEFF]" />
                <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider text-[#99EEFF] uppercase">
                  {t.inspectionBay.reportValidatorSummary}
                </h3>
              </div>
              <span className="audit-print-muted text-[10px] font-mono-telemetry text-slate-400">
                {report.validatorSummary.validatorVersion
                  ? `gltf-validator v${report.validatorSummary.validatorVersion}`
                  : report.validatorSummary.status === 'not_applicable'
                    ? t.inspectionBay.validatorNotApplicable
                    : UNMEASURED}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-telemetry text-xs">
              <div className="p-2.5 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 flex justify-between items-center">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.validatorSeverityError}</span>
                <span className="audit-print-strong font-bold text-white">
                  {report.validatorSummary.numErrors !== null
                    ? report.validatorSummary.numErrors
                    : UNMEASURED}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 flex justify-between items-center">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.validatorSeverityWarning}</span>
                <span className="audit-print-strong font-bold text-white">
                  {report.validatorSummary.numWarnings !== null
                    ? report.validatorSummary.numWarnings
                    : UNMEASURED}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 flex justify-between items-center">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.validatorSeverityInfo}</span>
                <span className="audit-print-strong font-bold text-white">
                  {report.validatorSummary.numInfos !== null
                    ? report.validatorSummary.numInfos
                    : UNMEASURED}
                </span>
              </div>
              <div className="p-2.5 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 flex justify-between items-center">
                <span className="audit-print-muted text-slate-400">{t.inspectionBay.validatorSeverityHint}</span>
                <span className="audit-print-strong font-bold text-white">
                  {report.validatorSummary.numHints !== null
                    ? report.validatorSummary.numHints
                    : UNMEASURED}
                </span>
              </div>
            </div>

            {report.validatorMessages.length > 0 && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto print:max-h-none">
                {report.validatorMessages.map((msg, idx) => {
                  const sev = getSeverityChip(msg.severity);
                  return (
                    <div
                      key={`${msg.code}-${idx}`}
                      className="p-2 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 font-mono-telemetry text-[10px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusChip className="audit-print-chip" tone={sev.tone} label={sev.label} />
                        <span className="audit-print-strong font-bold text-slate-200">{msg.code}</span>
                      </div>
                      <p className="audit-print-strong text-slate-200">{msg.message}</p>
                      {(msg.pointer || typeof msg.offset === 'number') && (
                        <p className="audit-print-muted text-slate-400">
                          {msg.pointer ?? `offset:${msg.offset}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Client Brief Simulation Assessment (when opened from Brief Mode) */}
          {report.briefContext && (
            <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#F57E00]/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#99EEFF]/15">
                <div>
                  <p className="audit-print-muted text-[10px] font-mono-telemetry text-[#F57E00] font-bold">
                    {language === 'es'
                      ? report.briefContext.brief.fictionalTagEs
                      : report.briefContext.brief.fictionalTagEn}
                  </p>
                  <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider text-white uppercase mt-0.5">
                    {t.inspectionBay.briefReportSectionTitle}:{' '}
                    {language === 'es'
                      ? report.briefContext.brief.titleEs
                      : report.briefContext.brief.titleEn}{' '}
                    ({report.briefContext.summary.preset.shortTag})
                  </h3>
                </div>
                <StatusChip
                  className="audit-print-chip"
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

              <p className="audit-print-muted text-[11px] text-slate-300 leading-relaxed">
                {t.inspectionBay.briefFictionalNotice} ·{' '}
                {report.briefContext.summary.preset.targetFormats}
              </p>

              <p className="audit-print-strong text-xs text-slate-200 leading-relaxed">
                {language === 'es'
                  ? report.briefContext.summary.preset.summaryEs
                  : report.briefContext.summary.preset.summaryEn}
              </p>

              {report.briefContext.summary.topologyChecks.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono-telemetry">
                  {report.briefContext.summary.topologyChecks.map((check) => (
                    <div
                      key={check.id}
                      className="p-2 rounded bg-[#0e1b24]/70 border border-[#99EEFF]/15 flex items-center justify-between gap-2"
                    >
                      <span className="audit-print-muted text-slate-400">
                        {language === 'es' ? check.labelEs : check.labelEn}
                      </span>
                      <span className="audit-print-strong font-bold text-slate-100">
                        {language === 'es' ? check.valueEs : check.valueEn}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {report.briefContext.summary.diagnostics.length > 0 ? (
                <div className="space-y-2 pt-1">
                  {report.briefContext.summary.diagnostics.map((item) => (
                    <div
                      key={item.criterion}
                      className="p-2.5 rounded bg-[#0e1b24]/75 border border-[#99EEFF]/15 space-y-1 text-xs"
                    >
                      <p className="audit-print-strong font-semibold text-slate-100">
                        {language === 'es' ? item.causeEs : item.causeEn}
                      </p>
                      <p className="audit-print-muted text-slate-300 text-[11px]">
                        <span className="font-bold text-[#99EEFF]">
                          {t.inspectionBay.briefArtistFixTitle}:
                        </span>{' '}
                        {language === 'es' ? item.artistFixEs : item.artistFixEn}
                      </p>
                    </div>
                  ))}
                </div>
              ) : report.briefContext.summary.verdict === 'compliant' ? (
                <p className="audit-print-strong text-xs text-emerald-300">
                  {t.inspectionBay.briefNoIssuesMsg}
                </p>
              ) : (
                <p className="audit-print-muted text-xs text-slate-300">
                  {t.inspectionBay.briefPendingMsg}
                </p>
              )}
            </div>
          )}

          {/* Spatial Measurements (MEDIR) */}
          <div className="audit-print-card rounded-lg bg-[#162937]/75 border border-[#99EEFF]/20 p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#F57E00]" />
              <h3 className="audit-print-strong font-heading font-bold text-xs tracking-wider text-[#99EEFF] uppercase">
                {t.inspectionBay.reportMeasurements}
              </h3>
            </div>
            {report.measurements.length === 0 ? (
              <p className="audit-print-muted font-mono-telemetry text-xs text-slate-400">
                {UNMEASURED}
              </p>
            ) : (
              <table className="w-full text-xs font-mono-telemetry border-collapse">
                <thead>
                  <tr className="border-b border-[#99EEFF]/20 text-left text-[10px] uppercase text-slate-400">
                    <th className="py-1.5 pr-2 audit-print-muted">#</th>
                    <th className="py-1.5 px-2 audit-print-muted">{t.inspectionBay.reportSegment}</th>
                    <th className="py-1.5 pl-2 text-right audit-print-muted">{t.inspectionBay.reportDistance}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.measurements.map((m, idx) => (
                    <tr key={m.id} className="border-b border-[#99EEFF]/10 last:border-b-0">
                      <td className="py-1.5 pr-2 audit-print-muted text-slate-400">{idx + 1}</td>
                      <td className="py-1.5 px-2 audit-print-muted text-slate-300">
                        ({m.pointA.x.toFixed(2)}, {m.pointA.y.toFixed(2)}, {m.pointA.z.toFixed(2)}) → (
                        {m.pointB.x.toFixed(2)}, {m.pointB.y.toFixed(2)}, {m.pointB.z.toFixed(2)})
                      </td>
                      <td className="py-1.5 pl-2 text-right audit-print-strong text-[#99EEFF] font-bold">
                        {m.distanceMeters < 1
                          ? `${m.distanceMeters.toFixed(3)} m`
                          : `${m.distanceMeters.toFixed(2)} m`}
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
