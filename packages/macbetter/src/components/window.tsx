"use client"

import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import * as React from "react"
import { join } from "../lib/cx"
import {
  COMPACT_WIDTH,
  createWindowStore,
  usePaneToggle,
  useWindowPane,
  useWindowSelector,
  WindowStoreContext,
} from "../lib/window-pane"
import type { ButtonProps } from "./button"
import { PaneToggle } from "../lib/pane-toggle"

type WindowProps = React.ComponentProps<"div"> & {
  /** Draws the window as it looks behind the key window: gray traffic lights, quieter chrome. */
  inactive?: boolean
}

function Window({ inactive, className, ref, ...props }: WindowProps) {
  const [store] = React.useState(createWindowStore)
  const attach = React.useCallback(
    (node: HTMLDivElement | null) => {
      store.attach(node)
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref, store]
  )
  return (
    <WindowStoreContext.Provider value={store}>
      <div
        ref={attach}
        role="group"
        data-inactive={inactive ? "" : undefined}
        className={join("mb-window", className)}
        {...props}
      />
    </WindowStoreContext.Provider>
  )
}

type WindowTitlebarProps = React.ComponentProps<"div"> & {
  /** `unified` is the 52px title bar that holds a toolbar; `compact` is the 28px title-only bar. */
  variant?: "unified" | "compact"
  /** Draws the hairline between the title bar and the content. */
  bordered?: boolean
}

function WindowTitlebar({ variant = "unified", bordered = true, className, ...props }: WindowTitlebarProps) {
  return (
    <div
      data-variant={variant}
      data-bordered={bordered ? "" : undefined}
      data-motion="essential"
      className={join("mb-window-titlebar", className)}
      {...props}
    />
  )
}

type WindowTitleProps = React.ComponentProps<"div"> & {
  /**
   * `leading` beside a unified toolbar. `center` keeps the title in the middle of the bar whatever sits on
   * either side, and truncates it before it reaches them; no spacer needed.
   */
  align?: "center" | "leading"
  subtitle?: React.ReactNode
}

function WindowTitle({ align = "leading", subtitle, className, children, ...props }: WindowTitleProps) {
  return (
    <div data-align={align} className={join("mb-window-title", className)} {...props}>
      <span className="mb-window-title-text">{children}</span>
      {subtitle ? <span className="mb-window-subtitle">{subtitle}</span> : null}
    </div>
  )
}

type TrafficLight = "close" | "minimize" | "zoom"

const glyphs: Record<TrafficLight, React.ReactNode> = {
  close: <path d="M3.5 3.5l5 5m0-5l-5 5" strokeWidth="1.3" strokeLinecap="round" />,
  minimize: <path d="M2.8 6h6.4" strokeWidth="1.4" strokeLinecap="round" />,
  zoom: <path d="M3.3 3.3h4L3.3 7.3zM8.7 8.7h-4l4-4z" fill="currentColor" stroke="none" />,
}

const lightLabels: Record<TrafficLight, string> = { close: "Close", minimize: "Minimize", zoom: "Zoom" }

type WindowTrafficLightsProps = Omit<React.ComponentProps<"div">, "children"> & {
  onClose?: React.MouseEventHandler<HTMLElement>
  onMinimize?: React.MouseEventHandler<HTMLElement>
  onZoom?: React.MouseEventHandler<HTMLElement>
}

function WindowTrafficLights({ onClose, onMinimize, onZoom, className, ...props }: WindowTrafficLightsProps) {
  const handlers: Record<TrafficLight, WindowTrafficLightsProps["onClose"]> = {
    close: onClose,
    minimize: onMinimize,
    zoom: onZoom,
  }
  const interactive = Boolean(onClose || onMinimize || onZoom)

  return (
    <div
      role={interactive ? "group" : undefined}
      aria-label={interactive ? "Window controls" : undefined}
      aria-hidden={interactive ? undefined : true}
      className={join("mb-window-traffic-lights", className)}
      {...props}
    >
      {(Object.keys(glyphs) as TrafficLight[]).map((light) => {
        const glyph = (
          <svg viewBox="0 0 12 12" aria-hidden="true" className="mb-window-traffic-light-glyph">
            {glyphs[light]}
          </svg>
        )
        const onClick = handlers[light]
        return onClick ? (
          <ButtonPrimitive
            key={light}
            data-light={light}
            aria-label={lightLabels[light]}
            onClick={onClick}
            className="mb-window-traffic-light"
          >
            {glyph}
          </ButtonPrimitive>
        ) : (
          <span key={light} data-light={light} className="mb-window-traffic-light">
            {glyph}
          </span>
        )
      })}
    </div>
  )
}

/** What comes before a centered title: traffic lights, an app name, a menu. */
function WindowTitlebarLeading({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-window-titlebar-leading", className)} {...props} />
}

/** A control held in the middle of the bar, like Calendar's Day, Week, Month and Year. Centers like a centered title. */
function WindowTitlebarCenter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-window-titlebar-center", className)} {...props} />
}

/** What comes after a centered title, held against the trailing edge: a toolbar, an account menu. */
function WindowTitlebarTrailing({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-window-titlebar-trailing", className)} {...props} />
}

/** Width, collapse and saving, shared by `WindowSidebar` and an edge `Inspector`. */
type WindowPaneProps = {
  /** Adds a divider on the pane's inner edge that people can drag, with the keyboard too. macOS only. */
  resizable?: boolean
  /** The width at first, in pixels, and where a double-click on the divider returns it. */
  defaultWidth?: number
  minWidth?: number
  maxWidth?: number
  /** Lets the pane collapse: from a toggle button, Enter on the divider, or a drag well past `minWidth`. */
  collapsible?: boolean
  /** The width in pixels, to control it. */
  width?: number
  /** Runs on every frame of a drag and every key, with the width in pixels. */
  onWidthChange?: (width: number) => void
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** Saves the width and collapsed state in localStorage under this key and restores them on the next visit. */
  autoSaveId?: string
  /** Names the divider. */
  dividerLabel?: string
}

type WindowSidebarProps = React.ComponentProps<"div"> &
  WindowPaneProps & {
    /**
     * `edge` runs the sidebar the full height of the window, edge to edge, as current macOS does.
     * `floating` insets it as a pane of glass with its own shadow, as macOS 26 did.
     */
    variant?: "edge" | "floating"
  }

function WindowSidebar({
  variant = "edge",
  resizable = false,
  defaultWidth,
  minWidth = 180,
  maxWidth = 400,
  collapsible = true,
  width,
  onWidthChange,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  autoSaveId,
  dividerLabel = "Resize sidebar",
  id: idProp,
  className,
  ref,
  ...props
}: WindowSidebarProps) {
  const generated = React.useId()
  const id = idProp ?? `mb-window-sidebar${generated.replace(/:/g, "")}`
  const pane = useWindowPane({
    side: "sidebar",
    id,
    property: "--mb-window-sidebar-width",
    resizable,
    defaultWidth: defaultWidth ?? 220,
    explicitWidth: defaultWidth !== undefined || width !== undefined,
    minWidth,
    maxWidth,
    collapsible,
    width,
    onWidthChange,
    collapsed,
    defaultCollapsed,
    onCollapsedChange,
    autoSaveId,
    dividerLabel,
    overlay: true,
  })
  const attach = React.useCallback(
    (node: HTMLDivElement | null) => {
      pane.ref(node)
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [pane.ref, ref]
  )
  return (
    <>
      <div
        ref={attach}
        id={id}
        data-variant={variant}
        data-collapsed={pane.collapsed && !pane.compact ? "" : undefined}
        data-overlay={pane.overlayOpen ? "" : undefined}
        data-motion="essential"
        className={join("mb-window-sidebar", className)}
        {...props}
        style={pane.style ? { ...pane.style, ...props.style } : props.style}
      />
      {pane.resizer}
    </>
  )
}

/** Whether the window's sidebar is shown, and a way to show or hide it, for controls of your own. */
function useWindowSidebar() {
  const { expanded, controls, toggle } = usePaneToggle("sidebar")
  const compact = useWindowSelector((s) => s.width > 0 && s.width < COMPACT_WIDTH, false)
  return { expanded: expanded ?? true, compact, sidebarId: controls, toggle }
}

type WindowSidebarToggleProps = Omit<ButtonProps, "children"> & {
  /** Replaces the glyph. The button keeps its Show Sidebar and Hide Sidebar name. */
  children?: React.ReactNode
  /**
   * The key combination that toggles the sidebar while focus is in the window, in `aria-keyshortcuts`
   * form. ⌃⌘S by default, as on macOS. `false` turns it off.
   */
  shortcut?: string | false
}

/** Shows and hides the window's sidebar. Put it in the title bar, or in the sidebar's header. */
function WindowSidebarToggle({ shortcut = "Control+Meta+S", ...props }: WindowSidebarToggleProps) {
  return (
    <PaneToggle
      side="sidebar"
      shortcut={shortcut || undefined}
      showLabel="Show Sidebar"
      hideLabel="Hide Sidebar"
      {...props}
    />
  )
}

/**
 * The top of a sidebar, level with the title bar: traffic lights, an app name, a workspace menu,
 * or nothing. It keeps its height when empty, so the list below starts where it would beside the lights.
 */
function WindowSidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-window-sidebar-header", className)} {...props} />
}

type WindowAppNameProps = React.ComponentProps<"span"> & {
  /** A 20-point app icon or workspace avatar. Decorative: the name is what's read. */
  icon?: React.ReactNode
}

/** The app or workspace name where the traffic lights would sit. Put it inside a MenuTrigger to make it a switcher. */
function WindowAppName({ icon, className, children, ...props }: WindowAppNameProps) {
  return (
    <span className={join("mb-window-app-name", className)} {...props}>
      {icon ? (
        <span aria-hidden="true" className="mb-window-app-name-icon">
          {icon}
        </span>
      ) : null}
      <span className="mb-window-app-name-text">{children}</span>
    </span>
  )
}

function WindowBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-window-body", className)} {...props} />
}

export {
  useWindowSidebar,
  Window,
  WindowAppName,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitle,
  WindowTitlebar,
  WindowTitlebarCenter,
  WindowTitlebarLeading,
  WindowTitlebarTrailing,
  WindowTrafficLights,
}
export type {
  WindowAppNameProps,
  WindowPaneProps,
  WindowProps,
  WindowSidebarProps,
  WindowSidebarToggleProps,
  WindowTitlebarProps,
  WindowTitleProps,
  WindowTrafficLightsProps,
}
