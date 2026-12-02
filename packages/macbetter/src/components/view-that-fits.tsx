"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { join } from "../lib/cx"

type ViewThatFitsProps = React.ComponentProps<"div"> & {
  /** Where the shown option sits in the width it has. */
  align?: "start" | "center" | "end"
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T) {
  if (typeof ref === "function") ref(value)
  else if (ref) ref.current = value
}

/** The first option no wider than the space, or the last when none fits. */
function firstThatFits(widths: number[], available: number) {
  const index = widths.findIndex((width) => width <= available)
  return index === -1 ? Math.max(widths.length - 1, 0) : index
}

/**
 * SwiftUI's ViewThatFits: shows the first child that fits the width it's given and keeps the others
 * out of sight and out of the accessibility tree. Put the widest option first, such as a labeled
 * button, then a narrower one, such as an icon button. The server renders the first.
 */
function ViewThatFits({ align = "start", className, children, ref, ...props }: ViewThatFitsProps) {
  const options = React.Children.toArray(children)
  const [active, setActive] = React.useState(0)
  const root = React.useRef<HTMLDivElement | null>(null)
  const count = options.length

  React.useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const measure = () => {
      const style = getComputedStyle(element)
      const available = element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
      const widths = Array.from(element.children, (child) => (child as HTMLElement).offsetWidth)
      return firstThatFits(widths, available)
    }
    setActive(measure())
    if (typeof ResizeObserver === "undefined") return
    // Every option is measured at its own natural width, so the choice never depends on which one
    // is showing and switching can't loop. flushSync swaps it before this frame paints.
    const observer = new ResizeObserver(() => {
      const next = measure()
      flushSync(() => setActive(next))
    })
    observer.observe(element)
    for (const child of Array.from(element.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [count])

  const combined = React.useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node
      setRef(ref, node)
    },
    [ref]
  )

  const shown = Math.min(active, Math.max(count - 1, 0))
  return (
    <div ref={combined} data-align={align} className={join("mb-view-that-fits", className)} {...props}>
      {options.map((option, index) => {
        const isShown = index === shown
        return (
          <div
            key={index}
            className="mb-view-that-fits-option"
            data-active={isShown ? "" : undefined}
            aria-hidden={isShown ? undefined : true}
            inert={!isShown}
          >
            {option}
          </div>
        )
      })}
    </div>
  )
}

export { ViewThatFits, firstThatFits }
export type { ViewThatFitsProps }
