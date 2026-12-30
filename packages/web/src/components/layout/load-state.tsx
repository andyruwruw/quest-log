// Packages
import React from 'react';

// Local Imports
import { Skeleton } from '../ui/feedback/skeleton';
import EmptyNote from './empty-note';

/**
 * Props for the LoadState component.
 */
interface LoadStateProps {
  /**
   * Why there is no data, when the last attempt failed.
   */
  error?: Error | null;
}

/**
 * What a page or panel shows before it has data: the error, or a skeleton
 * while loading.
 *
 * @param {LoadStateProps} props - Component props.
 * @returns {React.JSX.Element} The rendered state.
 */
function LoadState({ error }: LoadStateProps): React.JSX.Element {
  return error
    ? <EmptyNote>{error.message}</EmptyNote>
    : (
      <Skeleton
        className='min-h-32 flex-1'
        height='100%'
        radius='var(--arw-radius-lg)' />
    );
}

export default LoadState;
