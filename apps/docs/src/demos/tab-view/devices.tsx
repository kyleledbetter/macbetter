"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { NavigationBar, NavigationStack } from "macbetter/navigation-bar"
import { Tab, TabSection, TabView } from "macbetter/tab-view"
import { Window, WindowTrafficLights } from "macbetter/window"
import { ArchiveIcon, FileIcon, FolderIcon, InboxIcon, SearchIcon, SendIcon, StarIcon } from "lucide-react"
import { useState } from "react"

const messages = [
  { from: "Amara Okafor", subject: "Venue shortlist for the offsite", time: "9:12" },
  { from: "Lucas Moreau", subject: "Q3 metrics, first draft", time: "8:47" },
  { from: "Priya Natarajan", subject: "Onboarding flow review notes", time: "Yesterday" },
  { from: "Tomás Herrera", subject: "Invoice for March", time: "Yesterday" },
  { from: "Hana Sato", subject: "Photos from the team lunch", time: "Monday" },
  { from: "Jonas Becker", subject: "Updated travel itinerary", time: "Monday" },
  { from: "Leila Haddad", subject: "Design review moved to Thursday", time: "Sunday" },
  { from: "Mateo Rossi", subject: "Contract renewal", time: "Saturday" },
  { from: "Ines Duarte", subject: "Last call for the book club", time: "Friday" },
  { from: "Wren Takahashi", subject: "Draft agenda for the all-hands", time: "Friday" },
]

function Mailbox({ title }: { title: string }) {
  return (
    <NavigationStack>
      <NavigationBar title={title} largeTitle />
      <List variant="plain">
        <ListSection>
          {messages.map((message) => (
            <ListRow key={message.subject} href={`#${message.subject}`}>
              <ListRowTitle>{message.from}</ListRowTitle>
              <ListRowSubtitle>{message.subject}</ListRowSubtitle>
              <ListRowValue>{message.time}</ListRowValue>
            </ListRow>
          ))}
        </ListSection>
      </List>
    </NavigationStack>
  )
}

// One description of the app's sections, whatever the device.
function Mail({ inWindow = false }: { inWindow?: boolean }) {
  const [mailbox, setMailbox] = useState("inbox")
  return (
    <TabView
      aria-label="Mailboxes"
      value={mailbox}
      onValueChange={setMailbox}
      render={inWindow ? <Window aria-label="Mail" /> : undefined}
      sidebarHeader={inWindow ? <WindowTrafficLights /> : undefined}
    >
      <Tab value="inbox" label="Inbox" icon={<InboxIcon />} badge={12}>
        <Mailbox title="Inbox" />
      </Tab>
      <Tab value="vip" label="VIP" icon={<StarIcon />}>
        <Mailbox title="VIP" />
      </Tab>
      <Tab value="drafts" label="Drafts" icon={<FileIcon />} badge={2}>
        <Mailbox title="Drafts" />
      </Tab>
      <Tab value="sent" label="Sent" icon={<SendIcon />}>
        <Mailbox title="Sent" />
      </Tab>
      <Tab value="search" label="Search" icon={<SearchIcon />} placement="pinned">
        <Mailbox title="Search" />
      </Tab>
      <TabSection title="Folders" collapsible>
        <Tab value="archive" label="Archive" icon={<ArchiveIcon />}>
          <Mailbox title="Archive" />
        </Tab>
        <Tab value="receipts" label="Receipts" icon={<FolderIcon />}>
          <Mailbox title="Receipts" />
        </Tab>
      </TabSection>
    </TabView>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      <div data-platform="macos" style={{ width: 900, height: 520, zoom: 0.66 }}>
        <Mail inWindow />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <DeviceFrame device="ipad" scale={0.36} role="group" aria-label="Mail on iPad">
          <Mail />
        </DeviceFrame>
        <DeviceFrame scale={0.44} role="group" aria-label="Mail on iPhone">
          <Mail />
        </DeviceFrame>
      </div>
    </div>
  )
}
