"use client"

import { FilterMenu, FilterMenuSummary } from "macbetter/filter-menu"
import type { FilterMenuGroupData, FilterMenuValue } from "macbetter/filter-menu"
import { SearchField } from "macbetter/search-field"
import { useState } from "react"

const groups: FilterMenuGroupData[] = [
  {
    name: "type",
    title: "Show",
    defaultValue: "all",
    options: [
      { value: "all", label: "All Mail" },
      { value: "unread", label: "Unread" },
      { value: "flagged", label: "Flagged" },
      { value: "attachments", label: "With Attachments" },
    ],
  },
  {
    name: "from",
    title: "From",
    selection: "multiple",
    options: [
      { value: "jonah", label: "Jonah Park", summary: "From Jonah" },
      { value: "ines", label: "Inès Moreau", summary: "From Inès" },
      { value: "kofi", label: "Kofi Mensah", summary: "From Kofi" },
    ],
  },
]

export default function Example() {
  const [filters, setFilters] = useState<FilterMenuValue>({ type: "unread", from: ["jonah"] })

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%", maxWidth: 340 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <SearchField aria-label="Search mail" />
        <FilterMenu groups={groups} value={filters} onValueChange={setFilters} />
      </div>
      <FilterMenuSummary groups={groups} value={filters} style={{ paddingInline: 4 }} />
    </div>
  )
}
