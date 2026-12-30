// Packages
import React from 'react';

// Types
import type { Todo } from '@quest-log/sdk';

/**
 * Props for the TodoLabels component.
 */
interface TodoLabelsProps {
  /**
   * Todo to describe.
   */
  todo: Todo;
}

/**
 * A todo's labels as one quiet line of hashtags.
 *
 * @param {TodoLabelsProps} props - Component props.
 * @returns {React.JSX.Element} The rendered labels.
 */
function TodoLabels({ todo }: TodoLabelsProps): React.JSX.Element {
  const text = todo.labels.map((label: string): string => `#${label}`).join('  ');
  return (
    <span
      className='truncate whitespace-pre text-foreground-subtle'
      title={text}>
      {text}
    </span>
  );
}

export default TodoLabels;
