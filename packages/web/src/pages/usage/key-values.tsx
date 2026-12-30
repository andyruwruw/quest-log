// Packages
import React from 'react';

/**
 * One label and its value.
 */
export interface KeyValue {
  /**
   * Label.
   */
  label: string;

  /**
   * Value.
   */
  value: string;
}

/**
 * Props for the KeyValues component.
 */
interface KeyValuesProps {
  /**
   * Rows, top to bottom.
   */
  rows: KeyValue[];
}

/**
 * Labels on the left, values on the right.
 *
 * @param {KeyValuesProps} props - Component props.
 * @returns {React.JSX.Element} The rendered list.
 */
function KeyValues({ rows }: KeyValuesProps): React.JSX.Element {
  return (
    <dl className='m-0 flex flex-col gap-xxsm text-base'>
      {rows.map((row: KeyValue): React.JSX.Element => (
        <div
          key={row.label}
          className='flex justify-between gap-md'>
          <dt className='text-foreground-muted'>
            {row.label}
          </dt>
          <dd className='m-0 font-medium tabular-nums'>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default KeyValues;
