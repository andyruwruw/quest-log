// Packages
import type React from 'react';
import { useState } from 'react';

/**
 * Which mark of a chart is pointed at.
 */
export interface ActiveMark {
  /**
   * Index of the mark, or null.
   */
  index: number | null;

  /**
   * Points at a mark.
   */
  enter: (index: number) => void;

  /**
   * Pointer leave handler for the whole chart. A tap keeps its mark, since a
   * finger always leaves.
   */
  leave: (e: React.PointerEvent) => void;
}

/**
 * Tracks the chart mark under the mouse, or the last one tapped.
 *
 * @returns {ActiveMark} The active mark and its handlers.
 */
export function useActiveMark(): ActiveMark {
  const [
    index,
    setIndex,
  ] = useState<number | null>(null);

  return {
    index,
    enter: setIndex,
    leave: (e: React.PointerEvent): void => {
      if (e.pointerType === 'mouse') {
        setIndex(null);
      }
    },
  };
}

export default useActiveMark;
