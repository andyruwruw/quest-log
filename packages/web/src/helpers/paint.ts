// Packages
import type React from 'react';

// Local Imports
import { Format } from './format';

// Types
import type { Tone } from './format';

/**
 * A text color: a theme tone such as `accent` or `warn`, or any CSS color
 * such as `#f472b6` or `rgb(250 204 21)`.
 */
export type Paint = Tone | (string & {});

/**
 * A color picked by value, used from `at` (a 0 to 1 ratio) upward.
 */
export interface Threshold {
  /**
   * Lowest ratio this color applies to.
   */
  at: number;

  /**
   * Color.
   */
  color: Paint;
}

/**
 * Turns paints into element props and picks colors by value.
 */
export class PaintStyle {
  /**
   * Class name for a theme tone, or an inline color for anything else.
   *
   * @param {Paint} paint - Color.
   * @returns {{ className?: string; style?: React.CSSProperties }} Props.
   */
  static props(paint: Paint): { className?: string; style?: React.CSSProperties } {
    return Format.isTone(paint) ? { className: Format.tone(paint) } : { style: { color: paint } };
  }

  /**
   * The color for a ratio: the last threshold whose `at` the ratio reaches,
   * else the fallback.
   *
   * @param {number} ratio - Value from 0 to 1.
   * @param {readonly Threshold[]} thresholds - Thresholds, any order.
   * @param {Paint} fallback - Color below every threshold.
   * @returns {Paint} Color.
   */
  static pick(ratio: number, thresholds: readonly Threshold[], fallback: Paint): Paint {
    let best: Threshold | undefined;
    for (const t of thresholds) {
      if (ratio >= t.at && (!best || t.at >= best.at)) {
        best = t;
      }
    }
    return best?.color ?? fallback;
  }
}
