"use client"

import { Button } from "macbetter/button"
import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { Tab, TabView, TabViewToolbar } from "macbetter/tab-view"
import { Toolbar, ToolbarButton, ToolbarSearchField, ToolbarSpacer, ToolbarTitle } from "macbetter/toolbar"
import {
  Window,
  WindowBody,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTrafficLights,
} from "macbetter/window"
import { ChartLineIcon, FileTextIcon, PlusIcon, ShareIcon } from "lucide-react"
import { useState } from "react"

const visits = {
  day: [
    { page: "Pricing", count: "1,204" },
    { page: "Getting started", count: "986" },
    { page: "Changelog", count: "412" },
  ],
  week: [
    { page: "Pricing", count: "8,930" },
    { page: "Getting started", count: "7,115" },
    { page: "Changelog", count: "2,804" },
  ],
}

const reports = [
  { title: "Weekly traffic", detail: "Every Monday at 9:00" },
  { title: "Sign-ups by source", detail: "First of the month" },
  { title: "Slowest pages", detail: "Every Friday at 17:00" },
  { title: "Search terms", detail: "Every Monday at 9:00" },
]

// The toolbar and the list share the tab's state, so both live in the tab's own component.
function Overview() {
  const [range, setRange] = useState<"day" | "week">("day")
  return (
    <>
      <TabViewToolbar>
        <WindowSidebarToggle />
        <Toolbar aria-label="Overview">
          <ToolbarTitle subtitle={range === "day" ? "Today" : "Last 7 days"}>Overview</ToolbarTitle>
          <ToolbarSpacer />
          <SegmentedControl size="sm" aria-label="Range" value={range} onValueChange={(value) => value && setRange(value as "day" | "week")}>
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
          </SegmentedControl>
        </Toolbar>
      </TabViewToolbar>
      <WindowBody>
        <List aria-label="Top pages">
          <ListSection header="Top pages">
            {visits[range].map((row) => (
              <ListRow key={row.page}>
                <ListRowTitle>{row.page}</ListRowTitle>
                <ListRowValue>{row.count}</ListRowValue>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </WindowBody>
    </>
  )
}

function Reports() {
  const [query, setQuery] = useState("")
  const shown = reports.filter((report) => report.title.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <>
      <TabViewToolbar>
        <WindowSidebarToggle />
        <Toolbar aria-label="Reports">
          <ToolbarTitle>Reports</ToolbarTitle>
          <ToolbarSpacer />
          <ToolbarButton aria-label="Share">
            <ShareIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarSearchField aria-label="Search reports" placeholder="Search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          <Button variant="filled" size="sm">
            <PlusIcon aria-hidden="true" />
            New Report
          </Button>
        </Toolbar>
      </TabViewToolbar>
      <WindowBody>
        <List aria-label="Scheduled reports">
          <ListSection header="Scheduled">
            {shown.map((report) => (
              <ListRow key={report.title}>
                <ListRowTitle>{report.title}</ListRowTitle>
                <ListRowSubtitle>{report.detail}</ListRowSubtitle>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </WindowBody>
    </>
  )
}

function Dashboard({ width }: { width: number }) {
  return (
    <div data-platform="macos" style={{ width, height: 340 }}>
      <TabView
        aria-label="Dashboard"
        render={<Window aria-label="Site analytics" />}
        sidebarHeader={
          <WindowSidebarHeader>
            <WindowTrafficLights />
          </WindowSidebarHeader>
        }
      >
        <Tab value="overview" label="Overview" icon={<ChartLineIcon />}>
          <Overview />
        </Tab>
        <Tab value="reports" label="Reports" icon={<FileTextIcon />}>
          <Reports />
        </Tab>
      </TabView>
    </div>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, zoom: 0.75 }}>
      <Dashboard width={820} />
      <Dashboard width={520} />
    </div>
  )
}
