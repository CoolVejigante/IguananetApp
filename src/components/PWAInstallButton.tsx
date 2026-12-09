/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * PWAInstallButton: In-app home-screen install trigger for Chromium and guided Share sheet for iOS Safari.
 */

import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';
import { soundEngine } from '../services/sound-effects';

interface PWAInstallButtonProps {
  variant?: 'hud' | 'menu';
  onActionStart?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'hud',
  onActionStart
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide || typeof window === 'undefined') return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const triggerClass =
    variant === 'menu'
      ? 'viewer-focus-ring w-full min-h-[44px] px-3 py-2 rounded bg-[#244156]/90 hover:bg-[#2e526d] border border-[#99EEFF]/45 text-[#99EEFF] font-mono-telemetry text-xs font-bold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer'
      : 'viewer-focus-ring min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded bg-[#162937]/90 hover:bg-[#244156] border border-[#99EEFF]/40 text-[#99EEFF] font-mono-telemetry text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playClickSound();
          onActionStart?.();
          void install();
        }}
        title={t.hud.installTooltip}
        aria-label={t.hud.installTooltip}
        className={triggerClass}
      >
        <Download className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
        <span className={variant === 'hud' ? 'hidden xl:inline' : ''}>{t.hud.installBtn}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClickSound();
          setShowIOSGuide(true);
        }}
        title={t.hud.installTooltip}
        aria-label={t.hud.installTooltip}
        className={triggerClass}
      >
        <Share className="w-3.5 h-3.5 text-[#F57E00] shrink-0" />
        <span className={variant === 'hud' ? 'hidden sm:inline' : ''}>{t.hud.installIosBtn}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.hud.installIosTitle}
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 pointer-events-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-[#0e1b24] border border-[#99EEFF]/50 p-5 shadow-2xl space-y-3 text-slate-100"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#99EEFF]/20 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Share className="w-4 h-4 text-[#F57E00] shrink-0" />
                <h3 className="font-heading font-bold text-sm text-white truncate">
                  {t.hud.installIosTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t.hud.installIosClose}
                className="viewer-focus-ring min-h-[44px] min-w-[44px] rounded-lg bg-[#244156] text-[#99EEFF] border border-[#99EEFF]/35 flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2 text-xs font-mono-telemetry text-slate-200 list-decimal list-inside leading-relaxed">
              <li>{t.hud.installIosStep1}</li>
              <li>{t.hud.installIosStep2}</li>
            </ol>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClickSound();
                setShowIOSGuide(false);
              }}
              className="viewer-focus-ring w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#F57E00] hover:bg-[#ff9424] text-black font-heading font-bold text-xs transition-colors duration-150 cursor-pointer"
            >
              {t.hud.installIosClose}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
