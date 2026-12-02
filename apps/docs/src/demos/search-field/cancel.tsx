"use client"

import { SearchField } from "macbetter/search-field"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { useState } from "react"

const messages = [
  { from: "Priya Natarajan", subject: "Notes from Thursday’s planning session", mailbox: "inbox" },
  { from: "Marco Ruiz", subject: "Photos from the trail run", mailbox: "inbox" },
  { from: "Lena Brandt", subject: "Lease renewal: two questions", mailbox: "archive" },
]

export default function Example() {
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState("all")
  const results = messages.filter(
    (message) =>
      (scope === "all" || message.mailbox === scope) &&
      `${message.from} ${message.subject}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%", maxWidth: 390 }}>
      <SearchField
        aria-label="Search mail"
        value={query}
        onValueChange={setQuery}
        cancelButton
        onCancel={() => setScope("all")}
        scopeBar={
          <SegmentedControl aria-label="Search in" value={scope} onValueChange={(value) => setScope(value ?? "all")} style={{ width: "100%" }}>
            <SegmentedControlItem value="all">All Mailboxes</SegmentedControlItem>
            <SegmentedControlItem value="inbox">Inbox</SegmentedControlItem>
            <SegmentedControlItem value="archive">Archive</SegmentedControlItem>
          </SegmentedControl>
        }
      />
      <ul className="mb-text-subheadline" style={{ margin: 0, paddingInlineStart: 16, display: "grid", gap: 4 }}>
        {results.map((message) => (
          <li key={message.subject}>
            {message.from}: {message.subject}
          </li>
        ))}
      </ul>
    </div>
  )
}
