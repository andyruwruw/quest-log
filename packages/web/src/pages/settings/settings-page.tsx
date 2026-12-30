// Packages
import React, {
  useEffect,
  useRef,
  useState,
} from 'react';
import { Search } from 'lucide-react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import EmptyNote from '../../components/layout/empty-note';
import TextField from '../../components/ui/controls/text-field';
import Card from '../../components/ui/primitives/card';
import SettingGroup from './setting-group';

// Types
import type {
  SettingDef,
  SettingSection,
  SettingSubsection,
} from '../../app/settings-schema';

/**
 * A subsection narrowed to the settings that match a search.
 */
interface Match {
  /**
   * Heading, such as `Tabs: visibility`.
   */
  heading: string;

  /**
   * Matching settings.
   */
  settings: SettingDef[];
}

/**
 * Subsections with the settings whose section, subsection, label,
 * description, or key contain every search term.
 *
 * @param {SettingSection[]} sections - Sections.
 * @param {string} query - Search text.
 * @returns {Match[]} Non-empty matches, in order.
 */
const search = (sections: SettingSection[], query: string): Match[] => {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return sections.flatMap((section: SettingSection): Match[] => section.subsections.map((sub: SettingSubsection): Match => {
    const heading = `${section.title}: ${sub.title.toLowerCase()}`;
    return {
      heading,
      settings: sub.settings.filter((def: SettingDef): boolean => {
        const haystack = `${heading} ${def.label} ${def.description} ${def.key}`.toLowerCase();
        return terms.every((term: string): boolean => haystack.includes(term));
      }),
    };
  })).filter((match: Match): boolean => match.settings.length > 0);
};

/**
 * Every setting as cards of labelled controls, with search and the resulting
 * settings.json beside them. `/` jumps to search.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function SettingsPage(): React.JSX.Element {
  const {
    sections,
    overrides,
  } = useSettings();
  const searchBox = useRef<HTMLDivElement>(null);
  const [
    query,
    setQuery,
  ] = useState('');

  useEffect(
    (): () => void => {
      const onKeyDown = (e: KeyboardEvent): void => {
        const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
        if (e.key === '/' && !typing) {
          e.preventDefault();
          searchBox.current?.querySelector('input')?.focus();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return (): void => window.removeEventListener('keydown', onKeyDown);
    },
    [],
  );

  const matches = search(sections, query);

  return (
    <div className='grid gap-md lg:grid-cols-[minmax(0,1fr)_minmax(16rem,18%)]'>
      <div className='gap-md xl:columns-2 min-[2000px]:columns-3'>
        {matches.length === 0 && <EmptyNote>{`No settings match "${query}"`}</EmptyNote>}
        {matches.map((match: Match): React.JSX.Element => (
          <div
            key={match.heading}
            className='break-inside-avoid pb-md'>
            <SettingGroup
              settings={match.settings}
              title={match.heading} />
          </div>
        ))}
      </div>
      <div className='flex flex-col gap-md'>
        <div
          ref={searchBox}
          data-cursor-top
          data-testid='settings-search'
          onKeyDown={(e: React.KeyboardEvent): void => {
            if (e.key === 'ArrowDown' || e.key === 'Enter') {
              e.preventDefault();
              document.querySelector<HTMLElement>('[data-setting]')?.focus();
            } else if (e.key === 'Escape') {
              setQuery('');
            }
          }}>
          <TextField
            clearable
            placeholder='Search, / to focus'
            prependInnerIcon={<Search size={18} />}
            value={query}
            onChange={setQuery} />
        </div>
        <Card className='p-lg'>
          <h2 className='m-0 pb-sm text-2xl'>
            settings.json
          </h2>
          <pre
            className='m-0 whitespace-pre-wrap break-words font-mono text-sm text-foreground-muted'
            data-testid='settings-json'>
            {JSON.stringify(overrides, null, 2)}
          </pre>
        </Card>
      </div>
    </div>
  );
}
