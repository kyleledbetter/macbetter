"use client"

import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import {
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
  TabsTabIcon,
} from "@ui-sdk/react/tabs"
import * as React from "react"
import { cx, join } from "../lib/cx"
import { badgeName, badgeSpoken, hasBadge, type TabBarBadge } from "../lib/badge-spoken"
import { NotificationBadge } from "./badge"

// Set by TabBar: a TabBarList without it is a standalone navigation bar.
const InTabBarContext = React.createContext(false)

type StandaloneContextValue = { value: string | undefined; select: (value: string) => void }
const StandaloneContext = React.createContext<StandaloneContextValue | null>(null)

type TabBarProps = React.ComponentProps<typeof Tabs>
type ButtonRender = React.ComponentProps<typeof ButtonPrimitive>["render"]

/** The app's top-level sections: the panels, with the tab bar floating over them. */
function TabBar({ className, ...props }: TabBarProps) {
  return (
    <InTabBarContext.Provider value>
      <Tabs className={cx("mb-tab-bar", className)} {...props} />
    </InTabBarContext.Provider>
  )
}

function TabBarPanel({ className, ...props }: React.ComponentProps<typeof TabsPanel>) {
  return <TabsPanel className={cx("mb-tab-bar-panel", className)} {...props} />
}

/** Where a standalone bar publishes `--mb-content-inset-bottom`. */
type TabBarInsetTarget = "parent" | "root" | "none" | string | HTMLElement | React.RefObject<HTMLElement | null>

type TabBarListProps = Omit<React.ComponentProps<typeof TabsList>, "children"> & {
  children?: React.ReactNode
  /** `floating` is the glass capsule of iOS 26; `classic` is the full-width translucent bar. */
  variant?: "floating" | "classic"
  /** Standalone only: the current item's value. */
  value?: string
  /** Standalone only: the item current at first, when uncontrolled. */
  defaultValue?: string
  /** Standalone only: runs when someone chooses an item. Links navigate as well. */
  onValueChange?: (value: string) => void
  /**
   * Standalone only. `absolute` sits at the bottom of its parent (made a containing block for it);
   * `fixed` pins it to the bottom of the viewport.
   */
  position?: "absolute" | "fixed"
  /**
   * Standalone only: where to set `--mb-content-inset-bottom`. The parent by default (in CSS, so it's
   * right on the server), `root` for `<html>`, a selector, an element or a ref, or `none`.
   */
  insetTarget?: TabBarInsetTarget
  /**
   * Standalone only: content in a glass capsule above the bar, like a mini player. The content inset
   * grows to clear it.
   */
  bottomAccessory?: React.ReactNode
}

function resolveTarget(target: TabBarInsetTarget): HTMLElement | null {
  if (target === "none" || target === "parent") return null
  if (target === "root") return document.documentElement
  if (typeof target === "string") return document.querySelector<HTMLElement>(target)
  if (target instanceof HTMLElement) return target
  return target.current
}

function StandaloneTabBarList({
  variant = "floating",
  value: valueProp,
  defaultValue,
  onValueChange,
  position = "absolute",
  insetTarget = "parent",
  bottomAccessory,
  className,
  children,
  ...props
}: TabBarListProps) {
  const accessory = bottomAccessory != null && bottomAccessory !== false
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp !== undefined ? valueProp : uncontrolled
  const listRef = React.useRef<HTMLElement | null>(null)
  const indicatorRef = React.useRef<HTMLSpanElement | null>(null)
  const placed = React.useRef(false)

  const select = React.useCallback(
    (next: string) => {
      if (valueProp === undefined) setUncontrolled(next)
      onValueChange?.(next)
    },
    [valueProp, onValueChange]
  )
  const context = React.useMemo(() => ({ value, select }), [value, select])

  // The pill follows the current item, measured as ui-sdk's TabsIndicator measures the selected tab.
  React.useLayoutEffect(() => {
    const list = listRef.current
    const indicator = indicatorRef.current
    if (!list || !indicator) return
    const place = () => {
      const item = list.querySelector<HTMLElement>(".mb-tab-bar-item[data-selected]")
      if (!item) {
        indicator.hidden = true
        return
      }
      indicator.hidden = false
      if (!placed.current) indicator.setAttribute("data-activation-direction", "none")
      indicator.style.setProperty("--active-tab-left", `${item.offsetLeft}px`)
      indicator.style.setProperty("--active-tab-top", `${item.offsetTop}px`)
      indicator.style.setProperty("--active-tab-width", `${item.offsetWidth}px`)
      indicator.style.setProperty("--active-tab-height", `${item.offsetHeight}px`)
      if (!placed.current) {
        placed.current = true
        requestAnimationFrame(() => indicator.removeAttribute("data-activation-direction"))
      }
    }
    place()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      placed.current = false
      place()
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [value, variant])

  // A target other than the parent is set from script, with the value the bar computes for itself.
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const target = resolveTarget(insetTarget)
    if (!target) return
    const apply = () => {
      const inset = getComputedStyle(list).getPropertyValue("--mb-content-inset-bottom").trim()
      if (inset) target.style.setProperty("--mb-content-inset-bottom", inset)
    }
    apply()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(apply)
    observer?.observe(list)
    return () => {
      observer?.disconnect()
      target.style.removeProperty("--mb-content-inset-bottom")
    }
  }, [insetTarget, variant, accessory])

  const { ref: forwardedRef, ...rest } = props as React.ComponentProps<"nav">
  const attach = React.useCallback(
    (node: HTMLElement | null) => {
      listRef.current = node
      if (typeof forwardedRef === "function") forwardedRef(node as HTMLElement & HTMLElement)
      else if (forwardedRef) (forwardedRef as React.RefObject<HTMLElement | null>).current = node
    },
    [forwardedRef]
  )

  return (
    <StandaloneContext.Provider value={context}>
      {accessory ? (
        <div
          className="mb-tab-bar-accessory mb-glass"
          data-shape="capsule"
          data-bar-variant={variant}
          data-position={position}
          data-edge={(rest as { "data-edge"?: string })["data-edge"]}
        >
          {bottomAccessory}
        </div>
      ) : null}
      <nav
        {...rest}
        ref={attach}
        data-standalone=""
        data-accessory={accessory ? "" : undefined}
        data-variant={variant}
        data-position={position}
        data-inset-target={typeof insetTarget === "string" && ["parent", "root", "none"].includes(insetTarget) ? insetTarget : "element"}
        className={join(variant === "floating" ? "mb-tab-bar-list mb-glass" : "mb-tab-bar-list", className as string | undefined)}
      >
        {variant === "floating" ? <span ref={indicatorRef} aria-hidden="true" className="mb-tab-bar-indicator" /> : null}
        <ul className="mb-tab-bar-items">{children}</ul>
      </nav>
    </StandaloneContext.Provider>
  )
}

function TabBarList(props: TabBarListProps) {
  const inTabBar = React.useContext(InTabBarContext)
  if (!inTabBar) return <StandaloneTabBarList {...props} />
  const {
    variant = "floating",
    value: _value,
    defaultValue: _defaultValue,
    onValueChange: _onValueChange,
    position: _position,
    insetTarget: _insetTarget,
    bottomAccessory: _bottomAccessory,
    className,
    children,
    ...rest
  } = props
  return (
    <TabsList
      data-variant={variant}
      className={cx(variant === "floating" ? "mb-tab-bar-list mb-glass" : "mb-tab-bar-list", className)}
      {...rest}
    >
      {variant === "floating" ? <TabsIndicator className="mb-tab-bar-indicator" /> : null}
      {children}
    </TabsList>
  )
}

function TabBarItemBadge({ badge }: { badge: TabBarBadge }) {
  if (!hasBadge(badge)) return null
  if (typeof badge === "number") {
    return <NotificationBadge aria-hidden="true" count={badge} className="mb-tab-bar-item-badge" />
  }
  if (badge === true) return <NotificationBadge aria-hidden="true" className="mb-tab-bar-item-badge" />
  return (
    <span aria-hidden="true" className="mb-notification-badge mb-tab-bar-item-badge" data-size="md">
      {badge}
    </span>
  )
}

type TabBarItemProps = Omit<React.ComponentProps<typeof TabsTab>, "children" | "value"> & {
  children?: React.ReactNode
  /** Pairs the item with its panel, or, in a standalone bar, with the bar's `value`. */
  value?: string
  /** The tab's symbol, drawn above its label. Decorative: the label names the tab. */
  icon?: React.ReactNode
  /** A count, a short string or `true` for a dot, in red over the icon's corner. Counts above 99 read "99+". */
  badge?: TabBarBadge
  /** What a screen reader says for the badge, after the name: "3 unread messages". Defaults to "3 new items". */
  badgeLabel?: string
  /** Standalone only: renders the item as a link. */
  href?: string
  /** Standalone only: marks the item as the current page whatever the bar's `value`. */
  current?: boolean
}

function ItemContent({
  icon,
  badge,
  hidden,
  children,
  inTab,
}: Pick<TabBarItemProps, "icon" | "badge" | "children"> & { hidden: string | undefined; inTab: boolean }) {
  return (
    <>
      {icon ? (
        inTab ? (
          <TabsTabIcon className="mb-tab-bar-item-icon">{icon}</TabsTabIcon>
        ) : (
          <span aria-hidden="true" className="mb-tab-bar-item-icon">
            {icon}
          </span>
        )
      ) : null}
      <span className="mb-tab-bar-item-label">{children}</span>
      <TabBarItemBadge badge={badge} />
      {hidden ? <span className="mb-visually-hidden">{hidden}</span> : null}
    </>
  )
}

function TabBarItem({ icon, badge, badgeLabel, href, current, className, children, ...props }: TabBarItemProps) {
  const standalone = React.useContext(StandaloneContext)
  const name = badgeName(children, badgeSpoken(badge, badgeLabel))
  const named = name.ariaLabel && !(props as { "aria-label"?: string })["aria-label"] ? { "aria-label": name.ariaLabel } : {}
  const content = (
    <ItemContent icon={icon} badge={badge} hidden={name.hidden} inTab={!standalone}>
      {children}
    </ItemContent>
  )

  if (!standalone) {
    return (
      <TabsTab className={cx("mb-tab-bar-item", className)} {...named} {...(props as React.ComponentProps<typeof TabsTab>)}>
        {content}
      </TabsTab>
    )
  }

  const { value, render, onClick, disabled, ...rest } = props as Omit<TabBarItemProps, "icon" | "badge"> & {
    onClick?: React.MouseEventHandler<HTMLElement>
  }
  const selected = current ?? (value !== undefined && value === standalone.value)
  const shared = {
    ...named,
    ...(rest as React.HTMLAttributes<HTMLElement>),
    "aria-current": selected ? ("page" as const) : undefined,
    "data-selected": selected ? "" : undefined,
    "data-current": selected ? "" : undefined,
    "data-value": value,
    className: join("mb-tab-bar-item", className as string | undefined),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event)
      if (!event.defaultPrevented && value !== undefined && !disabled) standalone.select(value)
    },
  }

  return (
    <li className="mb-tab-bar-list-item">
      <ButtonPrimitive
        {...shared}
        disabled={disabled}
        render={(render as ButtonRender) ?? (href !== undefined ? <a href={href} /> : undefined)}
      >
        {content}
      </ButtonPrimitive>
    </li>
  )
}

export { TabBar, TabBarItem, TabBarList, TabBarPanel }
export type { TabBarBadge, TabBarInsetTarget, TabBarItemProps, TabBarListProps, TabBarProps }
