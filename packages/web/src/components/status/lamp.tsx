// Packages
import React from 'react';

// Types
import type { Tone } from '../../helpers/format';

/**
 * Props for the Lamp component.
 */
interface LampProps {
  /**
   * Color.
   */
  tone: Tone;
}

/**
 * Fill class per tone.
 */
const FILLS: Record<Tone, string> = {
  muted: 'bg-status-default-dot',
  accent: 'bg-status-running-dot',
  ok: 'bg-status-success-dot',
  warn: 'bg-status-pending-dot',
  error: 'bg-status-error-dot',
};

/**
 * A round indicator light. Decorative: always pair it with a status word.
 *
 * @param {LampProps} props - Component props.
 * @returns {React.JSX.Element} The rendered lamp.
 */
function Lamp({ tone }: LampProps): React.JSX.Element {
  return (
    <span
      aria-hidden='true'
      className={`h-5 w-5 shrink-0 rounded-full bg-[image:var(--arw-fader-mold)] shadow-[shadow:var(--arw-fader-well-shadow)] ${FILLS[tone]}`} />
  );
}

export default Lamp;
