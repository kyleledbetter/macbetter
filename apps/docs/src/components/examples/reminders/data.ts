/*
 * Reminders: a household's and a small team's to-dos. Everything here is invented.
 * Dates are ISO days around a fixed "today", so the example reads the same on every visit.
 */

import type { SystemColor } from "macbetter"

type ListColor = Extract<SystemColor, "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "indigo" | "purple" | "pink" | "brown">

type ReminderList = { id: string; name: string; color: ListColor }

type Priority = 0 | 1 | 2 | 3

type Reminder = {
  id: string
  list: string
  title: string
  notes?: string
  /** An ISO day, like "2026-12-01". */
  date?: string
  /** A 24-hour time, like "09:30". Only with a date. */
  time?: string
  repeat?: Repeat
  priority: Priority
  flagged: boolean
  tags: string[]
  /** The reminder this one is a subtask of. */
  parent?: string
  completed: boolean
}

type Repeat = "daily" | "weekdays" | "weekly" | "monthly" | "yearly"

const TODAY = "2026-12-01"

const repeats: { value: Repeat | "never"; label: string }[] = [
  { value: "never", label: "Never" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
]

const priorities: { value: string; label: string }[] = [
  { value: "0", label: "None" },
  { value: "1", label: "Low" },
  { value: "2", label: "Medium" },
  { value: "3", label: "High" },
]

const listColors: ListColor[] = ["blue", "orange", "purple", "green", "teal", "red", "pink", "indigo", "brown"]

const lists: ReminderList[] = [
  { id: "reminders", name: "Reminders", color: "blue" },
  { id: "groceries", name: "Groceries", color: "orange" },
  { id: "work", name: "Work", color: "purple" },
  { id: "home", name: "Home", color: "green" },
  { id: "lisbon", name: "Trip to Lisbon", color: "teal" },
]

const r = (reminder: Partial<Reminder> & Pick<Reminder, "id" | "list" | "title">): Reminder => ({
  priority: 0,
  flagged: false,
  tags: [],
  completed: false,
  ...reminder,
})

const reminders: Reminder[] = [
  r({ id: "dentist", list: "reminders", title: "Call the dentist about the crown", notes: "Ask whether the Thursday slot is still open", date: "2026-11-30", time: "16:00", flagged: true }),
  r({ id: "library", list: "reminders", title: "Renew library books", date: TODAY }),
  r({ id: "cleaning", list: "reminders", title: "Pick up the dry cleaning", date: TODAY, time: "17:30" }),
  r({ id: "ferns", list: "reminders", title: "Water the ferns", date: TODAY, time: "08:00", repeat: "weekly" }),
  r({ id: "card", list: "reminders", title: "Send a birthday card to Aunt Ruth", date: "2026-12-04", flagged: true, tags: ["family"] }),
  r({ id: "water-bill", list: "reminders", title: "Pay the water bill", completed: true }),

  r({ id: "oat-milk", list: "groceries", title: "Oat milk" }),
  r({ id: "sourdough", list: "groceries", title: "Sourdough loaf" }),
  r({ id: "clementines", list: "groceries", title: "Clementines", notes: "A small crate" }),
  r({ id: "coffee", list: "groceries", title: "Coffee beans", notes: "Medium roast, whole bean", tags: ["market"] }),
  r({ id: "basil", list: "groceries", title: "Basil", tags: ["market"] }),
  r({ id: "eggs", list: "groceries", title: "Eggs", completed: true }),

  r({ id: "planning", list: "work", title: "Draft the Q1 planning doc", date: TODAY, time: "10:00", priority: 2, tags: ["planning"] }),
  r({ id: "goals", list: "work", title: "Collect each team’s goals", parent: "planning" }),
  r({ id: "budget", list: "work", title: "Outline the budget section", parent: "planning" }),
  r({ id: "review", list: "work", title: "Review Jonah’s pull request", date: TODAY, time: "14:00", flagged: true }),
  r({ id: "venue", list: "work", title: "Book the offsite venue", notes: "Two rooms, 18 people", date: "2026-12-03", priority: 3 }),
  r({ id: "expenses", list: "work", title: "Submit the expense report", date: "2026-11-30", repeat: "monthly" }),
  r({ id: "retro", list: "work", title: "Prepare the team retro", date: "2026-12-08", time: "15:00", repeat: "weekly" }),
  r({ id: "notes", list: "work", title: "Send the meeting notes", completed: true }),

  r({ id: "bulb", list: "home", title: "Replace the hallway bulb" }),
  r({ id: "boiler", list: "home", title: "Schedule the boiler service", notes: "The number is on the fridge", date: "2026-12-07" }),
  r({ id: "recycling", list: "home", title: "Take out the recycling", date: TODAY, time: "20:00", repeat: "weekly" }),

  r({ id: "tram", list: "lisbon", title: "Book the tram tour", date: "2026-12-10", tags: ["travel"] }),
  r({ id: "passport", list: "lisbon", title: "Check passport expiry dates", flagged: true }),
  r({ id: "adapters", list: "lisbon", title: "Pack the plug adapters" }),
  r({ id: "dinner", list: "lisbon", title: "Reserve dinner in Alfama", notes: "Somewhere with live music, around 8", tags: ["travel"] }),
]

export { listColors, lists, priorities, reminders, repeats, TODAY }
export type { ListColor, Priority, Reminder, ReminderList, Repeat }
