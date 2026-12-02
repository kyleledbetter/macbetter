"use client"

import {
  createSwipeActions,
  definePrimitive,
  live,
  type SwipeDraft,
  type SwipeOpen,
  type SwipeSide,
} from "@ui-sdk/core"
import { createVelocityTracker } from "@ui-sdk/core/gesture"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { Menu, MenuContextTrigger } from "@ui-sdk/react/menu"
import { createParts, type PartProps } from "@ui-sdk/react/primitive"
import * as React from "react"
import { cx, join } from "../lib/cx"
import { dev } from "../lib/label-visibility"
import { springTiming } from "../lib/spring-timing"
import type { SystemColor } from "../lib/theme"
import { ContextMenuContent } from "./context-menu"
import { MenuItem, MenuItemIcon, MenuSeparator } from "./menu"
import { PullToRefresh } from "./pull-to-refresh"

type ListVariant = "inset-grouped" | "grouped" | "plain"

type RowPartProps = {
  value: string
  /** Runs a side's first action on a full swipe; returns whether it did. */
  fullSwipe?: (side: SwipeSide) => boolean
  locked?: boolean
  /** Hands the row its swipe controller once it binds. */
  connect?: (swipe: ListSwipe | null) => void
}

const listPrimitive = definePrimitive({
  name: "list",
  state: () => ({ open: null as SwipeOpen | null, swiping: null as SwipeDraft | null }),
  live: ["swiping"],
  api: (context) => {
    const swipe = createSwipeActions(context, {
      key: "open",
      draft: "swiping",
      onFullSwipe: (key, side) => context.props<RowPartProps>("row", key)?.fullSwipe?.(side) ?? false,
      disabled: (key) => context.props<RowPartProps>("row", key)?.locked === true,
    })
    return { swipe }
  },
  slots: (slot) => ({
    root: slot({
      bind: (el, { api, store }) => {
        const doc = el.ownerDocument
        let pressedWhileOpen = false
        let swiped = false
        const inActions = (target: EventTarget | null) =>
          target instanceof Element && target.closest(".mb-list-swipe-actions") !== null
        // As in UIKit, the press that closes an open row does nothing else, and neither does the end of a swipe.
        const onPointerDown = (event: PointerEvent) => {
          pressedWhileOpen = api.swipe.open() !== null && !inActions(event.target)
          swiped = false
        }
        const onPointerMove = () => {
          if (store.get().swiping) swiped = true
        }
        const onClick = (event: MouseEvent) => {
          if (!(pressedWhileOpen || swiped) || inActions(event.target)) return
          pressedWhileOpen = false
          swiped = false
          event.preventDefault()
          event.stopPropagation()
          api.swipe.close()
        }
        const onScroll = () => {
          if (api.swipe.open()) api.swipe.close()
        }
        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key === "Escape" && !event.defaultPrevented && api.swipe.open()) api.swipe.close()
        }
        el.addEventListener("pointerdown", onPointerDown, true)
        el.addEventListener("pointermove", onPointerMove, true)
        el.addEventListener("click", onClick, true)
        doc.addEventListener("scroll", onScroll, { capture: true, passive: true })
        doc.addEventListener("keydown", onKeyDown)
        return () => {
          el.removeEventListener("pointerdown", onPointerDown, true)
          el.removeEventListener("pointermove", onPointerMove, true)
          el.removeEventListener("click", onClick, true)
          doc.removeEventListener("scroll", onScroll, true)
          doc.removeEventListener("keydown", onKeyDown)
        }
      },
    }),
    row: slot<RowPartProps>({
      props: { value: "string", fullSwipe: "value", locked: "boolean", connect: "value" },
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (el && claimable(event as PointerEvent, el)) api.swipe.pointerdown(event as PointerEvent, key, el)
        },
        keydown: (event, { el, api, key }) => {
          const target = event.target as HTMLElement
          // Arrows inside a field or a slider belong to it; only the row itself and its actions answer.
          if (!el || !(target.classList.contains("mb-list-row") || target.closest(".mb-list-swipe-actions"))) return
          if (!api.swipe.keydown(event as KeyboardEvent, key)) return
          if (el.ownerDocument.activeElement === el) el.querySelector<HTMLElement>(":scope > .mb-list-row")?.focus()
        },
      },
      live: live((state, { api, key }) => api.swipe.contentAttrs(state, key)),
      bind: (el, part) => {
        const unbind = part.api.swipe.bindRow(el, part.key)
        part.props.connect?.(part.api.swipe)
        const unsettle = bindSettle(el, part.store.get, part.key)
        const unwheel = bindWheel(el, part.api.swipe, part.key, () => part.store.get().open)
        return () => {
          unbind()
          unsettle()
          unwheel()
          part.props.connect?.(null)
        }
      },
    }),
    // Each side's actions are a part of their own, keyed by row and side, so ui-sdk keeps their props apart.
    actions: slot<{ value: string; row: string; side: SwipeSide }>({
      props: { value: "string", row: "string", side: "string" },
      attrs: (state, { api, props }) => api.swipe.actionsAttrs(state, props.row, props.side),
      bind: (el, { api, props }) => api.swipe.bindActions(el, props.row, props.side),
    }),
  }),
})

type ListSwipe = ReturnType<typeof createSwipeActions>
type ListState = { open: SwipeOpen | null; swiping: SwipeDraft | null }

const parts = createParts(listPrimitive, { root: "div", row: "div", actions: "div" })

function platformOf(el: Element) {
  return el.closest("[data-platform]")?.getAttribute("data-platform") ?? "macos"
}

/**
 * Whether a press may become a swipe. A Mac's mouse doesn't swipe rows (its
 * trackpad does, through `bindWheel`); a control in the row keeps its own drag;
 * and inside a NavigationStack the leading 20 points belong to its back swipe.
 */
function claimable(event: PointerEvent, el: HTMLElement) {
  if (!event.isPrimary || event.button !== 0) return false
  if (event.pointerType === "mouse" && platformOf(el) === "macos") return false
  const target = event.target as Element
  if (target.closest("input, textarea, select, [contenteditable], [role='slider'], [role='switch']")) return false
  if (!el.closest(".mb-navigation-stack")) return true
  const list = el.closest(".mb-list") ?? el
  const box = list.getBoundingClientRect()
  const fromLeading = getComputedStyle(el).direction === "rtl" ? box.right - event.clientX : event.clientX - box.left
  return fromLeading > 20
}

/** Carries the release velocity into the settle: the row and its actions spring on from the speed they were let go at. */
function bindSettle(el: HTMLElement, state: () => ListState, key: string) {
  const tracker = createVelocityTracker()
  let last = 0
  let velocity = 0
  const targets = () => el.querySelectorAll<HTMLElement>(":scope > .mb-list-row, :scope > .mb-list-swipe-actions")
  const onMove = (event: PointerEvent) => {
    const draft = state().swiping
    if (draft?.key !== key) return
    last = draft.x
    tracker.add(event.timeStamp, draft.x)
  }
  const onUp = (event: PointerEvent) => {
    velocity = tracker.velocity(event.timeStamp)
  }
  const observer = new MutationObserver(() => {
    const swiping = el.hasAttribute("data-swiping")
    for (const target of targets()) {
      target.style.removeProperty("--mb-swipe-settle")
      target.style.removeProperty("--mb-swipe-settle-duration")
    }
    if (swiping) return
    const to = Number.parseFloat(el.style.getPropertyValue("--swipe-x")) || 0
    const timing = springTiming(last - to, velocity)
    tracker.reset()
    velocity = 0
    if (!timing) return
    for (const target of targets()) {
      target.style.setProperty("--mb-swipe-settle", timing.easing)
      target.style.setProperty("--mb-swipe-settle-duration", timing.duration)
    }
  })
  observer.observe(el, { attributes: true, attributeFilter: ["data-swiping"] })
  el.addEventListener("pointermove", onMove)
  el.addEventListener("pointerup", onUp)
  el.addEventListener("pointercancel", onUp)
  return () => {
    observer.disconnect()
    el.removeEventListener("pointermove", onMove)
    el.removeEventListener("pointerup", onUp)
    el.removeEventListener("pointercancel", onUp)
  }
}

/**
 * A two-finger trackpad swipe (horizontal wheel) opens and closes the actions,
 * as in Mail on the Mac. It acts once per stroke and never runs an action, so
 * a stroke's momentum can't fire one, and it leaves rows inside a horizontal scroller alone.
 */
function bindWheel(el: HTMLElement, swipe: ListSwipe, key: string, open: () => SwipeOpen | null) {
  let sum = 0
  let acted = false
  let idle: ReturnType<typeof setTimeout> | undefined
  const scrollsSideways = () => {
    for (let node = el.parentElement; node; node = node.parentElement) {
      const { overflowX } = getComputedStyle(node)
      if ((overflowX === "auto" || overflowX === "scroll") && node.scrollWidth > node.clientWidth) return true
    }
    return false
  }
  const onWheel = (event: WheelEvent) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.5 && sum === 0) return
    if (event.ctrlKey || scrollsSideways()) return
    clearTimeout(idle)
    idle = setTimeout(() => {
      sum = 0
      acted = false
    }, 160)
    // The stroke is the row's now: keep it from turning into the browser's back swipe.
    event.preventDefault()
    if (acted) return
    sum += event.deltaX
    if (Math.abs(sum) < 24) return
    acted = true
    const rtl = getComputedStyle(el).direction === "rtl"
    // Fingers moving left scroll right (positive deltaX) and pull the content left, uncovering the right-hand side.
    const reveals: SwipeSide = sum > 0 !== rtl ? "end" : "start"
    const current = open()
    if (current?.key === key) {
      if (current.side !== reveals) swipe.close()
    } else if (el.querySelector(`:scope > .mb-list-swipe-actions[data-side="${reveals}"]`)) {
      swipe.show(key, reveals)
    }
  }
  el.addEventListener("wheel", onWheel, { passive: false })
  return () => {
    clearTimeout(idle)
    el.removeEventListener("wheel", onWheel)
  }
}

/** Whether a row is inside a List, whose root the swipe part needs. */
const InListContext = React.createContext(false)

type ListProps = React.ComponentProps<"div"> & {
  /** `inset-grouped` is iOS Settings and macOS System Settings; `plain` runs edge to edge. */
  variant?: ListVariant
  /** Pull down from the top to refresh, on iOS and iPadOS. Return a promise; the spinner turns until it settles. */
  onRefresh?: () => unknown
  /** The shortcut that refreshes while focus is in the list. `null` turns it off. */
  refreshShortcut?: string | null
  /** What screen readers hear when a refresh starts. */
  refreshLabel?: string
}

function List({
  variant = "inset-grouped",
  className,
  children,
  onRefresh,
  refreshShortcut,
  refreshLabel,
  ...props
}: ListProps) {
  return (
    <parts.Root
      data-variant={variant}
      data-refreshable={onRefresh ? "" : undefined}
      className={join("mb-list", className)}
      {...(props as PartProps<"div">)}
    >
      <InListContext.Provider value={true}>
        {onRefresh ? (
          <PullToRefresh onRefresh={onRefresh} refreshShortcut={refreshShortcut} refreshLabel={refreshLabel}>
            {children}
          </PullToRefresh>
        ) : (
          children
        )}
      </InListContext.Provider>
    </parts.Root>
  )
}

type ListSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  header?: React.ReactNode
  footer?: React.ReactNode
}

/** A group of rows with an optional header above and footer below. */
function ListSection({ header, footer, className, children, ...props }: ListSectionProps) {
  return (
    <section className={join("mb-list-section", className)} {...props}>
      {header ? <div className="mb-list-section-header">{header}</div> : null}
      <div className="mb-list-group">{children}</div>
      {footer ? <div className="mb-list-section-footer">{footer}</div> : null}
    </section>
  )
}

type ListRowProps = Omit<React.ComponentProps<typeof ButtonPrimitive>, "className"> & {
  className?: string
  /** Makes the row a link. Use `render` for a router's link component. */
  href?: string
  /** What screen readers hear after the row's name when it has swipe actions. */
  actionsDescription?: string
}

type SwipeTint = SystemColor | "gray" | "accent"

type ListRowSwipeActionProps = Omit<React.ComponentProps<typeof ButtonPrimitive>, "className" | "role" | "onClick"> & {
  className?: string
  /** The action's color. A destructive action is red. */
  tint?: SwipeTint
  /** SwiftUI's button role: `destructive` makes the action red and, by default, removes the row. */
  role?: "destructive"
  /** A glyph shown above the label. Rows shorter than two lines show the glyph alone. */
  icon?: React.ReactNode
  /** Runs the action, from a tap, a full swipe or the context menu. */
  onAction?: () => unknown
  /**
   * The row slides away and collapses before `onAction` runs, so remove the item from your data there.
   * If the row is still in the page once `onAction` (and any promise it returns) settles, it comes back.
   * Defaults to true for `role="destructive"`.
   */
  removesRow?: boolean
}

type ListRowSwipeActionsProps = Omit<PartProps<"div">, "children"> & {
  children?: React.ReactNode
  /** The edge the actions sit on. Leading actions show by swiping toward the trailing edge. */
  side?: "leading" | "trailing"
  /** Swiping most of the way across runs the first action. */
  allowsFullSwipe?: boolean
}

type SwipeAction = ListRowSwipeActionProps & { side: "leading" | "trailing" }
type SwipeGroup = {
  side: "leading" | "trailing"
  allowsFullSwipe: boolean
  actions: SwipeAction[]
  /** The ListRowSwipeActions props, to render the group with. */
  props: ListRowSwipeActionsProps
}

type RowContextValue = { key: string; run: (action: SwipeAction, via: "swipe" | "menu") => void }
const RowContext = React.createContext<RowContextValue | null>(null)
const ActionContext = React.createContext<{ index: number; side: "leading" | "trailing" }>({ index: 0, side: "trailing" })

/** How a ListRowSwipeActions rendered by a component of your own tells its row about itself. */
type RegisterSwipeGroup = (id: string, group: SwipeGroup | null) => void
const RegisterContext = React.createContext<RegisterSwipeGroup | null>(null)

type ListRowContextMenuProps = Omit<React.ComponentProps<typeof ContextMenuContent>, "children"> & {
  /** The menu's items: `MenuItem`, `MenuSeparator`, `MenuGroup`, `MenuSub`… Add `ListRowContextMenuActions` to list the row's swipe actions among them. */
  children?: React.ReactNode
}

/** How a ListRowContextMenu rendered by a component of your own hands its row the menu. */
type RegisterContextMenu = (id: string, menu: ListRowContextMenuProps | null) => void
const RegisterMenuContext = React.createContext<RegisterContextMenu | null>(null)

/** The menu items the row makes from its swipe actions, for ListRowContextMenuActions to place. */
const GeneratedItemsContext = React.createContext<React.ReactNode>(null)

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

function flatten(children: React.ReactNode): React.ReactNode[] {
  const out: React.ReactNode[] = []
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      out.push(...flatten(child.props.children))
    } else out.push(child)
  })
  return out
}

let warnedWrappedAction = false

function groupOf(props: ListRowSwipeActionsProps): SwipeGroup {
  const side = props.side ?? "trailing"
  const elements = flatten(props.children).filter((action): action is React.ReactElement<ListRowSwipeActionProps> =>
    React.isValidElement(action)
  )
  if (dev && !warnedWrappedAction && elements.some((action) => action.type !== ListRowSwipeAction)) {
    warnedWrappedAction = true
    console.warn(
      "macbetter: ListRowSwipeActions lists its actions in the row's context menu from their props, so put ListRowSwipeAction elements directly inside it (fragments are fine), not inside a component of your own."
    )
  }
  return {
    side,
    allowsFullSwipe: props.allowsFullSwipe === true,
    actions: elements.map((action) => ({ ...action.props, side })),
    props,
  }
}

/**
 * The row's content, and the swipe actions and context menu placed directly in it.
 * Ones a component of your own renders register themselves.
 */
function rowParts(children: React.ReactNode) {
  const content: React.ReactNode[] = []
  const groups: SwipeGroup[] = []
  let menu: ListRowContextMenuProps | undefined
  for (const child of flatten(children)) {
    if (React.isValidElement<ListRowSwipeActionsProps>(child) && child.type === ListRowSwipeActions) {
      groups.push(groupOf(child.props))
    } else if (React.isValidElement<ListRowContextMenuProps>(child) && child.type === ListRowContextMenu) {
      menu = child.props
    } else content.push(child)
  }
  return { content, groups, menu }
}

function useRegistry<T>() {
  const [entries, setEntries] = React.useState<ReadonlyMap<string, T>>(() => new Map())
  const register = React.useCallback((id: string, entry: T | null) => {
    setEntries((current) => {
      if (entry === null && !current.has(id)) return current
      const next = new Map(current)
      if (entry !== null) next.set(id, entry)
      else next.delete(id)
      return next
    })
  }, [])
  return [entries, register] as const
}

/**
 * A row. It's a button with `onClick`, a link with `href` or `render`, and
 * static otherwise, which is what a row holding its own control (a Switch) needs.
 * Put `ListRowSwipeActions` inside to give it swipe actions, and `ListRowContextMenu`
 * to give it a context menu, directly or from a component of your own.
 */
function ListRow(props: ListRowProps) {
  const { content, groups: placed, menu: placedMenu } = rowParts(props.children as React.ReactNode)
  const [registered, register] = useRegistry<SwipeGroup>()
  const [menus, registerMenu] = useRegistry<ListRowContextMenuProps>()
  const groups = registered.size > 0 ? [...placed, ...registered.values()] : placed
  const menu = placedMenu ?? [...menus.values()].at(-1)
  const inList = React.useContext(InListContext)
  // A component of your own may register actions or a menu once it renders. Its row starts in the
  // shape it would take with them, so registering doesn't swap the row's tree and remount its content.
  const awaiting = inList && content.some(mayRegister)
  return (
    <RegisterContext.Provider value={register}>
      <RegisterMenuContext.Provider value={registerMenu}>
        {groups.length > 0 || menu || awaiting ? (
          <SwipeRow {...props} rowContent={content} groups={groups} menu={menu} />
        ) : (
          <PlainRow {...props} />
        )}
      </RegisterMenuContext.Provider>
    </RegisterContext.Provider>
  )
}

const knownParts = new Set<unknown>()

/** Whether a child of a row is a component that could render ListRowSwipeActions or ListRowContextMenu. */
function mayRegister(child: React.ReactNode) {
  return React.isValidElement(child) && typeof child.type !== "string" && !knownParts.has(child.type)
}

function PlainRow(props: ListRowProps) {
  const { href, render, onClick, className, children, disabled, actionsDescription: _, ...rest } = props
  const interactive = href !== undefined || render !== undefined || onClick !== undefined
  return (
    <div className="mb-list-item" data-disabled={disabled ? "" : undefined}>
      {interactive ? (
        <ButtonPrimitive
          render={render ?? (href !== undefined ? <a href={href} /> : undefined)}
          onClick={onClick}
          disabled={disabled}
          data-interactive=""
          className={join("mb-list-row", className)}
          {...rest}
        >
          {children}
        </ButtonPrimitive>
      ) : (
        <div
          className={join("mb-list-row", className)}
          data-disabled={disabled ? "" : undefined}
          {...(rest as React.ComponentProps<"div">)}
        >
          {children as React.ReactNode}
        </div>
      )}
    </div>
  )
}

const swipeSide = { leading: "start", trailing: "end" } as const

function prefersReducedMotion(el: Element) {
  const root = el.ownerDocument.documentElement
  return root.getAttribute("data-motion") !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches
}

function SwipeRow({
  href,
  render,
  onClick,
  className,
  children: _children,
  disabled,
  actionsDescription = "Actions available",
  rowContent,
  groups,
  menu,
  ...props
}: ListRowProps & { rowContent: React.ReactNode[]; groups: SwipeGroup[]; menu?: ListRowContextMenuProps }) {
  const key = React.useId()
  const item = React.useRef<HTMLDivElement>(null)
  const swipe = React.useRef<ListSwipe | null>(null)
  const latest = React.useRef(groups)
  latest.current = groups
  const interactive = href !== undefined || render !== undefined || onClick !== undefined
  const inList = React.useContext(InListContext)
  const actionable = groups.length > 0 || menu !== undefined

  const run = React.useCallback(async (action: SwipeAction, via: "swipe" | "menu") => {
    const el = item.current
    const removes = action.removesRow ?? action.role === "destructive"
    if (!el || !removes) {
      swipe.current?.close()
      await action.onAction?.()
      return
    }
    const reduced = prefersReducedMotion(el)
    const tint = action.role === "destructive" ? "red" : (action.tint ?? "gray")
    el.setAttribute("data-removing", via === "swipe" ? swipeSide[action.side] : "collapse")
    el.setAttribute("data-removing-tint", tint)
    if (via === "swipe" && !reduced) await new Promise((resolve) => setTimeout(resolve, 220))
    const height = el.getBoundingClientRect().height
    // Layout has to move here: the rows below close the gap, so the height itself animates, once, on one element.
    const collapse = el.animate([{ height: `${height}px` }, { height: "0px" }], {
      duration: reduced ? 1 : 300,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
      fill: "forwards",
    })
    await collapse.finished.catch(() => undefined)
    try {
      await action.onAction?.()
    } finally {
      // Two frames give React time to remove the row; if it's still here, the removal didn't happen.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      if (el.isConnected) {
        swipe.current?.close()
        el.removeAttribute("data-removing")
        el.removeAttribute("data-removing-tint")
        const restore = el.animate([{ height: "0px" }, { height: `${height}px` }], {
          duration: reduced ? 1 : 300,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)",
        })
        collapse.cancel()
        await restore.finished.catch(() => undefined)
      }
    }
  }, [])

  const fullSwipe = React.useCallback(
    (side: SwipeSide) => {
      const group = latest.current.find((candidate) => swipeSide[candidate.side] === side)
      const first = group?.actions[0]
      if (!group?.allowsFullSwipe || !first || first.disabled) return false
      void run(first, "swipe")
      return true
    },
    [run]
  )

  const connect = React.useCallback((controller: ListSwipe | null) => {
    swipe.current = controller
  }, [])

  const context = React.useMemo(() => ({ key, run }), [key, run])
  const leading = groups.find((group) => group.side === "leading")
  const trailing = groups.find((group) => group.side === "trailing")

  const row = interactive ? (
    <ButtonPrimitive
      render={render ?? (href !== undefined ? <a href={href} /> : undefined)}
      onClick={onClick}
      disabled={disabled}
      data-interactive=""
      data-disabled={disabled ? "" : undefined}
      data-actions={actionable ? "" : undefined}
      aria-description={actionable ? actionsDescription : undefined}
      className={join("mb-list-row", className)}
      {...props}
    />
  ) : (
    <div
      tabIndex={disabled || !actionable ? undefined : 0}
      data-actions={actionable ? "" : undefined}
      aria-description={actionable ? actionsDescription : undefined}
      className={join("mb-list-row", className)}
      data-disabled={disabled ? "" : undefined}
      {...(props as React.ComponentProps<"div">)}
    />
  )

  const generated = menuSections(leading, trailing).map((section, index) => (
    <React.Fragment key={section.key}>
      {index > 0 ? <MenuSeparator /> : null}
      {section.actions.map((action, at) => (
        <MenuItem
          key={at}
          disabled={action.disabled}
          destructive={action.role === "destructive"}
          onSelect={() => void run(action, "menu")}
        >
          {action.icon ? <MenuItemIcon>{action.icon}</MenuItemIcon> : null}
          {action.children as React.ReactNode}
        </MenuItem>
      ))}
    </React.Fragment>
  ))
  const { children: menuChildren, ...menuProps } = menu ?? {}

  const body = (
    <Menu>
      <MenuContextTrigger disabled={disabled || !actionable} render={row}>
        {rowContent}
      </MenuContextTrigger>
      <GeneratedItemsContext.Provider value={generated}>
        <ContextMenuContent {...menuProps}>{menu ? menuChildren : generated}</ContextMenuContent>
      </GeneratedItemsContext.Provider>
    </Menu>
  )

  return (
    <RowContext.Provider value={context}>
      {inList ? (
        <parts.Row
          ref={item}
          value={key}
          fullSwipe={fullSwipe}
          locked={disabled === true || groups.length === 0}
          connect={connect}
          data-swipeable={groups.length > 0 ? "" : undefined}
          data-disabled={disabled ? "" : undefined}
          className="mb-list-item"
        >
          {body}
          {leading ? <SwipeActionsPart group={leading} row={key} /> : null}
          {trailing ? <SwipeActionsPart group={trailing} row={key} /> : null}
        </parts.Row>
      ) : (
        <div ref={item} className="mb-list-item" data-disabled={disabled ? "" : undefined}>
          {body}
        </div>
      )}
    </RowContext.Provider>
  )
}

/**
 * The swipe actions in the order Apple's context menus list them: leading actions, then
 * trailing ones as they read across the row, then a separator and the destructive ones last.
 */
function menuSections(leading: SwipeGroup | undefined, trailing: SwipeGroup | undefined) {
  const start = leading?.actions ?? []
  // A trailing group's first action sits at the outer edge, so it reads last.
  const end = [...(trailing?.actions ?? [])].reverse()
  const safe = (action: SwipeAction) => action.role !== "destructive"
  const sections = [
    { key: "leading", actions: start.filter(safe) },
    { key: "trailing", actions: end.filter(safe) },
    { key: "destructive", actions: [...start, ...end].filter((action) => !safe(action)) },
  ]
  return sections.filter((section) => section.actions.length > 0)
}

/**
 * The row's own context menu, in place of the one it makes from its swipe actions, on
 * right-click, long press, Shift+F10 and the context-menu key. Put macbetter menu items inside,
 * and `ListRowContextMenuActions` where the swipe actions should go. Like `ListRowSwipeActions`,
 * it can sit directly in the row or in a component of your own inside it.
 */
function ListRowContextMenu(props: ListRowContextMenuProps) {
  const register = React.useContext(RegisterMenuContext)
  const id = React.useId()
  useIsomorphicLayoutEffect(() => {
    register?.(id, props)
  })
  useIsomorphicLayoutEffect(() => () => register?.(id, null), [register, id])
  return null
}

/** Inside `ListRowContextMenu`: the row's swipe actions as menu items, in the order the generated menu lists them. */
function ListRowContextMenuActions() {
  return <>{React.useContext(GeneratedItemsContext)}</>
}

/**
 * The actions behind one edge of a row, revealed by swiping the row aside:
 * SwiftUI's `.swipeActions(edge:allowsFullSwipe:)`. The first action sits at
 * the outer edge and is the one a full swipe runs. It can sit directly in the
 * row or in a component of your own inside it: it hands itself to the row,
 * which draws it at the row's edge and lists its actions in the context menu.
 */
function ListRowSwipeActions(props: ListRowSwipeActionsProps) {
  const register = React.useContext(RegisterContext)
  const id = React.useId()
  // Every render: the row re-renders only itself, so this doesn't loop back here.
  useIsomorphicLayoutEffect(() => {
    register?.(id, groupOf(props))
  })
  useIsomorphicLayoutEffect(() => () => register?.(id, null), [register, id])
  return null
}

function SwipeActionsPart({ group, row }: { group: SwipeGroup; row: string }) {
  const { side, allowsFullSwipe, className, style, children, ...props } = group.props
  const at = side ?? "trailing"
  const actions = flatten(children).filter(React.isValidElement)
  const placed = actions.map((action, index) => (
    <ActionContext.Provider key={action.key ?? index} value={{ index, side: at }}>
      {action}
    </ActionContext.Provider>
  ))
  return (
    <parts.Actions
      value={`${row}:${at}`}
      row={row}
      side={swipeSide[at]}
      data-full-swipe={allowsFullSwipe ? "" : undefined}
      className={cx("mb-list-swipe-actions", className)}
      style={(state) => ({
        "--mb-swipe-n": actions.length,
        ...(typeof style === "function" ? style(state) : style),
      } as React.CSSProperties)}
      {...props}
    >
      {/* The first action sits at the outer edge, which is the end of the line for trailing actions. */}
      {at === "trailing" ? placed.reverse() : placed}
    </parts.Actions>
  )
}

function ListRowSwipeAction({
  tint = "gray",
  role,
  icon,
  onAction,
  removesRow,
  className,
  style,
  children,
  ...props
}: ListRowSwipeActionProps) {
  const row = React.useContext(RowContext)
  const { index, side } = React.useContext(ActionContext)
  return (
    <ButtonPrimitive
      data-tint={role === "destructive" ? "red" : tint}
      data-role={role}
      data-first={index === 0 ? "" : undefined}
      className={cx("mb-list-swipe-action", className)}
      style={(state) => ({
        "--mb-swipe-i": index,
        ...(typeof style === "function" ? style(state) : style),
      } as React.CSSProperties)}
      onClick={() => row?.run({ tint, role, icon, onAction, removesRow, children, side, ...props }, "swipe")}
      {...props}
    >
      <span className="mb-list-swipe-action-content">
        {icon ? (
          <span className="mb-list-swipe-action-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="mb-list-swipe-action-label">{children as React.ReactNode}</span>
      </span>
    </ButtonPrimitive>
  )
}

type ListRowIconProps = React.ComponentProps<"span"> & {
  /** The tile's color, from the system palette. */
  color?: SystemColor | "gray" | "accent"
}

/** The rounded, colored icon tile of a Settings row. Put a white glyph inside. */
function ListRowIcon({ color = "gray", className, ...props }: ListRowIconProps) {
  return <span aria-hidden="true" data-color={color} className={join("mb-list-row-icon", className)} {...props} />
}

function ListRowTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={join("mb-list-row-title", className)} {...props} />
}

function ListRowSubtitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={join("mb-list-row-subtitle", className)} {...props} />
}

/** Content that takes the whole row: a text field, a small form, or anything that isn't icon, title and value. */
function ListRowContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-list-row-content", className)} {...props} />
}

/** The secondary text at the trailing edge, like the network a Wi-Fi row is joined to. */
function ListRowValue({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={join("mb-list-row-value", className)} {...props} />
}

type ListRowAccessoryProps = React.ComponentProps<"span"> & {
  /** A standard glyph. Leave it out and pass children for a control, like a Switch. */
  type?: "disclosure" | "checkmark" | "info"
}

const glyphs = {
  disclosure: (
    <svg viewBox="0 0 8 14" aria-hidden="true">
      <path d="M1.5 1.5 6.5 7l-5 5.5" />
    </svg>
  ),
  checkmark: (
    <svg viewBox="0 0 16 14" aria-hidden="true">
      <path d="M1.75 7.75 6 12 14.25 1.75" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r="9.75" />
      <path d="M11 9.75v6" />
      <circle cx="11" cy="6.4" r="0.6" />
    </svg>
  ),
}

function ListRowAccessory({ type, className, children, ...props }: ListRowAccessoryProps) {
  return (
    <span data-type={type} className={join("mb-list-row-accessory", className)} {...props}>
      {type ? glyphs[type] : children}
    </span>
  )
}

for (const part of [ListRowIcon, ListRowTitle, ListRowSubtitle, ListRowContent, ListRowValue, ListRowAccessory]) {
  knownParts.add(part)
}

export {
  List,
  ListRow,
  ListRowAccessory,
  ListRowContent,
  ListRowContextMenu,
  ListRowContextMenuActions,
  ListRowIcon,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
}
export type {
  ListProps,
  ListRowAccessoryProps,
  ListRowContextMenuProps,
  ListRowIconProps,
  ListRowProps,
  ListRowSwipeActionProps,
  ListRowSwipeActionsProps,
  ListSectionProps,
  ListVariant,
  SwipeTint,
}
