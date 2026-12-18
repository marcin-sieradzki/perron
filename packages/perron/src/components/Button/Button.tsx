'use client'
// Button: a native <button> from Base UI's Button that runs one action, in ink or, for the one main
// action of a screen, in the brand yellow, or, given `selected`, turns one thing on and off, with
// `aria-pressed`. The spec is docs/components/button.md.
import { Button as BaseButton } from '@base-ui/react/button'
import { useState } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import './Button.css'

/**
 * Whether an icon prop renders anything: `false`, `true`, `null`, `undefined` and `''` leave no
 * icon span.
 */
const rendersSomething = (node: ReactNode) =>
  node != null && typeof node !== 'boolean' && node !== ''

/**
 * What `onSelectedChange` gets as its last argument, as Base UI's Toggle gives its own: the reason,
 * the press's native event, and `cancel()`, which keeps an uncontrolled button as it was.
 */
export interface ButtonSelectedChangeDetails {
  /** Why the state asks to change: `'none'`, as Base UI's Toggle says for a press. */
  reason: 'none'
  /** The press's native event. */
  event: globalThis.MouseEvent
  /** Keeps the state as it was, for a button that keeps it itself. */
  cancel: () => void
  /** Whether `cancel()` was called. */
  readonly isCanceled: boolean
}

export interface ButtonProps extends Omit<
  BaseButton.Props,
  'className' | 'style' | 'color' | 'children' | 'disabled' | 'ref'
> {
  /**
   * How much the button stands out: `solid` is filled, for the action a panel is for; `outline`
   * is an edge only, for the actions beside it.
   * @default 'solid'
   */
  variant?: 'solid' | 'outline'
  /**
   * The intent: `neutral` is ink, for every action but the main one; `brand` is the brand yellow,
   * for the one main action of a screen.
   * @default 'neutral'
   */
  color?: 'neutral' | 'brand'
  /**
   * The button's height, a step of the control-height scale it shares with every control in its
   * row: `medium` is `size.control-height.md`; `small` is `size.control-height.sm`, for dense rows
   * and panels. Its icons are `icon.size.400` in both.
   * @default 'medium'
   */
  size?: 'small' | 'medium'
  /**
   * Whether the button ignores the pointer and the keys. A disabled button leaves the tab order
   * unless `focusableWhenDisabled` is set.
   * @default false
   */
  disabled?: boolean
  /**
   * Whether the button fills the width of its container, such as a bottom sheet's main action.
   * Sets `data-full-width`.
   * @default false
   */
  fullWidth?: boolean
  /**
   * Whether the button, a toggle such as "Follow", is on, when the caller controls it: `true` or
   * `false` sets `aria-pressed` and draws the button on or off, and `true` sets `data-selected`.
   * Left out, with `defaultSelected` left out too, the button is no toggle and has no
   * `aria-pressed`.
   */
  selected?: boolean
  /**
   * Whether the toggle is on at first, when Button keeps the state itself: given, the button is a
   * toggle that a press turns on and off. Left out, with `selected` left out too, it is no toggle.
   */
  defaultSelected?: boolean
  /**
   * Called when a press, by click, Enter or Space, asks a toggle to turn on or off, with the new
   * state as `selected`; `details.reason` is `'none'`, and `details.cancel()` keeps an
   * uncontrolled button as it was. `event` is `details.event`. Called only for a toggle, one given
   * `selected` or `defaultSelected`.
   */
  onSelectedChange?: (
    event: globalThis.MouseEvent,
    selected: boolean,
    details: ButtonSelectedChangeDetails,
  ) => void
  /**
   * An icon before the label, in reading order, so it moves to the right in right-to-left text.
   * Hidden from screen readers: the label names the button.
   */
  startIcon?: ReactNode
  /**
   * An icon after the label, in reading order. Hidden from screen readers: the label names the
   * button.
   */
  endIcon?: ReactNode
  /**
   * The label: the words that name the action, in sentence case. Required in practice: a button
   * with no words is an IconButton.
   */
  children?: ReactNode
  /** Classes for the root, merged after `pn-Button`. */
  className?: string
  /** Inline styles for the root. */
  style?: CSSProperties
  /** The root element. */
  ref?: Ref<HTMLButtonElement>
}

/** A button that runs one action on the screen it sits on, such as "Show departures". */
export function Button({
  variant = 'solid',
  color = 'neutral',
  size = 'medium',
  disabled = false,
  fullWidth = false,
  selected,
  defaultSelected,
  onSelectedChange,
  onClick,
  startIcon,
  endIcon,
  children,
  className,
  style,
  ref,
  ...rest
}: ButtonProps) {
  // CR-15: the state a toggle keeps itself, read only while `selected` is left out
  const [kept, setKept] = useState(defaultSelected ?? false)
  const toggle = selected !== undefined || defaultSelected !== undefined
  const on = toggle ? (selected ?? kept) : undefined
  const handleClick: NonNullable<BaseButton.Props['onClick']> = (event) => {
    onClick?.(event)
    if (!toggle) return
    let isCanceled = false
    const details: ButtonSelectedChangeDetails = {
      reason: 'none',
      event: event.nativeEvent,
      cancel: () => {
        isCanceled = true
      },
      get isCanceled() {
        return isCanceled
      },
    }
    onSelectedChange?.(event.nativeEvent, !on, details)
    if (!isCanceled && selected === undefined) setKept(!on)
  }
  return (
    <BaseButton
      {...rest}
      ref={ref}
      disabled={disabled}
      className={className ? `pn-Button ${className}` : 'pn-Button'}
      style={style}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-full-width={fullWidth ? '' : undefined}
      onClick={handleClick}
      // CR-15: a toggle only when `selected` or `defaultSelected` is given, so a plain button has
      // no aria-pressed of its own, and a caller's `aria-pressed`, spread with the rest, still
      // reaches the root
      {...(on !== undefined && { 'aria-pressed': on })}
      data-selected={on ? '' : undefined}
    >
      {rendersSomething(startIcon) && (
        <span className="pn-Button-startIcon" aria-hidden="true">
          {startIcon}
        </span>
      )}
      <span className="pn-Button-label">{children}</span>
      {rendersSomething(endIcon) && (
        <span className="pn-Button-endIcon" aria-hidden="true">
          {endIcon}
        </span>
      )}
    </BaseButton>
  )
}
