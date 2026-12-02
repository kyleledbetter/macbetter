"use client"

import * as React from "react"
import { cx, join } from "../lib/cx"
import { PaneToggle, type PaneToggleProps } from "../lib/pane-toggle"
import { useWindowPane, useWindowStore } from "../lib/window-pane"
import { Button, type ButtonProps } from "./button"
import type { WindowPaneProps } from "./window"

const InspectorContext = React.createContext<string | undefined>(undefined)

type InspectorProps = React.ComponentProps<"aside"> &
  WindowPaneProps & {
    /**
     * `edge` is a column at the window's trailing edge with a hairline before it. `floating` is a
     * rounded pane of material that floats over the content.
     */
    variant?: "edge" | "floating"
  }

/**
 * A trailing panel with details about the selected content, like SwiftUI's inspector. Put it in a
 * Window after WindowBody, or in a NavigationSplitViewDetail's `inspector`. It's a complementary
 * landmark named by its InspectorTitle.
 */
function Inspector({
  variant = "edge",
  resizable = false,
  defaultWidth,
  minWidth = 220,
  maxWidth = 400,
  collapsible = true,
  width,
  onWidthChange,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  autoSaveId,
  dividerLabel = "Resize inspector",
  id: idProp,
  className,
  ref,
  "aria-label": label,
  ...props
}: InspectorProps) {
  const titleId = React.useId()
  const id = idProp ?? `mb-inspector${titleId.replace(/:/g, "")}`
  // Only an edge inspector inside a window takes part in the window's layout.
  // In a split view's detail column, the column is the window it takes part in.
  const inWindow = useWindowStore("inspector") !== null && variant === "edge"
  const pane = useWindowPane({
    side: "inspector",
    id,
    property: "--mb-inspector-width",
    resizable: resizable && inWindow,
    defaultWidth: defaultWidth ?? 264,
    explicitWidth: inWindow && (defaultWidth !== undefined || width !== undefined),
    minWidth,
    maxWidth,
    collapsible: collapsible && inWindow,
    width,
    onWidthChange,
    collapsed,
    defaultCollapsed,
    onCollapsedChange,
    autoSaveId,
    dividerLabel,
    overlay: false,
  })
  const attach = React.useCallback(
    (node: HTMLElement | null) => {
      pane.ref(node)
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [pane.ref, ref]
  )
  return (
    <InspectorContext.Provider value={titleId}>
      <aside
        ref={attach}
        id={id}
        aria-label={label}
        aria-labelledby={label ? undefined : titleId}
        data-variant={variant}
        data-collapsed={pane.collapsed ? "" : undefined}
        data-motion={inWindow ? "essential" : undefined}
        className={join("mb-inspector", className)}
        {...props}
        style={pane.style ? { ...pane.style, ...props.style } : props.style}
      />
      {pane.resizer}
    </InspectorContext.Provider>
  )
}

type InspectorToggleProps = PaneToggleProps & {
  /** A key combination in `aria-keyshortcuts` form, like `Alt+Meta+I`. None by default: there's no single standard. */
  shortcut?: string
}

/**
 * Shows and hides the window's inspector. Put it at the trailing end of the title bar, or in the
 * toolbar of a NavigationSplitViewDetail that has an `inspector`, where in compact width it opens the inspector's sheet.
 */
function InspectorToggle({ shortcut, ...props }: InspectorToggleProps) {
  return (
    <PaneToggle
      side="inspector"
      shortcut={shortcut}
      showLabel="Show Inspector"
      hideLabel="Hide Inspector"
      trailing
      {...props}
    />
  )
}

/** The bar across the top: an InspectorTitle and, optionally, an InspectorClose. */
function InspectorHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-inspector-header", className)} {...props} />
}

function InspectorTitle({ className, id, ...props }: React.ComponentProps<"h2">) {
  const titleId = React.useContext(InspectorContext)
  return <h2 id={id ?? titleId} className={join("mb-inspector-title", className)} {...props} />
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Hides the inspector. Named "Close Inspector" unless you name it. You handle `onClick`. */
function InspectorClose({ className, children, "aria-label": label, ...props }: ButtonProps) {
  return (
    <Button
      variant="plain"
      tone="neutral"
      size="sm"
      shape="circle"
      aria-label={children ? label : (label ?? "Close Inspector")}
      className={cx("mb-inspector-close", className)}
      {...props}
    >
      {children ?? <CloseGlyph />}
    </Button>
  )
}

/** The scrolling area below the header, holding InspectorSections. */
function InspectorBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-inspector-body", className)} {...props} />
}

function InspectorSection({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={join("mb-inspector-section", className)} {...props} />
}

type InspectorSectionTitleProps = React.ComponentProps<"h3"> & {
  /** A control at the trailing end of the title row, like an add button. */
  action?: React.ReactNode
}

function InspectorSectionTitle({ action, className, ...props }: InspectorSectionTitleProps) {
  return (
    <div className="mb-inspector-section-header">
      <h3 className={join("mb-inspector-section-title", className)} {...props} />
      {action ? <div className="mb-inspector-section-action">{action}</div> : null}
    </div>
  )
}

export {
  Inspector,
  InspectorBody,
  InspectorClose,
  InspectorHeader,
  InspectorSection,
  InspectorSectionTitle,
  InspectorTitle,
  InspectorToggle,
}
export type { InspectorProps, InspectorSectionTitleProps, InspectorToggleProps }
