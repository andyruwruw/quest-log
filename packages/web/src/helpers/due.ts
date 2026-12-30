// Local Imports
import { Format } from './format';

// Types
import type { Tone } from './format';

/**
 * Milliseconds in a day.
 */
const DAY_MS = 86_400_000;

/**
 * Wording and color for deadlines. Dates are plain `YYYY-MM-DD` strings in
 * local time.
 */
export class Due {
  /**
   * The local date.
   *
   * @param {Date} now - Current time.
   * @returns {string} Date as `YYYY-MM-DD`.
   */
  static today(now: Date = new Date()): string {
    return now.toLocaleDateString('sv-SE');
  }

  /**
   * A deadline in words when it is close or missed, otherwise its date.
   *
   * @param {string} due - Deadline.
   * @param {string} today - Current date.
   * @returns {string} Label, such as `Tomorrow` or `2 days late`.
   */
  static label(due: string, today: string): string {
    const days = Due._daysUntil(due, today);
    if (days < 0) {
      return days === -1 ? '1 day late' : `${-days} days late`;
    }
    if (days <= 1) {
      return days === 0 ? 'Today' : 'Tomorrow';
    }
    return Due.date(due);
  }

  /**
   * The deadline's date, such as `Dec 29, 2026`.
   *
   * @param {string} due - Deadline.
   * @returns {string} Formatted date.
   */
  static date(due: string): string {
    return Format.shortDate(new Date(`${due}T00:00`));
  }

  /**
   * Color: an error once missed, a warning today and tomorrow.
   *
   * @param {string} due - Deadline.
   * @param {string} today - Current date.
   * @returns {Tone} Tone.
   */
  static tone(due: string, today: string): Tone {
    const days = Due._daysUntil(due, today);
    if (days < 0) {
      return 'error';
    }
    return days <= 1 ? 'warn' : 'muted';
  }

  /**
   * Whole days from today to a deadline, negative once it has passed.
   */
  private static _daysUntil(due: string, today: string): number {
    return (Date.parse(due) - Date.parse(today)) / DAY_MS;
  }
}

export default Due;
