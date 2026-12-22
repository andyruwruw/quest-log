// Packages
import React from 'react';

// Local Imports
import { Charts } from '../../helpers/charts';
import { useChartHover } from '../../hooks/use-chart-hover';
import HoverTip from '../hover-tip';
import TextCanvas from '../text-canvas';

// Types
import type { ColumnOptions } from '../../helpers/charts';
import type { Paint } from '../../helpers/paint';

/**
 * Props for the BarChart component.
 */
export interface BarChartProps extends Partial<ColumnOptions> {
  /**
   * Values, left to right.
   */
  values: number[];

  /**
   * Plot height in lines. Defaults to 8.
   */
  height?: number;

  /**
   * Tip text for the hovered bar, such as its date and value. No tip when
   * omitted.
   */
  tip?: (value: number, index: number) => string;

  /**
   * Color of the hovered bar. Defaults to `plain`.
   */
  hoverColor?: Paint;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * Vertical bars with eighth-block tops, a y-axis, and optional x labels.
 * Colors: `color` (one color or per bar by value and index), `axisColor`,
 * `labelColor`, `hoverColor`. Hovering a bar shows `tip`.
 *
 * @param {BarChartProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function BarChart({
  values,
  height = 8,
  format = String,
  tip,
  hoverColor = 'plain',
  testId,
  ...opts
}: BarChartProps): React.JSX.Element {
  const options: ColumnOptions = { format, ...opts };
  const hover = useChartHover((cell: number): number | undefined => Charts.columnAt(values, height, options, cell));

  return (
    <div
      className='relative w-fit'
      onPointerLeave={hover.onPointerLeave}
      onPointerMove={hover.onPointerMove}>
      <TextCanvas
        solid
        lines={Charts.columns(values, height, { ...options, color: Charts.highlight(options.color, hover.index, hoverColor) })}
        testId={testId} />
      {tip && hover.index !== undefined && (
        <HoverTip
          cell={hover.cell}
          cells={hover.cells}
          text={tip(values[hover.index] ?? 0, hover.index)} />
      )}
    </div>
  );
}

export default BarChart;
