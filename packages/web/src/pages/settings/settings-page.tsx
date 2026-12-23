// Packages
import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import SettingRow from './setting-row';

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
   * Heading, such as `tabs › visibility`.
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
    const heading = `${section.title} › ${sub.title}`.toLowerCase();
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
 * VS Code-style settings: a search line, sections and subsections of
 * labelled controls, and the resulting settings.json beside them. `/`
 * jumps to search.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function SettingsPage(): React.JSX.Element {
  const {
    sections,
    overrides,
    get,
    set,
    reset,
  } = useSettings();
  const input = useRef<HTMLInputElement>(null);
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
          input.current?.focus();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return (): void => window.removeEventListener('keydown', onKeyDown);
    },
    [],
  );

  const matches = search(sections, query);
  const json = JSON.stringify(overrides, null, 2).split('\n');

  return (
    <div className='grid grid-cols-[3fr_1fr] gap-cells-4'>
      <div className='min-w-0'>
        <label className='mb-[var(--ql-cell-height)] flex h-cell whitespace-pre'>
          <span className='text-foreground-subtle'>
            {'search  '}
          </span>
          <input
            ref={input}
            data-cursor-top
            className='h-cell min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-subtle focus:bg-muted'
            data-testid='settings-search'
            placeholder='type to filter, / to focus'
            value={query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>): void => setQuery(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>): void => {
              if (e.key === 'ArrowDown' || e.key === 'Enter') {
                e.preventDefault();
                document.querySelector<HTMLElement>('[data-setting]')?.focus();
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                document.querySelector<HTMLElement>('[data-nav][aria-current="page"]')?.focus();
              } else if (e.key === 'Escape') {
                setQuery('');
              }
            }} />
        </label>
        {matches.length === 0 && <TextLine>{`no settings match "${query}"`}</TextLine>}
        {matches.map((match: Match): React.JSX.Element => (
          <TextBlock
            key={match.heading}
            label={match.heading}>
            {match.settings.map((def: SettingDef): React.JSX.Element => (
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
      <TextBlock label='settings.json'>
        <div data-testid='settings-json'>
          {json.map((line: string, i: number): React.JSX.Element => (
            <div
              key={i}
              className='h-cell whitespace-pre text-foreground-muted'>
              {line}
            </div>
          ))}
        </div>
      </TextBlock>
    </div>
  );
}
