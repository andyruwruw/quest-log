// Packages
import React from 'react';

// Local Imports
import { Glyphs } from '../../helpers/glyphs';
import { PaintStyle } from '../../helpers/paint';
import { useChartHover } from '../../hooks/use-chart-hover';
import HoverTip from '../hover-tip';

// Types
import type { Paint } from '../../helpers/paint';

/**
 * Props for the Sparkline component.
 */
export interface SparklineProps {
  /**
   * Series, oldest first.
   */
  values: number[];

  /**
   * Color. Defaults to `accent`.
   */
  color?: Paint;

  /**
   * Tip text for the hovered value. No tip when omitted.
   */
  tip?: (value: number, index: number) => string;

  /**
   * Color of the hovered value. Defaults to `plain`.
   */
  hoverColor?: Paint;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * An inline `▁▂▃▅▇` sparkline, one cell per value. Hovering a value shows
 * `tip`.
 *
 * @param {SparklineProps} props - Component props.
 * @returns {React.JSX.Element} The rendered sparkline.
 */
function Sparkline({
  values,
  color = 'accent',
  tip,
  hoverColor = 'plain',
  testId,
}: SparklineProps): React.JSX.Element {
  const hover = useChartHover((cell: number): number | undefined => (cell >= 0 && cell < values.length ? Math.floor(cell) : undefined));
  const chars = [...Glyphs.spark(values)];
  const at = hover.index ?? chars.length;

  return (
    <span
      className='ql-solid relative whitespace-pre'
      data-testid={testId}
      onPointerLeave={hover.onPointerLeave}
      onPointerMove={hover.onPointerMove}>
      <span {...PaintStyle.props(color)}>{chars.slice(0, at).join('')}</span>
      <span {...PaintStyle.props(hoverColor)}>{chars.slice(at, at + 1).join('')}</span>
      <span {...PaintStyle.props(color)}>{chars.slice(at + 1).join('')}</span>
      {tip && hover.index !== undefined && (
        <HoverTip
          cell={hover.cell}
          cells={hover.cells}
          text={tip(values[hover.index] ?? 0, hover.index)} />
      )}
    </span>
  );
}

export default Sparkline;
