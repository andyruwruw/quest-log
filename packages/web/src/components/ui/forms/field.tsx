// Packages
import React, {
  createContext,
  useContext,
  useId,
} from 'react';

/**
 * What a Field tells the control inside it.
 */
export interface FieldState {
  /**
   * Id for the control's focusable element; the label points at it.
   */
  id: string;

  /**
   * Ids of the description and message lines, for `aria-describedby`.
   */
  describedBy?: string;

  /**
   * Whether the field has an error (the control draws its error state).
   */
  invalid: boolean;

  /**
   * The label as text, for controls that also need an accessible name.
   */
  label?: string;

  /**
   * Whether the field is marked required.
   */
  required: boolean;
}

/**
 * Props for the Field component.
 */
export interface FieldProps {
  /**
   * Label above the control (beside it with `layout='inline'`).
   */
  label?: React.ReactNode;

  /**
   * A dim line under the label. An empty string keeps the line's space, so
   * a field lines up with a described one beside it.
   */
  description?: React.ReactNode;

  /**
   * Helper text under the control (replaced by an `error` message).
   */
  hint?: React.ReactNode;

  /**
   * Error message under the control, or `true` for the error state with no
   * message. Either way the control inside draws its error border.
   */
  error?: string | boolean;

  /**
   * Adds a required marker after the label.
   */
  required?: boolean;

  /**
   * Badges beside the label.
   */
  badges?: React.ReactNode[];

  /**
   * `stacked` puts the label above the control; `inline` puts it beside.
   * Defaults to stacked.
   */
  layout?: 'stacked' | 'inline';

  /**
   * `plain` is bare chrome around the control; `card` is a bordered
   * settings row (bolder label, controls in a wrapping row, a reserved
   * error line) that the form-* components use. Defaults to plain.
   */
  variant?: 'plain' | 'card';

  /**
   * Optional extra class names on the outer wrapper.
   */
  className?: string;

  /**
   * The control(s). With `card`, extra nodes (a Save button) sit beside it.
   */
  children: React.ReactNode;
}

/**
 * The chrome props a component passes through to a Field (the form-*
 * components extend it).
 */
export type FieldChrome = Pick<FieldProps, 'label' | 'description' | 'hint' | 'error' | 'required' | 'badges'>;

const FieldContext = createContext<FieldState | null>(null);

/**
 * The enclosing Field's state, or null outside one. Controls use it to take
 * the label's id, describe themselves and draw the error state.
 *
 * @returns {FieldState | null} The field state.
 */
export function useField(): FieldState | null {
  return useContext(FieldContext);
}

/**
 * Wraps any input with a label, description, hint or error message, and
 * lays them out stacked, inline, or as a bordered settings row. The control
 * inside picks up the label link, `aria-describedby` and error border from
 * context, so `<Field label='Name' error='Required'><TextField /></Field>`
 * needs nothing else.
 *
 * @param {FieldProps} props - Component props.
 * @returns {React.JSX.Element} The rendered field.
 */
function Field({
  label,
  description,
  hint,
  error,
  required = false,
  badges = [],
  layout = 'stacked',
  variant = 'plain',
  className = '',
  children,
}: FieldProps): React.JSX.Element {
  const id = useId();
  const card = variant === 'card';
  const inline = layout === 'inline';
  const message = typeof error === 'string' ? error : undefined;
  const below = message ?? hint;
  const descriptionId = description !== undefined ? `${id}-description` : undefined;
  const messageId = below !== undefined ? `${id}-message` : undefined;
  const describedBy = [descriptionId, messageId].filter(Boolean).join(' ') || undefined;
  const state: FieldState = {
    id,
    describedBy,
    invalid: error !== undefined && error !== false,
    label: typeof label === 'string' ? label : undefined,
    required,
  };

  const head = (label || description !== undefined || badges.length > 0) && (
    <div className={`flex flex-col ${inline && !card ? 'w-40 shrink-0 pt-2' : ''} ${!inline && !card ? 'mb-1' : ''}`.trim()}>
      {(label || badges.length > 0) && (
        <div className='flex items-center gap-2'>
          {label && (
            <label
              htmlFor={id}
              className={card ? 'text-sm font-semibold text-foreground' : 'text-xs font-medium text-foreground-muted'}>
              {label}
              {required && <span aria-hidden className='ml-0.5 text-danger'>*</span>}
            </label>
          )}
          {badges.length > 0 && <span className='inline-flex gap-1'>{badges}</span>}
        </div>
      )}
      {description !== undefined && (
        <span id={descriptionId} className={`text-xs leading-[0.875rem] ${card ? 'text-foreground-muted' : 'text-foreground-subtle'}`}>
          {description || ' '}
        </span>
      )}
    </div>
  );

  const foot = (below !== undefined || card) && (
    <span
      id={messageId}
      className={`text-xs ${message !== undefined ? 'text-danger' : 'text-foreground-subtle'} ${card ? 'min-h-4' : ''}`.trim()}>
      {below}
    </span>
  );

  if (card) {
    return (
      <FieldContext.Provider value={state}>
        <div className={`flex flex-col gap-2 rounded-lg border border-border bg-surface px-4 py-3.5 ${className}`.trim()}>
          <div className={`flex gap-2 ${inline ? 'flex-row items-center justify-between' : 'flex-col'}`}>
            {head}
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              {children}
            </div>
          </div>
          {foot}
        </div>
      </FieldContext.Provider>
    );
  }

  return (
    <FieldContext.Provider value={state}>
      {inline ? (
        <div className={`flex items-start gap-3 ${className}`.trim()}>
          {head}
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            {children}
            {foot}
          </div>
        </div>
      ) : (
        <div className={`flex flex-col gap-1 ${className}`.trim()}>
          {head}
          {children}
          {foot}
        </div>
      )}
    </FieldContext.Provider>
  );
}

export default Field;
