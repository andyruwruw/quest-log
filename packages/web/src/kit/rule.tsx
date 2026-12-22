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

  /**
   * Fixed width in the sidebar's columns instead of filling the line.
   */
  nav?: boolean;
}

/**
 * A `─` rule that fills the rest of its flex line, cut at the edge, or
 * spans exactly the sidebar's width.
 *
 * @param {RuleProps} props - Component props.
 * @returns {React.JSX.Element} The rendered rule.
 */
function Rule({
  start = '',
  nav = false,
}: RuleProps): React.JSX.Element {
  return (
    <span
      aria-hidden='true'
      className={`select-none overflow-hidden whitespace-pre text-border ${nav ? 'w-nav shrink-0' : 'min-w-0 flex-1'}`}>
      {start}
      {'─'.repeat(1000)}
    </span>
  );
}

export default Rule;
