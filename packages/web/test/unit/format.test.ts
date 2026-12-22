import {
  describe,
  expect,
  it,
} from 'vitest';

import { Format } from '../../src/helpers/format';

describe('Format', () => {
  it('writes local dates as DD-MM-YY', () => {
    expect(Format.shortDate(new Date(2026, 11, 9, 23, 30))).toBe('09-12-26');
  });

  it('writes UTC times with a Z suffix', () => {
    expect(Format.utcTime(new Date('2026-12-19T18:47:12Z'))).toBe('18:47Z');
  });
});
