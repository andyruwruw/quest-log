// Packages
import React from 'react';

// Local Imports
import Badge from '../ui/primitives/badge';

// Types
import type { Tone } from '../../helpers/format';
import type { BadgeVariant } from '../ui/primitives/badge';

/**
 * Props for the ToneBadge component.
 */
interface ToneBadgeProps {
  /**
   * What the badge says.
   */
  label: string;

  /**
   * Color.
   */
  tone: Tone;

  /**
   * Optional leading icon.
   */
  icon?: React.ReactNode;
}

/**
 * Badge variant per tone.
 */
const VARIANTS: Record<Tone, BadgeVariant> = {
  muted: 'default',
  accent: 'running',
  ok: 'success',
  warn: 'pending',
  error: 'error',
};

/**
 * A status word on a tinted chip, at body size so it reads from a distance.
 *
 * @param {ToneBadgeProps} props - Component props.
 * @returns {React.JSX.Element} The rendered badge.
 */
function ToneBadge({
  label,
  tone,
  icon,
}: ToneBadgeProps): React.JSX.Element {
  return (
    <Badge
      className='max-w-full !gap-xsm !text-base'
      icon={icon}
      variant={VARIANTS[tone]}>
      <span
        className='truncate'
        title={label}>
        {label}
      </span>
    </Badge>
  );
}

export default ToneBadge;
