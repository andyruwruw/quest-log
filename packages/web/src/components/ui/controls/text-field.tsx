// Packages
import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  X,
} from 'lucide-react';

// Local Imports
import { useField } from '../forms/field';

/**
 * Props for the TextField component.
 */
export interface TextFieldProps {
  /**
   * Current value (controlled).
   */
  value: string;

  /**
   * Called with the NEW STRING (not the event) on input.
   */
  onChange?: (value: string) => void;

  /**
   * Input type. `password` adds a show/hide toggle.
   */
  type?: 'text' | 'password' | 'email' | 'number';

  /**
   * Visual variant: `filled` (surface fill) or `outline` (transparent).
   */
  variant?: 'filled' | 'outline';

  /**
   * Placeholder text.
   */
  placeholder?: string;


  /**
   * Icon rendered inside the box, before the input.
   */
  prependInnerIcon?: React.ReactNode;

  /**
   * Icon rendered inside the box, after the input.
   */
  appendInnerIcon?: React.ReactNode;

  /**
   * Node rendered OUTSIDE the box, before it (e.g. a leading select/button).
   */
  prependOuter?: React.ReactNode;

  /**
   * Node rendered OUTSIDE the box, after it (e.g. a submit button).
   */
  appendOuter?: React.ReactNode;

  /**
   * Shows an ✕ that clears the value.
   */
  clearable?: boolean;

  /**
   * Error state styling. Inside a Field, its `error` turns this on too.
   */
  error?: boolean;




  /**
   * Native `autocomplete` attribute.
   */
  autoComplete?: string;

  /**
   * Native `spellcheck` attribute.
   */
  spellCheck?: boolean;

  /**
   * Native `inputmode` hint for virtual keyboards.
   */
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];

  /**
   * Focuses the input on mount.
   */
  autoFocus?: boolean;

  /**
   * Whether a password field gets the show/hide toggle. Defaults to true.
   */
  revealable?: boolean;

  /**
   * Marks the field required.
   */
  required?: boolean;

  /**
   * Whether the field is disabled.
   */
  disabled?: boolean;

  /**
   * Whether the field is read-only.
   */
  readonly?: boolean;

  /**
   * Optional extra class names on the wrapper.
   */
  className?: string;
}

/**
 * Standard single-line text input with inner/outer slots, an outline variant,
 * a clear button, and a password show/hide toggle.
 *
 * @param {TextFieldProps} props - Component props.
 * @returns {React.JSX.Element} The rendered field.
 */
function TextField({
  value,
  onChange,
  type = 'text',
  variant = 'filled',
  placeholder,
  prependInnerIcon,
  appendInnerIcon,
  prependOuter,
  appendOuter,
  clearable = false,
  error = false,
  autoComplete,
  spellCheck,
  inputMode,
  autoFocus = false,
  revealable = true,
  required = false,
  disabled = false,
  readonly = false,
  className = '',
}: TextFieldProps): React.JSX.Element {
  const [reveal, setReveal] = useState(false);
  const field = useField();
  const isPassword = type === 'password';
  const inputType = isPassword && reveal ? 'text' : type;
  const hasError = error || (field?.invalid ?? false);

  const box = (
    <div
      className={`flex flex-1 items-center gap-1.5 rounded-md border px-2.5 py-[0.4375rem] focus-within:border-brand focus-within:ring-1 focus-within:ring-ring data-[disabled]:opacity-40 ${
        variant === 'outline' ? 'bg-transparent' : 'bg-surface'
      } ${hasError ? 'border-danger' : 'border-border'}`.trim()}
      {...(disabled && { 'data-disabled': '' })}>
      {prependInnerIcon && <span className='inline-flex text-foreground-subtle'>{prependInnerIcon}</span>}
      <input
        id={field?.id}
        aria-describedby={field?.describedBy}
        aria-invalid={hasError || undefined}
        className='min-w-0 flex-1 border-none bg-transparent text-sm text-foreground outline-none placeholder:text-foreground-subtle'
        type={inputType}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readonly}
        autoComplete={autoComplete}
        spellCheck={spellCheck}
        inputMode={inputMode}
        autoFocus={autoFocus}
        required={required}
        onChange={(e: React.ChangeEvent<HTMLInputElement>): void => onChange?.(e.target.value)} />
      {clearable && value !== '' && !disabled && (
        <button type='button' aria-label='Clear' className='inline-flex text-foreground-subtle hover:text-foreground' onClick={(): void => onChange?.('')}>
          <X size={13} />
        </button>
      )}
      {isPassword && revealable && (
        <button type='button' aria-label={reveal ? 'Hide' : 'Show'} className='inline-flex text-foreground-subtle hover:text-foreground' onClick={(): void => setReveal((v: boolean): boolean => !v)}>
          {reveal ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      )}
      {appendInnerIcon && <span className='inline-flex text-foreground-subtle'>{appendInnerIcon}</span>}
    </div>
  );

  return (
    <div className={`flex flex-col ${className}`.trim()}>
      {prependOuter || appendOuter ? (
        <div className='flex items-center gap-1.5'>
          {prependOuter && <span className='inline-flex items-center text-foreground-subtle'>{prependOuter}</span>}
          {box}
          {appendOuter && <span className='inline-flex items-center text-foreground-subtle'>{appendOuter}</span>}
        </div>
      ) : (
        box
      )}
    </div>
  );
}

export default TextField;
