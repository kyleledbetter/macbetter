"use client"

import { FilterMenu, FilterMenuSummary } from "macbetter/filter-menu"
import type { FilterMenuGroupData, FilterMenuValue } from "macbetter/filter-menu"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { useState } from "react"

const groups: FilterMenuGroupData[] = [
  {
    name: "status",
    title: "Unread",
    selection: "multiple",
    options: [{ value: "unread", label: "Unread" }],
  },
  {
    name: "list",
    title: "List",
    defaultValue: "all",
    options: [
      { value: "all", label: "All Lists" },
      { value: "work", label: "Work" },
      { value: "home", label: "Home" },
      { value: "errands", label: "Errands" },
    ],
  },
  {
    name: "due",
    title: "Due",
    defaultValue: "any",
    options: [
      { value: "any", label: "Any Time" },
      { value: "today", label: "Today", summary: "Due today" },
      { value: "week", label: "This Week", summary: "Due this week" },
      { value: "overdue", label: "Overdue" },
    ],
  },
]

export default function Example() {
  const [filters, setFilters] = useState<FilterMenuValue>({ list: "work" })
  const [width, setWidth] = useState("regular")

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, width: "100%" }}>
      <SegmentedControl size="sm" aria-label="Width" value={width} onValueChange={(value) => value && setWidth(value)}>
        <SegmentedControlItem value="regular">Regular</SegmentedControlItem>
        <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
      </SegmentedControl>
      <div data-size-class={width} style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 520 }}>
        <FilterMenu groups={groups} value={filters} onValueChange={setFilters} presentation="auto" label="Filter reminders" />
        <FilterMenuSummary groups={groups} value={filters} />
      </div>
    </div>
  )
}
