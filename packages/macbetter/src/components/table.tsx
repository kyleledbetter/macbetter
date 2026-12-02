"use client"

import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createSelection,
  definePrimitive,
} from "@ui-sdk/core"
import { createParts, type PartProps } from "@ui-sdk/react/primitive"
import * as React from "react"
import { cx, join } from "../lib/cx"
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "./menu"

type TableSelectionMode = "none" | "single" | "multiple"
type TableSortDirection = "ascending" | "descending"
type TableSort = { column: string; direction: TableSortDirection }
type TableSelectionReason = "item-press" | "list-navigation"

type TableOptions = {
  selectionMode?: TableSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[], details: ChangeDetails<TableSelectionReason>) => void
  sort?: TableSort | null
  defaultSort?: TableSort | null
  onSortChange?: (sort: TableSort, details: ChangeDetails<"item-press">) => void
  onAction?: (value: string) => void
}

const table = definePrimitive({
  name: "table",
  options: {
    selectionMode: "string",
    value: "list",
    defaultValue: "list",
    onValueChange: "callback",
    sort: "value",
    defaultSort: "value",
    onSortChange: "callback",
    onAction: "callback",
  },
  controlled: ["value", "sort"],
  state: (options: TableOptions) => ({
    mode: options.selectionMode ?? "none",
    value: options.value ?? options.defaultValue ?? [],
    sort: options.sort ?? options.defaultSort ?? null,
    focused: null as string | null,
  }),
  sync: (options) => ({
    mode: options.selectionMode ?? "none",
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.sort === undefined ? {} : { sort: options.sort }),
  }),
  api: (context) => {
    const change = createChange(context)
    const roving = createRovingFocus(context, {
      slot: "row",
      key: "focused",
      preferred: (row) => context.store.get().value.includes(row.key),
    })
    const selection = createSelection(context, {
      key: "value",
      set: (value, details) => change("value", value, details),
      order: () => roving.items().map((row) => row.key),
      multiple: () => context.store.get().mode === "multiple",
    })

    return {
      roving,
      selection,
      press(key: string, event?: Event) {
        if (context.store.get().mode === "none") return
        const mouse = event as MouseEvent | undefined
        const details = { reason: "item-press" as const, event }
        if (mouse?.shiftKey) selection.extend(key, { ...details, from: context.store.get().focused })
        else if (mouse?.metaKey || mouse?.ctrlKey) selection.toggle(key, details)
        else selection.choose(key, details)
      },
      keydown(event: KeyboardEvent, el: HTMLElement, key: string) {
        const { mode } = context.store.get()
        if (mode === "multiple" && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
          event.preventDefault()
          // Command-A always selects everything on macOS; it never clears a full selection.
          const all = roving.items().map((row) => row.key)
          const { value } = context.store.get()
          if (!all.every((row) => value.includes(row))) change("value", all, { reason: "list-navigation", event })
          return
        }
        if (event.key === " " && mode !== "none") {
          event.preventDefault()
          selection.toggle(key, { reason: "item-press", event })
          return
        }
        if (event.key === "Enter") {
          context.options().onAction?.(key)
          return
        }
        if ((event.metaKey || event.ctrlKey) && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
          // Roving focus ignores modified arrows, so move focus here without touching the selection (APG multi-select).
          const rows = roving.items()
          const at = rows.findIndex((row) => row.key === key)
          const next = rows[at + (event.key === "ArrowDown" ? 1 : -1)]
          if (next) {
            event.preventDefault()
            next.el.focus()
          }
          return
        }
        const moved = roving.keydown(event, el)
        if (!moved || mode === "none" || moved.key === moved.from) return
        // macOS tables move the selection with the arrows; Command or Control moves focus alone.
        if (moved.shift) selection.extend(moved.key, { from: moved.from, reason: "list-navigation", event })
        else if (!(event.metaKey || event.ctrlKey)) selection.choose(moved.key, { reason: "list-navigation", event })
      },
      action(key: string) {
        context.options().onAction?.(key)
      },
      sortBy(column: string, event?: Event) {
        const current = context.store.get().sort
        const direction: TableSortDirection =
          current?.column === column && current.direction === "ascending" ? "descending" : "ascending"
        change("sort", { column, direction }, { reason: "item-press", event })
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: (state) => (state.mode === "none" ? undefined : "grid"),
      roles: ["grid"],
      keys: { none: "Each row handles its own keys." },
      attrs: (state) => ({
        "aria-multiselectable": state.mode === "multiple" ? "true" : undefined,
        "data-selection-mode": state.mode,
      }),
    }),
    row: slot<{ value: string }, { selected: boolean }>({
      props: { value: "string" },
      state: (state, part) => ({ selected: state.value.includes(part.key) }),
      attrs: (state, part) => ({
        tabindex: state.mode === "none" ? undefined : part.api.roving.tabIndex(state, part),
        "aria-selected": state.mode === "none" ? undefined : String(state.value.includes(part.key)),
        "data-selected": state.value.includes(part.key) ? "" : undefined,
      }),
      on: {
        keydown: (event, { el, api, key }) => {
          if (el) api.keydown(event as KeyboardEvent, el, key)
        },
        click: (event, { api, key }) => api.press(key, event),
        dblclick: (_event, { api, key }) => api.action(key),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    column: slot<{ value: string; sortable: boolean }>({
      props: { value: "string", sortable: "boolean" },
      attrs: (state, part) => {
        const sorted = part.props.sortable && state.sort?.column === part.key ? state.sort.direction : undefined
        return {
          "aria-sort": part.props.sortable ? (sorted ?? "none") : undefined,
          "data-sorted": sorted,
        }
      },
    }),
    sort: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }, event) => api.sortBy(key, event),
    }),
  }),
  agent: { actions: ["sortBy"] },
})

const parts = createParts(table, {
  root: "table",
  row: "tr",
  column: "th",
  sort: "button",
})

type TableCompact = "auto" | "stack" | "scroll"
type TableColumnPriority = "primary" | "secondary" | "detail" | "hidden"

// Written out, not inferred from the primitive: its inferred type uses ui-sdk types that have no public name,
// so it can't appear in a declaration file.
type TableProps = PartProps<"table"> & TableOptions & {
  /** Shades every other row, like Finder's list view. */
  alternating?: boolean
  /**
   * What the table does in a narrow container. `auto` stacks each row into a block below
   * 560 points of container width, `stack` always does, and `scroll` keeps the columns.
   */
  compact?: TableCompact
  /** The label of the sort menu that replaces the headers while rows are stacked. */
  sortLabel?: string
  /** The direction names in that menu, in your language. */
  sortDirectionLabels?: { ascending: string; descending: string }
}

type ColumnInfo = { value?: string; label: string; priority: TableColumnPriority }
type TableContextValue = { columns: ColumnInfo[]; grid: boolean }
const TableContext = React.createContext<TableContextValue>({ columns: [], grid: false })
const CellIndex = React.createContext(-1)

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}

function elementsOf(children: React.ReactNode): React.ReactElement[] {
  const out: React.ReactElement[] = []
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return
    if (child.type === React.Fragment) out.push(...elementsOf(child.props.children))
    else out.push(child)
  })
  return out
}

/** Reads the header's columns, so each cell can carry its column's name and priority. */
function columnsOf(children: React.ReactNode): ColumnInfo[] {
  const header = elementsOf(children).find((child) => child.type === TableHeader) as
    | React.ReactElement<{ children?: React.ReactNode }>
    | undefined
  if (!header) return []
  return elementsOf(header.props.children).map((column, index) => {
    const props = column.props as TableColumnProps
    return {
      value: props.value,
      label: props.label ?? textOf(props.children),
      priority: props.priority ?? (index === 0 ? "primary" : "detail"),
    }
  })
}

/**
 * The macOS table view. In a narrow container (an iPhone, or a slim pane) it
 * stacks each row into a block: the primary column as its title, the others
 * as label and value lines, with a Sort menu standing in for the headers.
 */
function Table({
  alternating,
  compact = "auto",
  sortLabel = "Sort by",
  sortDirectionLabels = { ascending: "Ascending", descending: "Descending" },
  sort,
  defaultSort,
  onSortChange,
  selectionMode,
  className,
  children,
  role,
  ...props
}: TableProps) {
  const columns = columnsOf(children as React.ReactNode)
  const grid = selectionMode !== undefined && selectionMode !== "none"
  const context = React.useMemo(() => ({ columns, grid }), [JSON.stringify(columns), grid])
  const ref = React.useRef<HTMLTableElement>(null)
  // The sort menu needs the current sort, so the wrapper follows it even when it's uncontrolled.
  const [ownSort, setOwnSort] = React.useState<TableSort | null>(defaultSort ?? null)
  const current = sort !== undefined ? sort : ownSort
  const sortable = columns.filter((column) => column.value)

  const table = (
    <TableContext.Provider value={context}>
      <parts.Root
        ref={ref}
        role={role ?? (grid ? undefined : "table")}
        selectionMode={selectionMode}
        sort={current}
        onSortChange={(next, details) => {
          onSortChange?.(next, details)
          if (sort === undefined) setOwnSort(next)
        }}
        data-alternating={alternating ? "" : undefined}
        data-compact={compact}
        className={cx("mb-table", className)}
        {...props}
      >
        {children}
      </parts.Root>
    </TableContext.Provider>
  )
  if (compact === "scroll") return table

  // Choosing in the menu presses the hidden header's sort button, so the change goes through the table's own sort.
  const press = (column: string) =>
    [...(ref.current?.querySelectorAll<HTMLButtonElement>(".mb-table-sort") ?? [])]
      .find((button) => button.dataset.column === column)
      ?.click()

  return (
    <div className="mb-table-container" data-compact={compact}>
      {sortable.length > 0 ? (
        <div className="mb-table-compact-bar">
          <Menu>
            <MenuTrigger variant="plain" size="sm" className="mb-table-sort-menu">
              {current ? `${sortLabel} ${columns.find((column) => column.value === current.column)?.label ?? ""}` : sortLabel}
            </MenuTrigger>
            <MenuContent align="end">
              <MenuRadioGroup
                aria-label={sortLabel}
                value={current?.column ?? ""}
                onValueChange={(column) => {
                  if (column !== current?.column) press(column)
                }}
              >
                {sortable.map((column) => (
                  <MenuRadioItem key={column.value} value={column.value!} closeOnSelect>
                    {column.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
              {current ? (
                <>
                  <MenuSeparator />
                  <MenuRadioGroup
                    value={current.direction}
                    onValueChange={(direction) => {
                      if (direction !== current.direction) press(current.column)
                    }}
                  >
                    <MenuRadioItem value="ascending" closeOnSelect>
                      {sortDirectionLabels.ascending}
                    </MenuRadioItem>
                    <MenuRadioItem value="descending" closeOnSelect>
                      {sortDirectionLabels.descending}
                    </MenuRadioItem>
                  </MenuRadioGroup>
                </>
              ) : null}
            </MenuContent>
          </Menu>
        </div>
      ) : null}
      {table}
    </div>
  )
}

function TableHeader({ className, children, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead role="rowgroup" className={join("mb-table-header", className)} {...props}>
      <tr role="row" className="mb-table-header-row">
        {children}
      </tr>
    </thead>
  )
}

type TableColumnProps = Omit<PartProps<"th">, "align" | "children"> & {
  children?: React.ReactNode
  /** Identifies the column in the table's `sort`. Set it to make the column sortable. */
  value?: string
  align?: "start" | "center" | "end"
  /**
   * How the column shows when rows stack in compact width: `primary` is the row's title (the first
   * column by default), `secondary` a line under it, `detail` a label and value line, and `hidden` is left out.
   */
  priority?: TableColumnPriority
  /** The name each cell shows beside its value when rows stack. Defaults to the header's text. */
  label?: string
}

function TableColumn({ value, align = "start", priority: _priority, label: _label, className, children, ...props }: TableColumnProps) {
  const sortable = value !== undefined
  return (
    <parts.Column
      value={value ?? ""}
      sortable={sortable}
      scope="col"
      role="columnheader"
      data-align={align}
      className={cx("mb-table-column", className)}
      {...props}
    >
      {sortable ? (
        <parts.Sort value={value} data-column={value} className="mb-table-sort">
          <span className="mb-table-sort-label">{children}</span>
          <svg className="mb-table-sort-indicator" viewBox="0 0 10 6" aria-hidden="true">
            <path d="M1 1.25 5 4.75l4-3.5" />
          </svg>
        </parts.Sort>
      ) : (
        children
      )}
    </parts.Column>
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody role="rowgroup" className={join("mb-table-body", className)} {...props} />
}

type TableRowProps = PartProps<"tr", { selected: boolean }> & {
  /** Identifies the row in the table's `value`. */
  value: string
}

/** Tells each cell its column, so it can carry the column's name and priority. */
function indexCells(children: React.ReactNode) {
  let index = 0
  return React.Children.map(children, (child) =>
    React.isValidElement(child) ? <CellIndex.Provider value={index++}>{child}</CellIndex.Provider> : child
  )
}

function TableRow({ className, children, ...props }: TableRowProps) {
  // Explicit roles keep the table a table to assistive technology once stacked rows change its display.
  return (
    <parts.Row role="row" className={cx("mb-table-row", className)} {...props}>
      {typeof children === "function" ? (state: { selected: boolean }) => indexCells(children(state)) : indexCells(children)}
    </parts.Row>
  )
}

type TableCellProps = Omit<React.ComponentProps<"td">, "align"> & {
  align?: "start" | "center" | "end"
  /** Secondary text, like a file's size or kind. */
  secondary?: boolean
}

function TableCell({ align = "start", secondary, className, ...props }: TableCellProps) {
  const { columns, grid } = React.useContext(TableContext)
  const index = React.useContext(CellIndex)
  const column = columns[index]
  return (
    <td
      role={grid ? "gridcell" : "cell"}
      data-align={align}
      data-secondary={secondary ? "" : undefined}
      data-label={column?.label || undefined}
      data-priority={column?.priority ?? (index === 0 ? "primary" : "detail")}
      className={join("mb-table-cell", className)}
      {...props}
    />
  )
}

export { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow }
export type {
  TableCellProps,
  TableColumnPriority,
  TableColumnProps,
  TableCompact,
  TableOptions,
  TableProps,
  TableRowProps,
  TableSelectionMode,
  TableSort,
  TableSortDirection,
}
