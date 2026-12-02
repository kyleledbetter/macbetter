"use client"

import {
  List,
  ListRow,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { FlagIcon, Trash2Icon } from "lucide-react"
import * as React from "react"

const initial = [
  { id: "milk", title: "Oat milk", due: "Today" },
  { id: "dentist", title: "Book the dentist", due: "Tomorrow" },
  { id: "passport", title: "Renew passport", due: "Friday" },
  { id: "plants", title: "Water the plants", due: "Saturday" },
  { id: "taxes", title: "File quarterly taxes", due: "Jan 15" },
]

export default function Example() {
  const [items, setItems] = React.useState(initial)
  const [flagged, setFlagged] = React.useState<string[]>([])

  return (
    <List aria-label="Reminders" style={{ width: "100%", maxWidth: 560, marginInline: "auto" }}>
      <ListSection header="Reminders" footer="Swipe a reminder left to delete it.">
        {items.map((item) => (
          <ListRow key={item.id}>
            <ListRowTitle>{item.title}</ListRowTitle>
            <ListRowValue>{flagged.includes(item.id) ? `${item.due} · Flagged` : item.due}</ListRowValue>
            <ListRowSwipeActions side="trailing" allowsFullSwipe>
              <ListRowSwipeAction
                role="destructive"
                icon={<Trash2Icon />}
                onAction={() => setItems((list) => list.filter((other) => other.id !== item.id))}
              >
                Delete
              </ListRowSwipeAction>
              <ListRowSwipeAction
                tint="orange"
                icon={<FlagIcon />}
                onAction={() =>
                  setFlagged((ids) => (ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]))
                }
              >
                {flagged.includes(item.id) ? "Unflag" : "Flag"}
              </ListRowSwipeAction>
            </ListRowSwipeActions>
          </ListRow>
        ))}
      </ListSection>
    </List>
  )
}
