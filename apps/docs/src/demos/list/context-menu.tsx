"use client"

import {
  List,
  ListRow,
  ListRowContextMenu,
  ListRowContextMenuActions,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { MenuItem, MenuItemIcon, MenuSeparator } from "macbetter/menu"
import { ArchiveIcon, FlagIcon, ForwardIcon, MailIcon, ReplyAllIcon, ReplyIcon, Trash2Icon } from "lucide-react"
import * as React from "react"

const initial = [
  { id: "m1", from: "Priya Natarajan", subject: "Notes from Thursday’s planning session", time: "9:41 AM", unread: true, flagged: false },
  { id: "m2", from: "Marco Ruiz", subject: "Photos from the trail run", time: "Yesterday", unread: false, flagged: true },
  { id: "m3", from: "Lena Brandt", subject: "Lease renewal: two questions", time: "Tuesday", unread: false, flagged: false },
]

export default function Example() {
  const [messages, setMessages] = React.useState(initial)
  const [last, setLast] = React.useState<string | null>(null)
  const update = (id: string, change: Partial<(typeof initial)[number]>) =>
    setMessages((list) => list.map((message) => (message.id === id ? { ...message, ...change } : message)))
  const remove = (id: string) => setMessages((list) => list.filter((message) => message.id !== id))

  return (
    <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 560, marginInline: "auto" }}>
      <List variant="plain" aria-label="Inbox">
        <ListSection header="Inbox">
          {messages.map((message) => (
            <ListRow key={message.id} href={`#message-${message.id}`}>
              <ListRowTitle>{message.from}</ListRowTitle>
              <ListRowSubtitle>{message.subject}</ListRowSubtitle>
              <ListRowValue>{message.time}</ListRowValue>
              <ListRowSwipeActions side="leading" allowsFullSwipe>
                <ListRowSwipeAction
                  tint="blue"
                  icon={<MailIcon />}
                  onAction={() => update(message.id, { unread: !message.unread })}
                >
                  {message.unread ? "Read" : "Unread"}
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowSwipeActions side="trailing" allowsFullSwipe>
                <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => remove(message.id)}>
                  Trash
                </ListRowSwipeAction>
                <ListRowSwipeAction
                  tint="orange"
                  icon={<FlagIcon />}
                  onAction={() => update(message.id, { flagged: !message.flagged })}
                >
                  {message.flagged ? "Unflag" : "Flag"}
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowContextMenu>
                <MenuItem onSelect={() => setLast(`Reply to ${message.from}`)}>
                  <MenuItemIcon>
                    <ReplyIcon aria-hidden="true" />
                  </MenuItemIcon>
                  Reply
                </MenuItem>
                <MenuItem onSelect={() => setLast(`Reply All to ${message.from}`)}>
                  <MenuItemIcon>
                    <ReplyAllIcon aria-hidden="true" />
                  </MenuItemIcon>
                  Reply All
                </MenuItem>
                <MenuItem onSelect={() => setLast(`Forward “${message.subject}”`)}>
                  <MenuItemIcon>
                    <ForwardIcon aria-hidden="true" />
                  </MenuItemIcon>
                  Forward
                </MenuItem>
                <MenuSeparator />
                <MenuItem onSelect={() => remove(message.id)}>
                  <MenuItemIcon>
                    <ArchiveIcon aria-hidden="true" />
                  </MenuItemIcon>
                  Archive
                </MenuItem>
                <MenuSeparator />
                <ListRowContextMenuActions />
              </ListRowContextMenu>
            </ListRow>
          ))}
        </ListSection>
      </List>
      <p className="mb-text-footnote mb-label-secondary" style={{ margin: 0, paddingInline: 16 }} aria-live="polite">
        {last ?? "Right-click or long-press a message for its menu."}
      </p>
    </div>
  )
}
