// Packages
import React from 'react';

// Local Imports
import { Glyphs } from '../../helpers/glyphs';
import { PaintStyle } from '../../helpers/paint';
import FitCanvas from '../fit-canvas';
import TextCanvas from '../text-canvas';

// Types
import type {
  BarStyle,
  Segment,
} from '../../helpers/glyphs';
import type {
  Paint,
  Threshold,
} from '../../helpers/paint';

/**
 * Props for the ProgressBar component.
 */
export interface ProgressBarProps {
  /**
   * Filled amount.
   */
  value: number;

  /**
   * Amount that fills the whole bar.
   */
  max: number;

  /**
   * Width in cells. Omitted, the bar fills its container.
   */
  width?: number;

  /**
   * `thin` (default), `line`, or `block`.
   */
  barStyle?: BarStyle;

  /**
   * Fill color. Defaults to `accent`.
   */
  color?: Paint;

  /**
   * Fill colors by ratio, such as warn from 0.75 and error from 0.9.
   * Overrides `color` from each threshold up.
   */
  thresholds?: readonly Threshold[];

  /**
   * Track color. Defaults to `track`.
   */
  trackColor?: Paint;

  /**
   * Lines tall. Defaults to 1; taller bars repeat the line.
   */
  height?: number;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * A one-line (or taller) progress bar drawn with characters.
 *
 * @param {ProgressBarProps} props - Component props.
 * @returns {React.JSX.Element} The rendered bar.
 */
function ProgressBar({
  value,
  max,
  width,
  barStyle = 'thin',
  color = 'accent',
  thresholds = [],
  trackColor = 'track',
  height = 1,
  testId,
}: ProgressBarProps): React.JSX.Element {
  const fill = PaintStyle.pick(max > 0 ? value / max : 0, thresholds, color);
  const draw = (cells: number): Segment[][] => {
    const line = Glyphs.bar(value, max, cells, barStyle, fill, trackColor);
    return Array.from({ length: height }, (): Segment[] => line);
  };
  const solid = barStyle === 'block';

  return width === undefined
    ? (
      <FitCanvas
        draw={draw}
        solid={solid}
        testId={testId} />
    )
    : (
      <TextCanvas
        lines={draw(width)}
        solid={solid}
        testId={testId} />
    );
}

export default ProgressBar;
