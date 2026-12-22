// Packages
import React from 'react';

// Local Imports
import { Charts } from '../../helpers/charts';
import { useChartHover } from '../../hooks/use-chart-hover';
import HoverTip from '../hover-tip';
import TextCanvas from '../text-canvas';

// Types
import type { Segment } from '../../helpers/glyphs';
import type { HalfColumnOptions } from '../../helpers/charts';
import type { Paint } from '../../helpers/paint';

/**
 * Props for the DenseBarChart component.
 */
export interface DenseBarChartProps extends HalfColumnOptions {
  /**
   * Values, left to right.
   */
  values: number[];

  /**
   * Height in lines. Defaults to 6.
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
 * Two bars per cell in quadrant blocks, with no axis. Colors: `color`
 * (one color or per bar by value and index), so a range of bars can be lit
 * against the rest, and `hoverColor`. Hovering a bar shows `tip`.
 *
 * @param {DenseBarChartProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function DenseBarChart({
  values,
  height = 6,
  tip,
  hoverColor = 'plain',
  testId,
  color,
}: DenseBarChartProps): React.JSX.Element {
  const hover = useChartHover((cell: number): number | undefined => Charts.halfColumnAt(values.length, cell));
  const layers = Charts.halfColumns(values, height, { color: Charts.highlight(color, hover.index, hoverColor) });

  return (
    <div
      className='relative grid w-fit'
      data-testid={testId}
      onPointerLeave={hover.onPointerLeave}
      onPointerMove={hover.onPointerMove}>
      {layers.map((lines: Segment[][], i: number): React.JSX.Element => (
        <div
          key={i}
          aria-hidden={i > 0}
          className={`[grid-area:1/1] ${i > 0 ? 'pointer-events-none select-none' : ''}`}>
          <TextCanvas
            solid
            lines={lines} />
        </div>
      ))}
      {tip && hover.index !== undefined && (
        <HoverTip
          cell={hover.cell}
          cells={hover.cells}
          text={tip(values[hover.index] ?? 0, hover.index)} />
      )}
    </div>
  );
}

export default DenseBarChart;
