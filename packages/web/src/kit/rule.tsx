// Packages
import React from 'react';

/**
 * Props for the Rule component.
 */
interface RuleProps {
  /**
   * Text before the rule, such as a corner or junction.
   */
  start?: string;
}

/**
 * A `─` rule that fills the rest of its flex line, cut at the edge.
 *
 * @param {RuleProps} props - Component props.
 * @returns {React.JSX.Element} The rendered rule.
 */
function Rule({ start = '' }: RuleProps): React.JSX.Element {
  return (
    <span
      aria-hidden='true'
      className='min-w-0 flex-1 select-none overflow-hidden whitespace-pre text-border'>
      {start}
      {'─'.repeat(1000)}
    </span>
  );
}

export default Rule;
