// Local Imports
import { Glyphs } from './glyphs';

// Types
import type { Segment } from './glyphs';
import type { Paint } from './paint';

/**
 * A color for a plotted value: one color, or a function of the value and
 * its index.
 */
export type ValuePaint = Paint | ((value: number, index: number) => Paint);

/**
 * Axis options shared by the line and column charts.
 */
export interface AxisOptions {
  /**
   * Formats a y-axis value for its label.
   */
  format: (value: number) => string;

  /**
   * Axis line color. Defaults to `line`.
   */
  axisColor?: Paint;

  /**
   * Axis label color. Defaults to `subtle`.
   */
  labelColor?: Paint;

  /**
   * Labels for the left and right ends of the x-axis, on a line below it.
   */
  ends?: [string, string];
}

/**
 * Line chart options.
 */
export interface LineOptions extends AxisOptions {
  /**
   * Line color, or a color per column by its value. Defaults to `accent`.
   */
  color?: ValuePaint;
}

/**
 * Column chart options.
 */
export interface ColumnOptions extends AxisOptions {
  /**
   * One x label per value, at most `barWidth` cells.
   */
  labels?: string[];

  /**
   * Bar width in cells. Defaults to 2.
   */
  barWidth?: number;

  /**
   * Gap between bars in cells. Defaults to 1.
   */
  gap?: number;

  /**
   * Bar color, or a color per bar by its value and index. Defaults to
   * `accent`.
   */
  color?: ValuePaint;
}

/**
 * Half-cell column chart options.
 */
export interface HalfColumnOptions {
  /**
   * Bar color, or a color per bar by its value and index. Defaults to
   * `accent`.
   */
  color?: ValuePaint;
}

/**
 * Sparkline options.
 */
export interface SparkOptions {
  /**
   * Color, or a color per value by its value and index. Defaults to
   * `accent`.
   */
  color?: ValuePaint;

  /**
   * Color of the `·` marking a zero. Defaults to `track`.
   */
  emptyColor?: Paint;

  /**
   * Value of a full block. Defaults to the largest value.
   */
  max?: number;
}

/**
 * Heatmap options.
 */
export interface HeatOptions {
  /**
   * One label per row.
   */
  rowLabels?: string[];

  /**
   * Labels for some column indexes, shown on the line above.
   */
  columnLabels?: Map<number, string>;

  /**
   * Shade color, or colors from low to high spread across the four shade
   * levels. Defaults to `accent`.
   */
  colors?: Paint | readonly Paint[];

  /**
   * Color of the `·` marking an empty cell. Defaults to `track`.
   */
  emptyColor?: Paint;

  /**
   * Label color. Defaults to `subtle`.
   */
  labelColor?: Paint;

  /**
   * Cells per value. Defaults to 2, so values read as squares.
   */
  cellWidth?: number;
}

/**
 * One character and its color.
 */
interface Cell {
  /**
   * Character.
   */
  ch: string;

  /**
   * Color.
   */
  color: Paint;
}

/**
 * Terminal charts drawn with box-drawing and block characters on the cell
 * grid. Each chart is a list of lines, top to bottom, each a list of colored
 * segments.
 */
export class Charts {
  private static readonly _COLUMN_EIGHTHS = ' ▁▂▃▄▅▆▇█';

  private static readonly _SHADES = '░▒▓█';

  private static readonly _QUADRANTS: Record<string, string> = {
    '00': ' ',
    '10': '▖',
    '01': '▗',
    '11': '▄',
    '20': '▌',
    '02': '▐',
    '21': '▙',
    '12': '▟',
    '22': '█',
  };

  /**
   * A line chart in the style of asciichart: one column per sample, the
   * line drawn with `─ │ ╭ ╮ ╰ ╯`, a labelled y-axis on the left. Samples
   * are resampled to fill the width left after the axis.
   *
   * @param {number[]} values - Series, oldest first.
   * @param {number} total - Width in cells, axis included.
   * @param {number} height - Plot height in lines.
   * @param {LineOptions} opts - Options.
   * @returns {Segment[][]} Lines.
   */
  static line(values: number[], total: number, height: number, opts: LineOptions): Segment[][] {
    const max = Math.max(...values, 0);
    const width = Math.max(2, total - Charts._labelWidth(max, height, opts) - 1);
    const points = Charts._resample(values, width);
    const row = (v: number): number => (max > 0 ? Math.round((v / max) * (height - 1)) : 0);
    const grid = Charts._blank(height, width);
    const put = (r: number, c: number, ch: string, color: Paint): void => {
      const line = grid[height - 1 - r];
      if (line) {
        line[c] = { ch, color };
      }
    };
    points.forEach((v: number, c: number): void => {
      const color = Charts._paint(opts.color, 'accent', v, c);
      const from = row(points[c - 1] ?? v);
      const to = row(v);
      if (from === to) {
        put(to, c, '─', color);
        return;
      }
      const up = to > from;
      put(from, c, up ? '╯' : '╮', color);
      put(to, c, up ? '╭' : '╰', color);
      for (let r = Math.min(from, to) + 1; r < Math.max(from, to); r++) {
        put(r, c, '│', color);
      }
    });
    return Charts._withAxis(grid, max, opts);
  }

  /**
   * A vertical bar chart: one bar per value, each topped with an
   * eighth-block for precision, over a labelled y-axis and x labels.
   *
   * @param {number[]} values - Values, left to right.
   * @param {number} height - Plot height in lines.
   * @param {ColumnOptions} opts - Options.
   * @returns {Segment[][]} Lines.
   */
  static columns(values: number[], height: number, opts: ColumnOptions): Segment[][] {
    const barWidth = opts.barWidth ?? 2;
    const gap = opts.gap ?? 1;
    const max = Math.max(...values, 0);
    const grid: Cell[][] = Array.from({ length: height }, (_: unknown, i: number): Cell[] => {
      const r = height - 1 - i;
      return values.flatMap((v: number, j: number): Cell[] => {
        const fill = max > 0 ? Math.round((v / max) * height * 8) - r * 8 : 0;
        const ch = Charts._COLUMN_EIGHTHS[Math.min(8, Math.max(0, fill))] ?? ' ';
        const color = Charts._paint(opts.color, 'accent', v, j);
        return [
          ...Array.from({ length: barWidth }, (): Cell => ({ ch, color })),
          ...Array.from({ length: gap }, (): Cell => ({ ch: ' ', color })),
        ];
      });
    });
    const lines = Charts._withAxis(grid, max, opts);
    if (opts.labels) {
      const pad = ' '.repeat(Charts._labelWidth(max, height, opts) + 1);
      lines.push([{
        text: `${pad}${opts.labels.map((l: string): string => Glyphs.fit(l, barWidth, 'right')).join(' '.repeat(gap))}`,
        color: opts.labelColor ?? 'subtle',
      }]);
    }
    return lines;
  }

  /**
   * A one-line sparkline: a block from `▁` to `█` per value, scaled to
   * `max`, with `·` for zeros so idle days read as empty. Nonzero values
   * always show at least `▁`.
   *
   * @param {number[]} values - Series, oldest first.
   * @param {SparkOptions} opts - Options.
   * @returns {Segment[]} One line.
   */
  static spark(values: number[], opts: SparkOptions = {}): Segment[] {
    const max = opts.max ?? Math.max(...values, 0);
    return Charts._segments(values.map((v: number, i: number): Cell => {
      if (v <= 0 || max <= 0) {
        return { ch: '·', color: opts.emptyColor ?? 'track' };
      }
      const level = Math.min(8, Math.max(1, Math.round((v / max) * 8)));
      return { ch: Charts._COLUMN_EIGHTHS[level] ?? '█', color: Charts._paint(opts.color, 'accent', v, i) };
    }));
  }

  /**
   * A dense column chart: two bars per cell, drawn with quadrant blocks,
   * each half a line tall per step. A cell holds one color, so the chart
   * comes back as one layer per color, each drawing only its own bars, to
   * be stacked. An odd series gets an empty bar on the left. Nonzero values
   * always show at least one step.
   *
   * @param {number[]} values - Values, left to right.
   * @param {number} height - Height in lines.
   * @param {HalfColumnOptions} opts - Options.
   * @returns {Segment[][][]} Layers, each a list of lines.
   */
  static halfColumns(values: number[], height: number, opts: HalfColumnOptions = {}): Segment[][][] {
    const series = values.length % 2 === 1 ? [0, ...values] : values;
    const offset = series.length - values.length;
    const max = Math.max(...series, 0);
    const steps = series.map((v: number): number => (max > 0 && v > 0 ? Math.max(1, Math.round((v / max) * height * 2)) : 0));
    const colors = series.map((v: number, i: number): Paint => Charts._paint(opts.color, 'accent', v, i - offset));
    return [...new Set(colors)].map((color: Paint): Segment[][] => Array.from({ length: height }, (_: unknown, i: number): Segment[] => {
      const r = height - 1 - i;
      const level = (j: number): number => (colors[j] === color ? Math.min(2, Math.max(0, (steps[j] ?? 0) - r * 2)) : 0);
      let text = '';
      for (let j = 0; j < series.length; j += 2) {
        text += Charts._QUADRANTS[`${level(j)}${level(j + 1)}`] ?? ' ';
      }
      return [{ text, color }];
    }));
  }

  /**
   * A value color that paints one index in a highlight color, such as the
   * hovered bar.
   *
   * @param {ValuePaint | undefined} color - Base color, `accent` when undefined.
   * @param {number | undefined} index - Index to highlight, or undefined for none.
   * @param {Paint} highlight - Highlight color.
   * @returns {ValuePaint | undefined} Color.
   */
  static highlight(color: ValuePaint | undefined, index: number | undefined, highlight: Paint): ValuePaint | undefined {
    if (index === undefined) {
      return color;
    }
    return (v: number, i: number): Paint => (i === index ? highlight : Charts._paint(color, 'accent', v, i));
  }

  /**
   * The value index under a position in a column chart, or undefined over
   * the axis or past the last bar.
   *
   * @param {number[]} values - Values, left to right.
   * @param {number} height - Plot height in lines.
   * @param {ColumnOptions} opts - Options.
   * @param {number} cell - Position in cells from the left edge.
   * @returns {number | undefined} Value index.
   */
  static columnAt(values: number[], height: number, opts: ColumnOptions, cell: number): number | undefined {
    const x = cell - Charts._labelWidth(Math.max(...values, 0), height, opts) - 1;
    const i = Math.floor(x / ((opts.barWidth ?? 2) + (opts.gap ?? 1)));
    return x >= 0 && i < values.length ? i : undefined;
  }

  /**
   * The value index under a position in a half-cell column chart, or
   * undefined outside it.
   *
   * @param {number} count - Number of values.
   * @param {number} cell - Position in cells from the left edge.
   * @returns {number | undefined} Value index.
   */
  static halfColumnAt(count: number, cell: number): number | undefined {
    const i = Math.floor(cell * 2) - (count % 2);
    return i >= 0 && i < count ? i : undefined;
  }

  /**
   * A heatmap: one row per series, each value a shade from `░▒▓█` scaled to
   * the largest value, with `·` for empty cells.
   *
   * @param {number[][]} rows - Values by row then column.
   * @param {HeatOptions} opts - Options.
   * @returns {Segment[][]} Lines.
   */
  static heat(rows: number[][], opts: HeatOptions = {}): Segment[][] {
    const cellWidth = opts.cellWidth ?? 2;
    const labelColor = opts.labelColor ?? 'subtle';
    const colors = typeof opts.colors === 'string' || opts.colors === undefined ? [opts.colors ?? 'accent'] : opts.colors;
    const rowLabels = opts.rowLabels ?? [];
    const max = Math.max(...rows.flat(), 0);
    const labelWidth = rowLabels.length > 0 ? Math.max(...rowLabels.map((l: string): number => l.length)) + 1 : 0;
    const columns = Math.max(0, ...rows.map((r: number[]): number => r.length));
    const lines: Segment[][] = [];
    if (opts.columnLabels) {
      let head = '';
      for (let c = 0; c < columns; c++) {
        const label = opts.columnLabels.get(c);
        if (label && head.length <= c * cellWidth) {
          head = `${head.padEnd(c * cellWidth)}${label}`;
        }
      }
      lines.push([{ text: `${' '.repeat(labelWidth)}${head}`, color: labelColor }]);
    }
    const levels = Charts._SHADES.length;
    rows.forEach((values: number[], i: number): void => {
      const cells = values.flatMap((v: number): Cell[] => {
        const level = max > 0 ? Math.ceil((v / max) * levels) : 0;
        const cell: Cell = level === 0
          ? { ch: '·', color: opts.emptyColor ?? 'track' }
          : { ch: Charts._SHADES[level - 1] ?? '█', color: colors[Math.min(colors.length - 1, Math.floor(((level - 1) / levels) * colors.length))] ?? 'accent' };
        return Array.from({ length: cellWidth }, (): Cell => cell);
      });
      lines.push([
        ...(labelWidth > 0 ? [{ text: Glyphs.fit(rowLabels[i] ?? '', labelWidth), color: labelColor }] : []),
        ...Charts._segments(cells),
      ]);
    });
    return lines;
  }

  /**
   * Prefixes plot rows with y labels at the top, middle, and bottom, a `┤`
   * tick on labelled rows and `│` elsewhere, and adds a `└───` x-axis line
   * and, when given, a line of end labels.
   *
   * @param {Cell[][]} grid - Plot cells, top row first.
   * @param {number} max - Value at the top row.
   * @param {AxisOptions} opts - Axis options.
   * @returns {Segment[][]} Lines.
   */
  private static _withAxis(grid: Cell[][], max: number, opts: AxisOptions): Segment[][] {
    const height = grid.length;
    const width = Charts._labelWidth(max, height, opts);
    const labelAt = Charts._yLabels(max, height, opts);
    const axisColor = opts.axisColor ?? 'line';
    const labelColor = opts.labelColor ?? 'subtle';
    const plot = grid[0]?.length ?? 0;
    const lines = grid.map((cells: Cell[], i: number): Segment[] => {
      const label = labelAt.get(i);
      return [
        { text: Glyphs.fit(label ?? '', width, 'right'), color: labelColor },
        { text: label === undefined ? '│' : '┤', color: axisColor },
        ...Charts._segments(cells),
      ];
    });
    lines.push([
      { text: ' '.repeat(width), color: labelColor },
      { text: `└${'─'.repeat(plot)}`, color: axisColor },
    ]);
    if (opts.ends) {
      const [start, end] = opts.ends;
      lines.push([{ text: `${' '.repeat(width + 1)}${Glyphs.fit(start, Math.max(0, plot - end.length))}${end}`, color: labelColor }]);
    }
    return lines;
  }

  /**
   * Y labels by line index: the max on the top line, half way in the
   * middle, and zero on the bottom line. Later entries win when a short
   * chart puts two on one line.
   *
   * @param {number} max - Value at the top line.
   * @param {number} height - Plot height in lines.
   * @param {AxisOptions} opts - Axis options.
   * @returns {Map<number, string>} Labels.
   */
  private static _yLabels(max: number, height: number, opts: AxisOptions): Map<number, string> {
    const mid = Math.floor((height - 1) / 2);
    return new Map<number, string>([
      [height - 1, opts.format(0)],
      [mid, opts.format(max * ((height - 1 - mid) / Math.max(1, height - 1)))],
      [0, opts.format(max)],
    ]);
  }

  /**
   * Width of the y-axis label column: the longest label.
   *
   * @param {number} max - Largest value.
   * @param {number} height - Plot height in lines.
   * @param {AxisOptions} opts - Axis options.
   * @returns {number} Width in cells.
   */
  private static _labelWidth(max: number, height: number, opts: AxisOptions): number {
    return Math.max(0, ...[...Charts._yLabels(max, height, opts).values()].map((l: string): number => l.length));
  }

  /**
   * A grid of blank cells.
   *
   * @param {number} height - Lines.
   * @param {number} width - Cells per line.
   * @returns {Cell[][]} Grid.
   */
  private static _blank(height: number, width: number): Cell[][] {
    return Array.from({ length: height }, (): Cell[] => Array.from({ length: width }, (): Cell => ({ ch: ' ', color: 'plain' })));
  }

  /**
   * Resolves a value color.
   *
   * @param {ValuePaint | undefined} paint - Color or color function.
   * @param {Paint} fallback - Default color.
   * @param {number} value - Value.
   * @param {number} index - Index.
   * @returns {Paint} Color.
   */
  private static _paint(paint: ValuePaint | undefined, fallback: Paint, value: number, index: number): Paint {
    if (paint === undefined) {
      return fallback;
    }
    return typeof paint === 'function' ? paint(value, index) : paint;
  }

  /**
   * Joins runs of same-colored cells into segments.
   *
   * @param {Cell[]} cells - Cells.
   * @returns {Segment[]} Segments.
   */
  private static _segments(cells: Cell[]): Segment[] {
    const segs: Segment[] = [];
    for (const cell of cells) {
      const last = segs.at(-1);
      if (last && last.color === cell.color) {
        last.text += cell.ch;
      } else {
        segs.push({ text: cell.ch, color: cell.color });
      }
    }
    return segs;
  }

  /**
   * Linearly resamples a series to `width` points.
   *
   * @param {number[]} values - Series.
   * @param {number} width - Point count.
   * @returns {number[]} Resampled series.
   */
  private static _resample(values: number[], width: number): number[] {
    if (values.length < 2 || width < 2) {
      return Array<number>(Math.max(0, width)).fill(values[0] ?? 0);
    }
    return Array.from({ length: width }, (_: unknown, i: number): number => {
      const at = (i / (width - 1)) * (values.length - 1);
      const lo = Math.floor(at);
      const a = values[lo] ?? 0;
      const b = values[Math.min(values.length - 1, lo + 1)] ?? a;
      return a + (b - a) * (at - lo);
    });
  }
}
