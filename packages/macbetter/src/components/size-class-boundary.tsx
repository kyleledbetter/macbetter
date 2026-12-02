"use client"

import { type RenderProp, renderElement } from "@ui-sdk/react/primitive"
import * as React from "react"
import { join } from "../lib/cx"
import { type SizeClassAxis, SizeClassProvider, useSizeClassBoundary } from "../lib/size-class-hooks"

type SizeClassBoundaryProps = React.ComponentProps<"div"> & {
  /** `horizontal` measures only its width; `both` also measures its height, for a box with a fixed height. */
  axis?: SizeClassAxis
  /** Renders a different element, such as `<main />`, with the boundary's props. */
  render?: RenderProp
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T) {
  if (typeof ref === "function") ref(value)
  else if (ref) ref.current = value
}

/**
 * A region with its own size class, like a pane or a window. It measures itself, sets
 * `data-size-class` and `data-vertical-size-class`, and is a CSS container named `mb-size-class`,
 * so `useSizeClass()` and `@container mb-size-class (width < 744px)` inside it follow its width.
 */
function SizeClassBoundary({ axis = "horizontal", className, render, ref, children, ...props }: SizeClassBoundaryProps) {
  const own = React.useRef<HTMLDivElement | null>(null)
  const state = useSizeClassBoundary(own, { axis })
  const combined = React.useCallback(
    (node: HTMLDivElement | null) => {
      own.current = node
      setRef(ref, node)
    },
    [ref]
  )
  return renderElement(
    "div",
    {
      ...props,
      ref: combined,
      "data-axis": axis,
      className: join("mb-size-class-boundary", className),
      children: <SizeClassProvider value={state}>{children}</SizeClassProvider>,
    },
    render
  )
}

export { SizeClassBoundary }
// The hooks are also exported here so the root `macbetter` entry carries them.
export { SizeClassProvider, useSizeClass, useSizeClassBoundary, useSizeClassState } from "../lib/size-class-hooks"
export type { SizeClassAxis, SizeClassBoundaryOptions, SizeClassState } from "../lib/size-class-hooks"
export type { SizeClassBoundaryProps }
