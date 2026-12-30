// Packages
import React from 'react';

// Local Imports
import NumberInput from '../../components/ui/controls/number-input';
import SegmentedControl from '../../components/ui/controls/segmented-control';
import Switch from '../../components/ui/controls/switch';
import TextField from '../../components/ui/controls/text-field';

// Types
import type {
  SettingDef,
  SettingValue,
} from '../../app/settings-schema';
import type { Segment } from '../../components/ui/controls/segmented-control';

/**
 * Props for the SettingControl component.
 */
interface SettingControlProps {
  /**
   * Setting to edit.
   */
  def: SettingDef;

  /**
   * Effective value.
   */
  value: SettingValue;

  /**
   * Saves a new value.
   */
  onChange: (value: SettingValue) => void;
}

/**
 * The control for a setting's type: a switch, a choice, a number, or text.
 *
 * @param {SettingControlProps} props - Component props.
 * @returns {React.JSX.Element} The rendered control.
 */
function SettingControl({
  def,
  value,
  onChange,
}: SettingControlProps): React.JSX.Element {
  switch (def.type) {
    case 'boolean':
      return (
        <Switch
          ariaLabel={def.label}
          checked={value === true}
          size='lg'
          onCheckedChange={onChange} />
      );
    case 'enum':
      return (
        <SegmentedControl
          label={def.label}
          segments={(def.options ?? []).map((option: string): Segment => ({ value: option, label: option }))}
          size='lg'
          value={String(value)}
          onChange={onChange} />
      );
    case 'number':
      return (
        <NumberInput
          className='w-40'
          max={def.max}
          min={def.min}
          snap='any'
          step={def.step}
          value={Number(value)}
          onChange={(next: number | null): void => onChange(next ?? def.default)} />
      );
    case 'string':
      return (
        <TextField
          className='w-64'
          value={String(value)}
          onChange={onChange} />
      );
  }
}

export default SettingControl;
