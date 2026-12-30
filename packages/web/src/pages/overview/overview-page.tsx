// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { useBoard } from '../../hooks/use-board';
import EmptyNote from '../../components/layout/empty-note';
import LoadState from '../../components/layout/load-state';
import TodoLine from './todo-line';

// Types
import type { Todo } from '@quest-log/sdk';

/**
 * What needs doing: every todo on a card of its own, unfinished ones first.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function OverviewPage(): React.JSX.Element {
  const {
    data,
    error,
  } = useBoard(
    api.board.listTodos,
    'todos',
  );
  const open = data?.filter((todo: Todo): boolean => todo.status !== 'done').length;

  return (
    <div className='flex h-full flex-col gap-sm'>
      <div className='flex shrink-0 items-baseline justify-between px-xxsm'>
        <h1 className='m-0 text-2xl'>
          Todos
        </h1>
        {open !== undefined && (
          <span
            className='text-lg text-foreground-muted'
            data-testid='open-count'>
            {`${open} open`}
          </span>
        )}
      </div>
      <div className='-m-xxsm flex min-h-0 flex-1 flex-col gap-sm overflow-y-auto p-xxsm'>
        {!data && <LoadState error={error} />}
        {data?.length === 0 && <EmptyNote>No todos yet</EmptyNote>}
        {data?.map((todo: Todo): React.JSX.Element => (
          <TodoLine
            key={todo.id}
            todo={todo} />
        ))}
      </div>
    </div>
  );
}
