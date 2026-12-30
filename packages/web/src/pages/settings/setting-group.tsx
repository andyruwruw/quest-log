// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import Card from '../../components/ui/primitives/card';
import SettingRow from './setting-row';

// Types
import type { SettingDef } from '../../app/settings-schema';

/**
 * Props for the SettingGroup component.
 */
interface SettingGroupProps {
  /**
   * Heading, such as `Usage: limit`.
   */
  title: string;

  /**
   * Settings, in display order.
   */
  settings: SettingDef[];
}

/**
 * A titled card of settings, each saved as it changes.
 *
 * @param {SettingGroupProps} props - Component props.
 * @returns {React.JSX.Element} The rendered group.
 */
function SettingGroup({
  title,
  settings,
}: SettingGroupProps): React.JSX.Element {
  const {
    overrides,
    get,
    set,
    reset,
  } = useSettings();

  return (
    <Card className='break-inside-avoid overflow-hidden pb-xsm'>
      <h2 className='m-0 px-lg pb-sm pt-lg text-2xl'>
        {title}
      </h2>
      <div className='flex flex-col divide-y divide-divider border-t border-divider'>
        {settings.map((def: SettingDef): React.JSX.Element => (
          <SettingRow
            key={def.key}
            def={def}
            modified={def.key in overrides}
            value={get(def.key) ?? def.default}
            onChange={(value): void => set(def.key, value)}
            onReset={(): void => reset(def.key)} />
        ))}
      </div>
    </Card>
  );
}

export default SettingGroup;
