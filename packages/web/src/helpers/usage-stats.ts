// Types
import type { DayUsage } from '../types/demo';

/**
 * Totals and rates for a run of days.
 */
export interface PeriodStats {
  /**
   * Days in the period.
   */
  days: number;

  /**
   * Days with any spend.
   */
  activeDays: number;

  /**
   * Spend in USD.
   */
  spend: number;

  /**
   * Token count.
   */
  tokens: number;

  /**
   * Spend per active day.
   */
  spendPerActiveDay: number;

  /**
   * Tokens per active day.
   */
  tokensPerActiveDay: number;

  /**
   * Spend per million tokens.
   */
  costPerMillion: number;

  /**
   * Spend per calendar day.
   */
  spendPerDay: number;
}

/**
 * Usage arithmetic over daily records.
 */
export class UsageStats {
  /**
   * Stats for the last `count` days, or all of them when `count` is
   * undefined.
   *
   * @param {DayUsage[]} days - Days, oldest first.
   * @param {number} [count] - Days to include, ending with the last.
   * @returns {PeriodStats} Stats.
   */
  static period(days: DayUsage[], count?: number): PeriodStats {
    const range = count === undefined ? days : days.slice(-count);
    const spend = range.reduce((sum: number, d: DayUsage): number => sum + d.cost, 0);
    const tokens = range.reduce((sum: number, d: DayUsage): number => sum + d.tokens, 0);
    const activeDays = range.filter((d: DayUsage): boolean => d.cost > 0).length;
    return {
      days: range.length,
      activeDays,
      spend,
      tokens,
      spendPerActiveDay: UsageStats._ratio(spend, activeDays),
      tokensPerActiveDay: UsageStats._ratio(tokens, activeDays),
      costPerMillion: UsageStats._ratio(spend, tokens / 1e6),
      spendPerDay: UsageStats._ratio(spend, range.length),
    };
  }

  /**
   * The date of entry `index` in a run of `count` days ending today.
   *
   * @param {number} index - Entry index, oldest first.
   * @param {number} count - Days in the run.
   * @param {Date} [today] - Today.
   * @returns {Date} Date.
   */
  static dateOf(index: number, count: number, today: Date = new Date()): Date {
    const date = new Date(today);
    date.setDate(date.getDate() - (count - 1 - index));
    return date;
  }

  /**
   * `a / b`, or 0 when `b` is 0.
   *
   * @param {number} a - Numerator.
   * @param {number} b - Denominator.
   * @returns {number} Ratio.
   */
  private static _ratio(a: number, b: number): number {
    return b > 0 ? a / b : 0;
  }
}
