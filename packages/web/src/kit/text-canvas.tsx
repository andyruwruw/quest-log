// Packages
import React from 'react';

// Local Imports
import { PaintStyle } from '../helpers/paint';

// Types
import type { Segment } from '../helpers/glyphs';

/**
 * Props for the TextCanvas component.
 */
interface TextCanvasProps {
  /**
   * Lines, top to bottom, each a list of colored segments.
   */
  lines: Segment[][];

  /**
   * Closes the gaps between block glyphs, for solid bars.
   */
  solid?: boolean;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * Renders pre-drawn character lines, such as a chart, one cell-height line
 * each.
 *
 * @param {TextCanvasProps} props - Component props.
 * @returns {React.JSX.Element} The rendered lines.
 */
function TextCanvas({
  lines,
  solid = false,
  testId,
}: TextCanvasProps): React.JSX.Element {
  return (
    <div
      className={solid ? 'ql-solid' : ''}
      data-testid={testId}>
      {lines.map((line: Segment[], i: number): React.JSX.Element => (
        <div
          key={i}
          className='h-cell overflow-hidden whitespace-pre'>
          {line.map((seg: Segment, j: number): React.JSX.Element => (
            <span
              key={j}
              {...PaintStyle.props(seg.color)}>
              {seg.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default TextCanvas;
