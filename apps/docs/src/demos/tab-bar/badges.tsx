import { TabBarItem, TabBarList } from "macbetter/tab-bar"
import { CalendarIcon, InboxIcon, SearchIcon, UsersIcon } from "lucide-react"

function Items() {
  return (
    <>
      <TabBarItem value="inbox" icon={<InboxIcon />} badge={3}>
        Inbox
      </TabBarItem>
      <TabBarItem value="calendar" icon={<CalendarIcon />} badge>
        Calendar
      </TabBarItem>
      <TabBarItem value="people" icon={<UsersIcon />} badge={128}>
        People
      </TabBarItem>
      <TabBarItem value="search" icon={<SearchIcon />}>
        Search
      </TabBarItem>
    </>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, width: "100%", maxWidth: 393 }}>
      <div style={{ height: 96 }}>
        <TabBarList aria-label="Mail, floating" defaultValue="inbox">
          <Items />
        </TabBarList>
      </div>
      <div style={{ height: 64 }}>
        <TabBarList aria-label="Mail, classic" variant="classic" defaultValue="inbox">
          <Items />
        </TabBarList>
      </div>
    </div>
  )
}
