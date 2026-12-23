// Types
import type {
  ItemKind,
  StatusState,
} from '@quest-log/sdk';
import type { WorkStatus } from '../types/demo';

/**
 * Semantic text colors.
 */
export type Tone = 'plain' | 'muted' | 'subtle' | 'line' | 'track' | 'accent' | 'ok' | 'warn' | 'error';

/**
 * Display formatting shared by pages.
 */
export class Format {
  private static readonly _TONE_CLASSES: Record<Tone, string> = {
    plain: 'text-foreground',
    muted: 'text-foreground-muted',
    subtle: 'text-foreground-subtle',
    line: 'text-border',
    track: 'text-border',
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
   * Whether a string names a theme tone.
   *
   * @param {string} value - Candidate.
   * @returns {boolean} True for a tone.
   */
  static isTone(value: string): value is Tone {
    return Object.hasOwn(Format._TONE_CLASSES, value);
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
   * Time since a moment in its largest whole unit: `now`, `12m`, `3h`,
   * `2d`, or `5w`.
   *
   * @param {string} iso - ISO timestamp.
   * @param {Date} [now] - Current time.
   * @returns {string} Formatted age.
   */
  static ago(iso: string, now: Date = new Date()): string {
    const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
    if (minutes < 1) {
      return 'now';
    }
    if (minutes < 60) {
      return `${minutes}m`;
    }
    if (minutes < 60 * 24) {
      return `${Math.floor(minutes / 60)}h`;
    }
    const days = Math.floor(minutes / (60 * 24));
    return days < 14 ? `${days}d` : `${Math.floor(days / 7)}w`;
  }

  /**
   * A count with its noun, plural unless one, such as `1 ask` or `3 asks`.
   *
   * @param {number} n - Count.
   * @param {string} noun - Singular noun.
   * @returns {string} Formatted count.
   */
  static count(n: number, noun: string): string {
    return `${n} ${n === 1 ? noun : `${noun}s`}`;
  }

  /**
   * Local date as `DD-MM-YY`, such as `19-12-26`.
   *
   * @param {Date} date - Date.
   * @returns {string} Formatted date.
   */
  static shortDate(date: Date): string {
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${pad(date.getFullYear() % 100)}`;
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
