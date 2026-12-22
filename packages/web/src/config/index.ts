/**
 * CSS viewport of the Xeneon Edge strip, measured at 100% display scale.
 */
export const TARGET_VIEWPORT = {
  width: 2560,
  height: 720,
  deviceScaleFactor: 1,
} as const;

/**
 * How often the top bar clock re-renders, in milliseconds.
 */
export const CLOCK_TICK_MS = 1000;
