// Packages
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Local Imports
import { KeyMap } from '../helpers/key-map';

// Types
import type { KeyAction } from '../helpers/key-map';

/**
 * Selector for sidebar page links.
 */
const NAV = '[data-nav]';

/**
 * Selector for selectable content rows.
 */
const ROW = '[data-row]';

/**
 * Selector for page tabs, which are also rows.
 */
const TAB = '[data-tab]';

/**
 * Selector for controls inside a row, which work on the first click.
 */
const CONTROL = '[data-control]';

/**
 * Selector for a text field above the first row.
 */
const CURSOR_TOP = '[data-cursor-top] input';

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
 * The sidebar link for the current page.
 *
 * @returns {HTMLElement | undefined} Active link.
 */
const activeNav = (): HTMLElement | undefined => all(NAV).find((el: HTMLElement): boolean => el.getAttribute('aria-current') === 'page');

/**
 * The tab for the current page tab, or the first row when the page has no
 * tabs.
 *
 * @returns {HTMLElement | undefined} Entry row.
 */
const entryRow = (): HTMLElement | undefined => all(TAB).find((el: HTMLElement): boolean => el.getAttribute('aria-current') === 'page') ?? all(ROW)[0];

/**
 * Keyboard cursor for the strip. The cursor is DOM focus, in one of two
 * lists: sidebar links or content rows. Page tabs lead the rows; left and
 * right move between them and switch tab. Up and down move within the list
 * (in the sidebar this also switches page), right or Enter steps from the
 * sidebar into the rows, left or Backspace steps back, and Enter on a row
 * activates it. Up from the first row reaches the field inside the page's `data-cursor-top`
 * element, such as a search box, when it has one. Pointers follow the same model: the first click or tap on a
 * link or row only moves the cursor to it, and a second one opens it.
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
        const pointed = e.target as Element | null;
        const target = pointed?.closest(CONTROL) ? null : pointed?.closest<HTMLElement>(`${NAV}, ${ROW}`);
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
       * The element one away from another within a list, clamped at the ends.
       */
      const step = (list: HTMLElement[], from: HTMLElement | null, by: number): HTMLElement | undefined => {
        const at = from ? list.indexOf(from) : -1;
        return list[Math.min(list.length - 1, Math.max(0, at + by))];
      };

      /**
       * Applies an action while the cursor is in the sidebar.
       */
      const inNav = (action: KeyAction): void => {
        if (action === 'up' || action === 'down') {
          const next = step(all(NAV), document.activeElement as HTMLElement | null, action === 'up' ? -1 : 1);
          const to = next?.getAttribute('href');
          if (next && to) {
            focus(next);
            navigate(to);
          }
        } else if (action === 'right' || action === 'enter') {
          focus(entryRow());
        }
      };

      /**
       * Applies an action while the cursor is on a page tab.
       */
      const inTabs = (action: KeyAction, tab: HTMLElement, tabs: HTMLElement[], rows: HTMLElement[]): void => {
        if ((action === 'left' && tabs[0] === tab) || action === 'back') {
          focus(activeNav());
        } else if (action === 'left' || action === 'right') {
          const next = step(tabs, tab, action === 'left' ? -1 : 1);
          const to = next?.getAttribute('href');
          if (next && to) {
            focus(next);
            navigate(to);
          }
        } else if (action === 'down') {
          focus(rows[0] ?? document.querySelector<HTMLElement>(CURSOR_TOP) ?? tab);
        } else if (action === 'enter') {
          tab.click();
        }
      };

      /**
       * Applies an action while the cursor is on a content row.
       */
      const inRows = (action: KeyAction, row: HTMLElement): void => {
        const tabs = all(TAB);
        const rows = all(ROW).filter((el: HTMLElement): boolean => !tabs.includes(el));
        if (tabs.includes(row)) {
          inTabs(action, row, tabs, rows);
        } else if (action === 'up' && rows[0] === row) {
          focus(tabs.length > 0 ? entryRow() : document.querySelector<HTMLElement>(CURSOR_TOP) ?? row);
        } else if (action === 'up' || action === 'down') {
          focus(step(rows, row, action === 'up' ? -1 : 1));
        } else if (action === 'left' || action === 'back') {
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
        // A focused control, such as a segmented choice, uses the arrow keys itself.
        if (!action || e.defaultPrevented) {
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
