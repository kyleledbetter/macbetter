"use client"

import * as React from "react"
import { listColors, lists as initialLists, reminders as initialReminders, TODAY, type Reminder, type ReminderList } from "./data"

/*
 * The reminders live outside React, so a reminder completed on the iPhone is done when you switch
 * to the Mac, and the gallery's thumbnails agree.
 */

type Sort = "manual" | "date" | "priority" | "title"

type State = {
  lists: ReminderList[]
  reminders: Reminder[]
  /** Reminders whose box was just checked: they stay in place for a moment before they leave. */
  completing: string[]
  sort: Sort
  showCompleted: boolean
}

let state: State = {
  lists: initialLists,
  reminders: initialReminders,
  completing: [],
  sort: "manual",
  showCompleted: false,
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

function useReminders() {
  return React.useSyncExternalStore(subscribe, () => state, () => state)
}

function update(id: string, change: Partial<Reminder>) {
  set((s) => ({ ...s, reminders: s.reminders.map((item) => (item.id === id ? { ...item, ...change } : item)) }))
}

const timers = new Map<string, number>()

/** Checks the box; the reminder leaves its list a moment later, as in the real app. Checking it again in time keeps it. */
function toggleComplete(id: string) {
  const item = state.reminders.find((entry) => entry.id === id)
  if (!item) return
  if (item.completed) {
    update(id, { completed: false })
    return
  }
  const pending = timers.get(id)
  if (pending) {
    window.clearTimeout(pending)
    timers.delete(id)
    set((s) => ({ ...s, completing: s.completing.filter((entry) => entry !== id) }))
    return
  }
  set((s) => ({ ...s, completing: [...s.completing, id] }))
  timers.set(
    id,
    window.setTimeout(() => {
      timers.delete(id)
      set((s) => ({
        ...s,
        completing: s.completing.filter((entry) => entry !== id),
        reminders: s.reminders.map((entry) =>
          entry.id === id || entry.parent === id ? { ...entry, completed: true } : entry
        ),
      }))
    }, 1200)
  )
}

const toggleFlag = (id: string) => {
  const item = state.reminders.find((entry) => entry.id === id)
  if (item) update(id, { flagged: !item.flagged })
}

function remove(id: string) {
  set((s) => ({ ...s, reminders: s.reminders.filter((entry) => entry.id !== id && entry.parent !== id) }))
}

let created = 0

/** Adds a reminder to a list, or to the list a smart list stands for, and returns its id. */
function add(title: string, list: string) {
  const id = `new-${++created}`
  const target = state.lists.some((entry) => entry.id === list) ? list : (state.lists[0]?.id ?? "reminders")
  const item: Reminder = {
    id,
    list: target,
    title,
    priority: 0,
    tags: [],
    completed: false,
    flagged: list === "flagged",
    date: list === "today" || list === "scheduled" ? TODAY : undefined,
  }
  set((s) => ({ ...s, reminders: [...s.reminders, item] }))
  return id
}

/** Clears the completed reminders of one list, or of every list. */
function clearCompleted(list?: string) {
  set((s) => ({ ...s, reminders: s.reminders.filter((entry) => !entry.completed || (list && entry.list !== list)) }))
}

/** Adds a list and returns its id. */
function addList() {
  const id = `list-${++created}`
  const color = listColors[state.lists.length % listColors.length]
  set((s) => ({ ...s, lists: [...s.lists, { id, name: "New List", color }] }))
  return id
}

const setSort = (sort: Sort) => set((s) => ({ ...s, sort }))
const setShowCompleted = (showCompleted: boolean) => set((s) => ({ ...s, showCompleted }))

export {
  add,
  addList,
  clearCompleted,
  remove,
  setShowCompleted,
  setSort,
  toggleComplete,
  toggleFlag,
  update,
  useReminders,
}
export type { Sort, State }
