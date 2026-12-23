import {
  describe,
  expect,
  it,
} from 'vitest';

import { Charts } from '../../src/helpers/charts';
import { Glyphs } from '../../src/helpers/glyphs';
import { PaintStyle } from '../../src/helpers/paint';
import { UsageStats } from '../../src/helpers/usage-stats';

import type { Segment } from '../../src/helpers/glyphs';

const text = (line: Segment[]): string => line.map((s: Segment) => s.text).join('');
const axis = { format: (v: number): string => String(Math.round(v)) };

describe('Glyphs.bar', () => {
  it('draws a thin bar in light line characters, with custom colors', () => {
    expect(Glyphs.bar(30, 100, 10, 'thin', '#f472b6', 'muted')).toEqual([
      { text: '───', color: '#f472b6' },
      { text: '───────', color: 'muted' },
    ]);
  });

  it('draws a heavy line bar with a half-cell end on a track', () => {
    const segs = Glyphs.bar(55, 100, 10, 'line', 'accent');
    expect(segs.map((s: Segment) => s.text)).toEqual(['━━━━━╸', '────']);
    expect(segs[1]?.color).toBe('track');
  });

  it('draws a block bar with an eighth-cell end', () => {
    expect(text(Glyphs.bar(25, 100, 5, 'block', 'accent'))).toBe('█▎   ');
  });

  it('is always exactly the requested width', () => {
    for (const style of ['thin', 'line', 'block'] as const) {
      for (const v of [0, 1, 33, 99, 100, 150]) {
        expect([...text(Glyphs.bar(v, 100, 12, style, 'accent'))]).toHaveLength(12);
      }
    }
  });
});

describe('PaintStyle', () => {
  it('uses a class for theme tones and an inline color otherwise', () => {
    expect(PaintStyle.props('warn').className).toBeDefined();
    expect(PaintStyle.props('#ff0000')).toEqual({ style: { color: '#ff0000' } });
  });

  it('picks the highest threshold a ratio reaches', () => {
    const thresholds = [{ at: 0.9, color: 'error' }, { at: 0.75, color: 'warn' }];
    expect(PaintStyle.pick(0.5, thresholds, 'accent')).toBe('accent');
    expect(PaintStyle.pick(0.8, thresholds, 'accent')).toBe('warn');
    expect(PaintStyle.pick(0.95, thresholds, 'accent')).toBe('error');
  });
});

describe('Charts.line', () => {
  it('rises with ╯ and ╭ joined by │, then runs flat', () => {
    const lines = Charts.line([0, 0, 4, 4], 6, 5, axis).map(text);
    expect(lines).toEqual([
      '4┤  ╭─',
      ' │  │ ',
      '2┤  │ ',
      ' │  │ ',
      '0┤──╯ ',
      ' └────',
    ]);
  });

  it('sizes the axis to its longest label and adds end labels', () => {
    const lines = Charts.line([0, 1000], 10, 3, { format: (v: number): string => `${v}`, ends: ['a', 'z'] }).map(text);
    expect(lines.map((l: string) => (l.includes('┤') ? l.indexOf('┤') : l.indexOf('│'))).slice(0, 3)).toEqual([4, 4, 4]);
    expect(lines.every((l: string) => [...l].length === 10)).toBe(true);
    expect(lines.at(-1)).toBe('     a   z');
  });

  it('uses custom axis and label colors', () => {
    const lines = Charts.line([0, 1], 6, 2, { ...axis, axisColor: '#333', labelColor: 'muted' });
    expect(lines[0]?.[0]?.color).toBe('muted');
    expect(lines[0]?.[1]?.color).toBe('#333');
  });
});

describe('Charts.columns', () => {
  it('stacks blocks per value over an axis and x labels', () => {
    const lines = Charts.columns([2, 1], 2, { ...axis, labels: ['a', 'b'], barWidth: 1 }).map(text);
    expect(lines).toEqual([
      '2┤█   ',
      '0┤█ █ ',
      ' └────',
      '  a b',
    ]);
  });

  it('tops a bar with an eighth block', () => {
    const lines = Charts.columns([8, 1], 1, { ...axis, barWidth: 1 }).map(text);
    expect(lines[0]).toBe('8┤█ ▁ ');
  });

  it('colors bars per value', () => {
    const lines = Charts.columns([1, 2], 1, { ...axis, barWidth: 1, gap: 0, color: (v: number) => (v > 1 ? 'error' : 'ok') });
    expect(lines[0]?.slice(2)).toEqual([
      { text: '▄', color: 'ok' },
      { text: '█', color: 'error' },
    ]);
  });
});

describe('Charts.heat', () => {
  it('shades values two cells wide and dots empty cells', () => {
    const lines = Charts.heat([[0, 2, 4]], { rowLabels: ['mon'], columnLabels: new Map([[0, '00'], [2, '02']]) }).map(text);
    expect(lines).toEqual([
      '    00  02',
      'mon ··▒▒██',
    ]);
  });

  it('spreads a color list across shade levels', () => {
    const [line] = Charts.heat([[1, 4]], { colors: ['ok', 'warn', 'error', '#fff'], cellWidth: 1 });
    expect(line).toEqual([
      { text: '░', color: 'ok' },
      { text: '█', color: '#fff' },
    ]);
  });
});

describe('Charts.halfColumns', () => {
  it('packs two bars per cell in quadrant blocks', () => {
    const [layer] = Charts.halfColumns([4, 2, 1, 0], 2);
    expect(layer?.map(text)).toEqual([
      '▌ ',
      '█▖',
    ]);
  });

  it('returns one layer per color, each drawing only its bars', () => {
    const layers = Charts.halfColumns([2, 2], 1, { color: (_: number, i: number) => (i > 0 ? 'accent' : 'track') });
    expect(layers.map((l: Segment[][]) => l[0]?.[0])).toEqual([
      { text: '▌', color: 'track' },
      { text: '▐', color: 'accent' },
    ]);
  });

  it('pads an odd series on the left', () => {
    const [layer] = Charts.halfColumns([2], 1);
    expect(layer?.map(text)).toEqual(['▐']);
  });
});

describe('UsageStats.period', () => {
  const days = [{ cost: 4, tokens: 1e6 }, { cost: 0, tokens: 0 }, { cost: 2, tokens: 5e5 }];

  it('totals a trailing run of days with per-active-day rates', () => {
    expect(UsageStats.period(days, 2)).toEqual({
      days: 2,
      activeDays: 1,
      spend: 2,
      tokens: 5e5,
      spendPerActiveDay: 2,
      tokensPerActiveDay: 5e5,
      costPerMillion: 4,
      spendPerDay: 1,
    });
  });

  it('covers every day without a count', () => {
    expect(UsageStats.period(days).spend).toBe(6);
    expect(UsageStats.period([]).costPerMillion).toBe(0);
  });
});

describe('Charts hover', () => {
  it('finds the bar under a cell position, past the axis', () => {
    const opts = { ...axis, barWidth: 2, gap: 1 };
    expect(Charts.columnAt([5, 9], 2, opts, 0.5)).toBeUndefined();
    expect(Charts.columnAt([5, 9], 2, opts, 2.5)).toBe(0);
    expect(Charts.columnAt([5, 9], 2, opts, 5.2)).toBe(1);
    expect(Charts.columnAt([5, 9], 2, opts, 9)).toBeUndefined();
  });

  it('finds the half-cell bar under a position, skipping left padding', () => {
    expect(Charts.halfColumnAt(4, 1.2)).toBe(2);
    expect(Charts.halfColumnAt(4, 1.7)).toBe(3);
    expect(Charts.halfColumnAt(3, 0.2)).toBeUndefined();
    expect(Charts.halfColumnAt(3, 0.7)).toBe(0);
  });

  it('paints the highlighted index over the base color', () => {
    const color = Charts.highlight('track', 1, 'plain');
    expect(typeof color === 'function' && [color(0, 0), color(0, 1)]).toEqual(['track', 'plain']);
    expect(Charts.highlight('track', undefined, 'plain')).toBe('track');
  });
});

describe('UsageStats.dateOf', () => {
  it('counts back from today', () => {
    const date = UsageStats.dateOf(87, 90, new Date(2026, 11, 20));
    expect([date.getMonth(), date.getDate()]).toEqual([11, 18]);
  });
});

describe('Charts.spark', () => {
  it('scales blocks to the max and dots zeros', () => {
    expect(Charts.spark([0, 4, 8, 1], { color: '#a78bfa' })).toEqual([
      { text: '·', color: 'track' },
      { text: '▄█▁', color: '#a78bfa' },
    ]);
  });
});
