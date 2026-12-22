// Packages
import React from 'react';

// Local Imports
import { Charts } from '../../helpers/charts';
import TextCanvas from '../text-canvas';

// Types
import type { HeatOptions } from '../../helpers/charts';

/**
 * Props for the Heatmap component.
 */
export interface HeatmapProps extends HeatOptions {
  /**
   * Values by row then column.
   */
  rows: number[][];

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * A `░▒▓█` heatmap with `·` for empty cells, optional row and column labels.
 * Colors: `colors` (one color, or low-to-high colors spread across the
 * shade levels), `emptyColor`, `labelColor`.
 *
 * @param {HeatmapProps} props - Component props.
 * @returns {React.JSX.Element} The rendered heatmap.
 */
function Heatmap({
  rows,
  testId,
  ...opts
}: HeatmapProps): React.JSX.Element {
  return (
    <TextCanvas
      lines={Charts.heat(rows, opts)}
      testId={testId} />
  );
}

export default Heatmap;
