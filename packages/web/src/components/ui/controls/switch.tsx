// Packages
import React from 'react';
import * as RadixSwitch from '@radix-ui/react-switch';

/**
 * Props for the Switch component.
 */
interface SwitchProps {
  /**
   * Current checked state.
   */
  checked: boolean;

  /**
   * Called when the switch is toggled.
   */
  onCheckedChange: (checked: boolean) => void;

  /**
   * Accessible label.
   */
  label?: string;

  /**
   * Accessible name when there is no visible label.
   */
  ariaLabel?: string;

  /**
   * Whether the switch is disabled.
   */
  disabled?: boolean;

  /**
   * Size variant. Defaults to 'md'.
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Form field name for native submission.
   */
  name?: string;

  /**
   * Form field value submitted when checked.
   */
  value?: string;
}

const BASE_CLASSES = 'relative inline-block rounded-full border-none bg-[image:var(--arw-fader-well)] shadow-[shadow:var(--arw-fader-well-shadow)] cursor-pointer data-[state=checked]:bg-[image:var(--arw-fader-track)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed';

const THUMB_BASE_CLASSES = 'block rounded-full bg-[image:var(--arw-fader-knob)] shadow-[shadow:var(--arw-fader-knob-shadow)] transition duration-150 will-change-transform data-[state=unchecked]:brightness-75';

/**
 * Tailwind classes for the track, per size.
 */
const TRACK_SIZE_CLASSES: Record<NonNullable<SwitchProps['size']>, string> = {
  sm: 'w-8 h-4 p-0.5',
  md: 'w-11 h-6 p-0.5',
  lg: 'w-14 h-[1.875rem] p-[0.1875rem]',
};

/**
 * Tailwind classes for the thumb, per size (unchecked size + checked translate).
 */
const THUMB_SIZE_CLASSES: Record<NonNullable<SwitchProps['size']>, string> = {
  sm: 'w-3 h-3 data-[state=checked]:translate-x-4',
  md: 'w-5 h-5 data-[state=checked]:translate-x-5',
  lg: 'w-6 h-6 data-[state=checked]:translate-x-[1.625rem]',
};

/**
 * fader Switch (Radix wrapper): a silver knob in a recessed track that lights
 * up slate when on. The knob also brightens, so state never rests on hue.
 *
 * @param {SwitchProps} props - Component props.
 * @returns {React.JSX.Element} The rendered switch.
 */
function Switch({
  checked,
  onCheckedChange,
  label,
  ariaLabel,
  disabled = false,
  size = 'md',
  name,
  value,
}: SwitchProps): React.JSX.Element {
  const root = (
    <RadixSwitch.Root
      className={`${BASE_CLASSES} ${TRACK_SIZE_CLASSES[size]} ${label ? '' : 'disabled:opacity-40'}`.trim()}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      {...(name && { name })}
      {...(value !== undefined && { value })}
      {...((label ?? ariaLabel) && { 'aria-label': label ?? ariaLabel })}>
      <RadixSwitch.Thumb className={`${THUMB_BASE_CLASSES} ${THUMB_SIZE_CLASSES[size]}`} />
    </RadixSwitch.Root>
  );

  if (!label) {
    return root;
  }

  return (
    <label className={`inline-flex items-center gap-2 ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}>
      {root}
      <span className='select-none text-sm text-foreground'>{label}</span>
    </label>
  );
}

export default Switch;
