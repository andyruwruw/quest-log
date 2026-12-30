// Packages
import React from 'react';
import {
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDot,
} from 'lucide-react';

// Local Imports
import { Format } from '../../helpers/format';
import DueDate from '../../components/todos/due-date';
import TodoLabels from '../../components/todos/todo-labels';
import Card from '../../components/ui/primitives/card';

// Types
import type {
  Todo,
  TodoStatus,
} from '@quest-log/sdk';
import type { LucideIcon } from 'lucide-react';

/**
 * Props for the TodoLine component.
 */
interface TodoLineProps {
  /**
   * Todo to show.
   */
  todo: Todo;
}

/**
 * Check mark per status.
 */
const MARKS: Record<TodoStatus, LucideIcon> = {
  pending: Circle,
  running: CircleDot,
  done: CircleCheck,
  error: CircleAlert,
};

/**
 * One todo on a card: a check mark for its status, title, deadline if it has
 * one, and owner on the left, labels and category on the right. Done ones
 * are dimmed and struck through.
 *
 * @param {TodoLineProps} props - Component props.
 * @returns {React.JSX.Element} The rendered line.
 */
function TodoLine({ todo }: TodoLineProps): React.JSX.Element {
  const Mark = MARKS[todo.status];
  return (
    <Card className='grid max-h-[3.5rem] min-h-[2.6rem] flex-1 shrink-0 overflow-hidden'>
      <div
        data-row
        className='flex h-full min-w-0 items-center gap-md rounded-lg px-lg text-sm text-foreground-muted'
        data-testid='overview-todo'
        tabIndex={-1}>
        <Mark
          aria-label={todo.status}
          className={`shrink-0 ${Format.tone(Format.workTone(todo.status))}`}
          role='img'
          size={22} />
        <div className='flex min-w-0 flex-1 items-baseline gap-md'>
          <span
            className={`truncate text-lg font-medium ${todo.status === 'done' ? 'text-foreground-subtle line-through' : 'text-foreground'}`}
            title={todo.title}>
            {todo.title}
          </span>
          <DueDate todo={todo} />
          {todo.owner && <span className='text-foreground-subtle'>{todo.owner}</span>}
        </div>
        <span className='hidden max-w-[35%] lg:flex'>
          <TodoLabels todo={todo} />
        </span>
        <span className='w-20 shrink-0 truncate text-right'>
          {todo.category}
        </span>
      </div>
    </Card>
  );
}

export default TodoLine;
