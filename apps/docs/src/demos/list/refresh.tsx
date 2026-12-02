"use client"

import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import * as React from "react"

const updates = [
  { id: "build", title: "Nightly build finished", detail: "All 312 tests passed" },
  { id: "deploy", title: "Staging deploy", detail: "Rolled out to 3 regions" },
  { id: "review", title: "Design review moved", detail: "Now Thursday at 2:00 PM" },
]

export default function Example() {
  const [items, setItems] = React.useState(updates.slice(1))
  const [checked, setChecked] = React.useState("9:41 AM")

  async function refresh() {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setItems(updates)
    setChecked(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))
  }

  return (
    <List
      variant="inset-grouped"
      aria-label="Activity"
      onRefresh={refresh}
      style={{ width: "100%", maxWidth: 560, marginInline: "auto", minHeight: "100%" }}
    >
      <ListSection header="Activity" footer={`Last checked at ${checked}. Pull down to check again.`}>
        {items.map((item) => (
          <ListRow key={item.id} href={`#${item.id}`}>
            <ListRowTitle>{item.title}</ListRowTitle>
            <ListRowSubtitle>{item.detail}</ListRowSubtitle>
            <ListRowValue>Now</ListRowValue>
          </ListRow>
        ))}
      </ListSection>
    </List>
  )
}
