// Packages
import React, {
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Minus,
  Plus,
} from 'lucide-react';

// Local Imports
import { useField } from '../forms/field';

/**
 * What a typed number that falls between steps becomes: the nearest step,
 * the step below, the step above, or left as typed.
 */
export type NumberSnap = 'nearest' | 'down' | 'up' | 'any';

/**
 * Props for the NumberInput component.
 */
export interface NumberInputProps {
  /**
   * Current value, or null when empty. Leave unset (with `defaultValue`)
   * to let the field keep its own value.
   */
  value?: number | null;

  /**
   * Starting value when `value` is unset. Defaults to empty.
   */
  defaultValue?: number | null;

  /**
   * Called with the committed value (snapped, clamped to min/max), or null
   * when cleared.
   */
  onChange?: (value: number | null) => void;

  /**
   * Minimum value. Steps are counted from here (min 5, step 10: 5, 15, 25).
   */
  min?: number;

  /**
   * Maximum value.
   */
  max?: number;

  /**
   * Step for the buttons and arrow keys (Shift multiplies it by 10). Steps
   * always land on the grid from `min` (or 0): step 10 gives 0, 10, 20,
   * never 5, 15 after a typed 5. Defaults to 1.
   */
  step?: number;

  /**
   * What a typed value between steps becomes. Defaults to 'nearest'.
   */
  snap?: NumberSnap;

  /**
   * Where the first step lands when the field is empty (snapped to the
   * grid). Defaults to `min`, else 0.
   */
  stepFrom?: number;


  /**
   * Unit shown after the number inside the field ("ms", "GB", "%").
   */
  suffix?: string;

  /**
   * Placeholder when empty.
   */
  placeholder?: string;

  /**
   * Whether the field is disabled.
   */
  disabled?: boolean;

  /**
   * Error state styling. Inside a Field, its `error` turns this on too.
   */
  error?: boolean;


  /**
   * Optional extra class names on the outer wrapper.
   */
  className?: string;
}

/**
 * Step-grid math: values on the grid are `base + k * step`.
 */
export class NumberSteps {
  /**
   * Decimal places in a number (0.25 -> 2), so results don't pick up float
   * noise like 0.30000000000000004.
   *
   * @param {number} n - A number.
   * @returns {number} Decimal places.
   */
  static decimals(n: number): number {
    const s = String(n);
    return s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
  }

  /**
   * @param {number} n - A value.
   * @param {number} base - Grid origin.
   * @param {number} step - Grid spacing.
   * @returns {number} Steps from the origin, with float noise trimmed.
   */
  static index(n: number, base: number, step: number): number {
    return Math.round(((n - base) / step) * 1e9) / 1e9;
  }

  /**
   * @param {number} k - Steps from the origin.
   * @param {number} base - Grid origin.
   * @param {number} step - Grid spacing.
   * @returns {number} The grid value.
   */
  static at(k: number, base: number, step: number): number {
    return Number((base + k * step).toFixed(Math.max(NumberSteps.decimals(step), NumberSteps.decimals(base))));
  }

  /**
   * @param {number} n - A typed value.
   * @param {number} base - Grid origin.
   * @param {number} step - Grid spacing.
   * @param {NumberSnap} mode - How to fit it to the grid.
   * @returns {number} The fitted value.
   */
  static snap(n: number, base: number, step: number, mode: NumberSnap): number {
    if (mode === 'any') return n;
    const k = NumberSteps.index(n, base, step);
    const round = mode === 'down' ? Math.floor : mode === 'up' ? Math.ceil : Math.round;
    return NumberSteps.at(round(k), base, step);
  }

  /**
   * The grid value `count` steps away, moving from on or between steps.
   *
   * @param {number} n - Current value.
   * @param {number} base - Grid origin.
   * @param {number} step - Grid spacing.
   * @param {number} count - Signed steps to move.
   * @returns {number} The next grid value.
   */
  static move(n: number, base: number, step: number, count: number): number {
    const k = NumberSteps.index(n, base, step);
    return NumberSteps.at(count > 0 ? Math.floor(k) + count : Math.ceil(k) + count, base, step);
  }
}

/**
 * Numeric field with decrement/increment buttons, styled and sized to match
 * TextField (36px). Typing is free-form while focused and commits on blur or
 * Enter (which also leaves the field; Escape reverts and leaves).
 * ArrowUp/ArrowDown step, Shift steps by 10x. Steps stay on the grid from
 * `min` (or 0); typed values snap per `snap` and clamp to min/max. Buttons
 * disable at the bounds.
 *
 * @param {NumberInputProps} props - Component props.
 * @returns {React.JSX.Element} The rendered field.
 */
function NumberInput({
  value: controlled,
  defaultValue = null,
  onChange,
  min,
  max,
  step = 1,
  snap = 'nearest',
  stepFrom,
  suffix,
  placeholder,
  disabled = false,
  error = false,
  className = '',
}: NumberInputProps): React.JSX.Element {
  const [own, setOwn] = useState<number | null>(defaultValue);
  const value = controlled === undefined ? own : controlled;
  const [draft, setDraft] = useState(value === null ? '' : String(value));
  const base = min ?? 0;
  const reverting = useRef(false);
  const field = useField();
  const hasError = error || (field?.invalid ?? false);

  useEffect((): void => {
    setDraft(value === null ? '' : String(value));
  }, [value]);

  /**
   * @param {number | null} next - The value to keep and report.
   */
  const set = (next: number | null): void => {
    setDraft(next === null ? '' : String(next));
    setOwn(next);
    onChange?.(next);
  };

  /**
   * @param {number} n - Raw number.
   * @returns {number} The number clamped to min/max.
   */
  const clamp = (n: number): number => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

  /**
   * Parses the draft and commits it (or resets the draft if unparseable).
   */
  const commit = (): void => {
    if (reverting.current) {
      reverting.current = false;
      setDraft(value === null ? '' : String(value));
      return;
    }
    const trimmed = draft.trim();
    if (trimmed === '') {
      if (value !== null) set(null);
      return;
    }
    const n = Number(trimmed);
    if (Number.isNaN(n)) {
      setDraft(value === null ? '' : String(value));
      return;
    }
    const next = clamp(NumberSteps.snap(n, base, step, snap));
    if (next === value) setDraft(String(next));
    else set(next);
  };

  /**
   * Steps along the grid from the typed number (or the value); from
   * empty, lands on `stepFrom`.
   *
   * @param {number} dir - +1 or -1.
   * @param {number} factor - Step multiplier.
   */
  const bump = (dir: number, factor = 1): void => {
    const typed = draft.trim() === '' ? null : Number(draft);
    const from = typed === null || Number.isNaN(typed) ? value : typed;
    const next = from === null
      ? NumberSteps.snap(stepFrom ?? base, base, step, 'nearest')
      : NumberSteps.move(from, base, step, dir * factor);
    set(clamp(next));
  };

  const atMin = value !== null && min !== undefined && value <= min;
  const atMax = value !== null && max !== undefined && value >= max;
  const stepBtn = 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-foreground-muted bg-transparent border-none cursor-pointer hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div
      className={`flex h-9 items-center gap-1 rounded-md border bg-surface px-1.5 focus-within:border-brand focus-within:ring-1 focus-within:ring-ring ${hasError ? 'border-danger' : 'border-border'} ${disabled ? 'opacity-40' : ''} ${className}`.trim()}>
      <button
        type='button'
        aria-label='Decrease'
        tabIndex={-1}
        className={stepBtn}
        disabled={disabled || atMin}
        onClick={(): void => bump(-1)}>
        <Minus size={13} />
      </button>
      <input
        type='text'
        inputMode='decimal'
        id={field?.id}
        aria-describedby={field?.describedBy}
        role='spinbutton'
        aria-invalid={hasError || undefined}
        aria-valuenow={value ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        className='min-w-0 flex-1 border-none bg-transparent text-center text-sm tabular-nums text-foreground outline-none placeholder:text-foreground-subtle'
        value={draft}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e: React.ChangeEvent<HTMLInputElement>): void => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>): void => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            reverting.current = true;
            e.currentTarget.blur();
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            bump(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : 1);
          }
        }} />
      {suffix && <span className='shrink-0 text-xs text-foreground-subtle'>{suffix}</span>}
      <button
        type='button'
        aria-label='Increase'
        tabIndex={-1}
        className={stepBtn}
        disabled={disabled || atMax}
        onClick={(): void => bump(1)}>
        <Plus size={13} />
      </button>
    </div>
  );
}

export default NumberInput;
