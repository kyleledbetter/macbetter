"use client"

// The machinery behind a Window's resizable, collapsible sidebar and inspector. The window keeps
// its CSS grid; each pane's column is driven by a ui-sdk Resizable group laid over the window,
// whose only visible part is the divider on the pane's edge.

import {
  createResizableController,
  Resizable,
  ResizableHandle,
  type ResizableLayoutChangeDetails,
  ResizablePanel,
} from "@ui-sdk/react/resizable"
import * as React from "react"

type PaneSide = "sidebar" | "inspector"

type PaneEntry = {
  id: string
  /** Shown: open beside the content, or open over it at a compact width. */
  expanded: boolean
  /** The width it takes from the window, 0 while collapsed. */
  width: number
  toggle: (options?: { focus?: boolean }) => void
  close: () => void
}

/** Below this width a window hides its sidebar. Matches `@container (width < 540px)` in window.css. */
const COMPACT_WIDTH = 540
/** The narrowest the content between a sidebar and an inspector gets from a drag, unless WindowBody sets a min-width. */
const BODY_MIN_WIDTH = 240
const HANDLE_WIDTH = 8

function createWindowStore() {
  const panes: Partial<Record<PaneSide, PaneEntry>> = {}
  const listeners = new Set<() => void>()
  let element: HTMLElement | null = null
  let width = 0
  let bodyMin = BODY_MIN_WIDTH
  let observer: ResizeObserver | null = null
  const notify = () => {
    for (const listener of listeners) listener()
  }
  const observe = () => {
    if (!element || observer || typeof ResizeObserver === "undefined") return
    observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width)
      const body = element?.querySelector(":scope > :is(.mb-window-body, .mb-navigation-split-view-column-body)")
      const min = body ? Number.parseFloat(getComputedStyle(body).minWidth) || BODY_MIN_WIDTH : BODY_MIN_WIDTH
      if (next !== width || min !== bodyMin) {
        width = next
        bodyMin = min
        notify()
      }
    })
    observer.observe(element)
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    attach(node: HTMLElement | null) {
      observer?.disconnect()
      observer = null
      element = node
      if (node && (panes.sidebar || panes.inspector)) observe()
    },
    get element() {
      return element
    },
    get width() {
      return width
    },
    get bodyMin() {
      return bodyMin
    },
    get(side: PaneSide) {
      return panes[side]
    },
    set(side: PaneSide, entry: PaneEntry | undefined) {
      const previous = panes[side]
      if (
        previous &&
        entry &&
        previous.id === entry.id &&
        previous.expanded === entry.expanded &&
        previous.width === entry.width
      ) {
        panes[side] = entry
        return
      }
      panes[side] = entry
      if (entry) observe()
      notify()
    },
  }
}

type WindowStore = ReturnType<typeof createWindowStore>

const WindowStoreContext = React.createContext<WindowStore | null>(null)

/**
 * Where an Inspector and InspectorToggle find their pane when it isn't the window's: a split view's
 * detail column hosts its own. `false` means none (an inspector shown in a sheet), so the window's
 * own isn't used by mistake.
 */
const InspectorStoreContext = React.createContext<WindowStore | false | null>(null)

const noop = () => () => {}

/** The window's store, or for the inspector side the nearest host's, when there is one. */
function useWindowStore(side?: PaneSide) {
  const host = React.useContext(InspectorStoreContext)
  const owner = React.useContext(WindowStoreContext)
  if (side === "inspector" && host !== null) return host || null
  return owner
}

/** Re-renders only when what `select` reads from the window changes. */
function useWindowSelector<T>(select: (store: WindowStore) => T, server: T, side?: PaneSide): T {
  const store = useWindowStore(side)
  return React.useSyncExternalStore(
    store ? store.subscribe : noop,
    () => (store ? select(store) : server),
    () => server
  )
}

const motionQuery = "(prefers-reduced-motion: reduce)"

function reducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false
  return window.matchMedia(motionQuery).matches && document.documentElement.dataset.motion !== "full"
}

/** The spring's length, or the short fade that replaces it under Reduce Motion. */
function paneDuration() {
  return reducedMotion() ? 150 : 600
}

/** What a collapsing sidebar leaves in place: its traffic lights, and a sidebar button beside them. */
function isTrafficLights(node: Element) {
  return node.classList.contains("mb-window-traffic-lights") || node.matches('.mb-window-traffic-lights ~ .mb-window-pane-toggle[data-pane="sidebar"]')
}

// Fades a pane's content while its column animates. Web Animations, because base.css cuts every
// CSS transition on macbetter parts to nothing under Reduce Motion, and the short fade should stay.
function fadeContent(pane: HTMLElement, show: boolean) {
  if (typeof pane.animate !== "function") return
  const duration = reducedMotion() ? 150 : 300
  const keyframes = show ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }]
  for (const child of Array.from(pane.children)) {
    const targets = child.classList.contains("mb-window-sidebar-header") ? Array.from(child.children) : [child]
    for (const target of targets) {
      if (isTrafficLights(target)) continue
      target.animate(keyframes, {
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        delay: show ? duration / 3 : 0,
        fill: "backwards",
      })
    }
  }
}

type Saved = { width?: number; collapsed?: boolean }
const storageKey = (id: string) => `macbetter:window-pane:${id}`

function readSaved(id: string | undefined): Saved | null {
  if (!id || typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(storageKey(id))
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

function writeSaved(id: string | undefined, value: Saved) {
  if (!id) return
  try {
    window.localStorage.setItem(storageKey(id), JSON.stringify(value))
  } catch {}
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Chrome a hidden sidebar leaves on screen: its traffic lights, and a sidebar button beside them. */
function staysOnScreen(node: Element) {
  return Boolean(node.closest(".mb-window-traffic-lights")) || node.matches(".mb-window-traffic-lights ~ .mb-window-pane-toggle[data-pane=\"sidebar\"]")
}

const isRendered = (node: HTMLElement) => (typeof node.checkVisibility === "function" ? node.checkVisibility() : true)

/**
 * Where focus goes when the pane holding it closes, so the keyboard isn't stranded on <body> and the
 * window's shortcuts keep working: a button that toggles the pane, or else the window itself.
 */
function parkFocus(root: HTMLElement, pane: HTMLElement, id: string, compact: boolean): HTMLElement {
  const toggle = Array.from(root.querySelectorAll<HTMLElement>(`.mb-window-pane-toggle[aria-controls="${id}"]`)).find(
    (node) => (!pane.contains(node) || (!compact && staysOnScreen(node))) && !node.closest("[inert]") && isRendered(node)
  )
  const target = toggle ?? root
  if (!toggle && !root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1")
  target.focus({ preventScroll: true })
  return target
}

type PaneOptions = {
  side: PaneSide
  id: string
  /** The custom property on the pane that sets its width. */
  property: string
  resizable: boolean
  defaultWidth: number
  /** Whether the width was asked for, so a pane that wasn't keeps reading the window's CSS variable. */
  explicitWidth: boolean
  minWidth: number
  maxWidth: number
  collapsible: boolean
  width?: number
  onWidthChange?: (width: number) => void
  collapsed?: boolean
  defaultCollapsed: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  autoSaveId?: string
  dividerLabel: string
  /** A sidebar opens over the content when the window is narrow. */
  overlay: boolean
}

type PaneControl = {
  ref: React.RefCallback<HTMLElement>
  collapsed: boolean
  compact: boolean
  overlayOpen: boolean
  style: React.CSSProperties | undefined
  resizer: React.ReactNode
}

function useWindowPane(options: PaneOptions): PaneControl {
  const { side, id, property, resizable, minWidth, collapsible, overlay } = options
  const store = useWindowStore(side)
  const maxWidth = Math.max(options.maxWidth, minWidth)
  const defaultWidth = clamp(options.defaultWidth, minWidth, maxWidth)
  const latest = React.useRef(options)
  latest.current = options

  const controlledWidth = options.width !== undefined
  const controlledCollapsed = options.collapsed !== undefined
  const [widthState, setWidthState] = React.useState(defaultWidth)
  const [collapsedState, setCollapsedState] = React.useState(options.defaultCollapsed)
  const committedWidth = clamp(controlledWidth ? (options.width as number) : widthState, minWidth, maxWidth)
  const collapsed = collapsible && (controlledCollapsed ? (options.collapsed as boolean) : collapsedState)

  const [mounted, setMounted] = React.useState(false)
  const [overlayOpen, setOverlayOpen] = React.useState(false)
  const paneRef = React.useRef<HTMLElement | null>(null)
  const handleRef = React.useRef<HTMLDivElement | null>(null)
  const live = React.useRef(committedWidth)
  const collapsedRef = React.useRef(collapsed)
  collapsedRef.current = collapsed
  const frame = React.useRef(0)
  const animating = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [controller] = React.useState(createResizableController)

  const compact = useWindowSelector((s) => overlay && s.width > 0 && s.width < COMPACT_WIDTH, false, side)
  // The most this pane may take: its own maximum, less what the other pane and the body need.
  const fit = useWindowSelector((s) => {
    if (!s.width) return maxWidth
    const other = s.get(side === "sidebar" ? "inspector" : "sidebar")
    return Math.round(clamp(s.width - s.bodyMin - (other?.width ?? 0), minWidth, maxWidth))
  }, maxWidth, side)

  // The group spans the pane's largest width plus the divider, so its percentages map to fixed pixels.
  const span = maxWidth + HANDLE_WIDTH
  const ghostId = `${id}-size`
  const toPercent = (px: number) => (px / span) * 100
  const toPixels = (percent: number) => (percent / 100) * span

  const writeWidth = React.useCallback(
    (px: number) => {
      const pane = paneRef.current
      if (pane) pane.style.setProperty(property, `${Math.round(px)}px`)
      const handle = handleRef.current
      if (handle) {
        handle.setAttribute("aria-valuetext", collapsedRef.current ? "Collapsed" : `${Math.round(px)} pixels`)
      }
    },
    [id, property]
  )

  const animate = React.useCallback((show: boolean) => {
    const pane = paneRef.current
    if (!pane) return
    clearTimeout(animating.current)
    pane.setAttribute("data-animating", "")
    animating.current = setTimeout(() => pane.removeAttribute("data-animating"), paneDuration() + 50)
    fadeContent(pane, show)
  }, [])

  const save = React.useCallback(
    (next: Saved) => writeSaved(latest.current.autoSaveId, { width: Math.round(live.current), collapsed: collapsedRef.current, ...next }),
    []
  )

  // Records a collapse or an expand, whatever caused it.
  const commitCollapsed = React.useCallback(
    (next: boolean) => {
      if (next === collapsedRef.current) return
      collapsedRef.current = next
      if (latest.current.collapsed === undefined) setCollapsedState(next)
      // Opening at a new width, as a drag back out does, makes that the width.
      if (!next && latest.current.width === undefined) setWidthState(Math.round(live.current))
      latest.current.onCollapsedChange?.(next)
      save({ collapsed: next })
    },
    [save]
  )

  // Opens the pane at the width it last had open, which ui-sdk doesn't know when it started collapsed.
  const expandGhost = React.useCallback(
    () => controller.resize(ghostId, `${live.current}px`) || controller.expand(ghostId),
    [controller, ghostId]
  )

  const setCollapsed = React.useCallback(
    (next: boolean) => {
      if (!latest.current.collapsible) return
      // Controlled: ask the owner; the effect below moves the group once the prop changes.
      if (latest.current.collapsed !== undefined) {
        latest.current.onCollapsedChange?.(next)
        return
      }
      if (resizable && mounted) {
        const done = next ? controller.collapse(ghostId) : expandGhost()
        if (done || controller.isCollapsed(ghostId) === next) return
      }
      commitCollapsed(next)
    },
    [commitCollapsed, controller, expandGhost, ghostId, mounted, resizable]
  )

  const onLayoutChange = (layout: number[], details: ResizableLayoutChangeDetails) => {
    const index = side === "sidebar" ? 0 : 1
    const px = toPixels(layout[index] ?? 0)
    const next = px < 1
    // A double-click returns to the default width rather than collapsing.
    if (details.reason === "collapse" && details.event?.type === "dblclick") {
      details.cancel()
      queueMicrotask(() => controller.resize(ghostId, `${defaultWidth}px`))
      return
    }
    if (next !== collapsedRef.current) {
      if (!collapsible) {
        details.cancel()
        return
      }
      if (latest.current.collapsed !== undefined) {
        // Controlled: ask, and move only when the owner agrees.
        details.cancel()
        latest.current.onCollapsedChange?.(next)
        return
      }
      if (!next) live.current = px
      commitCollapsed(next)
    }
    if (!next) {
      live.current = px
      latest.current.onWidthChange?.(Math.round(px))
    }
    if (!frame.current) {
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        writeWidth(live.current)
      })
    }
  }

  const onLayoutCommit = () => {
    if (!collapsedRef.current) {
      const width = Math.round(live.current)
      if (latest.current.width === undefined) setWidthState(width)
      save({ width })
    }
  }

  // Restore what was saved before the first paint on the client. The server renders the default.
  React.useLayoutEffect(() => {
    const saved = readSaved(latest.current.autoSaveId)
    if (saved) {
      if (latest.current.width === undefined && typeof saved.width === "number") {
        const width = clamp(saved.width, minWidth, maxWidth)
        live.current = width
        setWidthState(width)
      }
      if (latest.current.collapsed === undefined && typeof saved.collapsed === "boolean") {
        collapsedRef.current = saved.collapsed
        setCollapsedState(saved.collapsed)
      }
    }
    setMounted(true)
  }, [maxWidth, minWidth])

  // Follow a controlled width or collapsed state, and keep the group in step with React's values.
  React.useEffect(() => {
    if (!mounted || !resizable) return
    if (collapsed !== controller.isCollapsed(ghostId)) {
      if (collapsed) controller.collapse(ghostId)
      else expandGhost()
    }
  }, [collapsed, controller, expandGhost, ghostId, mounted, resizable])

  // Animate every collapse and expand after the first paint, whatever caused it. A layout effect, so
  // data-animating lands in the same style pass as data-collapsed and the column's transition runs.
  const shown = React.useRef<boolean | null>(null)
  React.useLayoutEffect(() => {
    if (!mounted) return
    if (shown.current !== null && shown.current !== collapsed) animate(!collapsed)
    shown.current = collapsed
  }, [animate, collapsed, mounted])

  React.useEffect(() => {
    if (!mounted) return
    if (Math.abs(live.current - committedWidth) < 0.5) return
    live.current = committedWidth
    if (resizable && !controller.isCollapsed(ghostId)) controller.resize(ghostId, `${committedWidth}px`)
    writeWidth(committedWidth)
  }, [committedWidth, controller, ghostId, mounted, resizable, writeWidth])

  React.useEffect(() => {
    if (!compact) setOverlayOpen(false)
  }, [compact])

  // Where focus was in the pane when it closed, and where it was parked, to return it on reopening.
  const parked = React.useRef<{ from: HTMLElement; to: HTMLElement } | null>(null)
  const restoring = React.useRef(false)

  const toggle = React.useCallback(
    (toggleOptions?: { focus?: boolean }) => {
      // Reopened from the keyboard while focus is still where the close left it: put it back.
      const back = Boolean(toggleOptions?.focus && parked.current && document.activeElement === parked.current.to)
      restoring.current = back
      if (compact) {
        setOverlayOpen((open) => {
          if (!open && toggleOptions?.focus && !back) {
            requestAnimationFrame(() => {
              const pane = paneRef.current
              const target =
                pane?.querySelector<HTMLElement>('[aria-current="page"]') ??
                pane?.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
              target?.focus()
            })
          }
          return !open
        })
        return
      }
      setCollapsed(!collapsedRef.current)
    },
    [compact, setCollapsed]
  )

  const close = React.useCallback(() => setOverlayOpen(false), [])

  const expanded = compact ? overlayOpen : !collapsed
  const visibleWidth = compact || collapsed ? 0 : committedWidth

  // A pane that closes while it holds focus hands it to its toggle (or the window), and takes it back
  // when it's reopened from the keyboard.
  React.useLayoutEffect(() => {
    const pane = paneRef.current
    const root = store?.element
    if (!mounted || !pane || !root) return
    if (!expanded) {
      const active = document.activeElement
      if (active instanceof HTMLElement && pane.contains(active) && (compact || !staysOnScreen(active))) {
        parked.current = { from: active, to: parkFocus(root, pane, id, compact) }
      }
      return
    }
    const saved = parked.current
    if (restoring.current && saved && document.activeElement === saved.to && saved.from.isConnected && pane.contains(saved.from)) {
      saved.from.focus({ preventScroll: true })
    }
    restoring.current = false
    parked.current = null
  }, [compact, expanded, id, mounted, store])
  React.useLayoutEffect(() => {
    if (!store) return
    store.set(side, { id, expanded, width: visibleWidth, toggle, close })
  }, [close, expanded, id, side, store, toggle, visibleWidth])
  React.useEffect(() => () => store?.set(side, undefined), [side, store])

  // An open overlay closes on Escape, a press or focus outside it, or a choice inside it, as a Mac
  // window's does. Focus that was inside goes back to the toggle (see above).
  React.useEffect(() => {
    if (!overlayOpen || !store?.element) return
    const root = store.element
    const pane = paneRef.current
    const ownToggle = (target: Element) => Boolean(target.closest(`.mb-window-pane-toggle[aria-controls="${id}"]`))
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setOverlayOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (!target || pane?.contains(target) || ownToggle(target)) return
      setOverlayOpen(false)
    }
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Element | null
      if (!target || pane?.contains(target) || ownToggle(target)) return
      setOverlayOpen(false)
    }
    // Choosing a row navigates, so the overlay gets out of the way. Disclosures, menus and the
    // header's own controls leave it open.
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null
      const item = target?.closest<HTMLElement>("a[href], button, [role='button'], [role='link'], [role='option'], [role='treeitem']")
      if (!item || !pane?.contains(item) || event.defaultPrevented) return
      if (item.matches("[aria-expanded], [aria-haspopup], [aria-disabled='true'], :disabled") || item.closest(".mb-window-sidebar-header")) return
      setOverlayOpen(false)
    }
    root.addEventListener("keydown", onKeyDown)
    root.addEventListener("pointerdown", onPointerDown, true)
    document.addEventListener("focusin", onFocusIn)
    pane?.addEventListener("click", onClick)
    return () => {
      root.removeEventListener("keydown", onKeyDown)
      root.removeEventListener("pointerdown", onPointerDown, true)
      document.removeEventListener("focusin", onFocusIn)
      pane?.removeEventListener("click", onClick)
    }
  }, [id, overlayOpen, store])

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      clearTimeout(animating.current)
    },
    []
  )

  const ref = React.useCallback((node: HTMLElement | null) => {
    paneRef.current = node
  }, [])

  const showResizer = resizable && mounted && Boolean(store)

  // ui-sdk points the divider at its own (empty) panel; point it at the pane people see instead.
  React.useEffect(() => {
    const handle = handleRef.current
    if (!handle || typeof MutationObserver === "undefined") return
    const point = () => {
      if (handle.getAttribute("aria-controls") !== id) handle.setAttribute("aria-controls", id)
    }
    point()
    const observer = new MutationObserver(point)
    observer.observe(handle, { attributes: true, attributeFilter: ["aria-controls"] })
    return () => observer.disconnect()
  }, [id, showResizer])

  const style =
    resizable || options.explicitWidth ? ({ [property]: `${Math.round(committedWidth)}px` } as React.CSSProperties) : undefined

  const ghost = (
    <ResizablePanel
      key="pane"
      id={ghostId}
      className="mb-window-resizer-pane"
      defaultSize={collapsed ? 0 : `${committedWidth}px`}
      minSize={`${minWidth}px`}
      maxSize={`${fit}px`}
      collapsible={collapsible}
      collapsedSize={0}
    />
  )
  const rest = <ResizablePanel key="rest" className="mb-window-resizer-rest" />
  const handle = (
    <ResizableHandle
      key="handle"
      ref={handleRef}
      aria-label={options.dividerLabel}
      aria-valuetext={collapsed ? "Collapsed" : `${Math.round(committedWidth)} pixels`}
      className="mb-window-resizer-handle"
    />
  )

  const resizer = showResizer ? (
    <Resizable
      data-pane={side}
      className="mb-window-resizer"
      controller={controller}
      step={(10 / span) * 100}
      largeStep={(50 / span) * 100}
      onLayoutChange={onLayoutChange}
      onLayoutCommit={onLayoutCommit}
      style={{ width: span }}
    >
      {side === "sidebar" ? [ghost, handle, rest] : [rest, handle, ghost]}
    </Resizable>
  ) : null

  return { ref, collapsed, compact, overlayOpen: compact && overlayOpen, style, resizer }
}

/** What a pane toggle needs: whether its pane is shown, the pane's id, and how to toggle it. */
function usePaneToggle(side: PaneSide) {
  const store = useWindowStore(side)
  const expanded = useWindowSelector((s) => s.get(side)?.expanded, undefined, side)
  const controls = useWindowSelector((s) => s.get(side)?.id, undefined, side)
  const toggle = React.useCallback((options?: { focus?: boolean }) => store?.get(side)?.toggle(options), [side, store])
  return { store, expanded, controls, toggle }
}

/** Parses an `aria-keyshortcuts` value like `Control+Meta+S` into a test for a key event. */
function matchShortcut(shortcut: string) {
  const parts = shortcut.split("+").map((part) => part.trim())
  const key = parts.pop() ?? ""
  const modifiers = new Set(parts.map((part) => part.toLowerCase()))
  const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : null
  return (event: KeyboardEvent) =>
    event.ctrlKey === modifiers.has("control") &&
    event.metaKey === modifiers.has("meta") &&
    event.altKey === modifiers.has("alt") &&
    event.shiftKey === modifiers.has("shift") &&
    (code ? event.code === code : event.key.toLowerCase() === key.toLowerCase())
}

/**
 * Runs `onShortcut` when the shortcut is pressed while focus is inside the window, or on the page's
 * <body> when the page has just this one window (as an app's own page does; a page of demos doesn't).
 */
function useWindowShortcut(store: WindowStore | null, shortcut: string | undefined, onShortcut: () => void) {
  const handler = React.useRef(onShortcut)
  handler.current = onShortcut
  React.useEffect(() => {
    const root = store?.element
    if (!root || !shortcut) return
    const matches = matchShortcut(shortcut)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || !matches(event)) return
      event.preventDefault()
      handler.current()
    }
    const onPageKeyDown = (event: KeyboardEvent) => {
      if (event.target !== document.body && event.target !== document.documentElement) return
      const windows = document.querySelectorAll(".mb-window")
      if (windows.length !== 1 || !windows[0].contains(root)) return
      onKeyDown(event)
    }
    root.addEventListener("keydown", onKeyDown)
    document.addEventListener("keydown", onPageKeyDown)
    return () => {
      root.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("keydown", onPageKeyDown)
    }
  }, [shortcut, store])
}

export {
  BODY_MIN_WIDTH,
  COMPACT_WIDTH,
  createWindowStore,
  InspectorStoreContext,
  matchShortcut,
  usePaneToggle,
  useWindowPane,
  useWindowSelector,
  useWindowShortcut,
  useWindowStore,
  WindowStoreContext,
}
export type { PaneEntry, PaneSide, WindowStore }
