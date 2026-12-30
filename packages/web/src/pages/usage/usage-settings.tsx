// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import SettingGroup from '../settings/setting-group';

// Types
import type {
  SettingSection,
  SettingSubsection,
} from '../../app/settings-schema';

/**
 * The Usage section of Settings, in place.
 *
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageSettings(): React.JSX.Element {
  const { sections } = useSettings();
  const section = sections.find((s: SettingSection): boolean => s.title === 'Usage');

  return (
    <div className='grid grid-cols-1 items-start gap-md lg:grid-cols-2 2xl:grid-cols-3'>
      {section?.subsections.map((sub: SettingSubsection): React.JSX.Element => (
        <SettingGroup
          key={sub.title}
          settings={sub.settings}
          title={sub.title} />
      ))}
    </div>
  );
}

export default UsageSettings;
