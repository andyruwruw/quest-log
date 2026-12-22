// Packages
import React from 'react';

/**
 * Props for the TextLine component.
 */
interface TextLineProps {
  /**
   * Line text.
   */
  children: React.ReactNode;
}

/**
 * A single muted line, for loading and empty states.
 *
 * @param {TextLineProps} props - Component props.
 * @returns {React.JSX.Element} The rendered line.
 */
function TextLine({ children }: TextLineProps): React.JSX.Element {
  return (
    <p className='h-cell whitespace-pre text-foreground-muted'>
      {children}
    </p>
  );
}

export default TextLine;
