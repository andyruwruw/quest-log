// Types
import type { Paint } from './paint';

/**
 * Horizontal alignment of text inside a fixed-width cell run.
 */
export type Align = 'left' | 'right';

/**
 * Which horizontal border of a box table to draw.
 */
export type BoxEdge = 'top' | 'middle' | 'bottom';

/**
 * How progress bars are drawn:
 * - `thin`: a light `─` line, colored where filled, dim beyond.
 * - `line`: a heavy `━╸` line on a light `─` track.
 * - `block`: solid `█` blocks with eighth-cell ends.
 */
export type BarStyle = 'thin' | 'line' | 'block';

/**
 * Reads bar styles from settings.
 */
export class BarStyles {
  /**
   * A setting value as a bar style, `line` when it is not one.
   *
   * @param {unknown} value - Setting value.
   * @returns {BarStyle} Bar style.
   */
  static parse(value: unknown): BarStyle {
    return value === 'thin' || value === 'block' ? value : 'line';
  }
}

/**
 * A run of text in one color. A line of a chart is a list of segments.
 */
export interface Segment {
  /**
   * Text, one character per cell.
   */
  text: string;

  /**
   * Color.
   */
  color: Paint;
}

/**
 * Terminal text drawing: fixed-width cells, box-drawing borders, bars, and
 * sparklines. Every string result's length is its width in cells.
 */
export class Glyphs {
  private static readonly _SPARKS = '▁▂▃▄▅▆▇█';

  private static readonly _EIGHTHS = ['', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];

  private static readonly _BOX: Record<BoxEdge, [string, string, string]> = {
    top: ['┌', '┬', '┐'],
    middle: ['├', '┼', '┤'],
    bottom: ['└', '┴', '┘'],
  };

  /**
   * Pads or cuts text to exactly `width` cells, marking a cut with `…`.
   *
   * @param {string} text - Text to fit.
   * @param {number} width - Width in cells.
   * @param {Align} align - Side to align to.
   * @returns {string} Fitted text.
   */
  static fit(text: string, width: number, align: Align = 'left'): string {
    const chars = [...text];
    if (chars.length > width) {
      return `${chars.slice(0, Math.max(0, width - 1)).join('')}…`;
    }
    return align === 'right' ? text.padStart(width) : text.padEnd(width);
  }

  /**
   * A left-to-right bar `width` cells long, filled to `value / max`, as a
   * filled segment and a track segment.
   *
   * @param {number} value - Filled amount.
   * @param {number} max - Amount that fills the whole bar.
   * @param {number} width - Width in cells.
   * @param {BarStyle} style - Drawing style.
   * @param {Paint} fill - Fill color.
   * @param {Paint} track - Track color.
   * @returns {Segment[]} Fill then track.
   */
  static bar(value: number, max: number, width: number, style: BarStyle, fill: Paint, track: Paint = 'track'): Segment[] {
    const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
    let filled: string;
    let rest: string;
    if (style === 'block') {
      const eighths = Math.round(ratio * width * 8);
      filled = `${'█'.repeat(Math.floor(eighths / 8))}${Glyphs._EIGHTHS[eighths % 8] ?? ''}`;
      rest = ' ';
    } else {
      const halves = Math.round(ratio * width * 2);
      const [whole, half] = style === 'line' ? ['━', '╸'] : ['─', '╴'];
      filled = `${whole.repeat(Math.floor(halves / 2))}${halves % 2 ? half : ''}`;
      rest = '─';
    }
    return [
      { text: filled, color: fill },
      { text: rest.repeat(width - [...filled].length), color: track },
    ];
  }

  /**
   * One block character per value, scaled between the series min and max.
   *
   * @param {number[]} values - Series, oldest first.
   * @returns {string} Sparkline text.
   */
  static spark(values: number[]): string {
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    const top = Glyphs._SPARKS.length - 1;
    return values.map((v: number): string => Glyphs._SPARKS[range > 0 ? Math.round(((v - min) / range) * top) : 0] ?? '').join('');
  }

  /**
   * A box-table border line for columns of the given cell widths, with one
   * cell of padding on each side of every column.
   *
   * @param {number[]} widths - Column widths in cells.
   * @param {BoxEdge} edge - Which border to draw.
   * @returns {string} Border text.
   */
  static border(widths: number[], edge: BoxEdge): string {
    const [left, join, right] = Glyphs._BOX[edge];
    return `${left}${widths.map((w: number): string => '─'.repeat(w + 2)).join(join)}${right}`;
  }
}
