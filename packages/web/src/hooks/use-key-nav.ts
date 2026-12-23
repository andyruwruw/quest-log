// Packages
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Local Imports
import { KeyMap } from '../helpers/key-map';

// Types
import type { KeyAction } from '../helpers/key-map';

/**
 * Selector for page tabs in the frame's top edge.
 */
const NAV = '[data-nav]';

/**
 * Selector for selectable content rows.
 */
const ROW = '[data-row]';

/**
 * Selector for tabs, which are also rows. Tabs sit in `data-tabs` groups.
 */
const TAB = '[data-tab]';

/**
 * Selector for a group of tabs.
 */
const TABS = '[data-tabs]';

/**
 * Elements matching a selector, in document order.
 *
 * @param {string} selector - CSS selector.
 * @returns {HTMLElement[]} Matches.
 */
const all = (selector: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(selector)];

/**
 * Focuses an element and scrolls it into view.
 *
 * @param {HTMLElement | undefined} el - Element to focus.
 */
const focus = (el: HTMLElement | undefined): void => {
  el?.focus();
  el?.scrollIntoView({ block: 'nearest' });
};

/**
 * The page tab for the current page.
 *
 * @returns {HTMLElement | undefined} Active link.
 */
const activeNav = (): HTMLElement | undefined => all(NAV).find((el: HTMLElement): boolean => el.getAttribute('aria-current') === 'page');

/**
 * The tabs in the same group as a tab.
 *
 * @param {HTMLElement} tab - Tab.
 * @returns {HTMLElement[]} Tabs in its group, in order.
 */
const groupOf = (tab: HTMLElement): HTMLElement[] => [...(tab.closest(TABS)?.querySelectorAll<HTMLElement>(TAB) ?? [tab])];

/**
 * The cursor stops for up and down: every row, with each tab group
 * standing as one stop at its current tab (or its first).
 *
 * @returns {HTMLElement[]} Stops, in document order.
 */
const stops = (): HTMLElement[] => all(ROW).filter((el: HTMLElement): boolean => {
  if (!el.matches(TAB)) {
    return true;
  }
  const group = groupOf(el);
  return el === (group.find((t: HTMLElement): boolean => t.hasAttribute('aria-current')) ?? group[0]);
});

/**
 * The stop standing for a row: the row itself, or its tab group's stop.
 *
 * @param {HTMLElement} row - Row or tab.
 * @returns {HTMLElement | undefined} Stop.
 */
const stopOf = (row: HTMLElement): HTMLElement | undefined => (row.matches(TAB) ? stops().find((el: HTMLElement): boolean => groupOf(row).includes(el)) : row);

/**
 * Keyboard cursor for the strip. The cursor is DOM focus, in one of two
 * lists: the page tabs across the top or the page's rows. A group of tabs
 * inside a page is one row: left and right move between its tabs and
 * switch to them. On the page tabs, left and right switch page, and down
 * or Enter steps into the rows. In the rows, up and down move, Enter
 * activates, and Backspace, or up from the first row, returns to the page
 * tabs. Up from the first row reaches the page's `data-cursor-top` element
 * first, such as a search box, when it has one. Pointers follow the same
 * model: the first click or tap on a tab or row only moves the cursor to
 * it, and a second one opens it.
 */
export function useKeyNav(): void {
  const navigate = useNavigate();

  useEffect(
    (): void => {
      if (document.activeElement === document.body) {
        focus(activeNav());
      }
    },
    [],
  );

  useEffect(
    (): () => void => {
      let pressed: { target: HTMLElement; wasCursor: boolean } | null = null;

      /**
       * Notes whether the pressed link or row already held the cursor,
       * before the press moves focus onto it.
       */
      const onPointerDown = (e: PointerEvent): void => {
        const target = (e.target as Element | null)?.closest<HTMLElement>(`${NAV}, ${ROW}`);
        pressed = target ? { target, wasCursor: document.activeElement === target } : null;
      };

      /**
       * Swallows the first click on a link or row, moving the cursor there
       * instead. Clicks not started by a pointer (Enter) pass through.
       */
      const onClick = (e: MouseEvent): void => {
        const press = pressed;
        pressed = null;
        if (!press || press.wasCursor || !press.target.contains(e.target as Node)) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        press.target.focus();
      };

      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('click', onClick, true);
      return (): void => {
        window.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('click', onClick, true);
      };
    },
    [],
  );

  useEffect(
    (): () => void => {
      /**
       * Moves the cursor by one within a list, clamped at the ends.
       */
      const step = (list: HTMLElement[], by: number): HTMLElement | undefined => {
        const at = list.indexOf(document.activeElement as HTMLElement);
        return list[Math.min(list.length - 1, Math.max(0, at + by))];
      };

      /**
       * Applies an action while the cursor is on the page tabs.
       */
      const inNav = (action: KeyAction): void => {
        if (action === 'left' || action === 'right') {
          const next = step(all(NAV), action === 'left' ? -1 : 1);
          const to = next?.getAttribute('href');
          if (next && to) {
            focus(next);
            navigate(to);
          }
        } else if (action === 'down' || action === 'enter') {
          focus(stops()[0]);
        }
      };

      /**
       * Moves along a tab group, switching to the tab reached.
       */
      const inTabs = (action: 'left' | 'right', tab: HTMLElement): void => {
        const next = step(groupOf(tab), action === 'left' ? -1 : 1);
        const to = next?.getAttribute('href');
        if (next && to) {
          focus(next);
          navigate(to);
        }
      };

      /**
       * Applies an action while the cursor is on a row or tab.
       */
      const inRows = (action: KeyAction, row: HTMLElement): void => {
        const list = stops();
        const at = list.indexOf(stopOf(row) ?? row);
        if (action === 'up' && at <= 0) {
          focus(document.querySelector<HTMLElement>('[data-cursor-top]') ?? activeNav());
        } else if (action === 'up' || action === 'down') {
          focus(list[Math.min(list.length - 1, Math.max(0, at + (action === 'up' ? -1 : 1)))]);
        } else if ((action === 'left' || action === 'right') && row.matches(TAB)) {
          inTabs(action, row);
        } else if (action === 'back') {
          focus(activeNav());
        } else if (action === 'enter') {
          row.click();
        }
      };

      /**
       * Routes a key press to the list holding the cursor.
       */
      const onKeyDown = (e: KeyboardEvent): void => {
        const action = KeyMap.action(e);
        if (!action) {
          return;
        }
        const current = document.activeElement as HTMLElement | null;
        const row = current?.closest<HTMLElement>(ROW);
        e.preventDefault();
        if (row) {
          inRows(action, row);
        } else if (current?.closest(NAV)) {
          inNav(action);
        } else {
          focus(activeNav());
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return (): void => window.removeEventListener('keydown', onKeyDown);
    },
    [navigate],
  );
}
