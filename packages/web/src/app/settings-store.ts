/**
 * The user's settings.json: only values that differ from the defaults,
 * remembered in this browser. Moves to the server's config once M2b lands.
 */
export class SettingsStore {
  private static readonly _KEY = 'quest-log.settings';

  /**
   * Stored overrides, or an empty object when nothing is stored or storage
   * is unavailable.
   *
   * @returns {Record<string, unknown>} Overrides by key.
   */
  static load(): Record<string, unknown> {
    try {
      const raw = localStorage.getItem(SettingsStore._KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
    } catch {
      return {};
    }
  }

  /**
   * Saves overrides. Silently skips when storage is unavailable.
   *
   * @param {Record<string, unknown>} overrides - Overrides by key.
   */
  static save(overrides: Record<string, unknown>): void {
    try {
      localStorage.setItem(SettingsStore._KEY, JSON.stringify(overrides));
    } catch {
      return;
    }
  }
}
