import { type RenderProp, renderElement } from "@ui-sdk/react/primitive"
import type * as React from "react"
import { join } from "../lib/cx"

type SafeAreaEdge = "top" | "bottom" | "left" | "right"
type SafeAreaEdges = SafeAreaEdge | "horizontal" | "vertical" | "all"

type SafeAreaProps = React.ComponentProps<"div"> & {
  /** The sides to pad by the safe-area insets. Left and right are physical, like the hardware. */
  edges?: SafeAreaEdges | SafeAreaEdges[]
  /** The least padding on each padded side, as a number of pixels or a CSS length, for where the inset is zero. */
  min?: number | string
  /** Renders a different element, such as `<main />`, with the safe area's props. */
  render?: RenderProp
}

const order: SafeAreaEdge[] = ["top", "right", "bottom", "left"]
const groups: Record<SafeAreaEdges, SafeAreaEdge[]> = {
  top: ["top"],
  bottom: ["bottom"],
  left: ["left"],
  right: ["right"],
  horizontal: ["left", "right"],
  vertical: ["top", "bottom"],
  all: order,
}

/** The sides an `edges` value pads, in top, right, bottom, left order. */
function safeAreaEdges(edges: SafeAreaEdges | SafeAreaEdges[] = "all"): SafeAreaEdge[] {
  const wanted = new Set((Array.isArray(edges) ? edges : [edges]).flatMap((edge) => groups[edge] ?? []))
  return order.filter((edge) => wanted.has(edge))
}

/**
 * Pads its content clear of the notch, the Dynamic Island, the home indicator and rounded
 * corners. Inside a `DeviceFrame` it uses the frame's insets; on a device, `env(safe-area-inset-*)`.
 * The sides it pads count as zero for what's inside, so nested bars don't pad twice.
 */
function SafeArea({ edges = "all", min, className, style, render, ...props }: SafeAreaProps) {
  const minimum = min === undefined ? undefined : typeof min === "number" ? `${min}px` : min
  return renderElement(
    "div",
    {
      ...props,
      "data-edges": safeAreaEdges(edges).join(" "),
      className: join("mb-safe-area", className),
      style: minimum === undefined ? style : ({ ...style, "--mb-safe-area-min": minimum } as React.CSSProperties),
    },
    render
  )
}

export { SafeArea, safeAreaEdges }
export type { SafeAreaEdge, SafeAreaEdges, SafeAreaProps }
