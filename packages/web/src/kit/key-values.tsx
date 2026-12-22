// Packages
import React from 'react';

// Local Imports
import { PaintStyle } from '../helpers/paint';

// Types
import type { Paint } from '../helpers/paint';

/**
 * One labelled value.
 */
export interface KeyValue {
  /**
   * Label.
   */
  label: string;

  /**
   * Value text.
   */
  value: string;

  /**
   * Value color. Defaults to `plain`.
   */
  color?: Paint;
}

/**
 * Props for the KeyValues component.
 */
interface KeyValuesProps {
  /**
   * Rows, top to bottom.
   */
  rows: readonly KeyValue[];

  /**
   * Width in cells, labels left and values right. Fills the line when
   * omitted.
   */
  width?: number;

  /**
   * Label color. Defaults to `muted`.
   */
  labelColor?: Paint;
}

/**
 * Lines of `label ....... value`, values right-aligned.
 *
 * @param {KeyValuesProps} props - Component props.
 * @returns {React.JSX.Element} The rendered list.
 */
function KeyValues({
  rows,
  width,
  labelColor = 'muted',
}: KeyValuesProps): React.JSX.Element {
  return (
    <div style={width === undefined ? undefined : { width: `calc(var(--ql-cell-width) * ${width})` }}>
      {rows.map((row: KeyValue): React.JSX.Element => (
        <div
          key={row.label}
          className='flex h-cell justify-between gap-cells-2 whitespace-pre'>
          <span {...PaintStyle.props(labelColor)}>{row.label}</span>
          <span {...PaintStyle.props(row.color ?? 'plain')}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}

export default KeyValues;
