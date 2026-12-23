// Packages
import React from 'react';
import { NavLink } from 'react-router-dom';

// Types
import type { PageEntry } from '../../app/page-registry';

/**
 * Props for the NavTabs component.
 */
interface NavTabsProps {
  /**
   * Pages to list, in order.
   */
  pages: readonly PageEntry[];
}

/**
 * Builds the class string for one page tab.
 *
 * @param {{ isActive: boolean }} state - Router link state.
 * @returns {string} Class names.
 */
const tabClass = ({ isActive }: { isActive: boolean }): string => `block h-cell whitespace-pre ${isActive ? 'text-foreground' : 'text-foreground-subtle'}`;

/**
 * Page tabs for the top edge of the frame, the current one brighter. The
 * first click or tap selects a tab, the second opens it; left and right
 * open the neighbouring page.
 *
 * @param {NavTabsProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tabs.
 */
function NavTabs({ pages }: NavTabsProps): React.JSX.Element {
  return (
    <nav
      aria-label='Pages'
      className='flex shrink-0 gap-cells-2'>
      {pages.map((page: PageEntry): React.JSX.Element => (
        <NavLink
          key={page.id}
          data-nav
          className={tabClass}
          data-testid={`nav-${page.id}`}
          to={page.path}>
          {page.title.toLowerCase()}
        </NavLink>
      ))}
    </nav>
  );
}

export default NavTabs;
