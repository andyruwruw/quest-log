// Types
import type { Item } from '@quest-log/sdk';

/**
 * Actions on feed items.
 */
export class Items {
  /**
   * Opens an item's link in a new tab, when it has one.
   *
   * @param {Item} item - Item to open.
   */
  static open(item: Item): void {
    if (item.url) {
      window.open(item.url, '_blank', 'noopener');
    }
  }
}
