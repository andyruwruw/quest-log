// Packages
import React, {
  useRef,
  useState,
} from 'react';

// Local Imports
import { Glyphs } from '../../helpers/glyphs';

// Types
import type {
  SettingDef,
  SettingValue,
} from '../../app/settings-schema';

/**
 * Width of the control column, in cells.
 */
const CONTROL_WIDTH = 12;

/**
 * Width of the label column, in cells.
 */
const LABEL_WIDTH = 16;

/**
 * Props for the SettingRow component.
 */
interface SettingRowProps {
  /**
   * Setting to show.
   */
  def: SettingDef;

  /**
   * Effective value.
   */
  value: SettingValue;

  /**
   * Whether the user has overridden the default.
   */
  modified: boolean;

  /**
   * Saves a new value.
   */
  onChange: (value: SettingValue) => void;

  /**
   * Restores the default.
   */
  onReset: () => void;
}

/**
 * The control text for a value: `[x]`, `‹ 24h ›`, or `[ 13 ]`.
 *
 * @param {SettingDef} def - Setting.
 * @param {SettingValue} value - Value.
 * @returns {string} Control text.
 */
const controlText = (def: SettingDef, value: SettingValue): string => {
  if (def.type === 'boolean') {
    return value ? '[x]' : '[ ]';
  }
  if (def.type === 'enum') {
    return `‹ ${String(value)} ›`;
  }
  return `[ ${String(value)} ]`;
};

/**
 * One setting on one line: a modified marker, the control, the label, and
 * the description. Opening the row (Enter, or a second click) flips a
 * checkbox, steps an enum to its next option, or edits a number or text in
 * place (Enter saves, Escape cancels). Delete restores the default.
 *
 * @param {SettingRowProps} props - Component props.
 * @returns {React.JSX.Element} The rendered row.
 */
function SettingRow({
  def,
  value,
  modified,
  onChange,
  onReset,
}: SettingRowProps): React.JSX.Element {
  const row = useRef<HTMLDivElement>(null);
  const [
    draft,
    setDraft,
  ] = useState<string | null>(null);

  /**
   * Applies the row's open action for its control type.
   */
  const activate = (): void => {
    if (def.type === 'boolean') {
      onChange(!value);
    } else if (def.type === 'enum') {
      const options = def.options ?? [];
      onChange(options[(options.indexOf(String(value)) + 1) % options.length] ?? def.default);
    } else {
      setDraft(String(value));
    }
  };

  /**
   * Saves the draft when it parses, then returns the cursor to the row.
   */
  const commit = (): void => {
    if (draft !== null) {
      if (def.type === 'number') {
        const n = Number(draft);
        if (draft.trim() !== '' && Number.isFinite(n)) {
          onChange(Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, n)));
        }
      } else {
        onChange(draft);
      }
    }
    setDraft(null);
    row.current?.focus();
  };

  return (
    <div
      ref={row}
      data-row
      className='flex h-cell whitespace-pre'
      data-setting={def.key}
      data-testid='setting'
      tabIndex={-1}
      onClick={(): void => {
        if (draft === null && (window.getSelection()?.isCollapsed ?? true)) {
          activate();
        }
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>): void => {
        if (e.key === 'Delete' && e.target === row.current) {
          onReset();
        }
      }}>
      <span className='shrink-0 text-status-running-foreground'>
        {modified ? '● ' : '  '}
      </span>
      {draft === null
        ? (
          <span className={`shrink-0 ${def.type === 'boolean' && !value ? 'text-foreground-subtle' : 'text-status-success-foreground'}`}>
            {Glyphs.fit(controlText(def, value), CONTROL_WIDTH)}
          </span>
        )
        : (
          <input
            autoFocus
            className='h-cell shrink-0 bg-muted px-0 text-foreground outline-none'
            data-testid='setting-input'
            style={{ width: `calc(var(--ql-cell-width) * ${CONTROL_WIDTH})` }}
            value={draft}
            onBlur={(): void => setDraft(null)}
            onChange={(e: React.ChangeEvent<HTMLInputElement>): void => setDraft(e.target.value)}
            onClick={(e: React.MouseEvent): void => e.stopPropagation()}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>): void => {
              e.stopPropagation();
              if (e.key === 'Enter') {
                commit();
              } else if (e.key === 'Escape') {
                setDraft(null);
                row.current?.focus();
              }
            }} />
        )}
      <span className='shrink-0 text-foreground'>
        {Glyphs.fit(def.label, LABEL_WIDTH)}
      </span>
      <span className='min-w-0 flex-1 overflow-hidden text-ellipsis text-foreground-muted'>
        {def.description}
      </span>
      <span className='shrink-0 text-foreground-subtle'>
        {`  ${def.key}`}
      </span>
    </div>
  );
}

export default SettingRow;
