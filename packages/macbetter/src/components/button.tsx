import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import type * as React from "react"
import { cx, join } from "../lib/cx"
import { LabelTooltip } from "../lib/label-tooltip"
import { ButtonLabel, splitLabel, warnTextOnly } from "../lib/label-visibility"
import type { LabelVisibility } from "../lib/label-visibility"

type ButtonVariant = "filled" | "tinted" | "bezeled" | "plain" | "glass"
type ButtonTone = "accent" | "neutral" | "destructive"
type ButtonSize = "sm" | "md" | "lg"
type ButtonShape = "auto" | "capsule" | "circle"

type ButtonProps = React.ComponentProps<typeof ButtonPrimitive> & {
  /** `bezeled` is the standard push button; `filled` is the one default action in a view. */
  variant?: ButtonVariant
  tone?: ButtonTone
  size?: ButtonSize
  /** `auto` follows the platform: rounded rectangles on macOS, capsules on touch. */
  shape?: ButtonShape
  /** Stretches to the container's width, like a sheet's primary action on iOS. */
  block?: boolean
  /**
   * Whether an icon button shows its text label. `auto` hides it in compact width; a hidden label
   * still names the button and shows as a tooltip.
   */
  labelVisibility?: LabelVisibility
}

function Button({
  variant = "bezeled",
  tone = "accent",
  size = "md",
  shape = "auto",
  block,
  labelVisibility,
  className,
  children,
  ...props
}: ButtonProps) {
  const collapsible = labelVisibility === "auto" || labelVisibility === "never"
  const split = collapsible ? splitLabel(children, "mb-button-label") : null
  if (split && split.hasLabel && !split.hasIcon) warnTextOnly("Button")
  const active = split?.hasLabel && split.hasIcon ? labelVisibility : undefined
  const button = (
    <ButtonPrimitive
      data-variant={variant}
      data-tone={tone}
      data-size={size}
      data-shape={shape}
      data-block={block ? "" : undefined}
      data-label-visibility={active}
      className={cx("mb-button", className)}
      {...props}
    >
      {active ? split?.children : children}
    </ButtonPrimitive>
  )
  return active && split ? <LabelTooltip label={split.label}>{button}</LabelTooltip> : button
}

function ButtonSpinner({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-show="pending"
      data-motion="essential"
      className={join("mb-button-spinner", className)}
      {...props}
    />
  )
}

export { Button, ButtonLabel, ButtonSpinner }
export type { ButtonProps, ButtonShape, ButtonSize, ButtonTone, ButtonVariant, LabelVisibility }
