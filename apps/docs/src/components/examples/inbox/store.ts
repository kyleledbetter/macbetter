"use client"

import type { FilterMenuValue } from "macbetter/filter-menu"
import * as React from "react"
import { incoming, items as initialItems, type Item, type Status } from "./data"

/*
 * The items and settings live outside React, so a row swiped on the iPhone has
 * moved when you switch to the Mac, and the gallery's thumbnails agree.
 */

type State = {
  items: Item[]
  refreshes: number
  filters: Record<string, FilterMenuValue>
  settings: Record<string, boolean | string>
}

let state: State = {
  items: initialItems,
  refreshes: 0,
  filters: {},
  settings: {
    autoAssign: true,
    showIgnored: false,
    notifications: true,
    mentions: true,
    assigned: true,
    digest: false,
    mentionsFrom: "everyone",
    mentionsSound: true,
  },
}

const listeners = new Set<() => void>()

function set(next: (current: State) => State) {
  state = next(state)
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function useInbox() {
  return React.useSyncExternalStore(subscribe, () => state, () => state)
}

function update(id: string, change: Partial<Item>) {
  set((s) => ({ ...s, items: s.items.map((item) => (item.id === id ? { ...item, ...change } : item)) }))
}

const setStatus = (id: string, status: Status) => update(id, { status })
const assign = (id: string, assignee: string | null) => update(id, { assignee })
const toggleLabel = (id: string, label: string) => {
  const item = state.items.find((entry) => entry.id === id)
  if (!item) return
  const labels = item.labels.includes(label) ? item.labels.filter((l) => l !== label) : [...item.labels, label]
  update(id, { labels })
}

/** A scripted fetch: the first pull brings in two new items, later ones find nothing new. */
function refresh() {
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      set((s) => {
        const batch = incoming[s.refreshes] ?? []
        return { ...s, refreshes: s.refreshes + 1, items: [...batch, ...s.items] }
      })
      resolve()
    }, 900)
  })
}

const setFilters = (list: string, value: FilterMenuValue) => set((s) => ({ ...s, filters: { ...s.filters, [list]: value } }))
const setSetting = (key: string, value: boolean | string) => set((s) => ({ ...s, settings: { ...s.settings, [key]: value } }))

export { assign, refresh, setFilters, setSetting, setStatus, toggleLabel, useInbox }
