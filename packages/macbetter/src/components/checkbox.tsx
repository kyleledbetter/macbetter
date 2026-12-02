import {
  Checkbox as CheckboxPrimitive,
  CheckboxGroup as CheckboxGroupPrimitive,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
} from "@ui-sdk/react/checkbox"
import type * as React from "react"
import { cx } from "../lib/cx"
import type { SystemColor } from "../lib/theme"

type CheckboxProps = Omit<React.ComponentProps<typeof CheckboxPrimitive>, "children"> & {
  /** The checkbox's title. With it, the box and its text are one label, as `NSButton(checkboxWithTitle:)` is. */
  children?: React.ReactNode
  /** A line of secondary text under the title. */
  description?: React.ReactNode
  /** `circle` is the selection circle of Reminders, Mail and Notes on every platform. `square` is the Mac's box, which touch draws as a circle anyway. */
  shape?: "square" | "circle"
  /** The fill, from the system palette. Defaults to the accent. */
  color?: SystemColor | "accent"
  /** `ring` is Reminders' completion circle: checked, a tinted ring around a dot instead of a fill and a check. */
  variant?: "fill" | "ring"
}

function CheckboxIndicator({ className, ...props }: React.ComponentProps<typeof CheckboxIndicatorPrimitive>) {
  return (
    <CheckboxIndicatorPrimitive className={cx("mb-checkbox-indicator", className)} {...props}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="mb-checkbox-glyph">
        <path className="mb-checkbox-check" pathLength={1} d="M4.25 8.4 6.9 11 11.75 5" />
        <path className="mb-checkbox-dash" pathLength={1} d="M4.5 8h7" />
        <circle className="mb-checkbox-dot" cx="8" cy="8" r="5" />
      </svg>
    </CheckboxIndicatorPrimitive>
  )
}

function Checkbox({ className, children, description, shape, color, variant, ...props }: CheckboxProps) {
  const ring = variant === "ring"
  const box = (
    <CheckboxPrimitive
      data-shape={shape === "circle" || ring ? "circle" : undefined}
      data-color={color}
      data-variant={ring ? "ring" : undefined}
      className={cx("mb-checkbox", className)}
      {...props}
    >
      <CheckboxIndicator />
    </CheckboxPrimitive>
  )
  if (children == null && description == null) return box
  return (
    <label className="mb-checkbox-label">
      {box}
      <span className="mb-checkbox-text">
        <span className="mb-checkbox-title">{children}</span>
        {description == null ? null : <span className="mb-checkbox-description">{description}</span>}
      </span>
    </label>
  )
}

function CheckboxGroup({ className, ...props }: React.ComponentProps<typeof CheckboxGroupPrimitive>) {
  return <CheckboxGroupPrimitive className={cx("mb-checkbox-group", className)} {...props} />
}

export { Checkbox, CheckboxGroup, CheckboxIndicator }
export type { CheckboxProps }
