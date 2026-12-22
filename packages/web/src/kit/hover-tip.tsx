// Packages
import React from 'react';

/**
 * Props for the HoverTip component.
 */
interface HoverTipProps {
  /**
   * Tip text.
   */
  text: string;

  /**
   * Cell column to center on.
   */
  cell: number;

  /**
   * Width of the parent in cells; the tip stays inside it.
   */
  cells: number;
}

/**
 * A one-line tip on the line above its positioned parent, centered on a
 * cell and kept inside the parent.
 *
 * @param {HoverTipProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tip.
 */
function HoverTip({
  text,
  cell,
  cells,
}: HoverTipProps): React.JSX.Element {
  const padded = ` ${text} `;
  const left = Math.max(0, Math.min(cell - Math.floor(padded.length / 2), cells - padded.length));
  return (
    <span
      className='pointer-events-none absolute z-10 h-cell whitespace-pre bg-muted text-foreground'
      data-testid='hover-tip'
      style={{
        left: `calc(var(--ql-cell-width) * ${left})`,
        top: 'calc(var(--ql-cell-height) * -1)',
      }}>
      {padded}
    </span>
  );
}

export default HoverTip;
