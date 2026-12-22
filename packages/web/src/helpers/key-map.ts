/**
 * What a key press asks the cursor to do.
 */
export type KeyAction = 'up' | 'down' | 'left' | 'right' | 'enter' | 'back';

/**
 * Maps key presses to cursor actions: WASD and the arrow keys move, Enter
 * opens, Backspace goes back.
 */
export class KeyMap {
  private static readonly _ACTIONS: Record<string, KeyAction> = {
    w: 'up',
    arrowup: 'up',
    s: 'down',
    arrowdown: 'down',
    a: 'left',
    arrowleft: 'left',
    d: 'right',
    arrowright: 'right',
    enter: 'enter',
    backspace: 'back',
  };

  /**
   * The action for a key press, or null when the press should be left alone:
   * an unmapped key, any modifier held (so copy and paste still work), or
   * typing in a text field.
   *
   * @param {KeyboardEvent} e - Key event.
   * @returns {KeyAction | null} Action.
   */
  static action(e: KeyboardEvent): KeyAction | null {
    if (e.ctrlKey || e.metaKey || e.altKey || KeyMap._isEditable(e.target)) {
      return null;
    }
    return KeyMap._ACTIONS[e.key.toLowerCase()] ?? null;
  }

  /**
   * Whether a key event target accepts typed text.
   *
   * @param {EventTarget | null} target - Event target.
   * @returns {boolean} True for inputs, text areas, and editable elements.
   */
  private static _isEditable(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    return target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
  }
}
