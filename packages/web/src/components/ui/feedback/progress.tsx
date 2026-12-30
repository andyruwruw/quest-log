// Packages
import React from 'react';
import * as RadixProgress from '@radix-ui/react-progress';

/**
 * Color tone for the Progress fill.
 */
export type ProgressTone = 'brand' | 'success' | 'warning' | 'error';

/**
 * Size scale for the Progress component.
 */
export type ProgressSize = 'sm' | 'md';

/**
 * Fill direction for the Progress component.
 */
export type ProgressOrientation = 'horizontal' | 'vertical';

/**
 * Props for the Progress component.
 */
export interface ProgressProps {
  /**
   * Completed amount, from 0 to `max`.
   */
  value: number;

  /**
   * The value that means complete. Defaults to 100.
   */
  max?: number;

  /**
   * Visible label above the bar; also the accessible name.
   */
  label?: string;

  /**
   * Shows the percentage beside the label.
   */
  showValue?: boolean;

  /**
   * Fill tone. Defaults to 'brand'.
   */
  tone?: ProgressTone;

  /**
   * Track thickness. Defaults to 'md'.
   */
  size?: ProgressSize;

  /**
   * Fill direction. 'vertical' fills upward and stretches to its container's
   * height. Defaults to 'horizontal'.
   */
  orientation?: ProgressOrientation;

  /**
   * Optional extra class names.
   */
  className?: string;
}

/**
 * Fill color per tone.
 */
const TONE_CLASSES: Record<ProgressTone, string> = {
  brand: 'bg-brand',
  success: 'bg-status-success-dot',
  warning: 'bg-status-warning-dot',
  error: 'bg-status-error-dot',
};

/**
 * Tube thickness per orientation and size.
 */
const SIZE_CLASSES: Record<ProgressOrientation, Record<ProgressSize, string>> = {
  horizontal: {
    sm: 'h-2 w-full',
    md: 'h-3 w-full',
  },
  vertical: {
    sm: 'min-h-16 w-3 flex-1',
    md: 'min-h-16 w-5 flex-1',
  },
};

/**
 * fader Progress (Radix wrapper): a molded fill sitting inside a
 * light-outlined tube with a hairline of air around it, instead of a flat bar
 * clipped by its track. Can stand upright as a level meter. Determinate only:
 * for "loading, duration unknown" use a Skeleton, per the no-spinners rule.
 *
 * @param {ProgressProps} props - Component props.
 * @returns {React.JSX.Element} The rendered progress bar.
 */
function Progress({
  value,
  max = 100,
  label,
  showValue = false,
  tone = 'brand',
  size = 'md',
  orientation = 'horizontal',
  className = '',
}: ProgressProps): React.JSX.Element {
  const clamped = Math.min(Math.max(value, 0), max);
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  const vertical = orientation === 'vertical';

  const tube = (
    <RadixProgress.Root
      value={clamped}
      max={max}
      {...(label && { 'aria-label': label })}
      className={`flex rounded-full border border-[color:var(--arw-fader-edge)] bg-[color:var(--arw-fader-inset)] p-px ${vertical ? 'items-end' : ''} ${SIZE_CLASSES[orientation][size]}`}>
      <RadixProgress.Indicator
        className={`rounded-full bg-[image:var(--arw-fader-mold)] duration-300 ease-out ${vertical ? 'w-full transition-[height]' : 'h-full transition-[width]'} ${TONE_CLASSES[tone]}`}
        style={vertical ? { height: `${pct}%` } : { width: `${pct}%` }} />
    </RadixProgress.Root>
  );

  if (vertical) {
    return (
      <div className={`inline-flex h-full flex-col items-center gap-1.5 text-xs ${className}`.trim()}>
        {showValue && <span className='font-mono tabular-nums text-foreground'>{pct}%</span>}
        {tube}
        {label && <span className='font-medium text-foreground-muted'>{label}</span>}
      </div>
    );
  }

  return (
    <div className={`flex min-w-[6rem] flex-col gap-1.5 ${className}`.trim()}>
      {(label || showValue) && (
        <div className='flex items-center justify-between gap-2 text-xs'>
          {label && <span className='font-medium text-foreground-muted'>{label}</span>}
          {showValue && <span className='font-mono tabular-nums text-foreground'>{pct}%</span>}
        </div>
      )}
      {tube}
    </div>
  );
}

export default Progress;
