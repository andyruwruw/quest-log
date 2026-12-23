// Packages
import React from 'react';

// Local Imports
import { Glyphs } from '../helpers/glyphs';
import { PaintStyle } from '../helpers/paint';

// Types
import type { Tone } from '../helpers/format';
import type {
  Align,
  Segment,
} from '../helpers/glyphs';
import type { Paint } from '../helpers/paint';

/**
 * One column of a TextTable.
 */
export interface TextColumn<T> {
  /**
   * Stable column key.
   */
  key: string;

  /**
   * Header text, shown when the table has a header.
   */
  label?: string;

  /**
   * Width in cells. `fill` takes the remaining width (unboxed tables only);
   * omitted, the column fits its longest value.
   */
  width?: number | 'fill';

  /**
   * Side to align to. Defaults to left.
   */
  align?: Align;

  /**
   * Cell text for a row.
   */
  text: (row: T) => string;

  /**
   * Cell tone for a row. Defaults to plain.
   */
  tone?: (row: T) => Tone;

  /**
   * Cell color for a row, a theme tone or any CSS color. Used instead of
   * `tone` when set.
   */
  color?: (row: T) => Paint;

  /**
   * Colored segments for a row, used instead of `text` and `tone` when
   * set. `text` still gives the cell width when `width` is omitted.
   */
  segments?: (row: T) => Segment[];

  /**
   * Closes the gaps between block glyphs, for bars.
   */
  solid?: boolean;
}

/**
 * Props for the TextTable component.
 */
interface TextTableProps<T> {
  /**
   * Columns, left to right.
   */
  columns: TextColumn<T>[];

  /**
   * Rows, top to bottom.
   */
  rows: readonly T[];

  /**
   * Stable key for a row.
   */
  rowKey: (row: T) => string;

  /**
   * Draws box-drawing borders around and between columns.
   */
  boxed?: boolean;

  /**
   * Shows a header line of column labels.
   */
  header?: boolean;

  /**
   * Called when a row is opened with Enter or a click that selects no text.
   */
  onActivate?: (row: T) => void;

  /**
   * Test id put on every data row.
   */
  testId?: string;
}

/**
 * Cell width of a column: its fixed width, or its longest value.
 *
 * @param {TextColumn<T>} col - Column.
 * @param {readonly T[]} rows - Rows.
 * @param {boolean} header - Whether the label is shown.
 * @returns {number} Width in cells.
 */
const widthOf = <T,>(col: TextColumn<T>, rows: readonly T[], header: boolean): number => {
  if (typeof col.width === 'number') {
    return col.width;
  }
  const texts = rows.map((row: T): string => col.text(row));
  if (header && col.label) {
    texts.push(col.label);
  }
  return Math.max(0, ...texts.map((t: string): number => [...t].length));
};

/**
 * Aligned lines of terminal text, one cell-height line per row, with
 * optional box-drawing borders and a header.
 *
 * @param {TextTableProps} props - Component props.
 * @returns {React.JSX.Element} The rendered lines.
 */
function TextTable<T>({
  columns,
  rows,
  rowKey,
  boxed = false,
  header = false,
  onActivate,
  testId,
}: TextTableProps<T>): React.JSX.Element {
  const widths = columns.map((col: TextColumn<T>): number => widthOf(col, rows, header));
  const gap = boxed ? ' │ ' : '  ';
  const edge = 'text-border';

  /**
   * Renders one line from per-column text and tone.
   */
  const line = (
    key: string,
    cell: (col: TextColumn<T>) => { text: string; tone: Paint; segs?: Segment[] },
    row?: T,
  ): React.JSX.Element => (
    <div
      key={key}
      className='flex h-cell whitespace-pre'
      {...(row !== undefined && {
        'data-row': true,
        'data-testid': testId,
        tabIndex: -1,
        onClick: (): void => {
          if (window.getSelection()?.isCollapsed ?? true) {
            onActivate?.(row);
          }
        },
      })}>
      {boxed && <span className={edge}>{'│ '}</span>}
      {columns.map((col: TextColumn<T>, i: number): React.JSX.Element => {
        const { text, tone, segs } = cell(col);
        const fill = col.width === 'fill' && !boxed;
        const paint = PaintStyle.props(tone);
        return (
          <React.Fragment key={col.key}>
            {i > 0 && <span className={edge}>{gap}</span>}
            <span
              className={`${fill ? 'min-w-0 flex-1 overflow-hidden text-ellipsis' : 'shrink-0'} ${col.solid && segs ? 'ql-solid' : ''} ${paint.className ?? ''}`}
              style={paint.style}>
              {segs
                ? segs.map((seg: Segment, j: number): React.JSX.Element => (
                  <span
                    key={j}
                    {...PaintStyle.props(seg.color)}>
                    {seg.text}
                  </span>
                ))
                : fill ? text : Glyphs.fit(text, widths[i] ?? 0, col.align)}
            </span>
          </React.Fragment>
        );
      })}
      {boxed && <span className={edge}>{' │'}</span>}
    </div>
  );

  /**
   * Renders one border line.
   */
  const border = (which: 'top' | 'middle' | 'bottom'): React.JSX.Element => (
    <div
      key={which}
      className={`h-cell whitespace-pre ${edge}`}>
      {Glyphs.border(widths, which)}
    </div>
  );

  return (
    <div>
      {boxed && border('top')}
      {header && line('header', (col: TextColumn<T>): { text: string; tone: Tone } => ({ text: col.label ?? '', tone: 'muted' }))}
      {boxed && header && border('middle')}
      {rows.map((row: T): React.JSX.Element => line(
        rowKey(row),
        (col: TextColumn<T>): { text: string; tone: Paint; segs?: Segment[] } => ({ text: col.text(row), tone: col.color?.(row) ?? col.tone?.(row) ?? 'plain', segs: col.segments?.(row) }),
        row,
      ))}
      {boxed && border('bottom')}
    </div>
  );
}

export default TextTable;
