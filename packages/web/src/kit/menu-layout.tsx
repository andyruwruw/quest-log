// Packages
import React from 'react';

/**
 * Props for the MenuLayout component.
 */
interface MenuLayoutProps {
  /**
   * The page's menu, shown in a narrow column on the left.
   */
  menu: React.ReactNode;

  /**
   * What the menu opened, filling the rest of the width.
   */
  children: React.ReactNode;
}

/**
 * A page split into a 20-cell menu column on the left and its content on
 * the right.
 *
 * @param {MenuLayoutProps} props - Component props.
 * @returns {React.JSX.Element} The rendered layout.
 */
function MenuLayout({
  menu,
  children,
}: MenuLayoutProps): React.JSX.Element {
  return (
    <div className='grid grid-cols-[calc(var(--ql-cell-width)*20)_minmax(0,1fr)] gap-cells-4'>
      <div className='min-w-0'>{menu}</div>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

export default MenuLayout;
