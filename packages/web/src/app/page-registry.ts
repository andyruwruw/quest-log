// Packages
import type { LucideIcon } from 'lucide-react';
import type React from 'react';

/**
 * One page the shell can route to and show in the nav.
 */
export interface PageEntry {
  /**
   * Stable id, also used in test ids.
   */
  id: string;

  /**
   * Nav label.
   */
  title: string;

  /**
   * Route path.
   */
  path: string;

  /**
   * Nav icon.
   */
  icon: LucideIcon;

  /**
   * Always shown; Settings cannot hide it.
   */
  required?: boolean;

  /**
   * Page component.
   */
  component: React.ComponentType;
}

/**
 * Ordered set of pages. The nav and router both read from here, so M5's
 * config-driven pages register without touching either.
 */
export class PageRegistry {
  private readonly _pages: PageEntry[] = [];

  /**
   * Adds a page. Ids must be unique.
   *
   * @param {PageEntry} page - Page to add.
   * @returns {PageRegistry} This registry, for chaining.
   */
  register(page: PageEntry): PageRegistry {
    if (this._pages.some((p: PageEntry): boolean => p.id === page.id)) {
      throw new Error(`Duplicate page id: ${page.id}`);
    }
    this._pages.push(page);
    return this;
  }

  /**
   * All pages in registration order.
   *
   * @returns {readonly PageEntry[]} Registered pages.
   */
  list(): readonly PageEntry[] {
    return this._pages;
  }
}
