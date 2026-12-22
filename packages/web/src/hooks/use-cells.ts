// Packages
import {
  useEffect,
  useState,
} from 'react';

// Types
import type { RefObject } from 'react';

/**
 * How many whole cells fit across an element, updated as it resizes or the
 * cell width changes.
 *
 * @param {RefObject<HTMLElement | null>} ref - Element to measure.
 * @param {unknown} cellKey - Changes whenever the cell width does, such as the font size setting.
 * @returns {number} Width in cells, 0 before the first measure.
 */
export function useCells(ref: RefObject<HTMLElement | null>, cellKey: unknown): number {
  const [
    cells,
    setCells,
  ] = useState(0);

  useEffect(
    (): (() => void) | undefined => {
      const el = ref.current;
      if (!el) {
        return undefined;
      }
      const measure = (): void => {
        const cell = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ql-cell-width')) || 8;
        setCells(Math.floor(el.clientWidth / cell));
      };
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      observer.observe(document.body);
      measure();
      return (): void => observer.disconnect();
    },
    [
      ref,
      cellKey,
    ],
  );

  return cells;
}
