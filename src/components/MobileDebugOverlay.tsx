/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Collapsible mobile debug overlay activated exclusively by ?debug=1.
 * Lazy-loaded only when debug mode is active; starts collapsed at bottom-right.
 */

import React, { useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp, Copy, Check, RotateCcw } from 'lucide-react';
import {
  DebugTelemetryState,
  formatDebugReportText,
  getDebugTelemetryState,
  readHardwareCapabilities,
  subscribeDebugTelemetry,
  triggerResetMinFps
} from '../debug/debugTelemetry';

export const MobileDebugOverlay: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<DebugTelemetryState>(() => getDebugTelemetryState());
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setTelemetry(getDebugTelemetryState());
    return subscribeDebugTelemetry(() => {
      setTelemetry(getDebugTelemetryState());
    });
  }, []);

  const hw = readHardwareCapabilities();
  const m = telemetry.main;
  const v = telemetry.voidCanvas;
  const systemDpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : null;

  const handleCopyReport = async () => {
    const text = formatDebugReportText(telemetry);
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isExpanded) {
    return (
      <div className="fixed bottom-3 right-3 z-50 pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)]">
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          aria-expanded={false}
          aria-label="Abrir panel de depuración"
          className="min-h-[44px] px-3 py-2 rounded-lg bg-[#091218]/92 backdrop-blur-md border border-[#99EEFF]/50 hover:border-[#F57E00] text-[#99EEFF] font-mono-telemetry text-[11px] font-bold shadow-[0_0_20px_rgba(9,18,24,0.85)] flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Activity className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
          <span>
            DBG · {m?.avgFps ?? '—'} FPS
            {m?.minFps != null ? ` (min ${m.minFps})` : ''}
          </span>
          {(m?.isContextLost || v?.isContextLost) && (
            <span className="px-1 py-0.5 rounded bg-red-500/25 text-red-300 border border-red-500/50 text-[9px]">
              LOST
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Debug Telemetry (?debug=1)"
      className="fixed bottom-3 right-3 z-50 pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)] w-[min(92vw,340px)] max-h-[75vh] flex flex-col rounded-lg bg-[#091218]/95 backdrop-blur-md border border-[#99EEFF]/45 shadow-[0_0_28px_rgba(9,18,24,0.92)] font-mono-telemetry text-[11px] text-slate-200 overflow-hidden"
    >
      {/* Compact Header */}
      <div className="px-3 py-2 bg-[#162937]/90 border-b border-[#99EEFF]/25 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Activity className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
          <span className="font-bold text-[#99EEFF] truncate">DEBUG ?debug=1</span>
        </div>
        <button
          type="button"
          onClick={() => setIsExpanded(false)}
          aria-expanded={true}
          aria-label="Colapsar panel de depuración"
          className="min-h-[36px] min-w-[36px] px-2 py-1 rounded bg-[#244156] hover:bg-[#2d516b] text-slate-200 border border-[#99EEFF]/30 flex items-center justify-center gap-1 text-[10px] cursor-pointer"
        >
          <span>OCULTAR</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Telemetry Body */}
      <div className="p-3 space-y-2.5 overflow-y-auto overscroll-contain">
        {/* FPS & Frame Time */}
        <div className="p-2 rounded bg-[#0e1b24]/90 border border-[#99EEFF]/20 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">FPS (prom / mín 10s):</span>
            <span className="font-bold text-white">
              <span className="text-[#99EEFF]">{m?.avgFps ?? '—'}</span>
              {' / '}
              <span className="text-[#F57E00]">{m?.minFps ?? '—'}</span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Frame time:</span>
            <span className="text-slate-100 font-bold">
              {m?.frameTimeMs != null ? `${m.frameTimeMs.toFixed(1)} ms` : '—'}
            </span>
          </div>
        </div>

        {/* Pixel Ratio & Canvas Size */}
        <div className="p-2 rounded bg-[#0e1b24]/90 border border-[#99EEFF]/20 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">DPR / aplicado:</span>
            <span className="text-[#99EEFF] font-bold">
              {m?.devicePixelRatio ?? systemDpr ?? 'n/d'} / {m?.appliedPixelRatio ?? '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Canvas (px):</span>
            <span className="text-slate-100 font-bold">
              {m ? `${m.canvasWidthPx} × ${m.canvasHeightPx}` : '—'}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2">
            <span className="text-slate-400 shrink-0">Calidad:</span>
            <span className="text-right text-[10px] text-emerald-300 leading-tight">
              {m ? `${m.qualityProfile} (${m.auditProfileId})` : '—'}
            </span>
          </div>
        </div>

        {/* renderer.info */}
        <div className="p-2 rounded bg-[#0e1b24]/90 border border-[#99EEFF]/20 space-y-1">
          <div className="text-[10px] text-[#F57E00] font-bold">renderer.info (Visor)</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Calls:</span>
              <span className="text-white font-bold">{m ? m.renderCalls : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Tris:</span>
              <span className="text-white font-bold">
                {m ? m.renderTriangles.toLocaleString() : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Geoms:</span>
              <span className="text-[#99EEFF] font-bold">{m ? m.memoryGeometries : '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Textures:</span>
              <span className="text-[#99EEFF] font-bold">{m ? m.memoryTextures : '—'}</span>
            </div>
          </div>
        </div>

        {/* WebGL Context Lost / Restored (Main + Void) */}
        <div className="p-2 rounded bg-[#0e1b24]/90 border border-[#99EEFF]/20 space-y-1 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">WebGL Visor:</span>
            <span className={m?.isContextLost ? 'text-red-400 font-bold' : 'text-emerald-300 font-bold'}>
              {m ? (m.isContextLost ? 'LOST' : 'OK') : '—'} · L:{m?.contextLostCount ?? 0} / R:
              {m?.contextRestoredCount ?? 0}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">WebGL Void:</span>
            <span
              className={
                v?.isDisabledByProfile
                  ? 'text-slate-400 font-bold'
                  : v?.isContextLost
                    ? 'text-red-400 font-bold'
                    : 'text-emerald-300 font-bold'
              }
            >
              {v?.isDisabledByProfile
                ? 'CSS GRADIENT (BAJO)'
                : v
                  ? v.isContextLost
                    ? 'LOST'
                    : 'OK'
                  : '—'}{' '}
              · L:{v?.contextLostCount ?? 0} / R:{v?.contextRestoredCount ?? 0}
            </span>
          </div>
          {v && !v.isDisabledByProfile && (
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Void canvas:</span>
              <span className="text-slate-300">
                {v.canvasWidthPx}×{v.canvasHeightPx} px · PR {v.appliedPixelRatio}
              </span>
            </div>
          )}
        </div>

        {/* Hardware / Navigator */}
        <div className="p-2 rounded bg-[#0e1b24]/90 border border-[#99EEFF]/20 space-y-1 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">deviceMemory:</span>
            <span className="text-slate-100 font-bold">{hw.deviceMemoryLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">hardwareConcurrency:</span>
            <span className="text-slate-100 font-bold">{hw.hardwareConcurrencyLabel}</span>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="p-2.5 bg-[#162937]/90 border-t border-[#99EEFF]/25 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={triggerResetMinFps}
          className="min-h-[44px] px-2.5 py-2 rounded bg-[#244156] hover:bg-[#2d516b] border border-[#99EEFF]/35 text-[#99EEFF] font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
          title="Reiniciar mínimo de FPS reciente"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>REINICIAR MÍN.</span>
        </button>

        <button
          type="button"
          onClick={handleCopyReport}
          className="flex-1 min-h-[44px] px-3 py-2 rounded bg-[#F57E00] hover:bg-[#ff9424] text-black font-bold text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>COPIADO</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>COPIAR REPORTE</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};

export default MobileDebugOverlay;
