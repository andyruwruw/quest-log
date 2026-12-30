// Packages
import React from 'react';
import * as RadixToggleGroup from '@radix-ui/react-toggle-group';
import type { LucideIcon } from 'lucide-react';

/**
 * One segment in a SegmentedControl.
 */
export interface Segment {
  /**
   * Segment value.
   */
  value: string;

  /**
   * Visible label. Omit for an icon-only segment (then `icon` + `ariaLabel`).
   */
  label?: string;

  /**
   * Optional leading icon.
   */
  icon?: LucideIcon;

  /**
   * Accessible name, required for icon-only segments.
   */
  ariaLabel?: string;

  /**
   * Disables just this segment.
   */
  disabled?: boolean;

  /**
   * A count after the label, like how many rows the view holds: smaller and
   * dimmer, on the label's baseline. Pass it on every segment or none.
   */
  count?: number;
}

/**
 * Size scale for the SegmentedControl component.
 */
export type SegmentedControlSize = 'sm' | 'md' | 'lg';

/**
 * Props for the SegmentedControl component.
 */
export interface SegmentedControlProps {
  /**
   * The segments, in order.
   */
  segments: Segment[];

  /**
   * Currently selected value.
   */
  value: string;

  /**
   * Called with the newly selected value (never with an empty value: a
   * segmented control always has exactly one selection).
   */
  onChange: (value: string) => void;

  /**
   * Size scale, matching Button's sm/md heights. Defaults to 'md'.
   */
  size?: SegmentedControlSize;

  /**
   * Stretches segments to fill the container width.
   */
  block?: boolean;

  /**
   * Accessible name for the control.
   */
  label?: string;

  /**
   * Optional extra class names.
   */
  className?: string;
}

/**
 * Icon size in px, per control size.
 */
const ICON_SIZES: Record<SegmentedControlSize, number> = {
  sm: 12,
  md: 14,
  lg: 16,
};

/**
 * Tailwind classes per size for the track and each segment.
 */
const SIZE_CLASSES: Record<SegmentedControlSize, { track: string; item: string }> = {
  sm: {
    track: 'h-6 p-0.5',
    item: 'gap-1 px-2 text-[11px]',
  },
  md: {
    track: 'h-[1.875rem] p-0.5',
    item: 'gap-1.5 px-2.5 text-xs',
  },
  lg: {
    track: 'h-9 p-0.5',
    item: 'gap-1.5 px-3 text-sm',
  },
};

/**
 * fader SegmentedControl: exclusive choice among 2 to 4 short options, drawn
 * as a light-outlined frame whose selected segment is a raised key (Radix ToggleGroup, type single). Arrow keys move focus between segments.
 * For view/mode switches that swap content in place, prefer Tabs.
 *
 * @param {SegmentedControlProps} props - Component props.
 * @returns {React.JSX.Element} The rendered control.
 */
function SegmentedControl({
  segments,
  value,
  onChange,
  size = 'md',
  block = false,
  label,
  className = '',
}: SegmentedControlProps): React.JSX.Element {
  const sizes = SIZE_CLASSES[size];
  return (
    <RadixToggleGroup.Root
      type='single'
      value={value}
      onValueChange={(v: string): void => {
        if (v) {
          onChange(v);
        }
      }}
      className={`${block ? 'flex w-full' : 'inline-flex'} items-stretch rounded-md border border-[color:var(--arw-fader-edge)] bg-[color:var(--arw-fader-inset)] ${sizes.track} ${className}`.trim()}
      {...(label && { 'aria-label': label })}>
      {segments.map((seg: Segment): React.JSX.Element => {
        const Icon = seg.icon;
        return (
          <RadixToggleGroup.Item
            key={seg.value}
            value={seg.value}
            disabled={seg.disabled}
            aria-label={seg.ariaLabel ?? seg.label}
            className={`inline-flex items-center justify-center rounded-sm font-medium text-foreground-muted cursor-pointer transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 data-[state=on]:bg-[image:var(--arw-fader-panel)] data-[state=on]:text-foreground data-[state=on]:shadow-[shadow:var(--arw-fader-panel-shadow)] data-[state=on]:ring-1 data-[state=on]:ring-[color:var(--arw-fader-edge)] ${block ? 'flex-1' : ''} ${sizes.item}`}>
            {Icon && <Icon size={ICON_SIZES[size]} />}
            {seg.count === undefined ? seg.label : (
              <span className='inline-flex items-baseline gap-1.5'>
                {seg.label}
                <span className='text-[0.9em] font-normal tabular-nums text-foreground-subtle'>
                  {seg.count}
                </span>
              </span>
            )}
          </RadixToggleGroup.Item>
        );
      })}
    </RadixToggleGroup.Root>
  );
}

export default SegmentedControl;
