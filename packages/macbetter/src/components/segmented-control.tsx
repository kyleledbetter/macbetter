import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from "@ui-sdk/react/segmented-control"
import type * as React from "react"
import { cx } from "../lib/cx"
import { wrapText } from "../lib/text-label"

type SegmentedControlProps = Omit<React.ComponentProps<typeof SegmentedControlPrimitive>, "children"> & {
  children?: React.ReactNode
  size?: "sm" | "md" | "lg"
  /** Stretches across the container with equal-width segments. */
  block?: boolean
}

function SegmentedControl({ size = "md", block, className, children, ...props }: SegmentedControlProps) {
  return (
    <SegmentedControlPrimitive
      data-size={size}
      data-block={block ? "" : undefined}
      className={cx("mb-segmented-control", className)}
      {...props}
    >
      <SegmentedControlIndicator className="mb-segmented-control-indicator" />
      {children}
    </SegmentedControlPrimitive>
  )
}

function SegmentedControlItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SegmentedControlItemPrimitive>) {
  return (
    <SegmentedControlItemPrimitive className={cx("mb-segmented-control-item", className)} {...props}>
      {wrapText(children, "mb-segmented-control-label")}
    </SegmentedControlItemPrimitive>
  )
}

export { SegmentedControl, SegmentedControlItem }
export type { SegmentedControlProps }
