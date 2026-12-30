// Packages
import React from 'react';

/**
 * Props for the EmptyNote component.
 */
interface EmptyNoteProps {
  /**
   * What to say.
   */
  children: React.ReactNode;
}

/**
 * A line in the middle of a page or panel that has nothing to show.
 *
 * @param {EmptyNoteProps} props - Component props.
 * @returns {React.JSX.Element} The rendered note.
 */
function EmptyNote({ children }: EmptyNoteProps): React.JSX.Element {
  return (
    <p
      className='m-0 flex h-full min-h-32 flex-1 items-center justify-center p-lg text-center text-xl text-foreground-muted'
      data-testid='empty-note'>
      {children}
    </p>
  );
}

export default EmptyNote;
