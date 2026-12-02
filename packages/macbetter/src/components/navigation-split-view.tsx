"use client"

import {
  createResizableController,
  Resizable,
  ResizableHandle,
  type ResizableLayoutChangeDetails,
  ResizablePanel,
} from "@ui-sdk/react/resizable"
import * as React from "react"
import { breakpoints } from "../lib/breakpoints"
import { join } from "../lib/cx"
import { SizeClassProvider, useSizeClassBoundary } from "../lib/size-class-hooks"
import { usePlatform } from "../lib/use-platform"
import { createWindowStore, InspectorStoreContext, matchShortcut } from "../lib/window-pane"
import { Button } from "./button"
import { Sheet, SheetBody, SheetClose, SheetContent, SheetHeader, SheetTitle } from "./sheet"
import {
  LargeTitle,
  NavigationBar,
  NavigationBarBackButton,
  NavigationBarLeading,
  NavigationBarTrailing,
  NavigationScreen,
  type NavigationScreenProps,
  NavigationStack,
} from "./navigation-bar"

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

type NavigationSplitViewColumn = "sidebar" | "content" | "detail"

/**
 * SwiftUI's `NavigationSplitViewVisibility`. `automatic` shows every column when there's room
 * and hides the sidebar of a three-column view below the wide breakpoint.
 */
type NavigationSplitViewVisibility = "automatic" | "all" | "doubleColumn" | "detailOnly"

/** `compact` is a push stack; `regular` puts the columns side by side; `wide` is regular with room for three. */
type NavigationSplitViewLayout = "compact" | "regular" | "wide"

type NavigationSplitViewProps = Omit<React.ComponentProps<"div">, "children"> & {
  children?: React.ReactNode
  /** The selected sidebar item. In compact width a selection pushes the next column. */
  sidebarSelection?: string | null
  defaultSidebarSelection?: string | null
  onSidebarSelectionChange?: (value: string | null) => void
  /** The selected item in the content column, in a three-column view. */
  contentSelection?: string | null
  defaultContentSelection?: string | null
  onContentSelectionChange?: (value: string | null) => void
  /** Which columns show in regular width. Compact width ignores it. */
  columnVisibility?: NavigationSplitViewVisibility
  defaultColumnVisibility?: NavigationSplitViewVisibility
  onColumnVisibilityChange?: (visibility: NavigationSplitViewVisibility) => void
  /** Saves the column widths people drag to, and restores them on the next visit. */
  autoSaveId?: string
  /**
   * Shows a Show and Hide Sidebar button in the column bars. On by default with a sidebar, off for a
   * two-column view of content and detail.
   */
  sidebarToggle?: boolean
  /**
   * The key combination that shows and hides the sidebar while focus is in the view, in
   * `aria-keyshortcuts` form. Control-Command-S by default with a sidebar, as on the Mac; `false`
   * turns it off. A content and detail view has no sidebar, so the shortcut is left to the window
   * or tab view around it.
   */
  sidebarShortcut?: string | false
  /**
   * SwiftUI's `preferredCompactColumn`: the column compact width shows when the view starts compact.
   * `sidebar` (the default) starts on the root list even when something is selected, as an iPhone app
   * does; a selection made in regular width still shows its detail when the view narrows later.
   */
  preferredCompactColumn?: NavigationSplitViewColumn
  defaultPreferredCompactColumn?: NavigationSplitViewColumn
  /** Called with the column compact width shows, as people push and go back. */
  onPreferredCompactColumnChange?: (column: NavigationSplitViewColumn) => void
}

type NavigationSplitViewColumnProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** Names the column. It's the bar's title, the column's accessible name and the next column's back button. */
  title?: React.ReactNode
  /** A second line under the title, like a count of unread messages. */
  subtitle?: React.ReactNode
  /** Items at the trailing end of the column's bar. */
  toolbar?: React.ReactNode
  /** Items at the leading end of the column's bar, like a window's traffic lights. Hidden behind a back button in compact width. */
  toolbarLeading?: React.ReactNode
  /**
   * Shows the title large at the top of the column, collapsing into the bar as it scrolls: in compact
   * width, and in regular width on iPadOS. Defaults to true for the sidebar and content, false for the detail.
   */
  largeTitle?: boolean
  /**
   * In compact width, draws a chevron at the end of each row that pushes. Turn it off for rows that
   * carry their own trailing content, like a time; one row opts out with `data-chevron="none"`.
   */
  disclosureIndicators?: boolean
}

type NavigationSplitViewResizableColumnProps = NavigationSplitViewColumnProps & {
  /** The narrowest a drag makes the column, in pixels. */
  minWidth?: number
  /** The column's width until someone resizes it, in pixels. */
  idealWidth?: number
  /** The widest a drag makes the column, in pixels. */
  maxWidth?: number
}

/** What a component that presents the detail's inspector in compact width gets. */
type NavigationSplitViewInspectorSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The inspector's name, from its `aria-label`. */
  title: string
  children: React.ReactNode
}

type NavigationSplitViewDetailProps = NavigationSplitViewColumnProps & {
  /**
   * An `<Inspector>` for the detail: a trailing pane beside it in regular width, resizable and
   * collapsible as in a Window, under the detail's bar; a sheet in compact width. An
   * `InspectorToggle` in the detail's `toolbar` shows and hides it either way.
   */
  inspector?: React.ReactNode
  /**
   * Presents the inspector in compact width. A `Sheet` with medium and large detents by default;
   * pass your own to present it somewhere else, like inside a device frame's screen.
   */
  inspectorSheet?: React.ComponentType<NavigationSplitViewInspectorSheetProps>
  /**
   * Whether the inspector shows: the pane beside the detail in regular width, the sheet in compact
   * width. Given this, `defaultInspectorOpen` or `onInspectorOpenChange`, the detail drives the
   * Inspector's `collapsed` state. Going from regular to compact width closes it.
   */
  inspectorOpen?: boolean
  defaultInspectorOpen?: boolean
  onInspectorOpenChange?: (open: boolean) => void
  /**
   * The values of the `NavigationScreen` children pushed over the detail, as in a SwiftUI
   * `NavigationStack` in the detail column: inside the detail in regular width, continuing the
   * compact stack after the detail. Changing the selection that shows the detail resets it.
   */
  path?: readonly string[]
  defaultPath?: readonly string[]
  /** Called with the new path as people push, and go back with the back button, a swipe or ⌘[. */
  onPathChange?: (path: string[]) => void
}

type ColumnState = { placement: "inline" | "overlay"; hidden: boolean }

type NavigationSplitViewContextValue = {
  /** Whether the view is a push stack or side-by-side columns. */
  layout: NavigationSplitViewLayout
  /** False on the server and until the view has measured itself. */
  resolved: boolean
  columns: 2 | 3
  /**
   * `content` for a two-column view of a list and its detail (`NavigationSplitViewContent` and
   * `NavigationSplitViewDetail` with no sidebar); `sidebar` otherwise.
   */
  leadingColumn: "sidebar" | "content"
  /** The column a compact layout shows on top. */
  compactColumn: NavigationSplitViewColumn
  sidebarSelection: string | null
  contentSelection: string | null
  setSidebarSelection: (value: string | null) => void
  setContentSelection: (value: string | null) => void
  columnVisibility: NavigationSplitViewVisibility
  setColumnVisibility: (visibility: NavigationSplitViewVisibility) => void
  /** Shows the sidebar if it's hidden and hides it if it shows, the way the toolbar button does. */
  toggleSidebar: () => void
  /** The screens pushed over the detail. */
  detailPath: readonly string[]
  setDetailPath: (path: readonly string[]) => void
  /** Whether the detail's inspector shows, as a pane or as a sheet. */
  inspectorOpen: boolean
  setInspectorOpen: (open: boolean) => void
  toggleInspector: () => void
}

type InspectorHandle = { open: boolean; set: (open: boolean) => void }

type InternalContextValue = NavigationSplitViewContextValue & {
  id: string
  /** The leading column of a content and detail view, which takes the sidebar's place in the layout. */
  listMode: boolean
  /** The compact layout's top column, in layout terms (the list of a content and detail view is "sidebar"). */
  compactSlot: NavigationSplitViewColumn
  states: Record<NavigationSplitViewColumn, ColumnState>
  titles: Record<NavigationSplitViewColumn, React.ReactNode>
  /** Where the sidebar button goes: the sidebar's own bar, or the leading end of the first column after it. */
  toggleIn: NavigationSplitViewColumn | null
  leadingIn: NavigationSplitViewColumn | null
  sidebarLeading: React.ReactNode
  onToggle: (event: React.MouseEvent) => void
  platform: string
  /** The detail drives its Inspector's state: it was given inspectorOpen, its default or its callback. */
  inspectorManaged: boolean
  /** An unmanaged detail reports its inspector here, and the hook's setters call it. */
  reportInspector: (handle: InspectorHandle | null) => void
}

const Context = React.createContext<InternalContextValue | null>(null)

/** The split view's layout, selection and column visibility, for anything inside it. */
function useNavigationSplitView(): NavigationSplitViewContextValue {
  const value = React.useContext(Context)
  if (!value) throw new Error("useNavigationSplitView must be used inside a NavigationSplitView.")
  return value
}

/* ---------------------------------------------------------------------------------------------- */
/* Rules                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

const DEFAULTS = {
  sidebar: { min: 180, ideal: 220, max: 320 },
  content: { min: 240, ideal: 300, max: 480 },
  detailMin: 320,
}

/** The screens a compact layout stacks over the sidebar for these selections. */
function compactPathFor(columns: 2 | 3, sidebar: string | null, content: string | null): string[] {
  if (sidebar == null) return []
  if (columns === 2) return ["detail"]
  return content == null ? ["content"] : ["content", "detail"]
}

/** Where each column goes in regular width, from the width and the visibility asked for. */
function columnStatesFor(
  columns: 2 | 3,
  layout: Exclude<NavigationSplitViewLayout, "compact">,
  visibility: NavigationSplitViewVisibility
): Record<NavigationSplitViewColumn, ColumnState> {
  const detail: ColumnState = { placement: "inline", hidden: false }
  if (columns === 2) {
    return {
      sidebar: { placement: "inline", hidden: visibility === "detailOnly" },
      content: { placement: "inline", hidden: true },
      detail,
    }
  }
  const content: ColumnState = { placement: "inline", hidden: visibility === "detailOnly" }
  if (layout === "wide") {
    return { sidebar: { placement: "inline", hidden: visibility !== "all" && visibility !== "automatic" }, content, detail }
  }
  // Below the wide breakpoint three columns don't fit: the sidebar opens over the content, as on an iPad in portrait.
  return { sidebar: { placement: "overlay", hidden: visibility !== "all" }, content, detail }
}

/** The visibility a toggle asks for, from what shows now. */
function toggledVisibility(
  columns: 2 | 3,
  layout: NavigationSplitViewLayout,
  sidebar: ColumnState
): NavigationSplitViewVisibility {
  if (sidebar.hidden) return "all"
  if (columns === 2) return "detailOnly"
  return layout === "wide" ? "doubleColumn" : "automatic"
}

/* ---------------------------------------------------------------------------------------------- */
/* Helpers                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void) {
  const [own, setOwn] = React.useState(defaultValue)
  const controlled = value !== undefined
  const current = controlled ? value : own
  const latest = React.useRef({ controlled, onChange, current })
  latest.current = { controlled, onChange, current }
  const set = React.useCallback((next: T) => {
    if (Object.is(next, latest.current.current)) return
    if (!latest.current.controlled) setOwn(next)
    latest.current.onChange?.(next)
  }, [])
  return [current, set] as const
}

type Parts = Partial<
  Record<NavigationSplitViewColumn, React.ReactElement<NavigationSplitViewResizableColumnProps & NavigationSplitViewDetailProps>>
>

function collectParts(children: React.ReactNode, parts: Parts = {}): Parts {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return
    if (child.type === React.Fragment) collectParts(child.props.children, parts)
    else if (child.type === NavigationSplitViewSidebar) parts.sidebar = child as Parts["sidebar"]
    else if (child.type === NavigationSplitViewContent) parts.content = child as Parts["content"]
    else if (child.type === NavigationSplitViewDetail) parts.detail = child as Parts["detail"]
  })
  return parts
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

type Bounds = { min: number; ideal: number; max: number }

function boundsOf(props: NavigationSplitViewResizableColumnProps | undefined, fallback: Bounds): Bounds {
  const min = props?.minWidth ?? fallback.min
  const max = Math.max(props?.maxWidth ?? fallback.max, min)
  return { min, max, ideal: clamp(props?.idealWidth ?? fallback.ideal, min, max) }
}

type Saved = { sidebar?: number; content?: number }
const storageKey = (id: string) => `macbetter:navigation-split-view:${id}`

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

function isTextEntry(target: EventTarget | null) {
  return target instanceof Element && target.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
}

/** Something that uses Escape itself is showing: a menu, popover, dialog, sheet, tooltip or list. */
function popupOpen(doc: Document) {
  try {
    if (doc.querySelector(":popover-open, dialog[open], [role=menu], [role=listbox][data-open], [role=tooltip], [data-open][role=dialog]")) return true
  } catch {
    // :popover-open isn't supported everywhere.
    if (doc.querySelector("dialog[open], [role=menu], [role=tooltip], [data-open][role=dialog]")) return true
  }
  return false
}

const EMPTY: readonly string[] = []
const keyOfPath = (path: readonly string[]) => path.join("\u0001")
/** Detail screens continue the compact stack after the columns; the prefix keeps their values apart. */
const DETAIL = "detail\u0002"

/** A detail's children: its own content, and the NavigationScreens pushed over it. */
function splitScreens(children: React.ReactNode) {
  const content: React.ReactNode[] = []
  const screens: React.ReactElement<NavigationScreenProps>[] = []
  const walk = (nodes: React.ReactNode) =>
    React.Children.forEach(nodes, (child) => {
      if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) walk(child.props.children)
      else if (React.isValidElement<NavigationScreenProps>(child) && child.type === NavigationScreen && child.props.value !== undefined) {
        screens.push(child)
      } else content.push(child)
    })
  walk(children)
  return { content, screens }
}

function hasOwnBar(screen: React.ReactElement<NavigationScreenProps>) {
  let found = false
  React.Children.forEach(screen.props.children, (child) => {
    if (React.isValidElement(child) && child.type === NavigationBar) found = true
  })
  return found
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/* ---------------------------------------------------------------------------------------------- */
/* Root                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Two or three columns (sidebar, optional content, detail) side by side in regular width, and a
 * push stack in compact width, measured on its own box. Selection lives on the root, so both
 * layouts show the same place.
 */
function NavigationSplitView({
  children,
  sidebarSelection: sidebarSelectionProp,
  defaultSidebarSelection = null,
  onSidebarSelectionChange,
  contentSelection: contentSelectionProp,
  defaultContentSelection = null,
  onContentSelectionChange,
  columnVisibility: columnVisibilityProp,
  defaultColumnVisibility = "automatic",
  onColumnVisibilityChange,
  autoSaveId,
  sidebarToggle,
  sidebarShortcut,
  preferredCompactColumn: preferredProp,
  defaultPreferredCompactColumn = "sidebar",
  onPreferredCompactColumnChange,
  className,
  style,
  ref: forwardedRef,
  ...props
}: NavigationSplitViewProps) {
  const own = React.useRef<HTMLDivElement | null>(null)
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      own.current = node
      if (typeof forwardedRef === "function") forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef]
  )

  const found = collectParts(children)
  // Content and detail with no sidebar: the content column is the leading one, a list beside its
  // detail (Mail's message list), and takes the sidebar's place in the layout without being one.
  const listMode = !found.sidebar && Boolean(found.content) && Boolean(found.detail)
  const parts: Parts = listMode ? { sidebar: found.content, detail: found.detail } : found
  const columns: 2 | 3 = parts.content ? 3 : 2
  const shortcut = sidebarShortcut === undefined ? (listMode ? false : "Control+Meta+S") : sidebarShortcut
  const showToggle = sidebarToggle ?? !listMode
  const id = React.useId()

  const [sidebarSelection, setSidebarSelection] = useControllable(
    sidebarSelectionProp,
    defaultSidebarSelection,
    onSidebarSelectionChange
  )
  const [contentSelection, setContentSelection] = useControllable(
    contentSelectionProp,
    defaultContentSelection,
    onContentSelectionChange
  )
  const [columnVisibility, setColumnVisibility] = useControllable(
    columnVisibilityProp,
    defaultColumnVisibility,
    onColumnVisibilityChange
  )

  // The detail's push stack and its inspector live here, so both survive the switch between the
  // columns and the compact stack, which are different elements.
  const detailProps = parts.detail?.props
  const onDetailPathProp = detailProps?.onPathChange
  const [detailPathValue, setDetailPathValue] = useControllable<readonly string[]>(
    detailProps?.path,
    detailProps?.defaultPath ?? EMPTY,
    onDetailPathProp ? (next) => onDetailPathProp([...next]) : undefined
  )
  const detailPath = detailPathValue
  const detailKey = keyOfPath(detailPath)
  const latestDetail = React.useRef(detailKey)
  latestDetail.current = detailKey
  const setDetailPath = React.useCallback(
    (next: readonly string[]) => {
      if (keyOfPath(next) === latestDetail.current) return
      setDetailPathValue(next)
    },
    [setDetailPathValue]
  )
  const inspectorManaged =
    detailProps?.inspectorOpen !== undefined || detailProps?.defaultInspectorOpen !== undefined || detailProps?.onInspectorOpenChange !== undefined
  const [managedOpen, setManagedOpen] = useControllable(
    detailProps?.inspectorOpen,
    detailProps?.defaultInspectorOpen ?? false,
    detailProps?.onInspectorOpenChange
  )
  const [inspectorHandle, setReported] = React.useState<InspectorHandle | null>(null)
  const reportedRef = React.useRef(inspectorHandle)
  reportedRef.current = inspectorHandle
  const reportInspector = React.useCallback((handle: InspectorHandle | null) => {
    setReported((current) => (current?.open === handle?.open && current?.set === handle?.set ? current : handle))
  }, [])
  const inspectorOpen = inspectorManaged ? managedOpen : (inspectorHandle?.open ?? false)
  const managedRef = React.useRef({ inspectorManaged, inspectorOpen })
  managedRef.current = { inspectorManaged, inspectorOpen }
  const setInspectorOpen = React.useCallback(
    (open: boolean) => {
      if (managedRef.current.inspectorManaged) setManagedOpen(open)
      else if (reportedRef.current && reportedRef.current.open !== open) reportedRef.current.set(open)
    },
    [setManagedOpen]
  )
  const toggleInspector = React.useCallback(() => setInspectorOpen(!managedRef.current.inspectorOpen), [setInspectorOpen])

  // The size class comes from this view's own box, so it collapses inside a narrow window or pane too.
  const sizeState = useSizeClassBoundary(own)
  const [wide, setWide] = React.useState<boolean | null>(null)
  useIsomorphicLayoutEffect(() => {
    const element = own.current
    if (!element) return
    const update = (width: number) => setWide(width >= breakpoints.wide)
    update(element.clientWidth)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) update(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // A Mac window keeps three columns down to regular width, squeezing them to their minimums, as
  // Mail does; iPadOS opens the sidebar over the content below the wide breakpoint instead.
  const platform = usePlatform(own)
  const resolved = sizeState.resolved && wide !== null
  // The server, and the first paint before measuring, assume a wide window. CSS container queries
  // in the stylesheet keep a phone from painting three columns until this resolves.
  const layout: NavigationSplitViewLayout = !resolved
    ? "wide"
    : sizeState.sizeClass.horizontal === "compact"
      ? "compact"
      : wide || platform === "macos"
        ? "wide"
        : "regular"
  const compact = layout === "compact"

  // A pane that was open when the view narrows to compact closes rather than turning into a sheet.
  const wasCompact = React.useRef<boolean | null>(null)
  React.useEffect(() => {
    if (!resolved) return
    const before = wasCompact.current
    wasCompact.current = compact
    if (before === false && compact && managedRef.current.inspectorManaged && managedRef.current.inspectorOpen) setManagedOpen(false)
  }, [compact, resolved, setManagedOpen])

  // Choosing something else in the sidebar or the content column starts the detail's stack over,
  // as SwiftUI does, unless the same change set a new path too.
  const selectionKey = `${sidebarSelection}\u0001${contentSelection}`
  const lastSelection = React.useRef({ selection: selectionKey, detail: detailKey })
  React.useEffect(() => {
    const before = lastSelection.current
    lastSelection.current = { selection: selectionKey, detail: detailKey }
    if (before.selection !== selectionKey && before.detail === detailKey && detailKey !== "") setDetailPath(EMPTY)
  }, [selectionKey, detailKey, setDetailPath])

  // preferredCompactColumn: where a view that starts compact opens, and the column it shows after that.
  const toSlot = (column: NavigationSplitViewColumn): NavigationSplitViewColumn =>
    listMode && column === "content" ? "sidebar" : column
  const depthOf = (column: NavigationSplitViewColumn) => {
    const slot = toSlot(column)
    return slot === "sidebar" ? 0 : slot === "content" || columns === 2 ? 1 : 2
  }
  const [preferredOwn, setPreferredOwn] = React.useState(defaultPreferredCompactColumn)
  const preferred = preferredProp ?? preferredOwn
  // Only a view that starts compact opens on the preferred column; one that narrows later keeps
  // showing what was selected. The first compact paint already shows it, so nothing animates.
  const [started, setStarted] = React.useState(false)
  const startDepth = !started && resolved && compact ? depthOf(preferred) : null
  useIsomorphicLayoutEffect(() => {
    if (!resolved || started) return
    setStarted(true)
    if (compact && selectedPath.length > depthOf(preferred)) onPathChange(selectedPath.slice(0, depthOf(preferred)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved])
  // A controlled preferredCompactColumn that moves back pops to it.
  const lastPreferred = React.useRef(preferredProp)
  useIsomorphicLayoutEffect(() => {
    if (lastPreferred.current === preferredProp) return
    lastPreferred.current = preferredProp
    if (preferredProp && compact && selectedPath.length > depthOf(preferredProp)) onPathChange(selectedPath.slice(0, depthOf(preferredProp)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredProp])
  const selectedPath = compactPathFor(columns, sidebarSelection, contentSelection)
  const path = startDepth === null ? selectedPath : selectedPath.slice(0, startDepth)
  const pathKey = path.join("/")
  const compactPath = React.useMemo(() => (pathKey ? pathKey.split("/") : []), [pathKey])
  const detailOnStack = path[path.length - 1] === "detail"
  const stackPath = React.useMemo(
    () => (detailOnStack ? [...compactPath, ...detailPath.map((value) => DETAIL + value)] : compactPath),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compactPath, detailOnStack, detailKey]
  )
  const compactSlot = (path[path.length - 1] ?? "sidebar") as NavigationSplitViewColumn
  const compactColumn: NavigationSplitViewColumn = listMode && compactSlot === "sidebar" ? "content" : compactSlot

  const states = columnStatesFor(columns, compact ? "wide" : layout, columnVisibility)

  const shortcutMatch = React.useMemo(() => (shortcut ? matchShortcut(shortcut) : null), [shortcut])
  const latest = React.useRef({ columns, layout, states, sidebarSelection, contentSelection, path, shortcut: shortcutMatch })
  latest.current = { columns, layout, states, sidebarSelection, contentSelection, path, shortcut: shortcutMatch }

  /** Going back in compact width clears the selection of the column it leaves. */
  const onPathChange = React.useCallback(
    (next: string[]) => {
      const { columns: count, contentSelection: content, sidebarSelection: sidebar } = latest.current
      setDetailPath(next.filter((value) => value.startsWith(DETAIL)).map((value) => value.slice(DETAIL.length)))
      const depth = next.filter((value) => !value.startsWith(DETAIL)).length
      if (count === 3 && depth < 2 && content != null) setContentSelection(null)
      if (depth < 1 && sidebar != null) setSidebarSelection(null)
    },
    [setContentSelection, setSidebarSelection, setDetailPath]
  )

  const reported = React.useRef<NavigationSplitViewColumn | null>(null)
  React.useEffect(() => {
    if (!compact || !resolved || !started) return
    if (reported.current === null) {
      reported.current = compactColumn
      return
    }
    if (reported.current === compactColumn) return
    reported.current = compactColumn
    if (preferredProp === undefined) setPreferredOwn(compactColumn)
    onPreferredCompactColumnChange?.(compactColumn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compactColumn, compact, resolved, started])

  const pendingFocus = React.useRef<"toggle" | "sidebar" | "content" | null>(null)
  const focusFrame = React.useRef(0)

  const toggleSidebar = React.useCallback(() => {
    const { columns: count, layout: current, states: now } = latest.current
    if (current === "compact") return
    setColumnVisibility(toggledVisibility(count, current, now.sidebar))
  }, [setColumnVisibility])

  const onToggle = React.useCallback(
    (event: React.MouseEvent) => {
      const { states: now } = latest.current
      // detail is 0 for a click from the keyboard: an overlay that opens takes focus, as a menu would.
      pendingFocus.current = now.sidebar.hidden && now.sidebar.placement === "overlay" && event.detail === 0 ? "sidebar" : "toggle"
      toggleSidebar()
    },
    [toggleSidebar]
  )

  // An overlaid sidebar gets out of the way once something in it is chosen.
  const lastSidebarSelection = React.useRef(sidebarSelection)
  React.useEffect(() => {
    if (lastSidebarSelection.current === sidebarSelection) return
    lastSidebarSelection.current = sidebarSelection
    const { states: now } = latest.current
    if (now.sidebar.placement === "overlay" && !now.sidebar.hidden) {
      // Focus was on the row just chosen, which is about to go inert: it follows the choice.
      const active = own.current?.ownerDocument.activeElement
      if (active && own.current?.querySelector('[data-column="sidebar"]')?.contains(active)) pendingFocus.current = "content"
      setColumnVisibility("automatic")
    }
  }, [sidebarSelection, setColumnVisibility])

  // Keys: Command-[ goes back in compact width (the stack handles it; Escape doesn't, as in UIKit),
  // Escape closes an overlaid sidebar, and Control-Command-S shows and hides the sidebar.
  React.useEffect(() => {
    const root = own.current
    if (!root) return
    // Whether a popup was showing when Escape went down: by the time the key reaches the view, the
    // popup it closed is already gone.
    let popupAtStart = false
    const onKeyDownCapture = (event: KeyboardEvent) => {
      if (event.key === "Escape") popupAtStart = popupOpen(root.ownerDocument)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      const now = latest.current
      if (event.key === "Escape" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (isTextEntry(event.target) || popupAtStart || popupOpen(root.ownerDocument)) return
        if (now.layout !== "compact" && now.states.sidebar.placement === "overlay" && !now.states.sidebar.hidden) {
          event.preventDefault()
          pendingFocus.current = "toggle"
          setColumnVisibility("automatic")
        }
        return
      }
      if (now.shortcut && now.shortcut(event)) {
        if (now.layout === "compact" || event.repeat) return
        event.preventDefault()
        pendingFocus.current = now.states.sidebar.hidden && now.states.sidebar.placement === "overlay" ? "sidebar" : "toggle"
        toggleSidebar()
      }
    }
    root.addEventListener("keydown", onKeyDownCapture, true)
    root.addEventListener("keydown", onKeyDown)
    return () => {
      root.removeEventListener("keydown", onKeyDownCapture, true)
      root.removeEventListener("keydown", onKeyDown)
    }
  }, [setColumnVisibility, toggleSidebar])

  // A press outside an overlaid sidebar closes it.
  const overlayOpen = !compact && states.sidebar.placement === "overlay" && !states.sidebar.hidden
  React.useEffect(() => {
    const root = own.current
    if (!overlayOpen || !root) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (!target || target.closest('[data-column="sidebar"], .mb-navigation-split-view-toggle')) return
      if (!root.contains(target)) return
      setColumnVisibility("automatic")
    }
    root.addEventListener("pointerdown", onPointerDown, true)
    return () => root.removeEventListener("pointerdown", onPointerDown, true)
  }, [overlayOpen, setColumnVisibility])

  // Focus follows the sidebar button, which moves between bars as the sidebar shows and hides.
  const stateKey = `${layout}:${states.sidebar.placement}:${states.sidebar.hidden}:${states.content.hidden}`
  useIsomorphicLayoutEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    const root = own.current
    if (!target || !root) return
    cancelAnimationFrame(focusFrame.current)
    if (target === "toggle") {
      const active = root.ownerDocument.activeElement
      const toggle = root.querySelector<HTMLElement>(".mb-navigation-split-view-toggle")
      if (toggle && (active === root.ownerDocument.body || !active || !root.contains(active) || active.closest("[inert]") || active.classList.contains("mb-navigation-split-view-toggle"))) {
        toggle.focus()
      }
    } else {
      focusFrame.current = requestAnimationFrame(() => {
        const column = root.querySelector<HTMLElement>(`[data-column="${target}"]:not([data-hidden])`) ?? root.querySelector<HTMLElement>('[data-column="detail"]')
        const first = column?.querySelector<HTMLElement>(`.mb-navigation-split-view-column-body :is(${FOCUSABLE})`)
        if (first) first.focus()
        else if (column) {
          column.tabIndex = -1
          column.focus()
        }
      })
    }
  }, [stateKey])

  // Columns animate their width when one shows or hides, but not while a window is resized.
  const shownKey = `${states.sidebar.placement}:${states.sidebar.hidden}:${states.content.hidden}`
  const previousShown = React.useRef<string | null>(null)
  useIsomorphicLayoutEffect(() => {
    const root = own.current
    if (!root || compact) {
      previousShown.current = null
      return
    }
    const before = previousShown.current
    previousShown.current = shownKey
    if (before === null || before === shownKey || !resolved) return
    root.setAttribute("data-animating", "")
    const timer = setTimeout(() => root.removeAttribute("data-animating"), 700)
    return () => clearTimeout(timer)
  }, [shownKey, compact, resolved])

  const toggleIn: NavigationSplitViewColumn | null =
    !showToggle || compact
      ? null
      : states.sidebar.placement === "inline" && !states.sidebar.hidden
        ? "sidebar"
        : !states.content.hidden && columns === 3
          ? "content"
          : "detail"

  // The sidebar's leading items (a window's traffic lights) stay at the view's leading corner when it hides.
  const leadingIn: NavigationSplitViewColumn | null = compact
    ? null
    : states.sidebar.placement === "inline" && !states.sidebar.hidden
      ? "sidebar"
      : !states.content.hidden && columns === 3
        ? "content"
        : "detail"

  const titles = {
    sidebar: parts.sidebar?.props.title,
    content: parts.content?.props.title,
    detail: parts.detail?.props.title,
  }

  const context = React.useMemo<InternalContextValue>(
    () => ({
      id,
      layout,
      resolved,
      columns,
      leadingColumn: listMode ? "content" : "sidebar",
      listMode,
      compactColumn,
      compactSlot,
      sidebarSelection,
      contentSelection,
      setSidebarSelection,
      setContentSelection,
      columnVisibility,
      setColumnVisibility,
      toggleSidebar,
      states,
      titles,
      toggleIn,
      leadingIn,
      sidebarLeading: parts.sidebar?.props.toolbarLeading,
      onToggle,
      platform,
      detailPath,
      setDetailPath,
      inspectorOpen,
      setInspectorOpen,
      toggleInspector,
      inspectorManaged,
      reportInspector,
    }),
    // states and titles are read through their parts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      id,
      layout,
      resolved,
      columns,
      listMode,
      compactColumn,
      compactSlot,
      sidebarSelection,
      contentSelection,
      setSidebarSelection,
      setContentSelection,
      columnVisibility,
      setColumnVisibility,
      toggleSidebar,
      stateKey,
      titles.sidebar,
      titles.content,
      titles.detail,
      toggleIn,
      leadingIn,
      parts.sidebar?.props.toolbarLeading,
      onToggle,
      platform,
      detailKey,
      setDetailPath,
      inspectorOpen,
      setInspectorOpen,
      toggleInspector,
      inspectorManaged,
      reportInspector,
    ]
  )

  const sidebarBounds = boundsOf(parts.sidebar?.props, listMode ? DEFAULTS.content : DEFAULTS.sidebar)
  const contentBounds = boundsOf(parts.content?.props, DEFAULTS.content)
  const widths: Record<string, string> = {}
  if (parts.sidebar?.props.idealWidth !== undefined) {
    widths[listMode ? "--mb-navigation-split-view-content-width" : "--mb-navigation-split-view-sidebar-width"] = `${sidebarBounds.ideal}px`
  }
  if (parts.content?.props.idealWidth !== undefined) widths["--mb-navigation-split-view-content-width"] = `${contentBounds.ideal}px`

  return (
    <div
      {...props}
      ref={setRef}
      data-layout={resolved ? (compact ? "compact" : "regular") : undefined}
      data-width={resolved ? layout : undefined}
      data-columns={columns}
      data-leading-column={listMode ? "content" : undefined}
      data-visibility={columnVisibility}
      style={{ ...widths, ...style } as React.CSSProperties}
      className={join("mb-navigation-split-view", className)}
    >
      <SizeClassProvider value={sizeState}>
        <Context.Provider value={context}>
          {compact ? (
            <NavigationStack path={stackPath} onPathChange={onPathChange} className="mb-navigation-split-view-stack">
              {parts.sidebar}
              {parts.content}
              {parts.detail}
            </NavigationStack>
          ) : (
            <div className="mb-navigation-split-view-columns">
              {parts.sidebar}
              {parts.content}
              {parts.detail}
              <Resizers
                root={own}
                autoSaveId={autoSaveId}
                sidebar={parts.sidebar && states.sidebar.placement === "inline" && !states.sidebar.hidden ? sidebarBounds : null}
                content={parts.content && !states.content.hidden ? contentBounds : null}
                enabled={resolved}
                listMode={listMode}
                onCollapseSidebar={listMode ? undefined : () => setColumnVisibility(columns === 3 ? "doubleColumn" : "detailOnly")}
              />
            </div>
          )}
        </Context.Provider>
      </SizeClassProvider>
    </div>
  )
}

/* ---------------------------------------------------------------------------------------------- */
/* Resizing                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/*
 * Each resizable column gets its own ui-sdk Resizable group, laid over the columns from the
 * column's leading edge: an empty panel as wide as the column, the handle that is its divider, and
 * the rest. Only the handle catches the pointer. A drag changes that one column and the detail
 * takes up the difference, as on the Mac, and the columns keep their own elements and their widths
 * in pixels as the window resizes.
 */
type ResizableColumn = "sidebar" | "content"
type Preferred = Record<ResizableColumn, number | null>

function Resizers({
  root,
  autoSaveId,
  sidebar,
  content,
  enabled,
  listMode,
  onCollapseSidebar,
}: {
  root: React.RefObject<HTMLDivElement | null>
  autoSaveId: string | undefined
  sidebar: Bounds | null
  content: Bounds | null
  enabled: boolean
  /** The leading column is a content list: it's sized by the content column's variables and doesn't collapse. */
  listMode: boolean
  onCollapseSidebar: (() => void) | undefined
}) {
  const platform = usePlatform(root)
  const preferred = React.useRef<Preferred>({ sidebar: null, content: null })
  const bounds = React.useRef({ sidebar, content })
  bounds.current = { sidebar, content }

  const write = React.useCallback(
    (column: ResizableColumn, px: number | null) => {
      if (px == null) return
      const limits = bounds.current[column]
      const value = limits ? clamp(px, limits.min, limits.max) : px
      const name = listMode && column === "sidebar" ? "content" : column
      root.current?.style.setProperty(`--mb-navigation-split-view-${name}-live`, `${Math.round(value)}px`)
    },
    [root, listMode]
  )

  // Restore saved widths before the first paint on the client; the server renders the ideal widths.
  useIsomorphicLayoutEffect(() => {
    const saved = readSaved(autoSaveId)
    if (!saved) return
    if (typeof saved.sidebar === "number") preferred.current.sidebar = saved.sidebar
    if (typeof saved.content === "number") preferred.current.content = saved.content
    write("sidebar", preferred.current.sidebar)
    write("content", preferred.current.content)
  }, [autoSaveId, write])

  const save = React.useCallback(() => {
    const next: Saved = { ...readSaved(autoSaveId) }
    if (preferred.current.sidebar != null) next.sidebar = preferred.current.sidebar
    if (preferred.current.content != null) next.content = preferred.current.content
    writeSaved(autoSaveId, next)
  }, [autoSaveId])

  if (!enabled || platform !== "macos") return null
  const contentWidth = content ? clamp(preferred.current.content ?? content.ideal, content.min, content.max) : 0
  return (
    <>
      {sidebar ? (
        <ColumnResizer
          column="sidebar"
          bounds={sidebar}
          restMin={DEFAULTS.detailMin + contentWidth}
          preferred={preferred}
          write={write}
          save={save}
          onCollapse={onCollapseSidebar}
          label={listMode ? "Resize content column" : undefined}
        />
      ) : null}
      {content ? (
        <ColumnResizer
          column="content"
          bounds={content}
          restMin={DEFAULTS.detailMin}
          offset={sidebar ? "sidebar" : undefined}
          preferred={preferred}
          write={write}
          save={save}
        />
      ) : null}
    </>
  )
}

function ColumnResizer({
  column,
  bounds,
  restMin,
  offset,
  preferred,
  write,
  save,
  onCollapse,
  label,
}: {
  column: ResizableColumn
  label?: string
  bounds: Bounds
  restMin: number
  /** Starts the group after this column instead of at the view's leading edge. */
  offset?: ResizableColumn
  preferred: React.RefObject<Preferred>
  write: (column: ResizableColumn, px: number | null) => void
  save: () => void
  onCollapse?: () => void
}) {
  const [controller] = React.useState(createResizableController)
  const group = React.useRef<HTMLDivElement | null>(null)
  const width = React.useRef(0)
  const collapsing = React.useRef(false)
  const [step, setStep] = React.useState(1)
  const id = `${React.useId()}-${column}`
  const latest = React.useRef({ bounds, restMin, onCollapse })
  latest.current = { bounds, restMin, onCollapse }

  /** Lays the group out from the column's preferred width, leaving the rest its minimum. */
  const fit = React.useCallback(() => {
    const total = width.current
    if (!total) return
    const { bounds: limits, restMin: rest } = latest.current
    const px = clamp(preferred.current[column] ?? limits.ideal, limits.min, Math.max(limits.min, Math.min(limits.max, total - rest)))
    const percent = (px / total) * 100
    controller.setLayout([percent, 100 - percent])
    measure(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column, controller, preferred])

  React.useEffect(() => {
    const element = group.current
    if (!element || typeof ResizeObserver === "undefined") return
    let pending = 0
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0)
      if (next && next !== width.current) {
        width.current = next
        setStep((10 / next) * 100)
        // After ui-sdk has handled the same resize, which keeps each panel's share.
        cancelAnimationFrame(pending)
        pending = requestAnimationFrame(fit)
      }
    })
    observer.observe(element)
    return () => {
      cancelAnimationFrame(pending)
      observer.disconnect()
    }
  }, [fit])

  // Another column's width changed what's left for this one.
  React.useEffect(() => {
    fit()
  }, [restMin, fit])

  /** Reads the empty panel's width after ui-sdk lays it out, and gives it to the column. */
  const frame = React.useRef(0)
  const fromUser = React.useRef(false)
  /** A drag ended before its last width was read: save once it is. */
  const saveAfter = React.useRef(false)
  function measure(user: boolean) {
    fromUser.current ||= user
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const pane = group.current?.querySelector<HTMLElement>(":scope > .mb-navigation-split-view-resizer-pane")
      const px = pane?.getBoundingClientRect().width ?? 0
      const wasUser = fromUser.current
      fromUser.current = false
      const pendingSave = saveAfter.current
      saveAfter.current = false
      if (px >= 1) {
        if (wasUser) preferred.current[column] = Math.round(px)
        write(column, px)
      }
      if (pendingSave) save()
    })
  }
  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const onLayoutChange = (layout: number[], details: ResizableLayoutChangeDetails) => {
    const user = details.reason === "drag" || details.reason === "step-key" || details.reason === "collapse"
    if ((layout[0] ?? 0) < 0.1) {
      if (user) collapsing.current = true
      return
    }
    collapsing.current = false
    measure(user)
  }

  const onLayoutCommit = () => {
    if (collapsing.current) {
      collapsing.current = false
      latest.current.onCollapse?.()
      return
    }
    // The drag's last width is read on the next frame; saving now would store the one before it.
    if (frame.current) saveAfter.current = true
    else save()
  }

  const start = clamp(preferred.current[column] ?? bounds.ideal, bounds.min, bounds.max)
  return (
    <Resizable
      ref={group}
      data-column={column}
      data-offset={offset}
      className="mb-navigation-split-view-resizer"
      controller={controller}
      step={step}
      largeStep={step * 5}
      onLayoutChange={onLayoutChange}
      onLayoutCommit={onLayoutCommit}
    >
      <ResizablePanel
        id={id}
        className="mb-navigation-split-view-resizer-pane"
        defaultSize={`${start}px`}
        minSize={`${bounds.min}px`}
        maxSize={`${bounds.max}px`}
        collapsible={Boolean(onCollapse)}
        collapsedSize={0}
      />
      <ResizableHandle
        aria-label={label ?? (column === "sidebar" ? "Resize sidebar" : "Resize content column")}
        className="mb-navigation-split-view-divider"
        data-column={column}
      />
      <ResizablePanel className="mb-navigation-split-view-resizer-rest" minSize={`${restMin}px`} />
    </Resizable>
  )
}

/* ---------------------------------------------------------------------------------------------- */
/* Columns                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

/** SF Symbols' sidebar.left. */
function SidebarGlyph() {
  return (
    <svg viewBox="0 0 20 16" fill="none" aria-hidden="true" focusable="false" className="mb-navigation-split-view-toggle-glyph">
      <rect x="1.25" y="1.25" width="17.5" height="13.5" rx="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.25 1.75v12.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.75 4.75h1.5M3.75 7h1.5M3.75 9.25h1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function SidebarToggle({ context }: { context: InternalContextValue }) {
  const shown = !context.states.sidebar.hidden
  return (
    <Button
      variant="plain"
      tone="neutral"
      aria-label={shown ? "Hide Sidebar" : "Show Sidebar"}
      aria-expanded={shown}
      aria-controls={`${context.id}-sidebar`}
      aria-keyshortcuts="Control+Meta+S"
      className="mb-navigation-split-view-toggle"
      onClick={(event) => context.onToggle(event)}
    >
      <SidebarGlyph />
    </Button>
  )
}

function plainText(node: React.ReactNode): string | undefined {
  return typeof node === "string" || typeof node === "number" ? String(node) : undefined
}

/** The inspector of a compact detail, in a sheet. */
function InspectorSheet({ open, onOpenChange, title, children }: NavigationSplitViewInspectorSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => onOpenChange(next)} detents={["medium", "large"]}>
      <SheetContent className="mb-navigation-split-view-inspector-sheet">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetClose variant="primary">Done</SheetClose>
        </SheetHeader>
        <SheetBody>{children}</SheetBody>
      </SheetContent>
    </Sheet>
  )
}

function inspectorName(inspector: React.ReactNode) {
  const label = React.isValidElement<{ "aria-label"?: string }>(inspector) ? inspector.props["aria-label"] : undefined
  return label ?? "Inspector"
}

type InspectorElementProps = { collapsed?: boolean; onCollapsedChange?: (collapsed: boolean) => void }

function Column({
  column,
  title,
  subtitle,
  toolbar,
  toolbarLeading,
  largeTitle,
  disclosureIndicators,
  minWidth: _minWidth,
  idealWidth: _idealWidth,
  maxWidth: _maxWidth,
  inspector,
  inspectorSheet: Presenter = InspectorSheet,
  inspectorOpen: _inspectorOpen,
  defaultInspectorOpen: _defaultInspectorOpen,
  onInspectorOpenChange: _onInspectorOpenChange,
  path: _path,
  defaultPath: _defaultPath,
  onPathChange: _onPathChange,
  className,
  children,
  ...props
}: NavigationSplitViewResizableColumnProps & NavigationSplitViewDetailProps & { column: NavigationSplitViewColumn }) {
  const context = React.useContext(Context)
  const titleId = React.useId()
  const sheetId = React.useId()
  const hasInspector = inspector != null && inspector !== false
  // The detail hosts its inspector's pane, as a Window does: one store for the pane beside it, and
  // one for the sheet in compact width, so the two never clear each other's entry as they swap.
  const [paneStore] = React.useState(createWindowStore)
  const [sheetStore] = React.useState(createWindowStore)
  const compactLayout = context?.layout === "compact"
  const managed = column === "detail" && Boolean(context?.inspectorManaged)
  const [ownSheetOpen, setOwnSheetOpen] = React.useState(false)
  const sheetOpen = managed ? Boolean(context?.inspectorOpen) : ownSheetOpen
  const sheetOpenRef = React.useRef(sheetOpen)
  sheetOpenRef.current = sheetOpen
  const setInspectorOpen = context?.setInspectorOpen
  const setSheetOpen = React.useCallback(
    (open: boolean) => (managed && setInspectorOpen ? setInspectorOpen(open) : setOwnSheetOpen(open)),
    [managed, setInspectorOpen]
  )
  useIsomorphicLayoutEffect(() => {
    if (!hasInspector || !compactLayout) {
      setOwnSheetOpen(false)
      return
    }
    sheetStore.set("inspector", {
      id: sheetId,
      expanded: sheetOpen,
      width: 0,
      toggle: () => setSheetOpen(!sheetOpenRef.current),
      close: () => setSheetOpen(false),
    })
  }, [hasInspector, compactLayout, sheetOpen, sheetStore, sheetId, setSheetOpen])
  useIsomorphicLayoutEffect(() => () => sheetStore.set("inspector", undefined), [sheetStore])

  // An inspector the detail doesn't drive still answers useNavigationSplitView(): it reports what shows.
  const paneOpen = React.useSyncExternalStore(
    paneStore.subscribe,
    () => paneStore.get("inspector")?.expanded ?? false,
    () => false
  )
  const report = column === "detail" && hasInspector && !managed ? context?.reportInspector : undefined
  const setUnmanaged = React.useRef<(open: boolean) => void>(() => {})
  setUnmanaged.current = (open) => {
    if (compactLayout) setOwnSheetOpen(open)
    else {
      const entry = paneStore.get("inspector")
      if (entry && entry.expanded !== open) entry.toggle()
    }
  }
  const stableSet = React.useCallback((open: boolean) => setUnmanaged.current(open), [])
  const openNow = compactLayout ? ownSheetOpen : paneOpen
  useIsomorphicLayoutEffect(() => {
    report?.({ open: openNow, set: stableSet })
  }, [report, openNow, stableSet])
  // A layout effect, so the columns' instance clears before the stack's reports, not after.
  useIsomorphicLayoutEffect(() => (report ? () => report(null) : undefined), [report])

  const paneInspector =
    managed && React.isValidElement<InspectorElementProps>(inspector)
      ? React.cloneElement(inspector, {
          collapsed: !context?.inspectorOpen,
          onCollapsedChange: (collapsed: boolean) => {
            inspector.props.onCollapsedChange?.(collapsed)
            setInspectorOpen?.(!collapsed)
          },
        })
      : inspector

  // `column` is what the column is; `slot` is the place it takes in the layout. The list of a
  // content and detail view takes the sidebar's place.
  const slot: NavigationSplitViewColumn = column === "content" && context?.listMode ? "sidebar" : column
  const { content, screens } = column === "detail" ? splitScreens(children) : { content: children, screens: [] }
  // A Mac window keeps its traffic lights at the leading corner of every screen.
  const lights = context?.platform === "macos" ? context.sidebarLeading : null

  if (context?.layout === "compact") {
    const previous: NavigationSplitViewColumn | null =
      slot === "sidebar" ? null : slot === "detail" && context.columns === 3 ? "content" : "sidebar"
    const previousTitle = previous ? context.titles[previous] : undefined
    const previousText = plainText(previousTitle)
    const back = previous ? (
      <NavigationBarBackButton aria-label={previousText ? `Back to ${previousText}` : undefined}>{previousTitle}</NavigationBarBackButton>
    ) : null
    const screen = (
      <NavigationScreen
        {...props}
        ref={hasInspector ? sheetStore.attach : props.ref}
        value={slot === "sidebar" ? undefined : slot}
        title={title}
        data-column={column}
        data-disclosure-indicators={disclosureIndicators === false ? "none" : undefined}
        className={join("mb-navigation-split-view-screen", className)}
      >
        <NavigationBar largeTitle={largeTitle ?? column !== "detail"} subtitle={subtitle} headingLevel={2}>
          {back && lights ? (
            <NavigationBarLeading>
              {lights}
              {back}
            </NavigationBarLeading>
          ) : back ? (
            back
          ) : toolbarLeading ? (
            <NavigationBarLeading>{toolbarLeading}</NavigationBarLeading>
          ) : null}
          {toolbar ? <NavigationBarTrailing>{toolbar}</NavigationBarTrailing> : null}
        </NavigationBar>
        {content}
        {hasInspector ? (
          <Presenter open={sheetOpen} onOpenChange={setSheetOpen} title={inspectorName(inspector)}>
            <InspectorStoreContext.Provider value={false}>{inspector}</InspectorStoreContext.Provider>
          </Presenter>
        ) : null}
      </NavigationScreen>
    )
    // Screens pushed over the detail continue the same stack.
    const pushed = screens.map((child) => {
      const value = DETAIL + child.props.value
      if (hasOwnBar(child)) return React.cloneElement(child, { key: value, value })
      return React.cloneElement(
        child,
        { key: value, value, className: join("mb-navigation-split-view-screen", child.props.className) },
        <NavigationBar headingLevel={2}>
          {lights ? (
            <NavigationBarLeading>
              {lights}
              <NavigationBarBackButton />
            </NavigationBarLeading>
          ) : (
            <NavigationBarBackButton />
          )}
        </NavigationBar>,
        child.props.children
      )
    })
    const own = hasInspector ? <InspectorStoreContext.Provider value={sheetStore}>{screen}</InspectorStoreContext.Provider> : screen
    return pushed.length ? (
      <>
        {own}
        {pushed}
      </>
    ) : (
      own
    )
  }

  const state = context?.states[slot] ?? { placement: "inline", hidden: false }
  const toggle = context && context.toggleIn === slot ? <SidebarToggle context={context} /> : null
  const leadingToggle = slot !== "sidebar" ? toggle : null
  const leading =
    slot === "sidebar"
      ? context && context.leadingIn !== "sidebar"
        ? null
        : toolbarLeading
      : context?.leadingIn === slot
        ? context.sidebarLeading
        : toolbarLeading
  const trailingToggle = slot === "sidebar" ? toggle : null
  const label = props["aria-label"]
  // iPadOS columns show their title large at the top, collapsing into the bar as they scroll.
  const large = Boolean(context && context.platform !== "macos" && (largeTitle ?? column !== "detail") && title)
  // A column whose content already draws its own LargeTitle (as apps did before beta.5) keeps that one.
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const [foreignTitle, setForeignTitle] = React.useState(false)
  useIsomorphicLayoutEffect(() => {
    if (!large) return
    const found = Boolean(bodyRef.current?.querySelector(".mb-large-title:not(.mb-navigation-split-view-large-title)"))
    if (found !== foreignTitle) setForeignTitle(found)
  })
  const ownLarge = large && !foreignTitle

  const renderBar = (
    leadingItems: React.ReactNode,
    heading: React.ReactNode,
    trailingItems: React.ReactNode
  ) => (
    <div className="mb-navigation-split-view-bar">
      {leadingItems ? <div className="mb-navigation-split-view-bar-leading">{leadingItems}</div> : null}
      <div className="mb-navigation-split-view-bar-title">{heading}</div>
      {trailingItems ? <div className="mb-navigation-split-view-bar-trailing">{trailingItems}</div> : null}
    </div>
  )

  const ownHeading = large ? (
    <div aria-hidden="true" data-large-title-target="" className="mb-navigation-split-view-bar-title-text">
      {title}
    </div>
  ) : (
    <>
      {title ? (
        <h2 id={titleId} className="mb-navigation-split-view-bar-title-text">
          {title}
        </h2>
      ) : null}
      {title && subtitle ? <p className="mb-navigation-split-view-bar-subtitle">{subtitle}</p> : null}
    </>
  )
  const bar = renderBar(
    leadingToggle || leading ? (
      <>
        {leading}
        {leadingToggle}
      </>
    ) : null,
    ownHeading,
    toolbar || trailingToggle ? (
      <>
        {toolbar}
        {trailingToggle}
      </>
    ) : null
  )
  const body = (
    <div ref={bodyRef} className="mb-navigation-split-view-column-body">
      {ownLarge ? (
        <LargeTitle headingLevel={2} subtitle={subtitle} className="mb-navigation-split-view-large-title">
          <span id={titleId}>{title}</span>
        </LargeTitle>
      ) : null}
      {content}
    </div>
  )

  // Screens pushed over the detail push inside its column, each with the detail's kind of bar.
  const stack =
    screens.length && context ? (
      <NavigationStack path={context.detailPath} onPathChange={context.setDetailPath} className="mb-navigation-split-view-detail-stack">
        <NavigationScreen title={title} aria-label={undefined} scroll={false} className="mb-navigation-split-view-detail-screen">
          {bar}
          {body}
        </NavigationScreen>
        {screens.map((child) =>
          hasOwnBar(child)
            ? React.cloneElement(child, { key: child.props.value })
            : React.cloneElement(
                child,
                {
                  key: child.props.value,
                  scroll: false,
                  className: join("mb-navigation-split-view-detail-screen", child.props.className),
                },
                renderBar(
                  <>
                    {context.leadingIn === slot ? context.sidebarLeading : toolbarLeading}
                    {leadingToggle}
                    <NavigationBarBackButton className="mb-navigation-split-view-back" />
                  </>,
                  child.props.title ? <h2 className="mb-navigation-split-view-bar-title-text">{child.props.title}</h2> : null,
                  null
                ),
                <div className="mb-navigation-split-view-column-body">{child.props.children}</div>
              )
        )}
      </NavigationStack>
    ) : null

  const section = (
    <section
      id={slot === "sidebar" && context ? `${context.id}-sidebar` : undefined}
      aria-labelledby={label || !title || (large && !ownLarge) ? undefined : titleId}
      aria-label={large && !ownLarge && !label ? plainText(title) : undefined}
      data-large-title-scope={large ? "" : undefined}
      {...props}
      data-column={column}
      data-placement={state.placement}
      data-leading={context?.leadingIn === slot ? "" : undefined}
      data-hidden={state.hidden ? "" : undefined}
      data-compact-current={context?.compactSlot === slot ? "" : undefined}
      data-large-title={large ? "" : undefined}
      inert={state.hidden || undefined}
      className={join("mb-navigation-split-view-column", className)}
    >
      <div ref={hasInspector ? paneStore.attach : undefined} className="mb-navigation-split-view-column-inner">
        {stack ?? (
          <>
            {bar}
            {body}
          </>
        )}
        {hasInspector ? paneInspector : null}
      </div>
    </section>
  )
  return hasInspector ? <InspectorStoreContext.Provider value={paneStore}>{section}</InspectorStoreContext.Provider> : section
}

/** The leading column: the app's sections, like mailboxes. The root of the stack in compact width. */
function NavigationSplitViewSidebar(props: NavigationSplitViewResizableColumnProps) {
  return <Column {...props} column="sidebar" />
}

/** The middle column of a three-column view: the list the sidebar chose, like a mailbox's messages. */
function NavigationSplitViewContent(props: NavigationSplitViewResizableColumnProps) {
  return <Column {...props} column="content" />
}

/** The trailing column: what's selected, like a message. It takes the width that's left, less an inspector's. */
function NavigationSplitViewDetail(props: NavigationSplitViewDetailProps) {
  return <Column {...props} column="detail" />
}

export {
  NavigationSplitView,
  NavigationSplitViewContent,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
  useNavigationSplitView,
}
export type {
  NavigationSplitViewColumn,
  NavigationSplitViewColumnProps,
  NavigationSplitViewContextValue,
  NavigationSplitViewDetailProps,
  NavigationSplitViewInspectorSheetProps,
  NavigationSplitViewLayout,
  NavigationSplitViewProps,
  NavigationSplitViewResizableColumnProps,
  NavigationSplitViewVisibility,
}
