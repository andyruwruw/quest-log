// Packages
import React from 'react';

// Local Imports
import { Charts } from '../../helpers/charts';
import FitCanvas from '../fit-canvas';

// Types
import type { LineOptions } from '../../helpers/charts';
import type { Segment } from '../../helpers/glyphs';

/**
 * Props for the LineChart component.
 */
export interface LineChartProps extends Partial<LineOptions> {
  /**
   * Series, oldest first.
   */
  values: number[];

  /**
   * Plot height in lines. Defaults to 8.
   */
  height?: number;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * A `╭─╯`-style line chart that fills its container's width, with a y-axis
 * and optional end labels. Colors: `color` (one color or per column by
 * value), `axisColor`, `labelColor`.
 *
 * @param {LineChartProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function LineChart({
  values,
  height = 8,
  format = String,
  testId,
  ...opts
}: LineChartProps): React.JSX.Element {
  return (
    <FitCanvas
      draw={(cells: number): Segment[][] => Charts.line(values, cells, height, { format, ...opts })}
      testId={testId} />
  );
}

export default LineChart;
