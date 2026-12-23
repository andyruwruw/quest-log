// Packages
import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * One tab.
 */
export interface TextTab {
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
 * Props for the TextTabs component.
 */
interface TextTabsProps {
  /**
   * Tabs, left to right.
   */
  tabs: readonly TextTab[];
}

/**
 * Builds the class string for one tab.
 *
 * @param {{ isActive: boolean }} state - Router link state.
 * @returns {string} Class names.
 */
const tabClass = ({ isActive }: { isActive: boolean }): string => (isActive ? 'text-foreground' : 'text-foreground-subtle');

/**
 * A line of tabs across the top of a page, the current one brighter. Tabs
 * are cursor rows: left and right move between them.
 *
 * @param {TextTabsProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tabs.
 */
function TextTabs({ tabs }: TextTabsProps): React.JSX.Element {
  return (
    <nav
      aria-label='Tabs'
      data-tabs
      className='flex h-cell gap-cells-2 whitespace-pre pb-[var(--ql-cell-height)] box-content'>
      {tabs.map((tab: TextTab): React.JSX.Element => (
        <NavLink
          key={tab.id}
          data-row
          data-tab
          className={tabClass}
          data-testid={`tab-${tab.id}`}
          tabIndex={-1}
          to={tab.path}>
          {tab.title.toLowerCase()}
        </NavLink>
      ))}
    </nav>
  );
}

export default TextTabs;
