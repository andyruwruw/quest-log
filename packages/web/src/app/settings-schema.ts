// Types
import type { PageEntry } from './page-registry';

/**
 * Value types a setting can hold.
 */
export type SettingValue = boolean | number | string;

/**
 * One setting: its JSON key, how it is labelled, and what it accepts.
 */
export interface SettingDef {
  /**
   * Dotted key in settings.json, such as `tabs.usage`.
   */
  key: string;

  /**
   * Short label.
   */
  label: string;

  /**
   * One-line explanation.
   */
  description: string;

  /**
   * Control and value type.
   */
  type: 'boolean' | 'enum' | 'number' | 'string';

  /**
   * Value when the user has not set one.
   */
  default: SettingValue;

  /**
   * Allowed values, for enums.
   */
  options?: readonly string[];

  /**
   * Lowest allowed value, for numbers.
   */
  min?: number;

  /**
   * Highest allowed value, for numbers.
   */
  max?: number;
}

/**
 * A titled group of settings inside a section.
 */
export interface SettingSubsection {
  /**
   * Subsection title.
   */
  title: string;

  /**
   * Settings, in display order.
   */
  settings: SettingDef[];
}

/**
 * A top-level settings section.
 */
export interface SettingSection {
  /**
   * Section title.
   */
  title: string;

  /**
   * Subsections, in display order.
   */
  subsections: SettingSubsection[];
}

/**
 * Builds the settings schema and checks values against it.
 */
export class SettingsSchema {
  /**
   * All sections. Tab visibility has one setting per page that can be hidden.
   *
   * @param {readonly PageEntry[]} pages - Registered pages.
   * @returns {SettingSection[]} Sections.
   */
  static build(pages: readonly PageEntry[]): SettingSection[] {
    return [
      {
        title: 'Tabs',
        subsections: [
          {
            title: 'Visibility',
            settings: pages
              .filter((page: PageEntry): boolean => !page.required)
              .map((page: PageEntry): SettingDef => ({
                key: `tabs.${page.id}`,
                label: page.title,
                description: `Show the ${page.title} tab in the tab bar.`,
                type: 'boolean',
                default: true,
              })),
          },
        ],
      },
      {
        title: 'Appearance',
        subsections: [
          {
            title: 'Text',
            settings: [
              {
                key: 'appearance.fontSize',
                label: 'Font size',
                description: 'Text size in pixels. The character grid scales with it.',
                type: 'number',
                default: 16,
                min: 9,
                max: 32,
              },
            ],
          },
          {
            title: 'Bars',
            settings: [
              {
                key: 'appearance.barStyle',
                label: 'Bar style',
                description: 'Bars in tables: a light line, a heavy line, or solid blocks.',
                type: 'enum',
                default: 'line',
                options: ['thin', 'line', 'block'],
              },
            ],
          },
          {
            title: 'Clock',
            settings: [
              {
                key: 'appearance.clock',
                label: 'Clock format',
                description: 'How the status line shows local time. UTC is always 24-hour.',
                type: 'enum',
                default: '24h',
                options: ['24h', '12h'],
              },
            ],
          },
        ],
      },
      {
        title: 'Usage',
        subsections: [
          {
            title: 'Limit',
            settings: [
              {
                key: 'usage.limit.enabled',
                label: 'Show limit',
                description: 'Show a full-width line of this month\'s spend against a limit.',
                type: 'boolean',
                default: true,
              },
              {
                key: 'usage.limit.source',
                label: 'Limit from',
                description: 'Where the limit comes from: your amount below, a plugin, or the server.',
                type: 'enum',
                default: 'plugin',
                options: ['manual', 'plugin', 'server'],
              },
              {
                key: 'usage.limit.amount',
                label: 'Limit amount',
                description: 'Monthly limit in USD, used when the limit is manual.',
                type: 'number',
                default: 1500,
                min: 0,
                max: 1000000,
              },
            ],
          },
          {
            title: 'Periods',
            settings: [
              {
                key: 'usage.periods.second',
                label: 'Second card',
                description: 'The period after all time: the last 90 days, the last 30 days, or month to date.',
                type: 'enum',
                default: '30d',
                options: ['90d', '30d', 'mtd'],
              },
            ],
          },
        ],
      },
      {
        title: 'Overview',
        subsections: [
          {
            title: 'Stream',
            settings: [
              {
                key: 'overview.pinAsks',
                label: 'Pin asks',
                description: 'Keep items waiting on you above everything else.',
                type: 'boolean',
                default: true,
              },
            ],
          },
        ],
      },
    ];
  }

  /**
   * Every setting in the sections, flattened, keyed by key.
   *
   * @param {SettingSection[]} sections - Sections.
   * @returns {Map<string, SettingDef>} Settings by key.
   */
  static index(sections: SettingSection[]): Map<string, SettingDef> {
    const byKey = new Map<string, SettingDef>();
    for (const section of sections) {
      for (const sub of section.subsections) {
        for (const def of sub.settings) {
          byKey.set(def.key, def);
        }
      }
    }
    return byKey;
  }

  /**
   * Whether a stored value is valid for a setting.
   *
   * @param {SettingDef} def - Setting.
   * @param {unknown} value - Stored value.
   * @returns {boolean} True when the value can be used.
   */
  static accepts(def: SettingDef, value: unknown): value is SettingValue {
    switch (def.type) {
      case 'boolean':
        return typeof value === 'boolean';
      case 'enum':
        return typeof value === 'string' && (def.options ?? []).includes(value);
      case 'number':
        return typeof value === 'number' && Number.isFinite(value) && value >= (def.min ?? -Infinity) && value <= (def.max ?? Infinity);
      case 'string':
        return typeof value === 'string';
    }
  }
}
