/**
 * Static helpers for fader's chart colors.
 */
export class SeriesPaint {
  /**
   * How many series colors the theme defines.
   */
  static readonly COUNT = 4;

  /**
   * The color for a series slot. Slots are a fixed order checked for color
   * vision deficiency, so past the last one the color is neutral, never a
   * repeat: fold extra series into an "Other" entry.
   *
   * @param {number} index - Zero-based series index.
   * @returns {string} The CSS color.
   */
  static at(index: number): string {
    return index < SeriesPaint.COUNT ? `var(--arw-fader-series-${index + 1})` : 'var(--arw-text-3)';
  }
}
