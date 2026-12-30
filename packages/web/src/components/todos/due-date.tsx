// Packages
import React from 'react';

// Local Imports
import { Due } from '../../helpers/due';
import { Format } from '../../helpers/format';
import { useToday } from '../../hooks/use-today';

// Types
import type { Todo } from '@quest-log/sdk';

/**
 * Props for the DueDate component.
 */
interface DueDateProps {
  /**
   * Todo to describe.
   */
  todo: Todo;
}

/**
 * A todo's deadline, colored when it is close or missed. A finished todo
 * shows only the date, and one without a deadline shows nothing.
 *
 * @param {DueDateProps} props - Component props.
 * @returns {React.JSX.Element | null} The rendered deadline.
 */
function DueDate({ todo }: DueDateProps): React.JSX.Element | null {
  const today = useToday();
  if (!todo.due) {
    return null;
  }

  const done = todo.status === 'done';
  return (
    <time
      className={`whitespace-nowrap tabular-nums ${done ? 'text-foreground-subtle' : Format.tone(Due.tone(todo.due, today))}`}
      dateTime={todo.due}
      title={`Due ${Due.date(todo.due)}`}>
      {done ? Due.date(todo.due) : Due.label(todo.due, today)}
    </time>
  );
}

export default DueDate;
