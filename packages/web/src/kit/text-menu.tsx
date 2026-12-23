// Packages
import React from 'react';
import { Link } from 'react-router-dom';

/**
 * One menu entry.
 */
export interface TextMenuItem {
  /**
   * Stable id.
   */
  id: string;

  /**
   * Label.
   */
  title: string;

  /**
   * Route the entry opens.
   */
  path: string;
}

/**
 * Props for the TextMenu component.
 */
interface TextMenuProps {
  /**
   * Entries, top to bottom.
   */
  items: readonly TextMenuItem[];

  /**
   * Id of the open entry, shown brighter.
   */
  currentId?: string;

  /**
   * Test id put on every entry.
   */
  testId?: string;
}

/**
 * A list of links, one line each, the open one brighter. Entries are cursor
 * rows: Enter or a second click opens one.
 *
 * @param {TextMenuProps} props - Component props.
 * @returns {React.JSX.Element} The rendered menu.
 */
function TextMenu({
  items,
  currentId,
  testId,
}: TextMenuProps): React.JSX.Element {
  return (
    <div>
      {items.map((item: TextMenuItem): React.JSX.Element => (
        <Link
          key={item.id}
          data-row
          aria-current={item.id === currentId ? 'true' : undefined}
          className={`block h-cell overflow-hidden whitespace-pre ${item.id === currentId ? 'text-foreground' : 'text-foreground-subtle'}`}
          data-testid={testId}
          tabIndex={-1}
          to={item.path}>
          {item.title}
        </Link>
      ))}
    </div>
  );
}

export default TextMenu;
