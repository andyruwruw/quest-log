// Types
import type { SettingValue } from '../../app/settings-schema';
import type { Paint } from '../../helpers/paint';

/**
 * A usage period: its id, label, day count (all days when undefined), and
 * color.
 */
export interface Period {
  /**
   * Stable id, used in URLs and test ids.
   */
  id: string;

  /**
   * Label.
   */
  label: string;

  /**
   * Days in the period.
   */
  count?: number;

  /**
   * Color of the period's bars and totals.
   */
  color: Paint;
}

/**
 * The usage periods shown as cards and offered for the workspace table.
 */
export class UsagePeriods {
  /**
   * Periods, longest first: all time, the configured second period, 14
   * days, and 7 days.
   *
   * @param {SettingValue | undefined} second - `usage.periods.second`: `90d`, `30d`, or `mtd`.
   * @returns {Period[]} Periods.
   */
  static list(second: SettingValue | undefined): Period[] {
    return [
      { id: 'all-time', label: 'all time', color: '#a78bfa' },
      { ...UsagePeriods._second(second), color: '#4ade80' },
      { id: '14d', label: '14d', count: 14, color: '#60a5fa' },
      { id: '7d', label: '7d', count: 7, color: '#f472b6' },
    ];
  }

  /**
   * The second period for a setting value: the last 90 days, month to
   * date, or the last 30 days.
   *
   * @param {SettingValue | undefined} value - Setting value.
   * @returns {Omit<Period, 'color'>} Id, label, and day count.
   */
  private static _second(value: SettingValue | undefined): Omit<Period, 'color'> {
    if (value === '90d') {
      return { id: '90d', label: '90d', count: 90 };
    }
    if (value === 'mtd') {
      return { id: 'mtd', label: 'mtd', count: new Date().getDate() };
    }
    return { id: '30d', label: '30d', count: 30 };
  }
}
