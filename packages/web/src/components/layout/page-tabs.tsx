// Packages
import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * One tab.
 */
export interface PageTab {
  /**
   * Stable id, also used in test ids.
   */
  id: string;

  /**
   * Label.
   */
  title: string;

  /**
   * Route path.
   */
  path: string;
}

/**
 * Props for the PageTabs component.
 */
interface PageTabsProps {
  /**
   * Tabs, left to right.
   */
  tabs: readonly PageTab[];
}

/**
 * Builds the class string for one tab.
 *
 * @param {{ isActive: boolean }} state - Router link state.
 * @returns {string} Class names.
 */
const tabClass = ({ isActive }: { isActive: boolean }): string => {
  const tone = isActive
    ? 'bg-[image:var(--arw-fader-panel)] text-foreground shadow-[shadow:var(--arw-fader-panel-shadow)] ring-1 ring-[color:var(--arw-fader-edge)]'
    : 'text-foreground-muted hover:text-foreground';
  return `inline-flex items-center rounded-sm px-lg text-base font-medium ${tone}`;
};

/**
 * Links across the top of a page, drawn like the kit's SegmentedControl.
 * Tabs are cursor rows: left and right move between them.
 *
 * @param {PageTabsProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tabs.
 */
function PageTabs({ tabs }: PageTabsProps): React.JSX.Element {
  return (
    <nav
      aria-label='Tabs'
      className='inline-flex h-[2.8rem] items-stretch rounded-md border border-[color:var(--arw-fader-edge)] bg-[color:var(--arw-fader-inset)] p-0.5'>
      {tabs.map((tab: PageTab): React.JSX.Element => (
        <NavLink
          key={tab.id}
          data-row
          data-tab
          className={tabClass}
          data-testid={`tab-${tab.id}`}
          tabIndex={-1}
          to={tab.path}>
          {tab.title}
        </NavLink>
      ))}
    </nav>
  );
}

export default PageTabs;
