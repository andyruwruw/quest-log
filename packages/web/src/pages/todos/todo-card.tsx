// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import DueDate from '../../components/todos/due-date';
import TodoLabels from '../../components/todos/todo-labels';
import Card from '../../components/ui/primitives/card';

// Types
import type { Todo } from '@quest-log/sdk';

/**
 * Props for the TodoCard component.
 */
interface TodoCardProps {
  /**
   * Todo to show.
   */
  todo: Todo;
}

/**
 * One todo on the board: title, category and labels, then owner, what it
 * waits on, and its deadline. Its status is the column it sits in.
 *
 * @param {TodoCardProps} props - Component props.
 * @returns {React.JSX.Element} The rendered card.
 */
function TodoCard({ todo }: TodoCardProps): React.JSX.Element {
  return (
    <Card className='overflow-hidden'>
      <div
        data-row
        className='flex flex-col gap-xsm rounded-lg px-lg py-md text-sm text-foreground-muted'
        data-testid='todo-row'
        tabIndex={-1}>
        <h2 className='m-0 line-clamp-2 break-words text-lg leading-tight text-foreground'>
          {todo.title}
        </h2>
        <div className='flex gap-sm'>
          {todo.category && <span className='max-w-[60%] shrink-0 truncate'>{todo.category}</span>}
          <TodoLabels todo={todo} />
        </div>
        <div className='flex gap-sm'>
          {todo.owner && <span>{todo.owner}</span>}
          <span className={`min-w-0 flex-1 truncate ${Format.tone('warn')}`}>
            {todo.waitingOn && todo.status !== 'done' && `waiting on ${todo.waitingOn}`}
          </span>
          <DueDate todo={todo} />
        </div>
      </div>
    </Card>
  );
}

export default TodoCard;
