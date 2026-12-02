"use client"

import type { MenuActionDetails } from "@ui-sdk/react/menu"
import { MenuTrigger as MenuTriggerPrimitive } from "@ui-sdk/react/menu"
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle"
import {
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarGroup as ToolbarGroupPrimitive,
  ToolbarInput as ToolbarInputPrimitive,
  ToolbarLink as ToolbarLinkPrimitive,
  Toolbar as ToolbarPrimitive,
  ToolbarSeparator as ToolbarSeparatorPrimitive,
} from "@ui-sdk/react/toolbar"
import * as React from "react"
import { flushSync } from "react-dom"
import { renderElement } from "@ui-sdk/react/primitive"
import { cx, join } from "../lib/cx"
import { LabelTooltip } from "../lib/label-tooltip"
import { splitLabel, textOf, warnTextOnly } from "../lib/label-visibility"
import type { LabelVisibility } from "../lib/label-visibility"
import { ChevronGlyph } from "../lib/menu-glyphs"
import {
  createCollector,
  createToolbarStore,
  noParent,
  ParentContext,
  ToolbarContext,
  toolbarParent,
} from "../lib/toolbar-overflow"
import type { CollectedItem, Collector, Layout, Parent, Store, ToolbarOverflow, Unit } from "../lib/toolbar-overflow"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "./menu"

const noop = () => () => {}

function useMergedRef<T>(...refs: Array<React.Ref<T> | undefined>) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the refs are the dependencies.
  return React.useCallback((node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.RefObject<T | null>).current = node
    }
  }, refs)
}

type UnitOptions = {
  overflow: ToolbarOverflow
  priority: number
  menu: React.ReactNode
  onAction?: Unit["onAction"]
  el: React.RefObject<HTMLElement | null>
  item?: Omit<CollectedItem, "el" | "menu">
  id?: string
}

/** Inside an item that has moved to More: render plain, unreachable stand-ins, not toolbar items. */
const ProxyContext = React.createContext(false)

/**
 * Registers an item with the toolbar (or its group) and reports whether it's in More and whether
 * labels are collapsed. An item in More renders a stand-in instead of its toolbar part, so the
 * toolbar's arrow keys never land on it; the stand-in keeps its place, its width and its action.
 */
function useOverflowItem({ overflow, priority, menu, onAction, el, item, id: givenId }: UnitOptions) {
  const toolbar = React.useContext(ToolbarContext)
  const parent = React.useContext(ParentContext)
  const inProxy = React.useContext(ProxyContext)
  const ownId = React.useId()
  const id = givenId ?? ownId
  const store = toolbar?.store
  const unit = parent.kind === "toolbar" && store && overflow !== "never" ? store : undefined
  const collector = parent.kind === "group" || parent.kind === "toggles" ? parent.collector : undefined

  React.useLayoutEffect(() => {
    unit?.set(id, { overflow, priority, menu, onAction })
    collector?.set(id, { el: el.current, menu, ...item })
  })
  React.useLayoutEffect(() => {
    if (unit) return () => unit.remove(id)
    if (collector) return () => collector.remove(id)
  }, [unit, collector, id])

  const hidden = React.useSyncExternalStore(
    unit?.subscribe ?? noop,
    () => !!unit && (overflow === "always" || unit.layout().hidden.has(id)),
    () => !!unit && overflow === "always"
  )
  const collapsed = React.useSyncExternalStore(
    store?.subscribe ?? noop,
    () => !!store?.layout().collapsed,
    () => false
  )
  const attrs = unit
    ? {
        "data-toolbar-unit": id,
        "data-overflow": overflow,
        "data-overflowed": hidden ? "" : undefined,
      }
    : {}
  return { attrs, collapsed, proxied: hidden || inProxy, participates: !!unit || !!collector, hidden }
}

/** What a stand-in carries besides its own props: out of reach and out of the accessibility tree. */
const proxyAttrs = { "aria-hidden": true, inert: true, tabIndex: -1 } as const

/** A change made from More, reported to the item's own callback the way a controller's would be. */
function imperativeChange() {
  let canceled = false
  return {
    reason: "imperative" as const,
    source: "programmatic" as const,
    cancel() {
      canceled = true
    },
    get canceled() {
      return canceled
    },
  }
}

type OverflowProps = {
  /** Where the item goes when the toolbar runs out of room. */
  overflow?: ToolbarOverflow
  /** Higher stays in the bar longer. Ties move to More from the trailing end. */
  priority?: number
  /** The item's row in the More menu, when it can't be derived. */
  overflowItem?: React.ReactNode
}

/* ── Measuring ─────────────────────────────────────────────────── */

type Entry =
  | { kind: "unit"; id: string; overflow: ToolbarOverflow; priority: number; index: number; full: number; compact: number; separators: number[] }
  | { kind: "fixed"; full: number; compact: number; cap?: number }

type Measurement = { entries: Entry[]; gap: number; padding: number; more: number; collapsible: boolean; order: string[] }

/** How much a transform, like a scaled device preview, shrinks the bar on screen. */
function scaleOf(el: HTMLElement) {
  const rect = el.getBoundingClientRect().width
  const scale = el.offsetWidth > 0 && rect > 0 ? rect / el.offsetWidth : 1
  // offsetWidth is rounded, so an untransformed bar reads a hair off 1.
  return Math.abs(scale - 1) < 0.01 ? 1 : scale
}

/** Layout width, before any transform: a toolbar in a scaled preview measures as it lays out. */
function layoutWidth(el: HTMLElement, scale = scaleOf(el)) {
  return el.getBoundingClientRect().width / scale
}

function outerWidth(el: HTMLElement, style: CSSStyleDeclaration, scale: number) {
  return layoutWidth(el, scale) + (Number.parseFloat(style.marginInlineStart) || 0) + (Number.parseFloat(style.marginInlineEnd) || 0)
}

/**
 * Reads every item's natural width, with labels and without, in one synchronous pass: the bar
 * lays out at its content's width for a moment and is put back before anything paints.
 */
function measure(root: HTMLElement, store: Store): Measurement {
  const labels = [...root.querySelectorAll<HTMLElement>('[data-label-visibility="auto"]')]
  const hiddenBefore = labels.map((label) => label.hasAttribute("data-label-hidden"))
  const overflowed = [...root.querySelectorAll<HTMLElement>(":scope > [data-overflowed]")]
  // The title starts from a share of the bar, like 40%, and never needs more than that.
  const caps = new Map<Element, number>()
  for (const title of root.querySelectorAll(":scope > .mb-toolbar-title")) {
    const basis = getComputedStyle(title).flexBasis
    if (basis.endsWith("%")) caps.set(title, Number.parseFloat(basis) / 100)
  }
  const scale = scaleOf(root)
  root.setAttribute("data-measuring", "")
  for (const label of labels) label.removeAttribute("data-label-hidden")
  for (const el of overflowed) el.removeAttribute("data-overflowed")

  const style = getComputedStyle(root)
  const gap = Number.parseFloat(style.columnGap) || 0
  const padding = (Number.parseFloat(style.paddingInlineStart) || 0) + (Number.parseFloat(style.paddingInlineEnd) || 0)
  const more = Number.parseFloat(style.getPropertyValue("--mb-toolbar-item-min-width")) || 32
  const children = [...root.children] as HTMLElement[]
  const entries: Entry[] = []
  const counted: HTMLElement[] = []
  const order: string[] = []

  const read = () =>
    counted.map((el) => {
      const s = getComputedStyle(el)
      const id = el.dataset.toolbarUnit
      if (id && store.units.has(id)) return outerWidth(el, s, scale)
      // Things that give way on their own, like the search field and the spacer, count at their
      // minimum. The title keeps its full width until everything that can move has.
      const shrinks = Number.parseFloat(s.flexShrink) > 0 && !el.classList.contains("mb-toolbar-title")
      return shrinks ? (Number.parseFloat(s.minWidth) || 0) + (Number.parseFloat(s.marginInlineStart) || 0) + (Number.parseFloat(s.marginInlineEnd) || 0) : outerWidth(el, s, scale)
    })

  for (const el of children) {
    if (el.hasAttribute("data-toolbar-more")) continue
    const s = getComputedStyle(el)
    const id = el.dataset.toolbarUnit
    const unit = id ? store.units.get(id) : undefined
    if (id && unit) order.push(id)
    if (s.display === "none" || (!unit && (s.position === "absolute" || s.position === "fixed"))) continue
    counted.push(el)
  }
  const full = read()
  for (const label of labels) label.setAttribute("data-label-hidden", "")
  const compact = read()

  labels.forEach((label, i) => {
    if (!hiddenBefore[i]) label.removeAttribute("data-label-hidden")
  })
  for (const el of overflowed) el.setAttribute("data-overflowed", "")
  root.removeAttribute("data-measuring")

  counted.forEach((el, i) => {
    const id = el.dataset.toolbarUnit
    const unit = id ? store.units.get(id) : undefined
    // A separator beside an item in More goes with it.
    const separators = [el.previousElementSibling, el.nextElementSibling]
      .filter((side) => side?.classList.contains("mb-toolbar-separator"))
      .map((side) => counted.indexOf(side as HTMLElement))
      .filter((index) => index >= 0)
    if (id && unit) {
      entries.push({
        kind: "unit",
        id,
        overflow: unit.overflow,
        priority: unit.priority,
        index: i,
        full: full[i],
        compact: compact[i],
        separators,
      })
    } else {
      entries.push({ kind: "fixed", full: full[i], compact: compact[i], cap: caps.get(el) })
    }
  })
  return { entries, gap, padding, more, collapsible: labels.length > 0, order }
}

/** Labels collapse first, as on the Mac; then items move to More, lowest priority and trailing first. */
function fit(m: Measurement, available: number): Omit<Layout, "order"> {
  const hidden = new Set<string>()
  const separatorsHidden = () => {
    const out = new Set<number>()
    m.entries.forEach((entry) => {
      if (entry.kind === "unit" && hidden.has(entry.id)) for (const index of entry.separators) out.add(index)
    })
    return out
  }
  const total = (collapsed: boolean) => {
    const skip = separatorsHidden()
    let sum = 0
    let count = 0
    m.entries.forEach((entry, i) => {
      if (entry.kind === "unit" && hidden.has(entry.id)) return
      if (skip.has(i)) return
      const width = collapsed ? entry.compact : entry.full
      sum += entry.kind === "fixed" && entry.cap ? Math.min(width, entry.cap * available) : width
      count += 1
    })
    if (hidden.size > 0) {
      sum += m.more
      count += 1
    }
    return m.padding + sum + m.gap * Math.max(count - 1, 0)
  }
  const fits = (collapsed: boolean) => total(collapsed) <= available + 0.5

  for (const entry of m.entries) if (entry.kind === "unit" && entry.overflow === "always") hidden.add(entry.id)
  if (fits(false)) return { hidden, collapsed: false }
  if (m.collapsible && fits(true)) return { hidden, collapsed: true }
  const candidates = m.entries
    .filter((entry): entry is Extract<Entry, { kind: "unit" }> => entry.kind === "unit" && entry.overflow === "auto")
    .sort((a, b) => a.priority - b.priority || b.index - a.index)
  for (const entry of candidates) {
    hidden.add(entry.id)
    if (fits(m.collapsible)) break
  }
  return { hidden, collapsed: m.collapsible }
}

/* ── Toolbar ───────────────────────────────────────────────────── */

type ToolbarProps = React.ComponentProps<typeof ToolbarPrimitive> & {
  /** `unified` sits in a macOS window's title bar; `floating` is the iOS bottom toolbar of glass capsules. */
  variant?: "unified" | "floating"
  /** The default for items that don't set their own `labelVisibility`. */
  labelVisibility?: LabelVisibility
  /** Names the More button, for localization. */
  moreLabel?: string
}

function Toolbar({ variant = "unified", labelVisibility = "always", moreLabel = "More", className, children, ref, ...props }: ToolbarProps) {
  const [store] = React.useState(createToolbarStore)
  const root = React.useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef<HTMLDivElement>(root, ref)
  const cache = React.useRef<Measurement | null>(null)
  /** The width the current layout was fitted to. */
  const fittedWidth = React.useRef<number | null>(null)
  const context = React.useMemo(() => ({ store, labelVisibility }), [store, labelVisibility])

  const layout = React.useCallback(
    (remeasure: boolean, sync: boolean) => {
      const el = root.current
      if (!el) return
      if (!el.querySelector('[data-overflow="auto"], [data-overflow="always"], [data-label-visibility="auto"]')) {
        cache.current = null
        store.apply({ hidden: new Set(), collapsed: false, order: [] })
        return
      }
      if (remeasure || !cache.current) cache.current = measure(el, store)
      const available = layoutWidth(el)
      fittedWidth.current = available
      const next = { ...fit(cache.current, available), order: cache.current.order }
      const focused = document.activeElement instanceof HTMLElement && el.contains(document.activeElement) ? document.activeElement : null
      const focusedUnit = focused?.closest<HTMLElement>("[data-toolbar-unit]")?.dataset.toolbarUnit
      const wasMore = !!focused?.closest("[data-toolbar-more]")
      const apply = () => store.apply(next)
      const changed = sync ? flushSync(apply) : apply()
      if (!changed) return
      // Keep keyboard focus in the toolbar when the item that had it moves to More, or More goes away.
      queueMicrotask(() => {
        if (focusedUnit && next.hidden.has(focusedUnit)) {
          el.querySelector<HTMLElement>("[data-toolbar-more]")?.focus()
        } else if (wasMore && next.hidden.size === 0) {
          const back = [...el.querySelectorAll<HTMLElement>("[data-toolbar-unit]")].filter((unit) => !unit.hasAttribute("data-overflowed"))
          back.at(-1)?.focus()
        }
      })
    },
    [store]
  )

  React.useLayoutEffect(() => {
    layout(true, false)
  })

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    // Compared with the width the layout was last fitted to, not the width when this effect ran: the
    // bar can change size between the layout effect and this one (a column restoring its saved width),
    // and that change must still be fitted.
    const resize = new ResizeObserver(() => {
      if (layoutWidth(el) === fittedWidth.current) return
      layout(false, true)
    })
    // An item that changes size on its own (new text, a platform's larger metrics, a font that
    // loaded) needs measuring again. The flexible parts change with the bar, so they're left out.
    const sizes = new WeakMap<Element, number>()
    const items = new ResizeObserver((entries) => {
      let changed = false
      for (const entry of entries) {
        const size = entry.borderBoxSize[0]?.inlineSize ?? entry.contentRect.width
        if (sizes.has(entry.target) && sizes.get(entry.target) !== size) changed = true
        sizes.set(entry.target, size)
      }
      if (changed) layout(true, true)
    })
    const watch = () => {
      items.disconnect()
      for (const child of el.children) {
        if (!child.matches(".mb-toolbar-title, .mb-toolbar-search, .mb-toolbar-spacer, [popover]")) items.observe(child)
      }
    }
    const mutation = new MutationObserver(() => {
      watch()
      layout(true, true)
    })
    resize.observe(el)
    watch()
    mutation.observe(el, { childList: true, subtree: true, characterData: true })
    document.fonts?.ready.then(() => layout(true, true))
    return () => {
      resize.disconnect()
      items.disconnect()
      mutation.disconnect()
    }
  }, [layout])

  return (
    <ToolbarPrimitive ref={mergedRef} data-variant={variant} className={cx("mb-toolbar", className)} {...props}>
      <ToolbarContext.Provider value={context}>
        <ParentContext.Provider value={toolbarParent}>{children as React.ReactNode}</ParentContext.Provider>
        <ToolbarMore store={store} label={moreLabel} side={variant === "floating" ? "top" : "bottom"} />
      </ToolbarContext.Provider>
    </ToolbarPrimitive>
  )
}

function MoreGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="mb-toolbar-more-glyph">
      <g className="mb-toolbar-more-chevrons" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3.5 4.5 3.5 3.5-3.5 3.5M8.5 4.5 12 8l-3.5 3.5" />
      </g>
      <g className="mb-toolbar-more-ellipsis" fill="currentColor">
        <circle cx="3" cy="8" r="1.4" />
        <circle cx="8" cy="8" r="1.4" />
        <circle cx="13" cy="8" r="1.4" />
      </g>
    </svg>
  )
}

/** The trailing More button. It appears only while something is in it. */
function ToolbarMore({ store, label, side }: { store: Store; label: string; side: "top" | "bottom" }) {
  const version = React.useSyncExternalStore(store.subscribe, store.version, () => 0)
  const { hidden, order } = store.layout()
  const ids = order.filter((id) => hidden.has(id) && store.units.has(id))
  void version
  if (ids.length === 0) return null
  return (
    <Menu
      onAction={(value, details) => {
        const target = details.event?.target
        const id = target instanceof Element ? target.closest<HTMLElement>("[data-toolbar-menu]")?.dataset.toolbarMenu : undefined
        if (id) store.units.get(id)?.onAction?.(value, details)
      }}
    >
      <ToolbarButtonPrimitive
        render={<MenuTriggerPrimitive />}
        aria-label={label}
        data-toolbar-more=""
        className="mb-toolbar-button mb-toolbar-more"
      >
        <MoreGlyph />
      </ToolbarButtonPrimitive>
      <MenuContent side={side} align="end">
        {ids.map((id, i) => {
          const unit = store.units.get(id)
          const grouped = React.isValidElement(unit?.menu) && unit.menu.type === CollectedMenu
          const prev = ids[i - 1] ? store.units.get(ids[i - 1]) : undefined
          const prevGrouped = React.isValidElement(prev?.menu) && prev.menu.type === CollectedMenu
          return (
            <React.Fragment key={id}>
              {i > 0 && (grouped || prevGrouped) ? <MenuSeparator /> : null}
              {unit?.menu}
            </React.Fragment>
          )
        })}
      </MenuContent>
    </Menu>
  )
}

/** A group's rows in More: a labeled run of items, a radio group for one-of toggles, or checkboxes. */
function CollectedMenu({
  collector,
  label,
  kind,
  value,
  onValueChange,
}: {
  collector: Collector
  label?: string
  kind: "group" | "single" | "multiple"
  value?: readonly string[]
  onValueChange?: (value: string[], event?: Event) => void
}) {
  React.useSyncExternalStore(collector.subscribe, collector.version, () => 0)
  const items = collector.list()
  const title = label ? <MenuGroupLabel>{label}</MenuGroupLabel> : null
  if (kind === "group") {
    return (
      <MenuGroup>
        {title}
        {items.map((item, i) => (
          <React.Fragment key={item.value ?? i}>{item.menu}</React.Fragment>
        ))}
      </MenuGroup>
    )
  }
  const row = (item: CollectedItem) => (
    <>
      {item.icon ? <MenuItemIcon>{item.icon}</MenuItemIcon> : null}
      {item.label}
    </>
  )
  if (kind === "single") {
    return (
      <MenuRadioGroup value={value?.[0] ?? null} onValueChange={(next, details) => onValueChange?.([next], details.event)}>
        {title}
        {items.map((item) => (
          <MenuRadioItem key={item.value} value={item.value ?? ""} label={item.label} disabled={item.disabled}>
            {row(item)}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    )
  }
  const chosen = value ?? []
  return (
    <MenuGroup>
      {title}
      {items.map((item) => (
        <MenuCheckboxItem
          key={item.value}
          value={item.value ?? ""}
          label={item.label}
          disabled={item.disabled}
          checked={!!item.value && chosen.includes(item.value)}
          onCheckedChange={(checked, details) => {
            const v = item.value ?? ""
            onValueChange?.(checked ? [...chosen, v] : chosen.filter((x) => x !== v), details.event)
          }}
        >
          {row(item)}
        </MenuCheckboxItem>
      ))}
    </MenuGroup>
  )
}

/* ── Items ─────────────────────────────────────────────────────── */

type Labeled = {
  /**
   * Whether the item shows its text label beside its icon. `auto` hides labels when the toolbar
   * runs out of room, before anything moves to More. A hidden label still names the item.
   */
  labelVisibility?: LabelVisibility
}

/** Splits an item's children into icon and label, and works out its name and icon for a menu row. */
function useItemLabel(children: unknown, ariaLabel: string | undefined, labelVisibility: LabelVisibility | undefined, component: string) {
  const context = React.useContext(ToolbarContext)
  const visibility = labelVisibility ?? context?.labelVisibility ?? "always"
  const split = splitLabel(children, "mb-toolbar-label")
  const collapsible = visibility !== "always" && !!split?.hasLabel && split.hasIcon
  // A toolbar-wide default isn't a request for this item, so only an item's own setting warns.
  if (labelVisibility && labelVisibility !== "always" && split?.hasLabel && !split.hasIcon) warnTextOnly(component)
  const nodes = split ? React.Children.toArray(split.children) : []
  const icon = nodes.find(
    (node): node is React.ReactElement => React.isValidElement(node) && (node.props as { "data-label"?: string })["data-label"] === undefined
  )
  const name = ariaLabel ?? (split?.label != null ? textOf(split.label) : textOf(children as React.ReactNode))
  return { split, collapsible, visibility, icon, name }
}

/** The label attributes every item carries, and its children with the label in a span. */
function labelProps(
  label: ReturnType<typeof useItemLabel>,
  collapsed: boolean,
  children: unknown
): { "data-label-visibility"?: LabelVisibility; "data-label-hidden"?: ""; children: never } {
  const { collapsible, visibility, split } = label
  return {
    "data-label-visibility": collapsible ? visibility : undefined,
    "data-label-hidden": collapsible && (visibility === "never" || collapsed) ? "" : undefined,
    children: (collapsible ? split?.children : children) as never,
  }
}

type ToolbarButtonProps = React.ComponentProps<typeof ToolbarButtonPrimitive> & OverflowProps & Labeled

function ToolbarButton({
  overflow = "never",
  priority = 0,
  overflowItem,
  labelVisibility,
  className,
  children,
  ref,
  focusableWhenDisabled,
  ...props
}: ToolbarButtonProps) {
  const el = React.useRef<HTMLButtonElement>(null)
  const mergedRef = useMergedRef<HTMLButtonElement>(el, ref)
  const label = useItemLabel(children, props["aria-label"], labelVisibility, "ToolbarButton")
  const menu = overflowItem ?? (
    <MenuItem label={label.name} disabled={props.disabled} onSelect={() => el.current?.click()}>
      {label.icon ? <MenuItemIcon>{label.icon}</MenuItemIcon> : null}
      {label.name}
    </MenuItem>
  )
  const { attrs, collapsed, proxied } = useOverflowItem({ overflow, priority, menu, el, item: { label: label.name, icon: label.icon, disabled: props.disabled } })
  const own = labelProps(label, collapsed, children)
  if (proxied) {
    const state = { disabled: !!props.disabled, orientation: "horizontal" as const }
    return renderElement(
      "button",
      { type: "button", ...props, ...attrs, ...own, ...proxyAttrs, ref: mergedRef, className: join("mb-toolbar-button", typeof className === "function" ? className(state) : className) },
      props.render,
      state
    )
  }
  const button = (
    <ToolbarButtonPrimitive
      ref={mergedRef}
      {...attrs}
      {...own}
      focusableWhenDisabled={focusableWhenDisabled}
      className={cx("mb-toolbar-button", className)}
      {...props}
    />
  )
  return label.collapsible ? <LabelTooltip label={label.split?.label}>{button}</LabelTooltip> : button
}

type ToolbarToggleProps = React.ComponentProps<typeof Toggle> & OverflowProps & Labeled

/** A toolbar button that stays pressed, like Show Sidebar or a view mode. In More it's a checkbox. */
function ToolbarToggle({
  overflow = "never",
  priority = 0,
  overflowItem,
  labelVisibility,
  className,
  children,
  ref,
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  ...props
}: ToolbarToggleProps) {
  const el = React.useRef<HTMLButtonElement>(null)
  const mergedRef = useMergedRef<HTMLButtonElement>(el, ref)
  const parent = React.useContext(ParentContext)
  const label = useItemLabel(children, props["aria-label"], labelVisibility, "ToolbarToggle")
  const [own, setOwn] = React.useState(defaultPressed)
  const pressed = pressedProp ?? own
  const change = (next: boolean, details: Parameters<NonNullable<typeof onPressedChange>>[1]) => {
    onPressedChange?.(next, details)
    if (!details.canceled) setOwn(next)
  }
  const menu = overflowItem ?? (
    <MenuCheckboxItem
      value={props.value ?? label.name}
      label={label.name}
      disabled={props.disabled}
      checked={pressed}
      onCheckedChange={(next) => change(next, imperativeChange())}
    >
      {label.icon ? <MenuItemIcon>{label.icon}</MenuItemIcon> : null}
      {label.name}
    </MenuCheckboxItem>
  )
  const inGroup = parent.kind === "toggles"
  const { attrs, collapsed, proxied, participates } = useOverflowItem({
    overflow: inGroup ? "never" : overflow,
    priority,
    menu,
    el,
    item: { value: props.value, label: label.name, icon: label.icon, disabled: props.disabled },
  })
  const labelled = labelProps(label, collapsed, children)
  if (proxied) {
    const state = { pressed, disabled: !!props.disabled }
    return renderElement(
      "button",
      {
        type: "button",
        ...props,
        ...attrs,
        ...labelled,
        ...proxyAttrs,
        "data-pressed": pressed && !inGroup ? "" : undefined,
        ref: mergedRef,
        className: join("mb-toolbar-button", typeof className === "function" ? className(state) : className),
      },
      props.render,
      state
    )
  }
  // Taking part in overflow, the toggle's state lives here, so its checkbox in More agrees with it.
  const control = participates && !inGroup ? { pressed, onPressedChange: change } : { pressed: pressedProp, defaultPressed, onPressedChange }
  const toggle = <Toggle ref={mergedRef} {...attrs} {...labelled} {...control} className={cx("mb-toolbar-button", className)} {...props} />
  return label.collapsible ? <LabelTooltip label={label.split?.label}>{toggle}</LabelTooltip> : toggle
}

type ToolbarLinkProps = React.ComponentProps<typeof ToolbarLinkPrimitive> & OverflowProps & Labeled

function ToolbarLink({ overflow = "never", priority = 0, overflowItem, labelVisibility, className, children, ref, ...props }: ToolbarLinkProps) {
  const el = React.useRef<HTMLAnchorElement>(null)
  const mergedRef = useMergedRef<HTMLAnchorElement>(el, ref)
  const label = useItemLabel(children, props["aria-label"], labelVisibility, "ToolbarLink")
  const menu = overflowItem ?? (
    <MenuItem label={label.name} onSelect={() => el.current?.click()}>
      {label.icon ? <MenuItemIcon>{label.icon}</MenuItemIcon> : null}
      {label.name}
    </MenuItem>
  )
  const { attrs, collapsed, proxied } = useOverflowItem({ overflow, priority, menu, el, item: { label: label.name, icon: label.icon } })
  const own = labelProps(label, collapsed, children)
  if (proxied) {
    const state = { disabled: false, orientation: "horizontal" as const }
    return renderElement(
      "a",
      { ...props, ...attrs, ...own, ...proxyAttrs, ref: mergedRef, className: join("mb-toolbar-button", typeof className === "function" ? className(state) : className) },
      props.render,
      state
    )
  }
  const link = <ToolbarLinkPrimitive ref={mergedRef} {...attrs} {...own} className={cx("mb-toolbar-button", className)} {...props} />
  return label.collapsible ? <LabelTooltip label={label.split?.label}>{link}</LabelTooltip> : link
}

type ToolbarGroupProps = React.ComponentProps<typeof ToolbarGroupPrimitive> & OverflowProps

/** A capsule of related buttons. It moves to More as one, its buttons listed under its name. */
function ToolbarGroup({ overflow = "never", priority = 0, overflowItem, className, ref, children, ...props }: ToolbarGroupProps) {
  const el = React.useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef<HTMLDivElement>(el, ref)
  const [collector] = React.useState(createCollector)
  const parent = React.useMemo<Parent>(() => (overflow === "never" ? noParent : { kind: "group", collector }), [overflow, collector])
  const menu = overflowItem ?? <CollectedMenu collector={collector} label={props["aria-label"]} kind="group" />
  const { attrs, proxied } = useOverflowItem({ overflow, priority, menu, el })
  const content = (
    <ParentContext.Provider value={parent}>
      <ProxyContext.Provider value={proxied}>{children as React.ReactNode}</ProxyContext.Provider>
    </ParentContext.Provider>
  )
  if (proxied) {
    const { render, disabled: _disabled, style, ...rest } = props
    return renderElement(
      "div",
      { ...rest, ...attrs, ...proxyAttrs, ref: mergedRef, className: join("mb-toolbar-group", typeof className === "string" ? className : undefined), children: content },
      render
    )
  }
  return (
    <ToolbarGroupPrimitive ref={mergedRef} {...attrs} className={cx("mb-toolbar-group", className)} {...props}>
      {content}
    </ToolbarGroupPrimitive>
  )
}

type ToolbarToggleGroupProps = React.ComponentProps<typeof ToggleGroup> & OverflowProps

/**
 * One choice from a cluster of toggles, like the Finder's icon, list and column views. In More it
 * becomes a radio group, or checkboxes when `multiple` is set.
 */
function ToolbarToggleGroup({
  overflow = "never",
  priority = 0,
  overflowItem,
  className,
  ref,
  children,
  value: valueProp,
  defaultValue,
  onValueChange,
  ...props
}: ToolbarToggleGroupProps) {
  const el = React.useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef<HTMLDivElement>(el, ref)
  const [collector] = React.useState(createCollector)
  const parent = React.useMemo<Parent>(() => (overflow === "never" ? noParent : { kind: "toggles", collector }), [overflow, collector])
  const [own, setOwn] = React.useState<string[]>(() => [...(defaultValue ?? [])])
  const value = valueProp ?? own
  const change = (next: string[], details: Parameters<NonNullable<typeof onValueChange>>[1]) => {
    onValueChange?.(next, details)
    if (!details.canceled) setOwn(next)
  }
  const menu = overflowItem ?? (
    <CollectedMenu
      collector={collector}
      label={props["aria-label"]}
      kind={props.multiple ? "multiple" : "single"}
      value={value}
      onValueChange={(next) => change(next, imperativeChange())}
    />
  )
  const { attrs, proxied, participates } = useOverflowItem({ overflow, priority, menu, el })
  const content = (
    <ParentContext.Provider value={parent}>
      <ProxyContext.Provider value={proxied}>{children as React.ReactNode}</ProxyContext.Provider>
    </ParentContext.Provider>
  )
  if (proxied) {
    const { render, style, ...rest } = props
    const keep = Object.fromEntries(Object.entries(rest).filter(([key]) => key.startsWith("aria-") || key.startsWith("data-") || key === "id"))
    return renderElement(
      "div",
      { ...keep, ...attrs, ...proxyAttrs, ref: mergedRef, className: join("mb-toolbar-group", typeof className === "string" ? className : undefined), children: content },
      render
    )
  }
  const control = participates ? { value, onValueChange: change } : { value: valueProp, defaultValue, onValueChange }
  return (
    <ToggleGroup ref={mergedRef} {...attrs} {...control} className={cx("mb-toolbar-group", className)} {...props}>
      {content}
    </ToggleGroup>
  )
}

type ToolbarMenuProps = OverflowProps &
  Labeled & {
    /** Names the menu, on its button and as its row in More. */
    label: string
    icon?: React.ReactNode
    /** Shows the pull-down chevron. */
    indicator?: boolean
    disabled?: boolean
    onAction?: (value: string, details: MenuActionDetails) => void
    className?: string
    /** The menu's items. Rendered again in More, so keep their state in your own hands. */
    children?: React.ReactNode
  }

/** A pull-down menu in the toolbar. In More it becomes a submenu with the same items. */
function ToolbarMenu({
  label,
  icon,
  indicator = true,
  disabled,
  onAction,
  overflow = "never",
  priority = 0,
  overflowItem,
  labelVisibility,
  className,
  children,
  ...rest
}: ToolbarMenuProps) {
  const el = React.useRef<HTMLButtonElement>(null)
  const context = React.useContext(ToolbarContext)
  const id = React.useId()
  const visibility = icon ? (labelVisibility ?? context?.labelVisibility ?? "always") : "always"
  const menu = overflowItem ?? (
    <MenuSub>
      <MenuSubTrigger disabled={disabled}>
        {icon ? <MenuItemIcon>{icon}</MenuItemIcon> : null}
        {label}
      </MenuSubTrigger>
      {/* More routes this submenu's actions to onAction by this id. */}
      <MenuSubContent data-toolbar-menu={id}>{children}</MenuSubContent>
    </MenuSub>
  )
  const { attrs, collapsed, proxied } = useOverflowItem({ overflow, priority, menu, onAction, el, id })
  const collapsible = visibility !== "always"
  const parts = (
    <>
      {icon}
      <span className="mb-toolbar-label" data-label="">
        {label}
      </span>
      {indicator ? (
        <span className="mb-toolbar-menu-indicator" aria-hidden="true">
          <ChevronGlyph direction="down" />
        </span>
      ) : null}
    </>
  )
  const own = {
    "data-label-visibility": collapsible ? visibility : undefined,
    "data-label-hidden": collapsible && (visibility === "never" || collapsed) ? "" : undefined,
  }
  if (proxied) {
    return (
      <button type="button" ref={el} {...attrs} {...own} {...rest} {...proxyAttrs} className={join("mb-toolbar-button mb-toolbar-menu", className)}>
        {parts}
      </button>
    )
  }
  const trigger = (
    <ToolbarButtonPrimitive
      ref={el}
      render={<MenuTriggerPrimitive disabled={disabled} />}
      {...attrs}
      {...own}
      {...rest}
      className={join("mb-toolbar-button mb-toolbar-menu", className)}
    >
      {parts}
    </ToolbarButtonPrimitive>
  )
  return (
    <Menu onAction={onAction}>
      {collapsible ? <LabelTooltip label={label}>{trigger}</LabelTooltip> : trigger}
      <MenuContent align="start">{children}</MenuContent>
    </Menu>
  )
}

type ToolbarItemProps = React.ComponentProps<"div"> & OverflowProps

/**
 * Wraps any control, like a segmented control or a custom field, so it can move to More. Supply its
 * row there with `overflowItem`; without one, it stays in the bar. Don't put toolbar buttons in it.
 */
function ToolbarItem({ overflow = "never", priority = 0, overflowItem, className, ref, ...props }: ToolbarItemProps) {
  const el = React.useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRef<HTMLDivElement>(el, ref)
  const { attrs, hidden } = useOverflowItem({ overflow: overflowItem ? overflow : "never", priority, menu: overflowItem, el })
  return <div ref={mergedRef} {...attrs} {...(hidden ? proxyAttrs : {})} className={join("mb-toolbar-item", className)} {...props} />
}

function ToolbarSeparator({ className, ...props }: React.ComponentProps<typeof ToolbarSeparatorPrimitive>) {
  return <ToolbarSeparatorPrimitive className={cx("mb-toolbar-separator", className)} {...props} />
}

/** Flexible space: pushes what follows to the trailing edge. */
function ToolbarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden="true" className={join("mb-toolbar-spacer", className)} {...props} />
}

type ToolbarTitleProps = React.ComponentProps<"div"> & {
  subtitle?: React.ReactNode
}

function ToolbarTitle({ subtitle, className, children, ...props }: ToolbarTitleProps) {
  return (
    <div className={join("mb-toolbar-title", className)} {...props}>
      <span className="mb-toolbar-title-text">{children}</span>
      {subtitle ? <span className="mb-toolbar-subtitle">{subtitle}</span> : null}
    </div>
  )
}

type ToolbarSearchFieldProps = React.ComponentProps<typeof ToolbarInputPrimitive>

/**
 * A search field that joins the toolbar's arrow-key navigation. Name it with `aria-label`. It never
 * moves to More: short of room, it folds into a magnifying glass that opens again when focused.
 */
function ToolbarSearchField({ className, placeholder = "Search", ...props }: ToolbarSearchFieldProps) {
  return (
    <span className="mb-toolbar-search">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="mb-toolbar-search-icon">
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3.25 3.25" />
      </svg>
      <ToolbarInputPrimitive
        type="search"
        placeholder={placeholder}
        className={cx("mb-toolbar-search-input", className)}
        {...props}
      />
    </span>
  )
}

export {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarItem,
  ToolbarLink,
  ToolbarMenu,
  ToolbarSearchField,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarTitle,
  ToolbarToggle,
  ToolbarToggleGroup,
}
export type {
  ToolbarButtonProps,
  ToolbarGroupProps,
  ToolbarItemProps,
  ToolbarLinkProps,
  ToolbarMenuProps,
  ToolbarOverflow,
  ToolbarProps,
  ToolbarSearchFieldProps,
  ToolbarTitleProps,
  ToolbarToggleGroupProps,
  ToolbarToggleProps,
}
