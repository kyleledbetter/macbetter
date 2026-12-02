import { CalendarDaysIcon, CalendarIcon, CheckIcon, FlagIcon, InboxIcon } from "lucide-react"
import type * as React from "react"
import { TODAY, type ListColor, type Reminder, type ReminderList } from "./data"
import type { State } from "./store"

/* What each screen shows, worked out from the reminders. No React here. */

type SmartListId = "today" | "scheduled" | "all" | "flagged" | "completed"
type TileColor = ListColor | "gray" | "ink"

const smartLists: { id: SmartListId; name: string; color: TileColor; icon: React.ComponentType<React.SVGProps<SVGSVGElement>> }[] = [
  { id: "today", name: "Today", color: "blue", icon: CalendarIcon },
  { id: "scheduled", name: "Scheduled", color: "red", icon: CalendarDaysIcon },
  { id: "all", name: "All", color: "ink", icon: InboxIcon },
  { id: "flagged", name: "Flagged", color: "orange", icon: FlagIcon },
  { id: "completed", name: "Completed", color: "gray", icon: CheckIcon },
]

const isSmart = (id: string | null): id is SmartListId => smartLists.some((entry) => entry.id === id)

/** Still on its list: not completed, or checked a moment ago and about to leave. */
const open = (item: Reminder) => !item.completed

function inSmartList(item: Reminder, id: SmartListId) {
  if (id === "completed") return item.completed
  if (!open(item)) return false
  if (id === "today") return item.date !== undefined && item.date <= TODAY
  if (id === "scheduled") return item.date !== undefined
  if (id === "flagged") return item.flagged
  return true
}

function count(state: State, id: string) {
  if (isSmart(id)) return state.reminders.filter((item) => inSmartList(item, id)).length
  return state.reminders.filter((item) => item.list === id && open(item)).length
}

/* ── Dates ──────────────────────────────────────────────────────── */

const day = (iso: string) => new Date(`${iso}T00:00:00Z`)
const daysFromToday = (iso: string) => Math.round((day(iso).getTime() - day(TODAY).getTime()) / 86_400_000)
const format = (iso: string, options: Intl.DateTimeFormatOptions) => day(iso).toLocaleDateString("en-US", { timeZone: "UTC", ...options })

function dayLabel(iso: string) {
  const offset = daysFromToday(iso)
  if (offset === 0) return "Today"
  if (offset === 1) return "Tomorrow"
  if (offset === -1) return "Yesterday"
  if (offset > 1 && offset < 7) return format(iso, { weekday: "long" })
  return format(iso, { weekday: "short", month: "short", day: "numeric" })
}

function timeLabel(time: string) {
  const [h, m] = time.split(":").map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}

/** "Today, 5:30 PM", or the time alone where the section already says the day. */
function dueLabel(item: Reminder, omitDay = false) {
  if (!item.date) return null
  const time = item.time ? timeLabel(item.time) : null
  if (omitDay) return time
  return [dayLabel(item.date), time].filter(Boolean).join(", ")
}

const overdue = (item: Reminder) => open(item) && item.date !== undefined && item.date < TODAY

/* ── Sections ───────────────────────────────────────────────────── */

type Section = {
  id: string
  title?: string
  /** A list whose color the header takes, in All and in search results. */
  list?: ReminderList
  /** The section's day, so its rows can leave the day out of their date. */
  sameDay?: boolean
  items: Reminder[]
}

const priorityOrder = (a: Reminder, b: Reminder) => b.priority - a.priority
const dateOrder = (a: Reminder, b: Reminder) =>
  `${a.date ?? "9999"}${a.time ?? "99"}`.localeCompare(`${b.date ?? "9999"}${b.time ?? "99"}`)

function sorted(items: Reminder[], sort: State["sort"]) {
  if (sort === "manual") return items
  const copy = [...items]
  if (sort === "date") return copy.sort(dateOrder)
  if (sort === "priority") return copy.sort(priorityOrder)
  return copy.sort((a, b) => a.title.localeCompare(b.title))
}

/** Puts each subtask right after its parent, so the list reads as an outline. */
function outline(items: Reminder[]) {
  const ids = new Set(items.map((item) => item.id))
  const top = items.filter((item) => !item.parent || !ids.has(item.parent))
  return top.flatMap((item) => [item, ...items.filter((child) => child.parent === item.id)])
}

function byList(state: State, items: Reminder[]): Section[] {
  return state.lists
    .map((list) => ({ id: list.id, title: list.name, list, items: outline(items.filter((item) => item.list === list.id)) }))
    .filter((section) => section.items.length)
}

function todaySections(items: Reminder[]): Section[] {
  const hour = (item: Reminder) => (item.time ? Number(item.time.slice(0, 2)) : 0)
  const today = items.filter((item) => item.date === TODAY).sort(dateOrder)
  const late = items.filter(overdue).sort(dateOrder)
  // Morning, Afternoon and Tonight show even when empty, as places to add to.
  return [
    ...(late.length ? [{ id: "overdue", title: "Overdue", items: late }] : []),
    { id: "morning", title: "Morning", sameDay: true, items: today.filter((item) => hour(item) < 12) },
    { id: "afternoon", title: "Afternoon", sameDay: true, items: today.filter((item) => hour(item) >= 12 && hour(item) < 17) },
    { id: "tonight", title: "Tonight", sameDay: true, items: today.filter((item) => hour(item) >= 17) },
  ]
}

function scheduledSections(items: Reminder[]): Section[] {
  const late = items.filter(overdue).sort(dateOrder)
  const days = [...new Set(items.filter((item) => !overdue(item)).map((item) => item.date as string))].sort()
  return [
    ...(late.length ? [{ id: "overdue", title: "Overdue", items: late }] : []),
    ...days.map((date) => ({
      id: date,
      title: daysFromToday(date) < 2 ? dayLabel(date) : format(date, { weekday: "long", month: "long", day: "numeric" }),
      sameDay: true,
      items: items.filter((item) => item.date === date).sort(dateOrder),
    })),
  ]
}

/** The sections a list or smart list shows. A plain list has one untitled section. */
function sectionsFor(state: State, id: string): Section[] {
  if (isSmart(id)) {
    const items = state.reminders.filter((item) => inSmartList(item, id))
    if (id === "today") return todaySections(items)
    if (id === "scheduled") return scheduledSections(items)
    return byList(state, sorted(items, state.sort))
  }
  const items = state.reminders.filter((item) => item.list === id && (open(item) || state.showCompleted))
  return [{ id, items: outline(sorted(items, state.sort)) }]
}

function search(state: State, query: string): Section[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = state.reminders.filter((item) => {
    const text = `${item.title} ${item.notes ?? ""} ${item.tags.map((tag) => `#${tag}`).join(" ")}`.toLowerCase()
    return (state.showCompleted || open(item)) && words.every((word) => text.includes(word))
  })
  return byList(state, found)
}

/** A list's name and color, or a smart list's. */
function describe(state: State, id: string | null): { name: string; color: TileColor } | null {
  if (!id) return null
  const smart = smartLists.find((entry) => entry.id === id)
  if (smart) return smart
  return state.lists.find((entry) => entry.id === id) ?? null
}

export { count, dayLabel, describe, dueLabel, isSmart, overdue, search, sectionsFor, smartLists, timeLabel }
export type { Section, SmartListId, TileColor }
