"use client"

import type * as React from "react"
import { Button, type ButtonProps } from "../components/button"
import { cx } from "./cx"
import { type PaneSide, usePaneToggle, useWindowShortcut } from "./window-pane"

/** SF Symbols' sidebar.left and sidebar.right. */
function SidebarGlyph({ trailing }: { trailing?: boolean }) {
  return (
    <svg viewBox="0 0 20 16" fill="none" aria-hidden="true" focusable="false" className="mb-window-pane-toggle-glyph">
      <rect x="1.25" y="1.25" width="17.5" height="13.5" rx="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path d={trailing ? "M12.75 1.75v12.5" : "M7.25 1.75v12.5"} stroke="currentColor" strokeWidth="1.5" />
      <path
        d={trailing ? "M14.75 4.75h1.5M14.75 7h1.5M14.75 9.25h1.5" : "M3.75 4.75h1.5M3.75 7h1.5M3.75 9.25h1.5"}
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  )
}

type PaneToggleProps = Omit<ButtonProps, "children"> & {
  /** Replaces the glyph. The button keeps its Show and Hide name. */
  children?: React.ReactNode
}

function PaneToggle({
  side,
  shortcut,
  showLabel,
  hideLabel,
  trailing,
  className,
  children,
  onClick,
  ...props
}: PaneToggleProps & {
  side: PaneSide
  shortcut: string | undefined
  showLabel: string
  hideLabel: string
  trailing?: boolean
}) {
  const { store, expanded, controls, toggle } = usePaneToggle(side)
  useWindowShortcut(store, shortcut, () => toggle({ focus: true }))
  return (
    <Button
      variant="plain"
      tone="neutral"
      aria-label={expanded === false ? showLabel : hideLabel}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-keyshortcuts={shortcut}
      data-pane={side}
      className={cx("mb-window-pane-toggle", className)}
      onClick={(event, details) => {
        onClick?.(event, details)
        // detail is 0 for a click from the keyboard: move focus into a sidebar opened over the content.
        if (!event.defaultPrevented) toggle({ focus: event.detail === 0 })
      }}
      {...props}
    >
      {children ?? <SidebarGlyph trailing={trailing} />}
    </Button>
  )
}

export { PaneToggle }
export type { PaneToggleProps }
