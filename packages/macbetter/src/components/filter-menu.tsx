"use client"

import { MenuTrigger as MenuTriggerPrimitive } from "@ui-sdk/react/menu"
import { Toggle } from "@ui-sdk/react/toggle"
import { ToolbarButton as ToolbarButtonPrimitive, Toolbar as ToolbarPrimitive } from "@ui-sdk/react/toolbar"
import * as React from "react"
import { join } from "../lib/cx"
import { textOf } from "../lib/label-visibility"
import { ChevronGlyph } from "../lib/menu-glyphs"
import type { ButtonSize, ButtonVariant } from "./button"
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
  MenuTrigger,
} from "./menu"
import { useInToolbar } from "../lib/toolbar-overflow"
import type { ToolbarOverflow } from "../lib/toolbar-overflow"
import { ToolbarMenu } from "./toolbar"

type FilterMenuOptionData = {
  value: string
  label: string
  icon?: React.ReactNode
  /** How the option reads in the summary, like "From Jonah" for the option "Jonah". */
  summary?: string
}

type FilterMenuGroupData = {
  /** The key of this group in the value. */
  name: string
  title: string
  /** `single` is a radio group; `multiple` is a run of checkboxes. */
  selection?: "single" | "multiple"
  options: FilterMenuOptionData[]
  /** The unfiltered choice, which Clear Filters goes back to: a value for `single`, a list for `multiple`. */
  defaultValue?: string | readonly string[] | null
}

/** Each group's selection: a value (or null) for a single-choice group, a list for a multiple-choice one. */
type FilterMenuValue = Record<string, string | readonly string[] | null>

type FilterMenuValueChangeDetails = {
  /** The group that changed, or null when Clear Filters reset them all. */
  group: string | null
}

/* ── Value helpers ─────────────────────────────────────────────── */

function defaultOf(group: FilterMenuGroupData): string | readonly string[] | null {
  if (group.selection === "multiple") {
    return Array.isArray(group.defaultValue) ? group.defaultValue : group.defaultValue ? [group.defaultValue as string] : []
  }
  return typeof group.defaultValue === "string" ? group.defaultValue : null
}

function listOf(value: string | readonly string[] | null | undefined): readonly string[] {
  if (value == null) return []
  return typeof value === "string" ? [value] : value
}

function defaultsOf(groups: readonly FilterMenuGroupData[]): FilterMenuValue {
  return Object.fromEntries(groups.map((group) => [group.name, defaultOf(group)]))
}

/** The choices that differ from a group's default: what it filters by. */
function activeIn(group: FilterMenuGroupData, value: FilterMenuValue): FilterMenuOptionData[] {
  const current = value[group.name] === undefined ? defaultOf(group) : value[group.name]
  const base = listOf(defaultOf(group))
  const chosen = listOf(current)
  if (group.selection === "multiple") {
    return group.options.filter((option) => chosen.includes(option.value) !== base.includes(option.value) && chosen.includes(option.value))
  }
  if (chosen[0] === base[0]) return []
  return group.options.filter((option) => option.value === chosen[0])
}

/** How many filters are on: one per single-choice group off its default, one per extra checked option. */
function countActiveFilters(groups: readonly FilterMenuGroupData[], value: FilterMenuValue): number {
  return groups.reduce((count, group) => count + activeIn(group, value).length, 0)
}

type SummarizeOptions = {
  /** Leads the summary. */
  prefix?: string
  /** Joins the filters. */
  separator?: string
}

/**
 * One line that says what's filtered, like "Filtered by: Unread, From Jonah", for under a search
 * field. Empty when nothing is.
 */
function summarizeFilters(
  groups: readonly FilterMenuGroupData[],
  value: FilterMenuValue,
  { prefix = "Filtered by:", separator = ", " }: SummarizeOptions = {}
): string {
  const parts = groups.flatMap((group) => activeIn(group, value).map((option) => option.summary ?? option.label))
  return parts.length ? `${prefix ? `${prefix} ` : ""}${parts.join(separator)}` : ""
}

/* ── Composable parts: read by FilterMenu, never rendered alone ── */

type FilterMenuGroupProps = Omit<FilterMenuGroupData, "options"> & { children?: React.ReactNode }

/** A group of filters inside FilterMenu: a title and its options. */
function FilterMenuGroup(_: FilterMenuGroupProps): React.ReactNode {
  return null
}

type FilterMenuOptionProps = Omit<FilterMenuOptionData, "label"> & {
  /** The option's label. */
  children?: React.ReactNode
}

/** One choice in a FilterMenuGroup. */
function FilterMenuOption(_: FilterMenuOptionProps): React.ReactNode {
  return null
}

type FilterMenuClearProps = { children?: React.ReactNode }

/** Renames the Clear Filters item, which the menu adds while any filter is on. */
function FilterMenuClear(_: FilterMenuClearProps): React.ReactNode {
  return null
}

function readChildren(children: React.ReactNode) {
  const groups: FilterMenuGroupData[] = []
  let clear: React.ReactNode
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement(child)) continue
    if (child.type === FilterMenuClear) clear = (child.props as FilterMenuClearProps).children
    if (child.type !== FilterMenuGroup) continue
    const { children: options, ...group } = child.props as FilterMenuGroupProps
    groups.push({
      ...group,
      options: React.Children.toArray(options)
        .filter((option): option is React.ReactElement<FilterMenuOptionProps> => React.isValidElement(option) && option.type === FilterMenuOption)
        .map(({ props: { children: label, ...option } }) => ({ ...option, label: textOf(label) })),
    })
  }
  return { groups, clear }
}

/* ── FilterMenu ────────────────────────────────────────────────── */

function FilterGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mb-filter-menu-glyph">
      <path d="M2.25 4.25h11.5M4.25 8h7.5M6.25 11.75h3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

type MenuContentProps = React.ComponentProps<typeof MenuContent>

type FilterMenuProps = {
  /** The filters as data. Without it, FilterMenu reads FilterMenuGroup and FilterMenuOption children. */
  groups?: readonly FilterMenuGroupData[]
  value?: FilterMenuValue
  defaultValue?: FilterMenuValue
  onValueChange?: (value: FilterMenuValue, details: FilterMenuValueChangeDetails) => void
  /** Names the button. */
  label?: string
  /** Names the button while filters are on. */
  activeLabel?: (count: number) => string
  clearLabel?: string
  /** `menu` is one filter button; `chips` is a row of capsule menus; `auto` shows chips in regular width and the button in compact width. */
  presentation?: "auto" | "menu" | "chips"
  /** The button's look while no filter is on. */
  variant?: ButtonVariant
  size?: ButtonSize
  /** Which side of the button the menu opens on. It flips when there isn't room. */
  side?: MenuContentProps["side"]
  /**
   * How the menu lines up with its button. By default it opens toward the middle of the screen it's
   * on: from the button's leading edge in the leading half, from its trailing edge in the trailing half.
   */
  align?: MenuContentProps["align"]
  /** Gap between the button and the menu, in pixels. */
  sideOffset?: number
  /** Shift along the button, in pixels. */
  alignOffset?: number
  /** Space the menu keeps from the edges of the viewport, in pixels. */
  collisionPadding?: number
  /** In a Toolbar: where the button goes when the toolbar runs out of room. */
  overflow?: ToolbarOverflow
  priority?: number
  className?: string
  children?: React.ReactNode
}

function FilterMenu({
  groups: groupsProp,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = "Filter",
  activeLabel = (count) => `${label}, ${count} active`,
  clearLabel: clearProp,
  presentation = "menu",
  variant = "plain",
  size = "md",
  side,
  align: alignProp,
  sideOffset,
  alignOffset,
  collisionPadding,
  overflow,
  priority,
  className,
  children,
}: FilterMenuProps) {
  const parsed = groupsProp ? null : readChildren(children)
  const groups = groupsProp ?? parsed?.groups ?? []
  const clearLabel = clearProp ?? parsed?.clear ?? "Clear Filters"
  const [own, setOwn] = React.useState<FilterMenuValue>(() => ({ ...defaultsOf(groups), ...defaultValue }))
  const value = valueProp ?? own
  const count = countActiveFilters(groups, value)
  const active = count > 0
  const name = active ? activeLabel(count) : label
  const inToolbar = useInToolbar()
  const triggers = React.useRef(new Map<string, HTMLElement>())
  const [aligns, setAligns] = React.useState<Record<string, "start" | "end">>({})
  const trigger = (key: string) => (node: HTMLElement | null) => {
    if (node) triggers.current.set(key, node)
    else triggers.current.delete(key)
  }
  // Read where the button is as the menu opens, before it's positioned.
  const onOpenChange = (key: string) => (open: boolean) => {
    if (!open || alignProp) return
    const el = triggers.current.get(key)
    if (!el) return
    const next = towardMiddle(el)
    setAligns((current) => (current[key] === next ? current : { ...current, [key]: next }))
  }
  const placement = (key: string) => ({
    side,
    align: alignProp ?? aligns[key] ?? "start",
    sideOffset,
    alignOffset,
    collisionPadding,
  })

  const change = (next: FilterMenuValue, group: string | null) => {
    if (valueProp === undefined) setOwn(next)
    onValueChange?.(next, { group })
  }
  const setGroup = (group: string, next: string | readonly string[] | null) => change({ ...value, [group]: next }, group)
  const clear = () => change(defaultsOf(groups), null)

  const itemsFor = (group: FilterMenuGroupData) => {
    const current = value[group.name] === undefined ? defaultOf(group) : value[group.name]
    const row = (option: FilterMenuOptionData) => (
      <>
        {option.icon ? <MenuItemIcon>{option.icon}</MenuItemIcon> : null}
        {option.label}
      </>
    )
    if (group.selection === "multiple") {
      const chosen = listOf(current)
      return (
        <MenuGroup>
          <MenuGroupLabel>{group.title}</MenuGroupLabel>
          {group.options.map((option) => (
            <MenuCheckboxItem
              key={option.value}
              value={option.value}
              label={option.label}
              checked={chosen.includes(option.value)}
              onCheckedChange={(checked) =>
                setGroup(group.name, checked ? [...chosen, option.value] : chosen.filter((v) => v !== option.value))
              }
            >
              {row(option)}
            </MenuCheckboxItem>
          ))}
        </MenuGroup>
      )
    }
    return (
      <MenuRadioGroup name={group.name} value={listOf(current)[0] ?? null} onValueChange={(next) => setGroup(group.name, next)}>
        <MenuGroupLabel>{group.title}</MenuGroupLabel>
        {group.options.map((option) => (
          <MenuRadioItem key={option.value} value={option.value} label={option.label}>
            {row(option)}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    )
  }

  const clearItem = active ? (
    <>
      <MenuSeparator />
      <MenuItem value="clear-filters" onSelect={clear}>
        {clearLabel}
      </MenuItem>
    </>
  ) : null

  const items = (
    <>
      {groups.map((group, i) => (
        <React.Fragment key={group.name}>
          {i > 0 ? <MenuSeparator /> : null}
          {itemsFor(group)}
        </React.Fragment>
      ))}
      {clearItem}
    </>
  )

  const badge = active ? (
    <span className="mb-filter-menu-count" aria-hidden="true">
      {count}
    </span>
  ) : null

  if (inToolbar) {
    return (
      <ToolbarMenu
        label={name}
        icon={<FilterGlyph />}
        indicator={false}
        labelVisibility="never"
        overflow={overflow}
        priority={priority}
        className={join("mb-filter-menu-button", className)}
        data-active={active ? "" : undefined}
      >
        {items}
      </ToolbarMenu>
    )
  }

  const button = (
    <Menu onOpenChange={onOpenChange("button")}>
      <MenuTrigger
        ref={trigger("button")}
        variant={active ? "tinted" : variant}
        tone={active ? "accent" : "neutral"}
        size={size}
        indicator={false}
        aria-label={name}
        data-active={active ? "" : undefined}
        data-icon-only=""
        className={join("mb-filter-menu-button", presentation === "menu" ? className : undefined)}
      >
        <FilterGlyph />
        {badge}
      </MenuTrigger>
      <MenuContent {...placement("button")}>{items}</MenuContent>
    </Menu>
  )
  if (presentation === "menu") return button

  const chips = (
    <ToolbarPrimitive aria-label={name} className={join("mb-filter-menu-chips", presentation === "chips" ? className : undefined)}>
      {groups.map((group) => {
        const on = activeIn(group, value)
        // A lone checkbox, like Unread, is a toggle chip rather than a menu of one.
        if (group.selection === "multiple" && group.options.length === 1) {
          const option = group.options[0]
          const chosen = listOf(value[group.name] ?? defaultOf(group))
          return (
            <Toggle
              key={group.name}
              pressed={chosen.includes(option.value)}
              onPressedChange={(pressed) =>
                setGroup(group.name, pressed ? [...chosen, option.value] : chosen.filter((v) => v !== option.value))
              }
              data-variant={on.length ? "tinted" : "bezeled"}
              data-tone={on.length ? "accent" : "neutral"}
              data-size="sm"
              data-shape="capsule"
              className="mb-button mb-filter-menu-chip"
            >
              {option.icon}
              {option.label}
            </Toggle>
          )
        }
        const text = on.length === 0 ? group.title : on.length === 1 ? on[0].label : `${group.title} (${on.length})`
        return (
          <Menu key={group.name} onOpenChange={onOpenChange(group.name)}>
            <ToolbarButtonPrimitive
              ref={trigger(group.name)}
              render={<MenuTriggerPrimitive />}
              aria-label={on.length ? `${group.title}: ${on.map((option) => option.label).join(", ")}` : undefined}
              data-variant={on.length ? "tinted" : "bezeled"}
              data-tone={on.length ? "accent" : "neutral"}
              data-size="sm"
              data-shape="capsule"
              className="mb-button mb-menu-trigger mb-filter-menu-chip"
            >
              {text}
              <span className="mb-menu-trigger-indicator" aria-hidden="true">
                <ChevronGlyph direction="down" />
              </span>
            </ToolbarButtonPrimitive>
            <MenuContent {...placement(group.name)}>
              {itemsFor(group)}
              {active ? (
                <>
                  <MenuSeparator />
                  <MenuItem value="clear-filters" onSelect={clear}>
                    {clearLabel}
                  </MenuItem>
                </>
              ) : null}
            </MenuContent>
          </Menu>
        )
      })}
      {active ? (
        <ToolbarButtonPrimitive
          onClick={clear}
          data-variant="plain"
          data-tone="accent"
          data-size="sm"
          data-shape="capsule"
          className="mb-button mb-filter-menu-chip"
        >
          {typeof clearLabel === "string" ? clearLabel : "Clear"}
        </ToolbarButtonPrimitive>
      ) : null}
    </ToolbarPrimitive>
  )
  if (presentation === "chips") return chips

  return (
    <div className={join("mb-filter-menu", className)} data-presentation="auto">
      {chips}
      {button}
    </div>
  )
}

/**
 * `end` when the button sits in the trailing half of the screen it's on (a device frame's screen, or
 * the viewport), so the menu opens toward the middle rather than off the edge.
 */
function towardMiddle(el: HTMLElement): "start" | "end" {
  const screen = el.closest(".mb-device-frame-screen")
  const bounds = screen ? screen.getBoundingClientRect() : { left: 0, width: el.ownerDocument.documentElement.clientWidth }
  if (!bounds.width) return "start"
  const box = el.getBoundingClientRect()
  const middle = (box.left + box.width / 2 - bounds.left) / bounds.width
  const rtl = getComputedStyle(el).direction === "rtl"
  return (rtl ? middle < 0.5 : middle > 0.5) ? "end" : "start"
}

type FilterMenuSummaryProps = Omit<React.ComponentProps<"p">, "children"> &
  SummarizeOptions & {
    groups: readonly FilterMenuGroupData[]
    value: FilterMenuValue
  }

/** The one-line summary of what's filtered. Renders nothing while no filter is on. */
function FilterMenuSummary({ groups, value, prefix, separator, className, ...props }: FilterMenuSummaryProps) {
  const text = summarizeFilters(groups, value, { prefix, separator })
  if (!text) return null
  return (
    <p className={join("mb-filter-menu-summary", className)} {...props}>
      {text}
    </p>
  )
}

export { countActiveFilters, FilterMenu, FilterMenuClear, FilterMenuGroup, FilterMenuOption, FilterMenuSummary, summarizeFilters }
export type {
  FilterMenuClearProps,
  FilterMenuGroupData,
  FilterMenuGroupProps,
  FilterMenuOptionData,
  FilterMenuOptionProps,
  FilterMenuProps,
  FilterMenuSummaryProps,
  FilterMenuValue,
  FilterMenuValueChangeDetails,
  SummarizeOptions,
}
