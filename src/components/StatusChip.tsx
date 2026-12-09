/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Reusable tactical StatusChip for Khronos audit & gltf-validator severity levels
 */

import React from 'react';

export type StatusChipTone = 'pass' | 'warn' | 'fail' | 'info' | 'neutral';

interface StatusChipProps {
  label: string;
  tone: StatusChipTone;
  size?: 'xs' | 'sm';
  className?: string;
}

const TONE_CLASSES: Record<StatusChipTone, string> = {
  pass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  warn: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  fail: 'bg-red-500/25 text-red-300 border-red-500/60',
  info: 'bg-[#99EEFF]/15 text-[#99EEFF] border-[#99EEFF]/45',
  neutral: 'bg-slate-700/45 text-slate-300 border-slate-500/45'
};

export const StatusChip: React.FC<StatusChipProps> = ({
  label,
  tone,
  size = 'xs',
  className = ''
}) => {
  const sizeClass =
    size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-1.5 py-0.2 text-[9px]';

  return (
    <span
      className={`inline-flex items-center justify-center rounded border font-mono-telemetry font-bold tracking-wider whitespace-nowrap shrink-0 ${sizeClass} ${TONE_CLASSES[tone]} ${className}`}
    >
      {label}
    </span>
  );
};
