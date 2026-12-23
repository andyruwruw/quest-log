// Packages
import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

// Local Imports
import { SettingsSchema } from './settings-schema';
import { SettingsStore } from './settings-store';

// Types
import type { PageEntry } from './page-registry';
import type {
  SettingDef,
  SettingSection,
  SettingValue,
} from './settings-schema';

/**
 * Settings schema, the user's overrides, and ways to read and change them.
 */
interface SettingsValue {
  /**
   * Every registered page.
   */
  pages: readonly PageEntry[];

  /**
   * Sections to render.
   */
  sections: SettingSection[];

  /**
   * The user's settings.json: valid overrides only.
   */
  overrides: Readonly<Record<string, SettingValue>>;

  /**
   * Effective value of a setting: the override, else the default.
   */
  get: (key: string) => SettingValue | undefined;

  /**
   * Sets a value; setting it back to the default removes the override.
   */
  set: (key: string, value: SettingValue) => void;

  /**
   * Removes an override.
   */
  reset: (key: string) => void;
}

/**
 * Props for the SettingsProvider component.
 */
interface SettingsProviderProps {
  /**
   * Every registered page.
   */
  pages: readonly PageEntry[];

  /**
   * Subtree that reads settings.
   */
  children: React.ReactNode;
}

const SettingsContext = createContext<SettingsValue | null>(null);

/**
 * Keeps only stored values that match a known setting and its type.
 *
 * @param {Map<string, SettingDef>} defs - Settings by key.
 * @param {Record<string, unknown>} stored - Stored overrides.
 * @returns {Record<string, SettingValue>} Valid overrides.
 */
const validOnly = (defs: Map<string, SettingDef>, stored: Record<string, unknown>): Record<string, SettingValue> => {
  const valid: Record<string, SettingValue> = {};
  for (const [key, value] of Object.entries(stored)) {
    const def = defs.get(key);
    if (def && SettingsSchema.accepts(def, value)) {
      valid[key] = value;
    }
  }
  return valid;
};

/**
 * Holds the user's settings, saves changes, and applies the font size to
 * the character grid.
 *
 * @param {SettingsProviderProps} props - Component props.
 * @returns {React.JSX.Element} The provider.
 */
export function SettingsProvider({
  pages,
  children,
}: SettingsProviderProps): React.JSX.Element {
  const sections = useMemo(
    (): SettingSection[] => SettingsSchema.build(pages),
    [pages],
  );
  const defs = useMemo(
    (): Map<string, SettingDef> => SettingsSchema.index(sections),
    [sections],
  );
  const [
    overrides,
    setOverrides,
  ] = useState<Record<string, SettingValue>>((): Record<string, SettingValue> => validOnly(defs, SettingsStore.load()));

  const get = useCallback(
    (key: string): SettingValue | undefined => overrides[key] ?? defs.get(key)?.default,
    [
      overrides,
      defs,
    ],
  );

  const set = useCallback(
    (key: string, value: SettingValue): void => {
      const def = defs.get(key);
      if (!def || !SettingsSchema.accepts(def, value)) {
        return;
      }
      setOverrides((prev: Record<string, SettingValue>): Record<string, SettingValue> => {
        const next = { ...prev };
        if (value === def.default) {
          delete next[key];
        } else {
          next[key] = value;
        }
        SettingsStore.save(next);
        return next;
      });
    },
    [defs],
  );

  const reset = useCallback(
    (key: string): void => {
      setOverrides((prev: Record<string, SettingValue>): Record<string, SettingValue> => {
        const next = { ...prev };
        delete next[key];
        SettingsStore.save(next);
        return next;
      });
    },
    [],
  );

  const fontSize = get('appearance.fontSize');

  useLayoutEffect(
    (): void => {
      const size = typeof fontSize === 'number' ? fontSize : 16;
      const root = document.documentElement.style;
      root.setProperty('--ql-font-size', `${size}px`);
      root.setProperty('--ql-cell-width', `${Math.ceil(size * 0.6)}px`);
      root.setProperty('--ql-cell-height', `${Math.round(size * 1.32)}px`);
    },
    [fontSize],
  );

  const value = useMemo(
    (): SettingsValue => ({ pages, sections, overrides, get, set, reset }),
    [
      pages,
      sections,
      overrides,
      get,
      set,
      reset,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * Reads settings. Must be inside a SettingsProvider.
 *
 * @returns {SettingsValue} Settings.
 */
export function useSettings(): SettingsValue {
  const value = useContext(SettingsContext);
  if (!value) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return value;
}
