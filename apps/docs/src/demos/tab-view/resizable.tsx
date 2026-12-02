"use client"

import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { NavigationBar, NavigationStack } from "macbetter/navigation-bar"
import { Slider } from "macbetter/slider"
import { Tab, TabSection, TabView } from "macbetter/tab-view"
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
]

function Mailbox({ title }: { title: string }) {
  return (
    <NavigationStack>
      <NavigationBar title={title} largeTitle />
      <List variant="plain">
        <ListSection>
          {messages.map((message) => (
            <ListRow key={message.subject}>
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

export default function Example() {
  const [width, setWidth] = useState(900)
  const [mailbox, setMailbox] = useState("receipts")

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", maxWidth: 420 }}>
        <Slider
          value={width}
          onValueChange={(value) => setWidth(value as number)}
          min={340}
          max={1000}
          step={10}
          thumbLabel="Container width"
        />
        <span className="mb-text-footnote mb-label-secondary" style={{ minWidth: 56, fontVariantNumeric: "tabular-nums" }}>
          {width} pt
        </span>
      </div>
      <div
        style={{
          width,
          height: 640,
          // Scaled to fit the page; the tab view measures its width in points, before the zoom.
          zoom: 0.66,
          overflow: "hidden",
          borderRadius: "var(--mb-radius-xl)",
          background: "var(--mb-bg)",
          boxShadow: "var(--mb-shadow-window)",
        }}
      >
        <TabView aria-label="Mailboxes" value={mailbox} onValueChange={setMailbox}>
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
          <TabSection title="Folders">
            <Tab value="archive" label="Archive" icon={<ArchiveIcon />}>
              <Mailbox title="Archive" />
            </Tab>
            <Tab value="receipts" label="Receipts" icon={<FolderIcon />}>
              <Mailbox title="Receipts" />
            </Tab>
          </TabSection>
        </TabView>
      </div>
    </div>
  )
}
