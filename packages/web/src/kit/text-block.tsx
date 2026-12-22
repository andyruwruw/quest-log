// Packages
import React from 'react';

// Local Imports
import Rule from './rule';

/**
 * Props for the TextBlock component.
 */
interface TextBlockProps {
  /**
   * Label shown in the rule above the content.
   */
  label: string;

  /**
   * Text at the right end of the rule line.
   */
  aside?: React.ReactNode;

  /**
   * Block content.
   */
  children: React.ReactNode;
}

/**
 * A `── label ─── aside ──` rule line over a run of text lines, then one blank line.
 *
 * @param {TextBlockProps} props - Component props.
 * @returns {React.JSX.Element} The rendered block.
 */
function TextBlock({
  label,
  aside,
  children,
}: TextBlockProps): React.JSX.Element {
  return (
    <section className='min-w-0 pb-[var(--ql-cell-height)]'>
      <h2 className='flex h-cell overflow-hidden whitespace-pre text-border'>
        <span className='shrink-0'>
          {'── '}
          <span className='text-foreground-muted'>{label}</span>
          {' '}
        </span>
        <Rule />
        {aside !== undefined && (
          <span className='shrink-0'>
            {' '}
            {aside}
            {' ──'}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}

export default TextBlock;
