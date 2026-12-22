// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import TextBlock from '../../kit/text-block';
import SettingRow from '../settings/setting-row';

// Types
import type {
  SettingDef,
  SettingSection,
  SettingSubsection,
} from '../../app/settings-schema';

/**
 * The Usage section of Settings, in place.
 *
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageSettings(): React.JSX.Element {
  const {
    sections,
    overrides,
    get,
    set,
    reset,
  } = useSettings();
  const section = sections.find((s: SettingSection): boolean => s.title === 'Usage');

  return (
    <div className='max-w-[calc(var(--ql-cell-width)*120)]'>
      {section?.subsections.map((sub: SettingSubsection): React.JSX.Element => (
        <TextBlock
          key={sub.title}
          label={sub.title.toLowerCase()}>
          {sub.settings.map((def: SettingDef): React.JSX.Element => (
            <SettingRow
              key={def.key}
              def={def}
              modified={def.key in overrides}
              value={get(def.key) ?? def.default}
              onChange={(value): void => set(def.key, value)}
              onReset={(): void => reset(def.key)} />
          ))}
        </TextBlock>
      ))}
    </div>
  );
}

export default UsageSettings;
