// Packages
import React, { useRef } from 'react';

// Local Imports
import { useSettings } from '../app/settings-context';
import { useCells } from '../hooks/use-cells';
import TextCanvas from './text-canvas';

// Types
import type { Segment } from '../helpers/glyphs';

/**
 * Props for the FitCanvas component.
 */
interface FitCanvasProps {
  /**
   * Draws the lines for a given width in cells.
   */
  draw: (cells: number) => Segment[][];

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
 * A TextCanvas that fills its container's width: measures how many cells
 * fit and redraws when that changes.
 *
 * @param {FitCanvasProps} props - Component props.
 * @returns {React.JSX.Element} The rendered lines.
 */
function FitCanvas({
  draw,
  solid = false,
  testId,
}: FitCanvasProps): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const { get } = useSettings();
  const cells = useCells(box, get('appearance.fontSize'));

  return (
    <div
      ref={box}
      className='min-w-0'>
      {cells > 0 && (
        <TextCanvas
          lines={draw(cells)}
          solid={solid}
          testId={testId} />
      )}
    </div>
  );
}

export default FitCanvas;
