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
 * Builds the class string for one nav button. The `before` box reaches half
 * way across the gaps, so taps between two buttons still land.
 *
 * @param {{ isActive: boolean }} state - Router link state.
 * @returns {string} Class names.
 */
const linkClass = ({ isActive }: { isActive: boolean }): string => {
  const tone = isActive
    ? 'bg-[image:var(--arw-fader-panel)] font-semibold text-foreground shadow-[shadow:var(--arw-fader-panel-shadow)] ring-1 ring-[color:var(--arw-fader-edge)]'
    : 'text-foreground-muted hover:bg-muted hover:text-foreground';
  return `relative flex h-nav-item shrink-0 items-center gap-sm rounded-md px-sm text-base before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] ${tone}`;
};

/**
 * The column of page buttons down the left edge.
 *
 * @param {NavRailProps} props - Component props.
 * @returns {React.JSX.Element} The rendered nav.
 */
function NavRail({ pages }: NavRailProps): React.JSX.Element {
  return (
    <nav
      aria-label='Pages'
      className='flex flex-col gap-sm'>
      {pages.map(({
        id,
        title,
        path,
        icon: Icon,
      }: PageEntry): React.JSX.Element => (
        <NavLink
          key={id}
          data-nav
          className={linkClass}
          data-testid={`nav-${id}`}
          to={path}>
          <Icon size={22} />
          {title}
        </NavLink>
      ))}
    </nav>
  );
}

export default NavRail;
