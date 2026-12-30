// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import Progress from '../../components/ui/feedback/progress';

// Types
import type { SettingValue } from '../../app/settings-schema';
import type { ProgressTone } from '../../components/ui/feedback/progress';
import type { DemoUsage } from '../../types/demo';

/**
 * Props for the MonthlyLimit component.
 */
interface MonthlyLimitProps {
  /**
   * Usage data.
   */
  data: DemoUsage;
}

/**
 * The monthly limit for the chosen source, or undefined when that source
 * gives none.
 *
 * @param {DemoUsage} data - Usage data.
 * @param {SettingValue | undefined} source - `manual`, `plugin`, or `server`.
 * @param {SettingValue | undefined} amount - Manual amount.
 * @returns {number | undefined} Limit in USD.
 */
const limitFor = (data: DemoUsage, source: SettingValue | undefined, amount: SettingValue | undefined): number | undefined => {
  if (source === 'manual') {
    return typeof amount === 'number' ? amount : undefined;
  }
  return source === 'server' ? data.limit?.server : data.limit?.plugin;
};

/**
 * Bar color for a share of the limit: a warning from 75%, an error from 90%.
 *
 * @param {number} ratio - Spend over limit.
 * @returns {ProgressTone} Tone.
 */
const limitTone = (ratio: number): ProgressTone => {
  if (ratio >= 0.9) {
    return 'error';
  }
  return ratio >= 0.75 ? 'warning' : 'success';
};

/**
 * This month's spend against the limit, on one line. Nothing when the limit
 * is turned off in Settings.
 *
 * @param {MonthlyLimitProps} props - Component props.
 * @returns {React.JSX.Element | null} The rendered line.
 */
function MonthlyLimit({ data }: MonthlyLimitProps): React.JSX.Element | null {
  const { get } = useSettings();
  const source = String(get('usage.limit.source'));
  const limit = limitFor(data, source, get('usage.limit.amount'));
  const spent = data.budget.spent;
  const ratio = limit ? spent / limit : 1;

  if (get('usage.limit.enabled') === false) {
    return null;
  }

  return (
    <div className='flex min-w-[20rem] flex-1 items-center gap-md text-lg text-foreground-muted'>
      <span className='whitespace-nowrap'>
        This month
      </span>
      {limit === undefined
        ? <span>{`${Format.usd(spent)}, no limit from ${source}`}</span>
        : (
          <>
            <Progress
              className='flex-1 [&_[role=progressbar]]:h-5'
              max={limit}
              tone={limitTone(ratio)}
              value={spent} />
            <span
              className='whitespace-nowrap tabular-nums'
              data-testid='limit-text'>
              <b className='text-foreground'>
                {Format.usd(spent)}
              </b>
              {` of ${Format.usd(limit)} (${Math.round(ratio * 100)}%)`}
            </span>
          </>
        )}
    </div>
  );
}

export default MonthlyLimit;
