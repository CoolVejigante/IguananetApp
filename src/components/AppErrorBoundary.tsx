/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * AppErrorBoundary: Class ErrorBoundary without external dependencies +
 * functional retro-industrial fallback UI receiving ES/EN copy via props.
 */

import React from 'react';
import { AlertTriangle, RotateCcw, Terminal } from 'lucide-react';
import type { Language } from '../context/LanguageContext';

export interface AppErrorBoundaryTexts {
  badge: string;
  title: string;
  description: string;
  detailLabel: string;
  unknownError: string;
  resetButton: string;
  hint: string;
}

export const getAppErrorBoundaryTexts = (language: Language): AppErrorBoundaryTexts => {
  if (language === 'en') {
    return {
      badge: '// SYSTEM RECOVERY PROTOCOL',
      title: '3D STATION FAULT INTERCEPTED',
      description:
        'An unexpected runtime error occurred inside the 3D studio or WebGL viewport. Active GPU resources were released to prevent a freeze.',
      detailLabel: 'DIAGNOSTIC DETAIL',
      unknownError: 'Unexpected execution error',
      resetButton: 'Restart station',
      hint: 'Remounts the 3D station cleanly without reloading the full page.'
    };
  }

  return {
    badge: '// PROTOCOLO DE RECUPERACIÓN',
    title: 'FALLO INTERCEPTADO EN LA ESTACIÓN 3D',
    description:
      'Ocurrió un error inesperado en el estudio 3D o el visor WebGL. Los recursos activos se liberaron de forma segura para evitar bloqueos.',
    detailLabel: 'DETALLE DIAGNÓSTICO',
    unknownError: 'Error inesperado de ejecución',
    resetButton: 'Reiniciar estación',
    hint: 'Remonta el visor y la estación 3D sin recargar toda la página.'
  };
};

interface AppErrorBoundaryFallbackProps {
  texts: AppErrorBoundaryTexts;
  errorMessage: string | null;
  onReset: () => void;
}

export const AppErrorBoundaryFallback: React.FC<AppErrorBoundaryFallbackProps> = ({
  texts,
  errorMessage,
  onReset
}) => {
  return (
    <div
      role="alert"
      className="relative min-h-dvh-fallback w-full bg-[#091218] text-slate-100 flex items-center justify-center p-3 sm:p-6 overflow-hidden select-none"
    >
      <div className="fixed inset-0 pointer-events-none industrial-grid opacity-30" aria-hidden="true" />
      <div
        className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_35%,rgba(9,18,24,0.94)_90%)]"
        aria-hidden="true"
      />

      <div className="studio-gate-card relative z-10 w-full max-w-xl max-h-[calc(100dvh-1.5rem)] overflow-hidden bg-[#162937]/95 backdrop-blur-xl border-2 border-[#F57E00]/70 clip-chamfer-45 shadow-[0_0_50px_rgba(245,126,0,0.2)] p-4 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#99EEFF]/20">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-4 h-4 text-[#F57E00] shrink-0" />
            <span className="font-mono-telemetry text-[10px] sm:text-xs text-[#F57E00] tracking-widest uppercase truncate">
              {texts.badge}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded bg-[#0e1b24] border border-[#99EEFF]/30 font-mono-telemetry text-[10px] text-[#99EEFF] shrink-0">
            IGUANANET
          </span>
        </div>

        <div className="space-y-2.5 min-w-0">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#F57E00]/15 border border-[#F57E00]/50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#F57E00]" />
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading font-black text-base sm:text-xl text-white tracking-wide leading-tight">
                {texts.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-sans leading-snug">
                {texts.description}
              </p>
            </div>
          </div>

          <div className="bg-[#0e1b24]/90 border border-[#99EEFF]/25 rounded p-2.5 sm:p-3 space-y-1">
            <span className="block font-mono-telemetry text-[10px] text-[#99EEFF] uppercase tracking-wider">
              {texts.detailLabel}
            </span>
            <p className="font-mono-telemetry text-[11px] sm:text-xs text-red-300 break-words line-clamp-3">
              {errorMessage?.trim() ? errorMessage : texts.unknownError}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
          <span className="font-mono-telemetry text-[10px] text-slate-400 leading-tight">
            {texts.hint}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="viewer-focus-ring min-h-[42px] px-4 py-2 bg-[#F57E00] hover:bg-[#ff9424] text-black font-heading font-black text-xs sm:text-sm tracking-wider clip-chamfer-45 inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{texts.resetButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  texts: AppErrorBoundaryTexts;
  onReset?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  resetKey: number;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      resetKey: 0
    };
  }

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[IguanaNet AppErrorBoundary]', error, errorInfo.componentStack);
  }

  private handleReset = (): void => {
    this.props.onReset?.();
    this.setState((prev) => ({
      hasError: false,
      error: null,
      resetKey: prev.resetKey + 1
    }));
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <AppErrorBoundaryFallback
          texts={this.props.texts}
          errorMessage={this.state.error?.message ?? null}
          onReset={this.handleReset}
        />
      );
    }

    return <React.Fragment key={this.state.resetKey}>{this.props.children}</React.Fragment>;
  }
}
