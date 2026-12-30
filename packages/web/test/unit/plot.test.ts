import {
  describe,
  expect,
  it,
} from 'vitest';

import { Plot } from '../../src/components/ui/data/plot';

describe('Plot', () => {
  it('rounds an axis up to a clean number', () => {
    expect([0, 29.3, 978000, 1000].map((v: number) => Plot.ceiling(v))).toEqual([1, 30, 1000000, 1000]);
  });

  it('runs a curve through every point, flat at a peak', () => {
    const path = Plot.curve([{ x: 0, y: 100 }, { x: 30, y: 0 }, { x: 60, y: 100 }]);
    expect(path.startsWith('M0,100 C')).toBe(true);
    expect(path).toContain(' 20,0 30,0');
    expect(path).toContain(' 60,100');
  });
});
