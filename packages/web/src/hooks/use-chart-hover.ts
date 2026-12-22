// Packages
import type React from 'react';
import { useState } from 'react';

/**
 * Where the pointer is over a chart.
 */
export interface ChartHover {
  /**
   * Value index under the pointer, or undefined.
   */
  index?: number;

  /**
   * Cell column under the pointer.
   */
  cell: number;

  /**
   * Chart width in cells.
   */
  cells: number;

  /**
   * Pointer move handler for the chart element.
   */
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;

  /**
   * Pointer leave handler for the chart element.
   */
  onPointerLeave: () => void;
}

/**
 * Tracks which value of a chart the pointer is over.
 *
 * @param {(cell: number) => number | undefined} indexAt - Value index at a position in cells from the chart's left edge.
 * @returns {ChartHover} Hover state and handlers.
 */
export function useChartHover(indexAt: (cell: number) => number | undefined): ChartHover {
  const [
    state,
    setState,
  ] = useState<{ index?: number; cell: number; cells: number }>({ cell: 0, cells: 0 });

  return {
    ...state,
    onPointerMove: (e: React.PointerEvent<HTMLElement>): void => {
      const rect = e.currentTarget.getBoundingClientRect();
      const width = parseFloat(getComputedStyle(e.currentTarget).getPropertyValue('--ql-cell-width')) || 8;
      const cell = (e.clientX - rect.left) / width;
      setState({ index: indexAt(cell), cell: Math.floor(cell), cells: Math.floor(rect.width / width) });
    },
    onPointerLeave: (): void => setState({ cell: 0, cells: 0 }),
  };
}
