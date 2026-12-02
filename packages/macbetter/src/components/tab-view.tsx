"use client"

import type { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { type RenderProp, renderElement } from "@ui-sdk/react/primitive"
import * as React from "react"
import { badgeName, badgeSpoken, hasBadge, type TabBarBadge } from "../lib/badge-spoken"
import { join } from "../lib/cx"
import { SizeClassProvider, useSizeClassBoundary } from "../lib/size-class-hooks"
import { WindowStoreContext } from "../lib/window-pane"
import { NotificationBadge } from "./badge"
import { List, ListRow, ListRowAccessory, ListRowIcon, ListRowTitle, ListRowValue, ListSection } from "./list"
import { NavigationBar, NavigationStack } from "./navigation-bar"
import { Sidebar, SidebarItem, SidebarSection } from "./sidebar"
import { TabBarItem, type TabBarItemProps, TabBarList } from "./tab-bar"
import { WindowSidebar, type WindowSidebarProps, WindowTitlebar, type WindowTitlebarProps } from "./window"

/**
 * Where a tab goes, after SwiftUI's `TabPlacement`. `auto` takes a place in the tab bar while there's
 * room; `pinned` always does; `sidebarOnly` lives in the sidebar, and under More in the tab bar.
 */
type TabPlacement = "auto" | "pinned" | "sidebarOnly"

type TabProps = {
  value: string
  /** The tab's name, in the sidebar, the tab bar and the More list. */
  label: React.ReactNode
  /** Decorative: the label names the tab. */
  icon?: React.ReactNode
  /** A count, a short string or `true` for a dot. */
  badge?: TabBarBadge
  /** What a screen reader says for the badge, after the name. Defaults to "3 new items". */
  badgeLabel?: string
  placement?: TabPlacement
  disabled?: boolean
  /** Renders the tab as a link. */
  href?: string
  /** Renders the tab as your router's link: `render={<Link href="/inbox" />}`. */
  render?: React.ComponentProps<typeof ButtonPrimitive>["render"]
  /** The tab's content, shown while it's selected. Leave it out when a router renders the page. */
  children?: React.ReactNode
}

/** One of the app's sections. Describes the tab; `TabView` renders it. */
function Tab(_props: TabProps): React.ReactNode {
  return null
}

type TabSectionProps = {
  /** The sidebar header, and the More list's section header. */
  title: React.ReactNode
  /** Lets people hide the section in the sidebar. */
  collapsible?: boolean
  defaultOpen?: boolean
  children?: React.ReactNode
}

/** A group of tabs: a section of the sidebar. In compact width its tabs move under More unless pinned. */
function TabSection(_props: TabSectionProps): React.ReactNode {
  return null
}

type TabEntry = TabProps & { inSection: boolean; sectionKey?: string; sectionTitle?: React.ReactNode }
type TabGroup = { key: string; section: Omit<TabSectionProps, "children"> | null; tabs: TabEntry[] }

function collect(children: React.ReactNode) {
  const groups: TabGroup[] = []
  const content: React.ReactNode[] = []
  let loose: TabGroup | null = null

  const visit = (node: React.ReactNode, section: TabGroup | null) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement(child)) {
        if (!section && child != null && typeof child !== "boolean") content.push(child)
        return
      }
      if (child.type === React.Fragment) {
        visit((child.props as { children?: React.ReactNode }).children, section)
        return
      }
      if (child.type === Tab) {
        const props = child.props as TabProps
        const entry: TabEntry = {
          ...props,
          inSection: section !== null,
          sectionKey: section?.key,
          sectionTitle: section?.section?.title,
        }
        if (section) section.tabs.push(entry)
        else {
          if (!loose) {
            loose = { key: `tabs-${groups.length}`, section: null, tabs: [] }
            groups.push(loose)
          }
          loose.tabs.push(entry)
        }
        return
      }
      if (child.type === TabSection && !section) {
        const { children: tabs, ...sectionProps } = child.props as TabSectionProps
        const group: TabGroup = { key: `section-${groups.length}`, section: sectionProps, tabs: [] }
        groups.push(group)
        loose = null
        visit(tabs, group)
        return
      }
      if (!section) content.push(child)
    })
  }
  visit(children, null)
  return { groups, content }
}

/** The tabs in the bar, and the rest, which go under More. */
function arrange(tabs: TabEntry[], limit: number) {
  const candidates = tabs.filter((tab) =>
    tab.placement === "pinned" ? true : tab.placement !== "sidebarOnly" && !tab.inSection
  )
  if (candidates.length === tabs.length && candidates.length <= limit) return { bar: candidates, more: [] as TabEntry[] }
  const slots = Math.max(1, limit - 1)
  const chosen = new Set<TabEntry>()
  for (const tab of candidates) if (tab.placement === "pinned" && chosen.size < slots) chosen.add(tab)
  for (const tab of candidates) if (!chosen.has(tab) && chosen.size < slots) chosen.add(tab)
  return { bar: tabs.filter((tab) => chosen.has(tab)), more: tabs.filter((tab) => !chosen.has(tab)) }
}

const MORE = "mb-tab-view-more"

const moreGlyph = (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="none">
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
)

type TabViewLayout = "sidebar" | "tab-bar"

/** The window sidebar's width, collapse and saving, for a TabView rendered as a Window. */
type TabViewSidebarProps = Pick<
  WindowSidebarProps,
  | "variant"
  | "resizable"
  | "defaultWidth"
  | "minWidth"
  | "maxWidth"
  | "collapsible"
  | "collapsed"
  | "defaultCollapsed"
  | "onCollapsedChange"
  | "width"
  | "onWidthChange"
  | "autoSaveId"
  | "dividerLabel"
>

type TabViewContextValue = {
  /** The selected tab. */
  value: string | undefined
  select: (value: string) => void
  /** `sidebar` in regular width, `tab-bar` in compact; `undefined` before the first measurement. */
  layout: TabViewLayout | undefined
  /** Whether the More list is showing, in compact width. */
  moreOpen: boolean
  /** Shows the More list, as tapping More does. */
  showMore: () => void
}

const TabViewContext = React.createContext<TabViewContextValue | null>(null)

/** The tab view around this component: its selection, its layout and its More list. */
function useTabView(): TabViewContextValue {
  const context = React.useContext(TabViewContext)
  if (!context) throw new Error("useTabView() must be called inside a TabView.")
  return context
}

type TabViewProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Forces one layout. By default it follows the tab view's own width: a sidebar from 744 points, a tab bar below. */
  layout?: "auto" | TabViewLayout
  /**
   * What sits above the sidebar's sections: traffic lights in a Mac window, or the app's name. In a
   * Window, when the layout is a tab bar, it moves to the top of the window, where the title bar would be.
   */
  sidebarHeader?: React.ReactNode
  /**
   * In a Window, the window sidebar's props: `resizable`, `defaultWidth`, `minWidth`, `maxWidth`,
   * `collapsible`, `collapsed`/`defaultCollapsed`/`onCollapsedChange`, `width`/`onWidthChange`,
   * `autoSaveId`. A `WindowSidebarToggle` anywhere in the window shows and hides it, and adds Control-Command-S.
   */
  sidebarProps?: TabViewSidebarProps
  /** How the sidebar fills the selected row. */
  sidebarSelection?: "accent" | "gray"
  tabBarVariant?: "floating" | "classic"
  /** The most items the tab bar holds, counting More. */
  tabBarLimit?: number
  /** The More tab's label and the More list's title. */
  moreLabel?: string
  /** Keeps a tab's content mounted after its first visit, so its state and scroll position survive switching away. */
  keepMounted?: boolean
  /**
   * Content in a glass capsule that stays on screen whatever the tab, like a mini player: above the tab
   * bar in compact width, at the bottom of the content area beside a sidebar. Content scrolls clear of it.
   */
  bottomAccessory?: React.ReactNode
  /** Renders a different element as the root. Pass `<Window />` to put the sidebar in the window's sidebar column. */
  render?: RenderProp
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T) {
  if (typeof ref === "function") ref(value)
  else if (ref) ref.current = value
}

function SidebarColumn({
  header,
  sidebarProps,
  children,
}: {
  header: React.ReactNode
  sidebarProps: TabViewSidebarProps | undefined
  children: React.ReactNode
}) {
  const inWindow = React.useContext(WindowStoreContext) !== null
  if (inWindow) {
    return (
      <WindowSidebar {...sidebarProps} className="mb-tab-view-sidebar">
        {header}
        {children}
      </WindowSidebar>
    )
  }
  return (
    <div className="mb-tab-view-sidebar">
      {header}
      {children}
    </div>
  )
}

/** In a Window with a tab bar, the sidebar's header (the traffic lights) at the top of the window. */
function WindowHeader({ children }: { children: React.ReactNode }) {
  const inWindow = React.useContext(WindowStoreContext) !== null
  if (!inWindow || children == null) return null
  return <div className="mb-tab-view-titlebar">{children}</div>
}

function sidebarBadge(badge: TabBarBadge) {
  if (!hasBadge(badge)) return undefined
  if (badge === true) return <span className="mb-tab-view-dot" />
  return typeof badge === "number" && badge > 99 ? "99+" : String(badge)
}

function TabView({
  value: valueProp,
  defaultValue,
  onValueChange,
  layout: layoutProp = "auto",
  sidebarHeader,
  sidebarProps,
  sidebarSelection,
  tabBarVariant = "floating",
  tabBarLimit = 5,
  moreLabel = "More",
  keepMounted = true,
  bottomAccessory,
  render,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  className,
  ref,
  children,
  ...props
}: TabViewProps) {
  const { groups, content } = collect(children)
  const tabs = groups.flatMap((group) => group.tabs)
  const firstValue = tabs.find((tab) => !tab.disabled)?.value
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue ?? firstValue)
  const value = valueProp !== undefined ? valueProp : uncontrolled
  const [moreOpen, setMoreOpen] = React.useState(false)
  const [visited, setVisited] = React.useState<ReadonlySet<string>>(() => new Set(value ? [value] : []))
  if (value !== undefined && !visited.has(value)) setVisited(new Set(visited).add(value))

  const own = React.useRef<HTMLDivElement | null>(null)
  const sizeClass = useSizeClassBoundary(own)
  const combined = React.useCallback(
    (node: HTMLDivElement | null) => {
      own.current = node
      setRef(ref, node)
    },
    [ref]
  )
  const layout: TabViewLayout | undefined =
    layoutProp !== "auto"
      ? layoutProp
      : sizeClass.resolved
        ? sizeClass.sizeClass.horizontal === "compact"
          ? "tab-bar"
          : "sidebar"
        : undefined

  const select = React.useCallback(
    (next: string) => {
      setMoreOpen(false)
      if (valueProp === undefined) setUncontrolled(next)
      onValueChange?.(next)
    },
    [valueProp, onValueChange]
  )
  const showMore = React.useCallback(() => setMoreOpen(true), [])
  const showingMore = moreOpen && layout !== "sidebar"

  const { bar, more } = arrange(tabs, tabBarLimit)
  const selectedUnderMore = more.some((tab) => tab.value === value)
  const barValue = showingMore || selectedUnderMore ? MORE : value

  // Keep keyboard focus on the selected place when the layout switches under it.
  const focusedValue = React.useRef<string | null>(null)
  React.useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const root = own.current
      const target = event.target instanceof Element ? event.target : null
      const item = target && root?.contains(target) ? target.closest<HTMLElement>("[data-tab-view-nav] [data-value]") : null
      focusedValue.current = item?.dataset.value ?? null
    }
    document.addEventListener("focusin", onFocusIn)
    return () => document.removeEventListener("focusin", onFocusIn)
  }, [])
  React.useLayoutEffect(() => {
    const root = own.current
    const wanted = focusedValue.current
    if (!root || !wanted || !layout) return
    const active = document.activeElement
    if (active && active !== document.body && root.contains(active)) return
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-tab-view-nav] [data-value]"))
    const target =
      items.find((item) => item.dataset.value === wanted) ??
      items.find((item) => item.getAttribute("aria-current") === "page") ??
      items[0]
    target?.focus()
  }, [layout])

  // In a narrow window the header's strip shares the top row with a tab's toolbar, which starts past it.
  React.useLayoutEffect(() => {
    const root = own.current
    const strip = root?.querySelector<HTMLElement>(":scope > .mb-tab-view-titlebar")
    if (!root || !strip) return
    const measure = () => root.style.setProperty("--mb-tab-view-titlebar-width", `${strip.offsetWidth}px`)
    measure()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    observer?.observe(strip)
    return () => {
      observer?.disconnect()
      root.style.removeProperty("--mb-tab-view-titlebar-width")
    }
  }, [layout])

  const context = React.useMemo(
    () => ({ value, select, layout, moreOpen: showingMore, showMore }),
    [value, select, layout, showingMore, showMore]
  )

  const sidebar =
    layout === "tab-bar" ? null : (
      <SidebarColumn header={sidebarHeader} sidebarProps={sidebarProps}>
        <Sidebar
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          selection={sidebarSelection}
          data-tab-view-nav=""
          className="mb-tab-view-sidebar-list"
        >
          {groups.map((group) => (
            <SidebarSection
              key={group.key}
              title={group.section?.title}
              collapsible={group.section?.collapsible}
              defaultOpen={group.section?.defaultOpen}
            >
              {group.tabs.map((tab) => (
                <SidebarItem
                  key={tab.value}
                  data-value={tab.value}
                  icon={tab.icon}
                  badge={sidebarBadge(tab.badge)}
                  badgeLabel={badgeSpoken(tab.badge, tab.badgeLabel)}
                  current={tab.value === value}
                  href={tab.href}
                  render={tab.render}
                  aria-disabled={tab.disabled || undefined}
                  onClick={(event) => {
                    if (tab.disabled) event.preventDefault()
                    else select(tab.value)
                  }}
                >
                  {tab.label}
                </SidebarItem>
              ))}
            </SidebarSection>
          ))}
        </Sidebar>
      </SidebarColumn>
    )

  const tabBar =
    layout === "sidebar" ? null : (
      <TabBarList
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        variant={tabBarVariant}
        value={barValue}
        insetTarget="none"
        data-edge="bottom"
        data-tab-view-nav=""
        className="mb-tab-view-bar"
      >
        {bar.map((tab) => (
          <TabBarItem
            key={tab.value}
            value={tab.value}
            icon={tab.icon}
            badge={tab.badge}
            badgeLabel={tab.badgeLabel}
            href={tab.href}
            render={tab.render as TabBarItemProps["render"]}
            disabled={tab.disabled}
            onClick={() => select(tab.value)}
          >
            {tab.label}
          </TabBarItem>
        ))}
        {more.length > 0 ? (
          <TabBarItem value={MORE} icon={moreGlyph} onClick={() => setMoreOpen(true)}>
            {moreLabel}
          </TabBarItem>
        ) : null}
      </TabBarList>
    )

  if (showingMore && !visited.has(MORE)) setVisited(new Set(visited).add(MORE))
  const moreList =
    layout !== "sidebar" && more.length > 0 && (showingMore || (keepMounted && visited.has(MORE))) ? (
      <div
        className="mb-tab-view-panel mb-tab-view-more"
        data-selected={showingMore ? "" : undefined}
        inert={!showingMore}
      >
        <NavigationStack>
          <NavigationBar title={moreLabel} largeTitle />
          <List variant="plain">
            {groupsOf(more).map((group) => (
              <ListSection key={group.key} header={group.title}>
                {group.tabs.map((tab) => {
                  const name = badgeName(tab.label, badgeSpoken(tab.badge, tab.badgeLabel))
                  return (
                    <ListRow
                      key={tab.value}
                      href={tab.href}
                      render={tab.render}
                      disabled={tab.disabled}
                      aria-label={name.ariaLabel}
                      onClick={() => select(tab.value)}
                    >
                      {tab.icon ? <ListRowIcon className="mb-tab-view-more-icon">{tab.icon}</ListRowIcon> : null}
                      <ListRowTitle>
                        {tab.label}
                        {name.hidden ? <span className="mb-visually-hidden">{name.hidden}</span> : null}
                      </ListRowTitle>
                      {hasBadge(tab.badge) ? (
                        <ListRowValue aria-hidden="true">
                          {typeof tab.badge === "number" ? (
                            <NotificationBadge count={tab.badge} />
                          ) : tab.badge === true ? (
                            <NotificationBadge />
                          ) : (
                            <span className="mb-notification-badge" data-size="md">
                              {tab.badge}
                            </span>
                          )}
                        </ListRowValue>
                      ) : null}
                      <ListRowAccessory type="disclosure" />
                    </ListRow>
                  )
                })}
              </ListSection>
            ))}
          </List>
        </NavigationStack>
      </div>
    ) : null

  const panels = tabs
    .filter((tab) => tab.children !== undefined && (tab.value === value || (keepMounted && visited.has(tab.value))))
    .map((tab) => {
      const shown = tab.value === value && !showingMore
      return (
        <div
          key={tab.value}
          className="mb-tab-view-panel"
          data-value={tab.value}
          data-selected={shown ? "" : undefined}
          inert={!shown}
        >
          {tab.children}
        </div>
      )
    })

  return (
    <TabViewContext.Provider value={context}>
      {renderElement(
        "div",
        {
          ...props,
          ref: combined,
          "data-layout": layout ?? "auto",
          "data-tab-bar-variant": tabBarVariant,
          "data-accessory": bottomAccessory != null && bottomAccessory !== false ? "" : undefined,
          className: join("mb-tab-view", className),
          children: (
            <SizeClassProvider value={sizeClass}>
              {sidebar}
              {layout === "tab-bar" ? <WindowHeader>{sidebarHeader}</WindowHeader> : null}
              <div className="mb-tab-view-content">
                {panels}
                {content.length > 0 ? (
                  <div className="mb-tab-view-outlet" data-selected={showingMore ? undefined : ""} inert={showingMore}>
                    {content}
                  </div>
                ) : null}
                {moreList}
                {bottomAccessory != null && bottomAccessory !== false ? (
                  <div className="mb-tab-view-accessory mb-glass" data-shape="capsule">
                    {bottomAccessory}
                  </div>
                ) : null}
              </div>
              {tabBar}
            </SizeClassProvider>
          ),
        },
        render
      )}
    </TabViewContext.Provider>
  )
}

type TabViewToolbarProps = WindowTitlebarProps

/**
 * A tab's title bar in a Mac window: render it from the tab's content, first, beside a `WindowBody`,
 * so its controls can use the tab's state. It switches with the tab. Outside a Window it renders
 * nothing; put those controls in the tab's navigation bar there.
 */
function TabViewToolbar({ className, ...props }: TabViewToolbarProps) {
  const inWindow = React.useContext(WindowStoreContext) !== null
  if (!inWindow) return null
  return <WindowTitlebar className={join("mb-tab-view-toolbar", className)} {...props} />
}

function groupsOf(tabs: TabEntry[]) {
  const groups: Array<{ key: string; title: React.ReactNode; tabs: TabEntry[] }> = []
  for (const tab of tabs) {
    const key = tab.sectionKey ?? "loose"
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.tabs.push(tab)
    else groups.push({ key, title: tab.sectionTitle, tabs: [tab] })
  }
  return groups
}

export { Tab, TabSection, TabView, TabViewToolbar, useTabView }
export type {
  TabPlacement,
  TabProps,
  TabSectionProps,
  TabViewContextValue,
  TabViewLayout,
  TabViewProps,
  TabViewSidebarProps,
  TabViewToolbarProps,
}
