import {
  describe,
  expect,
  it,
} from 'vitest';

import { Due } from '../../src/helpers/due';

describe('Due', () => {
  it('reads today from the local clock', () => {
    expect(Due.today(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09');
  });

  it('says how close or late a deadline is', () => {
    const labels = ['2026-12-29', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']
      .map((due: string) => Due.label(due, '2027-01-01'));
    expect(labels).toEqual(['3 days late', '1 day late', 'Today', 'Tomorrow', 'Jan 3, 2027']);
  });

  it('colors missed and close deadlines', () => {
    const tones = ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']
      .map((due: string) => Due.tone(due, '2027-01-01'));
    expect(tones).toEqual(['error', 'warn', 'warn', 'muted']);
  });

  it('counts whole days across a daylight saving change', () => {
    expect(Due.label('2026-03-09', '2026-03-08')).toBe('Tomorrow');
  });
});
