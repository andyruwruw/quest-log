// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useBoard } from '../../hooks/use-board';
import EmptyNote from '../../components/layout/empty-note';
import LoadState from '../../components/layout/load-state';
import ToneBadge from '../../components/status/tone-badge';
import TodoCard from './todo-card';

// Types
import type {
  Todo,
  TodoStatus,
} from '@quest-log/sdk';

/**
 * Columns, left to right. Errors get one only when there are any.
 */
const STATUSES: TodoStatus[] = ['error', 'pending', 'running', 'done'];

/**
 * The todo board, one column per status.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function TodosPage(): React.JSX.Element {
  const {
    data,
    error,
  } = useBoard(
    api.board.listTodos,
    'todos',
  );

  if (!data) {
    return <LoadState error={error} />;
  }
  if (data.length === 0) {
    return <EmptyNote>No todos yet</EmptyNote>;
  }

  const shown = STATUSES.filter((status: TodoStatus): boolean => status !== 'error' || data.some((todo: Todo): boolean => todo.status === 'error'));

  return (
    <div className='grid gap-xl lg:auto-cols-fr lg:grid-flow-col'>
      {shown.map((status: TodoStatus): React.JSX.Element => {
        const todos = data.filter((todo: Todo): boolean => todo.status === status);
        return (
          <section
            key={status}
            className='flex min-w-0 flex-col gap-md'>
            <div className='flex items-center justify-between px-xxsm'>
              <ToneBadge
                label={status}
                tone={Format.workTone(status)} />
              <span className='text-lg tabular-nums text-foreground-subtle'>
                {todos.length}
              </span>
            </div>
            {todos.map((todo: Todo): React.JSX.Element => (
              <TodoCard
                key={todo.id}
                todo={todo} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
