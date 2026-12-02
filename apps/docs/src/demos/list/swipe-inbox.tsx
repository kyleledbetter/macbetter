"use client"

import {
  List,
  ListRow,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { CheckIcon, CircleDotIcon, EyeOffIcon, UserRoundPlusIcon } from "lucide-react"
import * as React from "react"

type Status = "Open" | "Todo" | "Done" | "Ignored"

const initial = [
  { id: "1042", title: "Invoice 1042 is overdue", from: "Billing", status: "Open" as Status },
  { id: "1043", title: "Can’t sign in on the new laptop", from: "Priya Natarajan", status: "Open" as Status },
  { id: "1044", title: "Export to CSV drops the last row", from: "Marco Ruiz", status: "Open" as Status },
  { id: "1045", title: "Request: dark mode for the dashboard", from: "Lena Brandt", status: "Open" as Status },
  { id: "1046", title: "Renewal quote for 40 seats", from: "Sales", status: "Open" as Status },
]

export default function Example() {
  const [items, setItems] = React.useState(initial)
  const set = (id: string, status: Status) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, status } : item)))

  return (
    <List variant="plain" aria-label="Inbox" style={{ width: "100%", maxWidth: 560, marginInline: "auto" }}>
      <ListSection header="Inbox">
        {items.map((item) => (
          <ListRow key={item.id} href={`#ticket-${item.id}`}>
            <ListRowTitle>{item.title}</ListRowTitle>
            <ListRowSubtitle>{item.from}</ListRowSubtitle>
            <ListRowValue>{item.status}</ListRowValue>
            <ListRowSwipeActions side="leading" allowsFullSwipe>
              <ListRowSwipeAction tint="blue" icon={<CircleDotIcon />} onAction={() => set(item.id, "Todo")}>
                Todo
              </ListRowSwipeAction>
              <ListRowSwipeAction tint="green" icon={<CheckIcon />} onAction={() => set(item.id, "Done")}>
                Done
              </ListRowSwipeAction>
            </ListRowSwipeActions>
            <ListRowSwipeActions side="trailing">
              <ListRowSwipeAction tint="gray" icon={<EyeOffIcon />} onAction={() => set(item.id, "Ignored")}>
                Ignore
              </ListRowSwipeAction>
              <ListRowSwipeAction tint="orange" icon={<UserRoundPlusIcon />} onAction={() => set(item.id, "Open")}>
                Assign
              </ListRowSwipeAction>
            </ListRowSwipeActions>
          </ListRow>
        ))}
      </ListSection>
    </List>
  )
}
