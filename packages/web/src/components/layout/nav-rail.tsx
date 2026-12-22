// Packages
import React from 'react';
import { NavLink } from 'react-router-dom';

// Types
import type { PageEntry } from '../../app/page-registry';

/**
 * Props for the NavRail component.
 */
interface NavRailProps {
  /**
   * Pages to list, in order.
   */
  pages: readonly PageEntry[];
}

/**
 * Builds the class string for one nav link.
 *
 * @param {{ isActive: boolean }} state - Router link state.
 * @returns {string} Class names.
 */
const linkClass = ({ isActive }: { isActive: boolean }): string => {
  const tone = isActive ? 'text-foreground' : 'text-foreground-subtle';
  return `block h-cell whitespace-pre ${tone}`;
};

/**
 * Page list for the strip: one line of text per page, the current one
 * brighter.
 *
 * @param {NavRailProps} props - Component props.
 * @returns {React.JSX.Element} The rendered nav.
 */
function NavRail({ pages }: NavRailProps): React.JSX.Element {
  return (
    <nav
      aria-label='Pages'
      className='flex w-nav shrink-0 flex-col px-cell'>
      {pages.map((page: PageEntry): React.JSX.Element => (
        <NavLink
          key={page.id}
          data-nav
          className={linkClass}
          data-testid={`nav-${page.id}`}
          to={page.path}>
          {page.title.toLowerCase()}
        </NavLink>
      ))}
    </nav>
  );
}

export default NavRail;
