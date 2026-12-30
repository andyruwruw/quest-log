// Types
import type {
  ItemKind,
  StatusState,
} from '@quest-log/sdk';
import type { WorkStatus } from '../types/demo';

/**
 * Semantic text colors.
 */
export type Tone = 'muted' | 'accent' | 'ok' | 'warn' | 'error';

/**
 * Display formatting shared by pages.
 */
export class Format {
  private static readonly _TONE_CLASSES: Record<Tone, string> = {
    muted: 'text-foreground-muted',
    accent: 'text-status-running-foreground',
    ok: 'text-status-success-foreground',
    warn: 'text-status-warning-foreground',
    error: 'text-status-error-foreground',
  };

  private static readonly _KIND_TONES: Record<ItemKind, Tone> = {
    ask: 'warn',
    done: 'ok',
    note: 'muted',
    panel: 'accent',
    artifact: 'accent',
    link: 'accent',
  };

  private static readonly _STATE_TONES: Record<StatusState, Tone> = {
    ok: 'ok',
    warning: 'warn',
    error: 'error',
    running: 'accent',
    pending: 'warn',
    unknown: 'muted',
  };

  private static readonly _WORK_TONES: Record<WorkStatus, Tone> = {
    done: 'ok',
    running: 'accent',
    pending: 'warn',
    error: 'error',
  };

  /**
   * Text color class for a tone.
   *
   * @param {Tone} tone - Tone.
   * @returns {string} Class name.
   */
  static tone(tone: Tone): string {
    return Format._TONE_CLASSES[tone];
  }

  /**
   * Tone for an item kind.
   *
   * @param {ItemKind} kind - Item kind.
   * @returns {Tone} Tone.
   */
  static kindTone(kind: ItemKind): Tone {
    return Format._KIND_TONES[kind];
  }

  /**
   * Tone for a status row state.
   *
   * @param {StatusState} state - Status state.
   * @returns {Tone} Tone.
   */
  static stateTone(state: StatusState): Tone {
    return Format._STATE_TONES[state];
  }

  /**
   * Tone for a work status.
   *
   * @param {WorkStatus} status - Work status.
   * @returns {Tone} Tone.
   */
  static workTone(status: WorkStatus): Tone {
    return Format._WORK_TONES[status];
  }

  /**
   * Tone for a signed change, where up is good.
   *
   * @param {number} fraction - Change as a fraction.
   * @returns {Tone} Tone.
   */
  static deltaTone(fraction: number): Tone {
    return fraction >= 0 ? 'ok' : 'error';
  }

  /**
   * Short local time, such as `09:51`.
   *
   * @param {string} iso - ISO timestamp.
   * @returns {string} Formatted time.
   */
  static time(iso: string): string {
    return new Date(iso).toLocaleTimeString(
      [],
      { hour: '2-digit', minute: '2-digit', hour12: false },
    );
  }

  /**
   * Local date, such as `Dec 29, 2026`.
   *
   * @param {Date} date - Date.
   * @returns {string} Formatted date.
   */
  static shortDate(date: Date): string {
    return date.toLocaleDateString(
      'en-US',
      { month: 'short', day: 'numeric', year: 'numeric' },
    );
  }

  /**
   * UTC time in ISO 8601 form, such as `18:47Z`.
   *
   * @param {Date} date - Date.
   * @returns {string} Formatted time.
   */
  static utcTime(date: Date): string {
    return `${date.toISOString().slice(11, 16)}Z`;
  }

  /**
   * US dollars with cents.
   *
   * @param {number} value - Amount in USD.
   * @returns {string} Formatted amount.
   */
  static usd(value: number): string {
    return value.toLocaleString(
      'en-US',
      { style: 'currency', currency: 'USD' },
    );
  }

  /**
   * Signed percentage from a fraction, such as `+18%`.
   *
   * @param {number} fraction - Change as a fraction.
   * @returns {string} Formatted percentage.
   */
  static delta(fraction: number): string {
    const pct = Math.round(fraction * 100);
    return `${pct >= 0 ? '+' : ''}${pct}%`;
  }

  /**
   * Compact token count, such as `3.9M`.
   *
   * @param {number} value - Token count.
   * @returns {string} Formatted count.
   */
  static tokens(value: number): string {
    return value.toLocaleString(
      'en-US',
      { notation: 'compact', maximumFractionDigits: 1 },
    );
  }
}
