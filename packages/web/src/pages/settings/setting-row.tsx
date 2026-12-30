// Packages
import React, { useRef } from 'react';

// Local Imports
import Button from '../../components/ui/controls/button';
import SettingControl from './setting-control';

// Types
import type {
  SettingDef,
  SettingValue,
} from '../../app/settings-schema';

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
 * One setting: label and description beside its control, with a Reset button
 * once changed. The control works directly. Opening the row (Enter, or a
 * second click) flips a switch, steps a choice to its next option, or moves
 * into a number or text field, where Enter or Escape comes back. Delete
 * restores the default.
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
      row.current?.querySelector('input')?.select();
    }
  };

  /**
   * Whether an event came from a text field rather than the row or a button.
   */
  const fromField = (e: React.SyntheticEvent): boolean => e.target instanceof HTMLInputElement;

  return (
    <div
      ref={row}
      data-row
      className='flex min-h-[3.2rem] flex-wrap items-center justify-between gap-x-lg gap-y-xsm px-lg py-xsm'
      data-setting={def.key}
      data-testid='setting'
      tabIndex={-1}
      title={def.key}
      onClick={(e: React.MouseEvent): void => {
        if (!(e.target as Element).closest('[data-control]') && (window.getSelection()?.isCollapsed ?? true)) {
          activate();
        }
      }}
      onKeyDown={(e: React.KeyboardEvent): void => {
        if (e.key === 'Delete' && e.target === row.current) {
          onReset();
        } else if (fromField(e) && (e.key === 'Enter' || e.key === 'Escape')) {
          row.current?.focus();
        }
      }}>
      <div className='min-w-0 flex-1 basis-48'>
        <div className='flex min-h-[1.875rem] items-center gap-xsm text-lg font-medium'>
          {def.label}
          {modified && (
            <span data-control>
              <Button
                variant='ghost'
                onClick={(): void => {
                  onReset();
                  row.current?.focus();
                }}>
                Reset
              </Button>
            </span>
          )}
        </div>
        <div className='text-sm text-foreground-muted'>
          {def.description}
        </div>
      </div>
      <div
        data-control
        className='flex shrink-0'
        onClick={(e: React.MouseEvent): void => {
          if (!fromField(e)) {
            row.current?.focus();
          }
        }}>
        <SettingControl
          def={def}
          value={value}
          onChange={onChange} />
      </div>
    </div>
  );
}

export default SettingRow;
