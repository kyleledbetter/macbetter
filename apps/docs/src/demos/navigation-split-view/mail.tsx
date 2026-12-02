"use client"

import { Button } from "macbetter/button"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { List, ListRow, ListRowContent, ListSection } from "macbetter/list"
import {
  NavigationSplitView,
  NavigationSplitViewContent,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { Window, WindowTrafficLights } from "macbetter/window"
import {
  ArchiveIcon,
  FileTextIcon,
  InboxIcon,
  MailIcon,
  ReplyIcon,
  SendIcon,
  SquarePenIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"

const mailboxes = [
  { id: "inbox", name: "Inbox", icon: InboxIcon },
  { id: "drafts", name: "Drafts", icon: FileTextIcon },
  { id: "sent", name: "Sent", icon: SendIcon },
  { id: "archive", name: "Archive", icon: ArchiveIcon },
]

const messages = [
  {
    id: "launch",
    mailbox: "inbox",
    from: "Inès Moreau",
    subject: "Launch checklist",
    preview: "Everything is green except the store screenshots.",
    body: "Everything is green except the store screenshots. Kofi is reshooting them on the new devices this afternoon, so we should be ready to submit tomorrow morning.",
    time: "9:41 AM",
    unread: true,
  },
  {
    id: "dashboard",
    mailbox: "inbox",
    from: "Kofi Mensah",
    subject: "Q3 dashboard",
    preview: "I added the retention chart you asked for on Friday.",
    body: "I added the retention chart you asked for on Friday. Weekly actives are up eight percent since the redesign shipped.",
    time: "8:12 AM",
    unread: true,
  },
  {
    id: "offsite",
    mailbox: "inbox",
    from: "Wren Takahashi",
    subject: "Re: Offsite",
    preview: "Thursday works for the whole team. I booked the room.",
    body: "Thursday works for the whole team. I booked the room by the river from ten until four.",
    time: "Yesterday",
  },
  {
    id: "invoice",
    mailbox: "archive",
    from: "Hollis Grant",
    subject: "Invoice #4189",
    preview: "Attached is the invoice for the October retainer.",
    body: "Attached is the invoice for the October retainer. Payment is due in thirty days.",
    time: "Monday",
  },
]

/** The whole app: one selection per column, shared by the side-by-side and stacked layouts. */
export function MailApp({ trafficLights = false }: { trafficLights?: boolean }) {
  const [mailbox, setMailbox] = useState<string | null>("inbox")
  const [messageId, setMessageId] = useState<string | null>("launch")

  const folder = mailboxes.find((m) => m.id === mailbox)
  const list = messages.filter((m) => m.mailbox === mailbox)
  const message = messages.find((m) => m.id === messageId)
  const unread = list.filter((m) => m.unread).length

  return (
    <NavigationSplitView
      aria-label="Mail"
      autoSaveId="docs-mail"
      sidebarSelection={mailbox}
      onSidebarSelectionChange={(id) => {
        setMailbox(id)
        setMessageId(null)
      }}
      contentSelection={messageId}
      onContentSelectionChange={setMessageId}
    >
      <NavigationSplitViewSidebar title="Mailboxes" toolbarLeading={trafficLights ? <WindowTrafficLights /> : undefined}>
        <Sidebar aria-label="Mailboxes">
          <SidebarSection title="Favorites">
            {mailboxes.map(({ id, name, icon: Icon }) => (
              <SidebarItem
                key={id}
                icon={<Icon />}
                badge={id === "inbox" ? 2 : undefined}
                current={id === mailbox}
                onClick={() => {
                  setMailbox(id)
                  setMessageId(null)
                }}
              >
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      </NavigationSplitViewSidebar>

      <NavigationSplitViewContent
        title={folder?.name ?? "Messages"}
        subtitle={unread ? `${unread} unread` : undefined}
        toolbar={
          <Button variant="plain" tone="neutral" aria-label="New Message">
            <SquarePenIcon aria-hidden="true" />
          </Button>
        }
      >
        {list.length ? (
          <List variant="plain" aria-label="Messages">
            <ListSection>
              {list.map((m) => (
                <ListRow key={m.id} aria-current={m.id === messageId || undefined} onClick={() => setMessageId(m.id)}>
                  <ListRowContent style={{ display: "grid", gap: 2, paddingBlock: 4 }}>
                    <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong className="mb-text-headline">
                        {m.unread ? <span className="mb-visually-hidden">Unread, </span> : null}
                        {m.from}
                      </strong>
                      <span className="mb-text-footnote mb-label-secondary">
                        {m.time}
                      </span>
                    </span>
                    <span className="mb-text-subheadline">{m.subject}</span>
                    <span className="mb-text-subheadline mb-label-secondary">
                      {m.preview}
                    </span>
                  </ListRowContent>
                </ListRow>
              ))}
            </ListSection>
          </List>
        ) : (
          <ContentUnavailable size="sm" style={{ flex: 1 }}>
            <ContentUnavailableTitle>No Messages</ContentUnavailableTitle>
          </ContentUnavailable>
        )}
      </NavigationSplitViewContent>

      <NavigationSplitViewDetail
        title={message?.subject}
        toolbar={
          message ? (
            <>
              <Button variant="plain" tone="neutral" aria-label="Reply">
                <ReplyIcon aria-hidden="true" />
              </Button>
              <Button variant="plain" tone="neutral" aria-label="Archive">
                <ArchiveIcon aria-hidden="true" />
              </Button>
              <Button variant="plain" tone="neutral" aria-label="Delete">
                <Trash2Icon aria-hidden="true" />
              </Button>
            </>
          ) : undefined
        }
      >
        {message ? (
          <article style={{ display: "grid", gap: 12, padding: "20px 24px" }}>
            <div style={{ display: "grid", gap: 2 }}>
              <span className="mb-text-title-3">{message.subject}</span>
              <span className="mb-text-callout mb-label-secondary">
                {message.from} · To: Design team · {message.time}
              </span>
            </div>
            <p style={{ margin: 0 }}>{message.body}</p>
            <p style={{ margin: 0 }}>Thanks, {message.from.split(" ")[0]}</p>
          </article>
        ) : (
          <ContentUnavailable style={{ flex: 1 }}>
            <ContentUnavailableIcon>
              <MailIcon aria-hidden="true" />
            </ContentUnavailableIcon>
            <ContentUnavailableTitle>No Message Selected</ContentUnavailableTitle>
            <ContentUnavailableDescription>Choose a message to read it here.</ContentUnavailableDescription>
          </ContentUnavailable>
        )}
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

export default function Example() {
  return (
    <Window aria-label="Mail" style={{ height: 520, minWidth: 0 }}>
      <MailApp trafficLights />
    </Window>
  )
}
