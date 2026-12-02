"use client"

import type { MenuActionDetails } from "@ui-sdk/react/menu"
import * as React from "react"
import type { LabelVisibility } from "./label-visibility"

/* ── Overflow bookkeeping ─────────────────────────────────────── */

/** Where an item goes when the toolbar runs out of room: `never` stays, `auto` moves to More, `always` lives there. */
type ToolbarOverflow = "never" | "auto" | "always"

type Unit = {
  overflow: ToolbarOverflow
  priority: number
  menu: React.ReactNode
  onAction?: (value: string, details: MenuActionDetails) => void
}

type Layout = { hidden: ReadonlySet<string>; collapsed: boolean; order: readonly string[] }

function createToolbarStore() {
  const units = new Map<string, Unit>()
  const listeners = new Set<() => void>()
  let layout: Layout = { hidden: new Set(), collapsed: false, order: [] }
  let version = 0
  const emit = () => {
    version += 1
    for (const listener of listeners) listener()
  }
  return {
    units,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    layout: () => layout,
    version: () => version,
    set(id: string, unit: Unit) {
      units.set(id, unit)
      emit()
    },
    remove(id: string) {
      units.delete(id)
      emit()
    },
    apply(next: Layout) {
      const same =
        next.collapsed === layout.collapsed &&
        next.hidden.size === layout.hidden.size &&
        [...next.hidden].every((id) => layout.hidden.has(id)) &&
        next.order.join() === layout.order.join()
      if (same) return false
      layout = next
      emit()
      return true
    },
  }
}

type Store = ReturnType<typeof createToolbarStore>

type CollectedItem = {
  el: HTMLElement | null
  menu?: React.ReactNode
  value?: string
  label?: string
  icon?: React.ReactNode
  disabled?: boolean
}

/** Gathers the menu rows of the items inside a group, so the group can move to More as one. */
function createCollector() {
  const items = new Map<string, CollectedItem>()
  const listeners = new Set<() => void>()
  let version = 0
  let sorted: CollectedItem[] = []
  const emit = () => {
    version += 1
    sorted = [...items.values()].sort((a, b) =>
      a.el && b.el && a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1
    )
    for (const listener of listeners) listener()
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    version: () => version,
    list: () => sorted,
    set(id: string, item: CollectedItem) {
      items.set(id, item)
      emit()
    },
    remove(id: string) {
      items.delete(id)
      emit()
    },
  }
}

type Collector = ReturnType<typeof createCollector>

type ToolbarContextValue = { store: Store; labelVisibility: LabelVisibility }
const ToolbarContext = React.createContext<ToolbarContextValue | null>(null)

/** Where an item registers its menu row: as a unit of the toolbar, inside a group, or nowhere. */
type Parent = { kind: "toolbar" } | { kind: "group"; collector: Collector } | { kind: "toggles"; collector: Collector } | { kind: "none" }
const ParentContext = React.createContext<Parent>({ kind: "none" })
const toolbarParent: Parent = { kind: "toolbar" }
const noParent: Parent = { kind: "none" }


/** Whether a component renders inside a macbetter Toolbar, where its trigger joins the toolbar. */
function useInToolbar() {
  return React.useContext(ToolbarContext) !== null
}

export { createCollector, createToolbarStore, noParent, ParentContext, ToolbarContext, toolbarParent, useInToolbar }
export type { CollectedItem, Collector, Layout, Parent, Store, ToolbarOverflow, Unit }
