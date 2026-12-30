/**
 * A point in a 0 to 100 plot space.
 */
export interface PlotPoint {
  /**
   * Horizontal position.
   */
  x: number;

  /**
   * Vertical position, 0 at the top.
   */
  y: number;
}

/**
 * Static geometry helpers shared by fader's charts.
 */
export class Plot {
  /**
   * The smallest clean axis maximum that holds a value.
   *
   * @param {number} max - Largest amount plotted.
   * @returns {number} A ceiling whose midpoint is also a clean number.
   */
  static ceiling(max: number): number {
    if (max <= 0) {
      return 1;
    }
    const power = 10 ** Math.floor(Math.log10(max));
    const step = [1, 2, 3, 4, 5, 6, 8, 10].find((s: number): boolean => s * power >= max) ?? 10;
    return step * power;
  }

  /**
   * A smooth path through evenly spaced points. Tangents are flat at every
   * peak and dip, so the curve never passes a value the data doesn't reach.
   *
   * @param {PlotPoint[]} points - Points, left to right.
   * @returns {string} SVG path data.
   */
  static curve(points: PlotPoint[]): string {
    const slope = (i: number): number => {
      const a = points[i];
      const b = points[i + 1];
      return a && b ? (b.y - a.y) / (b.x - a.x) : 0;
    };
    const tangent = (i: number): number => {
      const before = slope(i - 1);
      const after = slope(i);
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    };
    return points.reduce((path: string, p: PlotPoint, i: number): string => {
      const prev = points[i - 1];
      if (!prev) {
        return `M${p.x},${p.y}`;
      }
      const third = (p.x - prev.x) / 3;
      return `${path} C${prev.x + third},${prev.y + tangent(i - 1) * third} ${p.x - third},${p.y - tangent(i) * third} ${p.x},${p.y}`;
    }, '');
  }
}
