// Packages
import React from 'react';

/**
 * A one-cell-wide column of `│`, one per line, filling its parent's height
 * and cut at the bottom edge so it meets the border line below.
 *
 * @returns {React.JSX.Element} The rendered column.
 */
function VRule(): React.JSX.Element {
  return (
    <div
      aria-hidden='true'
      className='w-cell shrink-0 select-none overflow-hidden whitespace-pre text-border'>
      {'│\n'.repeat(200)}
    </div>
  );
}

export default VRule;
