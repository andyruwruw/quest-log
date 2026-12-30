// Packages
import React from 'react';

/**
 * Props for the ChartTip component.
 */
interface ChartTipProps {
  /**
   * Horizontal position in the chart, 0 to 100.
   */
  x: number;

  /**
   * Amount.
   */
  value: string;

  /**
   * When or where the amount applies.
   */
  detail: string;
}

/**
 * Aligns the tip so it stays inside the chart near either edge.
 *
 * @param {number} x - Horizontal position, 0 to 100.
 * @returns {string} CSS translate amount.
 */
const shift = (x: number): string => {
  if (x > 80) {
    return '-100%';
  }
  return x < 20 ? '0' : '-50%';
};

/**
 * The amount under the pointer, floating above the chart.
 *
 * @param {ChartTipProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tip.
 */
function ChartTip({
  x,
  value,
  detail,
}: ChartTipProps): React.JSX.Element {
  return (
    <div
      className='pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md border border-[color:var(--arw-fader-bevel)] bg-surface px-sm py-xxsm text-sm text-foreground-muted shadow-overlay'
      data-testid='chart-tip'
      style={{
        left: `${x}%`,
        transform: `translateX(${shift(x)})`,
      }}>
      <b className='text-foreground'>
        {value}
      </b>
      {` ${detail}`}
    </div>
  );
}

export default ChartTip;
