"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { NavigationBar, NavigationStack } from "macbetter/navigation-bar"
import { TabBarItem, TabBarList } from "macbetter/tab-bar"
import { CalendarIcon, InboxIcon, SearchIcon, UsersIcon } from "lucide-react"
import { useState } from "react"

const screens = {
  inbox: {
    title: "Inbox",
    rows: [
      { title: "Amara Okafor", subtitle: "Venue shortlist for the offsite", value: "9:12" },
      { title: "Lucas Moreau", subtitle: "Q3 metrics, first draft", value: "8:47" },
      { title: "Priya Natarajan", subtitle: "Onboarding flow review notes", value: "Yesterday" },
      { title: "Tomás Herrera", subtitle: "Invoice for March", value: "Yesterday" },
      { title: "Hana Sato", subtitle: "Photos from the team lunch", value: "Monday" },
      { title: "Jonas Becker", subtitle: "Updated travel itinerary", value: "Monday" },
      { title: "Leila Haddad", subtitle: "Design review moved to Thursday", value: "Sunday" },
      { title: "Mateo Rossi", subtitle: "Contract renewal", value: "Saturday" },
      { title: "Ines Duarte", subtitle: "Last call for the book club", value: "Friday" },
    ],
  },
  calendar: {
    title: "Calendar",
    rows: [
      { title: "Design review", subtitle: "Studio B", value: "10:00" },
      { title: "Lunch with Hana", subtitle: "Corner Bistro", value: "12:30" },
      { title: "Offsite planning", subtitle: "Video call", value: "15:00" },
    ],
  },
  people: {
    title: "People",
    rows: [
      { title: "Amara Okafor", subtitle: "Operations", value: "" },
      { title: "Lucas Moreau", subtitle: "Finance", value: "" },
      { title: "Priya Natarajan", subtitle: "Design", value: "" },
    ],
  },
  search: { title: "Search", rows: [] },
}

type Route = keyof typeof screens

export default function Example() {
  // Your router owns the current route; the bar only reads it and asks to change it.
  const [route, setRoute] = useState<Route>("inbox")
  const screen = screens[route]

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack key={route}>
        <NavigationBar title={screen.title} largeTitle />
        <List variant="plain">
          <ListSection>
            {screen.rows.map((row) => (
              <ListRow key={row.title + row.subtitle}>
                <ListRowTitle>{row.title}</ListRowTitle>
                <ListRowSubtitle>{row.subtitle}</ListRowSubtitle>
                {row.value ? <ListRowValue>{row.value}</ListRowValue> : null}
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationStack>
      <TabBarList aria-label="Mail" value={route} onValueChange={(value) => setRoute(value as Route)}>
        <TabBarItem value="inbox" icon={<InboxIcon />} badge={12} badgeLabel="12 unread messages">
          Inbox
        </TabBarItem>
        <TabBarItem value="calendar" icon={<CalendarIcon />} badge>
          Calendar
        </TabBarItem>
        <TabBarItem value="people" icon={<UsersIcon />}>
          People
        </TabBarItem>
        <TabBarItem value="search" icon={<SearchIcon />}>
          Search
        </TabBarItem>
      </TabBarList>
    </DeviceFrame>
  )
}
