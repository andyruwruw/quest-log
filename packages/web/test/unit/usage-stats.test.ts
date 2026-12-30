import {
  describe,
  expect,
  it,
} from 'vitest';

import { UsageStats } from '../../src/helpers/usage-stats';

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

describe('UsageStats.dateOf', () => {
  it('counts back from today', () => {
    const date = UsageStats.dateOf(87, 90, new Date(2026, 11, 20));
    expect([date.getMonth(), date.getDate()]).toEqual([11, 18]);
  });
});
